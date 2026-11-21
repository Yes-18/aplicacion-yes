import Dexie, { type Table } from 'dexie';
import type { FinanceLog, HabitLog, MoodLog, PrivateNote } from '../db';

export type TipoActividadHorario = 'fija' | 'preferida' | 'flexible' | 'recurrente' | 'opcional';
export type PrioridadActividad = 'alta' | 'media' | 'baja';
export type EstadoActividad = 'pendiente' | 'en_progreso' | 'completada' | 'pospuesta' | 'cancelada';
export type EstadoMeta = 'activa' | 'pausada' | 'completada' | 'cancelada';
export type MomentoBloque = 'manana' | 'tarde' | 'noche' | 'otros';

export interface CheckInMiEspacio {
  id?: number;
  fecha: string;
  timestamp: number;
  animo: number;
  energia: number;
  estres: number;
  sueno: number;
  horasSueno?: number;
  emocionesPrincipales?: string[];
  notaReflexion?: string;
  comparacion?: { conQue: string; emociones: string[]; notaDetalle: string; };
}

export interface TransaccionDinero {
  id?: number;
  fecha: string;
  timestamp: number;
  concepto: string;
  monto: number;
  categoria: string;
  tipo: 'ingreso' | 'gasto' | 'abono_moto' | 'ahorro';
  cuentaId?: number;
}

export interface CuentaFinanciera {
  id?: number;
  nombre: string;
  icono: string;
  saldoInicial: number;
  creadaEn: number;
  esPrincipal?: boolean;
}

export type TipoRelacion = 'familia' | 'amistad' | 'pareja' | 'otro';
export type CategoriaRecuerdo = TipoRelacion | 'general';
export type EstadoActividadRelacion = 'pendiente' | 'completada' | 'cancelada';

export interface PersonaRelacion {
  id?: number;
  nombre: string;
  tipo: TipoRelacion;
  parentesco?: string;
  cumpleanos?: string;
  fechaConocimos?: string;
  intereses: string;
  detalles: string;
  notas: string;
  foto?: Blob;
  favorita: boolean;
  creadaEn: number;
  actualizadaEn: number;
  eliminadoEn?: number;
}

export interface RecuerdoRelacion {
  id?: number;
  titulo: string;
  descripcion: string;
  fecha: string;
  lugar: string;
  album: string;
  categoria: CategoriaRecuerdo;
  personaIds: number[];
  foto?: Blob;
  favorito: boolean;
  creadoEn: number;
  eliminadoEn?: number;
}

export interface ActividadRelacion {
  id?: number;
  titulo: string;
  fecha: string;
  hora?: string;
  tipo?: 'plan' | 'recordatorio';
  propuestoPorPareja?: boolean;
  personaIds: number[];
  notas: string;
  estado: EstadoActividadRelacion;
  plannerActivityId?: number;
  creadaEn: number;
  completadaEn?: number;
  eliminadoEn?: number;
}

export interface ReflexionRelacion {
  id?: number;
  personaId?: number;
  fecha: string;
  situacion: string;
  emociones: string;
  necesidad: string;
  mensaje: string;
  resultado: string;
  limite: string;
  ejercicio?: string;
  tipo?: TipoRelacion;
  creadoEn: number;
  eliminadoEn?: number;
}

export interface PerfilRelaciones {
  key: 'perfil';
  situacionSentimental: string;
  busco: string;
  valores: string;
  cualidades: string;
  noNegociables: string;
  limites: string;
  necesidades: string;
  comunicacion: string;
  recordatoriosActivos: boolean;
  bienestar?: number;
  seguridadLimites?: number;
  estadoGrupos?: Partial<Record<'familia' | 'amistad' | 'pareja', number>>;
  notasGrupos?: Partial<Record<'familia' | 'amistad' | 'pareja', string>>;
  acuerdosPareja?: string;
  estiloComunicacion?: Partial<Record<'asertiva' | 'tranquila' | 'ansiosa', number>>;
  diasPapelera: number;
  actualizadaEn: number;
}

