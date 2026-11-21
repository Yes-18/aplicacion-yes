import React, { useState, useEffect } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/database';
import type { ActividadPlanificador, EntrenamientoLog } from '../db/database';
import { getLocalDateISO } from '../utils/date';
import { useTheme } from '../context/useTheme';
import { useCareerModuleConfig } from '../hooks/useCareerModuleConfig';
import { AppIcon } from './AppIcon';
import { BackHomeButton } from './BackHomeButton';

interface Props {
  onVolver: () => void;
  onNavigate?: (tab: 'plan' | 'relaciones', seccion?: 'metas' | 'horarios') => void;
}

interface ProgresoDiario {
  fecha: string;
  vasosAgua: number;
  skincarePM: boolean;
}

export const ProgresoView: React.FC<Props> = ({ onVolver, onNavigate }) => {
  const { tema } = useTheme();
  const careerConfig = useCareerModuleConfig();

  const [subVista, setSubVista] = useState<'principal' | 'historial'>('principal');
  const [filtroHistorial, setFiltroHistorial] = useState<string>('Todas');
  const hoyISO = getLocalDateISO();
  const hoyReal = new Date();
  const inicioSemana = new Date(hoyReal);
  inicioSemana.setDate(hoyReal.getDate() - ((hoyReal.getDay() + 6) % 7));
  const finSemana = new Date(inicioSemana);
  finSemana.setDate(inicioSemana.getDate() + 6);
  const inicioSemanaISO = getLocalDateISO(inicioSemana);
  const finSemanaISO = getLocalDateISO(finSemana);
  const actividadesHoy = useLiveQuery(
    () => db.planificador.where('fechaISO').equals(hoyISO).toArray(),
    [hoyISO],
  ) ?? [];
  const actividadesSemana = useLiveQuery(
    () => db.planificador.where('fechaISO').between(inicioSemanaISO, finSemanaISO, true, true).toArray(),
    [inicioSemanaISO, finSemanaISO],
  ) ?? [];
  const pendientesAcademicos = useLiveQuery(
    () => db.pendientesAcademicos.toArray(),
    [],
  ) ?? [];
  const proyectosUniversitarios = useLiveQuery(
    () => db.proyectosUniversitarios.toArray(),
    [],
  ) ?? [];
  const sesionesEstudio = useLiveQuery(
    () => db.sesionesEstudio.toArray(),
    [],
  ) ?? [];
  const sesionesEstudioHoy = sesionesEstudio.filter(sesion => sesion.fecha === hoyISO);
  const minutosEstudioHoy = sesionesEstudioHoy.reduce((total, sesion) => total + sesion.minutos, 0);
  const pendientesAcademicosAbiertos = pendientesAcademicos.filter(pendiente => !pendiente.completado);
  
  const [progresoDiario, setProgresoDiario] = useState<ProgresoDiario>(() => {
    const fecha = getLocalDateISO();
    const guardado = localStorage.getItem(`yes_progreso_${fecha}`);
    if (!guardado) return { fecha, vasosAgua: 0, skincarePM: false };
    try {
      const progreso = JSON.parse(guardado) as Partial<ProgresoDiario>;
      return {
        fecha,
        vasosAgua: Math.max(0, Math.min(8, progreso.vasosAgua ?? 0)),
        skincarePM: progreso.skincarePM ?? false,
      };
    } catch {
      return { fecha, vasosAgua: 0, skincarePM: false };
    }
  });
  const totalVasosAgua = 8;
  const progresoEsDeHoy = progresoDiario.fecha === hoyISO;
  const vasosAgua = progresoEsDeHoy ? progresoDiario.vasosAgua : 0;
  const skincarePM = progresoEsDeHoy && progresoDiario.skincarePM;

  const entrenamientos = useLiveQuery(
    () => db.entrenamientos.orderBy('fecha').reverse().toArray(),
    [],
  ) ?? [];
  const metasReales = useLiveQuery(() => db.metas.toArray(), []) ?? [];
  const actividadesRelaciones = useLiveQuery(() => db.relacionesActividades.toArray(), []) ?? [];
  const recuerdosRelaciones = useLiveQuery(() => db.relacionesRecuerdos.toArray(), []) ?? [];
  const [itemAEliminar, setItemAEliminar] = useState<EntrenamientoLog | null>(null);

  useEffect(() => {
    if (progresoDiario.fecha === hoyISO) {
      localStorage.setItem(`yes_progreso_${hoyISO}`, JSON.stringify(progresoDiario));
    }
  }, [hoyISO, progresoDiario]);

  const actualizarProgresoDiario = (cambios: Partial<ProgresoDiario>) => {
    setProgresoDiario(actual => ({
      fecha: hoyISO,
      vasosAgua: actual.fecha === hoyISO ? actual.vasosAgua : 0,
      skincarePM: actual.fecha === hoyISO ? actual.skincarePM : false,
      ...cambios,
    }));
  };

  const confirmarEliminacion = async () => {
    if (!itemAEliminar?.id) return;
    await db.entrenamientos.delete(itemAEliminar.id);
    setItemAEliminar(null);
  };

  // Cálculos reales basados en tu actividad de hoy
  const entrenamientosHoy = entrenamientos.filter(e => e.fecha === hoyISO);
  
  const minutosActivosHoy = entrenamientosHoy.reduce((acc, curr) => {
    return acc + (curr.modo === '15min' ? 15 : 30);
  }, 0);

  const caloriasHoy = minutosActivosHoy * 7;

  const completadasCount = actividadesHoy.filter((actividad: ActividadPlanificador) => actividad.estado === 'completada').length;
  const totalTareas = actividadesHoy.length + totalVasosAgua + 1; 
  const completadasTareas = completadasCount + vasosAgua + (skincarePM ? 1 : 0);
  
  const totalActividadesGlobal = totalTareas + entrenamientosHoy.length + sesionesEstudioHoy.length;
  const completadasGlobal = completadasTareas + entrenamientosHoy.length + sesionesEstudioHoy.length;

  const porcentajeCalculado = totalActividadesGlobal > 0 
    ? Math.min(100, Math.round((completadasGlobal / totalActividadesGlobal) * 100)) 
    : 0;

  const diasSemana = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(inicioSemana);
    d.setDate(inicioSemana.getDate() + i);
    const fechaStr = getLocalDateISO(d);
    const actividadesCompletadas = actividadesSemana.filter(
      actividad => actividad.fechaISO === fechaStr && actividad.estado === 'completada',
    ).length;
    const entrenamientosDia = entrenamientos.filter(entrenamiento => entrenamiento.fecha === fechaStr).length;
    const sesionesEstudioDia = sesionesEstudio.filter(sesion => sesion.fecha === fechaStr).length;
    const totalActividades = actividadesCompletadas + entrenamientosDia + sesionesEstudioDia;

    return {
      letra: ['D', 'L', 'M', 'X', 'J', 'V', 'S'][d.getDay()],
      num: d.getDate(),
      esHoy: fechaStr === hoyISO,
      huboActividad: totalActividades > 0,
      actividadesCompletadas,
      entrenamientos: entrenamientosDia,
      sesionesEstudio: sesionesEstudioDia,
      totalActividades,
    };
  });
  const totalActividadSemana = diasSemana.reduce((total, dia) => total + dia.totalActividades, 0);
  const maxActividadDia = Math.max(1, ...diasSemana.map(dia => dia.totalActividades));
  const actividadesPorTipo = [
    { etiqueta: 'Rutinas', cantidad: diasSemana.reduce((total, dia) => total + dia.entrenamientos, 0), color: '#a78bfa' },
    { etiqueta: 'Estudio', cantidad: diasSemana.reduce((total, dia) => total + dia.sesionesEstudio, 0), color: '#54b8e9' },
    { etiqueta: 'Plan completado', cantidad: diasSemana.reduce((total, dia) => total + dia.actividadesCompletadas, 0), color: '#f472b6' },
  ];
  let desplazamientoDonut = 0;
  const segmentosDonut = actividadesPorTipo.map(actividad => {
    const porcentaje = totalActividadSemana > 0 ? (actividad.cantidad / totalActividadSemana) * 100 : 0;
    const segmento = { ...actividad, porcentaje, desplazamiento: desplazamientoDonut };
    desplazamientoDonut += porcentaje;
    return segmento;
  });
  const cardBg = tema === 'light' ? 'bg-white border-pink-200 text-zinc-900 shadow-sm' : 'bg-zinc-900 border-zinc-800 text-white';
  const subText = tema === 'light' ? 'text-zinc-700' : 'text-white';

  if (subVista === 'historial') {
    return (
      <div className="progress-view w-full max-w-4xl mx-auto space-y-4 font-sans pb-28 animate-fadeIn p-3 sm:p-5">
        <div className="flex items-center gap-2.5 pt-2">
          <BackHomeButton onClick={onVolver} />
          <button 
            type="button"
            onClick={() => setSubVista('principal')}
            className="w-8 h-8 rounded-full bg-pink-500/10 text-pink-500 flex items-center justify-center font-bold"
          >
            ←
          </button>
          <div>
            <h1 className="text-xl font-black">Historial de actividad <AppIcon icon="🌷" /></h1>
            <p className={`text-xs ${subText}`}>Aquí puedes ver todas tus actividades completadas.</p>
          </div>
        </div>

        <div className="flex gap-2 overflow-x-auto pb-1 text-xs font-bold scrollbar-none">
          {['Todas', 'Entrenamientos', 'Movilidad', 'Estiramientos'].map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFiltroHistorial(tab)}
              className={`px-4 py-1.5 rounded-full transition ${
                filtroHistorial === tab ? 'bg-pink-500 text-white shadow-md' : 'bg-pink-100/80 dark:bg-zinc-800 text-pink-700 dark:text-pink-300'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        <div className={`p-4 rounded-3xl border space-y-3 shadow-sm ${cardBg}`}>
          <div className="flex justify-between items-center text-xs font-bold">
            <span className="cursor-pointer px-2 py-1">←</span>
            <span className="text-pink-700 dark:text-pink-200 uppercase tracking-widest text-[11px]">
              {inicioSemana.toLocaleDateString('es-MX', { month: 'long', year: 'numeric' })}
            </span>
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
                  <span className="text-2xl p-2 bg-pink-50 dark:bg-zinc-800 rounded-2xl"><AppIcon icon="🍑" /></span>
                  <div>
                    <span className="text-[10px] font-bold text-pink-700 dark:text-pink-200 block">{item.fecha}</span>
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
                  </div>
                  <button 
                    type="button"
                    onClick={() => setItemAEliminar(item)}
                    className="p-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-500 transition text-xs"
                    title="Eliminar registro"
                  >
                    <AppIcon icon="🗑️" />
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
    <div className="progress-view w-full max-w-6xl mx-auto space-y-4 font-sans pb-28 animate-fadeIn p-3 sm:p-5">
      {/* 1. PROGRESO GENERAL UNIFICADO */}
      <div className={`progress-glass-card p-5 rounded-3xl border shadow-sm space-y-4 ${
        tema === 'light'
          ? 'bg-gradient-to-br from-pink-50/70 via-rose-50/40 to-white border-pink-200 text-zinc-900'
          : 'bg-gradient-to-br from-purple-950/40 to-pink-950/30 border-pink-500/20 text-white'
      }`}>
        <div className="flex items-center gap-2.5">
          <BackHomeButton onClick={onVolver} />
          <div>
            <h1 className="text-lg font-black flex items-center gap-1.5">
              <span>Progreso</span> <AppIcon icon="📊" />
            </h1>
            <p className={`text-xs mt-0.5 ${subText}`}>
              Tu avance constante y real, paso a paso 💖
            </p>
          </div>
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
            <span className="absolute text-sm font-extrabold text-pink-700 dark:text-pink-200">
              {porcentajeCalculado}%
            </span>
          </div>

          <div>
            <h2 className="text-sm font-bold">Un paso a la vez 🌷</h2>
            <p className={`text-xs mt-1 ${subText}`}>
              Has completado {completadasGlobal} de {totalActividadesGlobal} actividades de hoy.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2 pt-2 border-t border-pink-200/60 dark:border-zinc-800 text-center text-xs font-bold">
          <div
            className="progress-glass-card progress-metric-card p-2.5 rounded-2xl border text-zinc-800 dark:text-white"
            style={{ '--progress-metric-color': '#54b8e9' } as React.CSSProperties}
          >
            <span className="text-pink-700 dark:text-pink-200 block text-sm font-black"><AppIcon icon="⏱" /> {minutosActivosHoy} min</span>
            <span className={`text-[10px] font-semibold ${tema === 'light' ? 'text-zinc-500' : 'text-zinc-400'}`}>Tiempo activo</span>
          </div>
          <div
            className="progress-glass-card progress-metric-card p-2.5 rounded-2xl border text-zinc-800 dark:text-white"
            style={{ '--progress-metric-color': '#fbad82' } as React.CSSProperties}
          >
            <span className="text-pink-700 dark:text-pink-200 block text-sm font-black"><AppIcon icon="🔥" /> {caloriasHoy}</span>
            <span className={`text-[10px] font-semibold ${tema === 'light' ? 'text-zinc-500' : 'text-zinc-400'}`}>Calorías</span>
          </div>
          <div
            className="progress-glass-card progress-metric-card p-2.5 rounded-2xl border text-zinc-800 dark:text-white"
            style={{ '--progress-metric-color': '#a78bfa' } as React.CSSProperties}
          >
            <span className="text-blue-600 dark:text-blue-400 block text-sm font-black"><AppIcon icon="📚" /> {minutosEstudioHoy} min</span>
            <span className={`text-[10px] font-semibold ${tema === 'light' ? 'text-zinc-500' : 'text-zinc-400'}`}>Estudio</span>
          </div>
        </div>
      </div>

      <section className={`flex flex-wrap items-center justify-between gap-3 rounded-3xl border p-4 ${
        tema === 'light' ? 'border-rose-200 bg-rose-50/80 text-zinc-900' : 'border-rose-900/60 bg-rose-950/25 text-zinc-100'
      }`}>
        <div className="flex items-center gap-3">
          <AppIcon icon="❤️" color="#e11d48" className="text-xl" />
          <div>
            <h2 className="text-sm font-black">Relaciones</h2>
            <p className="text-[10px] text-zinc-600 dark:text-zinc-300">
              {actividadesRelaciones.filter(item => item.estado === 'completada' && !item.eliminadoEn).length} actividades compartidas · {recuerdosRelaciones.filter(item => !item.eliminadoEn).length} recuerdos
            </p>
          </div>
        </div>
        <button type="button" onClick={() => onNavigate?.('relaciones')} className="rounded-xl border border-rose-300 bg-white/70 px-3 py-2 text-[10px] font-bold text-rose-700 transition hover:bg-rose-100 dark:border-rose-800 dark:bg-zinc-900 dark:text-rose-200 dark:hover:bg-rose-950/50">
          Ver mi espacio
        </button>
      </section>

      <section aria-label="Distribución y constancia semanal" className="grid gap-4 lg:grid-cols-2">
        <div className="progress-glass-card min-w-0 rounded-3xl border p-4 shadow-sm sm:p-5">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-violet-700 dark:text-violet-200">Resumen general</p>
              <h2 className="mt-1 text-base font-black sm:text-lg">Distribución de actividad</h2>
            </div>
            <span className={`rounded-full border px-3 py-1 text-[10px] font-bold ${
              tema === 'light' ? 'border-violet-200 bg-white/60 text-violet-800' : 'border-violet-200/20 bg-violet-300/10 text-violet-100'
            }`}>
              Esta semana
            </span>
          </div>

          <div className="mt-4 grid grid-cols-1 items-center gap-4 sm:grid-cols-[minmax(9rem,0.8fr)_minmax(0,1.2fr)]">
            <div className="relative mx-auto h-40 w-40">
              <svg
                role="img"
                aria-label={`Distribución de ${totalActividadSemana} actividades semanales`}
                viewBox="0 0 36 36"
                className="h-full w-full -rotate-90 overflow-visible"
              >
                <circle cx="18" cy="18" r="15.9155" fill="none" stroke={tema === 'light' ? 'rgba(161, 161, 170, 0.22)' : 'rgba(255, 255, 255, 0.14)'} strokeWidth="4.3" />
                {segmentosDonut.map(segmento => segmento.porcentaje > 0 && (
                  <circle
                    key={segmento.etiqueta}
                    cx="18"
                    cy="18"
                    r="15.9155"
                    fill="none"
                    stroke={segmento.color}
                    strokeWidth="4.3"
                    strokeDasharray={`${segmento.porcentaje} ${100 - segmento.porcentaje}`}
                    strokeDashoffset={-segmento.desplazamiento}
                    strokeLinecap="round"
                  />
                ))}
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-3xl font-black tabular-nums">{totalActividadSemana}</span>
                <span className={`text-[10px] font-semibold ${subText}`}>actividades</span>
              </div>
            </div>

            <ul className="grid gap-3 text-xs">
              {segmentosDonut.map(segmento => (
                <li key={segmento.etiqueta} className="flex items-center justify-between gap-3">
                  <span className="flex min-w-0 items-center gap-2">
                    <span className="h-3 w-3 shrink-0 rounded-full shadow-sm" style={{ backgroundColor: segmento.color, boxShadow: `0 0 12px ${segmento.color}66` }} />
                    <span className="truncate font-semibold">{segmento.etiqueta}</span>
                  </span>
                  <span className="flex shrink-0 items-center gap-2">
                    <strong className="tabular-nums">{segmento.cantidad}</strong>
                    <span className={`w-10 text-right text-[10px] ${subText}`}>{Math.round(segmento.porcentaje)}%</span>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="progress-glass-card min-w-0 rounded-3xl border p-4 shadow-sm sm:p-5">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-blue-700 dark:text-blue-200">Constancia diaria</p>
              <h2 className="mt-1 text-base font-black sm:text-lg">Actividad semanal</h2>
            </div>
            <span className={`rounded-full border px-3 py-1 text-[10px] font-bold ${
              tema === 'light' ? 'border-blue-200 bg-white/60 text-blue-800' : 'border-blue-200/20 bg-blue-300/10 text-blue-100'
            }`}>
              {hoyReal.toLocaleDateString('es-MX', { month: 'long' })}
            </span>
          </div>

          <div className="progress-glass-card mt-4 flex h-48 items-end justify-around gap-2 rounded-2xl border px-2 pb-3 pt-4 sm:gap-3 sm:px-4">
            {diasSemana.map((dia, index) => {
              const alto = dia.totalActividades === 0
                ? 8
                : Math.max(18, (dia.totalActividades / maxActividadDia) * 100);
              const colores = ['#b28af6', '#54b8e9', '#68c9db', '#f472b6', '#fbad82', '#9c8cf5', '#71b8ed'];
              const color = colores[index];
              return (
                <div key={`${dia.letra}-${dia.num}`} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-2">
                  <span className={`text-[10px] font-bold tabular-nums ${dia.esHoy ? 'text-pink-700 dark:text-pink-200' : subText}`}>
                    {dia.totalActividades || ''}
                  </span>
                  <div className="flex h-28 w-full items-end justify-center">
                    <div
                      className="progress-weekly-bar w-full max-w-9 rounded-t-xl rounded-b-md transition-all duration-500"
                      style={{
                        height: `${alto}%`,
                        '--progress-bar-color': color,
                        opacity: dia.totalActividades === 0 ? 0.38 : 1,
                      } as React.CSSProperties}
                      aria-label={`${dia.letra} ${dia.num}: ${dia.totalActividades} actividades`}
                    />
                  </div>
                  <span className={`text-[10px] font-bold ${dia.esHoy ? 'text-pink-700 dark:text-pink-200' : subText}`}>
                    {dia.letra}
                  </span>
                </div>
              );
            })}
          </div>
          {totalActividadSemana === 0 && (
            <p className={`mt-2 text-center text-[10px] ${subText}`}>
              Tus registros aparecerán aquí conforme completes actividades.
            </p>
          )}
        </div>
      </section>

      {/* 🎯 AVANCE DE MIS METAS */}
      <div className={`p-4 rounded-3xl border space-y-3 shadow-sm ${cardBg}`}>
        <div className="flex justify-between items-center">
          <h2 className="text-sm font-bold uppercase tracking-wider text-pink-700 dark:text-pink-200">
            <AppIcon icon="🎯" /> Avance de Mis Metas
          </h2>
          <button 
            type="button"
            onClick={() => onNavigate ? onNavigate('plan', 'metas') : null}
            className="text-sm font-bold text-pink-700 dark:text-pink-200 hover:underline"
          >
            Ver metas →
          </button>
        </div>

        <div className="space-y-3 pt-1 text-xs">
          {metasReales.length === 0 ? (
            <p className={`text-xs italic py-2 text-center ${subText}`}>
              Aún no tienes metas creadas. ¡Crea una en la sección Plan! 🌸
            </p>
          ) : (
            metasReales.slice(0, 2).map((meta) => {
              const areaFormateada = meta.area ? meta.area.replace('_', ' & ').replace(/^\w/, c => c.toUpperCase()) : '';
              return (
                <div key={meta.id} className="space-y-1">
                  <div className="flex justify-between font-bold">
                    <span><AppIcon icon={meta.icono || '🎯'} /> {meta.nombre}</span>
                    <span className="text-pink-700 dark:text-pink-200">{meta.progreso || 0}%</span>
                  </div>
                  {meta.area && (
                    <span className={`text-[10px] block capitalize ${subText}`}>{areaFormateada}</span>
                  )}
                  <div className={`w-full h-2 rounded-full overflow-hidden ${tema === 'light' ? 'bg-pink-100' : 'bg-zinc-800'}`}>
                    <div className="bg-pink-500 h-full rounded-full transition-all duration-500" style={{ width: `${meta.progreso || 0}%` }}></div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* CARRERA & ESTUDIO */}
      <div className={`p-4 rounded-3xl border space-y-3 shadow-sm ${cardBg}`}>
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold uppercase tracking-wider text-blue-700 dark:text-blue-200">
            <AppIcon icon="💼" /> {careerConfig.nombre}
          </h2>
        </div>
        <div className="grid grid-cols-2 gap-2 text-center">
          <div className="rounded-2xl bg-blue-500/10 p-3">
            <strong className="block text-sm text-blue-700 dark:text-blue-200">{proyectosUniversitarios.length}</strong>
            <span className={`text-[10px] ${subText}`}>proyectos</span>
          </div>
          <div className="rounded-2xl bg-amber-500/10 p-3">
            <strong className="block text-sm text-amber-700 dark:text-amber-200">{pendientesAcademicosAbiertos.length}</strong>
            <span className={`text-[10px] ${subText}`}>pendientes abiertos</span>
          </div>
        </div>
        {sesionesEstudioHoy.length > 0 && (
          <p className={`text-[10px] ${subText}`}>
            Hoy repasaste {sesionesEstudioHoy.map(sesion => sesion.habilidad).filter((habilidad, index, habilidades) => habilidades.indexOf(habilidad) === index).join(', ')}.
          </p>
        )}
      </div>

      {/* AUTOCUIDADO DE HOY */}
      <div className={`p-4 rounded-3xl border space-y-3 shadow-sm ${cardBg}`}>
        <h2 className="text-sm font-bold uppercase tracking-wider text-pink-700 dark:text-pink-200">
          <AppIcon icon="🌷" /> Autocuidado de hoy
        </h2>

        <div className={`p-3 rounded-2xl border flex justify-between items-center text-xs ${
          tema === 'light' ? 'bg-blue-50/70 border-blue-200 text-zinc-800' : 'bg-zinc-950 border-zinc-800 text-white'
        }`}>
          <div className="flex items-center gap-3">
            <span className={`text-xl p-2 rounded-xl ${tema === 'light' ? 'bg-blue-100 text-blue-700' : 'bg-blue-950/60 text-blue-400'}`}><AppIcon icon="💧" /></span>
            <div>
              <p className="font-bold">Beber agua</p>
              <p className={`text-[10px] ${subText}`}>{vasosAgua} de {totalVasosAgua} vasos</p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => actualizarProgresoDiario({ vasosAgua: Math.max(0, vasosAgua - 1) })}
              className={`w-7 h-7 rounded-lg text-xs font-bold flex items-center justify-center ${tema === 'light' ? 'bg-zinc-200 text-zinc-800 hover:bg-zinc-300' : 'bg-zinc-800 text-zinc-300'}`}
            >
              −
            </button>
            <button
              type="button"
              onClick={() => actualizarProgresoDiario({ vasosAgua: Math.min(vasosAgua + 1, totalVasosAgua) })}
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
            <span className={`text-xl p-2 rounded-xl ${tema === 'light' ? 'bg-purple-100 text-purple-700' : 'bg-purple-950/60 text-purple-400'}`}><AppIcon icon="🌙" /></span>
            <div>
              <p className="font-bold">Skincare noche</p>
              <p className={`text-[10px] ${subText}`}>10:00 p.m.</p>
            </div>
          </div>
          
          <button
            type="button"
            onClick={() => actualizarProgresoDiario({ skincarePM: !skincarePM })}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition ${
              skincarePM 
                ? 'bg-emerald-500 text-white' 
                : tema === 'light' ? 'bg-purple-200 text-purple-800 hover:bg-purple-300' : 'bg-purple-900/40 text-purple-100'
            }`}
          >
            {skincarePM ? '✓ Marcar' : 'Marcar'}
          </button>
        </div>
      </div>

      <div className={`p-4 rounded-3xl border space-y-3 shadow-sm ${cardBg}`}>
        <div className="flex justify-between items-center">
          <h2 className="text-sm font-bold uppercase tracking-wider text-pink-700 dark:text-pink-200">
            <AppIcon icon="🍑" /> Actividad Reciente
          </h2>
          <button 
            type="button"
            onClick={() => setSubVista('historial')}
            className="text-sm font-bold text-pink-700 dark:text-pink-200 hover:underline"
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
                  <span className="text-xl p-1.5 bg-pink-100 dark:bg-zinc-800 rounded-xl"><AppIcon icon="🍑" /></span>
                  <div>
                    <span className="text-[10px] font-bold text-pink-600 dark:text-pink-400 block">{item.fecha}</span>
                    <span className="font-black text-xs block">{item.rutinaNombre}</span>
                  </div>
                </div>
                <button 
                  type="button"
                  onClick={() => setItemAEliminar(item)}
                  className="p-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-500 transition text-[10px]"
                  title="Eliminar"
                >
                  <AppIcon icon="🗑️" />
                </button>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Modal de confirmación personalizado */}
      {itemAEliminar && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className={`w-full max-w-xs p-5 rounded-3xl border shadow-xl space-y-4 text-center ${cardBg}`}>
            <div className="w-12 h-12 rounded-full bg-rose-500/10 text-rose-500 flex items-center justify-center mx-auto text-xl">
              <AppIcon icon="🗑️" />
            </div>
            <div className="space-y-1">
              <h3 className="text-sm font-black">¿Eliminar actividad?</h3>
              <p className={`text-xs ${subText}`}>¿Deseas borrar "{itemAEliminar.rutinaNombre}" de tu historial?</p>
            </div>
            <div className="grid grid-cols-2 gap-2 pt-2">
              <button
                type="button"
                onClick={() => setItemAEliminar(null)}
                className={`py-2.5 rounded-xl font-bold text-xs border ${tema === 'light' ? 'bg-zinc-100 border-zinc-200 text-zinc-700' : 'bg-zinc-800 border-zinc-700 text-zinc-300'}`}
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={confirmarEliminacion}
                className="py-2.5 rounded-xl font-black text-xs bg-rose-500 hover:bg-rose-600 text-white shadow-md shadow-rose-500/20"
              >
                Sí, eliminar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};