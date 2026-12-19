export type DefenseCategory = 'ia' | 'doc' | 'push' | 'arq' | 'priv' | 'demo' | 'code';

export interface CategoryInfo {
  id: DefenseCategory;
  label: string;
  short: string;
}

export const CATEGORIES: CategoryInfo[] = [
  { id: 'ia', label: 'IA local', short: 'ML Kit, calibración y comparación' },
  { id: 'doc', label: 'Documento vs. realidad', short: 'Qué cambió y por qué' },
  { id: 'push', label: 'Notificaciones push', short: 'FCM, bandeja y avisos' },
  { id: 'arq', label: 'Arquitectura', short: 'Django, web, datos y despliegue' },
  { id: 'priv', label: 'Privacidad', short: 'Qué sale del teléfono y qué no' },
  { id: 'demo', label: 'Demo y validación', short: 'Cifras defendibles y límites' },
  { id: 'code', label: 'Código y directorios', short: 'Dónde vive cada función' },
];

export const CATEGORY_LABELS: Record<DefenseCategory, string> = {
  ia: 'IA local',
  doc: 'Documento vs. realidad',
  push: 'Notificaciones push',
  arq: 'Arquitectura',
  priv: 'Privacidad',
  demo: 'Demo y validación',
  code: 'Código y directorios',
};

export interface QuizQuestion {
  id: string;
  category: DefenseCategory;
  question: string;
  options: string[];
  answer: string;
  explanation: string;
}

export interface Flashcard {
  id: string;
  category: DefenseCategory;
  front: string;
  back: string;
}

export interface MemoryPair {
  id: string;
  category: DefenseCategory;
  term: string;
  definition: string;
}

