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

  // Estado para el historial real de entrenamientos guardados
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
      setEntrenamientos(historial.reverse()); // Los más recientes primero
    } catch (err) {
      console.error("Error al cargar entrenamientos:", err);
    }
  };

  // Cálculo Dinámico de Porcentaje
  const completadasCount = actividadesHoy.filter((a: any) => a.completado || a.hecho).length;
  const totalTareas = actividadesHoy.length + totalVasosAgua + 1; // Tareas + Vasos de agua + Skincare PM
  const completadasTareas = completadasCount + vasosAgua + (skincarePM ? 1 : 0);
  
  const porcentajeCalculado = totalTareas > 0 
    ? Math.min(100, Math.round((completadasTareas / totalTareas) * 100))
    : 0;

  // Días de la semana para el calendario semanal con indicador de actividad
  const hoyReal = new Date();
  const diasSemana = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(hoyReal.getDate() - hoyReal.getDay() + i + 1); // Lunes a Domingo
    const fechaStr = d.toISOString().split('T')[0];
    
    // Verificamos si hubo entrenamiento ese día
    const huboActividad = entrenamientos.some(e => e.fecha === fechaStr);

    return {
      letra: ['D', 'L', 'M', 'M', 'J', 'V', 'S'][d.getDay()],
      num: d.getDate(),
      esHoy: d.getDate() === hoyReal.getDate(),
      huboActividad
    };
  });

  // Estilos adaptativos según el tema
  const cardBg = tema === 'light' ? 'bg-white border-pink-200 text-zinc-900 shadow-sm' : 'bg-zinc-900/80 border-zinc-800 text-white';
  const subText = tema === 'light' ? 'text-zinc-500' : 'text-zinc-400';

  return (
    <div className="max-w-md mx-auto space-y-4 font-sans pb-28 animate-fadeIn p-4">
      
      {/* 1. PROGRESO GENERAL UNIFICADO */}
      <div className={`p-5 rounded-3xl border shadow-sm space-y-4 ${
        tema === 'light'
          ? 'bg-gradient-to-br from-pink-50/60 via-rose-50/30 to-white border-pink-200 text-zinc-900'
          : 'bg-gradient-to-br from-purple-950/40 to-pink-950/30 border-pink-500/20 text-white'
      }`}>
        <div className="flex justify-between items-start">
          <div>
            <h1 className="text-lg font-black flex items-center gap-1.5">
              <span>Progreso General</span> 📊
            </h1>
            <p className={`text-xs mt-0.5 ${subText}`}>
              Tu avance constante y real, paso a paso
            </p>
          </div>
        </div>

        <div className="flex items-center gap-5 pt-1">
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
            <h2 className="text-sm font-bold">
              {porcentajeCalculado === 100 ? '¡Día perfecto! 🌸' : porcentajeCalculado > 50 ? '¡Vas increíble! 🌸' : 'Un paso a la vez 🌷'}
            </h2>
            <p className={`text-xs mt-1 ${subText}`}>
              Has completado {completadasTareas} de {totalTareas} actividades de hoy.
            </p>
          </div>
        </div>
      </div>

      {/* 2. TU SEMANA CON INDICADORES DE ACTIVIDAD */}
      <div className={`p-4 rounded-3xl border space-y-3 shadow-sm ${cardBg}`}>
        <div className="flex justify-between items-center">
          <h2 className="text-xs font-bold uppercase tracking-wider text-pink-500">
            Tu Semana
          </h2>
          <span className={`text-[10px] ${subText}`}>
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
                  : (tema === 'light' ? 'bg-pink-50/30 border-pink-100 text-zinc-700' : 'bg-zinc-950 border-zinc-800 text-zinc-300')
              }`}
            >
              <span className="text-[10px] opacity-70">{item.letra}</span>
              <span className="text-xs font-bold">{item.num}</span>
              
              {/* Indicadores de actividad */}
              <span className="h-2 flex items-center justify-center">
                {item.esHoy ? (
                  <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse"></span>
                ) : item.huboActividad ? (
                  <span className="w-1.5 h-1.5 rounded-full bg-pink-500"></span>
                ) : (
                  <span className="text-[9px] opacity-30">·</span>
                )}
              </span>
            </div>
          ))}
        </div>

        {/* Actividad de hoy resumida */}
        <div className={`pt-2 border-t text-xs flex justify-between items-center ${tema === 'light' ? 'border-zinc-100' : 'border-zinc-800'}`}>
          <span className={subText}>Actividad de hoy:</span>
          <span className="font-semibold text-pink-500">
            {entrenamientos.some(e => e.fecha === new Date().toISOString().split('T')[0]) ? '✓ Rutina completada' : 'Aún sin registrar 🌷'}
          </span>
        </div>
      </div>

      {/* 3. 🎯 AVANCE DE MIS METAS */}
      <div className={`p-4 rounded-3xl border space-y-3 shadow-sm ${cardBg}`}>
        <div className="flex justify-between items-center">
          <h2 className="text-xs font-bold uppercase tracking-wider text-pink-500">
            🎯 Avance de Mis Metas
          </h2>
          <button onClick={() => {}} className="text-[10px] font-bold text-pink-500 hover:underline">
            Ver metas →
          </button>
        </div>

        <div className="space-y-3 pt-1 text-xs">
          {/* Meta 1 */}
          <div className="space-y-1">
            <div className="flex justify-between font-bold">
              <span>🍑 Mantener mi rutina</span>
              <span className="text-pink-500">80%</span>
            </div>
            <div className={`w-full h-2 rounded-full overflow-hidden ${tema === 'light' ? 'bg-zinc-100' : 'bg-zinc-800'}`}>
              <div className="bg-pink-500 h-full rounded-full" style={{ width: '80%' }}></div>
            </div>
            <div className="flex justify-between text-[10px] opacity-60">
              <span>Cuerpo & Salud</span>
              <span>{entrenamientos.length} / 15 entrenamientos</span>
            </div>
          </div>

          {/* Meta 2 */}
          <div className="space-y-1 pt-1">
            <div className="flex justify-between font-bold">
              <span>💻 Avanzar en aprendizaje</span>
              <span className="text-purple-400">40%</span>
            </div>
            <div className={`w-full h-2 rounded-full overflow-hidden ${tema === 'light' ? 'bg-zinc-100' : 'bg-zinc-800'}`}>
              <div className="bg-purple-500 h-full rounded-full" style={{ width: '40%' }}></div>
            </div>
            <div className="flex justify-between text-[10px] opacity-60">
              <span>Carrera & Estudio</span>
              <span>10 / 25 temas</span>
            </div>
          </div>
        </div>
      </div>

      {/* 4. 🌷 AUTOCUIDADO DE HOY */}
      <div className={`p-4 rounded-3xl border space-y-3 shadow-sm ${cardBg}`}>
        <h2 className="text-xs font-bold uppercase tracking-wider text-pink-500">
          🌷 Autocuidado de hoy
        </h2>

        {/* Hidratación Agua */}
        <div className={`p-3 rounded-2xl border flex justify-between items-center text-xs ${
          tema === 'light' ? 'bg-blue-50/40 border-blue-100' : 'bg-zinc-950 border-zinc-800'
        }`}>
          <div className="flex items-center gap-3">
            <span className={`text-xl p-2 rounded-xl ${tema === 'light' ? 'bg-blue-100 text-blue-600' : 'bg-blue-950/60 text-blue-400'}`}>💧</span>
            <div>
              <p className="font-bold">Beber agua</p>
              <p className={`text-[10px] ${subText}`}>{vasosAgua} de {totalVasosAgua} vasos</p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setVasosAgua(prev => Math.max(0, prev - 1))}
              className={`w-7 h-7 rounded-lg text-xs font-bold flex items-center justify-center ${tema === 'light' ? 'bg-zinc-200 text-zinc-700' : 'bg-zinc-800 text-zinc-300'}`}
            >
              −
            </button>
            <button
              type="button"
              onClick={() => setVasosAgua(prev => Math.min(prev + 1, totalVasosAgua))}
              className="px-3 py-1.5 bg-blue-500 text-white rounded-lg text-xs font-bold shadow-sm hover:bg-blue-600 transition"
            >
              +1 vaso
            </button>
          </div>
        </div>

        {/* Skincare PM */}
        <div className={`p-3 rounded-2xl border flex justify-between items-center text-xs ${
          tema === 'light' ? 'bg-purple-50/40 border-purple-100' : 'bg-zinc-950 border-zinc-800'
        }`}>
          <div className="flex items-center gap-3">
            <span className={`text-xl p-2 rounded-xl ${tema === 'light' ? 'bg-purple-100 text-purple-600' : 'bg-purple-950/60 text-purple-400'}`}>🌙</span>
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
                : (tema === 'light' ? 'bg-purple-100 text-purple-700' : 'bg-purple-900/40 text-purple-300')
            }`}
          >
            {skincarePM ? '✓ Listo' : 'Marcar ✓'}
          </button>
        </div>
      </div>

      {/* 5. 🍑 ACTIVIDAD RECIENTE (Historial resumido con enlace) */}
      <div className={`p-4 rounded-3xl border space-y-3 shadow-sm ${cardBg}`}>
        <div className="flex justify-between items-center">
          <h2 className="text-xs font-bold uppercase tracking-wider text-pink-500">
            🍑 Actividad Reciente
          </h2>
          <span className={`text-[10px] font-semibold ${subText}`}>
            {entrenamientos.length} {entrenamientos.length === 1 ? 'entrenamiento' : 'entrenamientos'}
          </span>
        </div>

        <div className="space-y-2">
          {entrenamientos.length === 0 ? (
            <p className={`text-xs italic py-2 text-center ${subText}`}>
              Aún no hay entrenamientos recientes. ¡Haz tu primera rutina hoy! 🌸
            </p>
          ) : (
            entrenamientos.slice(0, 2).map((item, idx) => (
              <div key={idx} className={`p-3 rounded-2xl border text-xs flex justify-between items-center ${tema === 'light' ? 'bg-pink-50/30 border-pink-100' : 'bg-zinc-950/40 border-zinc-800/80'}`}>
                <div>
                  <span className="text-[10px] font-bold text-pink-500 block">{item.fecha}</span>
                  <span className="font-black text-sm">{item.rutinaNombre}</span>
                  <span className={`text-[10px] block mt-0.5 ${subText}`}>✓ Completado · {item.modo === '15min' ? 'Rápido' : 'Completo'}</span>
                </div>
              </div>
            ))
          )}
        </div>

        {entrenamientos.length > 0 && (
          <div className="pt-1 text-right">
            <button onClick={() => {}} className="text-xs font-bold text-pink-500 hover:underline">
              Ver historial →
            </button>
          </div>
        )}
      </div>

    </div>
  );
};