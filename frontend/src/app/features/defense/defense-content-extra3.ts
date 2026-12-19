import { DefenseCategory, Flashcard, MemoryPair, QuizQuestion } from './defense-content';
import { FillBlankQuestion, OrderSet, TrueFalseQuestion } from './defense-content-extra';

export const QUIZ_REFUERZO: QuizQuestion[] = [
  {
    id: 'qr-1',
    category: 'priv',
    question: '¿Qué recibe el servidor cuando termina una práctica?',
    options: [
      'Resúmenes numéricos y metadatos',
      'El video completo',
      'Los frames de la cámara',
      'El audio del micrófono',
    ],
    answer: 'Resúmenes numéricos y metadatos',
    explanation: 'Puntajes, duración, tramos, pasos, avisos y estrellas; nunca imágenes ni audio.',
  },
  {
    id: 'qr-2',
    category: 'priv',
    question: '¿Desde dónde se puede borrar la cuenta?',
    options: [
      'Desde la app y la web',
      'Solo desde el servidor',
      'Solo el administrador',
      'No se puede',
    ],
    answer: 'Desde la app y la web',
    explanation: 'La página pública de borrado existe para cumplir los requisitos de las tiendas.',
  },
  {
    id: 'qr-3',
    category: 'priv',
    question: '¿Cuántos reportes de error puede enviar como máximo una ejecución?',
    options: ['10', '100', '1', 'Sin límite'],
    answer: '10',
    explanation: 'Incluyen 12 líneas de pila y no llevan datos personales.',
  },
  {
    id: 'qr-4',
    category: 'priv',
    question: '¿Qué almacenamiento usa la sesión del panel web?',
    options: ['sessionStorage', 'localStorage', 'Una cookie de 30 días', 'La URL'],
    answer: 'sessionStorage',
    explanation: 'Cerrar la pestaña cierra la sesión; el móvil usa almacenamiento seguro.',
  },
  {
    id: 'qr-5',
    category: 'demo',
    question: '¿Qué cifra de encuadre calibrado se considera meta en el piloto?',
    options: ['80 %', '40 %', '60 %', '100 %'],
    answer: '80 %',
    explanation: 'Intentos de encuadre calibrados sobre el total de intentos.',
  },
  {
    id: 'qr-6',
    category: 'demo',
    question: '¿Qué porcentaje de alumnos debe volver en la semana 4 como meta?',
    options: ['40 %', '20 %', '60 %', '90 %'],
    answer: '40 %',
    explanation: 'Alumnos que vuelven a practicar entre los días 21 y 28.',
  },
  {
    id: 'qr-7',
    category: 'demo',
    question: '¿Con cuántos alumnos se muestran cifras de grupo en el mapa?',
    options: ['3 o más', '1', '2', '10'],
    answer: '3 o más',
    explanation: 'Con menos, solo resultados individuales; no se inventa una mediana.',
  },
  {
    id: 'qr-8',
    category: 'demo',
    question: '¿Qué condición permite practicar sin red en la demo?',
    options: [
      'Rutina descargada, modo avión y no cerrar la app',
      'Apagar el servidor',
      'Borrar la caché',
      'Desinstalar Firebase',
    ],
    answer: 'Rutina descargada, modo avión y no cerrar la app',
    explanation: 'La práctica funciona sin red; al reabrir se revalida la sesión.',
  },
];

export const TRUE_FALSE_REFUERZO: TrueFalseQuestion[] = [
  {
    id: 'tfr-1',
    category: 'priv',
    statement: 'El servidor guarda el audio del canto.',
    answer: false,
    explanation: 'Solo guarda resúmenes numéricos; las imágenes se descartan en el teléfono.',
  },
  {
    id: 'tfr-2',
    category: 'priv',
    statement: 'El audio de canto se analiza en el teléfono.',
    answer: true,
    explanation: 'YIN estima la nota localmente; no se graba ni se sube.',
  },
  {
    id: 'tfr-3',
    category: 'priv',
    statement: 'El borrado de cuenta puede bloquearse si el instructor tiene cursos a cargo.',
    answer: true,
    explanation: 'Primero se transfieren los cursos para no dejar alumnos sin instructor.',
  },
  {
    id: 'tfr-4',
    category: 'demo',
    statement: 'La validación física del scoring está completa.',
    answer: false,
    explanation: 'Está pendiente; los umbrales son provisionales.',
  },
  {
    id: 'tfr-5',
    category: 'demo',
    statement: 'El benchmark se cancela si la cámara se pausa.',
    answer: true,
    explanation: 'Mide captura, inferencia, descartes y percentiles.',
  },
  {
    id: 'tfr-6',
    category: 'demo',
    statement: 'El mapa del curso muestra mediana con un solo alumno.',
    answer: false,
    explanation: 'Se necesitan 3 alumnos o más para las cifras del grupo.',
  },
];

