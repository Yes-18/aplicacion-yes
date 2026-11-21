import { createContext } from 'react';
import type { AppBackgroundPreset } from '../db/database';

export type Tema = 'dark' | 'light';
export type BackgroundPresetSelection = Exclude<AppBackgroundPreset, 'custom'>;

export interface ThemeContextType {
  tema: Tema;
  toggleTema: () => void;
  fondo: AppBackgroundPreset;
  fondoCargando: boolean;
  fondoImagenUrl: string | null;
  errorFondo: string | null;
  seleccionarFondo: (fondo: BackgroundPresetSelection) => Promise<boolean>;
  seleccionarImagenFondo: (imagen: Blob) => Promise<boolean>;
  restablecerFondo: () => Promise<boolean>;
}

export const ThemeContext = createContext<ThemeContextType | undefined>(undefined);