export const QUIZ: QuizQuestion[] = [
  {
    id: 'q-ia-1',
    category: 'ia',
    question: '¿Dónde se ejecuta la detección de pose del alumno?',
    options: [
      'En el servidor con MediaPipe',
      'En el teléfono con ML Kit',
      'En una API de IA en la nube',
      'En el navegador con WebGL',
    ],
    answer: 'En el teléfono con ML Kit',
    explanation:
      'El modelo de ML Kit va incluido en la app y trabaja con la cámara en el dispositivo, sin enviar imágenes.',
  },
  {
    id: 'q-ia-2',
    category: 'ia',
    question: '¿Cuántos puntos del cuerpo detecta el modelo?',
    options: ['17 puntos', '25 puntos', '33 puntos', '99 puntos'],
    answer: '33 puntos',
    explanation: 'ML Kit devuelve 33 articulaciones; la app exige 13 para empezar a medir.',
  },
  {
    id: 'q-ia-3',
    category: 'ia',
    question: '¿Cuál es el límite aproximado de inferencias por segundo?',
    options: ['Alrededor de 4', 'Alrededor de 12', 'Alrededor de 30', 'Alrededor de 60'],
    answer: 'Alrededor de 12',
    explanation:
      'La app procesa una inferencia a la vez y descarta frames si pasan menos de 83 ms desde el anterior.',
  },
  {
    id: 'q-ia-4',
    category: 'ia',
    question: '¿Qué necesita la calibración del encuadre?',
    options: [
      '3 segundos y 30 muestras',
      '1 segundo quieto y al menos 8 muestras válidas',
      'Solo mostrar la cara',
      'Un botón de confirmación manual',
    ],
    answer: '1 segundo quieto y al menos 8 muestras válidas',
    explanation:
      'La calibración fija la escala del torso; si la persona se mueve demasiado, la ventana se reinicia.',
  },
  {
    id: 'q-ia-5',
    category: 'ia',
    question: '¿Qué dos familias de medidas se comparan con el maestro?',
    options: [
      '6 ángulos y 12 posiciones normalizadas',
      '8 ángulos y 20 posiciones',
      'Frecuencia cardiaca y ritmo',
      'Solo la altura de las manos',
    ],
    answer: '6 ángulos y 12 posiciones normalizadas',
    explanation:
      'Se combinan ángulos de codos, hombros y rodillas con posiciones de 12 articulaciones normalizadas por el torso.',
  },
  {
    id: 'q-ia-6',
    category: 'ia',
    question: '¿Qué ventana temporal usa la comparación?',
    options: ['±20 ms', '±200 ms', '±2 segundos', 'Todo el video completo'],
    answer: '±200 ms',
    explanation:
      'La app busca la muestra de referencia más cercana dentro de una ventana de dos décimas de segundo.',
  },
  {
    id: 'q-ia-7',
    category: 'ia',
    question: '¿Se usa la profundidad (z) para evaluar?',
    options: [
      'Sí, es un análisis 3D completo',
      'No, el análisis es 2D y la z se descarta',
      'Solo en canto',
      'Solo en el servidor',
    ],
    answer: 'No, el análisis es 2D y la z se descarta',
    explanation:
      'La profundidad de la cámara no tiene una escala validada; el producto usa geometría 2D explicable.',
  },
  {
    id: 'q-ia-8',
    category: 'ia',
    question: '¿Para qué usa el servidor MediaPipe?',
    options: [
      'Para analizar en vivo al alumno',
      'Para procesar el video maestro y crear la referencia',
      'Para enviar push',
      'Para generar pagos',
    ],
    answer: 'Para procesar el video maestro y crear la referencia',
    explanation:
      'El worker procesa el video del instructor una vez y publica una referencia versionada que el teléfono descarga.',
  },
  {
    id: 'q-ia-9',
    category: 'ia',
    question: '¿Se envían imágenes o video del alumno al servidor?',
    options: [
      'Sí, siempre',
      'Solo si el alumno lo autoriza',
      'No; solo se sincronizan resúmenes numéricos',
      'Solo en modo juego',
    ],
    answer: 'No; solo se sincronizan resúmenes numéricos',
    explanation:
      'La cámara se analiza en el teléfono. Al servidor llegan puntajes, duración, avisos y estrellas, no imágenes.',
  },
  {
    id: 'q-ia-10',
    category: 'ia',
    question: '¿Qué papel tiene la IA en el puntaje?',
    options: [
      'Pone la nota final con un modelo generativo',
      'Detecta la pose; el puntaje lo calcula geometría explicable',
      'Decide si el alumno aprobó la clase',
      'Solo embellece la interfaz',
    ],
    answer: 'Detecta la pose; el puntaje lo calcula geometría explicable',
    explanation:
      'La IA ve el cuerpo; la comparación usa ángulos y distancias, lo que permite explicar cada corrección.',
  },
  {
    id: 'q-ia-11',
    category: 'ia',
    question: '¿Cuántas articulaciones se exigen para empezar a medir?',
    options: ['6', '13', '20', '33'],
    answer: '13',
    explanation:
      'La compuerta exige nariz, hombros, codos, muñecas, caderas, rodillas y tobillos dentro del cuadro y con confianza.',
  },
  {
    id: 'q-ia-12',
    category: 'ia',
    question: '¿Cuánto dura la cuenta regresiva antes de bailar?',
    options: ['1 segundo', '2 segundos', '3 segundos', '5 segundos'],
    answer: '3 segundos',
    explanation:
      'Después de calibrar, la app da 3, 2, 1. Si se pierde la medición, la cuenta se cancela.',
  },
  {
    id: 'q-ia-13',
    category: 'ia',
    question: '¿Cuándo se muestra una corrección en vivo?',
    options: [
      'En cada frame',
      'Tras 400 ms y 4 muestras; 1,2 s visible y 1,5 s de cooldown',
      'Solo al final de la práctica',
      'Cada 10 segundos',
    ],
    answer: 'Tras 400 ms y 4 muestras; 1,2 s visible y 1,5 s de cooldown',
    explanation:
      'El sistema evita saturar: una sola indicación a la vez, con persistencia, histéresis y descanso por región.',
  },
  {
    id: 'q-ia-14',
    category: 'ia',
    question: '¿Qué ocurre si no hay evidencia suficiente?',
    options: [
      'Se asigna cero',
      'Se inventa un valor medio',
      'El valor es null y no se puntúa',
      'Se bloquea la cuenta',
    ],
    answer: 'El valor es null y no se puntúa',
    explanation:
      'No ser visto no es un error. El sistema prefiere no puntuar antes que inventar un cero.',
  },
  {
    id: 'q-ia-15',
    category: 'ia',
    question: '¿Cómo se compone el score de 0 a 100?',
    options: [
      'Solo por tiempo',
      'Media de la similitud de ángulos y de posiciones',
      'Por cantidad de pasos',
      'Por estrellas de otros usuarios',
    ],
    answer: 'Media de la similitud de ángulos y de posiciones',
    explanation:
      'Ambas métricas se calculan sobre la misma muestra de referencia y se promedian con pesos iguales provisionales.',
  },
  {
    id: 'q-ia-16',
    category: 'ia',
    question: '¿La app usa un modelo generativo o un LLM para corregir?',
    options: [
      'Sí, con una clave de API en la app',
      'Sí, pero solo en Android',
      'No; no hay LLM ni clave de IA en la app',
      'Solo para el canto',
    ],
    answer: 'No; no hay LLM ni clave de IA en la app',
    explanation:
      'La corrección es geométrica y local. Un LLM para redactar resúmenes sería opcional y futuro, nunca para el score.',
  },

  {
    id: 'q-doc-1',
    category: 'doc',
    question: '¿Cuál es el flujo central que describe el documento oficial?',
    options: [
      'El alumno sube su intento y un worker lo analiza',
      'La app compara en vivo sin subir video',
      'El instructor baila y el alumno califica',
      'Todo ocurre en la nube con WebSockets',
    ],
    answer: 'El alumno sube su intento y un worker lo analiza',
    explanation:
      'El documento nació con un diseño de intentos subidos; la app final evolucionó a live-first.',
  },
  {
    id: 'q-doc-2',
    category: 'doc',
    question: '¿Cuál es el flujo real de la app terminada?',
    options: [
      'Subida de video y análisis posterior',
      'Comparación en vivo en el teléfono, sin subir video',
      'Solo videollamadas con el instructor',
      'Carga de audio para un worker',
    ],
    answer: 'Comparación en vivo en el teléfono, sin subir video',
    explanation:
      'La app captura la cámara, detecta la pose y compara contra la referencia mientras la persona baila.',
  },
  {
    id: 'q-doc-3',
    category: 'doc',
    question: '¿Por qué se cambió el enfoque del documento al live-first?',
    options: [
      'Por privacidad, latencia, costo y funcionamiento offline',
      'Porque el servidor no tenía base de datos',
      'Porque no había cámara en los teléfonos',
      'Porque el jurado lo pidió',
    ],
    answer: 'Por privacidad, latencia, costo y funcionamiento offline',
    explanation:
      'Analizar en el teléfono evita subir imágenes, responde al instante y permite practicar sin internet.',
  },
  {
    id: 'q-doc-4',
    category: 'doc',
    question: '¿El análisis implementado es 3D?',
    options: [
      'Sí, con profundidad validada',
      'No; es 2D proyectado y la z se descarta',
      'Solo en el servidor',
      'Solo para canto',
    ],
    answer: 'No; es 2D proyectado y la z se descarta',
    explanation:
      'El título del documento promete 3D, pero la implementación usa ángulos y posiciones 2D.',
  },
  {
    id: 'q-doc-5',
    category: 'doc',
    question: '¿Existe un puntaje multimodal de baile y canto?',
    options: [
      'Sí, uno solo combinado',
      'No; baile y canto son flujos separados',
      'Solo en el panel',
      'Solo en el APK de producción',
    ],
    answer: 'No; baile y canto son flujos separados',
    explanation:
      'El documento describe una evaluación compuesta; en el producto actual no está implementada.',
  },
  {
    id: 'q-doc-6',
    category: 'doc',
    question: '¿Se implementaron pagos, QR, wallet o blockchain?',
    options: [
      'Sí, en el panel',
      'Sí, en el APK',
      'No; están fuera de alcance y son roadmap',
      'Solo blockchain para certificados',
    ],
    answer: 'No; están fuera de alcance y son roadmap',
    explanation:
      'No hay modelos, endpoints ni pantallas de pagos. Aparecen en el planteamiento inicial, no en el producto.',
  },
  {
    id: 'q-doc-7',
    category: 'doc',
    question: '¿Qué stack menciona por error el anexo del documento?',
    options: [
      'Django, Angular y Flutter',
      'NestJS, Next.js, Expo y FastAPI',
      'Spring Boot y Flutter',
      'Laravel y Vue',
    ],
    answer: 'NestJS, Next.js, Expo y FastAPI',
    explanation:
      'Es material de plantilla. El stack real es Django/DRF, Angular y Flutter, con ML Kit y MediaPipe.',
  },
  {
    id: 'q-doc-8',
    category: 'doc',
    question: '¿Cuál es el stack real del proyecto?',
    options: [
      'NestJS, React y Expo',
      'Django/DRF, Angular y Flutter',
      'Spring Boot y Next.js',
      'FastAPI y React Native',
    ],
    answer: 'Django/DRF, Angular y Flutter',
    explanation: 'El backend es Django con DRF; la web es Angular; la app es Flutter para Android.',
  },
  {
    id: 'q-doc-9',
    category: 'doc',
    question: '¿Qué modelos del documento no existen en el código?',
    options: [
      'User, Routine y Course',
      'Attempt, AnalysisJob, PoseSequence y MicroError',
      'DanceSession y GameResult',
      'Notification y PushDevice',
    ],
    answer: 'Attempt, AnalysisJob, PoseSequence y MicroError',
    explanation:
      'El modelo real usa DanceSession, RoutineReference, StepResult, FeedbackCount, GameResult, Course y Enrollment.',
  },
  {
    id: 'q-doc-10',
    category: 'doc',
    question: '¿Cuántas líneas estima el documento y cuántas hay realmente?',
    options: [
      '30 000 y 300 000',
      '300 000 y aproximadamente 47 500',
      '100 000 y 100 000',
      '500 000 y 250 000',
    ],
    answer: '300 000 y aproximadamente 47 500',
    explanation:
      'El conteo real incluye pruebas: backend 15 700, móvil 23 909 y web 7 942 líneas, aproximadamente.',
  },
  {
    id: 'q-doc-11',
    category: 'doc',
    question: '¿Cuántas historias declara el documento y cuántas hay en el backlog?',
    options: ['49 y 47', '47 y 49', '40 y 40', '60 y 47'],
    answer: '49 y 47',
    explanation: 'El texto dice 49 historias, pero el Product Backlog lista 47.',
  },
  {
    id: 'q-doc-12',
    category: 'doc',
    question: '¿Cuántos integrantes dice el documento y cuántos aparecen?',
    options: ['5 y 6', '6 y 5', '4 y 6', '6 y 6'],
    answer: '5 y 6',
    explanation: 'El texto menciona 5 integrantes, pero la portada y los equipos listan 6 nombres.',
  },
  {
    id: 'q-doc-13',
    category: 'doc',
    question: '¿Qué problema tiene el diagrama de componente principal?',
    options: [
      'Es de otro proyecto con Spring Boot y UML',
      'Le faltan colores',
      'Es demasiado pequeño',
      'No tiene base de datos',
    ],
    answer: 'Es de otro proyecto con Spring Boot y UML',
    explanation:
      'Muestra controladores UML, miembros de proyecto y asistente IA, ajenos a SyncDance. Debe eliminarse.',
  },
  {
    id: 'q-doc-14',
    category: 'doc',
    question: '¿Existe exportación de informe a PDF?',
    options: [
      'Sí, desde el panel',
      'Sí, desde la app',
      'No; solo hay resumen en pantalla',
      'Solo para instructores',
    ],
    answer: 'No; solo hay resumen en pantalla',
    explanation: 'El PDF aparece como mejora en el documento; no hay código que lo genere.',
  },
  {
    id: 'q-doc-15',
    category: 'doc',
    question: 'Si el documento y el código difieren, ¿qué se defiende?',
    options: [
      'El documento, porque es oficial',
      'El código, porque es lo implementado',
      'Lo que diga el jurado',
      'Una mezcla de ambos',
    ],
    answer: 'El código, porque es lo implementado',
    explanation:
      'La regla del informe es clara: gana el código; las diferencias se anticipan con una fe de erratas.',
  },
  {
    id: 'q-doc-16',
    category: 'doc',
    question: '¿Cómo se deben manejar las diferencias en la defensa?',
    options: [
      'Ocultarlas',
      'Anticiparlas con una nota de alcance y una demo real',
      'Leer el documento tal cual',
      'Cambiar el código antes de la defensa',
    ],
    answer: 'Anticiparlas con una nota de alcance y una demo real',
    explanation:
      'La transparencia es parte de la defensa: fe de erratas, tabla de estado y demostración solo de lo real.',
  },
  {
    id: 'q-doc-17',
    category: 'doc',
    question: '¿Los sprints del documento están realmente todos completos?',
    options: [
      'Sí, el 100 %',
      'No; varias funciones son roadmap o están implementadas de otra forma',
      'Solo falta el PDF',
      'Solo falta iOS',
    ],
    answer: 'No; varias funciones son roadmap o están implementadas de otra forma',
    explanation:
      'Sprint 3 y 4 marcan completo lo que no existe: subida de intentos, multimodal, PDF y notificación de intento.',
  },

  {
    id: 'q-push-1',
    category: 'push',
    question: '¿Qué servicio entrega las notificaciones push?',
    options: ['Firebase Cloud Messaging', 'Twilio SMS', 'WebSockets', 'SMTP'],
    answer: 'Firebase Cloud Messaging',
    explanation: 'El servidor envía por FCM; sin credenciales, la bandeja sigue funcionando.',
  },
  {
    id: 'q-push-2',
    category: 'push',
    question: '¿Cuándo se registra el token del teléfono?',
    options: [
      'Al instalar la app, sin cuenta',
      'Al iniciar sesión y aceptar el permiso',
      'Solo al cerrar sesión',
      'Cada vez que se abre la cámara',
    ],
    answer: 'Al iniciar sesión y aceptar el permiso',
    explanation:
      'Tras el ingreso se pide permiso, se obtiene el token FCM y se registra con la cuenta, plataforma y versión.',
  },
  {
    id: 'q-push-3',
    category: 'push',
    question: '¿Dónde guarda el servidor el token del teléfono?',
    options: ['En el JWT', 'En PushDevice', 'En la sesión de Django', 'En el APK'],
    answer: 'En PushDevice',
    explanation:
      'PushDevice relaciona un token con la cuenta que tiene la sesión abierta en ese teléfono.',
  },
  {
    id: 'q-push-4',
    category: 'push',
    question: '¿Qué hace el servidor antes de enviar el push?',
    options: [
      'Envía directamente sin guardar nada',
      'Guarda el aviso en la bandeja y evita duplicados',
      'Pide una imagen del alumno',
      'Llama a MediaPipe',
    ],
    answer: 'Guarda el aviso en la bandeja y evita duplicados',
    explanation:
      'El aviso primero es una fila de Notification con dedupe_key; después se encola su push.',
  },
  {
    id: 'q-push-5',
    category: 'push',
    question: '¿Cuándo se envía el push?',
    options: [
      'Antes de guardar el aviso',
      'Después de confirmar la transacción, con una tarea Celery',
      'Solo al abrir la app',
      'Desde el navegador del instructor',
    ],
    answer: 'Después de confirmar la transacción, con una tarea Celery',
    explanation:
      'La tarea send_notifications se ejecuta tras el commit y usa FCM; si falla, el aviso no se pierde.',
  },
  {
    id: 'q-push-6',
    category: 'push',
    question: '¿Qué pasa si Firebase falla?',
    options: [
      'Se pierde el aviso',
      'El aviso sigue en la bandeja',
      'Se borra la cuenta',
      'Se bloquea la app',
    ],
    answer: 'El aviso sigue en la bandeja',
    explanation:
      'La bandeja es la fuente de verdad. El push es una copia; un fallo de envío no borra el mensaje.',
  },
  {
    id: 'q-push-7',
    category: 'push',
    question: '¿Qué pasa con el token al cerrar sesión?',
    options: [
      'Se mantiene para siempre',
      'Se elimina; ese teléfono deja de recibir avisos de la cuenta',
      'Se comparte con otro usuario',
      'Se convierte en contraseña',
    ],
    answer: 'Se elimina; ese teléfono deja de recibir avisos de la cuenta',
    explanation:
      'Al salir se elimina el dispositivo. Si otra cuenta entra en el teléfono, el token se mueve a esa cuenta.',
  },
  {
    id: 'q-push-8',
    category: 'push',
    question: '¿Qué información viaja en un push?',
    options: [
      'Título, texto, tipo y ruta; nada sensible',
      'El video de la práctica',
      'Los puntos del cuerpo',
      'La contraseña cifrada',
    ],
    answer: 'Título, texto, tipo y ruta; nada sensible',
    explanation:
      'No viajan imágenes, poses, audio ni credenciales. La ruta indica qué pantalla abrir al tocar.',
  },
  {
    id: 'q-push-9',
    category: 'push',
    question: '¿Sin Firebase hay notificaciones?',
    options: [
      'No hay ningún aviso',
      'Sí: bandeja y recordatorios locales siguen funcionando',
      'Solo push del sistema',
      'Solo correos',
    ],
    answer: 'Sí: bandeja y recordatorios locales siguen funcionando',
    explanation:
      'FCM es opcional. La bandeja del servidor y las notificaciones locales no dependen de Firebase.',
  },
  {
    id: 'q-push-10',
    category: 'push',
    question: '¿Cómo se evita avisar dos veces del mismo evento?',
    options: [
      'Con una clave de deduplicación y una restricción única',
      'Con un temporizador de 10 minutos',
      'Borrando la bandeja',
      'Pidiendo permiso otra vez',
    ],
    answer: 'Con una clave de deduplicación y una restricción única',
    explanation:
      'Cada evento tiene dedupe_key; la base impide duplicados por persona y la tarea no reenvía lo ya enviado.',
  },
  {
    id: 'q-push-11',
    category: 'push',
    question: '¿Qué hace el servidor con tokens que FCM declara inválidos?',
    options: ['Los guarda', 'Los borra', 'Los convierte en correos', 'Los comparte'],
    answer: 'Los borra',
    explanation:
      'FCM informa tokens inexistentes (app desinstalada o datos borrados) y el servidor los elimina.',
  },
  {
    id: 'q-push-12',
    category: 'push',
    question: '¿Qué ocurre al tocar una notificación?',
    options: [
      'Se abre la rutina aleatoria',
      'La app abre la ruta indicada, si hay sesión',
      'Se cierra la app',
      'Se descarga el APK',
    ],
    answer: 'La app abre la ruta indicada, si hay sesión',
    explanation:
      'El aviso lleva una ruta (por ejemplo /courses). Sin sesión, la app se queda en el login.',
  },
  {
    id: 'q-push-13',
    category: 'push',
    question: '¿La entrega con la app cerrada está garantizada?',
    options: [
      'Sí, siempre al instante',
      'No; depende del sistema operativo y de Firebase',
      'Solo en iOS',
      'Solo con la app abierta',
    ],
    answer: 'No; depende del sistema operativo y de Firebase',
    explanation:
      'El sistema puede retrasar avisos por ahorro de energía. La bandeja cubre el caso de no recibir el push.',
  },
  {
    id: 'q-push-14',
    category: 'push',
    question: '¿Qué evento NO genera push hoy?',
    options: [
      'Nueva tarea en un curso',
      'Observación del instructor',
      'Fin del análisis de un intento del alumno',
      'Nueva versión del APK',
    ],
    answer: 'Fin del análisis de un intento del alumno',
    explanation:
      'No hay análisis de intentos subidos. Sí hay avisos de tareas, notas, catálogo, APK y referencias.',
  },

  {
    id: 'q-arq-1',
    category: 'arq',
    question: '¿Cuál es el backend real?',
    options: ['NestJS', 'Django + Django REST Framework', 'Spring Boot', 'FastAPI'],
    answer: 'Django + Django REST Framework',
    explanation: 'El documento menciona otros frameworks en su anexo por error de plantilla.',
  },
  {
    id: 'q-arq-2',
    category: 'arq',
    question: '¿Qué base de datos usa?',
    options: ['SQLite', 'PostgreSQL', 'MongoDB', 'MySQL'],
    answer: 'PostgreSQL',
    explanation: 'PostgreSQL guarda usuarios, rutinas, referencias, sesiones, cursos y avisos.',
  },
  {
    id: 'q-arq-3',
    category: 'arq',
    question: '¿Qué tecnología procesa trabajos en segundo plano?',
    options: ['Redis + Celery', 'WebSockets', 'Cron del navegador', 'El APK'],
    answer: 'Redis + Celery',
    explanation:
      'Celery procesa referencias, correos, push y recordatorios; Redis es la cola y el backend de resultados.',
  },
  {
    id: 'q-arq-4',
    category: 'arq',
    question: '¿Con qué está hecha la web?',
    options: ['React', 'Angular', 'Vue', 'Next.js'],
    answer: 'Angular',
    explanation:
      'Angular sirve la landing, el estudio del instructor y el panel de administración.',
  },
  {
    id: 'q-arq-5',
    category: 'arq',
    question: '¿Con qué está hecha la app móvil?',
    options: ['React Native', 'Flutter para Android', 'Expo', 'Kotlin nativo'],
    answer: 'Flutter para Android',
    explanation: 'La app es Flutter; iOS está fuera de alcance y no tiene adaptador de pose.',
  },
  {
    id: 'q-arq-6',
    category: 'arq',
    question: '¿Qué servicio termina HTTPS en producción?',
    options: ['Caddy', 'nginx', 'gunicorn', 'PostgreSQL'],
    answer: 'Caddy',
    explanation:
      'Caddy obtiene el certificado de Let’s Encrypt y redirige HTTP a HTTPS; nginx está detrás.',
  },
  {
    id: 'q-arq-7',
    category: 'arq',
    question: '¿Qué combinación sirve la web y ejecuta Django?',
    options: [
      'nginx sirve Angular y hace proxy; gunicorn ejecuta Django',
      'Caddy ejecuta Django y nginx la base de datos',
      'Angular ejecuta Django',
      'PostgreSQL sirve el APK',
    ],
    answer: 'nginx sirve Angular y hace proxy; gunicorn ejecuta Django',
    explanation:
      'nginx es la entrada única a /api, /admin y /static; gunicorn ejecuta la aplicación Django.',
  },
  {
    id: 'q-arq-8',
    category: 'arq',
    question: '¿Dónde está alojado el sistema?',
    options: [
      'En un servidor Linux con Docker Compose (Azure, en la instancia observada)',
      'Solo en el teléfono',
      'En Firebase Hosting',
      'En un servicio de IA en la nube',
    ],
    answer: 'En un servidor Linux con Docker Compose (Azure, en la instancia observada)',
    explanation:
      'Producción usa Docker Compose; la IP observada pertenece a Microsoft Azure. Desarrollo corre en un equipo local.',
  },
  {
    id: 'q-arq-9',
    category: 'arq',
    question: '¿Dónde se guardan los videos y referencias?',
    options: [
      'En un volumen Docker del servidor',
      'En S3',
      'En el teléfono del instructor',
      'En la base de datos',
    ],
    answer: 'En un volumen Docker del servidor',
    explanation:
      'La base guarda rutas y metadatos; los archivos viven en el volumen de media y se sirven por endpoints con permisos.',
  },
  {
    id: 'q-arq-10',
    category: 'arq',
    question: '¿Qué autenticación usa el sistema?',
    options: ['OAuth2', 'JWT con rotación y blacklist', 'Solo sesión de Django', 'API keys'],
    answer: 'JWT con rotación y blacklist',
    explanation:
      'Access de 15 minutos y refresh de 30 días; el refresh rota y el anterior se invalida. No hay OAuth2.',
  },
  {
    id: 'q-arq-11',
    category: 'arq',
    question: '¿Se usan WebSockets?',
    options: [
      'Sí, para el entrenamiento',
      'No; el tiempo real ocurre en el teléfono y la web usa HTTP',
      'Solo para push',
      'Solo en producción',
    ],
    answer: 'No; el tiempo real ocurre en el teléfono y la web usa HTTP',
    explanation:
      'No hay WebSockets en el código. La comparación es local y el servidor usa HTTP/JSON.',
  },
  {
    id: 'q-arq-12',
    category: 'arq',
    question: '¿Cómo se descargan las referencias?',
    options: [
      'Como archivo versionado con checksum, una vez, para uso offline',
      'Por WebSocket en cada frame',
      'Solo desde Firebase',
      'No se descargan',
    ],
    answer: 'Como archivo versionado con checksum, una vez, para uso offline',
    explanation:
      'Cada versión tiene número y huella SHA-256; el teléfono la verifica y la guarda por cuenta y servidor.',
  },

  {
    id: 'q-priv-1',
    category: 'priv',
    question: '¿Qué sale del teléfono durante una práctica?',
    options: [
      'El video completo',
      'Solo resúmenes numéricos',
      'Las imágenes de la cámara',
      'El audio del micrófono',
    ],
    answer: 'Solo resúmenes numéricos',
    explanation: 'Puntajes, duración, avisos y estrellas. No se suben imágenes, video ni audio.',
  },
  {
    id: 'q-priv-2',
    category: 'priv',
    question: '¿Qué pasa con el audio de la sección Cantar?',
    options: [
      'Se sube al servidor',
      'Se guarda en la nube',
      'Se procesa localmente y no se sube',
      'Se comparte con el instructor',
    ],
    answer: 'Se procesa localmente y no se sube',
    explanation:
      'El micrófono se analiza en el teléfono con YIN; solo queda un resumen de notas afinadas.',
  },
  {
    id: 'q-priv-3',
    category: 'priv',
    question: '¿Quién puede ver el progreso del alumno?',
    options: [
      'Cualquier usuario de la app',
      'El alumno y los instructores de sus cursos; administración para operar',
      'Solo el administrador',
      'Nadie',
    ],
    answer: 'El alumno y los instructores de sus cursos; administración para operar',
    explanation:
      'Si el alumno sale del curso, ese instructor deja de verlo. La administración accede para soporte y operación.',
  },
  {
    id: 'q-priv-4',
    category: 'priv',
    question: '¿Se puede borrar la cuenta?',
    options: [
      'No',
      'Solo desde el servidor',
      'Sí, desde la app y la web; con bloqueo si quedan cursos a cargo',
      'Solo el administrador puede borrarla',
    ],
    answer: 'Sí, desde la app y la web; con bloqueo si quedan cursos a cargo',
    explanation:
      'Se borran cuenta, prácticas e inscripciones. Un instructor con cursos debe transferirlos antes.',
  },
  {
    id: 'q-priv-5',
    category: 'priv',
    question: '¿Qué se guarda de los términos y la privacidad?',
    options: [
      'Nada',
      'La versión aceptada y la fecha',
      'Una foto del documento firmado',
      'El texto completo en el teléfono',
    ],
    answer: 'La versión aceptada y la fecha',
    explanation: 'El registro guarda qué versión de los textos aceptó cada persona y cuándo.',
  },
  {
    id: 'q-priv-6',
    category: 'priv',
    question: '¿La carpeta de archivos /media es pública?',
    options: [
      'Sí, para compartir videos',
      'No; los archivos salen por endpoints con permisos (el APK sí es público)',
      'Solo en desarrollo',
      'Solo los videos de canto',
    ],
    answer: 'No; los archivos salen por endpoints con permisos (el APK sí es público)',
    explanation:
      'nginx no expone /media; las descargas verifican sesión y visibilidad. El APK es una excepción intencional.',
  },
  {
    id: 'q-priv-7',
    category: 'priv',
    question: '¿Dónde se guarda la sesión?',
    options: [
      'LocalStorage en la web y texto plano en el móvil',
      'sessionStorage en la web y almacenamiento seguro en el móvil',
      'Solo en la base de datos',
      'En la URL',
    ],
    answer: 'sessionStorage en la web y almacenamiento seguro en el móvil',
    explanation:
      'La web cierra la sesión al cerrar la pestaña; el móvil guarda identidad y refresh en Keystore/Keychain.',
  },
  {
    id: 'q-priv-8',
    category: 'priv',
    question: '¿Qué límites protegen las cuentas?',
    options: [
      'Ninguno',
      'Login 10/min, recuperación 5/h y otros límites por cuenta/correo',
      'Solo contraseñas de 4 caracteres',
      'Solo un firewall',
    ],
    answer: 'Login 10/min, recuperación 5/h y otros límites por cuenta/correo',
    explanation:
      'Los límites frenan adivinanzas de contraseñas, códigos de curso y enlaces de recuperación.',
  },
  {
    id: 'q-priv-9',
    category: 'priv',
    question: '¿Qué contienen los reportes de errores de la app?',
    options: [
      'Imágenes y poses',
      'Cuenta y contraseña',
      'Tipo de error, versiones y primeras líneas de pila, sin datos personales',
      'El video de la práctica',
    ],
    answer: 'Tipo de error, versiones y primeras líneas de pila, sin datos personales',
    explanation:
      'Se agrupan por huella; no incluyen cuenta, imágenes ni datos del cuerpo. Solo se envían en release.',
  },
  {
    id: 'q-priv-10',
    category: 'priv',
    question: '¿Cómo se protegen las copias de seguridad?',
    options: [
      'No existen',
      'Copias diarias en el servidor; se recomienda copiarlas fuera',
      'Se suben a la app',
      'Solo se guardan en el teléfono',
    ],
    answer: 'Copias diarias en el servidor; se recomienda copiarlas fuera',
    explanation:
      'Producción hace copias de base y archivos; una copia en el mismo servidor no basta si se pierde el servidor.',
  },

  {
    id: 'q-demo-1',
    category: 'demo',
    question: '¿Cuál es el estado de la validación de precisión?',
    options: [
      'Validada al 100 %',
      'Pendiente; los umbrales son provisionales',
      'No hace falta validar',
      'Validada solo en iOS',
    ],
    answer: 'Pendiente; los umbrales son provisionales',
    explanation:
      'Hay protocolo y benchmark por teléfono, pero no resultados concluyentes. No se debe afirmar precisión.',
  },
  {
    id: 'q-demo-2',
    category: 'demo',
    question: '¿Cuánto dura el benchmark de un teléfono?',
    options: ['10 s', '30 s', '60 s', '5 min'],
    answer: '60 s',
    explanation:
      'Mide captura, inferencias, descartes, p50/p95 y persona detectada; se cancela si la cámara se pausa.',
  },
  {
    id: 'q-demo-3',
    category: 'demo',
    question: '¿Cuál es la meta de calibración del piloto?',
    options: ['50 %', '60 %', '80 %', '100 %'],
    answer: '80 %',
    explanation:
      'La meta es provisional: intentos de encuadre que terminan calibrados sobre el total de intentos.',
  },
  {
    id: 'q-demo-4',
    category: 'demo',
    question: '¿Cuándo hay cifra de concordancia con el instructor?',
    options: [
      'Con 1 práctica',
      'Con 5 pares calificados a velocidad normal y cobertura suficiente',
      'Con cualquier práctica',
      'Nunca',
    ],
    answer: 'Con 5 pares calificados a velocidad normal y cobertura suficiente',
    explanation:
      'Se usa Spearman entre la calificación 1–5 y el score de la app; con menos de 5 pares no hay cifra.',
  },
  {
    id: 'q-demo-5',
    category: 'demo',
    question: '¿Cuál es la meta de retención a 4 semanas?',
    options: ['20 %', '40 %', '60 %', '90 %'],
    answer: '40 %',
    explanation:
      'Alumnos con primera práctica de al menos 28 días que vuelven a practicar entre los días 21 y 28.',
  },
  {
    id: 'q-demo-6',
    category: 'demo',
    question: '¿Cuántas rutinas publicadas por instructor se esperan en el piloto?',
    options: ['1', '2', '3', '10'],
    answer: '3',
    explanation:
      'La meta es 3 rutinas publicadas por instructor, sin contar la cuenta del catálogo.',
  },
  {
    id: 'q-demo-7',
    category: 'demo',
    question: '¿Qué cobertura mínima hace comparable una práctica?',
    options: ['10 %', '25 %', '50 %', '90 %'],
    answer: '50 %',
    explanation:
      'La mejor marca y la tendencia solo usan prácticas con al menos la mitad del tiempo evaluado.',
  },
  {
    id: 'q-demo-8',
    category: 'demo',
    question: '¿Cuántos alumnos se necesitan para mostrar cifras de grupo en el mapa?',
    options: ['1', '2', '3', '10'],
    answer: '3',
    explanation:
      'Con 3 alumnos o más se muestra mediana, proporción bajo 50 y errores frecuentes; antes, solo datos individuales.',
  },
  {
    id: 'q-demo-9',
    category: 'demo',
    question: '¿Qué ratios definen las estrellas del juego?',
    options: [
      '0,3 · 0,45 · 0,6 · 0,75 · 0,9',
      '0,1 · 0,2 · 0,3 · 0,4 · 0,5',
      '10 · 20 · 30 · 40 · 50',
      'Solo 1 estrella',
    ],
    answer: '0,3 · 0,45 · 0,6 · 0,75 · 0,9',
    explanation:
      'Las estrellas se calculan por proporción de puntos; los movimientos sin evidencia no suman.',
  },
  {
    id: 'q-demo-10',
    category: 'demo',
    question: '¿Qué se necesita para demostrar el modo offline?',
    options: [
      'Cerrar la app y borrar la rutina',
      'Una rutina ya descargada y no cerrar la app al activar modo avión',
      'Desinstalar Firebase',
      'Apagar el servidor',
    ],
    answer: 'Una rutina ya descargada y no cerrar la app al activar modo avión',
    explanation:
      'La práctica funciona offline con la rutina descargada; al reabrir la app se revalida la sesión.',
  },
  {
    id: 'q-demo-11',
    category: 'demo',
    question: '¿Qué prácticas cuentan para la mejor marca?',
    options: [
      'Todas, sin filtro',
      'Solo las comparables: misma versión, modo y velocidad, con cobertura suficiente',
      'Solo las del instructor',
      'Solo las del modo espejo',
    ],
    answer: 'Solo las comparables: misma versión, modo y velocidad, con cobertura suficiente',
    explanation:
      'Mezclar versiones, modos o velocidades haría que la tendencia no significara nada.',
  },
  {
    id: 'q-demo-12',
    category: 'demo',
    question: '¿Cuál de estas afirmaciones es un claim prohibido?',
    options: [
      '“La pose se detecta en el teléfono”',
      '“El análisis es 3D y está validado”',
      '“La rutina se descarga para uso offline”',
      '“El instructor ve el mapa del curso”',
    ],
    answer: '“El análisis es 3D y está validado”',
    explanation:
      'No es 3D y la precisión no está validada. Decirlo pondría en riesgo toda la defensa.',
  },
];

