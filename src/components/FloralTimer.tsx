import React, { useState } from 'react';
import { getCurrentTimestamp } from '../utils/date';
import { AppIcon } from './AppIcon';

interface SavedSession {
  exerciseName: string;
  currentSet: number;
  timeLeft: number;
  timestamp: number;
}

export const FloralTimer: React.FC = () => {
  const [timeLeft, setTimeLeft] = useState<number>(1800); // 30 mins
  const [activeExercise, setActiveExercise] = useState<string>("Retracción Escapular y Postura");
  const [hasInterruptedSession, setHasInterruptedSession] = useState<boolean>(() => {
    const saved = localStorage.getItem('yes_active_workout');
    if (saved) {
      try {
        const parsed = JSON.parse(saved) as SavedSession;
        return getCurrentTimestamp() - parsed.timestamp < 12 * 60 * 60 * 1000;
      } catch {
        localStorage.removeItem('yes_active_workout');
      }
    }
    return false;
  });

  const handleResume = () => {
    const saved = localStorage.getItem('yes_active_workout');
    if (saved) {
      const parsed: SavedSession = JSON.parse(saved);
      setActiveExercise(parsed.exerciseName);
      setTimeLeft(parsed.timeLeft);
      setHasInterruptedSession(false);
    }
  };

  const handleDiscard = () => {
    localStorage.removeItem('yes_active_workout');
    setHasInterruptedSession(false);
  };

  return (
    <div className="bg-zinc-900 border border-zinc-800 rounded-3xl p-4 sm:p-6 text-white w-full max-w-lg mx-auto shadow-2xl">
      {hasInterruptedSession && (
        <div className="mb-6 p-4 bg-pink-500/10 border border-pink-500/30 rounded-2xl flex flex-col gap-3">
          <div className="flex items-center gap-2">
            <AppIcon icon="🌸" className="text-xl" />
            <div>
              <p className="text-xs font-bold text-pink-400">¿Deseas reanudar tu entrenamiento?</p>
              <p className="text-[11px] text-zinc-400">Tienes un progreso guardado de hoy.</p>
            </div>
          </div>
          <div className="flex gap-2">
            <button 
              onClick={handleResume}
              className="flex-1 bg-pink-600 hover:bg-pink-500 text-white text-xs font-semibold py-2 rounded-xl transition"
            >
              Reanudar
            </button>
            <button 
              onClick={handleDiscard}
              className="flex-1 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-xs font-semibold py-2 rounded-xl transition"
            >
              Guardar y Salir
            </button>
          </div>
        </div>
      )}

      <h3 className="text-lg font-bold mb-1">{activeExercise}</h3>
      <p className="text-xs text-zinc-400 mb-4">Tiempo restante: {Math.floor(timeLeft / 60)} min</p>
    </div>
  );
};