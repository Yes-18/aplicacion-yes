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
    { id: 'persona_relacion', icono: '👤', etiqueta: 'Persona', area: 'relaciones_persona' },
    { id: 'recuerdo_relacion', icono: '📷', etiqueta: 'Recuerdo', area: 'relaciones_recuerdo' },
    { id: 'reflexion_relacion', icono: '💬', etiqueta: 'Reflexión', area: 'relaciones_reflexion' },
  ];

  const handleSeleccionar = (area: string) => {
    onClose();
    onNavigateArea(area);
  };

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-3 sm:p-4">
      <div className="bg-zinc-900 border border-pink-500/30 p-4 sm:p-6 rounded-3xl w-full max-w-sm space-y-4 animate-fadeIn shadow-2xl">
        <div className="flex justify-between items-center">
          <h3 className="text-sm sm:text-base font-bold text-pink-400">¿Qué quieres registrar? ＋</h3>
          <button type="button" onClick={onClose} className="text-zinc-500 hover:text-zinc-300 text-xl font-bold w-7 h-7 flex items-center justify-center">×</button>
        </div>

        <div className="grid grid-cols-2 gap-2 sm:gap-2.5 text-xs sm:text-sm">
          {opciones.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => handleSeleccionar(opt.area)}
              className="p-3 bg-zinc-950 border border-zinc-800 hover:border-pink-500/50 rounded-2xl text-left font-semibold text-zinc-200 transition hover:scale-105 active:scale-95 flex items-center gap-2"
            >
              <AppIcon icon={opt.icono} className="text-base sm:text-lg" /> 
              <span className="truncate">{opt.etiqueta}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};