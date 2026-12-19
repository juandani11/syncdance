# Diagnóstico de notificaciones push

**Fecha:** 23/11/2026  
**Alcance:** cadena completa: evento → inbox → Celery → FCM → token → app Flutter.  
**Estado:** auditoría completada. No se modificó código de producción; solo se creó este informe.

---

## 1. Resumen ejecutivo

La hipótesis inicial era “el token FCM caducó”. La evidencia **no confirma** esa hipótesis como causa principal.

Hay dos fallos independientes:

| Prioridad | Punto de fallo | Estado |
|---|---|---|
| **P0** | `backend/apps/notifications/fcm.py` no encuentra `FIREBASE_CREDENTIALS` | **Confirmado**. El worker ni siquiera intenta enviar a FCM |
| **P1** | El único `PushDevice` pertenece al usuario `admin` (id 1), pero la app está logueada como `instructor` (id 2) | **Confirmado** en base de datos |
| **P2** | No hay alumnos en la base; los eventos de tareas se envían a cero destinatarios | **Confirmado** |
| **P3** | El registro del token falla en silencio y no se reintenta si no hay red | Riesgo confirmado por código; no hay evidencia de logs del móvil |
| **P4** | Fallos transitorios de FCM no tienen retry/backoff | Riesgo de entrega; no es la causa actual |

**Punto exacto de ruptura actual:** `fcm.is_configured()` devuelve `false` porque `/app/secrets/firebase-admin.json` no existe. `fcm.send()` registra `push skipped: FIREBASE_CREDENTIALS not configured`, devuelve `PushResult(0, ())` y el worker termina sin enviar nada.

Además, aunque se configure FCM, un evento dirigido al instructor no encontrará token porque el token está asociado a admin. Y un evento de “nueva tarea” no encontrará alumnos porque no hay ninguno inscrito.

---

## 2. Evidencia recolectada

### 2.1 Credenciales del servidor

```text
FIREBASE_CREDENTIALS=/app/secrets/firebase-admin.json
exists=False
configured=False
```

El contenedor backend confirma:

```text
ls: cannot access '/app/secrets': No such file or directory
```

`backend/secrets/` no existe en el checkout local y está correctamente ignorado por `.gitignore`. El `.env` está bien configurado, pero el archivo real falta.

### 2.2 Logs de Celery

El worker recibe las tareas, pero FCM se omite antes de llamar a Firebase:

```json
"Task apps.notifications.tasks.send_notifications[...] received"
"push skipped: FIREBASE_CREDENTIALS not configured"
"Task ... send_notifications ... succeeded ...: None"
```

Esto demuestra que:

- La señal/evento sí creó la notificación.
- Celery sí recibió la tarea.
- El fallo está en la configuración de FCM, no en Django ni en el inbox.

### 2.3 Base de datos

```text
devices=1
notifications=2
unpushed=2
pushed=0
```

Dispositivo registrado:

```text
device 1
user 1 (admin)
platform ANDROID
app_version 1.0.0
created_at 2026-11-20 13:43:02 UTC
last_seen_at 2026-11-20 13:43:02 UTC
token d4qdBp0EQeOZjXgI...
```

Usuarios:

```text
2 catalogo INSTRUCTOR
1 admin ADMIN
students=0
```

La app está logueada como instructor, pero el token está asociado a admin. No hay ningún token para instructor ni para alumnos.

### 2.4 Notificaciones en inbox

```text
id 1, user 1 (admin), REFERENCE_READY, pushed_at=None
id 2, user 1 (admin), REFERENCE_READY, pushed_at=None
```

Esto confirma que el inbox funciona y que las notificaciones existen, pero nunca fueron enviadas por FCM.

### 2.5 Cliente Android

- `google-services.json` contiene los dos package names:
  - `ai.syncdance.syncdance_mobile`
  - `ai.syncdance.syncdance_mobile.dev`
- Proyecto Firebase: `syncdance-d6457`.
- `AndroidManifest.xml` tiene `POST_NOTIFICATIONS`, el canal `syncdance_general` y los receptores locales.
- El teléfono es físico (`22041216G`, Android 14), no un emulador, según la sesión anterior.
- En la prueba indicada, la app estaba en **primer plano**.

El cliente no es la causa del fallo actual: el servidor nunca llegó a mandar el mensaje.

---

## 3. Auditoría del backend

### 3.1 `models.py`

**Cómo se guarda `PushDevice`:**

- `user`: cuenta dueña del teléfono.
- `token`: token FCM, único, máximo 512 caracteres.
- `platform`: `ANDROID` o `IOS`.
- `app_version`.
- `created_at`: fecha de creación.
- `last_seen_at`: se actualiza en cada `register_device`.
- No hay campo de expiración ni TTL.

