import React, { useState, useEffect, useRef } from 'react';
import ReactDOM from 'react-dom';
import { BIBLIOTECA_EJERCICIOS } from '../data/ejerciciosData';
import { sound } from '../utils/audioAndNotifications';
import { db } from '../db/database';

interface Props {
  rutinaNombre: string;
  ejerciciosLista: { id: string; series: number; reps: string | number }[];
  modo: '15min' | 'completa';
  onClose: () => void;
  onCompletado: () => void;
}

const PLAYLIST_MUSICA = [
  { nombre: 'Lofi Energy 🌸', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3' },
  { nombre: 'Deep Focus ✨', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3' },
  { nombre: 'Power Beats 💪', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3' }
];

export const EntrenamientoPlayerModal: React.FC<Props> = ({
  rutinaNombre, ejerciciosLista, modo, onClose, onCompletado
}) => {
  const sesionGuardadaKey = 'yes_sesion_entrenamiento';
  const sesionPrevia = (() => {
    try {
      const data = localStorage.getItem(sesionGuardadaKey);
      if (data) return JSON.parse(data);
    } catch {}
    return null;
  })();

  const indiceValido = (sesionPrevia?.indice != null && sesionPrevia.indice < ejerciciosLista.length) 
    ? sesionPrevia.indice 
    : 0;

  const [indice, setIndice] = useState<number>(indiceValido);
  const [serie, setSerie] = useState<number>(sesionPrevia?.serie ?? 1);
  const [fase, setFase] = useState<'demostracion' | 'ejecutando' | 'descanso' | 'celebracion'>(sesionPrevia?.fase ?? 'demostracion');
  const [tiempo, setTiempo] = useState<number>(sesionPrevia?.tiempo ?? 0);
  const [tiempoTotalFase, setTiempoTotalFase] = useState<number>(sesionPrevia?.tiempoTotalFase ?? 30);
  const [pausado, setPausado] = useState<boolean>(false);
  
  const [musicaActiva, setMusicaActiva] = useState<boolean>(false);
  const [trackIndex, setTrackIndex] = useState<number>(0);
  const [volumen, setVolumen] = useState<number>(0.25); // 🔊 Deslizador de volumen funcional
  const [mostrarMenuMusica, setMostrarMenuMusica] = useState<boolean>(false);
  const [cambioSonado, setCambioSonado] = useState<boolean>(false);
  
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const itemActual = ejerciciosLista[indice] || ejerciciosLista[0];
  const ejercicio = BIBLIOTECA_EJERCICIOS[itemActual?.id] || Object.values(BIBLIOTECA_EJERCICIOS)[0];

  const siguienteItem = ejerciciosLista[indice + 1];
  const siguienteEjercicioNombre = siguienteItem ? BIBLIOTECA_EJERCICIOS[siguienteItem.id]?.nombre : '¡Último ejercicio!';

  const esUnilateral = typeof itemActual?.reps === 'string' && 
    (itemActual.reps.includes('c/lado') || itemActual.reps.includes('c/pierna'));

  useEffect(() => {
    if (audioRef.current) audioRef.current.volume = volumen;
  }, [volumen, trackIndex]);

  useEffect(() => {
    let wakeLock: any = null;
    const requestWakeLock = async () => {
      if ('wakeLock' in navigator) {
        try { wakeLock = await (navigator as any).wakeLock.request('screen'); } catch (err) {}
      }
    };
    requestWakeLock();
    return () => { if (wakeLock) wakeLock.release(); };
  }, []);

  useEffect(() => {
    if (fase !== 'celebracion') {
      const sesionActiva = { rutinaNombre, ejerciciosLista, modo, indice, serie, fase, tiempo, tiempoTotalFase };
      localStorage.setItem(sesionGuardadaKey, JSON.stringify(sesionActiva));
    }
  }, [indice, serie, fase, tiempo, tiempoTotalFase, rutinaNombre, modo, ejerciciosLista]);

  const limpiarSesionGuardada = () => {
    localStorage.removeItem(sesionGuardadaKey);
  };

  const finalizarSerie = () => {
    sound.playSetFinished(); 
    setFase('descanso');
    const desc = ejercicio?.descansoSegundos || 45;
    setTiempo(desc);
    setTiempoTotalFase(desc);
    setCambioSonado(false);
  };

  const empezarSerie = () => {
    sound.playRestFinished(); 
    setSerie((s: number) => s + 1);
    setFase('ejecutando');
    const duracion = ejercicio?.duracionEstimadaSegundos || 40;
    setTiempo(duracion);
    setTiempoTotalFase(duracion);
    setCambioSonado(false);
  };
  
  const irAlSiguiente = async () => {
    sound.playClick();
    if (indice < ejerciciosLista.length - 1) { 
      setIndice((prev: number) => prev + 1); 
      setSerie(1); 
      setFase('demostracion'); 
      setCambioSonado(false);
    } else {
      limpiarSesionGuardada();
      sound.playArpegioMagico();
      setFase('celebracion');
    }
  };

  const confirmarFinalizacion = async () => {
    sound.playClick();
    await db.entrenamientos.add({ 
      fecha: new Date().toISOString().split('T')[0], 
      rutinaNombre, modo, ejerciciosCount: ejerciciosLista.length 
    });
    onCompletado();
  };

  const irAlAnterior = () => {
    sound.playClick();
    if (indice > 0) { 
      setIndice((prev: number) => prev - 1); 
      setSerie(1); 
      setFase('demostracion'); 
      setCambioSonado(false);
    }
  };

  const mitadTiempo = Math.floor(tiempoTotalFase / 2);

  useEffect(() => {
    let timer: any;
    if (fase !== 'demostracion' && fase !== 'celebracion' && !pausado && tiempo > 0) {
      timer = setInterval(() => {
        setTiempo((t: number) => {
          const nuevoTiempo = t - 1;
          if (esUnilateral && fase === 'ejecutando' && nuevoTiempo === mitadTiempo && !cambioSonado) {
            sound.playSwitchSide();
            setCambioSonado(true);
          }
          return nuevoTiempo;
        });
      }, 1000);
    } else if (tiempo === 0 && fase !== 'demostracion' && fase !== 'celebracion') {
      if (fase === 'ejecutando') finalizarSerie();
      else if (fase === 'descanso') {
        if (serie < (itemActual?.series || 3)) empezarSerie();
        else irAlSiguiente();
      }
    }
    return () => clearInterval(timer);
  }, [fase, tiempo, pausado, serie, ejerciciosLista, indice, mitadTiempo, cambioSonado, esUnilateral, itemActual]);

  const bgColor = 'bg-[#121620]';
  const textColor = 'text-white';
  const radio = 42;
  const circunferencia = 2 * Math.PI * radio;
  const progreso = tiempoTotalFase > 0 ? tiempo / tiempoTotalFase : 0;
  const trazoOffset = circunferencia - progreso * circunferencia;
  const esSegundoLado = esUnilateral && fase === 'ejecutando' && tiempo <= mitadTiempo;
  const progresoGlobal = ((indice + 1) / ejerciciosLista.length) * 100;

  if (!itemActual || !ejercicio) return null;

  return ReactDOM.createPortal(
    <div className={`fixed inset-0 w-screen h-screen z-[9999999] ${bgColor} ${textColor} flex flex-col overflow-hidden animate-fadeIn font-sans select-none`}>
       
       {musicaActiva && <audio ref={audioRef} autoPlay loop src={PLAYLIST_MUSICA[trackIndex].url} />}

       {fase === 'celebracion' ? (
         <div className="flex-1 flex flex-col items-center justify-center p-6 text-center space-y-6 my-auto animate-fadeIn">
           <div className="w-24 h-24 rounded-full bg-pink-500/10 border-2 border-pink-500 flex items-center justify-center text-5xl animate-bounce shadow-xl shadow-pink-500/20">
             🏆
           </div>
           <div className="space-y-2">
             <span className="text-xs font-black uppercase text-pink-500 tracking-widest">¡Misión Cumplida!</span>
             <h1 className="text-2xl font-black">¡Entrenamiento Completado!</h1>
             <p className="text-xs text-zinc-400 max-w-xs mx-auto">
               Completaste con éxito tu sesión de <b>{rutinaNombre}</b>. ¡Excelente trabajo hoy!
             </p>
           </div>
           <button
             onClick={confirmarFinalizacion}
             className="w-full max-w-sm py-4 bg-pink-500 hover:bg-pink-600 text-white font-black rounded-2xl text-xs shadow-xl shadow-pink-500/30 transition"
           >
             FINALIZAR Y GUARDAR PROGRESO 🌸
           </button>
         </div>
       ) : (
         <>
           <div className="w-full bg-zinc-800 h-1 shrink-0 overflow-hidden">
             <div className="bg-pink-500 h-full transition-all duration-500 ease-out" style={{ width: `${progresoGlobal}%` }} />
           </div>

           <div className="px-5 py-3 flex justify-between items-center shrink-0">
             <button onClick={() => { sound.playClick(); onClose(); }} className="text-zinc-400 hover:text-white text-base">
               ✕
             </button>
             <div className="text-center">
               <h2 className="text-xs font-bold tracking-wide">{ejercicio.nombre}</h2>
               <div className="inline-block mt-1 px-3 py-0.5 rounded-full bg-zinc-800 text-[10px] font-semibold text-zinc-300">
                 Serie {serie} / {itemActual.series}
               </div>
             </div>
             <button 
               onClick={() => { sound.playClick(); setMostrarMenuMusica(!mostrarMenuMusica); }} 
               className={`text-sm p-1.5 rounded-full ${musicaActiva ? 'text-pink-500 bg-pink-500/10' : 'text-zinc-400 bg-zinc-800/60'}`}
             >
               🎵
             </button>

             {/* Menú Flotante de Música Completo (Sonidos ambientales + Volumen + Enlace YouTube Music) */}
             {mostrarMenuMusica && (
               <div className="absolute right-5 top-12 w-56 p-3 bg-zinc-900 border border-zinc-800 rounded-2xl shadow-2xl z-50 text-xs space-y-3 text-white">
                 <div className="flex justify-between items-center font-bold border-b border-zinc-800 pb-1.5">
                   <span>Música & Sonidos</span>
                   <button onClick={() => setMusicaActiva(!musicaActiva)} className="text-pink-500 underline text-[10px]">
                     {musicaActiva ? 'Apagar' : 'Prender'}
                   </button>
                 </div>
                 
                 <div className="space-y-1">
                   <span className="text-[10px] text-zinc-400 font-semibold block">Ambientes integrados:</span>
                   {PLAYLIST_MUSICA.map((p, idx) => (
                     <button
                       key={idx}
                       onClick={() => { setTrackIndex(idx); setMusicaActiva(true); }}
                       className={`w-full text-left px-2 py-1 rounded-lg text-[11px] truncate ${trackIndex === idx && musicaActiva ? 'bg-pink-500/20 text-pink-400 font-bold' : 'hover:bg-zinc-800 text-zinc-300'}`}
                     >
                       {p.nombre}
                     </button>
                   ))}
                 </div>

                 {/* Control de Volumen Funcional */}
                 <div className="space-y-1 pt-1 border-t border-zinc-800">
                   <div className="flex justify-between text-[10px] text-zinc-400">
                     <span>Volumen</span>
                     <span>{Math.round(volumen * 100)}%</span>
                   </div>
                   <input 
                     type="range" 
                     min="0" 
                     max="1" 
                     step="0.05" 
                     value={volumen} 
                     onChange={(e) => setVolumen(parseFloat(e.target.value))}
                     className="w-full accent-pink-500 cursor-pointer"
                   />
                 </div>

                 {/* 🎵 Enlace Directo a YouTube Music */}
                 <div className="pt-1 border-t border-zinc-800">
                   <a
                     href="https://music.youtube.com"
                     target="_blank"
                     rel="noopener noreferrer"
                     className="w-full py-2 bg-red-600/20 hover:bg-red-600/30 text-red-400 rounded-xl font-bold flex items-center justify-center gap-1.5 text-[10px] transition border border-red-500/30"
                   >
                     <span>🎵 Abrir YouTube Music ↗</span>
                   </a>
                 </div>
               </div>
             )}
           </div>

           <div className="px-4 shrink-0">
             <div className="w-full h-36 sm:h-44 rounded-2xl overflow-hidden bg-zinc-900 shadow-md">
               <iframe className="w-full h-full border-0" src={`https://www.youtube.com/embed/${ejercicio.youtubeVideoId?.split('&')[0]}?start=${ejercicio.startTime || 0}`} />
             </div>
           </div>

           <div className="flex-1 flex flex-col items-center justify-around px-4 py-2 text-center overflow-y-auto">
             {fase === 'demostracion' ? (
               <div className="w-full max-w-sm space-y-2.5 my-auto py-1">
                 <div className="p-3 bg-zinc-900/90 border border-zinc-800 rounded-2xl text-left text-xs space-y-2 shadow-inner">
                   <div className="flex justify-between items-center border-b border-zinc-800 pb-1.5">
                     <span className="text-[10px] font-black uppercase text-pink-500">Meta: {itemActual.reps}</span>
                     {ejercicio.respiracion && <span className="text-[10px] text-zinc-400">🌬️ {ejercicio.respiracion}</span>}
                   </div>

                   <div className="space-y-1">
                     <span className="text-[10px] font-bold text-zinc-400 uppercase">Instrucciones:</span>
                     {ejercicio.instrucciones?.map((paso, i) => (
                       <p key={i} className="text-xs text-zinc-200">• {paso}</p>
                     ))}
                   </div>

                   {ejercicio.erroresComunes && ejercicio.erroresComunes.length > 0 && (
                     <div className="space-y-0.5 pt-1">
                       <span className="text-[10px] font-bold text-red-400 uppercase">Evita esto:</span>
                       <p className="text-[11px] text-red-300">✕ {ejercicio.erroresComunes[0]}</p>
                     </div>
                   )}

                   {ejercicio.sustitucion && (
                     <div className="text-[10px] text-pink-400 bg-pink-500/10 px-2.5 py-1.5 rounded-xl border border-pink-500/20 flex items-center gap-1.5 mt-1">
                       <span>💡 Alternativa:</span>
                       <span className="font-bold">{ejercicio.sustitucion}</span>
                     </div>
                   )}
                 </div>

                 <button 
                   onClick={() => { 
                     sound.playClick(); 
                     setFase('ejecutando'); 
                     setTiempo(ejercicio.duracionEstimadaSegundos);
                     setTiempoTotalFase(ejercicio.duracionEstimadaSegundos);
                     setCambioSonado(false);
                   }} 
                   className="w-full py-3.5 bg-pink-500 hover:bg-pink-600 text-white font-black rounded-2xl text-xs tracking-wider shadow-lg shadow-pink-500/20"
                 >
                   COMENZAR EJERCICIO
                 </button>
               </div>
             ) : (
               <div className="flex flex-col items-center justify-center w-full space-y-3 my-auto">
                 
                 {ejercicio.sustitucion && (
                   <div className="text-[10px] text-pink-400 bg-zinc-900 border border-zinc-800 px-3 py-1 rounded-full shadow">
                     Alternativa: <b>{ejercicio.sustitucion}</b>
                   </div>
                 )}

                 {esUnilateral && fase === 'ejecutando' && (
                   <div className={`px-4 py-1 rounded-full text-xs font-black uppercase tracking-wider animate-bounce ${
                     esSegundoLado ? 'bg-rose-500 text-white shadow-lg shadow-rose-500/30' : 'bg-pink-500/20 text-pink-400 border border-pink-500/40'
                   }`}>
                     {esSegundoLado ? '🔄 ¡Cambia de lado / pierna!' : '▶ Primer lado'}
                   </div>
                 )}

                 <div className="relative w-36 h-36 flex items-center justify-center">
                   <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
                     <circle cx="50" cy="50" r={radio} className="stroke-zinc-800" strokeWidth="6" fill="transparent" />
                     <circle cx="50" cy="50" r={radio} className={fase === 'descanso' ? 'stroke-zinc-400' : (esSegundoLado ? 'stroke-rose-500' : 'stroke-pink-500')} strokeWidth="6" strokeLinecap="round" fill="transparent" style={{ strokeDasharray: circunferencia, strokeDashoffset: trazoOffset, transition: 'stroke-dashoffset 1s linear' }} />
                   </svg>
                   <div className="absolute flex flex-col items-center px-2">
                     <span className={`text-xl font-black ${fase === 'descanso' ? 'text-zinc-300' : (esSegundoLado ? 'text-rose-500' : 'text-pink-500')}`}>
                       {fase === 'descanso' ? `${tiempo}s` : itemActual.reps}
                     </span>
                     <span className="text-[9px] font-bold text-zinc-400 uppercase tracking-wider mt-0.5">
                       {fase === 'descanso' ? 'descanso' : (esUnilateral ? 'por lado' : 'repeticiones')}
                     </span>
                   </div>
                 </div>

                 <div className="flex items-center justify-between w-full max-w-xs px-4">
                   <button onClick={irAlAnterior} className="flex flex-col items-center text-zinc-400 hover:text-white transition">
                     <div className="w-12 h-12 rounded-full bg-zinc-900 border border-zinc-800 flex items-center justify-center shadow">⏮</div>
                     <span className="text-[10px] mt-1">Anterior</span>
                   </button>

                   <button onClick={irAlSiguiente} className="flex flex-col items-center text-zinc-400 hover:text-white transition">
                     <div className="w-12 h-12 rounded-full bg-zinc-900 border border-zinc-800 flex items-center justify-center shadow">⏭</div>
                     <span className="text-[10px] mt-1">Siguiente</span>
                   </button>
                 </div>

                 <div className="w-full max-w-xs bg-zinc-900 border border-zinc-800 rounded-2xl p-2 flex items-center justify-around shadow-lg">
                   <button 
                     onClick={() => { sound.playClick(); setPausado(!pausado); }} 
                     className="flex items-center gap-2 text-xs font-semibold text-zinc-300 hover:text-white px-3 py-1"
                   >
                     <span>{pausado ? '▶' : '⏸'}</span>
                     <span>{pausado ? 'Reanudar' : 'Pausar'}</span>
                   </button>
                   <div className="w-[1px] h-5 bg-zinc-800"></div>
                   <button 
                     onClick={finalizarSerie} 
                     className="flex items-center gap-2 text-xs font-semibold text-zinc-300 hover:text-white px-3 py-1"
                   >
                     <span>✓</span>
                     <span>Finalizar serie</span>
                   </button>
                 </div>
               </div>
             )}
           </div>

           <div className="w-full bg-pink-500 text-white py-3.5 px-4 text-center shrink-0 shadow-lg">
             <div className="text-xs font-black uppercase tracking-wider">
               {fase === 'descanso' ? `Descanso: ${tiempo}s` : `Serie ${serie} / ${itemActual.series} — Meta: ${itemActual.reps}`}
             </div>
             <div className="text-[11px] font-medium opacity-90 mt-0.5">
               Próximo: {siguienteEjercicioNombre}
             </div>
           </div>
         </>
       )}
    </div>,
    document.body
  );
};