export interface MetaRelacion {
  id?: number;
  titulo: string;
  tipo?: TipoRelacion;
  fechaObjetivo?: string;
  completada: boolean;
  creadaEn: number;
  completadaEn?: number;
  eliminadoEn?: number;
}

export interface MetaAccion {
  id: string;
  nombre: string;
  duracionMin: number;
  prioridad: PrioridadActividad;
  esHabito?: boolean;
  diasSemana?: number[];
  franja?: MomentoBloque;
  recordatoriosHoras?: string[];
  vecesPorDia?: number;
  progresoVecesHoy?: number;
  progresoFecha?: string;
}

export interface MetaItem {
  id?: number;
  nombre: string;
  motivo?: string;
  icono: string;
  colorAcento?: string;
  area: string;
  fechaObjetivo?: string;
  prioridad: PrioridadActividad;
  estado: EstadoMeta;
  progreso: number;
  fechaCreacion: string;
  acciones?: MetaAccion[];
}

export interface ActividadPlanificador {
  id?: number;
  metaId?: number;
  accionId?: string;
  titulo: string;
  area: string;
  fechaISO: string;
  horaInicio?: string;
  horaFin?: string;
  duracionMinutos?: number;
  tipoHorario: TipoActividadHorario;
  prioridad: PrioridadActividad;
  bloque: MomentoBloque;
  estado: EstadoActividad;
  fechaCompletado?: string;
  esHabito?: boolean;
  recordatoriosHoras?: string[];
  vecesObjetivo?: number;
  vecesCompletadas?: number;
}

export interface BloqueDisponibilidad {
  id?: number;
  diaSemana: number;
  etiqueta: string;
  horaInicio: string;
  horaFin: string;
  esOcupado: boolean;
}

export interface EntrenamientoLog {
  id?: number;
  fecha: string;
  rutinaNombre: string;
  modo: '15min' | 'completa';
  ejerciciosCount: number;
}

export interface MateriaAcademica {
  id?: number;
  nombre: string;
  creadoEn: number;
}

export interface PendienteAcademico {
  id?: number;
  titulo: string;
  tipo: 'tarea' | 'examen' | 'fecha_importante';
  materiaId?: number;
  fecha: string;
  prioridad: 'alta' | 'media' | 'baja';
  completado: boolean;
}

export interface ProyectoUniversitario {
  id?: number;
  nombre: string;
  etapa: string;
  notas?: string;
  progreso: number;
  actualizadoEn: number;
}

export interface SesionEstudio {
  id?: number;
  fecha: string;
  tema: string;
  habilidad: 'Python' | 'Ciberseguridad' | 'Inglés' | 'Otra';
  minutos: number;
  timestamp: number;
}

export type CategoriaDiario = 'pensamientos' | 'experiencias' | 'aprendizajes' | 'preocupaciones' | 'reflexiones' | 'carta_futuro';

export interface EntradaDiario {
  id?: number;
  titulo: string;
  descripcion: string;
  fecha: string;
  categoria: CategoriaDiario;
  etiquetas: string[];
  fotografia?: string;
  favorita: boolean;
  timestamp: number;
}

export type CategoriaCrecimiento = 'cualidad' | 'logro' | 'inseguridad' | 'pregunta' | 'afirmacion' | 'me_gusta' | 'mejorar';

export interface RegistroCrecimiento {
  id?: number;
  categoria: CategoriaCrecimiento;
  contenido: string;
  respuesta?: string;
  fecha: string;
  timestamp: number;
}

export interface HabitoPersonal {
  id?: number;
  nombre: string;
  frecuencia: 'diaria' | 'semanal' | 'personalizada';
  diasSemana: number[];
  horario?: string;
  minimo: string;
  intermedio: string;
  completo: string;
  recordatorio?: string;
  pausado: boolean;
  creadoEn: number;
}

export interface RegistroHabitoPersonal {
  id?: number;
  habitoId: number;
  fecha: string;
  nivel: 'minimo' | 'intermedio' | 'completo' | 'omitido';
  motivo?: string;
  timestamp: number;
}

