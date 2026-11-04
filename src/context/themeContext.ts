import { createContext } from 'react';

export type Tema = 'dark' | 'light';

export interface ThemeContextType {
  tema: Tema;
  toggleTema: () => void;
}

export const ThemeContext = createContext<ThemeContextType | undefined>(undefined);