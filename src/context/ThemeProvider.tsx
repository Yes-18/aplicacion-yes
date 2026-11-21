import { useEffect, useState, type FC, type ReactNode } from 'react';
import { db, type AppAppearancePreference } from '../db/database';
import { ThemeContext, type BackgroundPresetSelection, type Tema } from './themeContext';

export const ThemeProvider: FC<{ children: ReactNode }> = ({ children }) => {
  const [tema, setTema] = useState<Tema>(() => {
    const temaGuardado = localStorage.getItem('yes_theme');
    return temaGuardado === 'light' ? 'light' : 'dark';
  });
  const [preferenciaFondo, setPreferenciaFondo] = useState<AppAppearancePreference | null>(null);
  const [fondoCargando, setFondoCargando] = useState(true);
  const [fondoImagenUrl, setFondoImagenUrl] = useState<string | null>(null);
  const [errorFondo, setErrorFondo] = useState<string | null>(null);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', tema);
    document.documentElement.classList.toggle('dark', tema === 'dark');
    localStorage.setItem('yes_theme', tema);
  }, [tema]);

  useEffect(() => {
    let active = true;
    db.appAppearance.get('background')
      .then(preference => {
        if (active) setPreferenciaFondo(preference ?? null);
      })
      .catch(error => {
        console.error('No se pudo cargar el fondo guardado.', error);
        if (active) setErrorFondo('No se pudo cargar el fondo guardado.');
      })
      .finally(() => {
        if (active) setFondoCargando(false);
      });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    const imagen = preferenciaFondo?.image;
    if (!imagen) return;

    const url = URL.createObjectURL(imagen);
    const frame = requestAnimationFrame(() => setFondoImagenUrl(url));
    return () => {
      cancelAnimationFrame(frame);
      URL.revokeObjectURL(url);
    };
  }, [preferenciaFondo?.image]);

  const toggleTema = () => {
    setTema(prev => prev === 'dark' ? 'light' : 'dark');
  };

  const persistirFondo = async (preference: AppAppearancePreference | null): Promise<boolean> => {
    try {
      if (preference) await db.appAppearance.put(preference);
      else await db.appAppearance.delete('background');
      setPreferenciaFondo(preference);
      setErrorFondo(null);
      return true;
    } catch (error) {
      console.error('No se pudo guardar la preferencia de fondo.', error);
      setErrorFondo('No se pudo guardar el fondo. Inténtalo de nuevo.');
      return false;
    }
  };

  const seleccionarFondo = (fondo: BackgroundPresetSelection): Promise<boolean> => {
    if (fondo === 'original') return persistirFondo(null);
    return persistirFondo({ key: 'background', preset: fondo, updatedAt: Date.now() });
  };

  const seleccionarImagenFondo = (imagen: Blob): Promise<boolean> =>
    persistirFondo({ key: 'background', preset: 'custom', image: imagen, updatedAt: Date.now() });

  const restablecerFondo = (): Promise<boolean> => persistirFondo(null);

  return (
    <ThemeContext.Provider value={{
      tema,
      toggleTema,
      fondo: preferenciaFondo?.preset ?? 'original',
      fondoCargando,
      fondoImagenUrl: preferenciaFondo?.preset === 'custom' ? fondoImagenUrl : null,
      errorFondo,
      seleccionarFondo,
      seleccionarImagenFondo,
      restablecerFondo,
    }}>
      {children}
    </ThemeContext.Provider>
  );
};