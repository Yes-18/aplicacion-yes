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

  const [listaActiva, setListaActiva] = useState<{ id: string; series: number; reps: string | number }[]>(() => {
    if (sesionPrevia?.ejerciciosLista) return sesionPrevia.ejerciciosLista;
    return ejerciciosLista;
  });

  const indiceValido = (sesionPrevia?.indice != null && sesionPrevia.indice < listaActiva.length) 
    ? sesionPrevia.indice 
    : 0;

  const [indice, setIndice] = useState<number>(indiceValido);
  const [serie, setSerie] = useState<number>(sesionPrevia?.serie ?? 1);
  
  // Fases ampliadas para el flujo de calentamiento personalizado
  const [fase, setFase] = useState<'calentamiento_opcion' | 'caminadora_timer' | 'transicion_movilidad' | 'demostracion' | 'ejecutando' | 'descanso' | 'celebracion'>(
    sesionPrevia?.fase ?? 'calentamiento_opcion'
  );

  const [tiempo, setTiempo] = useState<number>(sesionPrevia?.tiempo ?? 0);
  const [tiempoTotalFase, setTiempoTotalFase] = useState<number>(sesionPrevia?.tiempoTotalFase ?? 30);
  const [pausado, setPausado] = useState<boolean>(false);
  
  // Temporizador específico para la caminadora (5 minutos = 300 segundos)
  const [tiempoCaminadora, setTiempoCaminadora] = useState<number>(300);
  const [caminadoraPausada, setCaminadoraPausada] = useState<boolean>(false);

  const [musicaActiva, setMusicaActiva] = useState<boolean>(false);
  const [trackIndex, setTrackIndex] = useState<number>(0);
  const [volumen, setVolumen] = useState<number>(0.25);
  const [mostrarMenuMusica, setMostrarMenuMusica] = useState<boolean>(false);
  const [cambioSonado, setCambioSonado] = useState<boolean>(false);
  
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const itemActual = listaActiva[indice] || listaActiva[0];
  const ejercicio = BIBLIOTECA_EJERCICIOS[itemActual?.id] || Object.values(BIBLIOTECA_EJERCICIOS)[0];

  const siguienteItem = listaActiva[indice + 1];
  const siguienteEjercicioNombre = siguienteItem ? BIBLIOTECA_EJERCICIOS[siguienteItem.id]?.nombre : '¡Último ejercicio!';

  const esUnilateral = typeof itemActual?.reps === 'string' && 
    (itemActual.reps.includes('c/lado') || itemActual.reps.includes('c/pierna'));

  // 🎯 CALENTAMIENTO ESPECÍFICO SEGÚN EL DÍA DE LA RUTINA
  const obtenerMovilidadCalentamientoPorDia = () => {
    const nombre = rutinaNombre.toLowerCase();

    if (nombre.includes('lunes') || (nombre.includes('glúteos') && nombre.includes('piernas') && !nombre.includes('variación'))) {
      return [
        { id: 'circulos_cadera_pie', series: 1, reps: '10 por lado' },
        { id: 'balanceo_pierna', series: 1, reps: '10 por pierna' },
        { id: 'sentadilla', series: 1, reps: '10 reps' },
        { id: 'puente_gluteo', series: 1, reps: '10 reps' }
      ];
    } else if (nombre.includes('martes') || nombre.includes('core')) {
      return [
        { id: 'circulos_hombros', series: 1, reps: '10 adelante + 10 atrás' },
        { id: 'gato_vaca', series: 1, reps: '8 reps' },
        { id: 'rotacion_toracica', series: 1, reps: '5 por lado' },
        { id: 'bird_dog', series: 1, reps: '5 por lado' }
      ];
    } else if (nombre.includes('miércoles') || nombre.includes('variación')) {
      return [
        { id: 'circulos_cadera_pie', series: 1, reps: '10 por lado' },
        { id: 'balanceo_lateral', series: 1, reps: '10 por pierna' },
        { id: 'sentadilla_sumo', series: 1, reps: '10 reps' },
        { id: 'puente_gluteo', series: 1, reps: '10 reps' }
      ];
    } else if (nombre.includes('jueves') || nombre.includes('espalda') || nombre.includes('brazos')) {
      return [
        { id: 'circulos_hombros', series: 1, reps: '10 adelante + 10 atrás' },
        { id: 'circulos_brazos', series: 1, reps: '10 adelante + 10 atrás' },
        { id: 'apertura_dinamica_pecho', series: 1, reps: '10 reps' },
        { id: 'rotacion_toracica', series: 1, reps: '5 por lado' },
        { id: 'wall_angels', series: 1, reps: '8 reps' }
      ];
    } else if (nombre.includes('viernes')) {
      return [
        { id: 'circulos_cadera_pie', series: 1, reps: '10 por lado' },
        { id: 'balanceo_pierna', series: 1, reps: '10 por pierna' },
        { id: 'gato_vaca', series: 1, reps: '8 reps' },
        { id: 'puente_gluteo', series: 1, reps: '10 reps' },
        { id: 'dead_bug', series: 1, reps: '5 por lado' }
      ];
    } else {
      // Calentamiento base por defecto
      return [
        { id: 'circulos_hombros', series: 1, reps: '10 reps' },
        { id: 'gato_vaca', series: 1, reps: '8 reps' }
      ];
    }
  };

  const iniciarMovilidadYRutina = () => {
    sound.playArpegioMagico();
    const movilidadEspecifica = obtenerMovilidadCalentamientoPorDia();
    const listaCompleta = [...movilidadEspecifica, ...ejerciciosLista];
    setListaActiva(listaCompleta);
    setIndice(0);
    setSerie(1);
    setFase('demostracion');
  };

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

  // Efecto para la cuenta regresiva de la Caminadora (5 min)
  useEffect(() => {
    let timer: any;
    if (fase === 'caminadora_timer' && !caminadoraPausada && tiempoCaminadora > 0) {
      timer = setInterval(() => {
        setTiempoCaminadora(prev => prev - 1);
      }, 1000);
    } else if (tiempoCaminadora === 0 && fase === 'caminadora_timer') {
      sound.playArpegioMagico();
      setFase('transicion_movilidad');
    }
    return () => clearInterval(timer);
  }, [fase, caminadoraPausada, tiempoCaminadora]);

  useEffect(() => {
    if (fase !== 'celebracion' && fase !== 'calentamiento_opcion' && fase !== 'caminadora_timer' && fase !== 'transicion_movilidad') {
      const sesionActiva = { rutinaNombre, ejerciciosLista: listaActiva, modo, indice, serie, fase, tiempo, tiempoTotalFase };
      localStorage.setItem(sesionGuardadaKey, JSON.stringify(sesionActiva));
    }
  }, [indice, serie, fase, tiempo, tiempoTotalFase, rutinaNombre, modo, listaActiva]);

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
    if (indice < listaActiva.length - 1) { 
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
    const fasesActivas = ['demostracion', 'celebracion', 'calentamiento_opcion', 'caminadora_timer', 'transicion_movilidad'];
    if (!fasesActivas.includes(fase) && !pausado && tiempo > 0) {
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
    } else if (tiempo === 0 && !fasesActivas.includes(fase)) {
      if (fase === 'ejecutando') finalizarSerie();
      else if (fase === 'descanso') {
        if (serie < (itemActual?.series || 3)) empezarSerie();
        else irAlSiguiente();
      }
    }
    return () => clearInterval(timer);
  }, [fase, tiempo, pausado, serie, listaActiva, indice, mitadTiempo, cambioSonado, esUnilateral, itemActual]);

  const formatTiempoCaminadora = (segundos: number) => {
    const m = Math.floor(segundos / 60);
    const s = segundos % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const bgColor = 'bg-[#121620]';
  const textColor = 'text-white';
  const radio = 42;
  const circunferencia = 2 * Math.PI * radio;
  const progreso = tiempoTotalFase > 0 ? tiempo / tiempoTotalFase : 0;
  const trazoOffset = circunferencia - progreso * circunferencia;
  const esSegundoLado = esUnilateral && fase === 'ejecutando' && tiempo <= mitadTiempo;
  const progresoGlobal = ((indice + 1) / listaActiva.length) * 100;

  if (!itemActual || !ejercicio) return null;

  return ReactDOM.createPortal(
    <div className={`fixed inset-0 w-screen h-screen z-[9999999] ${bgColor} ${textColor} flex flex-col overflow-hidden animate-fadeIn font-sans select-none`}>
       
       {musicaActiva && <audio ref={audioRef} autoPlay loop src={PLAYLIST_MUSICA[trackIndex].url} />}

       {/* ========================================================= */}
       {/* FASE 1: PREGUNTA DE CALENTAMIENTO                         */}
       {/* ========================================================= */}
       {fase === 'calentamiento_opcion' ? (
         <div className="flex-1 flex flex-col items-center justify-center p-6 text-center space-y-6 my-auto animate-fadeIn">
           <span className="text-4xl">🌸</span>
           <div className="space-y-2">
             <h2 className="text-xl font-black">¿Cómo quieres calentar hoy?</h2>
             <p className="text-xs text-zinc-400 max-w-xs mx-auto">
               Prepara tu cuerpo antes de iniciar <b>{rutinaNombre}</b> para evitar lesiones.
             </p>
           </div>

           <div className="w-full max-w-sm space-y-3">
             <button
               onClick={() => { sound.playClick(); setFase('caminadora_timer'); }}
               className="w-full p-4 rounded-2xl bg-zinc-900 border border-zinc-800 hover:border-pink-500 text-left transition flex justify-between items-center group"
             >
               <div>
                 <span className="text-xs font-black block text-pink-500">🚶 Con caminadora</span>
                 <span className="text-[11px] text-zinc-400">5 min de caminata suave + movilidad</span>
               </div>
               <span className="text-pink-500 font-bold text-xs group-hover:translate-x-1 transition">Elegir ›</span>
             </button>

             <button
               onClick={iniciarMovilidadYRutina}
               className="w-full p-4 rounded-2xl bg-zinc-900 border border-zinc-800 hover:border-pink-500 text-left transition flex justify-between items-center group"
             >
               <div>
                 <span className="text-xs font-black block text-pink-500">🏠 Sin caminadora</span>
                 <span className="text-[11px] text-zinc-400">Movilidad articular específica del día</span>
               </div>
               <span className="text-pink-500 font-bold text-xs group-hover:translate-x-1 transition">Elegir ›</span>
             </button>
           </div>
         </div>
       ) : fase === 'caminadora_timer' ? (
         /* ========================================================= */
         /* FASE 2: TEMPORIZADOR DE CAMINADORA (05:00)               */
         /* ========================================================= */
         <div className="flex-1 flex flex-col items-center justify-center p-6 text-center space-y-6 my-auto animate-fadeIn">
           <div>
             <span className="text-[10px] font-black uppercase text-pink-500 tracking-widest">Fase de Calentamiento</span>
             <h2 className="text-2xl font-black mt-1">🚶 Caminadora</h2>
             <p className="text-xs text-zinc-400 mt-1">Mantén un ritmo constante y suave.</p>
           </div>

           <div className="py-10 px-12 bg-zinc-900 border border-zinc-800 rounded-3xl shadow-xl">
             <span className="text-5xl font-black text-pink-500 tracking-widest">{formatTiempoCaminadora(tiempoCaminadora)}</span>
           </div>

           <div className="w-full max-w-sm grid grid-cols-2 gap-3">
             <button
               onClick={() => setCaminadoraPausada(!caminadoraPausada)}
               className="py-3.5 bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-200 font-black rounded-2xl text-xs transition"
             >
               {caminadoraPausada ? '▶ Reanudar' : '⏸ Pausar'}
             </button>
             <button
               onClick={() => {
                 sound.playArpegioMagico();
                 setFase('transicion_movilidad');
               }}
               className="py-3.5 bg-pink-500 hover:bg-pink-600 text-white font-black rounded-2xl text-xs shadow-lg shadow-pink-500/20 transition"
             >
               Saltar / Terminar ›
             </button>
           </div>
         </div>
       ) : fase === 'transicion_movilidad' ? (
         /* ========================================================= */
         /* FASE 3: MENSAJE ANTES DE MOSTRAR MOVILIDAD ESPECÍFICA     */
         /* ========================================================= */
         <div className="flex-1 flex flex-col items-center justify-center p-6 text-center space-y-6 my-auto animate-fadeIn">
           <div className="w-20 h-20 rounded-full bg-pink-500/10 border-2 border-pink-500 flex items-center justify-center text-4xl animate-bounce shadow-xl">
             ✨
           </div>
           <div className="space-y-2">
             <span className="text-xs font-black uppercase text-pink-500 tracking-widest">Caminadora Finalizada</span>
             <h2 className="text-xl font-black">Ahora prepara tu cuerpo para la rutina</h2>
             <p className="text-xs text-zinc-400 max-w-xs mx-auto">
               A continuación realizaremos los movimientos específicos para {rutinaNombre}.
             </p>
           </div>
           <button
             onClick={iniciarMovilidadYRutina}
             className="w-full max-w-sm py-4 bg-pink-500 hover:bg-pink-600 text-white font-black rounded-2xl text-xs shadow-xl shadow-pink-500/30 transition"
           >
             COMENZAR MOVILIDAD ›
           </button>
         </div>
       ) : fase === 'celebracion' ? (
         /* ========================================================= */
         /* FASE 4: CELEBRACIÓN Y FIN                                 */
         /* ========================================================= */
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
         /* ========================================================= */
         /* FASE 5: REPRODUCTOR DE EJERCICIOS Y MOVILIDAD             */
         /* ========================================================= */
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

             {/* Menú Flotante de Música Completo */}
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