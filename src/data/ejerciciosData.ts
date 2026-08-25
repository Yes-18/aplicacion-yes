export interface EjercicioBase {
  id: string;
  nombre: string;
  categoria: 'gluteos' | 'piernas' | 'core' | 'postura' | 'brazos_espalda' | 'cuerpo_completo';
  objetivo: string;
  tipo: 'reps' | 'tiempo';
  seriesPorDefecto: number;
  repeticionesPorDefecto: number | string;
  duracionEstimadaSegundos: number; // ⏱️ Controla el reloj de ejecución
  descansoSegundos: number;
  instrucciones: string[];
  erroresComunes: string[];
  respiracion: string;
  sustitucion?: string;
  youtubeVideoId?: string;
  startTime?: number;
  endTime?: number;
}

export interface RutinaDia {
  dia: string;
  nombre: string;
  icono: string;
  ejerciciosIds: {
    id: string;
    series: number;
    reps: string | number;
  }[];
  ejerciciosCortosIds: string[];
}

export const BIBLIOTECA_EJERCICIOS: Record<string, EjercicioBase> = {
  // ==========================================
  // 🍑 GLÚTEOS & PIERNAS
  // ==========================================

  puente_gluteo: {
    id: 'puente_gluteo',
    nombre: 'Puente de glúteo',
    categoria: 'gluteos',
    objetivo: 'Fuerza de glúteos',
    tipo: 'reps',
    seriesPorDefecto: 3,
    repeticionesPorDefecto: '15–20',
    duracionEstimadaSegundos: 45,
    descansoSegundos: 60,
    instrucciones: [
      'Acuéstate boca arriba, flexiona rodillas y eleva la cadera contrayendo los glúteos arriba.'
    ],
    erroresComunes: [
      'Arquear excesivamente la espalda baja'
    ],
    respiracion: 'Exhala al subir',
    sustitucion: 'Puente de glúteo con una pierna',
    youtubeVideoId: 'ANB_ZGq0Sf8',
    startTime: 34,
    endTime: 60
  },

  sentadilla: {
    id: 'sentadilla',
    nombre: 'Sentadilla',
    categoria: 'piernas',
    objetivo: 'Fortalecer piernas y glúteos',
    tipo: 'reps',
    seriesPorDefecto: 3,
    repeticionesPorDefecto: '10–15',
    duracionEstimadaSegundos: 40,
    descansoSegundos: 60,
    instrucciones: [
      'Desciende la cadera hacia atrás y abajo manteniendo el pecho erguido.'
    ],
    erroresComunes: [
      'Rodillas hacia adentro'
    ],
    respiracion: 'Inhala al bajar, exhala al subir',
    sustitucion: 'Sentadilla a silla (para mayor facilidad)',
    youtubeVideoId: 'ANB_ZGq0Sf8',
    startTime: 515,
    endTime: 540
  },

  sentadilla_sumo: {
    id: 'sentadilla_sumo',
    nombre: 'Sentadilla sumo',
    categoria: 'piernas',
    objetivo: 'Enfoque en aductores y glúteo medio',
    tipo: 'reps',
    seriesPorDefecto: 3,
    repeticionesPorDefecto: '10–15',
    duracionEstimadaSegundos: 45,
    descansoSegundos: 60,
    instrucciones: [
      'Separa los pies más allá del ancho de tus hombros con las puntas hacia afuera.',
      'Desciende la cadera manteniendo la espalda recta y el pecho erguido.',
      'Asegurando que tus rodillas sigan la línea de tus pies.'
    ],
    erroresComunes: [
      'Inclinar el tronco hacia adelante'
    ],
    respiracion: 'Exhala al subir',
    sustitucion: 'Sentadilla normal',
    youtubeVideoId: 'UQIQJ2y3kcY',
    startTime: 7,
    endTime: 32
  },

  peso_muerto_rumano: {
    id: 'peso_muerto_rumano',
    nombre: 'Peso muerto rumano',
    categoria: 'piernas',
    objetivo: 'Trabajo de cadena posterior',
    tipo: 'reps',
    seriesPorDefecto: 3,
    repeticionesPorDefecto: '10–12',
    duracionEstimadaSegundos: 45,
    descansoSegundos: 60,
    instrucciones: [
      'Lleva la cadera hacia atrás con ligera flexión de rodillas y espalda completamente recta.'
    ],
    erroresComunes: [
      'Encorvar la espalda baja'
    ],
    respiracion: 'Inhala al bajar, exhala al subir',
    sustitucion: 'Good Morning (sin peso o con banda)',
    youtubeVideoId: 'Ysfd_ExNKbM',
    startTime: 210,
    endTime: 244
  },

  donkey_kick: {
    id: 'donkey_kick',
    nombre: 'Donkey Kick / patada de glúteo',
    categoria: 'gluteos',
    objetivo: 'Aislamiento de glúteo mayor (Sustituto oficial de Hip Thrust)',
    tipo: 'reps',
    seriesPorDefecto: 3,
    repeticionesPorDefecto: '12–15 c/pierna',
    duracionEstimadaSegundos: 60,
    descansoSegundos: 45,
    instrucciones: [
      'En cuadrupedia, empuja la planta del pie hacia el techo manteniendo la rodilla flexionada.'
    ],
    erroresComunes: [
      'Arquear la espalda lumbar'
    ],
    respiracion: 'Exhala al subir',
    sustitucion: 'Patada de glúteo de pie',
    youtubeVideoId: 'ANB_ZGq0Sf8',
    startTime: 184,
    endTime: 214
  },

  abduccion_cadera: {
    id: 'abduccion_cadera',
    nombre: 'Abducción de cadera',
    categoria: 'gluteos',
    objetivo: 'Trabajo de glúteo medio y lateral',
    tipo: 'reps',
    seriesPorDefecto: 3,
    repeticionesPorDefecto: '15–20',
    duracionEstimadaSegundos: 45,
    descansoSegundos: 45,
    instrucciones: [
      'Acuéstate de lado y eleva la pierna superior de forma controlada.'
    ],
    erroresComunes: [
      'Rotar el tronco hacia adelante'
    ],
    respiracion: 'Natural',
    youtubeVideoId: 'B0XXgguZhpY',
    startTime: 60,
    endTime: 80
  },

  fire_hydrant: {
    id: 'fire_hydrant',
    nombre: 'Fire Hydrant',
    categoria: 'gluteos',
    objetivo: 'Activación de glúteo medio',
    tipo: 'reps',
    seriesPorDefecto: 3,
    repeticionesPorDefecto: '12–15 c/lado',
    duracionEstimadaSegundos: 60,
    descansoSegundos: 45,
    instrucciones: [
      'En cuadrupedia, abre la pierna flexionada hacia el lateral.'
    ],
    erroresComunes: [
      'Girar todo el torso'
    ],
    respiracion: 'Exhala al abrir',
    youtubeVideoId: 'ZVfcRHhcBgg',
    startTime: 0,
    endTime: 50
  },

  zancada_atras: {
    id: 'zancada_atras',
    nombre: 'Zancada hacia atrás',
    categoria: 'piernas',
    objetivo: 'Equilibrio y fuerza unilateral',
    tipo: 'reps',
    seriesPorDefecto: 2,
    repeticionesPorDefecto: '10–12 c/pierna',
    duracionEstimadaSegundos: 50,
    descansoSegundos: 60,
    instrucciones: [
      'Da un paso atrás y baja verticalmente formando ángulos cómodos con ambas piernas.'
    ],
    erroresComunes: [
      'Perder el equilibrio por dar pasos muy cortos'
    ],
    respiracion: 'Exhala al subir',
    sustitucion: 'Zancada estática apoyada',
    youtubeVideoId: 'Xcfs_3DMKlc',
    startTime: 5,
    endTime: 33
  },

  // ==========================================
  // 🧘 CORE + POSTURA
  // ==========================================

  dead_bug: {
    id: 'dead_bug',
    nombre: 'Dead Bug',
    categoria: 'core',
    objetivo: 'Estabilidad profunda de core',
    tipo: 'reps',
    seriesPorDefecto: 3,
    repeticionesPorDefecto: '8–12 c/lado',
    duracionEstimadaSegundos: 50,
    descansoSegundos: 45,
    instrucciones: [
      'Extiende brazo y pierna contraria sin despegar la zona lumbar del suelo.'
    ],
    erroresComunes: [
      'Separar la espalda del piso'
    ],
    respiracion: 'Exhala al extender',
    youtubeVideoId: 'g_BYB0R-4Ws',
    startTime: 0,
    endTime: 90
  },

  bird_dog: {
    id: 'bird_dog',
    nombre: 'Bird Dog',
    categoria: 'postura',
    objetivo: 'Estabilidad de columna y postura',
    tipo: 'reps',
    seriesPorDefecto: 3,
    repeticionesPorDefecto: '8–12 c/lado',
    duracionEstimadaSegundos: 50,
    descansoSegundos: 45,
    instrucciones: [
      'En cuadrupedia, extiende brazo derecho y pierna izquierda simultáneamente.'
    ],
    erroresComunes: [
      'Girar la cadera'
    ],
    respiracion: 'Exhala al estirar',
    youtubeVideoId: 'xEDnlOxeJH4',
    startTime: 10,
    endTime: 54
  },

  reverse_crunch: {
    id: 'reverse_crunch',
    nombre: 'Reverse Crunch',
    categoria: 'core',
    objetivo: 'Abdomen bajo',
    tipo: 'reps',
    seriesPorDefecto: 3,
    repeticionesPorDefecto: '10–15',
    duracionEstimadaSegundos: 40,
    descansoSegundos: 45,
    instrucciones: [
      'Eleva las rodillas hacia el pecho despegando ligeramente la cadera.'
    ],
    erroresComunes: [
      'Usar impulso'
    ],
    respiracion: 'Exhala al subir',
    youtubeVideoId: 'gAyTBB4lm3I',
    startTime: 2,
    endTime: 64
  },

  heel_taps: {
    id: 'heel_taps',
    nombre: 'Heel Taps',
    categoria: 'core',
    objetivo: 'Trabajo de oblicuos',
    tipo: 'reps',
    seriesPorDefecto: 3,
    repeticionesPorDefecto: '15–20 c/lado',
    duracionEstimadaSegundos: 50,
    descansoSegundos: 45,
    instrucciones: [
      'Flexiona el tronco lateralmente tocando alternadamente tus talones.'
    ],
    erroresComunes: [
      'Forzar el cuello'
    ],
    respiracion: 'Fluida',
    youtubeVideoId: 'w2Um9ULrcBI',
    startTime: 0,
    endTime: 20
  },

  plancha: {
    id: 'plancha',
    nombre: 'Plancha',
    categoria: 'core',
    objetivo: 'Resistencia isométrica del core',
    tipo: 'tiempo',
    seriesPorDefecto: 3,
    repeticionesPorDefecto: '20–40 s',
    duracionEstimadaSegundos: 30,
    descansoSegundos: 45,
    instrucciones: [
      'Apóyate en antebrazos y puntas de los pies manteniendo el cuerpo en línea recta.'
    ],
    erroresComunes: [
      'Dejar caer la cadera'
    ],
    respiracion: 'Constante y controlada',
    sustitucion: 'Plancha con rodillas apoyadas',
    youtubeVideoId: 'ndJLm24-pNA',
    startTime: 52,
    endTime: 70
  },

  side_plank: {
    id: 'side_plank',
    nombre: 'Side Plank',
    categoria: 'core',
    objetivo: 'Oblicuos y estabilidad lateral',
    tipo: 'tiempo',
    seriesPorDefecto: 2,
    repeticionesPorDefecto: '20–30 s c/lado',
    duracionEstimadaSegundos: 40,
    descansoSegundos: 30,
    instrucciones: [
      'Apóyate sobre un antebrazo y eleva la cadera manteniendo el cuerpo alineado.'
    ],
    erroresComunes: [
      'Dejar caer la cadera'
    ],
    respiracion: 'Constante',
    youtubeVideoId: 'N_s9em1xTqU',
    startTime: 0,
    endTime: 60
  },

  wall_angels: {
    id: 'wall_angels',
    nombre: 'Wall Angels',
    categoria: 'postura',
    objetivo: 'Corrección de espalda alta y postura',
    tipo: 'reps',
    seriesPorDefecto: 2,
    repeticionesPorDefecto: '10–15',
    duracionEstimadaSegundos: 40,
    descansoSegundos: 30,
    instrucciones: [
      'Apoya espalda y cabeza en la pared o en el piso y desliza los brazos de forma controlada.'
    ],
    erroresComunes: [
      'Separar excesivamente la zona lumbar'
    ],
    respiracion: 'Exhala al subir',
    youtubeVideoId: 'cvx06snMQ3A',
    startTime: 0,
    endTime: 20
  },

  chin_tucks: {
    id: 'chin_tucks',
    nombre: 'Chin Tucks',
    categoria: 'postura',
    objetivo: 'Alineación cervical',
    tipo: 'reps',
    seriesPorDefecto: 2,
    repeticionesPorDefecto: '10–15',
    duracionEstimadaSegundos: 30,
    descansoSegundos: 30,
    instrucciones: [
      'Lleva la barbilla hacia atrás como si formaras una pequeña doble papada, sin bajar la cabeza.'
    ],
    erroresComunes: [
      'Inclinar la cabeza hacia abajo'
    ],
    respiracion: 'Exhala al retraer',
    youtubeVideoId: 'kGKfzC6Lh5E',
    startTime: 3,
    endTime: 50
  },

  superman: {
    id: 'superman',
    nombre: 'Superman',
    categoria: 'postura',
    objetivo: 'Fortalecer cadena posterior',
    tipo: 'reps',
    seriesPorDefecto: 2,
    repeticionesPorDefecto: '10–15',
    duracionEstimadaSegundos: 40,
    descansoSegundos: 30,
    instrucciones: [
      'Acuéstate boca abajo y eleva simultáneamente brazos y piernas unos centímetros.'
    ],
    erroresComunes: [
      'Forzar demasiado el cuello'
    ],
    respiracion: 'Exhala al subir',
    youtubeVideoId: 'J9zXkxUAfUA',
    startTime: 0,
    endTime: 54
  },

  // ==========================================
  // 💪 ESPALDA + BRAZOS
  // ==========================================

  remo_inclinado: {
    id: 'remo_inclinado',
    nombre: 'Remo inclinado',
    categoria: 'brazos_espalda',
    objetivo: 'Espalda media y dorsal',
    tipo: 'reps',
    seriesPorDefecto: 3,
    repeticionesPorDefecto: '10–15',
    duracionEstimadaSegundos: 45,
    descansoSegundos: 60,
    instrucciones: [
      'Con el torso inclinado y la espalda neutra, lleva los codos hacia atrás.'
    ],
    erroresComunes: [
      'Redondear la espalda'
    ],
    respiracion: 'Exhala al jalar',
    sustitucion: 'Remo con banda de resistencia',
    youtubeVideoId: '0FxzaPwAjRI',
    startTime: 0,
    endTime: 25
  },

  reverse_fly: {
    id: 'reverse_fly',
    nombre: 'Reverse Fly',
    categoria: 'brazos_espalda',
    objetivo: 'Espalda alta y hombro posterior',
    tipo: 'reps',
    seriesPorDefecto: 3,
    repeticionesPorDefecto: '12–15',
    duracionEstimadaSegundos: 45,
    descansoSegundos: 45,
    instrucciones: [
      'Con el torso inclinado, abre los brazos hacia los lados controladamente.'
    ],
    erroresComunes: [
      'Encoger los hombros hacia las orejas'
    ],
    respiracion: 'Exhala al abrir',
    youtubeVideoId: '6YwdobF9xTI',
    startTime: 0,
    endTime: 23
  },

  push_up_inclinada: {
    id: 'push_up_inclinada',
    nombre: 'Push-up inclinada',
    categoria: 'brazos_espalda',
    objetivo: 'Fortalecer pecho y brazos',
    tipo: 'reps',
    seriesPorDefecto: 2,
    repeticionesPorDefecto: '8–12',
    duracionEstimadaSegundos: 40,
    descansoSegundos: 60,
    instrucciones: [
      'Coloca las manos sobre una superficie elevada y baja el pecho de forma controlada.'
    ],
    erroresComunes: [
      'Dejar caer la cadera'
    ],
    respiracion: 'Exhala al empujar',
    sustitucion: 'Push-up contra la pared',
    youtubeVideoId: 'oKrqpvZd6hI',
    startTime: 5,
    endTime: 25
  },

  biceps_curl: {
    id: 'biceps_curl',
    nombre: 'Curl de bíceps',
    categoria: 'brazos_espalda',
    objetivo: 'Tonificación de bíceps',
    tipo: 'reps',
    seriesPorDefecto: 2,
    repeticionesPorDefecto: '12–15',
    duracionEstimadaSegundos: 40,
    descansoSegundos: 45,
    instrucciones: [
      'Flexiona los codos llevando las manos hacia los hombros con control.'
    ],
    erroresComunes: [
      'Usar impulso con la cadera'
    ],
    respiracion: 'Exhala al subir',
    youtubeVideoId: 'sYV-ki-1blM',
    startTime: 70,
    endTime: 95
  },

  triceps_extension: {
    id: 'triceps_extension',
    nombre: 'Extensión de tríceps',
    categoria: 'brazos_espalda',
    objetivo: 'Tonificación de brazos',
    tipo: 'reps',
    seriesPorDefecto: 2,
    repeticionesPorDefecto: '12–15',
    duracionEstimadaSegundos: 40,
    descansoSegundos: 45,
    instrucciones: [
      'Extiende los brazos de forma controlada manteniendo los codos estables.'
    ],
    erroresComunes: [
      'Abrir demasiado los codos'
    ],
    respiracion: 'Exhala al hacer fuerza',
    youtubeVideoId: 'iXY0jm665GQ',
    startTime: 20,
    endTime: 60
  },

  // ==========================================
  // 🌿 NUEVOS EJERCICIOS DE MOVILIDAD Y POSTURA
  // ==========================================
  'rotacion_toracica': {
    id: 'rotacion_toracica', nombre: 'Rotación torácica en cuatro apoyos', categoria: 'postura', objetivo: 'Movilidad de columna torácica',
    tipo: 'reps', seriesPorDefecto: 1, repeticionesPorDefecto: '8 por lado', duracionEstimadaSegundos: 45,
    descansoSegundos: 20, instrucciones: ['En posición de cuatro apoyos, coloca una mano detrás de la cabeza, gira el codo hacia el suelo y después abre el pecho girando el codo hacia arriba.'],
    erroresComunes: ['Arquear la zona lumbar en exceso'], respiracion: 'Exhala al abrir hacia arriba', youtubeVideoId: 'iWxGRsCGURM', startTime: 0, endTime: 14
  },
  'circulos_hombros': {
    id: 'circulos_hombros', nombre: 'Círculos de hombros', categoria: 'postura', objetivo: 'Movilidad articular de hombros',
    tipo: 'tiempo', seriesPorDefecto: 1, repeticionesPorDefecto: '30 s', duracionEstimadaSegundos: 30,
    descansoSegundos: 15, instrucciones: ['De pie, haces círculos grandes y controlados con ambos hombros hacia adelante y hacia atrás.'],
    erroresComunes: ['Movimientos muy bruscos o rápidos'], respiracion: 'Constante y fluida', youtubeVideoId: '8xQao07OrF0', startTime: 0, endTime: 15
  },
  'circulos_brazos': {
    id: 'circulos_brazos', nombre: 'Círculos de brazos', categoria: 'postura', objetivo: 'Activación de hombros y brazos',
    tipo: 'tiempo', seriesPorDefecto: 1, repeticionesPorDefecto: '30 s', duracionEstimadaSegundos: 30,
    descansoSegundos: 15, instrucciones: ['Con los brazos extendidos a los lados, haces círculos amplios manteniendo el control.'],
    erroresComunes: ['Flexionar los codos'], respiracion: 'Constante', youtubeVideoId: '_zNxZGOjNXk', startTime: 0, endTime: 19
  },
  'gato_vaca': {
    id: 'gato_vaca', nombre: 'Gato-Vaca', categoria: 'postura', objetivo: 'Movilidad de columna vertebral',  //ME QEDE AQIIIIIIIIIIIII!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!///
    tipo: 'reps', seriesPorDefecto: 1, repeticionesPorDefecto: '10 reps', duracionEstimadaSegundos: 40,
    descansoSegundos: 20, instrucciones: ['En cuatro apoyos: arqueas suavemente la espalda mientras abres el pecho (Vaca); después redondeas la espalda hacia el techo metiendo la barbilla (Gato).'],
    erroresComunes: ['Forzar el cuello'], respiracion: 'Inhala en vaca, exhala en gato', youtubeVideoId: 'xEDnlOxeJH4', startTime: 10, endTime: 54
  },
  'circulos_cadera_pie': {
    id: 'circulos_cadera_pie', nombre: 'Círculos de cadera de pie', categoria: 'piernas', objetivo: 'Movilidad de cadera',
    tipo: 'tiempo', seriesPorDefecto: 1, repeticionesPorDefecto: '30 s', duracionEstimadaSegundos: 30,
    descansoSegundos: 15, instrucciones: ['Con las manos sobre la cintura, haces círculos amplios y controlados con la cadera hacia ambos lados.'],
    erroresComunes: ['Mover el tronco en exceso en lugar de la cadera'], respiracion: 'Constante', youtubeVideoId: 'ZVfcRHhcBgg', startTime: 0, endTime: 50
  },
  'balanceo_pierna': {
    id: 'balanceo_pierna', nombre: 'Balanceo de pierna adelante y atrás', categoria: 'piernas', objetivo: 'Movilidad de cadera y activación',
    tipo: 'reps', seriesPorDefecto: 1, repeticionesPorDefecto: '10 por pierna', duracionEstimadaSegundos: 40,
    descansoSegundos: 15, instrucciones: ['Apoyándote de un soporte si es necesario, balanceas una pierna suavemente hacia delante y hacia atrás de forma fluida.'],
    erroresComunes: ['Perder el equilibrio por ir demasiado rápido'], respiracion: 'Fluida', youtubeVideoId: 'Xcfs_3DMKlc', startTime: 5, endTime: 33
  },
  'balanceo_lateral': {
    id: 'balanceo_lateral', nombre: 'Balanceo lateral de pierna', categoria: 'piernas', objetivo: 'Movilidad lateral de cadera',
    tipo: 'reps', seriesPorDefecto: 1, repeticionesPorDefecto: '10 por pierna', duracionEstimadaSegundos: 40,
    descansoSegundos: 15, instrucciones: ['Balanceas una pierna de lado a lado por delante del cuerpo, de forma controlada.'],
    erroresComunes: ['Girar la cadera en la dirección incorrecta'], respiracion: 'Fluida', youtubeVideoId: 'Xcfs_3DMKlc', startTime: 5, endTime: 33
  },
  'movilidad_tobillo': {
    id: 'movilidad_tobillo', nombre: 'Movilidad de tobillo contra pared', categoria: 'piernas', objetivo: 'Rango de movimiento del tobillo',
    tipo: 'reps', seriesPorDefecto: 1, repeticionesPorDefecto: '10 por lado', duracionEstimadaSegundos: 40,
    descansoSegundos: 15, instrucciones: ['Colocas un pie cerca de una pared y llevas la rodilla hacia delante intentando tocar la pared sin despegar el talón del suelo.'],
    erroresComunes: ['Levantar el talón del piso'], respiracion: 'Constante', youtubeVideoId: 'Xcfs_3DMKlc', startTime: 5, endTime: 33
  },
  'enhebrar_aguja': {
    id: 'enhebrar_aguja', nombre: 'Enhebrar la aguja', categoria: 'postura', objetivo: 'Movilidad dorsal y de hombros',
    tipo: 'tiempo', seriesPorDefecto: 1, repeticionesPorDefecto: '30 s por lado', duracionEstimadaSegundos: 30,
    descansoSegundos: 15, instrucciones: ['En cuatro apoyos, pasas un brazo por debajo del otro, deslizas el hombro hacia el suelo y mantienes la posición suavemente.'],
    erroresComunes: ['Aplicar demasiada presión sobre el cuello'], respiracion: 'Exhala al descender', youtubeVideoId: 'xEDnlOxeJH4', startTime: 10, endTime: 54
  },
  'rotacion_columna_sentado': {
    id: 'rotacion_columna_sentado', nombre: 'Rotación de columna sentado', categoria: 'postura', objetivo: 'Movilidad de columna',
    tipo: 'tiempo', seriesPorDefecto: 1, repeticionesPorDefecto: '30 s por lado', duracionEstimadaSegundos: 30,
    descansoSegundos: 15, instrucciones: ['Sentada con la espalda larga y erguida, giras suavemente el torso hacia un lado apoyando las manos con suavidad.'],
    erroresComunes: ['Encorvar la espalda al girar'], respiracion: 'Exhala al realizar la torsión', youtubeVideoId: 'g_BYB0R-4Ws', startTime: 0, endTime: 45
  },
  'wall_slides': {
    id: 'wall_slides', nombre: 'Wall Slides', categoria: 'postura', objetivo: 'Control y movilidad escapular',
    tipo: 'reps', seriesPorDefecto: 2, repeticionesPorDefecto: '10 reps', duracionEstimadaSegundos: 40,
    descansoSegundos: 30, instrucciones: ['De pie contra una pared, apoyas la espalda y los brazos en ángulo de 90° y los deslizas lentamente hacia arriba y abajo.'],
    erroresComunes: ['Separar la zona lumbar de la pared'], respiracion: 'Exhala al subir los brazos', youtubeVideoId: 'cvx06snMQ3A', startTime: 0, endTime: 20
  },
  'rotacion_externa_hombro': {
    id: 'rotacion_externa_hombro', nombre: 'Rotación externa de hombro sin peso', categoria: 'brazos_espalda', objetivo: 'Salud del manguito rotador',
    tipo: 'reps', seriesPorDefecto: 1, repeticionesPorDefecto: '10 por lado', duracionEstimadaSegundos: 40,
    descansoSegundos: 15, instrucciones: ['Con el codo pegado firmemente al cuerpo y flexionado a 90°, giras el antebrazo hacia afuera de forma controlada.'],
    erroresComunes: ['Separar el codo del torso'], respiracion: 'Fluida', youtubeVideoId: '6YwdobF9xTI', startTime: 0, endTime: 23
  },
  'apertura_dinamica_pecho': {
    id: 'apertura_dinamica_pecho', nombre: 'Apertura dinámica de pecho', categoria: 'brazos_espalda', objetivo: 'Movilidad pectoral',
    tipo: 'reps', seriesPorDefecto: 1, repeticionesPorDefecto: '10 reps', duracionEstimadaSegundos: 30,
    descansoSegundos: 15, instrucciones: ['Abres ambos brazos hacia atrás de forma suave para expandir el pecho y vuelves a juntarlos al frente.'],
    erroresComunes: ['Arquear la espalda baja al abrir'], respiracion: 'Inhala al abrir el pecho', youtubeVideoId: '6YwdobF9xTI', startTime: 0, endTime: 23
  },
  'circulos_controlados_cadera': {
    id: 'circulos_controlados_cadera', nombre: 'Círculos controlados de cadera en cuatro apoyos', categoria: 'gluteos', objetivo: 'Movilidad articular de cadera (CARs)',
    tipo: 'reps', seriesPorDefecto: 1, repeticionesPorDefecto: '5 por pierna', duracionEstimadaSegundos: 40,
    descansoSegundos: 15, instrucciones: ['En posición de cuatro apoyos, elevas una rodilla hacia el lateral y dibujas un círculo lento y completamente controlado.'],
    erroresComunes: ['Girar todo el torso en lugar de aislar la cadera'], respiracion: 'Constante', youtubeVideoId: 'ZVfcRHhcBgg', startTime: 0, endTime: 50
  },
  'sentadilla_profunda_asistida': {
    id: 'sentadilla_profunda_asistida', nombre: 'Sentadilla profunda asistida', categoria: 'piernas', objetivo: 'Movilidad profunda de cadera y tobillos',
    tipo: 'tiempo', seriesPorDefecto: 1, repeticionesPorDefecto: '30 s', duracionEstimadaSegundos: 30,
    descansoSegundos: 15, instrucciones: ['Sujetándote de un soporte estable, bajas a una sentadilla profunda cómoda y realizas pequeños movimientos laterales o rebotes suaves.'],
    erroresComunes: ['Elevar los talones del suelo'], respiracion: 'Fluida y profunda', youtubeVideoId: 'UQIQJ2y3kcY', startTime: 7, endTime: 32
  },
  'estiramiento_gluteo_figura_4': {
    id: 'estiramiento_gluteo_figura_4', nombre: 'Estiramiento de glúteo en figura 4', categoria: 'gluteos', objetivo: 'Estiramiento de glúteo y piramidal',
    tipo: 'tiempo', seriesPorDefecto: 1, repeticionesPorDefecto: '30 s por lado', duracionEstimadaSegundos: 30,
    descansoSegundos: 15, instrucciones: ['Acostada boca arriba, flexionas ambas piernas, cruzas un tobillo sobre la rodilla opuesta formando un “4” y acercas la pierna hacia ti.'],
    erroresComunes: ['Tensar los hombros y el cuello'], respiracion: 'Profunda y relajada', youtubeVideoId: 'ANB_ZGq0Sf8', startTime: 34, endTime: 60
  },
  'estiramiento_quads_pie': {
    id: 'estiramiento_quads_pie', nombre: 'Estiramiento de cuádriceps de pie', categoria: 'piernas', objetivo: 'Estiramiento del cuádriceps',
    tipo: 'tiempo', seriesPorDefecto: 1, repeticionesPorDefecto: '30 s por lado', duracionEstimadaSegundos: 30,
    descansoSegundos: 15, instrucciones: ['De pie (apoyándote si lo necesitas), flexionas una rodilla, sujetas el tobillo y acercas suavemente el talón hacia el glúteo.'],
    erroresComunes: ['Arquear la espalda baja o separar la rodilla hacia afuera'], respiracion: 'Lenta y profunda', youtubeVideoId: 'Xcfs_3DMKlc', startTime: 5, endTime: 33
  },
  'estiramiento_isquios_sentado': {
    id: 'estiramiento_isquios_sentado', nombre: 'Estiramiento de isquiotibiales sentado con una pierna extendida', categoria: 'piernas', objetivo: 'Estiramiento de cadena posterior',
    tipo: 'tiempo', seriesPorDefecto: 1, repeticionesPorDefecto: '30 s por lado', duracionEstimadaSegundos: 30,
    descansoSegundos: 15, instrucciones: ['Sentada en el suelo, extiendes una pierna mientras flexionas la otra; inclinas el torso desde la cadera hacia la pierna extendida.'],
    erroresComunes: ['Encorvar la espalda superior para llegar más lejos'], respiracion: 'Exhala al ceder en el estiramiento', youtubeVideoId: 'Ysfd_ExNKbM', startTime: 210, endTime: 244
  },
  'estiramiento_pecho_pared': {
    id: 'estiramiento_pecho_pared', nombre: 'Estiramiento de pecho en pared', categoria: 'postura', objetivo: 'Estiramiento pectoral y de hombros',
    tipo: 'tiempo', seriesPorDefecto: 1, repeticionesPorDefecto: '30 s por lado', duracionEstimadaSegundos: 30,
    descansoSegundos: 15, instrucciones: ['Colocas la mano o antebrazo contra una pared y giras suavemente el torso hacia el lado contrario para abrir el pecho.'],
    erroresComunes: ['Forzar la articulación del hombro'], respiracion: 'Profunda', youtubeVideoId: '6YwdobF9xTI', startTime: 0, endTime: 23
  },
  'postura_nino': {
    id: 'postura_nino', nombre: 'Postura del niño', categoria: 'postura', objetivo: 'Relajación profunda de espalda',
    tipo: 'tiempo', seriesPorDefecto: 1, repeticionesPorDefecto: '45 s', duracionEstimadaSegundos: 45,
    descansoSegundos: 15, instrucciones: ['De rodillas en el suelo, llevas los glúteos hacia los talones, estiras los brazos al frente y apoyas la frente con suavidad.'],
    erroresComunes: ['Elevar los glúteos de los talones'], respiracion: 'Lenta y relajada en la espalda', youtubeVideoId: '7XqV_t5dkr0', startTime: 0, endTime: 45
  },
  'estiramiento_flexor_cadera_zancada': {
    id: 'estiramiento_flexor_cadera_zancada', nombre: 'Estiramiento del flexor de cadera en zancada', categoria: 'piernas', objetivo: 'Estiramiento de psoas y cadera',
    tipo: 'tiempo', seriesPorDefecto: 1, repeticionesPorDefecto: '45 s por lado', duracionEstimadaSegundos: 45,
    descansoSegundos: 15, instrucciones: ['Una rodilla apoyada en el suelo y la otra pierna adelantada en zancada; llevas suavemente la cadera hacia delante sintiendo el estiramiento adelante.'],
    erroresComunes: ['Arquear la zona lumbar'], respiracion: 'Profunda', youtubeVideoId: 'Xcfs_3DMKlc', startTime: 33, endTime: 60
  },
  'estiramiento_mariposa': {
    id: 'estiramiento_mariposa', nombre: 'Estiramiento de mariposa', categoria: 'piernas', objetivo: 'Estiramiento de aductores y entrepierna',
    tipo: 'tiempo', seriesPorDefecto: 1, repeticionesPorDefecto: '45 s', duracionEstimadaSegundos: 45,
    descansoSegundos: 15, instrucciones: ['Sentada en el suelo con las plantas de los pies juntas y las rodillas abiertas hacia los lados; mantienes la espalda recta.'],
    erroresComunes: ['Empujar las rodillas con fuerza con los codos'], respiracion: 'Relajada', youtubeVideoId: 'UQIQJ2y3kcY', startTime: 7, endTime: 32
  },
  'paloma_modificada': {
    id: 'paloma_modificada', nombre: 'Postura de la paloma modificada', categoria: 'gluteos', objetivo: 'Apertura profunda de cadera',
    tipo: 'tiempo', seriesPorDefecto: 1, repeticionesPorDefecto: '45 s por lado', duracionEstimadaSegundos: 45,
    descansoSegundos: 15, instrucciones: ['Versión cómoda en el suelo cruzando una pierna por delante con la rodilla flexionada y extendiendo la otra hacia atrás para abrir la cadera.'],
    erroresComunes: ['Girar la cadera hacia un lado desalineando el cuerpo'], respiracion: 'Profunda', youtubeVideoId: 'ANB_ZGq0Sf8', startTime: 184, endTime: 214
  },
  'estiramiento_hombro_cruzado': {
    id: 'estiramiento_hombro_cruzado', nombre: 'Estiramiento posterior del hombro cruzando el brazo', categoria: 'brazos_espalda', objetivo: 'Estiramiento de deltoides posterior',
    tipo: 'tiempo', seriesPorDefecto: 1, repeticionesPorDefecto: '45 s por lado', duracionEstimadaSegundos: 45,
    descansoSegundos: 15, instrucciones: ['Cruzas un brazo recto por delante del pecho y lo acercas suavemente con el otro brazo hacia tu cuerpo.'],
    erroresComunes: ['Elevar el hombro hacia la oreja'], respiracion: 'Fluida', youtubeVideoId: '6YwdobF9xTI', startTime: 0, endTime: 23
  },
  'estiramiento_cuello': {
    id: 'estiramiento_cuello', nombre: 'Estiramiento lateral suave del cuello', categoria: 'postura', objetivo: 'Liberar tensión cervical',
    tipo: 'tiempo', seriesPorDefecto: 1, repeticionesPorDefecto: '30 s por lado', duracionEstimadaSegundos: 30,
    descansoSegundos: 15, instrucciones: ['Sentada o de pie, inclinas suavemente la cabeza llevando la oreja hacia el hombro, sin aplicar fuerza excesiva con la mano.'],
    erroresComunes: ['Tirar de la cabeza con la mano'], respiracion: 'Lenta y relajada', youtubeVideoId: 'kGKfzC6Lh5E', startTime: 3, endTime: 50
  }
};

