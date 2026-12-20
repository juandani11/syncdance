// DEFENSA: cliente móvil de Firebase Cloud Messaging.
// Flujo: pide permiso, obtiene el token, lo registra al iniciar sesión con reintentos y lo elimina al cerrar sesión.
// Clave: si otra cuenta entra en el teléfono, mueve el token; sin sesión no se muestran avisos ni se abre ninguna ruta.
import 'dart:async';

import 'package:firebase_core/firebase_core.dart';
import 'package:firebase_messaging/firebase_messaging.dart';
import 'package:flutter/foundation.dart';

import '../../features/notifications/app_notification.dart';
import '../network/catalog_session.dart';
import '../update/app_update.dart';
import 'local_notifications.dart';

/// Backoff for registrations that fail while the session is still open.
const pushRetryDelays = <Duration>[
  Duration(seconds: 5),
  Duration(seconds: 30),
  Duration(minutes: 2),
  Duration(minutes: 10),
];

/// Whether a push message was addressed to the account signed in right now.
/// The backend includes `user_id` in every push; a phone that switched
/// accounts ignores anything meant for the previous one.
bool pushMatchesAccount(Map<String, dynamic> data, int? accountId) {
  if (accountId == null) return false;
  final userId = data['user_id'];
  return userId != null && '$userId' == '$accountId';
}

/// Screen opened when a push is tapped; missing or unknown routes open the inbox.
String pushOpenRoute(Object? route) => safeRoute(route) ?? '/notifications';

/// Push ids start after the local reminder ids (1 and 2) so they never replace them.
const pushNotificationIdOffset = 100000;

int localPushNotificationId(Object? rawId, {required int fallback}) =>
    pushNotificationIdOffset + (int.tryParse('$rawId') ?? fallback);

/// Registers this phone's FCM token for the signed-in account.
///
/// Failures (offline, server restart) leave the registration pending and are
/// retried with [pushRetryDelays]. Signing out removes the token from the
/// server; if that fails offline, the local FCM token is deleted so the phone
/// stops receiving messages for the previous account.
class PushRegistrar {
  PushRegistrar({
    required this.session,
    required this.readToken,
    required this.requestPermission,
    this.deleteToken,
    Future<String?> Function()? readAppVersion,
    String Function()? platform,
    this.retryDelays = pushRetryDelays,
    this.removeTimeout = const Duration(seconds: 4),
    this.onError,
  }) : readAppVersion = readAppVersion ?? _installedVersion,
       platform = platform ?? _defaultPlatform;

  final CatalogSession session;
  final Future<String?> Function() readToken;
  final Future<void> Function() requestPermission;
  final Future<void> Function()? deleteToken;
  final Future<String?> Function() readAppVersion;
  final String Function() platform;
  final List<Duration> retryDelays;
  final Duration removeTimeout;
  final void Function(Object error)? onError;

  String? _token;
  String? _registeredKey;
  Timer? _retryTimer;
  Future<void>? _active;
  int _generation = 0;
  int _attempt = 0;
  bool _pending = false;

  static Future<String?> _installedVersion() async {
    try {
      return (await InstalledVersion.read())?.name;
    } catch (_) {
      return null;
    }
  }

  static String _defaultPlatform() =>
      defaultTargetPlatform == TargetPlatform.iOS ? 'IOS' : 'ANDROID';

  /// True while a registration could not reach the server yet.
  bool get pending => _pending;

  @visibleForTesting
  String? get token => _token;

  /// After sign-in (or a restored session): ask permission, read the token
  /// and register the phone. Errors never escape; they schedule a retry.
  Future<void> signedIn() async {
    final generation = ++_generation;
    _cancelRetry();
    _attempt = 0;
    _pending = false;
    try {
      await requestPermission();
    } catch (error) {
      onError?.call(error);
    }
    if (generation != _generation) return;
    await _resolveTokenAndSync(generation);
  }

  /// FCM rotated the token: register the new one for the active account.
  Future<void> tokenRefreshed(String token) async {
    if (_token == token && !_pending) return;
    _token = token;
    _attempt = 0;
    _cancelRetry();
    if (session.account == null) return;
    await _registerNow();
  }

  /// App back in the foreground (or network may be back): retry now.
  Future<void> resume() async {
    if (session.account == null || !_pending) return;
    _attempt = 0;
    _cancelRetry();
    await _resolveTokenAndSync(_generation);
  }