export type CategoriaEspiritual = 'versiculo' | 'reflexion' | 'oracion' | 'peticion' | 'agradecimiento' | 'lectura' | 'ensenanza' | 'objetivo';

export interface RegistroEspiritual {
  id?: number;
  categoria: CategoriaEspiritual;
  titulo: string;
  contenido: string;
  referencia?: string;
  completado: boolean;
  fecha: string;
  timestamp: number;
}

export type TipoAprendizaje = 'libro' | 'curso' | 'video' | 'podcast' | 'tema';

export interface RegistroAprendizaje {
  id?: number;
  tipo: TipoAprendizaje;
  titulo: string;
  estado: 'pendiente' | 'leyendo' | 'terminado';
  progreso?: string;
  objetivo?: string;
  notas?: string;
  fecha: string;
  timestamp: number;
}

// Estilo & Yo Pro Universal
export type AreaEstilo = 'skincare' | 'cabello' | 'autocuidado' | 'estilo' | 'maquillaje' | 'imagen';
export type CategoriaRegistroEstilo = 'rutina' | 'tratamiento' | 'mascarilla' | 'lavado' | 'hidratacion' | 'protector_solar' | 'unas' | 'cuerpo' | 'depilacion' | 'maquillaje' | 'outfit' | 'otro';
export type TipoPerfilEstilo = 'cabello' | 'estilo';
export type AreaIdeaEstilo = 'skincare' | 'cabello' | 'autocuidado' | 'estilo' | 'maquillaje' | 'general';

export interface PerfilEstilo {
  id?: number;
  tipo: TipoPerfilEstilo;
  datos: Record<string, string>;
  actualizadoEn: number;
}

export interface ProductoEstilo {
  id?: number;
  area: AreaEstilo;
  categoria: string;
  nombre: string;
  marca?: string;
  notas?: string;
  favorito?: boolean;
  imagen?: string;
  creadoEn: number;
}

// TABLA UNIVERSAL DE IDEAS Y DESCUBRIMIENTOS (TikTok / IG / YouTube)
export interface BibliotecaEstiloItem {
  id?: number;
  area: AreaIdeaEstilo;
  titulo: string;
  fuente: 'TikTok' | 'Instagram' | 'YouTube' | 'Enlace' | 'Nota';
  objetivoOTag: string;
  notas?: string;
  enlaceUrl?: string;
  imagen?: string;
  estado: 'Por probar' | 'Probado' | 'Favorito' | 'Guardado';
  timestamp: number;
}

export interface RutinaCabelloItem {
  id?: number;
  nombre: string;
  tipo: 'Lavado' | 'Definición' | 'Tratamiento' | 'Noche' | 'Refresh' | 'Especial' | 'Receta';
  objetivo: string;
  pasos: string[];
  frecuente?: boolean;
}

export interface RecetaCabelloItem {
  id?: number;
  nombre: string;
  objetivo: string;
  ingredientes: string[];
  preparacion: string;
  estado: 'Por probar' | 'Probada';
  imagen?: string;
}

export interface PlanCabelloItem {
  id?: number;
  fechaISO: string;
  diaSemana: string;
  tituloActividad: string;
  tipo: 'rutina' | 'receta' | 'refresh';
  completado: boolean;
  evaluacion?: {
    estrellas: number;
    gusta: boolean;
    repetir: boolean;
    comentario?: string;
  };
}

export interface RegistroEstilo {
  id?: number;
  area: AreaEstilo;
  categoria: CategoriaRegistroEstilo;
  titulo: string;
  fecha: string;
  timestamp: number;
  nota?: string;
  imagen?: string;
}

export interface OutfitEstilo {
  id?: number;
  nombre: string;
  descripcion: string;
  categoria: string;
  icono?: string;
  favorito: boolean;
  imagen?: string;
  fechaCreacion: string;
  timestamp: number;
}

export interface LookMaquillaje {
  id?: number;
  nombre: string;
  categoria: string;
  instrucciones?: string;
  imagen?: string;
  timestamp: number;
}