// ==========================================
// 📅 PROGRAMA SEMANAL
// ==========================================

export const PROGRAMA_SEMANAL: Record<string, RutinaDia> = {
  lunes: {
    dia: 'Lunes',
    nombre: 'Glúteos + Piernas',
    icono: '🍑',
    ejerciciosIds: [
      { id: 'puente_gluteo', series: 3, reps: '15–20' },
      { id: 'sentadilla', series: 3, reps: '10–15' },
      { id: 'peso_muerto_rumano', series: 3, reps: '10–12' },
      { id: 'donkey_kick', series: 3, reps: '12–15 c/pierna' },
      { id: 'abduccion_cadera', series: 3, reps: '15–20' },
      { id: 'zancada_atras', series: 2, reps: '10–12 c/pierna' }
    ],
    ejerciciosCortosIds: [
      'puente_gluteo',
      'sentadilla',
      'peso_muerto_rumano',
      'donkey_kick'
    ]
  },

  martes: {
    dia: 'Martes',
    nombre: 'Core + Abdomen + Postura',
    icono: '🧘',
    ejerciciosIds: [
      { id: 'dead_bug', series: 3, reps: '8–12 c/lado' },
      { id: 'bird_dog', series: 3, reps: '8–12 c/lado' },
      { id: 'reverse_crunch', series: 3, reps: '10–15' },
      { id: 'heel_taps', series: 3, reps: '15–20 c/lado' },
      { id: 'plancha', series: 3, reps: '20–40 s' },
      { id: 'side_plank', series: 2, reps: '20–30 s c/lado' },
      { id: 'wall_angels', series: 2, reps: '10–15' },
      { id: 'chin_tucks', series: 2, reps: '10–15' }
    ],
    ejerciciosCortosIds: [
      'dead_bug',
      'reverse_crunch',
      'plancha',
      'wall_angels'
    ]
  },

  miercoles: {
    dia: 'Miércoles',
    nombre: 'Glúteos + Pierna (Variación)',
    icono: '🍑',
    ejerciciosIds: [
      { id: 'puente_gluteo', series: 3, reps: '15–20' },
      { id: 'sentadilla_sumo', series: 3, reps: '10–15' },
      { id: 'peso_muerto_rumano', series: 3, reps: '10–12' },
      { id: 'fire_hydrant', series: 3, reps: '12–15 c/lado' },
      { id: 'abduccion_cadera', series: 3, reps: '15–20' },
      { id: 'zancada_atras', series: 2, reps: '10–12 c/pierna' }
    ],
    ejerciciosCortosIds: [
      'puente_gluteo',
      'sentadilla_sumo',
      'peso_muerto_rumano',
      'fire_hydrant'
    ]
  },

  jueves: {
    dia: 'Jueves',
    nombre: 'Espalda + Brazos + Postura',
    icono: '💪',
    ejerciciosIds: [
      { id: 'remo_inclinado', series: 3, reps: '10–15' },
      { id: 'reverse_fly', series: 3, reps: '12–15' },
      { id: 'push_up_inclinada', series: 2, reps: '8–12' },
      { id: 'biceps_curl', series: 2, reps: '12–15' },
      { id: 'triceps_extension', series: 2, reps: '12–15' },
      { id: 'wall_angels', series: 2, reps: '10–15' },
      { id: 'chin_tucks', series: 2, reps: '10–15' }
    ],
    ejerciciosCortosIds: [
      'remo_inclinado',
      'reverse_fly',
      'push_up_inclinada',
      'wall_angels'
    ]
  },

  viernes: {
    dia: 'Viernes',
    nombre: 'Glúteos + Core',
    icono: '🍑',
    ejerciciosIds: [
      { id: 'puente_gluteo', series: 3, reps: '15–20' },
      { id: 'donkey_kick', series: 3, reps: '12–15 c/lado' },
      { id: 'fire_hydrant', series: 3, reps: '12–15 c/lado' },
      { id: 'abduccion_cadera', series: 3, reps: '15–20' },
      { id: 'dead_bug', series: 3, reps: '8–12 c/lado' },
      { id: 'reverse_crunch', series: 3, reps: '10–15' },
      { id: 'plancha', series: 2, reps: '20–40 s' }
    ],
    ejerciciosCortosIds: [
      'puente_gluteo',
      'donkey_kick',
      'dead_bug',
      'plancha'
    ]
  },

  sabado: {
    dia: 'Sábado',
    nombre: 'Recuperación Activa',
    icono: '🌿',
    ejerciciosIds: [],
    ejerciciosCortosIds: []
  },

  domingo: {
    dia: 'Domingo',
    nombre: 'Descanso Total',
    icono: '🌙',
    ejerciciosIds: [],
    ejerciciosCortosIds: []
  }
};