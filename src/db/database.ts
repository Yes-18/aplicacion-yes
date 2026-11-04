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

export class YesDatabase extends Dexie {
  habitLogs!: Table<HabitLog>;
  moodLogs!: Table<MoodLog>;
  financeLogs!: Table<FinanceLog>;
  privateNotes!: Table<PrivateNote>;
  miEspacio!: Table<CheckInMiEspacio>;
  finanzas!: Table<TransaccionDinero>;
  metas!: Table<MetaItem>;
  planificador!: Table<ActividadPlanificador>;
  disponibilidad!: Table<BloqueDisponibilidad>;
  entrenamientos!: Table<EntrenamientoLog>;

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