  /// Before the session is cleared: remove this phone from the server. An
  /// offline failure falls back to deleting the local FCM token.
  Future<void> signingOut(CatalogSession session) async {
    _generation++;
    _cancelRetry();
    _pending = false;
    _registeredKey = null;
    final token = _token;
    _token = null;
    final active = _active;
    var activeStuck = false;
    if (active != null) {
      try {
        await active.timeout(removeTimeout);
      } catch (_) {
        // A registration still in flight must not block signing out; deleting
        // the local token below makes any late server write unusable.
        activeStuck = true;
      }
    }
    if (token == null) return;
    var removed = false;
    try {
      await session
          .authorized((account) => session.api.removePushDevice(account, token))
          .timeout(removeTimeout);
      removed = true;
    } catch (error) {
      onError?.call(error);
    }
    if (!removed || activeStuck) {
      try {
        await deleteToken?.call();
      } catch (error) {
        onError?.call(error);
      }
    }
  }

  /// Stops timers and forgets the token (tests and app shutdown).
  void dispose() {
    _generation++;
    _cancelRetry();
    _pending = false;
    _registeredKey = null;
    _token = null;
  }

  Future<void> _resolveTokenAndSync(int generation) async {
    if (session.account == null) return;
    if (_token == null) {
      try {
        _token = await readToken();
      } catch (error) {
        if (generation == _generation && session.account != null) {
          _onFailure(error);
        }
        return;
      }
    }
    if (generation != _generation || session.account == null) return;
    if (_token == null) {
      _onFailure(StateError('FCM token unavailable'));
      return;
    }
    await _registerNow();
  }

  String? get _desiredKey {
    final account = session.account;
    final token = _token;
    return account == null || token == null ? null : '${account.id}|$token';
  }

  Future<void> _registerNow() async {
    while (_active != null) {
      await _active;
    }
    final key = _desiredKey;
    if (key == null) return;
    if (!_pending && _registeredKey == key) return;
    final generation = _generation;
    final future = _sync(generation, key);
    _active = future;
    try {
      await future;
    } finally {
      if (identical(_active, future)) _active = null;
    }
  }

  Future<void> _sync(int generation, String key) async {
    try {
      await _registerOnce();
      if (generation != _generation || key != _desiredKey) return;
      _registeredKey = key;
      _pending = false;
      _attempt = 0;
      _cancelRetry();
    } catch (error) {
      if (generation != _generation || session.account == null) return;
      _onFailure(error);
    }
  }

  Future<void> _registerOnce() async {
    final token = _token;
    if (session.account == null || token == null) return;
    String version = '';
    try {
      version = await readAppVersion() ?? '';
    } catch (_) {
      // Version is optional telemetry; never blocks registering the token.
    }
    if (session.account == null || _token != token) return;
    await session.authorized(
      (account) => session.api.registerPushDevice(
        account,
        token: token,
        platform: platform(),
        appVersion: version,
      ),
    );
  }

  void _onFailure(Object error) {
    _pending = true;
    onError?.call(error);
    _scheduleRetry();
  }

  void _scheduleRetry() {
    _cancelRetry();
    if (session.account == null || retryDelays.isEmpty) return;
    final delay =
        retryDelays[_attempt < retryDelays.length
            ? _attempt
            : retryDelays.length - 1];
    _attempt++;
    _retryTimer = Timer(delay, () {
      _retryTimer = null;
      if (session.account == null) return;
      unawaited(_resolveTokenAndSync(_generation));
    });
  }

  void _cancelRetry() {
    _retryTimer?.cancel();
    _retryTimer = null;
  }
}

/// Push messages from the server (Firebase Cloud Messaging).
///
/// The phone's token is registered for the account signed in on it and
/// removed on sign-out. Without Firebase (a build without
/// google-services.json, tests) every method does nothing: the inbox and the
/// local reminders still work.
class PushMessaging {
  PushMessaging._();
  static final instance = PushMessaging._();

  bool _enabled = false;
  CatalogSession? _session;
  PushRegistrar? _registrar;
  StreamSubscription<RemoteMessage>? _messages;
  StreamSubscription<RemoteMessage>? _openedMessages;
  StreamSubscription<String>? _tokenRefreshes;

  /// Opens a message's screen; set by main once the router exists.
  void Function(String route)? onOpen;

  /// Unread notifications may have changed (a message arrived).
  final changes = ValueNotifier<int>(0);

  /// True when the phone refuses system notifications (Android 13+ denied).
  final permissionDenied = ValueNotifier<bool>(false);

