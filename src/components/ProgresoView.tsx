import React, { useState, useEffect } from 'react';
import { db, type ActividadPlanificador } from '../db/database';
import { useTheme } from '../context/ThemeContext';

export const ProgresoView: React.FC = () => {
  const { tema } = useTheme();

  // Estados de Tareas y Hábitos de la Base de Datos
  const [actividadesHoy, setActividadesHoy] = useState<ActividadPlanificador[]>([]);
  const [vasosAgua, setVasosAgua] = useState<number>(4);
  const totalVasosAgua = 8;

  const [skincarePM, setSkincarePM] = useState<boolean>(false);

  useEffect(() => {
    cargarProgresoHoy();
  }, []);

  const cargarProgresoHoy = async () => {
    const hoyISO = new Date().toISOString().split('T')[0];
    const lista = await db.planificador.where('fechaISO').equals(hoyISO).toArray();
    setActividadesHoy(lista);
  };

  const toggleActividadBD = async (id?: number, estadoActual?: boolean) => {
    if (!id) return;
    await db.planificador.update(id, { completado: !estadoActual });
    await cargarProgresoHoy();
  };

  // Cálculo Dinámico de Porcentaje
  const totalTareas = actividadesHoy.length + totalVasosAgua + 1; // Tareas + Vasos de agua + Skincare PM
  const completadasTareas = actividadesHoy.filter(a => a.completado).length + vasosAgua + (skincarePM ? 1 : 0);
  
  const porcentajeCalculado = totalTareas > 0 
    ? Math.min(100, Math.round((completadasTareas / totalTareas) * 100))
    : 0;

  // Días de la semana para el calendario semanal
  const hoyReal = new Date();
  const diasSemana = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(hoyReal.getDate() - hoyReal.getDay() + i + 1); // Lunes a Domingo
    return {
      letra: ['D', 'L', 'M', 'M', 'J', 'V', 'S'][d.getDay()],
      num: d.getDate(),
      esHoy: d.getDate() === hoyReal.getDate()
    };
  });

  return (
    <div className="max-w-md mx-auto space-y-5 font-sans pb-28 animate-fadeIn">
      
      {/* Encabezado Módulo Progreso */}
      <div className={`p-5 rounded-3xl border shadow-sm transition-all ${
        tema === 'light'
          ? 'bg-gradient-to-br from-pink-50 via-rose-50 to-white border-pink-200'
          : 'bg-gradient-to-br from-purple-950/40 to-pink-950/30 border-pink-500/20'
      }`}>
        <h1 className="text-xl font-bold flex items-center gap-2">
          <span>Progreso General</span> 📊
        </h1>
        <p className={`text-xs mt-0.5 ${tema === 'light' ? 'text-zinc-500' : 'text-zinc-400'}`}>
          Tu avance constante y real, paso a paso
        </p>
      </div>

      {/* 1. ANILLO CON PORCENTAJE DINÁMICO CALCULADO */}
      <div className={`p-5 rounded-3xl border shadow-sm flex items-center gap-5 ${
        tema === 'light' ? 'bg-white border-pink-100' : 'bg-zinc-900/80 border-zinc-800'
      }`}>
        <div className="relative w-20 h-20 flex items-center justify-center flex-shrink-0">
          <svg className="w-full h-full transform -rotate-90" viewBox="0 0 36 36">
            <path
              className={tema === 'light' ? 'text-pink-100' : 'text-zinc-800'}
              strokeWidth="3.5"
              stroke="currentColor"
              fill="none"
              d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
            />
            <path
              className="text-pink-500 transition-all duration-700 ease-out"
              strokeDasharray={`${porcentajeCalculado}, 100`}
              strokeWidth="3.5"
              strokeLinecap="round"
              stroke="currentColor"
              fill="none"
              d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
            />
          </svg>
          <span className="absolute text-sm font-extrabold text-pink-500">
            {porcentajeCalculado}%
          </span>
        </div>

        <div>
          <h2 className="text-base font-bold text-zinc-800 dark:text-zinc-100">
            {porcentajeCalculado === 100 ? '¡Día perfecto! 🌸' : porcentajeCalculado > 50 ? '¡Vas increíble! 🌸' : 'Un paso a la vez 🌷'}
          </h2>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1 leading-relaxed">
            Has completado {completadasTareas} de {totalTareas} actividades de tu día.
          </p>
        </div>
      </div>

      {/* 2. CALENDARIO SEMANAL */}
      <div className={`p-5 rounded-3xl border space-y-4 shadow-sm ${
        tema === 'light' ? 'bg-white border-pink-100' : 'bg-zinc-900/80 border-zinc-800'
      }`}>
        <div className="flex justify-between items-center">
          <h2 className="text-xs font-bold uppercase tracking-wider text-pink-500">
            Tu Semana
          </h2>
          <span className="text-[10px] text-zinc-400">
            {hoyReal.toLocaleDateString('es-ES', { month: 'long', year: 'numeric' })}
          </span>
        </div>

        <div className="grid grid-cols-7 gap-1.5 text-center">
          {diasSemana.map((item, idx) => (
            <div
              key={idx}
              className={`p-2 rounded-2xl border flex flex-col items-center gap-1 transition ${
                item.esHoy
                  ? 'bg-pink-500 text-white border-pink-500 shadow-md scale-105'
                  : (tema === 'light' ? 'bg-pink-50/50 border-pink-100 text-pink-600' : 'bg-zinc-950 border-zinc-800 text-pink-400')
              }`}
            >
              <span className="text-[10px] font-medium">{item.letra}</span>
              <span className="text-xs font-bold">{item.num}</span>
            </div>
          ))}
        </div>

        {/* Lista Dinámica de Actividades Guardadas en la BD */}
        <div className="space-y-2 pt-2 border-t border-zinc-100 dark:border-zinc-800/60">
          <span className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider block">
            Tareas registradas hoy:
          </span>

          {actividadesHoy.length === 0 ? (
            <p className="text-xs text-zinc-500 italic py-1">No hay tareas creadas para hoy en "Mi Día".</p>
          ) : (
            actividadesHoy.map((act) => (
              <div 
                key={act.id} 
                onClick={() => toggleActividadBD(act.id, act.completado)}
                className="flex justify-between items-center text-xs p-2.5 rounded-2xl bg-zinc-950/40 border border-zinc-800/80 cursor-pointer hover:border-pink-500/40 transition"
              >
                <span className={`font-medium ${act.completado ? 'line-through text-zinc-500' : 'text-zinc-200'}`}>
                  {act.titulo}
                </span>
                <input
                  type="checkbox"
                  checked={act.completado}
                  onChange={() => {}}
                  className="w-4 h-4 accent-pink-500 rounded cursor-pointer"
                />
              </div>
            ))
          )}
        </div>
      </div>

      {/* 3. RECORDATORIOS DE AUTOCUIDADO INTERACTIVOS */}
      <div className={`p-5 rounded-3xl border space-y-3 shadow-sm ${
        tema === 'light' ? 'bg-white border-pink-100' : 'bg-zinc-900/80 border-zinc-800'
      }`}>
        <h2 className="text-xs font-bold uppercase tracking-wider text-pink-500">
          Recordatorios de Autocuidado
        </h2>

        {/* Hidratación Agua */}
        <div className="p-3 bg-blue-50/50 dark:bg-zinc-950 rounded-2xl border border-blue-100 dark:border-zinc-800 flex justify-between items-center text-xs">
          <div className="flex items-center gap-3">
            <span className="text-xl p-2 bg-blue-100 dark:bg-blue-950/60 rounded-xl">💧</span>
            <div>
              <p className="font-bold text-zinc-800 dark:text-zinc-200">Beber agua</p>
              <p className="text-[10px] text-zinc-500">{vasosAgua} de {totalVasosAgua} vasos hoy</p>
            </div>
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setVasosAgua(prev => Math.max(0, prev - 1))}
              className="px-2 py-1 bg-zinc-800 text-zinc-300 rounded-lg text-xs font-bold"
            >
              -
            </button>
            <button
              type="button"
              onClick={() => setVasosAgua(prev => Math.min(prev + 1, totalVasosAgua))}
              className="px-3 py-1 bg-blue-500 text-white rounded-lg text-xs font-bold shadow-sm hover:bg-blue-600 transition"
            >
              + 1 Vaso
            </button>
          </div>
        </div>

        {/* Skincare PM */}
        <div className="p-3 bg-purple-50/50 dark:bg-zinc-950 rounded-2xl border border-purple-100 dark:border-zinc-800 flex justify-between items-center text-xs">
          <div className="flex items-center gap-3">
            <span className="text-xl p-2 bg-purple-100 dark:bg-purple-950/60 rounded-xl">🌙</span>
            <div>
              <p className="font-bold text-zinc-800 dark:text-zinc-200">Skincare Noche (PM)</p>
              <p className="text-[10px] text-zinc-500">10:00 p.m.</p>
            </div>
          </div>
          
          <button
            type="button"
            onClick={() => setSkincarePM(!skincarePM)}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
              skincarePM 
                ? 'bg-emerald-500 text-white' 
                : 'bg-purple-100 dark:bg-purple-900/40 text-purple-600 dark:text-purple-300'
            }`}
          >
            {skincarePM ? '✓ Listo' : 'Marcar'}
          </button>
        </div>
      </div>

    </div>
  );
};