import Dexie, { type Table } from 'dexie';

// Interfaces de datos para tu app
export interface HabitLog {
  id?: number;
  date: string; // Formato YYYY-MM-DD
  habitId: string;
  completed: boolean;
  stepProgress?: number; // Para el skincare (ej. 1, 2 o 3)
  timestamp: number;
}
export interface MoodLog {
  id?: number;
  date: string;
  mood: string; // 'happy' | 'neutral' | 'sad' | etc.
  energy: number; // 1-5
  stress: number; // 1-5
  need: string;
  note?: string;
  timestamp: number;
}

export interface FinanceLog {
  id?: number;
  date: string;
  type: 'income' | 'expense';
  category: 'universidad' | 'comida' | 'transporte' | 'moto' | 'otro';
  amount: number;
  description: string;
  timestamp: number;
}

export interface PrivateNote {
  id?: number;
  date: string;
  category: 'carta' | 'corazon' | 'desahogo';
  title: string;
  content: string;
  timestamp: number;
}

// Clase de la Base de Datos IndexedDB
export class YesAppDatabase extends Dexie {
  habitLogs!: Table<HabitLog>;
  moodLogs!: Table<MoodLog>;
  financeLogs!: Table<FinanceLog>;
  privateNotes!: Table<PrivateNote>;

  constructor() {
    super('Yes8MesesDatabase');
    
    // Esquema de tablas e índices para búsquedas rápidas por fecha
    this.version(1).stores({
      habitLogs: '++id, date, habitId, completed, timestamp',
      moodLogs: '++id, date, mood, timestamp',
      financeLogs: '++id, date, category, type, timestamp',
      privateNotes: '++id, date, category, timestamp'
    });
  }
}

export const db = new YesAppDatabase();

