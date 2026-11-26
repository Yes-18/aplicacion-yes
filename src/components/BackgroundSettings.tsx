import { useRef, useState, type ChangeEvent, type FC } from 'react';
import { useTheme } from '../context/useTheme';
import { BACKGROUND_PRESETS } from '../context/backgroundPresets';

const PRESET_THUMBNAILS: Record<string, string> = {
  original: 'linear-gradient(135deg, #f4f4f5, #d4d4d8)',
};

export const BackgroundSettings: FC = () => {
  const {
    tema,
    fondo,
    fondoCargando,
    fondoImagenUrl,
    errorFondo,
    seleccionarFondo,
    seleccionarImagenFondo,
    restablecerFondo,
  } = useTheme();
  const inputRef = useRef<HTMLInputElement>(null);
  const [errorArchivo, setErrorArchivo] = useState<string | null>(null);

  const handleImageChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const imagen = event.target.files?.[0];
    event.target.value = '';
    if (!imagen) return;
    if (!['image/jpeg', 'image/png', 'image/webp', 'image/gif'].includes(imagen.type)) {
      setErrorArchivo('Usa una imagen JPG, PNG, WebP o GIF.');
      return;
    }
    if (imagen.size > 10 * 1024 * 1024) {
      setErrorArchivo('La imagen debe pesar 10 MB o menos.');
      return;
    }

    setErrorArchivo(null);
    await seleccionarImagenFondo(imagen);
  };

  const handleReset = async () => {
    setErrorArchivo(null);
    await restablecerFondo();
  };

  return (
    <section className={`space-y-4 rounded-3xl border p-4 sm:p-5 text-left ${
      tema === 'light' ? 'border-zinc-200 bg-white/80' : 'border-zinc-800 bg-zinc-900/80'
    }`}>
      <div>
        <h3 className="text-sm font-black">Fondo de la aplicación</h3>
        <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
          Cambia el fondo sin modificar el tema ni los colores de tus módulos.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <button
          type="button"
          disabled={fondoCargando}
          aria-pressed={fondo === 'original'}
          onClick={() => { void seleccionarFondo('original'); }}
          className={`rounded-2xl border p-2 text-left text-xs font-bold transition ${
            fondo === 'original'
              ? 'border-pink-400 text-pink-700 dark:text-pink-300'
              : 'border-zinc-200 text-zinc-700 dark:border-zinc-700 dark:text-zinc-300'
          }`}
        >
          <span
            aria-hidden="true"
            className="mb-2 block h-10 rounded-xl border border-white/40"
            style={{ backgroundImage: PRESET_THUMBNAILS.original }}
          />
          Original
        </button>
        {BACKGROUND_PRESETS.map(option => (
          <button
            key={option.id}
            type="button"
            disabled={fondoCargando}
            aria-pressed={fondo === option.id}
            onClick={() => { void seleccionarFondo(option.id); }}
            className={`rounded-2xl border p-2 text-left text-xs font-bold transition ${
              fondo === option.id
                ? 'border-pink-400 text-pink-700 dark:text-pink-300'
                : 'border-zinc-200 text-zinc-700 dark:border-zinc-700 dark:text-zinc-300'
            }`}
          >
            <span
              aria-hidden="true"
              className="mb-2 block h-10 rounded-xl border border-white/40"
              style={{ backgroundImage: option.backgroundImage }}
            />
            {option.label}
          </button>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif"
          className="sr-only"
          tabIndex={-1}
          onChange={handleImageChange}
          aria-label="Elegir imagen para el fondo"
        />
        <button
          type="button"
          disabled={fondoCargando}
          aria-pressed={fondo === 'custom' && Boolean(fondoImagenUrl)}
          onClick={() => inputRef.current?.click()}
          className={`rounded-2xl border px-4 py-2.5 text-xs font-bold transition ${
            tema === 'light'
              ? 'border-pink-200 bg-pink-50 text-pink-700 hover:bg-pink-100'
              : 'border-pink-400/30 bg-pink-500/10 text-pink-200 hover:bg-pink-500/20'
          }`}
        >
          {fondoCargando ? 'Cargando fondo…' : fondo === 'custom' && fondoImagenUrl ? 'Cambiar imagen' : 'Subir imagen propia'}
        </button>
        {fondo === 'custom' && fondoImagenUrl && (
          <button
            type="button"
            onClick={() => { void handleReset(); }}
            className="rounded-xl px-3 py-2 text-xs font-semibold text-zinc-500 hover:text-zinc-800 dark:text-zinc-400 dark:hover:text-zinc-100"
          >
            Quitar imagen
          </button>
        )}
        {fondo === 'custom' && fondoImagenUrl && (
          <span
            aria-hidden="true"
            className="h-10 w-14 rounded-xl border border-white/50 bg-cover bg-center shadow-sm"
            style={{ backgroundImage: `url("${fondoImagenUrl}")` }}
          />
        )}
      </div>

      <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
        Se guarda solo en este dispositivo. Usa una imagen de hasta 10 MB.
      </p>
      {fondoCargando && <p role="status" className="text-[11px] text-zinc-500 dark:text-zinc-400">Cargando la preferencia guardada…</p>}
      {(errorArchivo || errorFondo) && (
        <p role="alert" className="text-xs font-semibold text-rose-600 dark:text-rose-300">
          {errorArchivo || errorFondo}
        </p>
      )}
    </section>
  );
};