export const FLASHCARDS: Flashcard[] = [
  {
    id: 'f-1',
    category: 'ia',
    front: '¿Dónde corre la detección de pose?',
    back: 'En el teléfono, con Google ML Kit. Modelo incluido en la app, sin clave y sin subir imágenes.',
  },
  {
    id: 'f-2',
    category: 'ia',
    front: '¿Cuántos puntos y cuántos obligatorios?',
    back: '33 puntos detectados; 13 articulaciones obligatorias para empezar a medir.',
  },
  {
    id: 'f-3',
    category: 'ia',
    front: '¿Qué exige la calibración?',
    back: '1 segundo quieto y al menos 8 muestras válidas; fija la escala del torso.',
  },
  {
    id: 'f-4',
    category: 'ia',
    front: '¿Qué se compara?',
    back: '6 ángulos (codos, hombros, rodillas) + 12 posiciones normalizadas, en una ventana de ±200 ms.',
  },
  {
    id: 'f-5',
    category: 'ia',
    front: '¿Se usa 3D?',
    back: 'No. El análisis es 2D proyectado; la z se descarta porque su escala no está validada.',
  },
  {
    id: 'f-6',
    category: 'ia',
    front: '¿Qué hace MediaPipe?',
    back: 'Procesa el video del maestro en el servidor para crear la referencia versionada.',
  },
  {
    id: 'f-7',
    category: 'ia',
    front: '¿Qué hace OpenCV en el servidor?',
    back: 'Decodifica frames y renderiza videos; la pose la detecta MediaPipe, no OpenCV.',
  },
  {
    id: 'f-8',
    category: 'ia',
    front: 'Ritmo de las correcciones',
    back: 'Un aviso a la vez: 400 ms y 4 muestras para aparecer, 1,2 s visible y 1,5 s de cooldown.',
  },
  {
    id: 'f-9',
    category: 'ia',
    front: '¿Cómo se calcula el score?',
    back: 'Media de similitud de ángulos y de posiciones, 0–100. Sin evidencia: null, no cero.',
  },
  {
    id: 'f-10',
    category: 'ia',
    front: '¿La IA pone la nota?',
    back: 'No. La IA detecta la pose; el score lo calcula geometría explicable. No hay LLM en la app.',
  },
  {
    id: 'f-11',
    category: 'doc',
    front: 'Flujo del documento vs. app',
    back: 'Documento: subir intento y analizar en servidor. App: comparación en vivo en el teléfono.',
  },
  {
    id: 'f-12',
    category: 'doc',
    front: '¿Por qué cambió el enfoque?',
    back: 'Privacidad, latencia, costo y offline. La corrección ocurre mientras se baila.',
  },
  {
    id: 'f-13',
    category: 'doc',
    front: 'Stack del anexo vs. stack real',
    back: 'Anexo: NestJS/Next/Expo/FastAPI (error). Real: Django/DRF, Angular y Flutter.',
  },
  {
    id: 'f-14',
    category: 'doc',
    front: 'Modelos del documento que no existen',
    back: 'Attempt, AnalysisJob, PoseSequence, AnalysisResult, MicroError, Recommendation.',
  },
  {
    id: 'f-15',
    category: 'doc',
    front: 'Métricas corregidas',
    back: 'Documento: 300 000 líneas y 49 HU. Real: ≈47 500 líneas y 47 HU; 6 integrantes.',
  },
  {
    id: 'f-16',
    category: 'doc',
    front: '¿Hay 3D, pagos o multimodal?',
    back: 'No. Son parte del planteamiento inicial o roadmap; no están implementados.',
  },
  {
    id: 'f-17',
    category: 'push',
    front: '¿Qué servicio envía push?',
    back: 'Firebase Cloud Messaging (FCM), opcional. Sin Firebase, bandeja y recordatorios locales siguen.',
  },
  {
    id: 'f-18',
    category: 'push',
    front: 'Flujo del aviso',
    back: 'Se guarda en la bandeja con dedupe, se encola tras el commit y una tarea Celery envía por FCM.',
  },
  {
    id: 'f-19',
    category: 'push',
    front: '¿Qué viaja en un push?',
    back: 'Título, texto, tipo y ruta. Nunca imágenes, poses, audio ni credenciales.',
  },
  {
    id: 'f-20',
    category: 'push',
    front: '¿Qué pasa al cerrar sesión?',
    back: 'Se elimina el token de ese teléfono; otra cuenta que entre mueve el token a ella.',
  },
  {
    id: 'f-21',
    category: 'arq',
    front: 'Arquitectura de producción',
    back: 'Caddy (HTTPS) → nginx → gunicorn/Django; PostgreSQL y Redis/Celery en Docker Compose.',
  },
  {
    id: 'f-22',
    category: 'arq',
    front: '¿Dónde se guardan los videos?',
    back: 'En un volumen Docker del servidor; no en S3. La base guarda rutas y metadatos.',
  },
  {
    id: 'f-23',
    category: 'priv',
    front: '¿Qué sale del teléfono?',
    back: 'Solo resúmenes numéricos. Ni imágenes, ni video, ni audio; el APK sí es público.',
  },
  {
    id: 'f-24',
    category: 'priv',
    front: 'Sesión y seguridad',
    back: 'JWT 15 min/30 días con rotación; sessionStorage en web y almacenamiento seguro en móvil.',
  },
  {
    id: 'f-25',
    category: 'demo',
    front: '¿Qué falta para cerrar?',
    back: 'Validación física y ajuste de umbrales. El benchmark de 60 s y el protocolo ya existen.',
  },
  {
    id: 'f-26',
    category: 'demo',
    front: 'Metas del piloto',
    back: 'Calibración 80 %, concordancia 0,60 con 5 pares, retención 40 % y 3 rutinas por instructor.',
  },
];