**Conclusión:** el modelo sí tiene fecha de creación y última actualización. No hay expiración local; la invalidación se delega a FCM cuando responde `UnregisteredError`.

### 3.2 `services.py`

**Creación de la notificación:**

- Filtra usuarios nulos o inactivos.
- Si hay `dedupe_key`, consulta quiénes ya fueron notificados y los excluye.
- Crea una `Notification` por usuario dentro de `transaction.atomic()`.
- Si hay carrera, `IntegrityError` se ignora.
- Después del commit, `transaction.on_commit` encola `send_notifications.delay(ids)`.

**`dedupe_key`:**

- Ejemplo: `assignment:{id}`, `due:{id}:{fecha}`, `note:{id}`, `catalog:{id}`.
- La restricción única `(user, dedupe_key)` impide duplicados por persona/evento.
- Si el mismo evento se ejecuta dos veces, la segunda no crea otro aviso.

**Conclusión:** la lógica de inbox, deduplicación y encolado es correcta. El problema no está aquí.

### 3.3 `tasks.py`

**Qué hace:**

- Busca notificaciones no enviadas.
- Agrupa tokens por usuario desde `PushDevice`.
- Si no hay tokens, salta esa notificación.
- Llama a `fcm.send`.
- Si FCM devuelve tokens inválidos, los borra.
- Solo marca `pushed_at` si `result.sent > 0`.

**Hallazgos:**

1. Si FCM no está configurado, `fcm.send` devuelve `PushResult(0, ())`, no lanza excepción y la notificación queda con `pushed_at=None`.
2. No hay retry/backoff para errores transitorios de FCM.
3. No hay tarea periódica que reintente notificaciones no enviadas.
4. Si un token está inválido, se borra correctamente, pero solo después de que FCM responda; hoy nunca se llega a esa respuesta.

**Conclusión:** el worker funciona, pero no puede enviar sin credenciales. La limpieza de tokens existe y está bien implementada, pero no se está ejecutando porque FCM se omite antes.

### 3.4 `fcm.py`

**Inicialización:**

- `credentials_path()` lee `FIREBASE_CREDENTIALS`.
- `is_configured()` exige que la variable exista y que el archivo exista.
- `_firebase_app()` inicializa Firebase Admin SDK de forma lazy con `credentials.Certificate(...)`.
- `send()` usa `messaging.send_each_for_multicast`.
- El envío es **síncrono** dentro de Celery; para la petición HTTP es asíncrono porque corre en el worker.

**Si faltan credenciales:**

- No lanza excepción.
- Registra `push skipped: FIREBASE_CREDENTIALS not configured`.
- Devuelve `PushResult(0, ())`.
- El inbox sigue funcionando.

**Manejo de tokens inválidos:**

- Captura `messaging.UnregisteredError`, `messaging.SenderIdMismatchError` y `exceptions.InvalidArgumentError`.
- Verificado en la versión instalada `firebase-admin 7.8.0`: `messaging.UnregisteredError` y `messaging.SenderIdMismatchError` existen.
- Los tokens inválidos se devuelven en `stale_tokens` y `tasks.py` los borra.

**Conclusión:** la implementación de FCM es correcta, salvo que el archivo de credenciales no existe. No hay un bug de clase de excepción.

---

## 4. Auditoría del móvil

Archivo: `mobile/lib/core/notifications/push_messaging.dart`.

### 4.1 Obtención del token

- `init()` llama a `Firebase.initializeApp()`.
- Si falla, deja `_enabled = false` y no registra nada.
- En `signedIn()` pide permiso con `requestPermission()`.
- Obtiene el token con `getToken()`.
- Llama a `_register()`.

### 4.2 `onTokenRefresh`

**Sí existe:**

```dart
messaging.onTokenRefresh.listen((token) {
  _token = token;
  unawaited(_register());
});
```

Cuando FCM rota el token, actualiza `_token` y vuelve a registrar.

**Riesgo:** `unawaited(_register())` no tiene `catchError`; si el registro falla por red, el error queda sin manejar y no hay reintento posterior.

### 4.3 Registro al iniciar sesión

**Sí existe:**

- `session.onSignedIn = (_) => signedIn();`
- Si la sesión se restaura, `init()` llama a `signedIn()` si `session.account != null`.
- `_register()` llama a `api.registerPushDevice(...)`.

**Problema confirmado en datos:** el token sigue en admin, no en instructor. Eso indica que, en la práctica, el registro del instructor no completó. Las causas posibles son:

- La app estaba offline o el backend no era accesible al iniciar sesión.
- `getToken()` falló o devolvió null.
- `session.authorized()` falló al renovar/validar el token.
- La app se abrió con una sesión restaurada y el registro falló sin reintento.

