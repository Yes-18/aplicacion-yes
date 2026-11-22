import React from 'react';
import { AppIcon } from './AppIcon';

interface ConfirmDeleteModalProps {
  isOpen: boolean;
  titulo?: string;
  mensaje?: string;
  onConfirm: () => void;
  onCancel: () => void;
}

export const ConfirmDeleteModal: React.FC<ConfirmDeleteModalProps> = ({
  isOpen,
  titulo = "¿Eliminar este registro?",
  mensaje = "Esta acción no se puede deshacer. Se actualizarán tus totales e historial inmediatamente.",
  onConfirm,
  onCancel
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-3 sm:p-4">
      <div className="bg-zinc-900 border border-red-500/30 p-5 sm:p-6 rounded-3xl w-full max-w-sm space-y-4 text-center shadow-2xl animate-fadeIn">
        <div className="w-12 h-12 bg-red-500/20 text-red-400 rounded-full flex items-center justify-center mx-auto text-xl border border-red-500/30">
          <AppIcon icon="🗑️" />
        </div>
        <h3 className="text-base font-bold text-zinc-100">{titulo}</h3>
        <p className="text-xs text-zinc-400 leading-relaxed">{mensaje}</p>

        <div className="grid grid-cols-2 gap-2 pt-2">
          <button
            type="button"
            onClick={onCancel}
            className="py-2.5 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 font-bold rounded-xl text-xs transition"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="py-2.5 bg-red-600 hover:bg-red-500 text-white font-bold rounded-xl text-xs shadow-lg shadow-red-600/20 transition"
          >
            Sí, eliminar <AppIcon icon="🗑️" />
          </button>
        </div>
      </div>
    </div>
  );
};