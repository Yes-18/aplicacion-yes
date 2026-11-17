import { useSyncExternalStore } from 'react';

const STORAGE_KEY = 'yes_career_module_config';
const CONFIG_EVENT = 'yes-career-module-config-change';

export interface CareerModuleConfig {
  nombre: string;
  descripcion: string;
  mostrarUniversidad: boolean;
  mostrarProyectos: boolean;
  mostrarEstudio: boolean;
}

export const DEFAULT_CAREER_MODULE_CONFIG: CareerModuleConfig = {
  nombre: 'Carrera & Estudio',
  descripcion: 'Universidad y proyectos',
  mostrarUniversidad: true,
  mostrarProyectos: true,
  mostrarEstudio: true,
};

function subscribe(callback: () => void): () => void {
  window.addEventListener('storage', callback);
  window.addEventListener(CONFIG_EVENT, callback);
  return () => {
    window.removeEventListener('storage', callback);
    window.removeEventListener(CONFIG_EVENT, callback);
  };
}

function getSnapshot(): string {
  return localStorage.getItem(STORAGE_KEY) ?? '';
}

function parseConfig(raw: string): CareerModuleConfig {
  if (!raw) return DEFAULT_CAREER_MODULE_CONFIG;
  try {
    const saved = JSON.parse(raw) as Partial<CareerModuleConfig>;
    return {
      nombre: typeof saved.nombre === 'string' && saved.nombre.trim()
        ? saved.nombre.trim().slice(0, 40)
        : DEFAULT_CAREER_MODULE_CONFIG.nombre,
      descripcion: typeof saved.descripcion === 'string' && saved.descripcion.trim()
        ? saved.descripcion.trim().slice(0, 80)
        : DEFAULT_CAREER_MODULE_CONFIG.descripcion,
      mostrarUniversidad: saved.mostrarUniversidad !== false,
      mostrarProyectos: saved.mostrarProyectos !== false,
      mostrarEstudio: saved.mostrarEstudio !== false,
    };
  } catch {
    return DEFAULT_CAREER_MODULE_CONFIG;
  }
}

export function useCareerModuleConfig(): CareerModuleConfig {
  const raw = useSyncExternalStore(subscribe, getSnapshot, () => '');
  return parseConfig(raw);
}

export function saveCareerModuleConfig(config: CareerModuleConfig): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
  window.dispatchEvent(new Event(CONFIG_EVENT));
}