  void _setPermission(AuthorizationStatus status) {
    // `notDetermined` only means "never asked", not "refused".
    permissionDenied.value =
        status == AuthorizationStatus.denied ||
        status == AuthorizationStatus.deniedPermanently;
  }

  Future<void> init(CatalogSession session) async {
    _session = session;
    try {
      await Firebase.initializeApp();
      _enabled = true;
    } catch (error) {
      debugPrint('Push disabled: $error');
      return;
    }
    final messaging = FirebaseMessaging.instance;
    _registrar = PushRegistrar(
      session: session,
      requestPermission: () async {
        final settings = await messaging.requestPermission();
        _setPermission(settings.authorizationStatus);
      },
      // Classic registration tokens: the server sends with firebase-admin's
      // token API, not the newer installation-ID targets of register().
      // ignore: deprecated_member_use
      readToken: () => messaging.getToken(),
      // ignore: deprecated_member_use
      deleteToken: () => messaging.deleteToken(),
      platform: () =>
          defaultTargetPlatform == TargetPlatform.iOS ? 'IOS' : 'ANDROID',
      onError: (error) => debugPrint('Push token pending: $error'),
    );
    session.onSignedIn = (_) => _signedIn();
    session.onSigningOut = _signingOut;
    if (session.account != null) unawaited(_signedIn());
  }

  /// The message that opened the app from the background or closed, once.
  Future<String?> takeLaunchRoute() async {
    if (!_enabled) return null;
    final accountId = _session?.account?.id;
    if (accountId == null) return null;
    try {
      final message = await FirebaseMessaging.instance.getInitialMessage();
      if (message == null || !pushMatchesAccount(message.data, accountId)) {
        return null;
      }
      return pushOpenRoute(message.data['route']);
    } catch (_) {
      return null;
    }
  }

  /// After sign-in (or a restored session): subscribe to messages and
  /// register this phone for the account.
  Future<void> signedIn() => _signedIn();

  /// Before the session is cleared: stop listening and remove the token.
  Future<void> signingOut(CatalogSession session) => _signingOut(session);

  /// The app came back to the foreground: refresh permission and retry a
  /// pending registration.
  Future<void> retryPending() async {
    if (!_enabled) return;
    try {
      final settings = await FirebaseMessaging.instance.getNotificationSettings();
      _setPermission(settings.authorizationStatus);
    } catch (_) {
      // Keep the last known state when settings cannot be read.
    }
    if (_session?.account == null) return;
    await _registrar?.resume();
  }

  Future<void> _signedIn() async {
    _subscribe();
    await _registrar?.signedIn();
  }

  Future<void> _signingOut(CatalogSession session) async {
    await _unsubscribe();
    await _registrar?.signingOut(session);
  }

  void _subscribe() {
    if (!_enabled || _messages != null) return;
    final messaging = FirebaseMessaging.instance;
    _messages = FirebaseMessaging.onMessage.listen(_foreground);
    _openedMessages = FirebaseMessaging.onMessageOpenedApp.listen(_opened);
    // Classic registration tokens: the server sends with firebase-admin's
    // token API, not the newer installation-ID targets of register().
    // ignore: deprecated_member_use
    _tokenRefreshes = messaging.onTokenRefresh.listen((token) {
      final registrar = _registrar;
      if (registrar != null) {
        unawaited(registrar.tokenRefreshed(token));
      }
    });
  }

  Future<void> _unsubscribe() async {
    final messages = _messages;
    final opened = _openedMessages;
    final refreshes = _tokenRefreshes;
    _messages = null;
    _openedMessages = null;
    _tokenRefreshes = null;
    await messages?.cancel();
    await opened?.cancel();
    await refreshes?.cancel();
  }

  void _foreground(RemoteMessage message) {
    if (!pushMatchesAccount(message.data, _session?.account?.id)) return;
    final notification = message.notification;
    changes.value++;
    if (notification == null) return;
    unawaited(
      LocalNotifications.instance.showMessage(
        id: localPushNotificationId(
          message.data['notification_id'],
          fallback: message.hashCode,
        ),
        title: notification.title ?? 'SyncDance',
        body: notification.body ?? '',
        route: pushOpenRoute(message.data['route']),
      ),
    );
  }

  void _opened(RemoteMessage message) {
    if (!pushMatchesAccount(message.data, _session?.account?.id)) return;
    changes.value++;
    onOpen?.call(pushOpenRoute(message.data['route']));
  }
}
