import React, { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, eliminarRegistroMiEspacio, type CheckInMiEspacio } from '../db/database';
import { generarResumenContexto, abrirChatGPT } from '../services/chatgptService';
import { getLocalDateISO } from '../utils/date';
import { useTheme } from '../context/useTheme';
import { BackHomeButton } from './BackHomeButton';
import { AppIcon } from './AppIcon';

export const MiEspacio: React.FC<{ onVolver: () => void }> = ({ onVolver }) => {
  const { tema } = useTheme();

  const [subVista, setSubVista] = useState<'checkin' | 'pixels'>('checkin');

  // Estados del Check-in
  const [animo, setAnimo] = useState<number>(3);
  const [energia, setEnergia] = useState<number>(3);
  const [estres, setEstres] = useState<number>(3);
  const [sueno, setSueno] = useState<number>(3);
  
  // Emociones seleccionadas
  const [emocionesElegidas, setEmocionesElegidas] = useState<string[]>([]);
  const [notaReflexion, setNotaReflexion] = useState<string>('');

  // Lista de emociones predefinidas
  const emocionesDisponibles = [
    '✨ Paz / Calma', '💖 Gratitud', '🔥 Motivada', '😊 Alegría', 
    '⚡ Entusiasmo', '😴 Cansancio', '🌧️ Tristeza', '🌋 Sobrecarga', 
    '💭 Ansiedad', 'Inseguridad', '🔕 Aislamiento', '🎯 Enfocada'
  ];

  // Estado del flujo "Estoy comparándome"
  const [mostrarComparacion, setMostrarComparacion] = useState<boolean>(false);
  const [conQue, setConQue] = useState<string>('');
  const [emocionesCompSel, setEmocionesCompSel] = useState<string[]>([]);
  const [notaDetalleComp, setNotaDetalleComp] = useState<string>('');

  // Feedback y Guardado
  const [guardado, setGuardado] = useState<boolean>(false);
  const [copiado, setCopiado] = useState<boolean>(false);
  const [ultimoRegistro, setUltimoRegistro] = useState<CheckInMiEspacio | null>(null);
  const historial = useLiveQuery(
    () => db.miEspacio.orderBy('timestamp').reverse().toArray(),
    [],
  ) ?? [];

  // Estado para Modal de Confirmación de Borrado Estilizado 🗑️
  const [idParaBorrar, setIdParaBorrar] = useState<number | null>(null);

  // Píxel seleccionado en el mapa
  const [pixelSeleccionado, setPixelSeleccionado] = useState<CheckInMiEspacio | null>(null);

  const opcionesConQue = [
    'Una persona', 'Redes sociales', 'Mi versión ideal',
    'Universidad / carrera', 'Una relación', 'Mi apariencia', 'Otra situación'
  ];

  const coloresAnimo: Record<number, { bgLight: string; bgDark: string; emoji: string }> = {
    1: { bgLight: 'bg-red-300', bgDark: 'bg-red-500/80', emoji: '😞' },
    2: { bgLight: 'bg-orange-300', bgDark: 'bg-orange-500/80', emoji: '😕' },
    3: { bgLight: 'bg-amber-300', bgDark: 'bg-amber-500/80', emoji: '😐' },
    4: { bgLight: 'bg-purple-300', bgDark: 'bg-purple-500/80', emoji: '🙂' },
    5: { bgLight: 'bg-pink-300', bgDark: 'bg-pink-500/80', emoji: '😊' },
  };

  const toggleEmocionChip = (emocion: string) => {
    if (emocionesElegidas.includes(emocion)) {
      setEmocionesElegidas(emocionesElegidas.filter(e => e !== emocion));
    } else {
      setEmocionesElegidas([...emocionesElegidas, emocion]);
    }
  };

  const toggleEmocionCompChip = (emocion: string) => {
    if (emocionesCompSel.includes(emocion)) {
      setEmocionesCompSel(emocionesCompSel.filter(e => e !== emocion));
    } else {
      setEmocionesCompSel([...emocionesCompSel, emocion]);
    }
  };

  const guardarCheckIn = async () => {
    const hoyISO = getLocalDateISO();
    
    const nuevoRegistro: CheckInMiEspacio = {
      fecha: hoyISO,
      timestamp: Date.now(),
      animo,
      energia,
      estres,
      sueno,
      emocionesPrincipales: emocionesElegidas,
      notaReflexion: notaReflexion.trim() || undefined,
      comparacion: mostrarComparacion && conQue ? {
        conQue,
        emociones: emocionesCompSel,
        notaDetalle: notaDetalleComp.trim()
      } : undefined
    };

    const id = await db.miEspacio.add(nuevoRegistro);
    nuevoRegistro.id = id;
    
    setUltimoRegistro(nuevoRegistro);
    setGuardado(true);
  };

  const handleCopiarContexto = () => {
    if (!ultimoRegistro) return;
    const textoContexto = generarResumenContexto(ultimoRegistro);
    navigator.clipboard.writeText(textoContexto);
    setCopiado(true);
    setTimeout(() => setCopiado(false), 3000);
  };

  const confirmarBorrado = async () => {
    if (idParaBorrar !== null) {
      await eliminarRegistroMiEspacio(idParaBorrar);
      setIdParaBorrar(null);
    }
  };

  // Datos para el Año en Píxeles
  const hoyActual = new Date();
  const anioActual = hoyActual.getFullYear();
  const mesesNombres = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];

  const obtenerRegistroDia = (mesIdx: number, diaNum: number) => {
    const mesStr = String(mesIdx + 1).padStart(2, '0');
    const diaStr = String(diaNum).padStart(2, '0');
    const fechaBuscada = `${anioActual}-${mesStr}-${diaStr}`;
    return historial.find(item => item.fecha === fechaBuscada);
  };

  return (
    <div className="w-full max-w-4xl mx-auto space-y-5 font-sans pb-28">
      
      {/* Encabezado Calmado */}
      <div className={`p-4 sm:p-5 rounded-3xl border shadow-sm transition-all ${
        tema === 'light'
          ? 'bg-gradient-to-br from-pink-50 via-purple-50 to-white border-pink-200'
          : 'bg-gradient-to-br from-purple-950/40 to-pink-950/30 border-pink-500/20'
      }`}>
        <div className="flex flex-wrap justify-between items-center gap-3">
          <div className="flex items-center gap-2.5">
            <BackHomeButton onClick={onVolver} />
            <div>
              <h1 className="text-lg sm:text-xl font-bold flex items-center gap-2">
                <span>Mi espacio</span> <AppIcon icon="🌷" />
              </h1>
              <p className={`text-xs mt-0.5 ${tema === 'light' ? 'text-zinc-500' : 'text-zinc-400'}`}>
                ¿Cómo estás realmente hoy?
              </p>
            </div>
          </div>

          <div className="flex max-w-full bg-zinc-900/10 p-1 rounded-2xl border border-pink-200/40 text-xs font-semibold">
            <button
              onClick={() => setSubVista('checkin')}
              className={`px-3 py-1.5 rounded-xl transition ${
                subVista === 'checkin'
                  ? 'bg-pink-500 text-white shadow-sm'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              Check-in
            </button>
            <button
              onClick={() => setSubVista('pixels')}
              className={`px-3 py-1.5 rounded-xl transition flex items-center gap-1.5 ${
                subVista === 'pixels'
                  ? 'bg-purple-600 text-white shadow-sm'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              <AppIcon icon="📅" className="text-xs" /> Píxeles
            </button>
          </div>
        </div>
      </div>

      {/* VISTA 1: CHECK-IN DIARIO */}
      {subVista === 'checkin' && (
        <>
          {!guardado ? (
            <div className={`p-5 rounded-3xl border space-y-5 shadow-sm ${
              tema === 'light' ? 'bg-white border-pink-100' : 'bg-zinc-900/80 border-zinc-800'
            }`}>
              
              {/* Escalas Rápidas */}
              <div className="grid grid-cols-2 gap-3">
                <div className={`p-3 rounded-2xl border ${tema === 'light' ? 'bg-pink-50/50 border-pink-100' : 'bg-zinc-950/50 border-zinc-800'}`}>
                  <label className="text-[11px] text-zinc-400 font-medium block mb-2">Estado de Ánimo</label>
                  <div className="flex justify-between text-lg">
                    {['😞', '😕', '😐', '🙂', '😊'].map((val, idx) => (
                      <button 
                        key={idx}
                        type="button"
                        onClick={() => setAnimo(idx + 1)}
                        className={`p-1 rounded-xl transition ${animo === idx + 1 ? 'scale-125 border border-pink-400 bg-pink-500/20' : 'opacity-50'}`}
                      >
                        {val}
                      </button>
                    ))}
                  </div>
                </div>

                <div className={`p-3 rounded-2xl border ${tema === 'light' ? 'bg-pink-50/50 border-pink-100' : 'bg-zinc-950/50 border-zinc-800'}`}>
                  <label className="text-[11px] text-zinc-400 font-medium block mb-2">Energía (1-5)</label>
                  <div className="flex justify-between">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <button 
                        key={n}
                        type="button"
                        onClick={() => setEnergia(n)}
                        className={`w-7 h-7 rounded-xl font-bold text-xs transition ${energia === n ? 'bg-amber-500/30 border border-amber-400 text-amber-500' : 'bg-zinc-800/40 text-zinc-500'}`}
                      >
                        {n}⚡
                      </button>
                    ))}
                  </div>
                </div>

                <div className={`p-3 rounded-2xl border ${tema === 'light' ? 'bg-pink-50/50 border-pink-100' : 'bg-zinc-950/50 border-zinc-800'}`}>
                  <label className="text-[11px] text-zinc-400 font-medium block mb-2">Estrés (1-5)</label>
                  <div className="flex justify-between">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <button 
                        key={n}
                        type="button"
                        onClick={() => setEstres(n)}
                        className={`w-7 h-7 rounded-xl font-bold text-xs transition ${estres === n ? 'bg-purple-500/30 border border-purple-400 text-purple-400' : 'bg-zinc-800/40 text-zinc-500'}`}
                      >
                        {n}
                      </button>
                    ))}
                  </div>
                </div>

                <div className={`p-3 rounded-2xl border ${tema === 'light' ? 'bg-pink-50/50 border-pink-100' : 'bg-zinc-950/50 border-zinc-800'}`}>
                  <label className="text-[11px] text-zinc-400 font-medium block mb-2">Sueño (1-5)</label>
                  <div className="flex justify-between">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <button 
                        key={n}
                        type="button"
                        onClick={() => setSueno(n)}
                        className={`w-7 h-7 rounded-xl font-bold text-xs transition ${sueno === n ? 'bg-blue-500/30 border border-blue-400 text-blue-400' : 'bg-zinc-800/40 text-zinc-500'}`}
                      >
                        {n}🌙
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Chips de Emociones */}
              <div className="space-y-2">
                <label className="text-xs text-zinc-400 font-medium block">
                  ¿Qué emociones sientes en este momento? (Selecciona las que apliquen)
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {emocionesDisponibles.map((emocion) => {
                    const sel = emocionesElegidas.includes(emocion);
                    return (
                      <button
                        key={emocion}
                        type="button"
                        onClick={() => toggleEmocionChip(emocion)}
                        className={`text-[11px] px-3 py-1.5 rounded-xl border font-medium transition ${
                          sel 
                            ? 'bg-pink-500/20 border-pink-500 text-pink-300 scale-105 shadow-sm'
                            : 'bg-zinc-950/40 border-zinc-800 text-zinc-400 hover:text-zinc-200'
                        }`}
                      >
                        {emocion}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Nota Opcional */}
              <div>
                <label className="text-xs text-zinc-400 block mb-1">Nota o reflexión libre</label>
                <textarea
                  value={notaReflexion}
                  onChange={(e) => setNotaReflexion(e.target.value)}
                  placeholder="Escribe lo que tienes en mente..."
                  className={`w-full border rounded-2xl p-3 text-xs focus:outline-none resize-none h-20 ${
                    tema === 'light'
                      ? 'bg-pink-50/30 border-pink-100 text-zinc-700 focus:border-pink-300'
                      : 'bg-zinc-950/60 border-zinc-800 text-zinc-200 focus:border-pink-500/50'
                  }`}
                />
              </div>

              {/* Estoy Comparándome */}
              <div className="border-t border-zinc-800/40 pt-3">
                <button
                  type="button"
                  onClick={() => setMostrarComparacion(!mostrarComparacion)}
                  className={`w-full py-2.5 px-4 rounded-2xl border text-xs font-semibold flex items-center justify-between transition ${
                    tema === 'light'
                      ? 'bg-purple-50 border-purple-200 text-purple-700'
                      : 'bg-purple-900/20 border-purple-500/30 text-purple-200'
                  }`}
                >
                  <span className="flex items-center gap-2">💭 <span>Estoy comparándome</span></span>
                  <span>{mostrarComparacion ? '▲' : '▼'}</span>
                </button>

                {mostrarComparacion && (
                  <div className="mt-3 p-4 rounded-2xl border space-y-3 bg-purple-950/20 border-purple-500/20 animate-fadeIn">
                    <div>
                      <p className="text-[11px] text-purple-300 font-medium mb-1.5">¿Con qué me estoy comparando?</p>
                      <div className="flex flex-wrap gap-1.5">
                        {opcionesConQue.map((opt) => (
                          <button
                            key={opt}
                            type="button"
                            onClick={() => setConQue(opt)}
                            className={`text-[10px] px-2.5 py-1 rounded-xl border transition ${conQue === opt ? 'bg-purple-600 text-white border-purple-400' : 'bg-zinc-900/80 text-zinc-400 border-zinc-800'}`}
                          >
                            {opt}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <p className="text-[11px] text-purple-300 font-medium mb-1.5">¿Cómo me está haciendo sentir?</p>
                      <div className="flex flex-wrap gap-1.5">
                        {['Tristeza', 'Inseguridad', 'Frustración', 'Ansiedad', 'Envidia', 'Insuficiencia'].map((emocion) => (
                          <button
                            key={emocion}
                            type="button"
                            onClick={() => toggleEmocionCompChip(emocion)}
                            className={`text-[10px] px-2.5 py-1 rounded-xl border transition ${emocionesCompSel.includes(emocion) ? 'bg-pink-600 text-white border-pink-400' : 'bg-zinc-900/80 text-zinc-400 border-zinc-800'}`}
                          >
                            {emocion}
                          </button>
                        ))}
                      </div>
                    </div>

                    <textarea
                      value={notaDetalleComp}
                      onChange={(e) => setNotaDetalleComp(e.target.value)}
                      placeholder="Detalla qué viste o pensaste..."
                      className="w-full bg-zinc-900 border border-zinc-800 rounded-xl p-2.5 text-xs text-zinc-200 focus:outline-none resize-none h-16"
                    />
                  </div>
                )}
              </div>

              {/* Botón Guardar */}
              <button
                type="button"
                onClick={guardarCheckIn}
                className="w-full py-3 bg-gradient-to-r from-pink-500 to-purple-600 text-white font-bold rounded-2xl shadow-md transition text-xs"
              >
                Guardar reflexión de hoy 🌸
              </button>
            </div>
          ) : (
            /* Confirmación y Conexión con ChatGPT */
            <div className={`p-5 rounded-3xl border space-y-4 text-center shadow-sm ${
              tema === 'light' ? 'bg-white border-pink-100' : 'bg-zinc-900/90 border-pink-500/30'
            }`}>
              <div className="w-10 h-10 bg-pink-500/20 rounded-full flex items-center justify-center mx-auto text-pink-400 text-xl">
                ✓
              </div>
              <h2 className="text-base font-bold">Tu registro fue guardado con éxito</h2>

              <div className="p-3 bg-zinc-950/60 rounded-2xl border border-zinc-800 text-left space-y-1">
                <p className="text-[10px] font-semibold text-pink-400 uppercase tracking-wider">
                  Resumen preparado para ChatGPT
                </p>
                <p className="text-[11px] text-zinc-300 italic leading-relaxed">
                  «Ánimo: {ultimoRegistro?.animo}/5 • Energía: {ultimoRegistro?.energia}/5 • Estrés: {ultimoRegistro?.estres}/5
                  {ultimoRegistro?.emocionesPrincipales && ultimoRegistro.emocionesPrincipales.length > 0 && ` • Emociones: ${ultimoRegistro.emocionesPrincipales.join(', ')}`}
                  {ultimoRegistro?.comparacion && ` • Comparación: ${ultimoRegistro.comparacion.conQue}`}»
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-1">
                <button
                  type="button"
                  onClick={handleCopiarContexto}
                  className="py-2.5 bg-zinc-800 text-zinc-200 text-xs font-bold rounded-xl transition"
                >
                  📋 {copiado ? '¡Copiado!' : 'Copiar texto'}
                </button>

                <button
                  type="button"
                  onClick={abrirChatGPT}
                  className="py-2.5 bg-emerald-600 text-white text-xs font-bold rounded-xl transition"
                >
                  💬 Ir a ChatGPT
                </button>
              </div>

              <button
                type="button"
                onClick={() => setGuardado(false)}
                className="text-[11px] text-zinc-500 underline hover:text-zinc-300 block mx-auto"
              >
                Hacer otro registro o modificar
              </button>
            </div>
          )}

          {/* Historial de Reflexiones con Emociones */}
          <div className={`p-5 rounded-3xl border space-y-3 ${
            tema === 'light' ? 'bg-white border-pink-100' : 'bg-zinc-900/60 border-zinc-800'
          }`}>
            <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-400 flex items-center gap-1.5">
              <span>📖</span> Historial de reflexiones
            </h3>

            {historial.length === 0 ? (
              <p className="text-xs text-zinc-500 italic py-2">No hay registros guardados aún.</p>
            ) : (
              <div className="space-y-2 max-h-52 overflow-y-auto pr-1">
                {historial.map((item) => (
                  <div key={item.id} className="p-3 bg-zinc-950/70 rounded-2xl border border-zinc-800/80 text-xs flex justify-between items-start gap-2">
                    <div className="space-y-1 flex-1">
                      <div className="flex justify-between items-center text-zinc-400">
                        <span>{item.fecha}</span>
                        <span className="text-pink-400 font-semibold">Ánimo: {item.animo}/5</span>
                      </div>

                      {item.emocionesPrincipales && item.emocionesPrincipales.length > 0 && (
                        <div className="flex flex-wrap gap-1 pt-0.5">
                          {item.emocionesPrincipales.map((e) => (
                            <span key={e} className="text-[9px] bg-pink-950/60 text-pink-300 px-2 py-0.5 rounded-md border border-pink-500/20">
                              {e}
                            </span>
                          ))}
                        </div>
                      )}

                      {item.notaReflexion && <p className="text-zinc-300 italic">"{item.notaReflexion}"</p>}
                    </div>

                    {item.id && (
                      <button 
                        type="button"
                        onClick={() => setIdParaBorrar(item.id!)} 
                        className="text-zinc-500 hover:text-red-400 p-1 transition" 
                        title="Borrar registro"
                      >
                        🗑️
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}

      {/* MODAL DE CONFIRMACIÓN DE BORRADO DE REGISTRO EMOCIONAL 🗑️ */}
      {idParaBorrar !== null && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-zinc-900 border border-red-500/30 p-6 rounded-3xl w-full max-w-xs space-y-4 text-center shadow-2xl animate-fadeIn">
            <div className="w-12 h-12 bg-red-500/20 text-red-400 rounded-full flex items-center justify-center mx-auto text-xl border border-red-500/30">
              🗑️
            </div>
            <h3 className="text-base font-bold text-zinc-100">¿Eliminar esta reflexión?</h3>
            <p className="text-xs text-zinc-400">
              Se eliminará este registro de tu espacio y se actualizará tu mapa de píxeles.
            </p>

            <div className="grid grid-cols-2 gap-2 pt-2">
              <button
                type="button"
                onClick={() => setIdParaBorrar(null)}
                className="py-2.5 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 font-bold rounded-xl text-xs transition"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={confirmarBorrado}
                className="py-2.5 bg-red-600 hover:bg-red-500 text-white font-bold rounded-xl text-xs shadow-lg shadow-red-600/20 transition"
              >
                Sí, eliminar 🗑️
              </button>
            </div>
          </div>
        </div>
      )}

      {/* VISTA 2: AÑO EN PÍXELES 📆 */}
      {subVista === 'pixels' && (
        <div className={`p-5 rounded-3xl border space-y-4 shadow-sm ${
          tema === 'light' ? 'bg-white border-pink-100' : 'bg-zinc-900/80 border-zinc-800'
        }`}>
          <div className="flex justify-between items-center">
            <h2 className="text-xs font-bold uppercase tracking-wider text-purple-400">
              Año en Píxeles — {anioActual}
            </h2>
            <span className="text-[10px] text-zinc-500">365 Días</span>
          </div>

          <div className="flex justify-around items-center bg-zinc-950/40 p-2 rounded-2xl border border-zinc-800 text-[10px] text-zinc-400">
            {[1, 2, 3, 4, 5].map((val) => {
              const col = coloresAnimo[val];
              return (
                <div key={val} className="flex items-center gap-1">
                  <span className={`w-3 h-3 rounded-md ${tema === 'light' ? col.bgLight : col.bgDark}`} />
                  <span>{col.emoji}</span>
                </div>
              );
            })}
          </div>

          <div className="space-y-2 pt-1 max-h-72 overflow-y-auto pr-1">
            {mesesNombres.map((mesNom, mesIdx) => {
              const diasEnEsteMes = new Date(anioActual, mesIdx + 1, 0).getDate();
              const diasArray = Array.from({ length: diasEnEsteMes }, (_, i) => i + 1);

              return (
                <div key={mesNom} className="space-y-1">
                  <span className="text-[10px] font-bold text-zinc-400">{mesNom}</span>
                  <div className="flex flex-wrap gap-1 sm:gap-1.5">
                    {diasArray.map((dia) => {
                      const reg = obtenerRegistroDia(mesIdx, dia);
                      const col = reg ? coloresAnimo[reg.animo] : null;

                      return (
                        <button
                          key={dia}
                          type="button"
                          onClick={() => reg && setPixelSeleccionado(reg)}
                          className={`w-4 h-4 sm:w-5 sm:h-5 rounded-sm transition-all border ${
                            reg
                              ? (tema === 'light' ? col?.bgLight : col?.bgDark) + ' border-transparent scale-105 hover:scale-125'
                              : 'bg-zinc-950/40 border-zinc-800/60'
                          }`}
                        />
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>

          {pixelSeleccionado ? (
            <div className="p-3 bg-zinc-950 rounded-2xl border border-purple-500/30 text-xs space-y-1.5 animate-fadeIn">
              <div className="flex justify-between items-center">
                <span className="font-bold text-pink-300">{pixelSeleccionado.fecha}</span>
                <span className="text-[10px] bg-purple-950 text-purple-300 px-2 py-0.5 rounded-md">
                  Ánimo: {pixelSeleccionado.animo}/5 {coloresAnimo[pixelSeleccionado.animo].emoji}
                </span>
              </div>

              {pixelSeleccionado.emocionesPrincipales && pixelSeleccionado.emocionesPrincipales.length > 0 && (
                <div className="flex flex-wrap gap-1">
                  {pixelSeleccionado.emocionesPrincipales.map(e => (
                    <span key={e} className="text-[10px] bg-zinc-900 border border-zinc-800 text-zinc-300 px-2 py-0.5 rounded-md">
                      {e}
                    </span>
                  ))}
                </div>
              )}

              {pixelSeleccionado.notaReflexion && (
                <p className="text-[11px] text-zinc-400 italic">"{pixelSeleccionado.notaReflexion}"</p>
              )}
            </div>
          ) : (
            <p className="text-[10px] text-zinc-500 italic text-center">Toca un píxel de color para ver sus emociones registradas.</p>
          )}
        </div>
      )}

    </div>
  );
};