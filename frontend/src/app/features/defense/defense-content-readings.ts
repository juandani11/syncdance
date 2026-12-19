import { DefenseCategory } from './defense-content';

export interface ReadingQuestion {
  id: string;
  question: string;
  options: string[];
  answer: string;
  explanation: string;
}

export interface Reading {
  id: string;
  category: DefenseCategory;
  title: string;
  paragraphs: string[];
  flow: string[];
  questions: ReadingQuestion[];
}

export const READINGS: Reading[] = [
  {
    id: 'read-ia-1',
    category: 'ia',
    title: 'Cómo ve el cuerpo la app',
    paragraphs: [
      'La app usa la cámara frontal y un modelo de Google ML Kit que viene incluido en el teléfono. El modelo detecta 33 puntos del cuerpo: cara, hombros, codos, muñecas, caderas, rodillas y tobillos. La inferencia ocurre en el dispositivo, sin clave y sin subir imágenes a la nube.',
      'Antes de medir, una compuerta revisa que se vean 13 articulaciones obligatorias, que estén dentro del cuadro y con confianza suficiente. Después pide un segundo quieto y al menos 8 muestras válidas para calibrar la escala del torso. Con eso, la distancia al teléfono deja de alterar la comparación.',
      'El análisis es 2D: se usan ángulos y posiciones proyectadas. La profundidad que entrega la cámara se descarta porque su escala no está validada. Si no hay evidencia, el sistema no inventa un cero.',
    ],
    flow: [
      'La cámara captura la imagen',
      'ML Kit detecta 33 puntos en el teléfono',
      'La compuerta exige 13 articulaciones y confianza',
      'La persona se queda quieta 1 segundo',
      'Se fija la escala del torso',
      'La práctica queda lista para comparar',
    ],
    questions: [
      {
        id: 'rq-ia1-1',
        question: '¿Dónde se ejecuta la detección de los 33 puntos?',
        options: [
          'En el teléfono con ML Kit',
          'En el servidor con MediaPipe',
          'En una API en la nube',
          'En PostgreSQL',
        ],
        answer: 'En el teléfono con ML Kit',
        explanation: 'El modelo está incluido en la app y trabaja con la cámara localmente.',
      },
      {
        id: 'rq-ia1-2',
        question: '¿Qué necesita la calibración del encuadre?',
        options: [
          '1 segundo quieto y 8 muestras válidas',
          '3 segundos y 30 muestras',
          'Solo mostrar la cara',
          'Un botón de confirmación manual',
        ],
        answer: '1 segundo quieto y 8 muestras válidas',
        explanation: 'La cuenta de 3 segundos es la salida posterior, no la calibración.',
      },
      {
        id: 'rq-ia1-3',
        question: '¿Qué se hace con la profundidad (z)?',
        options: [
          'Se descarta; el análisis es 2D',
          'Se usa para un análisis 3D',
          'Se envía al servidor',
          'Se guarda en la base',
        ],
        answer: 'Se descarta; el análisis es 2D',
        explanation: 'La escala de la profundidad no está validada para comparar.',
      },
    ],
  },
  {
    id: 'read-ia-2',
    category: 'ia',
    title: 'Cómo se calcula la corrección',
    paragraphs: [
      'La comparación usa seis ángulos (codos, hombros y rodillas) y doce posiciones normalizadas. Busca la muestra de referencia más cercana en una ventana de ±200 ms respecto al tiempo del video. El puntaje combina la similitud angular y la de posición con el mismo peso.',
      'Las correcciones no aparecen en cada frame. Un aviso necesita persistir 400 ms y al menos 4 muestras; se muestra 1,2 segundos y luego hay 1,5 segundos de descanso por región. Solo se muestra una indicación a la vez, la más importante.',
      'El modo juego agrupa las comparaciones en movimientos, exige evidencia suficiente y convierte el resultado en PERFECT, GREAT, GOOD o MISS, con combo y estrellas. Lo que no se pudo medir queda sin calificar, no como fallo.',
    ],
    flow: [
      'Se compara la pose con la referencia',
      'Se calcula el error de ángulos y posiciones',
      'Se obtiene un score de 0 a 100',
      'Las reglas detectan un error persistente',
      'Se muestra un solo aviso con sus joints',
      'El resumen guarda score, tramos y avisos',
    ],
    questions: [
      {
        id: 'rq-ia2-1',
        question: '¿Qué ventana temporal usa la comparación?',
        options: ['±200 ms', '±20 ms', '±2 segundos', 'Todo el video'],
        answer: '±200 ms',
        explanation: 'Se busca la muestra de referencia más cercana dentro de esa ventana.',
      },
      {
        id: 'rq-ia2-2',
        question: '¿Cuándo aparece un aviso de corrección?',
        options: ['Tras 400 ms y 4 muestras', 'En cada frame', 'Solo al final', 'Cada 10 segundos'],
        answer: 'Tras 400 ms y 4 muestras',
        explanation: 'La persistencia evita avisos por ruido; luego hay cooldown por región.',
      },
      {
        id: 'rq-ia2-3',
        question: '¿Qué pasa si no hay evidencia suficiente?',
        options: [
          'El valor es null y no se puntúa',
          'Se asigna cero',
          'Se inventa un promedio',
          'Se bloquea la práctica',
        ],
        answer: 'El valor es null y no se puntúa',
        explanation: 'No ser visto no es un error; el sistema prefiere no puntuar.',
      },
    ],
  },
  {
    id: 'read-push',
    category: 'push',
    title: 'El recorrido completo de un push',
    paragraphs: [
      'Al iniciar sesión, la app pide permiso de notificaciones y registra el token de Firebase de ese teléfono. El servidor lo guarda en PushDevice, asociado a la cuenta y a la versión de la app. Si otra cuenta entra en el teléfono, el token se mueve a ella; al cerrar sesión se elimina.',
      'Cuando ocurre un evento, el servidor primero guarda el aviso en la bandeja de la persona, con una clave de deduplicación. Después de confirmar la transacción, una tarea de Celery envía el push por FCM. Si Firebase falla, el aviso sigue en la bandeja.',
      'El push solo lleva título, texto, tipo y la ruta de la pantalla a abrir. No incluye imágenes, poses, audio ni credenciales. Si no hay Firebase, la bandeja y los recordatorios locales siguen funcionando.',
    ],
    flow: [
      'La persona inicia sesión',
      'La app pide permiso y obtiene el token FCM',
      'El token se registra en PushDevice',
      'Ocurre un evento y se guarda el aviso en la bandeja',
      'Celery envía el push después del commit',
      'FCM entrega al teléfono',
      'Al tocar, la app abre la ruta indicada',
    ],
    questions: [
      {
        id: 'rq-push-1',
        question: '¿Qué se guarda primero: el push o el aviso en la bandeja?',
        options: ['El aviso en la bandeja', 'El push', 'El token', 'El APK'],
        answer: 'El aviso en la bandeja',
        explanation: 'La bandeja es la fuente de verdad; el push es una copia.',
      },
      {
        id: 'rq-push-2',
        question: '¿Qué pasa si FCM falla?',
        options: [
          'El aviso sigue en la bandeja',
          'Se pierde el aviso',
          'Se borra la cuenta',
          'Se bloquea la app',
        ],
        answer: 'El aviso sigue en la bandeja',
        explanation: 'El fallo de envío no elimina el contenido guardado.',
      },
      {
        id: 'rq-push-3',
        question: '¿Qué información viaja en el push?',
        options: [
          'Título, texto, tipo y ruta',
          'El video de la práctica',
          'Los puntos del cuerpo',
          'La contraseña',
        ],
        answer: 'Título, texto, tipo y ruta',
        explanation: 'No viajan datos sensibles ni imágenes.',
      },
      {
        id: 'rq-push-4',
        question: '¿Qué ocurre al cerrar sesión?',
        options: [
          'Se elimina el token de ese teléfono',
          'El token se queda para siempre',
          'Se borra la bandeja',
          'Se desinstala FCM',
        ],
        answer: 'Se elimina el token de ese teléfono',
        explanation: 'Ese teléfono deja de recibir avisos de la cuenta.',
      },
    ],
  },
  {
    id: 'read-publish',
    category: 'doc',
    title: 'De un video a una rutina publicada',
    paragraphs: [
      'El instructor sube el video maestro desde el estudio. El servidor valida formato, tamaño, duración y resolución antes de aceptarlo. Después, Celery procesa el video con MediaPipe y genera una referencia versionada con checksum, video ligero de 720p y miniatura.',
      'Antes de publicar, el estudio muestra un informe de calidad: porcentaje de muestras con una sola persona medible y tramos problemáticos. Publicar exige derechos de la música declarados, una referencia lista y calidad suficiente (80 % como umbral provisional).',
      'Al publicar, el compás y los pasos se congelan en la versión de referencia. Si después se cambia el video, la rutina vuelve a borrador y hay que revisar el primer tiempo. Si solo cambian los pasos, se crea una versión nueva reutilizando los archivos.',
    ],
    flow: [
      'Subir el video maestro',
      'Validar formato, tamaño y duración',
      'Procesar la referencia en el servidor',
      'Revisar el informe de calidad',
      'Declarar derechos y elegir cursos',
      'Publicar y congelar compás y pasos',
    ],
    questions: [
      {
        id: 'rq-pub-1',
        question: '¿Qué ocurre si se publica sin declarar derechos de la música?',
        options: [
          'No se permite publicar',
          'Se publica igual',
          'Se borra la rutina',
          'Se envía a revisión',
        ],
        answer: 'No se permite publicar',
        explanation: 'La declaración de derechos es obligatoria antes de publicar.',
      },
      {
        id: 'rq-pub-2',
        question: '¿Qué porcentaje de una sola persona se exige para publicar?',
        options: ['80 %', '50 %', '100 %', '10 %'],
        answer: '80 %',
        explanation: 'Es un umbral provisional hasta la validación física.',
      },
      {
        id: 'rq-pub-3',
        question: '¿Qué pasa si se cambia solo el compás o los pasos?',
        options: [
          'Se crea una versión nueva reutilizando archivos',
          'Se reprocesa el video completo',
          'Se borra la referencia',
          'Se publica sin versión',
        ],
        answer: 'Se crea una versión nueva reutilizando archivos',
        explanation: 'Una versión READY no se edita; se reutilizan análisis, video y miniatura.',
      },
    ],
  },
  {
    id: 'read-offline',
    category: 'priv',
    title: 'Qué pasa cuando no hay internet',
    paragraphs: [
      'La app descarga la referencia y el video una vez, verifica el checksum y los guarda por cuenta y servidor. Con eso, la práctica funciona sin red: la cámara y la comparación ocurren en el teléfono.',
      'Al terminar, el resumen se guarda localmente. Cuando vuelve la conexión, una cola envía los resúmenes pendientes de la más antigua a la más nueva. Cada resumen tiene un UUID: reenviarlo no duplica la práctica y otro UUID de otra cuenta se rechaza.',
      'La mejor marca y la tendencia solo usan prácticas comparables: misma referencia, mismo modo de seguimiento, misma velocidad y cobertura suficiente. Los huecos sin datos no se convierten en cero.',
    ],
    flow: [
      'Descargar referencia y video',
      'Verificar checksum',
      'Practicar sin red',
      'Guardar el resumen local',
      'Reconectar',
      'Sincronizar la cola idempotente',
    ],
    questions: [
      {
        id: 'rq-off-1',
        question: '¿Qué se necesita para practicar sin internet?',
        options: ['La rutina ya descargada', 'El servidor encendido', 'Firebase', 'Un PDF'],
        answer: 'La rutina ya descargada',
        explanation: 'La práctica es local; el resumen se sincroniza después.',
      },
      {
        id: 'rq-off-2',
        question: '¿Cómo evita la cola duplicar una práctica?',
        options: ['Con un UUID idempotente', 'Con un PDF', 'Con un pago', 'Con WebSockets'],
        answer: 'Con un UUID idempotente',
        explanation: 'Reenviar el mismo UUID devuelve la copia guardada.',
      },
      {
        id: 'rq-off-3',
        question: '¿Qué prácticas cuentan para la mejor marca?',
        options: [
          'Solo las comparables y con cobertura suficiente',
          'Todas sin filtro',
          'Solo las del instructor',
          'Solo las más rápidas',
        ],
        answer: 'Solo las comparables y con cobertura suficiente',
        explanation: 'Mezclar versiones, modos o velocidades haría la tendencia engañosa.',
      },
    ],
  },
  {
    id: 'read-auth',
    category: 'arq',
    title: 'Sesión, tokens y permisos',
    paragraphs: [
      'El login entrega un access token corto (15 minutos) y un refresh token largo (30 días). El refresh rota: al usarlo, el servidor entrega uno nuevo y el anterior deja de servir. La app móvil guarda identidad y refresh en almacenamiento seguro; el panel web usa sessionStorage y cierra la sesión al cerrar la pestaña.',
      'Cuando una petición recibe 401, el cliente renueva una sola vez y reintenta. Varias peticiones simultáneas comparten el mismo refresh para no gastar el token rotado. Si el refresh falla, se limpia la sesión y se pide ingresar de nuevo.',
      'Los permisos separan alumno, instructor y administración. El servidor aplica límites: login por cuenta, registro por IP, recuperación por correo, códigos de curso por cuenta y borrado de cuenta.',
    ],
    flow: [
      'El usuario inicia sesión',
      'Recibe access y refresh',
      'Usa el access en las peticiones',
      'Un 401 dispara la renovación',
      'El refresh rota y se guarda',
      'Se reintenta una vez',
    ],
    questions: [
      {
        id: 'rq-auth-1',
        question: '¿Cuánto dura el access token?',
        options: ['15 minutos', '30 días', '1 año', '5 minutos'],
        answer: '15 minutos',
        explanation: 'El refresh dura 30 días y rota al usarse.',
      },
      {
        id: 'rq-auth-2',
        question: '¿Qué pasa si varias peticiones reciben 401 a la vez?',
        options: [
          'Comparten un solo refresh',
          'Cada una pide un refresh',
          'Se cierra la app',
          'Se borra la cuenta',
        ],
        answer: 'Comparten un solo refresh',
        explanation: 'El refresh es de un solo uso; compartirlo evita invalidarlo.',
      },
      {
        id: 'rq-auth-3',
        question: '¿Dónde guarda la sesión la web?',
        options: ['sessionStorage', 'localStorage', 'La URL', 'El APK'],
        answer: 'sessionStorage',
        explanation: 'Cerrar la pestaña cierra la sesión del panel.',
      },
    ],
  },
  {
    id: 'read-studio',
    category: 'arq',
    title: 'El estudio del instructor',
    paragraphs: [
      'El instructor entra al estudio y ve solo sus rutinas, con su estado: borrador, procesando, con error, lista para publicar, publicada en cursos o en el catálogo. Puede crear una rutina, editar sus datos, reemplazar el video y borrarla con restricciones.',
      'Desde el detalle revisa el informe de calidad, elige cursos, declara derechos y publica. También puede proponer una rutina publicada al catálogo; la administración la revisa y la aprueba o rechaza con un motivo que el instructor lee en su estudio.',
      'El editor de compás y pasos permite marcar el tempo con toques, ajustar el primer tiempo, crear pasos con nombre y duración y comprobar el metrónomo. Publicar congela ese borrador en la referencia que descargan los alumnos.',
    ],
    flow: [
      'Subir la rutina',
      'Esperar la referencia y revisar calidad',
      'Elegir cursos y declarar derechos',
      'Publicar en los cursos',
      'Proponer al catálogo si se desea',
      'Revisar el resultado de la propuesta',
    ],
    questions: [
      {
        id: 'rq-studio-1',
        question: '¿Qué ve un instructor en Mis rutinas?',
        options: [
          'Solo sus rutinas, con su estado',
          'Todas las rutinas de la plataforma',
          'Los pagos',
          'Los usuarios',
        ],
        answer: 'Solo sus rutinas, con su estado',
        explanation: 'El estudio filtra por instructor; la administración ve todo en el panel.',
      },
      {
        id: 'rq-studio-2',
        question: '¿Quién aprueba una propuesta al catálogo?',
        options: ['La administración', 'El instructor', 'El alumno', 'FCM'],
        answer: 'La administración',
        explanation: 'El instructor propone; la administración revisa y responde.',
      },
      {
        id: 'rq-studio-3',
        question: '¿Qué hace publicar con el compás y los pasos?',
        options: [
          'Los congela en la referencia',
          'Los borra',
          'Los envía por push',
          'Los convierte en PDF',
        ],
        answer: 'Los congela en la referencia',
        explanation:
          'La versión READY no se edita; un cambio crea otra versión reutilizando archivos.',
      },
    ],
  },
  {
    id: 'read-courses',
    category: 'arq',
    title: 'Cursos, tareas y progreso',
    paragraphs: [
      'El instructor crea un curso y comparte su código. El alumno se une desde la app y ve las rutinas publicadas en ese curso, las tareas con su meta de estrellas y las observaciones del instructor.',
      'Una tarea se asigna al curso completo, no a un alumno individual. El progreso se calcula con la mejor marca sincronizada del alumno. El instructor ve un mapa por paso con el último resultado de cada alumno; con 3 alumnos o más aparecen mediana, proporción bajo 50 y errores frecuentes.',
      'El instructor puede calificar una práctica de 1 a 5 y dejar un comentario que el alumno lee como observación. La concordancia entre esa calificación y el score de la app se calcula con Spearman cuando hay al menos 5 pares.',
    ],
    flow: [
      'El instructor crea el curso',
      'Comparte el código',
      'El alumno se une',
      'Se asigna una tarea con estrellas',
      'El alumno practica y sincroniza',
      'El instructor revisa el mapa y califica',
    ],
    questions: [
      {
        id: 'rq-cour-1',
        question: '¿A quién se asigna una tarea?',
        options: ['Al curso completo', 'A un alumno elegido', 'A la administración', 'A FCM'],
        answer: 'Al curso completo',
        explanation: 'No hay asignación individual en el modelo real.',
      },
      {
        id: 'rq-cour-2',
        question: '¿Con cuántos alumnos se muestran cifras de grupo?',
        options: ['3 o más', '1', '2', '10'],
        answer: '3 o más',
        explanation: 'Con menos, solo se muestran resultados individuales.',
      },
      {
        id: 'rq-cour-3',
        question: '¿Cuándo se calcula la concordancia?',
        options: ['Con 5 pares o más', 'Con 1 par', 'Siempre', 'Nunca'],
        answer: 'Con 5 pares o más',
        explanation: 'Con menos no hay Spearman; sería una suposición.',
      },
    ],
  },
  {
    id: 'read-doc',
    category: 'doc',
    title: 'El documento oficial frente a la app',
    paragraphs: [
      'El documento oficial nació con un flujo de “grabar y subir el intento” para analizarlo en el servidor. La app final eligió live-first: la cámara se analiza en el teléfono y no se sube el video. Ese cambio explica por qué tantos casos de uso y diagramas no coinciden.',
      'El documento también promete 3D, puntaje multimodal, pagos/QR/blockchain y PDF. Nada de eso está implementado; son planteamiento o roadmap. El anexo menciona NestJS, Next.js, Expo y FastAPI por error de plantilla; el stack real es Django/DRF, Angular y Flutter.',
      'La defensa correcta no oculta las diferencias: entrega una fe de erratas, explica el cambio a live-first y demuestra solo lo que existe. Cuando el documento y el código difieren, gana el código.',
    ],
    flow: [
      'Leer el flujo del documento',
      'Identificar qué parte sigue vigente',
      'Marcar lo implementado distinto',
      'Marcar lo que es roadmap',
      'Regenerar diagramas',
      'Presentar con transparencia',
    ],
    questions: [
      {
        id: 'rq-doc-1',
        question: '¿Cuál es el flujo real de la app?',
        options: [
          'Comparación en vivo en el teléfono',
          'Subida de intentos al servidor',
          'Pagos por QR',
          'Análisis 3D',
        ],
        answer: 'Comparación en vivo en el teléfono',
        explanation: 'El video del alumno no se graba ni se sube.',
      },
      {
        id: 'rq-doc-2',
        question: '¿Qué stack menciona el anexo por error?',
        options: [
          'NestJS, Next.js, Expo y FastAPI',
          'Django, Angular y Flutter',
          'PostgreSQL y Redis',
          'JWT y FCM',
        ],
        answer: 'NestJS, Next.js, Expo y FastAPI',
        explanation: 'Es material de plantilla; el stack real es Django, Angular y Flutter.',
      },
      {
        id: 'rq-doc-3',
        question: '¿Qué gana cuando el documento y el código difieren?',
        options: ['El código implementado', 'El documento', 'El jurado', 'El PDF'],
        answer: 'El código implementado',
        explanation: 'La defensa se basa en lo demostrable y reconoce lo pendiente.',
      },
    ],
  },
  {
    id: 'read-diagrams',
    category: 'doc',
    title: 'Diagramas y base de datos del documento',
    paragraphs: [
      'Los diagramas de clases Sprint 1 a 4 describen intentos, jobs, poses por frame y recomendaciones. El modelo real usa sesiones, referencias versionadas, cursos y notificaciones. Por eso esos diagramas deben regenerarse, no presentarse como si fueran el sistema actual.',
      'El diagrama de despliegue pone Flutter dentro del servidor y omite Caddy, nginx, Redis y Celery. El diagrama de componente principal es de otro proyecto (Spring Boot/UML) y debe eliminarse. El proyecto Enterprise Architect contiene 262 diagramas y 1 479 objetos del diseño inicial.',
      'La base de datos del documento tiene tablas como ATTEMPT, ANALYSIS_JOB y ROUTINE_FEATURE. En el código se reemplazan por DanceSession, el procesamiento Celery de referencias y RoutineReference. Además faltan Course, Enrollment, Notification y PushDevice.',
    ],
    flow: [
      'Revisar el diagrama de clases',
      'Compararlo con los modelos reales',
      'Marcar el diagrama como obsoleto',
      'Regenerarlo con el modelo real',
      'Revisar despliegue y componentes',
      'Eliminar el diagrama ajeno',
    ],
    questions: [
      {
        id: 'rq-diag-1',
        question: '¿Qué modelo reemplaza a ATTEMPT?',
        options: ['DanceSession y sus hijos', 'User', 'Course', 'AppRelease'],
        answer: 'DanceSession y sus hijos',
        explanation: 'TimelineSegment, StepResult, FeedbackCount, GameResult y ErrorEvent.',
      },
      {
        id: 'rq-diag-2',
        question: '¿Qué diagrama es de otro proyecto?',
        options: [
          'El componente principal con Spring Boot/UML',
          'El despliegue',
          'El de paquetes',
          'El de casos de uso',
        ],
        answer: 'El componente principal con Spring Boot/UML',
        explanation: 'Debe eliminarse; no representa SyncDance.',
      },
      {
        id: 'rq-diag-3',
        question: '¿Qué falta en la base de datos del documento?',
        options: ['Course, Enrollment, Notification y PushDevice', 'User', 'Routine', 'Attempt'],
        answer: 'Course, Enrollment, Notification y PushDevice',
        explanation: 'También Assignment, PracticeRating, SessionNote y AppRelease.',
      },
    ],
  },
  {
    id: 'read-privacy',
    category: 'priv',
    title: 'Privacidad: qué sale y qué no',
    paragraphs: [
      'La cámara y el micrófono se procesan en el teléfono. No se graban ni se suben imágenes, video ni audio. Al servidor solo llegan resúmenes numéricos: puntajes, duración, tramos, pasos, avisos y estrellas.',
      'El alumno y los instructores de sus cursos pueden ver su progreso; la administración accede para operar la plataforma. Si el alumno sale de un curso, ese instructor deja de verlo. La cuenta se puede borrar desde la app y la web.',
      'El servidor no expone la carpeta de archivos: las descargas pasan por endpoints con permisos. El APK sí es público. Los reportes de error no incluyen cuenta, imágenes ni datos del cuerpo.',
    ],
    flow: [
      'La cámara analiza en el teléfono',
      'Se descartan las imágenes',
      'Se guarda un resumen local',
      'Se sincroniza solo el resumen',
      'El instructor ve el progreso de su curso',
      'El alumno puede borrar su cuenta',
    ],
    questions: [
      {
        id: 'rq-priv-1',
        question: '¿Qué llega al servidor de una práctica?',
        options: ['Solo resúmenes numéricos', 'El video completo', 'Los frames', 'El audio'],
        answer: 'Solo resúmenes numéricos',
        explanation: 'No se suben imágenes ni audio.',
      },
      {
        id: 'rq-priv-2',
        question: '¿Quién ve el progreso del alumno?',
        options: [
          'El alumno y los instructores de sus cursos',
          'Cualquier usuario',
          'Solo la administración',
          'Nadie',
        ],
        answer: 'El alumno y los instructores de sus cursos',
        explanation:
          'La administración accede para operar; al salir del curso se pierde el acceso.',
      },
      {
        id: 'rq-priv-3',
        question: '¿La carpeta /media es pública?',
        options: [
          'No; las descargas pasan por endpoints con permisos',
          'Sí, para compartir videos',
          'Solo el APK',
          'Solo en desarrollo',
        ],
        answer: 'No; las descargas pasan por endpoints con permisos',
        explanation: 'El APK es la excepción pública intencional.',
      },
    ],
  },
  {
    id: 'read-singing',
    category: 'ia',
    title: 'Cómo funciona el canto',
    paragraphs: [
      'La sección Cantar usa el micrófono y procesa el audio en el teléfono. No se graba ni se sube: YIN estima la frecuencia fundamental y la convierte en nota. La referencia melódica se descarga del servidor y se compara localmente.',
      'La diferencia se mide en cents. Se considera afinado dentro de ±50 cents; se ignoran los extremos de cada nota y se agrupan muestras. Una nota necesita al menos la mitad de muestras cantadas para calificar.',
      'El resumen vocal queda en el teléfono y todavía no se sincroniza. El instructor no escucha la voz del alumno. El puntaje multimodal con baile no existe.',
    ],
    flow: [
      'Permitir micrófono',
      'Capturar audio local',
      'YIN estima la nota',
      'Comparar con la melodía de referencia',
      'Mostrar arriba/abajo en cents',
      'Guardar el resumen vocal',
    ],
    questions: [
      {
        id: 'rq-sing-1',
        question: '¿Dónde se analiza el audio del canto?',
        options: ['En el teléfono', 'En el servidor', 'En PostgreSQL', 'En Caddy'],
        answer: 'En el teléfono',
        explanation: 'El audio no se graba ni se sube.',
      },
      {
        id: 'rq-sing-2',
        question: '¿Qué tolerancia se usa para considerar una nota afinada?',
        options: ['±50 cents', '±5 cents', '±500 cents', 'Sin tolerancia'],
        answer: '±50 cents',
        explanation: 'El umbral es provisional, como los de baile.',
      },
      {
        id: 'rq-sing-3',
        question: '¿El resumen vocal se sincroniza con el servidor?',
        options: ['Todavía no', 'Sí, siempre', 'Solo en Android', 'Solo con FCM'],
        answer: 'Todavía no',
        explanation: 'Queda en el teléfono; el multimodal es roadmap.',
      },
    ],
  },
  {
    id: 'read-deploy',
    category: 'arq',
    title: 'Cómo está desplegado el sistema',
    paragraphs: [
      'En desarrollo todo corre con Docker Compose en un equipo: PostgreSQL, Redis, Django, Celery, celery-beat y nginx. En producción, Caddy termina HTTPS, nginx sirve Angular y hace proxy a gunicorn/Django; PostgreSQL y Redis no publican puertos.',
      'Los archivos (videos, referencias y APK) viven en un volumen del servidor. No se expone /media: las descargas pasan por endpoints con permisos. El APK se publica desde el panel y se descarga desde la landing.',
      'La instancia observada está en Azure y solo deja abiertos 80 y 443. Hay copias diarias de base y archivos; la recomendación es copiarlas fuera del servidor. No hay un proveedor de IA en la nube.',
    ],
    flow: [
      'El navegador entra por HTTPS a Caddy',
      'Caddy pasa a nginx',
      'nginx sirve Angular o hace proxy',
      'gunicorn ejecuta Django',
      'Django consulta PostgreSQL o Redis',
      'La respuesta vuelve al navegador',
    ],
    questions: [
      {
        id: 'rq-dep-1',
        question: '¿Qué servicio termina HTTPS?',
        options: ['Caddy', 'nginx', 'gunicorn', 'Celery'],
        answer: 'Caddy',
        explanation: 'Caddy obtiene el certificado y redirige HTTP a HTTPS.',
      },
      {
        id: 'rq-dep-2',
        question: '¿Qué puertos quedan abiertos en producción?',
        options: ['80 y 443', '8000 y 8085', '5432 y 6379', 'Todos'],
        answer: '80 y 443',
        explanation: 'PostgreSQL, Redis y Django no publican puertos.',
      },
      {
        id: 'rq-dep-3',
        question: '¿Dónde se guardan los videos?',
        options: [
          'En un volumen Docker del servidor',
          'En S3',
          'En la base de datos',
          'En el teléfono del alumno',
        ],
        answer: 'En un volumen Docker del servidor',
        explanation: 'La base guarda metadatos; el volumen guarda archivos y el backup los copia.',
      },
    ],
  },
  {
    id: 'read-validation',
    category: 'demo',
    title: 'Qué falta validar y cómo se mide',
    paragraphs: [
      'El software está completo de punta a punta, pero la precisión del scoring no está validada. Los umbrales de encuadre, calibración, feedback y juego son provisionales. No se debe afirmar precisión sin resultados.',
      'El benchmark de 60 segundos mide captura, inferencias, descartes, p50/p95 y porcentaje de persona detectada. Se cancela si la cámara se pausa o pierde calidad. Es un diagnóstico por teléfono, no un puntaje de baile.',
      'El piloto compara calibración (meta 80 %), concordancia con instructores (0,60 con 5 pares), retención a 4 semanas (40 %) y rutinas por instructor (3). La validación física con baile real es el siguiente paso.',
    ],
    flow: [
      'Ejecutar el benchmark de 60 s',
      'Registrar el rendimiento por teléfono',
      'Medir calibración y concordancia',
      'Observar retención del piloto',
      'Ajustar umbrales con evidencia',
      'Declarar límites con honestidad',
    ],
    questions: [
      {
        id: 'rq-val-1',
        question: '¿Cuál es el estado de la validación física?',
        options: [
          'Pendiente; umbrales provisionales',
          'Completa',
          'Descartada',
          'Delegada al jurado',
        ],
        answer: 'Pendiente; umbrales provisionales',
        explanation: 'Hay protocolo y benchmark, pero no resultados concluyentes.',
      },
      {
        id: 'rq-val-2',
        question: '¿Cuánto dura el benchmark?',
        options: ['60 segundos', '10 segundos', '5 minutos', '1 segundo'],
        answer: '60 segundos',
        explanation: 'Mide captura, inferencia, descartes y percentiles.',
      },
      {
        id: 'rq-val-3',
        question: '¿Cuál es la meta de concordancia del piloto?',
        options: ['0,60 con 5 pares', '0,10 con 1 par', '1,00 exacto', 'No hay meta'],
        answer: '0,60 con 5 pares',
        explanation: 'Se usa Spearman entre calificación y score.',
      },
    ],
  },
  {
    id: 'read-demo',
    category: 'demo',
    title: 'Cómo defender con una demo',
    paragraphs: [
      'La demo recomendada empieza por la landing y el APK, sigue con el ingreso y los roles, y luego muestra el entrenamiento en vivo: calibración, cuenta de 3 segundos, corrección y resumen. Después se practica el movimiento débil y se revisa el historial.',
      'El canto se muestra aparte, con micrófono local. En la web se abre el estudio del instructor (calidad, publicación y compás), el curso con su mapa y el panel con propuestas, piloto y APK.',
      'No se sube un video pesado en vivo ni se afirma 3D, pagos o precisión validada. Si falla la cámara o la red, se usa el video de respaldo y el backend local. La demo cierra con los límites y el roadmap.',
    ],
    flow: [
      'Landing y descarga del APK',
      'Ingreso y roles',
      'Práctica en vivo con calibración',
      'Resumen y práctica del movimiento débil',
      'Estudio del instructor y curso',
      'Panel y cierre con límites',
    ],
    questions: [
      {
        id: 'rq-demo-1',
        question: '¿Por dónde empieza la demo?',
        options: ['Landing y APK', 'Panel de administración', 'Django Admin', 'PDF'],
        answer: 'Landing y APK',
        explanation: 'Muestra el producto y su distribución antes de entrar.',
      },
      {
        id: 'rq-demo-2',
        question: '¿Qué no se debe hacer en la demo?',
        options: [
          'Subir un video pesado en vivo',
          'Practicar una rutina descargada',
          'Mostrar el resumen',
          'Mostrar el panel',
        ],
        answer: 'Subir un video pesado en vivo',
        explanation: 'La rutina debe estar procesada antes de la demo.',
      },
      {
        id: 'rq-demo-3',
        question: '¿Cómo se cierra la demo?',
        options: ['Con límites y roadmap', 'Con pagos', 'Con 3D', 'Con el documento sin cambios'],
        answer: 'Con límites y roadmap',
        explanation: 'La transparencia sostiene la defensa.',
      },
    ],
  },
];
