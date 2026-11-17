import React from 'react';
import { AppIcon } from './AppIcon';

interface QuickRegisterModalProps {
  isOpen: boolean;
  onClose: () => void;
  onNavigateArea: (area: string) => void;
}

export const QuickRegisterModal: React.FC<QuickRegisterModalProps> = ({ isOpen, onClose, onNavigateArea }) => {
  if (!isOpen) return null;

  const opciones = [
    { id: 'gasto', icono: '💰', etiqueta: 'Gasto', area: 'finanzas' },
    { id: 'emocional', icono: '😊', etiqueta: 'Estado Emocional', area: 'espacio' },
    { id: 'agua', icono: '💧', etiqueta: 'Agua', area: 'progreso' },
    { id: 'mi_dia', icono: '📅', etiqueta: 'Mi Día', area: 'mi_dia' },
    { id: 'ingles', icono: '🇬🇧', etiqueta: 'Inglés', area: 'carrera' },
    { id: 'estudio', icono: '💻', etiqueta: 'Estudio', area: 'carrera' },
    { id: 'ejercicio', icono: '🏋️', etiqueta: 'Ejercicio', area: 'salud' },
    { id: 'skincare', icono: '🧴', etiqueta: 'Skincare', area: 'estilo' },
    { id: 'comida', icono: '🍎', etiqueta: 'Comida', area: 'cuerpo_salud' },
    { id: 'nota', icono: '📝', etiqueta: 'Nota', area: 'espacio' },
  ];

  const handleSeleccionar = (area: string) => {
    onClose();
    onNavigateArea(area);
  };

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-zinc-900 border border-pink-500/30 p-5 rounded-3xl w-full max-w-xs space-y-4 animate-fadeIn shadow-2xl">
        <div className="flex justify-between items-center">
          <h3 className="text-sm font-bold text-pink-400">¿Qué quieres registrar? ＋</h3>
          <button type="button" onClick={onClose} className="text-zinc-500 hover:text-zinc-300 text-lg font-bold">×</button>
        </div>

        <div className="grid grid-cols-2 gap-2 text-xs">
          {opciones.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => handleSeleccionar(opt.area)}
              className="p-3 bg-zinc-950 border border-zinc-800 hover:border-pink-500/50 rounded-2xl text-left font-semibold text-zinc-200 transition hover:scale-105"
            >
              <AppIcon icon={opt.icono} className="mr-1" /> {opt.etiqueta}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};