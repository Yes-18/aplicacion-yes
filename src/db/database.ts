 import Dexie, { type Table } from 'dexie';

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
  emocionesPrincipales?: string[];
  notaReflexion?: string;
  comparacion?: {
    conQue: string;
    emociones: string[];
    notaDetalle: string;
  };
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

// 🟢 NUEVA INTERFAZ PARA EL HISTORIAL DE ENTRENAMIENTOS
export interface EntrenamientoLog {
  id?: number;
  fecha: string;        // Formato YYYY-MM-DD
  rutinaNombre: string; // Ej. "Glúteos + Piernas"
  modo: '15min' | 'completa';
  ejerciciosCount: number;
}

export class YesDatabase extends Dexie {
  miEspacio!: Table<CheckInMiEspacio>;
  finanzas!: Table<TransaccionDinero>;
  metas!: Table<MetaItem>;
  planificador!: Table<ActividadPlanificador>;
  disponibilidad!: Table<BloqueDisponibilidad>;
  entrenamientos!: Table<EntrenamientoLog>; // 🟢 NUEVA TABLA

  constructor() {
    super('Yes8MesesDB');
    
    // Mantenemos las versiones anteriores y agregamos la versión 7 con la nueva tabla
    this.version(6).stores({
      miEspacio: '++id, fecha, timestamp',
      finanzas: '++id, fecha, timestamp, tipo, categoria',
      metas: '++id, area, estado, prioridad',
      planificador: '++id, fechaISO, estado, prioridad, tipoHorario, metaId',
      disponibilidad: '++id, diaSemana, esOcupado'
    });

    this.version(7).stores({
      entrenamientos: '++id, fecha, rutinaNombre, modo'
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