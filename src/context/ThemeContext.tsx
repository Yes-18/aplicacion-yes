import React, { createContext, useContext, useState, useEffect } from 'react';

type Tema = 'dark' | 'light';

interface ThemeContextType {
  tema: Tema;
  toggleTema: () => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [tema, setTema] = useState<Tema>(() => {
    return (localStorage.getItem('yes_theme') as Tema) || 'dark';
  });

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', tema);
    if (tema === 'light') {
      document.documentElement.classList.remove('dark');
    } else {
      document.documentElement.classList.add('dark');
    }
    localStorage.setItem('yes_theme', tema);
  }, [tema]);

  const toggleTema = () => {
    setTema(prev => (prev === 'dark' ? 'light' : 'dark'));
  };

  return (
    <ThemeContext.Provider value={{ tema, toggleTema }}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) throw new Error('useTheme debe usarse dentro de ThemeProvider');
  return context;
};