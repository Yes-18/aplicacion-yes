import React, { useState, useEffect } from 'react';
import { db, type BloqueDisponibilidad } from '../db/database';
import { useTheme } from '../context/ThemeContext';

export const DisponibilidadView: React.FC<{ onVolver: () => void }> = ({ onVolver }) => {
  const { tema } = useTheme();
  const [diaSel, setDiaSel] = useState<number>(1); // 1 = Lunes
  const [bloques, setBloques] = useState<BloqueDisponibilidad[]>([]);

  // Formulario nuevo bloque
  const [etiqueta, setEtiqueta] = useState<string>('');
  const [horaInicio, setHoraInicio] = useState<string>('08:00');
  const [horaFin, setHoraFin] = useState<string>('14:00');
  const [esOcupado, setEsOcupado] = useState<boolean>(true);

  const diasSemana = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];

  useEffect(() => {
    cargarBloques();
  }, [diaSel]);

  const cargarBloques = async () => {
    try {
      const lista = await db.disponibilidad.where('diaSemana').equals(diaSel).toArray();
      setBloques(lista);
    } catch (e) {
      console.error(e);
    }
  };

  const guardarBloque = async () => {
    if (!etiqueta.trim()) return;
    await db.disponibilidad.add({
      diaSemana: diaSel,
      etiqueta: etiqueta.trim(),
      horaInicio,
      horaFin,
      esOcupado
    });

    setEtiqueta('');
    await cargarBloques();
  };

  const eliminarBloque = async (id: number) => {
    await db.disponibilidad.delete(id);
    await cargarBloques();
  };

  return (
    <div className="max-w-md mx-auto space-y-5 font-sans pb-28 animate-fadeIn">
      
      {/* Header */}
      <div className={`p-5 rounded-3xl border shadow-sm ${
        tema === 'light' ? 'bg-white border-pink-100' : 'bg-zinc-900 border-zinc-800'
      }`}>
        <button type="button" onClick={onVolver} className="text-xs text-pink-500 font-bold mb-1 block hover:underline">
          ‹ Volver al Inicio
        </button>
        <h1 className="text-lg font-bold">Configuración de Disponibilidad ⏰</h1>
        <p className="text-xs text-zinc-400 mt-1 leading-relaxed">
          Define tus horarios ocupados (🔴 Actividades Fijas) para que la app organice tus tareas sin empalmarse.
        </p>
      </div>

      {/* Selector de Día */}
      <div className="flex overflow-x-auto gap-1.5 pb-1">
        {diasSemana.map((d, idx) => (
          <button
            key={d}
            type="button"
            onClick={() => setDiaSel(idx)}
            className={`px-3 py-2 rounded-2xl text-xs font-bold whitespace-nowrap transition ${
              diaSel === idx 
                ? 'bg-pink-500 text-white shadow-sm'
                : 'bg-zinc-900/60 text-zinc-400 border border-zinc-800'
            }`}
          >
            {d}
          </button>
        ))}
      </div>

      {/* Bloques Configurados */}
      <div className={`p-5 rounded-3xl border space-y-3 ${
        tema === 'light' ? 'bg-white border-pink-100' : 'bg-zinc-900/80 border-zinc-800'
      }`}>
        <h2 className="text-xs font-bold uppercase tracking-wider text-pink-500">
          Bloques del {diasSemana[diaSel]}
        </h2>

        {bloques.length === 0 ? (
          <p className="text-xs text-zinc-500 italic py-2">Sin horarios fijos asignados a este día.</p>
        ) : (
          <div className="space-y-2">
            {bloques.map((b) => (
              <div key={b.id} className="p-3 bg-zinc-950/60 rounded-2xl border border-zinc-800 flex justify-between items-center text-xs">
                <div className="flex items-center gap-2">
                  <span className={`w-2.5 h-2.5 rounded-full ${b.esOcupado ? 'bg-red-500' : 'bg-emerald-500'}`} />
                  <div>
                    <span className="font-bold text-zinc-200 block">{b.etiqueta}</span>
                    <span className="text-[10px] text-zinc-400">{b.horaInicio} – {b.horaFin} hs ({b.esOcupado ? 'Ocupado' : 'Disponible'})</span>
                  </div>
                </div>

                <button type="button" onClick={() => b.id && eliminarBloque(b.id)} className="text-zinc-500 hover:text-red-400 p-1">
                  🗑️
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Agregar Horario Fijo */}
        <div className="pt-3 border-t border-zinc-800 space-y-3">
          <span className="text-xs font-bold text-zinc-300 block">+ Agregar Bloque Horario</span>
          
          <input
            type="text"
            value={etiqueta}
            onChange={(e) => setEtiqueta(e.target.value)}
            placeholder="Ej. Universidad, Clases, Trabajo..."
            className="w-full bg-zinc-950 border border-zinc-800 rounded-xl p-2.5 text-xs text-zinc-200 focus:outline-none focus:border-pink-500"
          />

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-[10px] text-zinc-400 block mb-1">Hora Inicio</label>
              <input
                type="time"
                value={horaInicio}
                onChange={(e) => setHoraInicio(e.target.value)}
                className="w-full bg-zinc-950 border border-zinc-800 rounded-xl p-2 text-xs text-zinc-200"
              />
            </div>
            <div>
              <label className="text-[10px] text-zinc-400 block mb-1">Hora Fin</label>
              <input
                type="time"
                value={horaFin}
                onChange={(e) => setHoraFin(e.target.value)}
                className="w-full bg-zinc-950 border border-zinc-800 rounded-xl p-2 text-xs text-zinc-200"
              />
            </div>
          </div>

          <div className="flex items-center gap-2 pt-1">
            <input
              type="checkbox"
              id="ocupadoCheck"
              checked={esOcupado}
              onChange={(e) => setEsOcupado(e.target.checked)}
              className="accent-pink-500 rounded w-4 h-4"
            />
            <label htmlFor="ocupadoCheck" className="text-xs text-zinc-300 cursor-pointer">Es un horario ocupado / no disponible</label>
          </div>

          <button
            type="button"
            onClick={guardarBloque}
            className="w-full py-2.5 bg-pink-600 hover:bg-pink-500 text-white font-bold rounded-xl text-xs shadow-md transition"
          >
            Guardar Bloque
          </button>
        </div>
      </div>

    </div>
  );
};