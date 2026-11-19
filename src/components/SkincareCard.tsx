import React, { useState } from 'react';
import { db } from '../db/database';
import { useLiveQuery } from 'dexie-react-hooks';
import { getCurrentTimestamp, getLocalDateISO } from '../utils/date';

interface Step {
  id: number;
  title: string;
  desc: string;
  done: boolean;
}

interface SunscreenLog {
  time: string;
  timestamp: number;
}

export const SkincareCard: React.FC = () => {
  const todayStr = getLocalDateISO();

  const pasosAMBase: Step[] = [
    { id: 1, title: 'Limpiador Suave Dermatológico', desc: 'Limpieza de impurezas acumuladas en la noche', done: false },
    { id: 2, title: 'Tratamiento Médico AM / Hidratante', desc: 'Aplicación de fórmula médica / crema hidratante', done: false },
    { id: 3, title: 'Protector Solar FPS 50+', desc: 'Protección estricta para recuperar y unificar tono natural', done: false }
  ];

  const pasosPMBase: Step[] = [
    { id: 1, title: 'Limpieza Profunda', desc: 'Retirar sudor, contaminación y protector solar', done: false },
    { id: 2, title: 'Tratamiento Dermatológico Nocturno', desc: 'Medicamento tópico indicado por dermatología para acné', done: false },
    { id: 3, title: 'Crema Reparadora / Hidratante', desc: 'Restauración y calma de la barrera cutánea', done: false }
  ];

  const [sunscreenHistory, setSunscreenHistory] = useState<SunscreenLog[]>(() => {
    const saved = localStorage.getItem(`sunscreen_${todayStr}`);
    if (!saved) return [];
    try {
      const history = JSON.parse(saved) as SunscreenLog[];
      return Array.isArray(history) ? history : [];
    } catch {
      return [];
    }
  });

  const logsQuery = useLiveQuery(
    () => db.habitLogs.where('date').equals(todayStr).toArray(),
    [todayStr],
  );
  const logs = logsQuery ?? [];
  const stepsAM = pasosAMBase.map((step, index) => ({
    ...step,
    done: index < (logs.find(log => log.habitId === 'skincare_am')?.stepProgress ?? 0),
  }));
  const stepsPM = pasosPMBase.map((step, index) => ({
    ...step,
    done: index < (logs.find(log => log.habitId === 'skincare_pm')?.stepProgress ?? 0),
  }));

  // Función para registrar reaplicación de bloqueador solar con HORA EXACTA
  const handleAddSunscreen = async () => {
    const now = new Date();
    const timeFormatted = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true });
    
    const newLog: SunscreenLog = {
      time: timeFormatted,
      timestamp: getCurrentTimestamp()
    };

    const updatedHistory = [...sunscreenHistory, newLog];
    setSunscreenHistory(updatedHistory);
    localStorage.setItem(`sunscreen_${todayStr}`, JSON.stringify(updatedHistory));

    // Si es la primera aplicación del día, marcar el Paso 3 del Skincare AM como hecho
    if (!stepsAM[2].done) {
      const updatedAM = stepsAM.map((step, index) => ({ ...step, done: index === 2 || step.done }));
      await saveAMProgress(updatedAM);
    }
  };

  const saveAMProgress = async (updated: Step[]) => {
    const completedCount = updated.filter(s => s.done).length;
    const isAllDone = completedCount === 3;

    const existing = logs.find(l => l.habitId === 'skincare_am');
    if (existing && existing.id) {
      await db.habitLogs.update(existing.id, {
        completed: isAllDone,
        stepProgress: completedCount,
        timestamp: getCurrentTimestamp()
      });
    } else {
      await db.habitLogs.add({
        date: todayStr,
        habitId: 'skincare_am',
        completed: isAllDone,
        stepProgress: completedCount,
        timestamp: getCurrentTimestamp()
      });
    }
  };

  const toggleStepAM = async (index: number) => {
    const updated = stepsAM.map((step, stepIndex) =>
      stepIndex === index ? { ...step, done: !step.done } : step
    );
    await saveAMProgress(updated);
  };

  const toggleStepPM = async (index: number) => {
    const updated = stepsPM.map((step, stepIndex) =>
      stepIndex === index ? { ...step, done: !step.done } : step
    );

    const completedCount = updated.filter(s => s.done).length;
    const isAllDone = completedCount === 3;

    const existing = logs.find(l => l.habitId === 'skincare_pm');
    if (existing && existing.id) {
      await db.habitLogs.update(existing.id, {
        completed: isAllDone,
        stepProgress: completedCount,
        timestamp: getCurrentTimestamp()
      });
    } else {
      await db.habitLogs.add({
        date: todayStr,
        habitId: 'skincare_pm',
        completed: isAllDone,
        stepProgress: completedCount,
        timestamp: getCurrentTimestamp()
      });
    }
  };

  const completedAM = stepsAM.filter(s => s.done).length;
  const completedPM = stepsPM.filter(s => s.done).length;

  return (
    <div className="bg-zinc-900/90 border border-zinc-800 rounded-3xl p-4 sm:p-6 text-white w-full max-w-lg mx-auto shadow-2xl space-y-5 sm:space-y-6">
      
      <div className="flex justify-between items-center">
        <div>
          <span className="text-xs font-semibold tracking-wider text-pink-400 bg-pink-500/10 px-3 py-1 rounded-full border border-pink-500/30">
            <AppIcon icon="⭐" /> ESENCIAL
          </span>
          <h2 className="text-xl font-bold mt-2 flex items-center gap-2">
            <AppIcon icon="✨" /> Skincare Dermatológico
          </h2>
        </div>
      </div>

      {/* RUTA MAÑANA (AM) */}
      <div className="bg-zinc-800/40 border border-zinc-700/50 p-4 rounded-2xl space-y-3">
        <div className="flex justify-between items-center">
          <h3 className="text-xs font-bold text-amber-300 uppercase tracking-wider flex items-center gap-1.5">
            <AppIcon icon="☀️" /> Rutina de Mañana (AM)
          </h3>
          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${completedAM === 3 ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' : 'bg-zinc-700 text-zinc-300'}`}>
            {completedAM === 3 ? '✓ Completado' : `${completedAM}/3 Pasos`}
          </span>
        </div>

        <div className="space-y-2">
          {stepsAM.map((step, idx) => (
            <button
              key={step.id}
              onClick={() => toggleStepAM(idx)}
              className={`w-full text-left p-3 rounded-xl border transition flex items-start gap-3 ${
                step.done 
                  ? 'bg-pink-950/20 border-pink-500/40 text-zinc-200' 
                  : 'bg-zinc-800/70 border-zinc-700/60 text-zinc-400 hover:border-zinc-500'
              }`}
            >
              <div className={`mt-0.5 w-4 h-4 rounded-md flex items-center justify-center text-[10px] font-bold border ${
                step.done ? 'bg-pink-500 border-pink-400 text-white' : 'border-zinc-600'
              }`}>
                {step.done ? '✓' : idx + 1}
              </div>
              <div className="flex-1">
                <p className={`text-xs font-semibold ${step.done ? 'line-through text-zinc-300' : 'text-zinc-200'}`}>
                  {step.title}
                </p>
                <p className="text-[10px] text-zinc-400 mt-0.5">{step.desc}</p>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* ☀️ SECCIÓN DEDICADA DE REAPLICACIÓN DE PROTECTOR SOLAR */}
      <div className="bg-amber-950/20 border border-amber-500/30 p-4 rounded-2xl space-y-3">
        <div className="flex justify-between items-center">
          <div>
            <h3 className="text-xs font-bold text-amber-300 uppercase tracking-wider flex items-center gap-1.5">
              <AppIcon icon="🧴" /> Protector Solar (Reaplicaciones)
            </h3>
            <p className="text-[10px] text-zinc-400 mt-0.5">
              Hoy llevas <strong className="text-amber-400">{sunscreenHistory.length}</strong> {sunscreenHistory.length === 1 ? 'aplicación' : 'aplicaciones'}
            </p>
          </div>

          <button
            onClick={handleAddSunscreen}
            className="bg-amber-500 hover:bg-amber-400 text-zinc-950 font-bold text-xs px-3 py-2 rounded-xl transition shadow-md shadow-amber-500/20 flex items-center gap-1"
          >
            <span>+</span> Reaplicar
          </button>
        </div>

        {/* Historial de Horas Registradas */}
        {sunscreenHistory.length > 0 && (
          <div className="flex flex-wrap gap-1.5 pt-2 border-t border-amber-500/20">
            {sunscreenHistory.map((item, index) => (
              <span 
                key={index}
                className="bg-zinc-800/80 border border-amber-500/30 text-amber-300 text-[10px] font-mono px-2.5 py-1 rounded-lg flex items-center gap-1"
              >
                <AppIcon icon="⏰" /> #{index + 1}: {item.time}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* RUTA NOCHE (PM) */}
      <div className="bg-zinc-800/40 border border-zinc-700/50 p-4 rounded-2xl space-y-3">
        <div className="flex justify-between items-center">
          <h3 className="text-xs font-bold text-indigo-300 uppercase tracking-wider flex items-center gap-1.5">
            <AppIcon icon="🌙" /> Rutina de Noche (PM)
          </h3>
          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${completedPM === 3 ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' : 'bg-zinc-700 text-zinc-300'}`}>
            {completedPM === 3 ? '✓ Completado' : `${completedPM}/3 Pasos`}
          </span>
        </div>

        <div className="space-y-2">
          {stepsPM.map((step, idx) => (
            <button
              key={step.id}
              onClick={() => toggleStepPM(idx)}
              className={`w-full text-left p-3 rounded-xl border transition flex items-start gap-3 ${
                step.done 
                  ? 'bg-purple-950/20 border-purple-500/40 text-zinc-200' 
                  : 'bg-zinc-800/70 border-zinc-700/60 text-zinc-400 hover:border-zinc-500'
              }`}
            >
              <div className={`mt-0.5 w-4 h-4 rounded-md flex items-center justify-center text-[10px] font-bold border ${
                step.done ? 'bg-purple-500 border-purple-400 text-white' : 'border-zinc-600'
              }`}>
                {step.done ? '✓' : idx + 1}
              </div>
              <div className="flex-1">
                <p className={`text-xs font-semibold ${step.done ? 'line-through text-zinc-300' : 'text-zinc-200'}`}>
                  {step.title}
                </p>
                <p className="text-[10px] text-zinc-400 mt-0.5">{step.desc}</p>
              </div>
            </button>
          ))}
        </div>
      </div>

    </div>
  );
};
import { AppIcon } from './AppIcon';