export const MEMORY_PAIRS: MemoryPair[] = [
  { id: 'm-1', category: 'ia', term: 'ML Kit', definition: 'Pose en el teléfono con 33 puntos' },
  { id: 'm-2', category: 'ia', term: 'Calibración', definition: '1 segundo quieto y 8 muestras' },
  { id: 'm-3', category: 'ia', term: 'Ventana de comparación', definition: '±200 milisegundos' },
  {
    id: 'm-4',
    category: 'ia',
    term: 'MediaPipe',
    definition: 'Procesa el video maestro en el servidor',
  },
  {
    id: 'm-5',
    category: 'ia',
    term: 'Análisis real',
    definition: '2D; la profundidad se descarta',
  },
  { id: 'm-6', category: 'ia', term: 'Sin evidencia', definition: 'null, nunca cero' },
  {
    id: 'm-7',
    category: 'doc',
    term: 'Documento oficial',
    definition: 'Describe intentos subidos y análisis en servidor',
  },
  {
    id: 'm-8',
    category: 'doc',
    term: 'App entregada',
    definition: 'Comparación en vivo sin subir video',
  },
  {
    id: 'm-9',
    category: 'doc',
    term: '300 000 líneas',
    definition: 'Cifra del documento; real ≈47 500',
  },
  {
    id: 'm-10',
    category: 'doc',
    term: 'Pagos y blockchain',
    definition: 'No implementados; roadmap',
  },
  {
    id: 'm-11',
    category: 'doc',
    term: 'Diagrama Spring Boot',
    definition: 'Figura ajena que debe eliminarse',
  },
  { id: 'm-12', category: 'push', term: 'FCM', definition: 'Entrega push de Google' },
  { id: 'm-13', category: 'push', term: 'Bandeja', definition: 'Avisos guardados en el servidor' },
  {
    id: 'm-14',
    category: 'push',
    term: 'Dedupe',
    definition: 'Evita avisar dos veces del mismo evento',
  },
  {
    id: 'm-15',
    category: 'push',
    term: 'Push seguro',
    definition: 'Sin imágenes, poses, audio ni credenciales',
  },
  { id: 'm-16', category: 'arq', term: 'Caddy', definition: 'HTTPS automático en producción' },
  { id: 'm-17', category: 'arq', term: 'PostgreSQL', definition: 'Base de datos relacional' },
  { id: 'm-18', category: 'arq', term: 'Celery', definition: 'Tareas en segundo plano' },
  { id: 'm-19', category: 'arq', term: 'JWT', definition: 'Sesión con tokens y rotación' },
  {
    id: 'm-20',
    category: 'priv',
    term: 'Privacidad',
    definition: 'Solo salen resúmenes del teléfono',
  },
  {
    id: 'm-21',
    category: 'demo',
    term: 'Validación',
    definition: 'Pendiente; umbrales provisionales',
  },
  { id: 'm-22', category: 'demo', term: 'Benchmark', definition: '60 segundos por teléfono' },
  { id: 'm-23', category: 'demo', term: 'Mejor marca', definition: 'Solo prácticas comparables' },
  {
    id: 'm-24',
    category: 'demo',
    term: 'Claim prohibido',
    definition: '3D, pagos o precisión validada',
  },
];