export const FILL_REFUERZO: FillBlankQuestion[] = [
  {
    id: 'fbr-1',
    category: 'priv',
    prompt: 'El servidor recibe _____ de la práctica, no frames.',
    options: ['resúmenes', 'videos', 'poses', 'audios'],
    answer: 'resúmenes',
    explanation: 'Puntajes, duración, tramos, pasos y avisos.',
  },
  {
    id: 'fbr-2',
    category: 'priv',
    prompt: 'La sesión web se guarda en _____.',
    options: ['sessionStorage', 'localStorage', 'la URL', 'el APK'],
    answer: 'sessionStorage',
    explanation: 'Cerrar la pestaña cierra la sesión del panel.',
  },
  {
    id: 'fbr-3',
    category: 'demo',
    prompt: 'La meta de encuadre calibrado es _____.',
    options: ['80 %', '40 %', '60 %', '100 %'],
    answer: '80 %',
    explanation: 'Calibraciones logradas sobre intentos de encuadre.',
  },
  {
    id: 'fbr-4',
    category: 'demo',
    prompt: 'La retención del piloto se mide a _____ semanas.',
    options: ['4', '1', '8', '12'],
    answer: '4',
    explanation: 'Alumnos que vuelven entre los días 21 y 28.',
  },
  {
    id: 'fbr-5',
    category: 'demo',
    prompt: 'La correlación necesita al menos _____ pares.',
    options: ['5', '1', '10', '20'],
    answer: '5',
    explanation: 'Con menos no hay Spearman; sería una suposición.',
  },
];

export const ORDER_REFUERZO: OrderSet[] = [
  {
    id: 'ordr-1',
    category: 'priv',
    title: 'Ordena el recorrido de una práctica privada',
    steps: [
      'Analizar la cámara en el teléfono',
      'Comparar con la referencia',
      'Guardar el resumen local',
      'Sincronizar el resumen con el servidor',
      'Consultar el historial',
    ],
    explanation:
      'El video no sale del teléfono; el servidor recibe solo el resumen y lo asocia a la cuenta.',
  },
  {
    id: 'ordr-2',
    category: 'demo',
    title: 'Ordena una defensa con transparencia',
    steps: [
      'Abrir con la landing y el APK',
      'Demostrar una práctica en vivo',
      'Mostrar el resumen y el historial',
      'Abrir el estudio y el panel',
      'Declarar validación pendiente y roadmap',
    ],
    explanation:
      'La demo termina reconociendo límites; no se presentan funciones roadmap como terminadas.',
  },
];

export const FLASHCARDS_REFUERZO: Flashcard[] = [
  {
    id: 'fr-1',
    category: 'priv',
    front: '¿Qué guarda el servidor de una práctica?',
    back: 'Solo el resumen numérico y metadatos; nunca frames ni audio.',
  },
  {
    id: 'fr-2',
    category: 'priv',
    front: 'Borrado de cuenta',
    back: 'Desde la app y la web; se bloquea si el instructor tiene cursos a cargo.',
  },
  {
    id: 'fr-3',
    category: 'demo',
    front: 'Cifras del piloto',
    back: 'Calibración 80 %, concordancia 0,60 con 5 pares, retención 40 %, 3 rutinas por instructor.',
  },
  {
    id: 'fr-4',
    category: 'demo',
    front: 'Modo avión en la demo',
    back: 'Rutina descargada, modo avión y no cerrar la app.',
  },
  {
    id: 'fr-5',
    category: 'demo',
    front: 'Qué no afirmar',
    back: '3D, pagos, PDF, multimodal o precisión validada.',
  },
];

export const MEMORY_REFUERZO: MemoryPair[] = [
  {
    id: 'mr-1',
    category: 'priv',
    term: 'Solo resúmenes',
    definition: 'Nada de frames ni audio al servidor',
  },
  {
    id: 'mr-2',
    category: 'priv',
    term: 'Borrado bloqueado',
    definition: 'Instructor con cursos a cargo',
  },
  {
    id: 'mr-3',
    category: 'demo',
    term: 'Meta de calibración',
    definition: 'Meta del piloto: 80 %',
  },
  {
    id: 'mr-4',
    category: 'demo',
    term: 'Retención',
    definition: 'Meta del piloto: 40 % a 4 semanas',
  },
  {
    id: 'mr-5',
    category: 'demo',
    term: 'Afirmación no respaldada',
    definition: 'Decir 3D o precisión validada sin evidencia',
  },
];

export const REFUERZO_CATEGORIES: Record<string, DefenseCategory> = {
  quiz: 'demo',
  trueFalse: 'priv',
  fill: 'demo',
  order: 'priv',
  cards: 'priv',
  memory: 'demo',
};
