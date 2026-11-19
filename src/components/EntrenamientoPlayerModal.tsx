import React, { useState, useEffect, useRef } from 'react';
import ReactDOM from 'react-dom';
import { BIBLIOTECA_EJERCICIOS } from '../data/ejerciciosData';
import { sound } from '../utils/audioAndNotifications';
import { getLocalDateISO } from '../utils/date';
import { db } from '../db/database';
import { useTheme } from '../context/useTheme';
import { AppIcon } from './AppIcon';

interface Props {
  rutinaNombre: string;
  ejerciciosLista: { id: string; series: number; reps: string | number }[];
  modo: '15min' | 'completa';
  onClose: () => void;
  onCompletado: () => void;
}

interface SavedWorkoutSession {
  ejerciciosLista?: { id: string; series: number; reps: string | number }[];
  calentamientoCount?: number;
  indice?: number;
  serie?: number;
  fase?: 'calentamiento_opcion' | 'caminadora_timer' | 'transicion_movilidad' | 'ejecutando' | 'descanso' | 'celebracion';
  tiempo?: number;
  tiempoTotalFase?: number;
}

interface ScreenWakeLock {
  request(type: 'screen'): Promise<{ release: () => Promise<void> }>;
}

const PLAYLIST_MUSICA = [
  { nombre: 'Lofi Energy 🌸', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3' },
  { nombre: 'Deep Focus ✨', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3' },
  { nombre: 'Power Beats 💪', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3' }
];

export const EntrenamientoPlayerModal: React.FC<Props> = ({
  rutinaNombre, ejerciciosLista, modo, onClose, onCompletado
}) => {
  const { tema } = useTheme();

  const sesionGuardadaKey = 'yes_sesion_entrenamiento';
  const sesionPrevia: SavedWorkoutSession | null = (() => {
    try {
      const data = localStorage.getItem(sesionGuardadaKey);
      if (data) return JSON.parse(data);
    } catch {
      return null;
    }
    return null;
  })();

  const [calentamientoCount, setCalentamientoCount] = useState<number>(sesionPrevia?.calentamientoCount ?? 0);

  const [listaActiva, setListaActiva] = useState<{ id: string; series: number; reps: string | number }[]>(() => {
    if (sesionPrevia?.ejerciciosLista) return sesionPrevia.ejerciciosLista;
    return ejerciciosLista;
  });

  const indiceValido = (sesionPrevia?.indice != null && sesionPrevia.indice < listaActiva.length) 
    ? sesionPrevia.indice 
    : 0;

  const [indice, setIndice] = useState<number>(indiceValido);
  const [serie, setSerie] = useState<number>(sesionPrevia?.serie ?? 1);
  
  // Fases del reproductor
  const [fase, setFase] = useState<'calentamiento_opcion' | 'caminadora_timer' | 'transicion_movilidad' | 'ejecutando' | 'descanso' | 'celebracion'>(
    sesionPrevia?.fase ?? 'calentamiento_opcion'
  );

  const [tiempo, setTiempo] = useState<number>(sesionPrevia?.tiempo ?? 0);
  const [tiempoTotalFase, setTiempoTotalFase] = useState<number>(sesionPrevia?.tiempoTotalFase ?? 30);
  const [pausado, setPausado] = useState<boolean>(false);
  
  // Temporizador de caminadora (5 minutos = 300 segundos)
  const [tiempoCaminadora, setTiempoCaminadora] = useState<number>(300);
  const [caminadoraPausada, setCaminadoraPausada] = useState<boolean>(false);

  // Control de audio y música
  const [musicaActiva, setMusicaActiva] = useState<boolean>(false);
  const [trackIndex, setTrackIndex] = useState<number>(0);
  const [volumen, setVolumen] = useState<number>(0.25);
  const [mostrarMenuMusica, setMostrarMenuMusica] = useState<boolean>(false);
  const [mostrarMenuVolver, setMostrarMenuVolver] = useState<boolean>(false);
  const [cambioSonado, setCambioSonado] = useState<boolean>(false);
  
  // Estado para silenciar o escuchar el video de YouTube
  const [videoSilenciado, setVideoSilenciado] = useState<boolean>(false);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const itemActual = listaActiva[indice] || listaActiva[0];
  const ejercicio = BIBLIOTECA_EJERCICIOS[itemActual?.id] || Object.values(BIBLIOTECA_EJERCICIOS)[0];

  const siguienteItem = listaActiva[indice + 1];
  const siguienteEjercicio = siguienteItem ? BIBLIOTECA_EJERCICIOS[siguienteItem.id] : null;

  const repsStr = String(itemActual?.reps || '').toLowerCase();
  const esUnilateral = 
    repsStr.includes('c/lado') || 
    repsStr.includes('c/pierna') || 
    repsStr.includes('por lado') || 
    repsStr.includes('por pierna');

  const esCalentamientoActual = indice < calentamientoCount;

  // 🎯 Calentamiento específico según el día de la rutina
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
      return [
        { id: 'circulos_hombros', series: 1, reps: '10 reps' },
        { id: 'gato_vaca', series: 1, reps: '8 reps' }
      ];
    }
  };

  const iniciarMovilidadYRutina = () => {
    sound.playArpegioMagico();
    const movilidadEspecifica = obtenerMovilidadCalentamientoPorDia();
    setCalentamientoCount(movilidadEspecifica.length);
    const listaCompleta = [...movilidadEspecifica, ...ejerciciosLista];
    setListaActiva(listaCompleta);
    setIndice(0);
    setSerie(1);
    setFase('ejecutando');
    const duracion = BIBLIOTECA_EJERCICIOS[listaCompleta[0].id]?.duracionEstimadaSegundos || 40;
    setTiempo(duracion);
    setTiempoTotalFase(duracion);
  };

  useEffect(() => {
    if (audioRef.current) audioRef.current.volume = volumen;
  }, [volumen, trackIndex]);

  useEffect(() => {
    let wakeLock: { release: () => Promise<void> } | undefined;
    const requestWakeLock = async () => {
      const screenWakeLock = (navigator as Navigator & { wakeLock?: ScreenWakeLock }).wakeLock;
      if (screenWakeLock) {
        try {
          wakeLock = await screenWakeLock.request('screen');
        } catch {
          wakeLock = undefined;
        }
      }
    };
    requestWakeLock();
    return () => { void wakeLock?.release(); };
  }, []);

  // Timer de caminadora
  useEffect(() => {
    let timer: ReturnType<typeof setInterval> | undefined;
    let transitionTimer: ReturnType<typeof setTimeout> | undefined;
    if (fase === 'caminadora_timer' && !caminadoraPausada && tiempoCaminadora > 0) {
      timer = setInterval(() => {
        setTiempoCaminadora(prev => prev - 1);
      }, 1000);
    } else if (tiempoCaminadora === 0 && fase === 'caminadora_timer') {
      transitionTimer = setTimeout(() => {
        sound.playArpegioMagico();
        setFase('transicion_movilidad');
      }, 0);
    }
    return () => {
      if (timer) clearInterval(timer);
      if (transitionTimer) clearTimeout(transitionTimer);
    };
  }, [fase, caminadoraPausada, tiempoCaminadora]);

  useEffect(() => {
    if (fase !== 'celebracion' && fase !== 'calentamiento_opcion' && fase !== 'caminadora_timer' && fase !== 'transicion_movilidad') {
      const sesionActiva = { rutinaNombre, ejerciciosLista: listaActiva, modo, indice, serie, fase, tiempo, tiempoTotalFase, calentamientoCount };
      localStorage.setItem(sesionGuardadaKey, JSON.stringify(sesionActiva));
    }
  }, [indice, serie, fase, tiempo, tiempoTotalFase, rutinaNombre, modo, listaActiva, calentamientoCount]);

  const limpiarRespaldo = () => {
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
      const nuevoIndice = indice + 1;
      setIndice(nuevoIndice); 
      setSerie(1); 
      setFase('ejecutando'); 
      const duracion = BIBLIOTECA_EJERCICIOS[listaActiva[nuevoIndice].id]?.duracionEstimadaSegundos || 40;
      setTiempo(duracion);
      setTiempoTotalFase(duracion);
      setCambioSonado(false);
    } else {
      limpiarRespaldo();
      sound.playArpegioMagico();
      setFase('celebracion');
    }
  };

  const saltarDescanso = () => {
    sound.playClick();
    if (serie < (itemActual?.series || 3)) {
      empezarSerie();
    } else {
      irAlSiguiente();
    }
  };

  const repetirSerieActual = () => {
    sound.playClick();
    setFase('ejecutando');
    const duracion = ejercicio?.duracionEstimadaSegundos || 40;
    setTiempo(duracion);
    setTiempoTotalFase(duracion);
    setCambioSonado(false);
  };

  const reiniciarEjercicioActual = () => {
    sound.playClick();
    setSerie(1);
    setFase('ejecutando');
    const duracion = ejercicio?.duracionEstimadaSegundos || 40;
    setTiempo(duracion);
    setTiempoTotalFase(duracion);
    setCambioSonado(false);
  };

  const confirmarFinalizacion = async () => {
    sound.playClick();
    await db.entrenamientos.add({ 
      fecha: getLocalDateISO(),
      rutinaNombre, modo, ejerciciosCount: ejerciciosLista.length 
    });
    onCompletado();
  };

  const irAlAnterior = () => {
    sound.playClick();
    if (indice > 0) { 
      const nuevoIndice = indice - 1;
      setIndice(nuevoIndice); 
      setSerie(1); 
      setFase('ejecutando'); 
      const duracion = BIBLIOTECA_EJERCICIOS[listaActiva[nuevoIndice].id]?.duracionEstimadaSegundos || 40;
      setTiempo(duracion);
      setTiempoTotalFase(duracion);
      setCambioSonado(false);
    }
  };

  const mitadTiempo = Math.floor(tiempoTotalFase / 2);

  // Reloj principal automático
  useEffect(() => {
    let timer: ReturnType<typeof setInterval> | undefined;
    let transitionTimer: ReturnType<typeof setTimeout> | undefined;
    const fasesInactivas = ['celebracion', 'calentamiento_opcion', 'caminadora_timer', 'transicion_movilidad'];
    if (!fasesInactivas.includes(fase) && !pausado && tiempo > 0) {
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
    } else if (tiempo === 0 && !fasesInactivas.includes(fase)) {
      transitionTimer = setTimeout(() => {
        if (fase === 'ejecutando') {
          sound.playSetFinished();
          const descanso = ejercicio?.descansoSegundos || 45;
          setFase('descanso');
          setTiempo(descanso);
          setTiempoTotalFase(descanso);
          setCambioSonado(false);
        } else if (fase === 'descanso') {
          if (serie < (itemActual?.series || 3)) {
            sound.playRestFinished();
            setSerie(current => current + 1);
            setFase('ejecutando');
            const duracion = ejercicio?.duracionEstimadaSegundos || 40;
            setTiempo(duracion);
            setTiempoTotalFase(duracion);
            setCambioSonado(false);
          } else if (indice < listaActiva.length - 1) {
            sound.playClick();
            const siguienteIndice = indice + 1;
            const duracion = BIBLIOTECA_EJERCICIOS[listaActiva[siguienteIndice].id]?.duracionEstimadaSegundos || 40;
            setIndice(siguienteIndice);
            setSerie(1);
            setFase('ejecutando');
            setTiempo(duracion);
            setTiempoTotalFase(duracion);
            setCambioSonado(false);
          } else {
            limpiarRespaldo();
            sound.playArpegioMagico();
            setFase('celebracion');
          }
        }
      }, 0);
    }
    return () => {
      if (timer) clearInterval(timer);
      if (transitionTimer) clearTimeout(transitionTimer);
    };
  }, [fase, tiempo, pausado, serie, listaActiva, indice, mitadTiempo, cambioSonado, esUnilateral, itemActual, ejercicio]);

  const formatTiempoCaminadora = (segundos: number) => {
    const m = Math.floor(segundos / 60);
    const s = segundos % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  // Dinámicas de tema claro y oscuro limpios y adaptados
  const bgColor = tema === 'light' ? 'bg-zinc-100 text-zinc-900' : 'bg-[#121620] text-white';
  const cardBg = tema === 'light' ? 'bg-white border-pink-200 text-zinc-900 shadow-sm' : 'bg-zinc-900 border-zinc-800 text-white';
  const badgeBg = tema === 'light' ? 'bg-pink-100 text-pink-700' : 'bg-zinc-800 text-zinc-300';
  const controlBtnBg = tema === 'light' ? 'bg-white border-pink-200 text-zinc-700 hover:bg-pink-50 shadow' : 'bg-zinc-900 border-zinc-800 text-zinc-300 hover:bg-zinc-800';
  const modalOptBg = tema === 'light' ? 'bg-pink-50/80 hover:bg-pink-100/80 text-zinc-800 border border-pink-100' : 'bg-zinc-800/50 hover:bg-zinc-800 text-white border border-zinc-700/50';

  const radio = 42;
  const circunferencia = 2 * Math.PI * radio;
  const progreso = tiempoTotalFase > 0 ? tiempo / tiempoTotalFase : 0;
  const trazoOffset = circunferencia - progreso * circunferencia;
  const esSegundoLado = esUnilateral && fase === 'ejecutando' && tiempo <= mitadTiempo;

  if (!itemActual || !ejercicio) return null;

  return ReactDOM.createPortal(
    <div className={`fixed inset-0 w-screen h-screen z-[9999999] ${bgColor} flex flex-col overflow-hidden animate-fadeIn font-sans select-none`}>
       
       {musicaActiva && <audio ref={audioRef} autoPlay loop src={PLAYLIST_MUSICA[trackIndex].url} />}

       {/* MODAL DE SEGURIDAD AL PRESIONAR ← Volver con estilos adaptados al tema */}
       {mostrarMenuVolver && (
         <div className="absolute inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
           <div className={`w-full max-w-sm rounded-3xl p-5 space-y-4 shadow-2xl border ${cardBg}`}>
             <div className="text-center space-y-1">
               <h3 className="text-base font-black">¿Qué deseas hacer?</h3>
               <p className={`text-xs ${tema === 'light' ? 'text-zinc-500' : 'text-zinc-400'}`}>Elige una opción para no perder tu ritmo.</p>
             </div>
             
             <div className="space-y-2 text-xs">
               <button
                 onClick={() => { setMostrarMenuVolver(false); reiniciarEjercicioActual(); }}
                 className={`w-full py-3 px-4 rounded-2xl text-left font-bold transition flex items-center gap-2.5 ${modalOptBg}`}
               >
                 <AppIcon icon="🔄" className="text-base" />
                 <div>
                   <span className="block font-black">Reiniciar ejercicio</span>
                   <span className={`text-[10px] ${tema === 'light' ? 'text-zinc-500' : 'text-zinc-400'}`}>Vuelve a empezar desde la primera serie</span>
                 </div>
               </button>

               <button
                 onClick={() => { setMostrarMenuVolver(false); irAlAnterior(); }}
                 disabled={indice === 0}
                 className={`w-full py-3 px-4 rounded-2xl text-left font-bold transition flex items-center gap-2.5 disabled:opacity-40 ${modalOptBg}`}
               >
                 <AppIcon icon="⏮" className="text-base" />
                 <div>
                   <span className="block font-black">Ir al ejercicio anterior</span>
                   <span className={`text-[10px] ${tema === 'light' ? 'text-zinc-500' : 'text-zinc-400'}`}>Regresa al ejercicio previo</span>
                 </div>
               </button>

               <button
                 onClick={() => { setMostrarMenuVolver(false); onClose(); }}
                 className="w-full py-3 px-4 rounded-2xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-500 text-left font-bold transition flex items-center gap-2.5 border border-rose-500/20"
               >
                 <span className="text-base">✕</span>
                 <div>
                   <span className="block font-black">Salir del entrenamiento</span>
                   <span className="text-[10px] opacity-75">Guarda tu progreso actual y sal</span>
                 </div>
               </button>
             </div>

             <button
               onClick={() => setMostrarMenuVolver(false)}
               className={`w-full py-3 font-black rounded-2xl text-xs transition border ${controlBtnBg}`}
             >
               Cancelar
             </button>
           </div>
         </div>
       )}

       {/* FASE 1: PREGUNTA DE CALENTAMIENTO */}
       {fase === 'calentamiento_opcion' ? (
         <div className="flex-1 flex flex-col items-center justify-center p-6 text-center space-y-6 my-auto animate-fadeIn">
           <AppIcon icon="🌸" className="text-4xl" />
           <div className="space-y-2">
             <h2 className="text-xl font-black">¿Cómo quieres calentar hoy?</h2>
             <p className={`text-xs max-w-xs mx-auto ${tema === 'light' ? 'text-zinc-600' : 'text-zinc-400'}`}>
               Prepara tu cuerpo antes de iniciar <b>{rutinaNombre}</b> para evitar lesiones.
             </p>
           </div>

           <div className="w-full max-w-sm space-y-3">
             <button
               onClick={() => { sound.playClick(); setFase('caminadora_timer'); }}
               className={`w-full p-4 rounded-2xl border text-left transition flex justify-between items-center group ${
                 tema === 'light' ? 'bg-white border-pink-200 hover:border-pink-400 shadow-sm' : 'bg-zinc-900 border-zinc-800 hover:border-pink-500'
               }`}
             >
               <div>
                 <span className="text-xs font-black block text-pink-500"><AppIcon icon="🚶" /> Con caminadora</span>
                 <span className={`text-[11px] ${tema === 'light' ? 'text-zinc-500' : 'text-zinc-400'}`}>5 min de caminata suave + movilidad específica</span>
               </div>
               <span className="text-pink-500 font-bold text-xs group-hover:translate-x-1 transition">Elegir ›</span>
             </button>

             <button
               onClick={iniciarMovilidadYRutina}
               className={`w-full p-4 rounded-2xl border text-left transition flex justify-between items-center group ${
                 tema === 'light' ? 'bg-white border-pink-200 hover:border-pink-400 shadow-sm' : 'bg-zinc-900 border-zinc-800 hover:border-pink-500'
               }`}
             >
               <div>
                 <span className="text-xs font-black block text-pink-500"><AppIcon icon="🏠" /> Sin caminadora</span>
                 <span className={`text-[11px] ${tema === 'light' ? 'text-zinc-500' : 'text-zinc-400'}`}>Movilidad articular específica del día</span>
               </div>
               <span className="text-pink-500 font-bold text-xs group-hover:translate-x-1 transition">Elegir ›</span>
             </button>
           </div>
         </div>
       ) : fase === 'caminadora_timer' ? (
         /* FASE 2: TEMPORIZADOR DE CAMINADORA */
         <div className="flex-1 flex flex-col items-center justify-center p-6 text-center space-y-6 my-auto animate-fadeIn">
           <div>
             <span className="text-[10px] font-black uppercase text-pink-500 tracking-widest">Fase de Calentamiento</span>
             <h2 className="text-2xl font-black mt-1"><AppIcon icon="🚶" /> Caminadora</h2>
             <p className={`text-xs mt-1 ${tema === 'light' ? 'text-zinc-600' : 'text-zinc-400'}`}>Mantén un ritmo constante y suave.</p>
           </div>

           <div className={`py-10 px-12 rounded-3xl border shadow-xl ${cardBg}`}>
             <span className="text-5xl font-black text-pink-500 tracking-widest">{formatTiempoCaminadora(tiempoCaminadora)}</span>
           </div>

           <div className="w-full max-w-sm grid grid-cols-2 gap-3">
             <button
               onClick={() => setCaminadoraPausada(!caminadoraPausada)}
               className={`py-3.5 rounded-2xl font-black text-xs transition border ${controlBtnBg}`}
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
         /* FASE 3: TRANSICIÓN A MOVILIDAD */
         <div className="flex-1 flex flex-col items-center justify-center p-6 text-center space-y-6 my-auto animate-fadeIn">
           <div className="w-20 h-20 rounded-full bg-pink-500/10 border-2 border-pink-500 flex items-center justify-center text-4xl animate-bounce shadow-xl">
             <AppIcon icon="✨" />
           </div>
           <div className="space-y-2">
             <span className="text-xs font-black uppercase text-pink-500 tracking-widest">Caminadora Finalizada</span>
             <h2 className="text-xl font-black">Ahora prepara tu cuerpo para la rutina</h2>
             <p className={`text-xs max-w-xs mx-auto ${tema === 'light' ? 'text-zinc-600' : 'text-zinc-400'}`}>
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
         /* FASE 4: CELEBRACIÓN */
         <div className="flex-1 flex flex-col items-center justify-center p-6 text-center space-y-6 my-auto animate-fadeIn">
           <div className="w-24 h-24 rounded-full bg-pink-500/10 border-2 border-pink-500 flex items-center justify-center text-5xl animate-bounce shadow-xl shadow-pink-500/20">
             <AppIcon icon="🏆" />
           </div>
           <div className="space-y-2">
             <span className="text-xs font-black uppercase text-pink-500 tracking-widest">¡Misión Cumplida!</span>
             <h1 className="text-2xl font-black">¡Entrenamiento Completado!</h1>
             <p className={`text-xs max-w-xs mx-auto ${tema === 'light' ? 'text-zinc-600' : 'text-zinc-400'}`}>
               Completaste con éxito tu sesión de <b>{rutinaNombre}</b>. ¡Excelente trabajo hoy!
             </p>
           </div>
           <button
             onClick={confirmarFinalizacion}
             className="w-full max-w-sm py-4 bg-pink-500 hover:bg-pink-600 text-white font-black rounded-2xl text-xs shadow-xl shadow-pink-500/30 transition"
           >
             FINALIZAR Y GUARDAR PROGRESO <AppIcon icon="🌸" />
           </button>
         </div>
       ) : (
         /* FASE 5: REPRODUCTOR OPTIMIZADO CON CONTROLES CONTEXTUALES Y TEMA CLARO PULIDO */
         <div className="flex-1 flex flex-col overflow-hidden">
           
           {/* HEADER CLARO CON BOTÓN VOLVER Y MÚSICA */}
           <div className="px-5 py-2.5 flex justify-between items-center shrink-0">
             <button onClick={() => { sound.playClick(); setMostrarMenuVolver(true); }} className={`text-xs font-bold ${tema === 'light' ? 'text-zinc-600 hover:text-zinc-900' : 'text-zinc-400 hover:text-white'}`}>
               ← Volver
             </button>
             
             <div className="text-center px-2 flex-1">
               <span className="text-[9px] font-black uppercase tracking-widest text-pink-500 block">
                 {esCalentamientoActual ? <><AppIcon icon="🔥" /> Calentamiento</> : <><AppIcon icon="🍑" /> Rutina Principal</>}
               </span>
               <h2 className="text-base sm:text-lg font-black tracking-wider uppercase text-pink-500 drop-shadow-sm">
                 {ejercicio.nombre}
               </h2>
               <div className={`inline-block mt-0.5 px-2.5 py-0.5 rounded-full text-[10px] font-semibold ${badgeBg}`}>
                 Serie {serie} de {itemActual.series}
               </div>
             </div>

             <button 
               onClick={() => { sound.playClick(); setMostrarMenuMusica(!mostrarMenuMusica); }} 
               className={`text-sm p-1.5 rounded-full ${musicaActiva ? 'text-pink-500 bg-pink-500/10' : tema === 'light' ? 'text-zinc-600 bg-zinc-200' : 'text-zinc-400 bg-zinc-800/60'}`}
             >
               <AppIcon icon="🎵" />
             </button>

             {/* MENÚ DE MÚSICA */}
             {mostrarMenuMusica && (
               <div className={`absolute right-5 top-12 w-56 p-3 border rounded-2xl shadow-2xl z-50 text-xs space-y-3 ${
                 tema === 'light' ? 'bg-white border-pink-200 text-zinc-900' : 'bg-zinc-900 border-zinc-800 text-white'
               }`}>
                 <div className="flex justify-between items-center font-bold border-b border-zinc-200 dark:border-zinc-800 pb-1.5">
                   <span>Música & Sonidos</span>
                   <button onClick={() => setMusicaActiva(!musicaActiva)} className="text-pink-500 underline text-[10px]">
                     {musicaActiva ? 'Apagar' : 'Prender'}
                   </button>
                 </div>
                 
                 <div className="space-y-1">
                   <span className="text-[10px] text-zinc-500 dark:text-zinc-400 font-semibold block">Ambientes integrados:</span>
                   {PLAYLIST_MUSICA.map((p, idx) => (
                     <button
                       key={idx}
                       onClick={() => { setTrackIndex(idx); setMusicaActiva(true); }}
                       className={`w-full text-left px-2 py-1 rounded-lg text-[11px] truncate ${trackIndex === idx && musicaActiva ? 'bg-pink-500/20 text-pink-500 font-bold' : tema === 'light' ? 'hover:bg-pink-50 text-zinc-700' : 'hover:bg-zinc-800 text-zinc-300'}`}
                     >
                       {p.nombre}
                     </button>
                   ))}
                 </div>

                 <div className="space-y-1 pt-1 border-t border-zinc-200 dark:border-zinc-800">
                   <div className="flex justify-between text-[10px] text-zinc-500 dark:text-zinc-400">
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

                 <div className="pt-1 border-t border-zinc-200 dark:border-zinc-800">
                   <a
                     href="https://music.youtube.com"
                     target="_blank"
                     rel="noopener noreferrer"
                     className="w-full py-2 bg-red-600/20 hover:bg-red-600/30 text-red-500 rounded-xl font-bold flex items-center justify-center gap-1.5 text-[10px] transition border border-red-500/30"
                   >
                     <span><AppIcon icon="🎵" /> Abrir YouTube Music ↗</span>
                   </a>
                 </div>
               </div>
             )}
           </div>

           {/* VIDEO TAMAÑO RESPONSIVO (h-36 sm:h-52 md:h-64 max-w-2xl mx-auto) */}
           <div className="px-4 shrink-0 w-full max-w-2xl mx-auto">
             <div className="relative w-full h-36 sm:h-52 md:h-64 rounded-2xl overflow-hidden bg-zinc-900 shadow-md">
               <iframe 
                 key={ejercicio.id} 
                 className="w-full h-full border-0" 
                 src={`https://www.youtube.com/embed/${ejercicio.youtubeVideoId?.split('&')[0]}?start=${ejercicio.startTime || 0}&mute=${videoSilenciado ? 1 : 0}&autoplay=1`} 
                 title={ejercicio.nombre}
               />
               <button
                 onClick={() => setVideoSilenciado(!videoSilenciado)}
                 className="absolute bottom-2 right-2 bg-black/70 hover:bg-black text-white text-[10px] font-bold px-2.5 py-1 rounded-xl backdrop-blur-sm transition z-10 flex items-center gap-1 shadow"
               >
                 <AppIcon icon={videoSilenciado ? '🔇' : '🔊'} /> {videoSilenciado ? 'Silenciado' : 'Con Audio'}
               </button>
             </div>
           </div>

           {/* CONTENIDO CENTRAL SEGÚN FASE (EJERCICIO VS DESCANSO) */}
           <div className="flex-1 flex flex-col items-center justify-around px-4 py-1.5 text-center overflow-y-auto space-y-1.5">
             
             {fase === 'ejecutando' ? (
               <>
                 {/* TARJETA DE INSTRUCCIONES */}
                 <div className={`w-full max-w-sm rounded-2xl p-2.5 text-left text-xs space-y-1 border shadow-sm ${cardBg}`}>
                   <div className="flex justify-between items-center text-[10px] font-black uppercase text-pink-500 border-b border-zinc-200 dark:border-zinc-800 pb-1">
                     <span>Meta: {itemActual.reps}</span>
                     {ejercicio.respiracion && <span className="text-zinc-500 dark:text-zinc-400"><AppIcon icon="🌬️" /> {ejercicio.respiracion}</span>}
                   </div>
                   <p className={`text-[11px] line-clamp-2 ${tema === 'light' ? 'text-zinc-700' : 'text-zinc-200'}`}>• {ejercicio.instrucciones?.[0] || 'Mantén postura firme y controlada.'}</p>
                 </div>

                 {esUnilateral && (
                   <div className={`px-4 py-1 rounded-full text-xs font-black uppercase tracking-wider animate-bounce ${
                     esSegundoLado ? 'bg-rose-500 text-white shadow-lg shadow-rose-500/30' : 'bg-pink-500/20 text-pink-500 border border-pink-500/40'
                   }`}>
                     {esSegundoLado ? <><AppIcon icon="🔄" /> ¡Cambia de lado / pierna!</> : <><AppIcon icon="▶" /> Primer lado</>}
                   </div>
                 )}

                 {/* TEMPORIZADOR CIRCULAR */}
                 <div className="relative w-24 h-24 sm:w-28 sm:h-28 flex items-center justify-center my-auto">
                   <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
                     <circle cx="50" cy="50" r={radio} className={tema === 'light' ? 'stroke-zinc-200' : 'stroke-zinc-800'} strokeWidth="6" fill="transparent" />
                     <circle cx="50" cy="50" r={radio} className={esSegundoLado ? 'stroke-rose-500' : 'stroke-pink-500'} strokeWidth="6" strokeLinecap="round" fill="transparent" style={{ strokeDasharray: circunferencia, strokeDashoffset: trazoOffset, transition: 'stroke-dashoffset 1s linear' }} />
                   </svg>
                   <div className="absolute flex flex-col items-center px-2">
                     <span className={`text-base sm:text-lg font-black ${esSegundoLado ? 'text-rose-500' : 'text-pink-500'}`}>
                       {itemActual.reps}
                     </span>
                     <span className="text-[9px] font-bold text-zinc-400 uppercase tracking-wider mt-0.5">
                       {esUnilateral ? 'por lado' : 'repeticiones'}
                     </span>
                   </div>
                 </div>

                 {/* CONTROLES DURANTE EL EJERCICIO */}
                 <div className="w-full max-w-sm space-y-2">
                   <div className="grid grid-cols-2 gap-2">
                     <button 
                       onClick={() => { sound.playClick(); setPausado(!pausado); }} 
                       className={`py-3 rounded-2xl font-bold text-xs border transition ${controlBtnBg}`}
                     >
                       {pausado ? '▶ Reanudar' : '⏸ Pausar'}
                     </button>
                     <button 
                       onClick={finalizarSerie} 
                       className="py-3 bg-pink-500 hover:bg-pink-600 text-white font-black rounded-2xl text-xs shadow-lg shadow-pink-500/20 transition"
                     >
                       ✓ Completar serie
                     </button>
                   </div>
                 </div>
               </>
             ) : (
               <>
                 {/* ESTADO DE DESCANSO CON OPCIÓN DE REPETIR SERIE */}
                 <div className="w-full max-w-sm space-y-3 my-auto py-2">
                   <div className="py-5 px-4 rounded-3xl border shadow-md bg-pink-500/10 border-pink-500/30 space-y-1">
                     <span className="text-3xl sm:text-4xl font-black text-pink-500 tracking-wider block">{tiempo}s</span>
                     <span className="text-xs font-black uppercase tracking-widest text-pink-500 block">Descanso</span>
                   </div>

                   <div className="grid grid-cols-2 gap-2">
                     <button 
                       onClick={repetirSerieActual}
                       className={`py-3 rounded-2xl font-bold text-xs border transition flex items-center justify-center gap-1.5 ${controlBtnBg}`}
                     >
                       <AppIcon icon="🔄" />
                       <span>Repetir serie</span>
                     </button>

                     <button 
                       onClick={saltarDescanso}
                       className="py-3 bg-pink-500 hover:bg-pink-600 text-white font-black rounded-2xl text-xs shadow-lg shadow-pink-500/20 transition flex items-center justify-center gap-1.5"
                     >
                       <AppIcon icon="⏭" />
                       <span>Saltar descanso</span>
                     </button>
                   </div>

                   {siguienteEjercicio && (
                     <div className={`p-3 rounded-2xl border text-left flex items-center justify-between ${cardBg}`}>
                       <div>
                         <span className="text-[10px] font-black uppercase text-pink-500 block">Siguiente ejercicio</span>
                         <h4 className="text-xs font-black uppercase">{siguienteEjercicio.nombre}</h4>
                       </div>
                       <span className="text-[10px] font-bold text-zinc-400">Pronto</span>
                     </div>
                   )}
                 </div>
               </>
             )}

           </div>
         </div>
       )}
    </div>,
    document.body
  );
};