El código atrapa el error y solo hace `debugPrint('Push token not registered: ...')`; no hay reintento al recuperar conectividad.

### 4.4 Cierre de sesión

**Sí intenta borrar el token:**

```dart
await session.authorized((account) =>
  session.api.removePushDevice(account, token)
).timeout(const Duration(seconds: 4));
```

**Riesgo:** si está offline o la petición falla, el token queda en el servidor. El comentario del código dice que “el servidor lo olvida cuando la próxima cuenta se registra”, pero hasta que eso ocurra el teléfono puede seguir recibiendo avisos de la cuenta anterior. Además, los listeners de FCM siguen activos tras cerrar sesión.

### 4.5 Primer plano, segundo plano y cerrada

- **Primer plano:** `_foreground` recibe el mensaje y llama a `LocalNotifications.showMessage`.
- **Segundo plano/cerrada:** Android muestra la notificación del payload `notification` si el permiso está concedido y el canal existe.
- El manifest tiene `POST_NOTIFICATIONS` y el canal `syncdance_general`.

**Conclusión:** el cliente está preparado, pero el registro del instructor no está reflejado en la base. No se puede saber si el token “caducó” porque el servidor nunca intentó usarlo.

---

## 5. Causas ordenadas por impacto

### P0: falta el archivo de credenciales de Firebase

**Archivo:** `backend/secrets/firebase-admin.json`  
**Variable:** `FIREBASE_CREDENTIALS=/app/secrets/firebase-admin.json`  
**Efecto:** todas las tareas de push terminan como “skipped”. El inbox funciona, pero nunca sale un push.

### P1: token asociado a otra cuenta

**Evidencia:** `PushDevice.user_id = 1 (admin)` y la app está logueada como instructor (`user 2`).  
**Efecto:** si se dispara un evento para instructor, el worker no encuentra tokens para él. Aunque el token sea válido, está asociado a otra cuenta.

### P2: no hay alumnos ni inscripciones

**Evidencia:** `students=0`.  
**Efecto:** eventos como “nueva tarea” o “tarea vence mañana” no tienen destinatarios. Probar esos eventos no puede producir push aunque FCM esté configurado.

### P3: registro móvil sin reintento

El registro se intenta al iniciar sesión y al rotar el token, pero si falla por red no se reintenta. Un inicio de sesión offline deja el token anterior o ninguno.

### P4: sin retry de FCM

Un error transitorio de FCM deja `pushed_at=None` y no se reintenta automáticamente. No es la causa actual, pero afectará la confiabilidad.

---

## 6. Plan de acción, sin modificar código todavía

### Fase 1: configurar FCM en el servidor

1. Entrar a Firebase Console con la cuenta del proyecto **SyncDance** (`syncdance-d6457`).
2. Abrir **Configuración del proyecto** → **Cuentas de servicio**.
3. Elegir **Firebase Admin SDK** → **Generar nueva clave privada**.
4. Descargar el JSON.
5. Crear la carpeta:

```bash
mkdir -p backend/secrets
```

6. Guardar el archivo como:

```text
backend/secrets/firebase-admin.json
```

7. Verificar que `.gitignore` siga ignorando `backend/secrets/`. No subir el JSON al repositorio.
8. Confirmar que el `.env` tenga:

```env
FIREBASE_CREDENTIALS=/app/secrets/firebase-admin.json
```

9. Reiniciar backend y Celery:

```bash
docker compose up -d backend celery
```

10. Verificar desde el contenedor:

```bash
docker compose exec backend python -c \
  "from apps.notifications import fcm; print(fcm.credentials_path(), fcm.is_configured())"
```

Debe salir la ruta y `True`.

### Fase 2: corregir la asociación del token

1. Abrir la app como **instructor** con red disponible.
2. Iniciar sesión de nuevo o cerrar/abrir sesión para disparar `onSignedIn`.
3. Verificar en base:

```bash
docker compose exec backend python manage.py shell -c \
  "from apps.notifications.models import PushDevice; print(list(PushDevice.objects.values('id','user_id','platform','app_version','last_seen_at')))"
```

Debe aparecer `user_id=2` (instructor), no `user_id=1` (admin).

Si sigue en admin:

- Cerrar sesión en la app.
- Borrar la fila antigua solo si se va a registrar de nuevo:

```bash
docker compose exec backend python manage.py shell -c \
  "from apps.notifications.models import PushDevice; PushDevice.objects.filter(id=1).delete()"
```

- Volver a iniciar sesión como instructor.
- Revisar el log móvil con `adb logcat` si el registro sigue fallando.