export interface RegistroEvolucion {
  id?: number;
  fecha: string;
  categoria: 'piel' | 'cabello' | 'estilo' | 'autocuidado' | 'maquillaje' | 'general';
  nota?: string;
  imagen?: string;
  timestamp: number;
}

export interface VisionPersonal {
  id?: number;
  verme: string;
  sentirme: string;
  mejorar: string;
  conservar: string;
  construirEstilo: string;
  actualizadoEn: number;
}

export type AppBackgroundPreset = 'original' | 'aurora' | 'ocean' | 'sunset' | 'custom';

export interface AppAppearancePreference {
  key: 'background';
  preset: AppBackgroundPreset;
  image?: Blob;
  updatedAt: number;
}

export class YesDatabase extends Dexie {
  habitLogs!: Table<HabitLog>;
  moodLogs!: Table<MoodLog>;
  financeLogs!: Table<FinanceLog>;
  privateNotes!: Table<PrivateNote>;
  miEspacio!: Table<CheckInMiEspacio>;
  finanzas!: Table<TransaccionDinero>;
  cuentasFinanzas!: Table<CuentaFinanciera>;
  relacionesPersonas!: Table<PersonaRelacion>;
  relacionesRecuerdos!: Table<RecuerdoRelacion>;
  relacionesActividades!: Table<ActividadRelacion>;
  relacionesReflexiones!: Table<ReflexionRelacion>;
  perfilRelaciones!: Table<PerfilRelaciones, string>;
  metasRelaciones!: Table<MetaRelacion>;
  metas!: Table<MetaItem>;
  planificador!: Table<ActividadPlanificador>;
  disponibilidad!: Table<BloqueDisponibilidad>;
  entrenamientos!: Table<EntrenamientoLog>;
  materiasAcademicas!: Table<MateriaAcademica>;
  pendientesAcademicos!: Table<PendienteAcademico>;
  proyectosUniversitarios!: Table<ProyectoUniversitario>;
  sesionesEstudio!: Table<SesionEstudio>;
  diarioPersonal!: Table<EntradaDiario>;
  registrosCrecimiento!: Table<RegistroCrecimiento>;
  habitosPersonales!: Table<HabitoPersonal>;
  registrosHabitosPersonales!: Table<RegistroHabitoPersonal>;
  registrosEspirituales!: Table<RegistroEspiritual>;
  aprendizajesPersonales!: Table<RegistroAprendizaje>;

  perfilesEstilo!: Table<PerfilEstilo>;
  productosEstilo!: Table<ProductoEstilo>;
  bibliotecaEstilo!: Table<BibliotecaEstiloItem>; // Universal para cualquier área
  rutinasCabello!: Table<RutinaCabelloItem>;
  recetasCabello!: Table<RecetaCabelloItem>;
  planCabello!: Table<PlanCabelloItem>;
  registrosEstilo!: Table<RegistroEstilo>;
  outfitsEstilo!: Table<OutfitEstilo>;
  maquillajeItems!: Table<LookMaquillaje>;
  evolucionRegistros!: Table<RegistroEvolucion>;
  visionPersonal!: Table<VisionPersonal>;
  appAppearance!: Table<AppAppearancePreference, string>;

