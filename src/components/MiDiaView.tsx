import React, { useState } from 'react';
import { useTheme } from '../context/useTheme';
import { AppIcon } from './AppIcon';
import { BackHomeButton } from './BackHomeButton';

interface ActividadDia {
  id: string;
  hora: string;
  titulo: string;
  bloque: 'manana' | 'dia' | 'tarde' | 'noche';
  prioridad: 'importante' | 'energia' | 'opcional';
  completado: boolean;
  icono: string;
}

interface MiDiaViewProps {
  onVolver: () => void;
}

export const MiDiaView: React.FC<MiDiaViewProps> = ({ onVolver }) => {
  const { tema } = useTheme();

  const [actividades, setActividades] = useState<ActividadDia[]>([
    { id: '1', hora: '06:30', titulo: 'Levantarse y estiramiento ligero', bloque: 'manana', prioridad: 'energia', completado: true, icono: '🌅' },
    { id: '2', hora: '08:00', titulo: 'Rutina de Skincare AM', bloque: 'manana', prioridad: 'importante', completado: true, icono: '🧴' },
    { id: '3', hora: '11:00', titulo: 'Práctica de Inglés (15 min)', bloque: 'dia', prioridad: 'importante', completado: false, icono: '🇬🇧' },
    { id: '4', hora: '13:00', titulo: 'Meta de Hidratación (Agua)', bloque: 'dia', prioridad: 'energia', completado: true, icono: '💧' },
    { id: '5', hora: '16:00', titulo: 'Reaplicación de Protector Solar', bloque: 'dia', prioridad: 'energia', completado: false, icono: '☀️' },
    { id: '6', hora: '18:00', titulo: 'Estudio de Programación / Redes', bloque: 'tarde', prioridad: 'importante', completado: false, icono: '💻' },
    { id: '7', hora: '19:00', titulo: 'Entrenamiento & Postura', bloque: 'tarde', prioridad: 'energia', completado: false, icono: '🏋️‍♀️' },
    { id: '8', hora: '21:30', titulo: 'Rutina de Skincare PM', bloque: 'noche', prioridad: 'opcional', completado: false, icono: '🌙' },
  ]);

  const toggleActividad = (id: string) => {
    setActividades(actividades.map(act => 
      act.id === id ? { ...act, completado: !act.completado } : act
    ));
  };

  const importanteList = actividades.filter(a => a.prioridad === 'importante');
  const energiaList = actividades.filter(a => a.prioridad === 'energia');
  const opcionalList = actividades.filter(a => a.prioridad === 'opcional');

  return (
    <div className="w-full max-w-4xl mx-auto space-y-5 font-sans pb-28 animate-fadeIn">
      
      {/* Encabezado con Botón Volver */}
      <div className={`p-4 sm:p-5 rounded-3xl border shadow-sm flex flex-wrap justify-between items-center gap-3 transition-all ${
        tema === 'light'
          ? 'bg-gradient-to-br from-pink-50 via-rose-50 to-white border-pink-200'
          : 'bg-gradient-to-br from-purple-950/40 to-pink-950/30 border-pink-500/20'
      }`}>
        <div className="flex items-center gap-2.5">
          <BackHomeButton onClick={onVolver} />
          <h1 className="text-lg sm:text-xl font-bold flex items-center gap-2">
            <span>Mi Día</span> <AppIcon icon="📅" className="text-base sm:text-lg" />
          </h1>
        </div>
        <span className="text-xs font-semibold text-zinc-400 bg-zinc-900/10 px-3 py-1.5 rounded-xl border border-pink-200/30">
          {new Date().toLocaleDateString('es-ES', { weekday: 'short', day: 'numeric', month: 'short' })}
        </span>
      </div>

      {/* BLOQUE DE PRIORIZACIÓN CONSCIENTE (⭐ Lo Importante) */}
      <div className={`p-5 rounded-3xl border space-y-3 shadow-sm ${
        tema === 'light' ? 'bg-amber-50/60 border-amber-200' : 'bg-amber-950/20 border-amber-500/20'
      }`}>
        <div className="flex justify-between items-center">
          <h2 className="text-xs font-bold uppercase tracking-wider text-amber-500 flex items-center gap-1.5">
            <AppIcon icon="⭐" /> Lo Importante de Hoy (Prioridad)
          </h2>
          <span className="text-[10px] text-amber-600/80 font-medium">Enfócate aquí primero</span>
        </div>

        <div className="space-y-2">
          {importanteList.map((item) => (
            <div
              key={item.id}
              onClick={() => toggleActividad(item.id)}
              className={`p-3 rounded-2xl border flex items-center justify-between cursor-pointer transition ${
                item.completado
                  ? (tema === 'light' ? 'bg-white/60 border-amber-200 text-zinc-400 line-through' : 'bg-zinc-950/40 border-zinc-800 text-zinc-500 line-through')
                  : (tema === 'light' ? 'bg-white border-amber-200 text-zinc-800 shadow-sm' : 'bg-zinc-900 border-amber-500/30 text-zinc-100')
              }`}
            >
              <div className="flex items-center gap-3">
                <AppIcon icon={item.icono} className="text-lg" />
                <div>
                  <span className="text-xs font-bold block">{item.titulo}</span>
                  <span className="text-[10px] text-zinc-400">{item.hora} hs</span>
                </div>
              </div>

              <input
                type="checkbox"
                checked={item.completado}
                onChange={() => {}}
                className="w-4 h-4 accent-amber-500 rounded cursor-pointer"
              />
            </div>
          ))}
        </div>
      </div>

      {/* BLOQUE DE ACTIVIDADES ORGANIZADAS POR MOMENTOS DEL DÍA */}
      <div className={`p-5 rounded-3xl border space-y-4 shadow-sm ${
        tema === 'light' ? 'bg-white border-pink-100' : 'bg-zinc-900/80 border-zinc-800'
      }`}>
        <h2 className="text-xs font-bold uppercase tracking-wider text-pink-500">
          Todas tus actividades por horario
        </h2>

        {/* Mañana */}
        <div className="space-y-2">
          <span className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider block"><AppIcon icon="🌅" /> Mañana</span>
          {actividades.filter(a => a.bloque === 'manana').map(item => (
            <div
              key={item.id}
              onClick={() => toggleActividad(item.id)}
              className={`p-3 rounded-2xl border flex items-center justify-between cursor-pointer transition ${
                item.completado
                  ? 'bg-zinc-950/20 border-transparent text-zinc-400 line-through'
                  : 'bg-zinc-950/40 border-zinc-800 text-zinc-200'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <AppIcon icon={item.icono} className="text-base" />
                <span className="text-xs font-medium">{item.hora} — {item.titulo}</span>
              </div>
              <input type="checkbox" checked={item.completado} onChange={() => {}} className="w-4 h-4 accent-pink-500 rounded" />
            </div>
          ))}
        </div>

        {/* Durante el Día */}
        <div className="space-y-2 pt-2 border-t border-zinc-100 dark:border-zinc-800/60">
          <span className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider block"><AppIcon icon="☀️" /> Durante el día</span>
          {actividades.filter(a => a.bloque === 'dia').map(item => (
            <div
              key={item.id}
              onClick={() => toggleActividad(item.id)}
              className={`p-3 rounded-2xl border flex items-center justify-between cursor-pointer transition ${
                item.completado
                  ? 'bg-zinc-950/20 border-transparent text-zinc-400 line-through'
                  : 'bg-zinc-950/40 border-zinc-800 text-zinc-200'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <AppIcon icon={item.icono} className="text-base" />
                <span className="text-xs font-medium">{item.hora} — {item.titulo}</span>
              </div>
              <input type="checkbox" checked={item.completado} onChange={() => {}} className="w-4 h-4 accent-pink-500 rounded" />
            </div>
          ))}
        </div>

        {/* Tarde */}
        <div className="space-y-2 pt-2 border-t border-zinc-100 dark:border-zinc-800/60">
          <span className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider block"><AppIcon icon="🌆" /> Tarde</span>
          {actividades.filter(a => a.bloque === 'tarde').map(item => (
            <div
              key={item.id}
              onClick={() => toggleActividad(item.id)}
              className={`p-3 rounded-2xl border flex items-center justify-between cursor-pointer transition ${
                item.completado
                  ? 'bg-zinc-950/20 border-transparent text-zinc-400 line-through'
                  : 'bg-zinc-950/40 border-zinc-800 text-zinc-200'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <AppIcon icon={item.icono} className="text-base" />
                <span className="text-xs font-medium">{item.hora} — {item.titulo}</span>
              </div>
              <input type="checkbox" checked={item.completado} onChange={() => {}} className="w-4 h-4 accent-pink-500 rounded" />
            </div>
          ))}
        </div>

        {/* Noche */}
        <div className="space-y-2 pt-2 border-t border-zinc-100 dark:border-zinc-800/60">
          <span className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider block"><AppIcon icon="🌙" /> Noche</span>
          {actividades.filter(a => a.bloque === 'noche').map(item => (
            <div
              key={item.id}
              onClick={() => toggleActividad(item.id)}
              className={`p-3 rounded-2xl border flex items-center justify-between cursor-pointer transition ${
                item.completado
                  ? 'bg-zinc-950/20 border-transparent text-zinc-400 line-through'
                  : 'bg-zinc-950/40 border-zinc-800 text-zinc-200'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <AppIcon icon={item.icono} className="text-base" />
                <span className="text-xs font-medium">{item.hora} — {item.titulo}</span>
              </div>
              <input type="checkbox" checked={item.completado} onChange={() => {}} className="w-4 h-4 accent-pink-500 rounded" />
            </div>
          ))}
        </div>
      </div>

      {/* SECUNDARIOS Y OPCIONALES (🌷 Si tienes energía & 🌙 Opcional) */}
      <div className="grid grid-cols-2 gap-3">
        <div className={`p-4 rounded-3xl border space-y-2 ${
          tema === 'light' ? 'bg-pink-50/50 border-pink-100' : 'bg-zinc-900/60 border-zinc-800'
        }`}>
          <span className="text-xs font-bold text-pink-500 block"><AppIcon icon="🌷" /> Si tienes energía</span>
          <p className="text-[10px] text-zinc-400 leading-tight">
            {energiaList.filter(a => a.completado).length} de {energiaList.length} completados
          </p>
        </div>

        <div className={`p-4 rounded-3xl border space-y-2 ${
          tema === 'light' ? 'bg-purple-50/50 border-purple-100' : 'bg-zinc-900/60 border-zinc-800'
        }`}>
          <span className="text-xs font-bold text-purple-400 block"><AppIcon icon="🌙" /> Opcional</span>
          <p className="text-[10px] text-zinc-400 leading-tight">
            {opcionalList.filter(a => a.completado).length} de {opcionalList.length} completados
          </p>
        </div>
      </div>

    </div>
  );
};