### Fase 3: probar con un evento que sí tenga destinatario

No probar “nueva tarea” mientras no existan alumnos.

Opciones:

**A. Evento para instructor:** subir un video maestro y esperar `REFERENCE_READY` o `REFERENCE_FAILED`.

**B. Evento para admin:** publicar una nueva versión del APK o generar un error nuevo.

**C. Prueba controlada por shell:** crear una notificación para el instructor y ejecutar la tarea.

Ejemplo conceptual:

```bash
docker compose exec backend python manage.py shell -c \
  "from apps.accounts.models import User; from apps.notifications.services import notify; from apps.notifications.models import Notification; u=User.objects.get(username='catalogo'); notify([u], kind=Notification.Kind.SESSION_NOTE, title='Prueba push', body='Prueba de cadena completa', route='/courses', dedupe_key='test:push:1')"
```

Luego verificar:

```bash
docker compose logs --tail=100 celery
```

Debe aparecer el envío y no `push skipped`.

### Fase 4: verificar la base después del envío

```bash
docker compose exec backend python manage.py shell -c \
  "from apps.notifications.models import Notification, PushDevice; print('devices', PushDevice.objects.count()); print('unpushed', Notification.objects.filter(pushed_at__isnull=True).count()); print('pushed', Notification.objects.filter(pushed_at__isnull=False).count())"
```

Resultado esperado:

- `devices` con el usuario correcto.
- `unpushed` baja.
- `pushed` sube.
- El token inválido se borra si FCM responde `UnregisteredError`.

### Fase 5: probar los tres estados de la app

1. **Primer plano:** debe aparecer la notificación local por `onMessage`.
2. **Segundo plano:** Android debe mostrar la notificación del payload.
3. **Cerrada:** al tocar, `getInitialMessage()` debe abrir la ruta.

En Android 13+ confirmar que el permiso de notificaciones esté concedido.

---

## 7. Cómo comprobar si el token “caducó”

No se puede concluir todavía. El token no fue enviado a FCM porque el servidor se saltó el envío.

Después de configurar credenciales:

- Si FCM responde éxito: el token era válido.
- Si FCM responde `UnregisteredError`: el token ya no existe; el código lo borra y la app debe registrar uno nuevo al abrir sesión.
- Si FCM responde `SenderIdMismatchError`: el JSON del servidor pertenece a otro proyecto Firebase que el `google-services.json` del APK.
- Si FCM responde `InvalidArgumentError`: token malformado o credencial/proyecto incorrecto.
- Si FCM responde error de red/cuota: no se borra el token; el aviso queda sin push y no se reintenta.

---

## 8. Preguntas de entorno respondidas

| Pregunta | Respuesta |
|---|---|
| ¿Existe `backend/secrets/firebase-admin.json`? | **No** |
| ¿Está referenciado en `.env`? | Sí: `/app/secrets/firebase-admin.json` |
| ¿Emulador o teléfono físico? | Teléfono físico `22041216G`, Android 14 |
| ¿Estado de la app al probar? | Primer plano |
| ¿Cuenta en el teléfono? | Instructor |
| ¿Token registrado? | Sí, pero pertenece a admin (id 1) |
| ¿Hay alumnos? | No, `students=0` |
| ¿Notificaciones en inbox? | Sí, 2, ambas sin push |

---

## 9. Cambios recomendados después de validar (no aplicados)

1. Añadir reintento con backoff en `send_notifications` para errores transitorios.
2. Reintentar el registro del token al recuperar conectividad o al abrir la app, no solo al iniciar sesión.
3. Manejar el error de `unawaited(_register())` en `onTokenRefresh`.
4. Al cerrar sesión, borrar el token localmente y detener listeners; si no hay red, encolar la eliminación.
5. Añadir telemetría visible para `push skipped` y `push failed`.
6. Considerar una tarea periódica que reintente notificaciones con `pushed_at=None` y token válido.
7. Añadir una prueba de integración que configure un FCM falso y verifique que `pushed_at` cambia.

---

## 10. Conclusión

La cadena no se rompe en el evento ni en el inbox: se rompe en **FCM**, porque el servidor no tiene el archivo de credenciales. El segundo problema es de **identidad del token**: el teléfono está registrado como admin aunque la app está logueada como instructor. El token no ha demostrado estar caducado; simplemente nunca se usó.

Orden correcto para resolver:

1. Colocar `firebase-admin.json`.
2. Reiniciar backend y Celery.
3. Iniciar sesión como instructor con red.
4. Confirmar `PushDevice.user_id=2`.
5. Probar un evento dirigido al instructor.
6. Revisar `pushed_at` y logs de Celery.
7. Solo después probar token refresh, logout y segundo plano.