  constructor() {
    super('Yes8MesesDB');

    this.version(13).stores({
      habitLogs: '++id, date, habitId, completed, timestamp',
      moodLogs: '++id, date, mood, timestamp',
      financeLogs: '++id, date, category, type, timestamp',
      privateNotes: '++id, date, category, timestamp',
      miEspacio: '++id, fecha, timestamp',
      finanzas: '++id, fecha, timestamp, tipo, categoria',
      metas: '++id, area, estado, prioridad',
      planificador: '++id, fechaISO, estado, prioridad, tipoHorario, metaId',
      disponibilidad: '++id, diaSemana, esOcupado',
      entrenamientos: '++id, fecha, rutinaNombre, modo',
      perfilesEstilo: '++id, tipo, actualizadoEn',
      productosEstilo: '++id, area, categoria, favorito, creadoEn',
      bibliotecaEstilo: '++id, area, estado, timestamp',
      rutinasCabello: '++id, tipo, frecuente',
      recetasCabello: '++id, nombre, estado',
      planCabello: '++id, fechaISO, completado',
      registrosEstilo: '++id, area, categoria, fecha, timestamp',
      outfitsEstilo: '++id, categoria, favorito, fechaCreacion, timestamp',
      maquillajeItems: '++id, categoria, timestamp',
      evolucionRegistros: '++id, categoria, fecha, timestamp',
      visionPersonal: '++id, actualizadoEn',
    });

    this.version(14).stores({
      habitLogs: '++id, date, habitId, completed, timestamp',
      moodLogs: '++id, date, mood, timestamp',
      financeLogs: '++id, date, category, type, timestamp',
      privateNotes: '++id, date, category, timestamp',
      miEspacio: '++id, fecha, timestamp',
      finanzas: '++id, fecha, timestamp, tipo, categoria',
      metas: '++id, area, estado, prioridad',
      planificador: '++id, fechaISO, estado, prioridad, tipoHorario, metaId',
      disponibilidad: '++id, diaSemana, esOcupado',
      entrenamientos: '++id, fecha, rutinaNombre, modo',
      materiasAcademicas: '++id, nombre, creadoEn',
      pendientesAcademicos: '++id, fecha, tipo, materiaId, prioridad, completado',
      proyectosUniversitarios: '++id, actualizadoEn',
      sesionesEstudio: '++id, fecha, habilidad, timestamp',
      perfilesEstilo: '++id, tipo, actualizadoEn',
      productosEstilo: '++id, area, categoria, favorito, creadoEn',
      bibliotecaEstilo: '++id, area, estado, timestamp',
      rutinasCabello: '++id, tipo, frecuente',
      recetasCabello: '++id, nombre, estado',
      planCabello: '++id, fechaISO, completado',
      registrosEstilo: '++id, area, categoria, fecha, timestamp',
      outfitsEstilo: '++id, categoria, favorito, fechaCreacion, timestamp',
      maquillajeItems: '++id, categoria, timestamp',
      evolucionRegistros: '++id, categoria, fecha, timestamp',
      visionPersonal: '++id, actualizadoEn',
    });

    this.version(15).stores({
      habitLogs: '++id, date, habitId, completed, timestamp',
      moodLogs: '++id, date, mood, timestamp',
      financeLogs: '++id, date, category, type, timestamp',
      privateNotes: '++id, date, category, timestamp',
      miEspacio: '++id, fecha, timestamp',
      finanzas: '++id, fecha, timestamp, tipo, categoria, cuentaId',
      cuentasFinanzas: '++id, nombre, creadaEn',
      metas: '++id, area, estado, prioridad',
      planificador: '++id, fechaISO, estado, prioridad, tipoHorario, metaId',
      disponibilidad: '++id, diaSemana, esOcupado',
      entrenamientos: '++id, fecha, rutinaNombre, modo',
      materiasAcademicas: '++id, nombre, creadoEn',
      pendientesAcademicos: '++id, fecha, tipo, materiaId, prioridad, completado',
      proyectosUniversitarios: '++id, actualizadoEn',
      sesionesEstudio: '++id, fecha, habilidad, timestamp',
      perfilesEstilo: '++id, tipo, actualizadoEn',
      productosEstilo: '++id, area, categoria, favorito, creadoEn',
      bibliotecaEstilo: '++id, area, estado, timestamp',
      rutinasCabello: '++id, tipo, frecuente',
      recetasCabello: '++id, nombre, estado',
      planCabello: '++id, fechaISO, completado',
      registrosEstilo: '++id, area, categoria, fecha, timestamp',
      outfitsEstilo: '++id, categoria, favorito, fechaCreacion, timestamp',
      maquillajeItems: '++id, categoria, timestamp',
      evolucionRegistros: '++id, categoria, fecha, timestamp',
      visionPersonal: '++id, actualizadoEn',
    }).upgrade(async transaction => {
      const cuentas = transaction.table('cuentasFinanzas');
      const finanzas = transaction.table('finanzas');
      const cuentaId = await cuentas.add({
        nombre: 'Libro contable',
        icono: '📒',
        saldoInicial: 0,
        creadaEn: Date.now(),
        esPrincipal: true,
      });
      await finanzas.toCollection().modify(movimiento => {
        movimiento.cuentaId = cuentaId as number;
      });
    });

    this.version(16).stores({
      habitLogs: '++id, date, habitId, completed, timestamp',
      moodLogs: '++id, date, mood, timestamp',
      financeLogs: '++id, date, category, type, timestamp',
      privateNotes: '++id, date, category, timestamp',
      miEspacio: '++id, fecha, timestamp',
      finanzas: '++id, fecha, timestamp, tipo, categoria, cuentaId',
      cuentasFinanzas: '++id, nombre, creadaEn',
      metas: '++id, area, estado, prioridad',
      planificador: '++id, fechaISO, estado, prioridad, tipoHorario, metaId',
      disponibilidad: '++id, diaSemana, esOcupado',
      entrenamientos: '++id, fecha, rutinaNombre, modo',
      materiasAcademicas: '++id, nombre, creadoEn',
      pendientesAcademicos: '++id, fecha, tipo, materiaId, prioridad, completado',
      proyectosUniversitarios: '++id, actualizadoEn',
      sesionesEstudio: '++id, fecha, habilidad, timestamp',
      diarioPersonal: '++id, fecha, categoria, favorita, timestamp',
      registrosCrecimiento: '++id, categoria, fecha, timestamp',
      habitosPersonales: '++id, frecuencia, pausado, creadoEn',
      registrosHabitosPersonales: '++id, habitoId, fecha, nivel, timestamp',
      registrosEspirituales: '++id, categoria, fecha, completado, timestamp',
      aprendizajesPersonales: '++id, tipo, estado, fecha, timestamp',
      perfilesEstilo: '++id, tipo, actualizadoEn',
      productosEstilo: '++id, area, categoria, favorito, creadoEn',
      bibliotecaEstilo: '++id, area, estado, timestamp',
      rutinasCabello: '++id, tipo, frecuente',
      recetasCabello: '++id, nombre, estado',
      planCabello: '++id, fechaISO, completado',
      registrosEstilo: '++id, area, categoria, fecha, timestamp',
      outfitsEstilo: '++id, categoria, favorito, fechaCreacion, timestamp',
      maquillajeItems: '++id, categoria, timestamp',
      evolucionRegistros: '++id, categoria, fecha, timestamp',
      visionPersonal: '++id, actualizadoEn',
    });

    this.version(17).stores({
      habitLogs: '++id, date, habitId, completed, timestamp',
      moodLogs: '++id, date, mood, timestamp',
      financeLogs: '++id, date, category, type, timestamp',
      privateNotes: '++id, date, category, timestamp',
      miEspacio: '++id, fecha, timestamp',
      finanzas: '++id, fecha, timestamp, tipo, categoria, cuentaId',
      cuentasFinanzas: '++id, nombre, creadaEn',
      metas: '++id, area, estado, prioridad',
      planificador: '++id, fechaISO, estado, prioridad, tipoHorario, metaId',
      disponibilidad: '++id, diaSemana, esOcupado',
      entrenamientos: '++id, fecha, rutinaNombre, modo',
      materiasAcademicas: '++id, nombre, creadoEn',
      pendientesAcademicos: '++id, fecha, tipo, materiaId, prioridad, completado',
      proyectosUniversitarios: '++id, actualizadoEn',
      sesionesEstudio: '++id, fecha, habilidad, timestamp',
      diarioPersonal: '++id, fecha, categoria, favorita, timestamp',
      registrosCrecimiento: '++id, categoria, fecha, timestamp',
      habitosPersonales: '++id, frecuencia, pausado, creadoEn',
      registrosHabitosPersonales: '++id, habitoId, fecha, nivel, timestamp',
      registrosEspirituales: '++id, categoria, fecha, completado, timestamp',
      aprendizajesPersonales: '++id, tipo, estado, fecha, timestamp',
      perfilesEstilo: '++id, tipo, actualizadoEn',
      productosEstilo: '++id, area, categoria, favorito, creadoEn',
      bibliotecaEstilo: '++id, area, estado, timestamp',
      rutinasCabello: '++id, tipo, frecuente',
      recetasCabello: '++id, nombre, estado',
      planCabello: '++id, fechaISO, completado',
      registrosEstilo: '++id, area, categoria, fecha, timestamp',
      outfitsEstilo: '++id, categoria, favorito, fechaCreacion, timestamp',
      maquillajeItems: '++id, categoria, timestamp',
      evolucionRegistros: '++id, categoria, fecha, timestamp',
      visionPersonal: '++id, actualizadoEn',
      appAppearance: '&key',
    });

    this.version(18).stores({
      habitLogs: '++id, date, habitId, completed, timestamp',
      moodLogs: '++id, date, mood, timestamp',
      financeLogs: '++id, date, category, type, timestamp',
      privateNotes: '++id, date, category, timestamp',
      miEspacio: '++id, fecha, timestamp',
      finanzas: '++id, fecha, timestamp, tipo, categoria, cuentaId',
      cuentasFinanzas: '++id, nombre, creadaEn',
      relacionesPersonas: '++id, tipo, nombre, cumpleanos, favorita, eliminadoEn',
      relacionesRecuerdos: '++id, fecha, categoria, favorito, eliminadoEn, creadoEn',
      relacionesActividades: '++id, fecha, estado, eliminadoEn, plannerActivityId',
      relacionesReflexiones: '++id, fecha, eliminadoEn, creadoEn',
      perfilRelaciones: '&key',
      metasRelaciones: '++id, fechaObjetivo, completada, eliminadoEn',
      metas: '++id, area, estado, prioridad',
      planificador: '++id, fechaISO, estado, prioridad, tipoHorario, metaId',
      disponibilidad: '++id, diaSemana, esOcupado',
      entrenamientos: '++id, fecha, rutinaNombre, modo',
      materiasAcademicas: '++id, nombre, creadoEn',
      pendientesAcademicos: '++id, fecha, tipo, materiaId, prioridad, completado',
      proyectosUniversitarios: '++id, actualizadoEn',
      sesionesEstudio: '++id, fecha, habilidad, timestamp',
      diarioPersonal: '++id, fecha, categoria, favorita, timestamp',
      registrosCrecimiento: '++id, categoria, fecha, timestamp',
      habitosPersonales: '++id, frecuencia, pausado, creadoEn',
      registrosHabitosPersonales: '++id, habitoId, fecha, nivel, timestamp',
      registrosEspirituales: '++id, categoria, fecha, completado, timestamp',
      aprendizajesPersonales: '++id, tipo, estado, fecha, timestamp',
      perfilesEstilo: '++id, tipo, actualizadoEn',
      productosEstilo: '++id, area, categoria, favorito, creadoEn',
      bibliotecaEstilo: '++id, area, estado, timestamp',
      rutinasCabello: '++id, tipo, frecuente',
      recetasCabello: '++id, nombre, estado',
      planCabello: '++id, fechaISO, completado',
      registrosEstilo: '++id, area, categoria, fecha, timestamp',
      outfitsEstilo: '++id, categoria, favorito, fechaCreacion, timestamp',
      maquillajeItems: '++id, categoria, timestamp',
      evolucionRegistros: '++id, categoria, fecha, timestamp',
      visionPersonal: '++id, actualizadoEn',
      appAppearance: '&key',
    });
  }
}

export const db = new YesDatabase();

export async function eliminarRegistroMiEspacio(id: number): Promise<void> {
  await db.miEspacio.delete(id);
}

export async function eliminarTransaccion(id: number): Promise<void> {
  await db.finanzas.delete(id);
}

export async function actualizarTransaccion(id: number, datos: Partial<TransaccionDinero>): Promise<void> {
  await db.finanzas.update(id, datos);
}
