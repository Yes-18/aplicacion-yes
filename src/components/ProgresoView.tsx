import React, { useState, useEffect } from 'react';
import { db } from '../db/database';
import type { ActividadPlanificador } from '../db/database';
import { useTheme } from '../context/ThemeContext';

export const ProgresoView: React.FC = () => {
  const { tema } = useTheme();

  const [subVista, setSubVista] = useState<'principal' | 'metas' | 'historial'>('principal');
  const [filtroMeta, setFiltroMeta] = useState<string>('Todas');
  const [filtroHistorial, setFiltroHistorial] = useState<string>('Todas');

  const [actividadesHoy, setActividadesHoy] = useState<ActividadPlanificador[]>([]);
  const [vasosAgua, setVasosAgua] = useState<number>(6);
  const totalVasosAgua = 8;
  const [skincarePM, setSkincarePM] = useState<boolean>(true);
  const [entrenamientos, setEntrenamientos] = useState<any[]>([]);

  useEffect(() => {
    cargarProgresoHoy();
    cargarEntrenamientos();
  }, []);

  const cargarProgresoHoy = async () => {
    const hoyISO = new Date().toISOString().split('T')[0];
    const lista = await db.planificador.where('fechaISO').equals(hoyISO).toArray();
    setActividadesHoy(lista);
  };

  const cargarEntrenamientos = async () => {
    try {
      const historial = await db.entrenamientos.toArray();
      setEntrenamientos(historial.reverse());
    } catch (err) {
      console.error("Error al cargar entrenamientos:", err);
    }
  };

  const eliminarEntrenamiento = async (id?: number) => {
    if (!id) return;
    if (window.confirm("¿Deseas eliminar este registro del historial?")) {
      await db.entrenamientos.delete(id);
      cargarEntrenamientos();
    }
  };

  const completadasCount = actividadesHoy.filter((a: any) => a.estado === 'completada' || a.completado || a.hecho).length;
  const totalTareas = actividadesHoy.length + totalVasosAgua + 1;
  const completadasTareas = completadasCount + vasosAgua + (skincarePM ? 1 : 0);
  const porcentajeCalculado = totalTareas > 0 ? Math.min(100, Math.round((completadasTareas / totalTareas) * 100)) : 56;

  const hoyReal = new Date();
  const diasSemana = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(hoyReal.getDate() - hoyReal.getDay() + i + 1);
    const fechaStr = d.toISOString().split('T')[0];
    const huboActividad = entrenamientos.some(e => e.fecha === fechaStr);

    return {
      letra: ['D', 'L', 'M', 'M', 'J', 'V', 'S'][d.getDay()],
      num: d.getDate(),
      esHoy: d.getDate() === hoyReal.getDate(),
      huboActividad
    };
  });

  const cardBg = tema === 'light' ? 'bg-white border-pink-200 text-zinc-900 shadow-sm' : 'bg-zinc-900 border-zinc-800 text-white';
  const subText = tema === 'light' ? 'text-zinc-600' : 'text-zinc-400';

  if (subVista === 'metas') {
    return (
      <div className="max-w-md mx-auto space-y-4 font-sans pb-28 animate-fadeIn p-4">
        <div className="flex items-center gap-3 pt-2">
          <button 
            onClick={() => setSubVista('principal')}
            className="w-8 h-8 rounded-full bg-pink-500/10 text-pink-500 flex items-center justify-center font-bold"
          >
            ←
          </button>
          <div>
            <h1 className="text-xl font-black">Mis metas 🌷</h1>
            <p className={`text-xs ${subText}`}>Aquí puedes ver tus metas y tu avance.</p>
          </div>
        </div>

        <div className="flex gap-2 overflow-x-auto pb-1 text-xs font-bold scrollbar-none">
          {['Todas', 'Cuerpo & Salud', 'Carrera & Estudio', 'Finanzas'].map((cat) => (
            <button
              key={cat}
              onClick={() => setFiltroMeta(cat)}
              className={`px-4 py-1.5 rounded-full transition ${
                filtroMeta === cat ? 'bg-pink-500 text-white shadow-md' : 'bg-pink-100/80 dark:bg-zinc-800 text-pink-700 dark:text-pink-300'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="space-y-3 pt-2">
          <span className="text-xs font-black uppercase tracking-wider text-pink-500 block">Activas</span>

          <div className={`p-4 rounded-3xl border space-y-3 shadow-sm ${cardBg}`}>
            <div className="flex justify-between items-start">
              <div className="flex items-center gap-2.5">
                <span className="text-2xl p-2 bg-pink-50 dark:bg-zinc-800 rounded-2xl">🍑</span>
                <div>
                  <h3 className="text-xs font-bold text-zinc-500 dark:text-zinc-400 uppercase">Cuerpo & Salud</h3>
                  <h4 className="text-sm font-black">Mantener mi rutina de ejercicio</h4>
                </div>
              </div>
              <span className="text-[10px] font-bold px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">En progreso</span>
            </div>
            <div className="flex justify-between items-end pt-1">
              <span className="text-xl font-black text-pink-500">86%</span>
              <span className="text-xs font-semibold text-zinc-500 dark:text-zinc-400">{entrenamientos.length} / 15 entrenamientos</span>
            </div>
            <div className={`w-full h-2 rounded-full overflow-hidden ${tema === 'light' ? 'bg-pink-100' : 'bg-zinc-800'}`}>
              <div className="bg-pink-500 h-full rounded-full" style={{ width: '86%' }}></div>
            </div>
            <div className="flex justify-between text-[10px] text-zinc-500 dark:text-zinc-400 pt-1 border-t border-zinc-100 dark:border-zinc-800">
              <span>Meta mensual</span>
              <span>Termina en 5 días</span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (subVista === 'historial') {
    return (
      <div className="max-w-md mx-auto space-y-4 font-sans pb-28 animate-fadeIn p-4">
        <div className="flex items-center gap-3 pt-2">
          <button 
            onClick={() => setSubVista('principal')}
            className="w-8 h-8 rounded-full bg-pink-500/10 text-pink-500 flex items-center justify-center font-bold"
          >
            ←
          </button>
          <div>
            <h1 className="text-xl font-black">Historial de actividad 🌷</h1>
            <p className={`text-xs ${subText}`}>Aquí puedes ver todas tus actividades completadas.</p>
          </div>
        </div>

        <div className="flex gap-2 overflow-x-auto pb-1 text-xs font-bold scrollbar-none">
          {['Todas', 'Entrenamientos', 'Movilidad', 'Estiramientos'].map((tab) => (
            <button
              key={tab}
              onClick={() => setFiltroHistorial(tab)}
              className={`px-4 py-1.5 rounded-full transition ${
                filtroHistorial === tab ? 'bg-pink-500 text-white shadow-md' : 'bg-pink-100/80 dark:bg-zinc-800 text-pink-700 dark:text-pink-300'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        {/* Mini Calendario superior adaptado */}
        <div className={`p-4 rounded-3xl border space-y-3 shadow-sm ${cardBg}`}>
          <div className="flex justify-between items-center text-xs font-bold">
            <span className="cursor-pointer px-2 py-1">←</span>
            <span className="text-pink-500 uppercase tracking-widest text-[11px]">agosto de 2026</span>
            <span className="cursor-pointer px-2 py-1">→</span>
          </div>
          <div className="grid grid-cols-7 gap-1 text-center text-xs">
            {['L', 'M', 'M', 'J', 'V', 'S', 'D'].map((l, i) => (
              <span key={i} className="text-[10px] text-zinc-500 dark:text-zinc-400 font-bold">{l}</span>
            ))}
            {diasSemana.map((d, i) => (
              <div 
                key={i} 
                className={`py-1.5 rounded-full font-bold text-xs ${
                  d.esHoy 
                    ? 'bg-pink-500 text-white shadow' 
                    : tema === 'light' ? 'text-zinc-800 hover:bg-pink-50' : 'text-zinc-200 hover:bg-zinc-800'
                }`}
              >
                {d.num}
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-4 pt-1">
          {entrenamientos.length === 0 ? (
            <p className={`text-xs italic py-6 text-center ${subText}`}>
              Aún no hay actividades registradas en tu historial. ¡Haz tu primera rutina hoy! 🌸
            </p>
          ) : (
            entrenamientos.map((item) => (
              <div key={item.id} className={`p-3.5 rounded-3xl border flex items-center justify-between shadow-sm ${cardBg}`}>
                <div className="flex items-center gap-3">
                  <span className="text-2xl p-2 bg-pink-50 dark:bg-zinc-800 rounded-2xl">🍑</span>
                  <div>
                    <span className="text-[10px] font-bold text-pink-500 block">{item.fecha}</span>
                    <h4 className="text-sm font-black">{item.rutinaNombre}</h4>
                    <p className={`text-[10px] ${subText}`}>Entrenamiento · {item.modo === '15min' ? 'Rápido' : 'Completo'}</p>
                    <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-bold">✓ Completada</span>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="text-right">
                    <span className="text-xs font-bold px-2.5 py-1 rounded-xl bg-pink-500/10 text-pink-600 dark:text-pink-400 block">
                      {item.modo === '15min' ? '15 min' : '30 min'}
                    </span>
                    <span className="text-[9px] text-zinc-500 dark:text-zinc-400 mt-1 block">{item.ejerciciosCount || 6} ejercicios</span>
                  </div>
                  <button 
                    onClick={() => eliminarEntrenamiento(item.id)}
                    className="p-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-500 transition text-xs"
                    title="Eliminar registro"
                  >
                    🗑️
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-md mx-auto space-y-4 font-sans pb-28 animate-fadeIn p-4">
      <div className={`p-5 rounded-3xl border shadow-sm space-y-4 ${
        tema === 'light'
          ? 'bg-gradient-to-br from-pink-50/70 via-rose-50/40 to-white border-pink-200 text-zinc-900'
          : 'bg-gradient-to-br from-purple-950/40 to-pink-950/30 border-pink-500/20 text-white'
      }`}>
        <div>
          <h1 className="text-lg font-black flex items-center gap-1.5">
            <span>Progreso</span> 📊
          </h1>
          <p className={`text-xs mt-0.5 ${subText}`}>
            Tu avance constante y real, paso a paso 💖
          </p>
        </div>

        <div className="flex items-center gap-5 pt-1">
          <div className="relative w-20 h-20 flex items-center justify-center flex-shrink-0">
            <svg className="w-full h-full transform -rotate-90" viewBox="0 0 36 36">
              <path
                className={tema === 'light' ? 'text-pink-200' : 'text-zinc-800'}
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
            <span className="absolute text-sm font-extrabold text-pink-600 dark:text-pink-400">
              {porcentajeCalculado}%
            </span>
          </div>

          <div>
            <h2 className="text-sm font-bold">Un paso a la vez 🌷</h2>
            <p className={`text-xs mt-1 ${subText}`}>
              Has completado {completadasCount} de {totalTareas} actividades de hoy.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2 pt-2 border-t border-pink-200/60 dark:border-zinc-800 text-center text-xs font-bold">
          <div className="p-2 rounded-2xl bg-white/70 dark:bg-zinc-900/60 shadow-xs">
            <span className="text-pink-600 dark:text-pink-400 block text-sm">✓ {completadasCount}</span>
            <span className="text-[10px] text-zinc-500 dark:text-zinc-400 font-normal">Completadas</span>
          </div>
          <div className="p-2 rounded-2xl bg-white/70 dark:bg-zinc-900/60 shadow-xs">
            <span className="text-pink-600 dark:text-pink-400 block text-sm">⏱ 1h 20m</span>
            <span className="text-[10px] text-zinc-500 dark:text-zinc-400 font-normal">Tiempo activo</span>
          </div>
          <div className="p-2 rounded-2xl bg-white/70 dark:bg-zinc-900/60 shadow-xs">
            <span className="text-pink-600 dark:text-pink-400 block text-sm">🔥 210</span>
            <span className="text-[10px] text-zinc-500 dark:text-zinc-400 font-normal">Calorías</span>
          </div>
        </div>
      </div>

      {/* TU SEMANA (Adaptado con contraste impecable en tema claro) */}
      <div className={`p-4 rounded-3xl border space-y-3 shadow-sm ${cardBg}`}>
        <div className="flex justify-between items-center">
          <h2 className="text-xs font-bold uppercase tracking-wider text-pink-500">
            Tu Semana
          </h2>
          <span className={`text-[10px] font-semibold ${subText}`}>
            {hoyReal.toLocaleDateString('es-ES', { month: 'long', year: 'numeric' })}
          </span>
        </div>

        <div className="grid grid-cols-7 gap-1 text-center">
          {diasSemana.map((item, idx) => (
            <div
              key={idx}
              className={`py-2 px-1 rounded-2xl border flex flex-col items-center gap-1 transition ${
                item.esHoy
                  ? 'bg-pink-500 text-white border-pink-500 shadow-md scale-105 font-bold'
                  : item.huboActividad
                  ? 'bg-pink-100 border-pink-300 text-pink-800 dark:bg-zinc-800 dark:text-pink-300 dark:border-zinc-700 font-bold'
                  : tema === 'light' 
                  ? 'bg-zinc-50 border-zinc-200 text-zinc-700' 
                  : 'bg-zinc-950 border-zinc-800 text-zinc-400'
              }`}
            >
              <span className="text-[10px] font-semibold opacity-80">{item.letra}</span>
              <span className="text-xs font-bold">{item.num}</span>
              
              <span className="h-2 flex items-center justify-center">
                {item.esHoy || item.huboActividad ? (
                  <span className={`w-1.5 h-1.5 rounded-full ${item.esHoy ? 'bg-white' : 'bg-pink-500'}`}></span>
                ) : (
                  <span className="w-1.5 h-1.5 rounded-full bg-zinc-300 dark:bg-zinc-700"></span>
                )}
              </span>
            </div>
          ))}
        </div>
      </div>

      <div className={`p-4 rounded-3xl border space-y-3 shadow-sm ${cardBg}`}>
        <div className="flex justify-between items-center">
          <h2 className="text-xs font-bold uppercase tracking-wider text-pink-500">
            🎯 Avance de Mis Metas
          </h2>
          <button 
            onClick={() => setSubVista('metas')}
            className="text-xs font-bold text-pink-500 hover:underline"
          >
            Ver metas →
          </button>
        </div>

        <div className="space-y-3 pt-1 text-xs">
          <div className="space-y-1">
            <div className="flex justify-between font-bold">
              <span>🍑 Mantener mi rutina</span>
              <span className="text-pink-500">86%</span>
            </div>
            <div className={`w-full h-2 rounded-full overflow-hidden ${tema === 'light' ? 'bg-pink-100' : 'bg-zinc-800'}`}>
              <div className="bg-pink-500 h-full rounded-full" style={{ width: '86%' }}></div>
            </div>
          </div>
        </div>
      </div>

      {/* AUTOCUIDADO DE HOY */}
      <div className={`p-4 rounded-3xl border space-y-3 shadow-sm ${cardBg}`}>
        <h2 className="text-xs font-bold uppercase tracking-wider text-pink-500">
          🌷 Autocuidado de hoy
        </h2>

        <div className={`p-3 rounded-2xl border flex justify-between items-center text-xs ${
          tema === 'light' ? 'bg-blue-50/70 border-blue-200 text-zinc-800' : 'bg-zinc-950 border-zinc-800 text-white'
        }`}>
          <div className="flex items-center gap-3">
            <span className={`text-xl p-2 rounded-xl ${tema === 'light' ? 'bg-blue-100 text-blue-700' : 'bg-blue-950/60 text-blue-400'}`}>💧</span>
            <div>
              <p className="font-bold">Beber agua</p>
              <p className={`text-[10px] ${subText}`}>{vasosAgua} de {totalVasosAgua} vasos</p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setVasosAgua(prev => Math.max(0, prev - 1))}
              className={`w-7 h-7 rounded-lg text-xs font-bold flex items-center justify-center ${tema === 'light' ? 'bg-zinc-200 text-zinc-800 hover:bg-zinc-300' : 'bg-zinc-800 text-zinc-300'}`}
            >
              −
            </button>
            <button
              type="button"
              onClick={() => setVasosAgua(prev => Math.min(prev + 1, totalVasosAgua))}
              className="px-3 py-1.5 bg-blue-500 text-white rounded-lg text-xs font-bold shadow-xs hover:bg-blue-600 transition"
            >
              +1 vaso
            </button>
          </div>
        </div>

        <div className={`p-3 rounded-2xl border flex justify-between items-center text-xs ${
          tema === 'light' ? 'bg-purple-50/70 border-purple-200 text-zinc-800' : 'bg-zinc-950 border-zinc-800 text-white'
        }`}>
          <div className="flex items-center gap-3">
            <span className={`text-xl p-2 rounded-xl ${tema === 'light' ? 'bg-purple-100 text-purple-700' : 'bg-purple-950/60 text-purple-400'}`}>🌙</span>
            <div>
              <p className="font-bold">Skincare noche</p>
              <p className={`text-[10px] ${subText}`}>10:00 p.m.</p>
            </div>
          </div>
          
          <button
            type="button"
            onClick={() => setSkincarePM(!skincarePM)}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition ${
              skincarePM 
                ? 'bg-emerald-500 text-white' 
                : tema === 'light' ? 'bg-purple-200 text-purple-800 hover:bg-purple-300' : 'bg-purple-900/40 text-purple-300'
            }`}
          >
            {skincarePM ? '✓ Marcar' : 'Marcar'}
          </button>
        </div>
      </div>

      <div className={`p-4 rounded-3xl border space-y-3 shadow-sm ${cardBg}`}>
        <div className="flex justify-between items-center">
          <h2 className="text-xs font-bold uppercase tracking-wider text-pink-500">
            🍑 Actividad Reciente
          </h2>
          <button 
            onClick={() => setSubVista('historial')}
            className="text-xs font-bold text-pink-500 hover:underline"
          >
            Ver historial →
          </button>
        </div>

        <div className="space-y-2">
          {entrenamientos.length === 0 ? (
            <p className={`text-xs italic py-2 text-center ${subText}`}>
              Aún no hay actividad reciente. ¡Haz tu primera rutina hoy! 🌸
            </p>
          ) : (
            entrenamientos.slice(0, 1).map((item) => (
              <div key={item.id} className={`p-3 rounded-2xl border text-xs flex justify-between items-center ${tema === 'light' ? 'bg-pink-50/40 border-pink-200' : 'bg-zinc-950/40 border-zinc-800/80'}`}>
                <div className="flex items-center gap-3">
                  <span className="text-xl p-1.5 bg-pink-100 dark:bg-zinc-800 rounded-xl">🍑</span>
                  <div>
                    <span className="text-[10px] font-bold text-pink-600 dark:text-pink-400 block">{item.fecha}</span>
                    <span className="font-black text-xs block">{item.rutinaNombre}</span>
                  </div>
                </div>
                <button 
                  onClick={() => eliminarEntrenamiento(item.id)}
                  className="p-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-500 transition text-[10px]"
                  title="Eliminar"
                >
                  🗑️
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};