import { useEffect, useState, type FC, type ReactNode } from 'react';
import { ThemeContext, type Tema } from './themeContext';

export const ThemeProvider: FC<{ children: ReactNode }> = ({ children }) => {
  const [tema, setTema] = useState<Tema>(() => {
    const temaGuardado = localStorage.getItem('yes_theme');
    return temaGuardado === 'light' ? 'light' : 'dark';
  });

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', tema);
    document.documentElement.classList.toggle('dark', tema === 'dark');
    localStorage.setItem('yes_theme', tema);
  }, [tema]);

  const toggleTema = () => {
    setTema(prev => prev === 'dark' ? 'light' : 'dark');
  };

  return (
    <ThemeContext.Provider value={{ tema, toggleTema }}>
      {children}
    </ThemeContext.Provider>
  );
};