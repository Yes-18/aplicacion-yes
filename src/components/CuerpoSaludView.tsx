import React, { useState, useEffect } from 'react';
import { PROGRAMA_SEMANAL, BIBLIOTECA_EJERCICIOS, type RutinaDia } from '../data/ejerciciosData';
import { EntrenamientoPlayerModal } from './EntrenamientoPlayerModal';
import { useTheme } from '../context/ThemeContext';
import { sound } from '../utils/audioAndNotifications';
import { db } from '../db/database';

interface CuerpoSaludViewProps {
  onVolver: () => void;
  onNavigateProgreso?: () => void;
}

interface PasoMovimiento {
  nombre: string;
  detalle: string;
  descripcion: string;
  idBiblioteca?: string;
}

export const CuerpoSaludView: React.FC<CuerpoSaludViewProps> = ({ onVolver }) => {
  const { tema } = useTheme();
  
  const diasKeys = ['domingo', 'lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado'];
  const diaHoyKey = diasKeys[new Date().getDay()];
  
  const [diaSeleccionadoKey, setDiaSeleccionadoKey] = useState<string>(
    ['sabado', 'domingo'].includes(diaHoyKey) ? 'lunes' : diaHoyKey
  );

  const rutinaActual: RutinaDia = PROGRAMA_SEMANAL[diaSeleccionadoKey] || PROGRAMA_SEMANAL['lunes'];
  const rutinaHoy = PROGRAMA_SEMANAL[['sabado', 'domingo'].includes(diaHoyKey) ? 'lunes' : diaHoyKey];

  const [modoSeleccionado, setModoSeleccionado] = useState<'15min' | 'completa'>('completa');
  const [mostrarCalentamiento, setMostrarCalentamiento] = useState<boolean>(false);
  const [toastMensaje, setToastMensaje] = useState<string | null>(null);

  // Navegación interna
  const [vistaActual, setVistaActual] = useState<
    'hub' | 'detalle' | 'selectorRutinas' | 'selectorLesiones' | 'biblioteca' | 'detalleEjercicio' | 'movimiento' | 'detalleMovimiento'
  >('hub');
  
  const [sesionMovimientoActiva, setSesionMovimientoActiva] = useState<{ titulo: string; duracion: string; descripcion: string; pasos: PasoMovimiento[] } | null>(null);
  const [lesionSeleccionada, setLesionSeleccionada] = useState<string>('espalda');
  
  const [iniciandoEntrenamiento, setIniciandoEntrenamiento] = useState<boolean>(false);
  const [listaEjerciciosPersonalizada, setListaEjerciciosPersonalizada] = useState<{ id: string; series: number; reps: string | number }[] | null>(null);

  const [sesionPendiente, setSesionPendiente] = useState<{ rutinaNombre: string; serie: number; indice: number } | null>(null);

  // Estados de la Biblioteca
  const [busquedaTexto, setBusquedaTexto] = useState<string>('');
  const [categoriaFiltro, setCategoriaFiltro] = useState<string>('todos');
  const [ejercicioSeleccionadoId, setEjercicioSeleccionadoId] = useState<string | null>(null);

  // Estados para Cuidado Diario conectados a base de datos
  const [horasSuenoTexto, setHorasSuenoTexto] = useState<string>('Sin registro');
  const [entrenamientosHoyCount, setEntrenamientosHoyCount] = useState<number>(0);
  const [mostrarModalHorasSueno, setMostrarModalHorasSueno] = useState<boolean>(false);
  const [inputHorasNuevas, setInputHorasNuevas] = useState<string>('7.5');

  useEffect(() => {
    const guardada = localStorage.getItem('yes_sesion_entrenamiento');
    if (guardada) {
      try { setSesionPendiente(JSON.parse(guardada)); } catch { localStorage.removeItem('yes_sesion_entrenamiento'); }
    }
    cargarDatosCuidadoDiario();
  }, [iniciandoEntrenamiento]);

  const cargarDatosCuidadoDiario = async () => {
    try {
      const hoyISO = new Date().toISOString().split('T')[0];

      // 1. Cargar el último registro de horas de sueño
      const ultimosCheckins = await db.miEspacio.orderBy('timestamp').reverse().toArray();
      if (ultimosCheckins.length > 0 && typeof ultimosCheckins[0].horasSueno === 'number') {
        const hrs = ultimosCheckins[0].horasSueno;
        setHorasSuenoTexto(`${hrs} hrs`);
      } else {
        setHorasSuenoTexto('Sin registro');
      }

      // 2. Cargar entrenamientos hechos hoy
      const listEntrenamientos = await db.entrenamientos.where('fecha').equals(hoyISO).toArray();
      setEntrenamientosHoyCount(listEntrenamientos.length);
    } catch (err) {
      console.error("Error al cargar cuidado diario:", err);
    }
  };

  const guardarHorasSuenoRapido = async () => {
    try {
      sound.playPorNombre('chime_floral');
      const hoyISO = new Date().toISOString().split('T')[0];
      const horasNum = parseFloat(inputHorasNuevas) || 7;

      const checkinHoy = await db.miEspacio.where('fecha').equals(hoyISO).first();
      if (checkinHoy && checkinHoy.id) {
        await db.miEspacio.update(checkinHoy.id, { horasSueno: horasNum });
      } else {
        await db.miEspacio.add({
          fecha: hoyISO,
          timestamp: Date.now(),
          animo: 3,
          energia: 3,
          estres: 2,
          sueno: 4,
          horasSueno: horasNum
        });
      }

      setMostrarModalHorasSueno(false);
      cargarDatosCuidadoDiario();
      setToastMensaje("🌙 ¡Horas de sueño guardadas!");
      setTimeout(() => setToastMensaje(null), 2000);
    } catch (err) {
      console.error("Error al guardar horas de sueño:", err);
    }
  };

  const listaEjerciciosHub = modoSeleccionado === '15min' 
    ? rutinaActual.ejerciciosIds.filter((e: { id: string }) => rutinaActual.ejerciciosCortosIds.includes(e.id))
    : rutinaActual.ejerciciosIds;

  const limpiarRespaldo = () => {
    localStorage.removeItem('yes_sesion_entrenamiento');
    setSesionPendiente(null);
  };

  const diasSemana = [
    { key: 'lunes', label: 'Lunes', letra: 'L' },
    { key: 'martes', label: 'Martes', letra: 'M' },
    { key: 'miercoles', label: 'Miércoles', letra: 'X' },
    { key: 'jueves', label: 'Jueves', letra: 'J' },
    { key: 'viernes', label: 'Viernes', letra: 'V' },
  ];

  const completarSesionMovimiento = async (titulo: string) => {
    sound.playArpegioMagico();
    await db.entrenamientos.add({
      fecha: new Date().toISOString().split('T')[0],
      rutinaNombre: titulo,
      modo: 'completa',
      ejerciciosCount: 1
    });
    await cargarDatosCuidadoDiario();
    setToastMensaje(`🎉 ¡Excelente! Sesión "${titulo}" guardada.`);
    setTimeout(() => {
      setToastMensaje(null);
      setVistaActual('movimiento');
    }, 2000);
  };

  const iniciarSesionConTemporizador = (_titulo: string, pasos: PasoMovimiento[]) => {
    const lista = pasos.map(p => ({
      id: p.idBiblioteca && BIBLIOTECA_EJERCICIOS[p.idBiblioteca] ? p.idBiblioteca : 'chin_tucks',
      series: 1,
      reps: p.detalle
    }));
    setListaEjerciciosPersonalizada(lista);
    sound.playPorNombre('chime_floral');
    setIniciandoEntrenamiento(true);
  };

  const ejerciciosArray = Object.entries(BIBLIOTECA_EJERCICIOS);
  const ejerciciosFiltrados = ejerciciosArray.filter(([_id, ej]) => {
    const coincideTexto = ej.nombre.toLowerCase().includes(busquedaTexto.toLowerCase());
    if (categoriaFiltro === 'todos') return coincideTexto;
    return coincideTexto && ej.categoria === categoriaFiltro;
  });

  const ejercicioActualObj = ejercicioSeleccionadoId ? BIBLIOTECA_EJERCICIOS[ejercicioSeleccionadoId] : null;
  const sesionActiva = sesionMovimientoActiva;

  return (
    <div className="max-w-md mx-auto space-y-4 font-sans pb-28 animate-fadeIn px-3 sm:px-0 relative">
      
      {toastMensaje && (
        <div className="fixed top-5 left-1/2 -translate-x-1/2 z-[999999] bg-pink-500 text-white px-5 py-3 rounded-2xl shadow-xl text-xs font-black animate-bounce flex items-center gap-2">
          <span>✨</span>
          <span>{toastMensaje}</span>
        </div>
      )}

      {iniciandoEntrenamiento && (
        <EntrenamientoPlayerModal
          rutinaNombre={rutinaActual.nombre}
          ejerciciosLista={listaEjerciciosPersonalizada || listaEjerciciosHub}
          modo={modoSeleccionado}
          onClose={() => { setIniciandoEntrenamiento(false); setListaEjerciciosPersonalizada(null); }}
          onCompletado={() => {
            limpiarRespaldo();
            setIniciandoEntrenamiento(false);
            setListaEjerciciosPersonalizada(null);
            cargarDatosCuidadoDiario();
            setVistaActual('hub');
          }}
        />
      )}

      {/* Modal rápido para registrar horas de sueño */}
      {mostrarModalHorasSueno && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className={`w-full max-w-xs p-5 rounded-3xl border shadow-xl space-y-4 text-center ${
            tema === 'light' ? 'bg-white border-pink-200 text-zinc-900' : 'bg-zinc-900 border-zinc-800 text-white'
          }`}>
            <div className="w-12 h-12 rounded-full bg-pink-500/10 text-pink-500 flex items-center justify-center mx-auto text-xl">
              🌙
            </div>
            <div className="space-y-1">
              <h3 className="text-sm font-black">Registrar horas de sueño</h3>
              <p className="text-xs text-zinc-400">¿Cuántas horas dormiste anoche?</p>
            </div>
            <input
              type="number"
              step="0.5"
              value={inputHorasNuevas}
              onChange={(e) => setInputHorasNuevas(e.target.value)}
              className="w-full p-2.5 rounded-xl border text-center font-bold text-sm bg-zinc-950 text-white border-zinc-700"
              placeholder="Ej. 7.5"
            />
            <div className="grid grid-cols-2 gap-2 pt-2">
              <button
                type="button"
                onClick={() => setMostrarModalHorasSueno(false)}
                className="py-2.5 rounded-xl font-bold text-xs bg-zinc-800 text-zinc-300"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={guardarHorasSuenoRapido}
                className="py-2.5 rounded-xl font-black text-xs bg-pink-500 text-white shadow-md"
              >
                Guardar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* VISTA: ¿QUÉ TE PASA? (SELECTOR DE LESIONES)                */}
      {/* ========================================================= */}
      {vistaActual === 'selectorLesiones' ? (
        <div className="space-y-4 animate-fadeIn">
          <div className={`p-4 rounded-3xl border shadow-sm flex items-center justify-between ${
            tema === 'light' ? 'bg-white border-pink-200 text-zinc-800' : 'bg-zinc-900 border-zinc-800 text-white'
          }`}>
            <button onClick={() => { sound.playClick(); setVistaActual('hub'); }} className="text-xs text-pink-500 font-bold hover:underline">
              ‹ Volver
            </button>
            <span className="text-xs font-black uppercase tracking-wider text-pink-500">¿Qué te pasa?</span>
            <span className="w-6"></span>
          </div>

          <div className={`p-3 rounded-2xl border text-xs flex items-center gap-2.5 ${
            tema === 'light' ? 'bg-pink-50/60 border-pink-200 text-zinc-700' : 'bg-zinc-900 border-zinc-800 text-zinc-300'
          }`}>
            <span className="text-base">ℹ️</span>
            <p className="text-[11px]">Cuéntanos qué te pasa para mostrarte rutinas adecuadas.</p>
          </div>

          <div className={`p-4 rounded-3xl border space-y-3 ${
            tema === 'light' ? 'bg-white border-pink-200 text-zinc-900' : 'bg-zinc-900 border-zinc-800 text-white'
          }`}>
            <h3 className="text-xs font-black uppercase tracking-wider text-pink-500">Selecciona la zona afectada</h3>
            
            <div className="grid grid-cols-3 gap-2.5 pt-1">
              {[
                { key: 'pie', label: 'Pie / Tobillo' },
                { key: 'rodilla', label: 'Rodilla' },
                { key: 'cadera', label: 'Cadera' },
                { key: 'espalda', label: 'Espalda baja' },
                { key: 'hombro', label: 'Hombro' },
                { key: 'ninguna', label: 'Ninguna' }
              ].map(item => (
                <button
                  key={item.key}
                  onClick={() => { sound.playClick(); setLesionSeleccionada(item.key); }}
                  className={`p-3 rounded-2xl border text-center transition flex flex-col items-center justify-center gap-1.5 ${
                    lesionSeleccionada === item.key 
                      ? 'border-pink-500 bg-pink-500/10 text-pink-500 shadow-sm' 
                      : tema === 'light' ? 'bg-zinc-50 border-zinc-200 text-zinc-700 hover:border-pink-300' : 'bg-zinc-800/40 border-zinc-800 text-zinc-300'
                  }`}
                >
                  <span className="text-xs font-black">{item.label}</span>
                </button>
              ))}
            </div>
          </div>

          <div className={`p-4 rounded-3xl border space-y-3 ${
            tema === 'light' ? 'bg-white border-pink-200 text-zinc-900' : 'bg-zinc-900 border-zinc-800 text-white'
          }`}>
            <div>
              <h3 className="text-xs font-black uppercase tracking-wider text-pink-500">Rutinas recomendadas para ti</h3>
              <p className="text-[11px] text-zinc-400 mt-0.5">Evitan la zona afectada y cuidan tu progreso.</p>
            </div>

            <div className="space-y-2.5 pt-1">
              {[
                { key: 'martes', nombre: 'Core + Postura', duracion: '25–35 min', icon: '🧘', recomendado: ['pie', 'rodilla', 'cadera', 'espalda'].includes(lesionSeleccionada) },
                { key: 'jueves', nombre: 'Espalda + Brazos + Postura', duracion: '30–40 min', icon: '💪', recomendado: ['pie', 'rodilla', 'cadera'].includes(lesionSeleccionada) },
                { key: 'viernes', nombre: 'Glúteos + Core', duracion: '30–40 min', icon: '🍑', recomendado: lesionSeleccionada === 'hombro' || lesionSeleccionada === 'ninguna' },
                { key: 'lunes', nombre: 'Glúteos + Pierna', duracion: '30–40 min', icon: '🍑', recomendado: lesionSeleccionada === 'ninguna' || lesionSeleccionada === 'hombro' }
              ].map((rut, i) => (
                <div 
                  key={i}
                  onClick={() => {
                    sound.playClick();
                    setDiaSeleccionadoKey(rut.key);
                    setVistaActual('detalle');
                  }}
                  className={`p-3.5 rounded-2xl border cursor-pointer transition flex items-center justify-between ${
                    tema === 'light' ? 'bg-pink-50/30 border-pink-100 hover:border-pink-400' : 'bg-zinc-800/30 border-zinc-800 hover:border-pink-500'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span className="text-xl">{rut.icon}</span>
                    <div>
                      <h4 className="text-xs font-black">{rut.nombre}</h4>
                      <span className="text-[10px] text-zinc-400">{rut.duracion}</span>
                    </div>
                  </div>
                  {rut.recomendado && (
                    <span className="bg-rose-100 dark:bg-rose-950/50 text-rose-500 text-[10px] font-black px-2.5 py-1 rounded-full border border-rose-200 dark:border-rose-900">
                      Recomendada
                    </span>
                  )}
                </div>
              ))}
            </div>

            <div className="pt-3 border-t border-zinc-100 dark:border-zinc-800 text-center space-y-1">
              <p className="text-[10px] text-zinc-400">Esto no reemplaza la opinión de un profesional.</p>
              <p className="text-[10px] text-zinc-400 flex items-center justify-center gap-1">
                <span>Si el dolor persiste, consulta a tu médico.</span> <span>❤️</span>
              </p>
            </div>
          </div>
        </div>
      ) : vistaActual === 'detalleMovimiento' && sesionActiva ? (
        /* ========================================================= */
        /* VISTA: DETALLE DE SESIÓN DE MOVIMIENTO                    */
        /* ========================================================= */
        <div className="space-y-4 animate-fadeIn">
          <div className={`p-4 rounded-3xl border shadow-sm flex items-center justify-between ${
            tema === 'light' ? 'bg-white border-pink-200 text-zinc-800' : 'bg-zinc-900 border-zinc-800 text-white'
          }`}>
            <button onClick={() => { sound.playClick(); setVistaActual('movimiento'); }} className="text-xs text-pink-500 font-bold hover:underline">
              ‹ Volver a Movimiento
            </button>
            <span className="text-xs font-black uppercase tracking-wider text-pink-500">{sesionActiva.duracion}</span>
            <span className="w-6"></span>
          </div>

          <div className={`p-5 rounded-3xl border space-y-4 ${
            tema === 'light' ? 'bg-white border-pink-200 text-zinc-900' : 'bg-zinc-900 border-zinc-800 text-white'
          }`}>
            <div>
              <span className="text-[10px] font-black uppercase text-pink-500">Sesión Guiada</span>
              <h2 className="text-base font-black mt-0.5">{sesionActiva.titulo}</h2>
              <p className="text-xs text-zinc-500 mt-1">{sesionActiva.descripcion}</p>
            </div>

            <button
              onClick={() => iniciarSesionConTemporizador(sesionActiva.titulo, sesionActiva.pasos)}
              className="w-full py-3.5 bg-pink-500 hover:bg-pink-600 text-white font-black rounded-2xl text-xs shadow-lg shadow-pink-500/20 transition flex items-center justify-center gap-2"
            >
              <span>▶ Empezar sesión con temporizador y video</span>
            </button>

            <div className="space-y-3 pt-2 border-t border-zinc-200 dark:border-zinc-800">
              <h3 className="text-xs font-black uppercase tracking-widest text-pink-500">Ejercicios paso a paso:</h3>
              <div className="space-y-3">
                {sesionActiva.pasos.map((paso: PasoMovimiento, i: number) => (
                  <div key={i} className={`p-3.5 rounded-2xl border space-y-1 ${
                    tema === 'light' ? 'bg-pink-50/40 border-pink-100 text-zinc-800' : 'bg-zinc-800/40 border-zinc-800 text-zinc-200'
                  }`}>
                    <div className="flex justify-between items-center text-xs font-black">
                      <span>{i + 1}. {paso.nombre}</span>
                      <span className="text-pink-500 text-[11px]">{paso.detalle}</span>
                    </div>
                    <p className="text-[11px] text-zinc-500 dark:text-zinc-400 leading-relaxed pt-0.5">
                      {paso.descripcion}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <button
              onClick={() => completarSesionMovimiento(sesionActiva.titulo)}
              className="w-full py-3 bg-zinc-100 dark:bg-zinc-800 hover:bg-pink-50 dark:hover:bg-zinc-700 text-pink-500 font-black rounded-2xl text-xs transition flex items-center justify-center gap-2 border border-pink-200 dark:border-zinc-700"
            >
              <span>✓ Marcar como completada y guardar</span>
            </button>
          </div>
        </div>
      ) : vistaActual === 'movimiento' ? (
        /* ========================================================= */
        /* VISTA: SECCIÓN MOVIMIENTO & POSTURA                       */
        /* ========================================================= */
        <div className="space-y-4 animate-fadeIn">
          <div className={`p-4 rounded-3xl border shadow-sm flex items-center justify-between ${
            tema === 'light' ? 'bg-white border-pink-200 text-zinc-800' : 'bg-zinc-900 border-zinc-800 text-white'
          }`}>
            <button onClick={() => { sound.playClick(); setVistaActual('hub'); }} className="text-xs text-pink-500 font-bold hover:underline">
              ‹ Volver
            </button>
            <span className="text-xs font-black uppercase tracking-wider text-pink-500">Movimiento & Postura</span>
            <span className="w-6"></span>
          </div>

          <div className={`p-3 rounded-3xl border text-xs ${
            tema === 'light' ? 'bg-pink-50/60 border-pink-200 text-zinc-700' : 'bg-zinc-900 border-zinc-800 text-zinc-300'
          }`}>
            <p className="font-bold text-pink-500">🧘 Sesiones complementarias</p>
            <p className="text-[11px] text-zinc-500">Muévete, trabaja tu postura o estira cuando lo necesites, sin cambiar tu plan principal.</p>
          </div>

          {/* 1. POSTURA */}
          <div className={`p-4 rounded-3xl border space-y-3 ${
            tema === 'light' ? 'bg-white border-pink-100 shadow-sm text-zinc-800' : 'bg-zinc-900 border-zinc-800 text-white'
          }`}>
            <div>
              <span className="text-[10px] font-black uppercase text-pink-500">🧍 Postura</span>
              <h3 className="text-sm font-black mt-0.5">Rutina de postura</h3>
              <p className="text-[11px] text-zinc-400 mt-0.5">10 min · 5 ejercicios específicos para alineación y control</p>
            </div>
            <button 
              onClick={() => {
                sound.playClick();
                setSesionMovimientoActiva({
                  titulo: 'Rutina de postura',
                  duracion: '10 min',
                  descripcion: 'Sesión corta para trabajar el control cervical, hombros y estabilidad del tronco.',
                  pasos: [
                    { nombre: 'Chin Tucks', detalle: '2 × 10 reps', descripcion: 'Estás sentada o de pie, mirando al frente. Llevas la barbilla suavemente hacia atrás.', idBiblioteca: 'chin_tucks' },
                    { nombre: 'Wall Angels', detalle: '2 × 10 reps', descripcion: 'Espalda contra la pared y mueves los brazos controlando la postura.', idBiblioteca: 'wall_angels' },
                    { nombre: 'Bird Dog', detalle: '2 × 8 por lado', descripcion: 'En cuadrupedia, extiendes brazo derecho + pierna izquierda y viceversa.', idBiblioteca: 'bird_dog' },
                    { nombre: 'Rotación torácica en cuatro apoyos', detalle: '1 × 8 por lado', descripcion: 'Mano detrás de la cabeza, gira el codo al suelo y abre el pecho hacia arriba.', idBiblioteca: 'rotacion_toracica' },
                    { nombre: 'Estiramiento de pecho en pared', detalle: '30 s por lado', descripcion: 'Antebrazo contra pared y gira suavemente el cuerpo al lado contrario.', idBiblioteca: 'estiramiento_pecho_pared' }
                  ]
                });
                setVistaActual('detalleMovimiento');
              }}
              className="w-full py-2.5 bg-pink-500 hover:bg-pink-600 text-white font-black rounded-2xl text-xs shadow-md transition"
            >
              Ver sesión y empezar ›
            </button>
          </div>

          {/* 2. MOVILIDAD */}
          <div className={`p-4 rounded-3xl border space-y-3 ${
            tema === 'light' ? 'bg-white border-pink-100 shadow-sm text-zinc-800' : 'bg-zinc-900 border-zinc-800 text-white'
          }`}>
            <div>
              <span className="text-[10px] font-black uppercase text-pink-500">🌿 Movilidad</span>
              <p className="text-[11px] text-zinc-400 mt-0.5">Movimientos dinámicos para reducir rigidez articular.</p>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs">
              {[
                { 
                  titulo: 'Cuerpo completo', duracion: '10 min', 
                  pasos: [
                    { nombre: 'Círculos de hombros', detalle: '10 adelante + 10 atrás', descripcion: 'Círculos grandes y controlados con ambos hombros.', idBiblioteca: 'circulos_hombros' },
                    { nombre: 'Círculos de brazos', detalle: '10 adelante + 10 atrás', descripcion: 'Brazos extendidos haciendo círculos amplios.', idBiblioteca: 'circulos_brazos' },
                    { nombre: 'Gato-Vaca', detalle: '10 reps', descripcion: 'Arqueas la espalda abriendo el pecho y luego la redondeas.', idBiblioteca: 'gato_vaca' },
                    { nombre: 'Rotación torácica en cuatro apoyos', detalle: '8 por lado', descripcion: 'Mano tras la cabeza, codo al suelo y abre arriba.', idBiblioteca: 'rotacion_toracica' },
                    { nombre: 'Círculos de cadera de pie', detalle: '10 c/dirección', descripcion: 'Círculos amplios con manos en la cintura.', idBiblioteca: 'circulos_cadera_pie' },
                    { nombre: 'Balanceo de pierna adelante y atrás', detalle: '10 por pierna', descripcion: 'Balanceo fluido apoyándote de un soporte.', idBiblioteca: 'balanceo_pierna' },
                    { nombre: 'Balanceo lateral de pierna', detalle: '10 por pierna', descripcion: 'Balanceas una pierna de lado a lado.', idBiblioteca: 'balanceo_lateral' },
                    { nombre: 'Movilidad de tobillo contra pared', detalle: '10 por lado', descripcion: 'Llevas la rodilla hacia la pared sin despegar el talón.', idBiblioteca: 'movilidad_tobillo' }
                  ]
                },
                { 
                  titulo: 'Espalda', duracion: '5–8 min', 
                  pasos: [
                    { nombre: 'Gato-Vaca', detalle: '10 reps', descripcion: 'Movilidad suave de columna.', idBiblioteca: 'gato_vaca' },
                    { nombre: 'Rotación torácica en cuatro apoyos', detalle: '8 por lado', descripcion: 'Abre el tórax alternadamente.', idBiblioteca: 'rotacion_toracica' },
                    { nombre: 'Enhebrar la aguja', detalle: '30 s por lado', descripcion: 'Pasa un brazo por debajo apoyando el hombro.', idBiblioteca: 'enhebrar_aguja' },
                    { nombre: 'Postura del niño', detalle: '45 s', descripcion: 'Glúteos a los talones y brazos extendidos.', idBiblioteca: 'postura_nino' },
                    { nombre: 'Rotación de columna sentado', detalle: '30 s por lado', descripcion: 'Torsión suave con espalda erguida.', idBiblioteca: 'rotacion_columna_sentado' }
                  ]
                },
                { 
                  titulo: 'Hombros', duracion: '5–8 min', 
                  pasos: [
                    { nombre: 'Círculos de hombros', detalle: '10 adelante + 10 atrás', descripcion: 'Movilidad articular superior.', idBiblioteca: 'circulos_hombros' },
                    { nombre: 'Círculos de brazos', detalle: '10 adelante + 10 atrás', descripcion: 'Activación de hombros.', idBiblioteca: 'circulos_brazos' },
                    { nombre: 'Wall Slides', detalle: '2 × 10 reps', descripcion: 'Deslizas brazos contra la pared.', idBiblioteca: 'wall_slides' },
                    { nombre: 'Rotación externa de hombro sin peso', detalle: '10 por lado', descripcion: 'Codo a 90°, antebrazo hacia afuera.', idBiblioteca: 'rotacion_externa_hombro' },
                    { nombre: 'Apertura dinámica de pecho', detalle: '10 reps', descripcion: 'Expande el pectoral suavemente.', idBiblioteca: 'apertura_dinamica_pecho' }
                  ]
                },
                { 
                  titulo: 'Cadera', duracion: '5–8 min', 
                  pasos: [
                    { nombre: 'Círculos de cadera de pie', detalle: '10 c/dirección', descripcion: 'Lubricación de cadera.', idBiblioteca: 'circulos_cadera_pie' },
                    { nombre: 'Círculos controlados de cadera en cuatro apoyos', detalle: '5 por pierna', descripcion: 'CARs de cadera en cuadrupedia.', idBiblioteca: 'circulos_controlados_cadera' },
                    { nombre: 'Balanceo de pierna adelante y atrás', detalle: '10 por pierna', descripcion: 'Flexores y cadena posterior.', idBiblioteca: 'balanceo_pierna' },
                    { nombre: 'Balanceo lateral de pierna', detalle: '10 por pierna', descripcion: 'Movilidad lateral.', idBiblioteca: 'balanceo_lateral' },
                    { nombre: 'Sentadilla profunda asistida', detalle: '30 s', descripcion: 'Sentadilla profunda con soporte.', idBiblioteca: 'sentadilla_profunda_asistida' },
                    { nombre: 'Movilidad de tobillo contra pared', detalle: '10 por lado', descripcion: 'Rango de tobillo.', idBiblioteca: 'movilidad_tobillo' }
                  ]
                }
              ].map((card, i) => (
                <div 
                  key={i}
                  onClick={() => {
                    sound.playClick();
                    setSesionMovimientoActiva({
                      titulo: `Movilidad: ${card.titulo}`,
                      duracion: card.duracion,
                      descripcion: `Sesión dinámica enfocada en lubricar articulaciones (${card.duracion}).`,
                      pasos: card.pasos
                    });
                    setVistaActual('detalleMovimiento');
                  }}
                  className={`p-3 rounded-2xl border cursor-pointer transition flex flex-col justify-between ${
                    tema === 'light' ? 'bg-pink-50/40 border-pink-200 hover:bg-pink-50 text-zinc-800' : 'bg-zinc-800/40 border-zinc-800 hover:border-pink-500 text-white'
                  }`}
                >
                  <span className="font-black">{card.titulo}</span>
                  <span className="text-[10px] text-pink-500 font-bold mt-2">{card.duracion} ›</span>
                </div>
              ))}
            </div>
          </div>

          {/* 3. ESTIRAMIENTO */}
          <div className={`p-4 rounded-3xl border space-y-2.5 ${
            tema === 'light' ? 'bg-white border-pink-100 shadow-sm text-zinc-800' : 'bg-zinc-900 border-zinc-800 text-white'
          }`}>
            <div>
              <span className="text-[10px] font-black uppercase text-pink-500">🧘 Estiramiento</span>
              <p className="text-[11px] text-zinc-400 mt-0.5">Movimientos lentos y mantenidos para relajar la musculatura.</p>
            </div>

            <div className="space-y-2 text-xs">
              {[
                { 
                  titulo: 'Después de entrenar', duracion: '5 min', 
                  pasos: [
                    { nombre: 'Estiramiento de glúteo en figura 4', detalle: '30 s por lado', descripcion: 'Figura 4 acostada.', idBiblioteca: 'estiramiento_gluteo_figura_4' },
                    { nombre: 'Estiramiento de cuádriceps de pie', detalle: '30 s por lado', descripcion: 'Talón al glúteo de pie.', idBiblioteca: 'estiramiento_quads_pie' },
                    { nombre: 'Estiramiento de isquiotibiales sentado', detalle: '30 s por lado', descripcion: 'Torso al frente con pierna extendida.', idBiblioteca: 'estiramiento_isquios_sentado' },
                    { nombre: 'Estiramiento de pecho en pared', detalle: '30 s por lado', descripcion: 'Abre pectoral.', idBiblioteca: 'estiramiento_pecho_pared' },
                    { nombre: 'Postura del niño', detalle: '45–60 s', descripcion: 'Descanso de espalda.', idBiblioteca: 'postura_nino' }
                  ]
                },
                { 
                  titulo: 'Piernas y glúteos', duracion: '10 min', 
                  pasos: [
                    { nombre: 'Estiramiento de glúteo en figura 4', detalle: '45 s por lado', descripcion: 'Glúteo profundo.', idBiblioteca: 'estiramiento_gluteo_figura_4' },
                    { nombre: 'Estiramiento de isquiotibiales sentado', detalle: '45 s por lado', descripcion: 'Cadena posterior.', idBiblioteca: 'estiramiento_isquios_sentado' },
                    { nombre: 'Estiramiento de cuádriceps de pie', detalle: '45 s por lado', descripcion: 'Parte frontal del muslo.', idBiblioteca: 'estiramiento_quads_pie' },
                    { nombre: 'Estiramiento del flexor de cadera en zancada', detalle: '45 s por lado', descripcion: 'Psoas y cadera.', idBiblioteca: 'estiramiento_flexor_cadera_zancada' },
                    { nombre: 'Estiramiento de mariposa', detalle: '45 s', descripcion: 'Aductores.', idBiblioteca: 'estiramiento_mariposa' },
                    { nombre: 'Postura de la paloma modificada', detalle: '45 s por lado', descripcion: 'Cadera.', idBiblioteca: 'paloma_modificada' }
                  ]
                },
                { 
                  titulo: 'Espalda y hombros', duracion: '10 min', 
                  pasos: [
                    { nombre: 'Postura del niño', detalle: '45 s', descripcion: 'Espalda baja.', idBiblioteca: 'postura_nino' },
                    { nombre: 'Enhebrar la aguja', detalle: '45 s por lado', descripcion: 'Espalda alta.', idBiblioteca: 'enhebrar_aguja' },
                    { nombre: 'Estiramiento de pecho en pared', detalle: '45 s por lado', descripcion: 'Pectoral.', idBiblioteca: 'estiramiento_pecho_pared' },
                    { nombre: 'Estiramiento posterior del hombro cruzando el brazo', detalle: '45 s por lado', descripcion: 'Deltoides.', idBiblioteca: 'estiramiento_hombro_cruzado' },
                    { nombre: 'Estiramiento lateral suave del cuello', detalle: '30 s por lado', descripcion: 'Cuello.', idBiblioteca: 'estiramiento_cuello' },
                    { nombre: 'Rotación de columna sentado', detalle: '30–45 s por lado', descripcion: 'Torsión.', idBiblioteca: 'rotacion_columna_sentado' }
                  ]
                }
              ].map((est, i) => (
                <div 
                  key={i}
                  onClick={() => {
                    sound.playClick();
                    setSesionMovimientoActiva({
                      titulo: est.titulo,
                      duracion: est.duracion,
                      descripcion: `Secuencia guiada de estiramiento para ${est.titulo.toLowerCase()}.`,
                      pasos: est.pasos
                    });
                    setVistaActual('detalleMovimiento');
                  }}
                  className={`p-3 rounded-2xl border cursor-pointer transition flex justify-between items-center font-bold ${
                    tema === 'light' ? 'bg-pink-50/40 border-pink-200 hover:bg-pink-50 text-zinc-800' : 'bg-zinc-800/40 border-zinc-800 hover:border-pink-500 text-white'
                  }`}
                >
                  <span>{est.titulo}</span>
                  <span className="text-pink-500 font-black">{est.duracion} ›</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : vistaActual === 'detalleEjercicio' && ejercicioActualObj ? (
        /* ========================================================= */
        /* VISTA: FICHA TÉCNICA DE EJERCICIO                         */
        /* ========================================================= */
        <div className="space-y-4 animate-fadeIn">
          <div className={`p-4 rounded-3xl border shadow-sm flex items-center justify-between ${
            tema === 'light' ? 'bg-white border-pink-200 text-zinc-800' : 'bg-zinc-900 border-zinc-800 text-white'
          }`}>
            <button onClick={() => { sound.playClick(); setVistaActual('selectorLesiones'); }} className="text-xs text-pink-500 font-bold hover:underline">
              ‹ Volver
            </button>
            <span className="text-xs font-black uppercase tracking-wider text-pink-500">Ficha técnica</span>
            <span className="w-6"></span>
          </div>

          <div className={`p-5 rounded-3xl border space-y-3 ${
            tema === 'light' ? 'bg-white border-pink-200 text-zinc-900' : 'bg-zinc-900 border-zinc-800 text-white'
          }`}>
            <h2 className="text-base font-black">{ejercicioActualObj.nombre}</h2>
            
            <div className="w-full h-48 rounded-2xl overflow-hidden bg-zinc-900 shadow-md">
              <iframe 
                className="w-full h-full border-0" 
                src={`https://www.youtube.com/embed/${ejercicioActualObj.youtubeVideoId?.split('&')[0]}?start=${ejercicioActualObj.startTime || 0}`} 
                title={ejercicioActualObj.nombre}
              />
            </div>

            <div className="space-y-1.5 pt-2">
              <h3 className="text-xs font-black uppercase tracking-widest text-pink-500">Cómo hacerlo</h3>
              <ul className="space-y-1 text-xs">
                {ejercicioActualObj.instrucciones?.map((paso: string, i: number) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="text-pink-500 font-bold">•</span>
                    <span>{paso}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      ) : vistaActual === 'biblioteca' ? (
        /* ========================================================= */
        /* VISTA: BIBLIOTECA DE EJERCICIOS                           */
        /* ========================================================= */
        <div className="space-y-4 animate-fadeIn">
          <div className={`p-4 rounded-3xl border shadow-sm flex items-center justify-between ${
            tema === 'light' ? 'bg-white border-pink-200 text-zinc-800' : 'bg-zinc-900 border-zinc-800 text-white'
          }`}>
            <button onClick={() => { sound.playClick(); setVistaActual('hub'); }} className="text-xs text-pink-500 font-bold hover:underline">
              ‹ Volver
            </button>
            <span className="text-xs font-black uppercase tracking-wider text-pink-500">Biblioteca de ejercicios</span>
            <span className="w-6"></span>
          </div>

          <div className="relative">
            <input 
              type="text" placeholder="🔍 Buscar ejercicio..." value={busquedaTexto} onChange={(e) => setBusquedaTexto(e.target.value)}
              className={`w-full p-3 rounded-2xl border text-xs outline-none transition ${tema === 'light' ? 'bg-white border-pink-200 text-zinc-900' : 'bg-zinc-900 border-zinc-800 text-white'}`}
            />
          </div>

          <div className="flex gap-1.5 overflow-x-auto pb-1 text-xs no-scrollbar">
            {[
              { key: 'todos', label: 'Todos' },
              { key: 'gluteos', label: 'Glúteos' },
              { key: 'piernas', label: 'Piernas' },
              { key: 'core', label: 'Core' },
              { key: 'postura', label: 'Postura' },
              { key: 'brazos_espalda', label: 'Espalda & Brazos' }
            ].map((cat) => (
              <button
                key={cat.key}
                onClick={() => { sound.playClick(); setCategoriaFiltro(cat.key); }}
                className={`px-3 py-1.5 rounded-xl font-bold uppercase text-[10px] whitespace-nowrap transition ${
                  categoriaFiltro === cat.key ? 'bg-pink-500 text-white shadow' : tema === 'light' ? 'bg-zinc-100 text-zinc-600' : 'bg-zinc-900 text-zinc-400 border border-zinc-800'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>

          <div className="space-y-2.5">
            {ejerciciosFiltrados.map(([id, ej]) => (
              <div
                key={id}
                onClick={() => { sound.playClick(); setEjercicioSeleccionadoId(id); setVistaActual('detalleEjercicio'); }}
                className={`p-3 rounded-2xl border flex items-center gap-3 cursor-pointer transition hover:border-pink-500 shadow-sm ${tema === 'light' ? 'bg-white border-pink-100 text-zinc-800' : 'bg-zinc-900 border-zinc-800 text-white'}`}
              >
                <div className="flex-1 min-w-0">
                  <h4 className="text-xs font-black truncate">{ej.nombre}</h4>
                  <p className="text-[10px] text-pink-500 mt-0.5">{ej.sustitucion ? `Alternativa: ${ej.sustitucion}` : 'Técnica y respiración'} ›</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : vistaActual === 'selectorRutinas' ? (
        /* ========================================================= */
        /* VISTA: MI RUTINA SEMANAL                                  */
        /* ========================================================= */
        <div className="space-y-4 animate-fadeIn">
          <div className={`p-4 rounded-3xl border shadow-sm flex items-center justify-between ${tema === 'light' ? 'bg-white border-pink-200 text-zinc-800' : 'bg-zinc-900 border-zinc-800 text-white'}`}>
            <button onClick={() => { sound.playClick(); setVistaActual('hub'); }} className="text-xs text-pink-500 font-bold hover:underline">‹ Volver</button>
            <span className="text-xs font-black uppercase tracking-wider text-pink-500">Mi rutina semanal</span>
            <span className="w-6"></span>
          </div>
          <div className="space-y-2.5">
            {diasSemana.map((d) => {
              const r = PROGRAMA_SEMANAL[d.key];
              return (
                <div key={d.key} onClick={() => { sound.playClick(); setDiaSeleccionadoKey(d.key); setVistaActual('detalle'); }}
                  className={`p-4 rounded-2xl border flex items-center justify-between cursor-pointer transition hover:border-pink-500 ${tema === 'light' ? 'bg-white border-pink-100 text-zinc-800' : 'bg-zinc-900 border-zinc-800 text-white'}`}
                >
                  <div className="flex items-center gap-3">
                    <span className="text-2xl">{r.icono}</span>
                    <div>
                      <span className="text-[10px] font-black uppercase text-pink-500">{d.label}</span>
                      <h4 className="text-xs font-black">{r.nombre}</h4>
                    </div>
                  </div>
                  <span className="text-xs font-bold text-pink-500">Ver rutina ›</span>
                </div>
              );
            })}
          </div>
        </div>
      ) : vistaActual === 'detalle' ? (
        /* ========================================================= */
        /* VISTA: DETALLE DE RUTINA DIARIA                           */
        /* ========================================================= */
        <div className="space-y-4 animate-fadeIn">
          <div className={`p-3 rounded-3xl border shadow-sm flex justify-between items-center ${tema === 'light' ? 'bg-white border-pink-200 text-zinc-800' : 'bg-zinc-900 border-zinc-800 text-white'}`}>
            <button onClick={() => setVistaActual('selectorRutinas')} className="text-xs text-pink-500 font-bold hover:underline">‹ Volver a la semana</button>
          </div>

          <div className={`p-5 rounded-3xl border space-y-3 ${tema === 'light' ? 'bg-white border-pink-200 text-zinc-900' : 'bg-zinc-900 border-zinc-800 text-white'}`}>
            <h2 className="text-base font-black">{rutinaActual.icono} {rutinaActual.nombre}</h2>
            
            <div className="space-y-1.5 pt-1">
              <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wide">Elige la versión según tu tiempo:</span>
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => { sound.playClick(); setModoSeleccionado('completa'); }}
                  className={`py-2.5 rounded-xl text-xs font-black transition flex flex-col items-center ${
                    modoSeleccionado === 'completa' ? 'bg-pink-500 text-white shadow-md' : tema === 'light' ? 'bg-pink-50/60 text-zinc-600 border border-pink-100' : 'bg-zinc-800 text-zinc-400'
                  }`}
                >
                  <span>Rutina completa</span>
                  <span className="text-[9px] opacity-80 font-normal">30–40 min ({rutinaActual.ejerciciosIds.length} ejercicios)</span>
                </button>
                <button
                  onClick={() => { sound.playClick(); setModoSeleccionado('15min'); }}
                  className={`py-2.5 rounded-xl text-xs font-black transition flex flex-col items-center ${
                    modoSeleccionado === '15min' ? 'bg-pink-500 text-white shadow-md' : tema === 'light' ? 'bg-pink-50/60 text-zinc-600 border border-pink-100' : 'bg-zinc-800 text-zinc-400'
                  }`}
                >
                  <span>Rutina rápida</span>
                  <span className="text-[9px] opacity-80 font-normal">15–20 min ({rutinaActual.ejerciciosCortosIds.length} ejercicios)</span>
                </button>
              </div>
            </div>

            <div className={`p-3 rounded-2xl border text-xs space-y-2 ${tema === 'light' ? 'bg-pink-50/40 border-pink-100' : 'bg-zinc-950/50 border-zinc-800'}`}>
              <div className="flex justify-between items-center cursor-pointer font-bold" onClick={() => setMostrarCalentamiento(!mostrarCalentamiento)}>
                <span>🔥 Calentamiento previo (3–5 min)</span>
                <span className="text-pink-500">{mostrarCalentamiento ? '▲' : '▼'}</span>
              </div>
              {mostrarCalentamiento && (
                <div className="pl-2 pt-1 space-y-1 text-[11px] border-t border-pink-200/40 text-zinc-500">
                  <p>• Rotación de tobillos y muñecas (30s).</p>
                  <p>• Círculos de cadera amplios (10 reps por lado).</p>
                  <p>• Sentadillas suaves sin peso a ritmo lento (10 reps).</p>
                </div>
              )}
            </div>
          </div>

          <div className="space-y-2">
            <h3 className="text-xs font-black uppercase text-pink-500 tracking-wider px-1">
              Ejercicios ({modoSeleccionado === 'completa' ? 'Versión Completa' : 'Versión Rápida'})
            </h3>
            {listaEjerciciosHub.map((item: { id: string; series: number; reps: string | number }, idx: number) => {
              const ejBase = BIBLIOTECA_EJERCICIOS[item.id];
              return (
                <div key={item.id + idx} className={`p-3.5 rounded-2xl border space-y-1 ${tema === 'light' ? 'bg-white border-pink-100 text-zinc-800 shadow-sm' : 'bg-zinc-900 border-zinc-800 text-white'}`}>
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-black">{idx + 1}. {ejBase?.nombre}</h4>
                    <span className="text-[10px] font-bold text-pink-500">{item.series} × {item.reps}</span>
                  </div>
                  {ejBase?.sustitucion && (
                    <div className="text-[10px] text-pink-500 bg-pink-50 dark:bg-zinc-800/60 px-2 py-0.5 rounded-lg inline-block border border-pink-100 dark:border-zinc-800">
                      💡 Alternativa: <b>{ejBase.sustitucion}</b>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <button onClick={() => { sound.playPorNombre('chime_floral'); setIniciandoEntrenamiento(true); }}
            className="w-full py-4 bg-pink-500 hover:bg-pink-600 text-white font-black rounded-2xl text-xs shadow-xl shadow-pink-500/30 transition flex items-center justify-center gap-2"
          >
            <span>▶ Empezar rutina ({modoSeleccionado === 'completa' ? 'Completa' : 'Rápida'})</span>
          </button>
        </div>
      ) : (
        /* ========================================================= */
        /* VISTA: HUB PRINCIPAL                                      */
        /* ========================================================= */
        <div className="space-y-4 animate-fadeIn">
          <div className={`p-4 rounded-3xl border shadow-sm flex justify-between items-center ${
            tema === 'light' ? 'bg-white border-pink-200 text-zinc-800' : 'bg-zinc-900 border-zinc-800 text-white'
          }`}>
            <div>
              <div className="flex items-center gap-1.5"><h1 className="text-base font-black">Cuerpo & Salud</h1><span>🌸</span></div>
              <p className={`text-[11px] ${tema === 'light' ? 'text-zinc-500' : 'text-zinc-400'}`}>Tu espacio para entrenar, cuidar tu movilidad y seguir tus hábitos físicos.</p>
            </div>
            <button type="button" onClick={onVolver} className="text-xs text-pink-500 font-bold hover:underline">‹ Inicio</button>
          </div>

          {sesionPendiente && (
            <div className={`p-4 rounded-3xl border shadow-lg space-y-3 ${
              tema === 'light' ? 'bg-pink-50 border-pink-300 text-zinc-900' : 'bg-zinc-900 border-pink-500/50 text-white'
            }`}>
              <div className="flex items-center gap-2">
                <span className="text-xl">⚡</span>
                <div>
                  <h3 className="text-xs font-black uppercase text-pink-500">Sesión en pausa</h3>
                  <p className="text-xs text-zinc-600 dark:text-zinc-300">Progreso en <b>{sesionPendiente.rutinaNombre}</b> (Ejercicio {sesionPendiente.indice + 1}).</p>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button onClick={() => setIniciandoEntrenamiento(true)} className="py-2 bg-pink-500 text-white font-black text-xs rounded-xl">Retomar</button>
                <button onClick={limpiarRespaldo} className={`py-2 font-bold text-xs rounded-xl ${tema === 'light' ? 'bg-pink-100 text-zinc-700 hover:bg-pink-200' : 'bg-zinc-800 text-zinc-300'}`}>Descartar</button>
              </div>
            </div>
          )}

          {/* 🍑 1. ENTRENAMIENTO DE HOY */}
          <div className={`p-5 rounded-3xl border space-y-4 shadow-sm ${
            tema === 'light' ? 'bg-gradient-to-br from-rose-50/70 via-white to-pink-50/70 border-pink-200 text-zinc-800' : 'bg-zinc-900 border-zinc-800 text-white'
          }`}>
            <div>
              <span className="text-[10px] font-extrabold text-pink-500 uppercase tracking-wider block">Hoy · {rutinaHoy.dia}</span>
              <h2 className="text-base font-black mt-0.5">{rutinaHoy.icono} {rutinaHoy.nombre}</h2>
            </div>

            <div className="space-y-2 pt-1">
              <button
                onClick={() => { 
                  setDiaSeleccionadoKey(diaHoyKey === 'domingo' || diaHoyKey === 'sabado' ? 'lunes' : diaHoyKey);
                  setModoSeleccionado('completa'); 
                  sound.playClick(); 
                  setIniciandoEntrenamiento(true);
                }}
                className="w-full py-3 bg-pink-500 hover:bg-pink-600 text-white font-black rounded-2xl text-xs shadow-md flex justify-between px-4 items-center transition"
              >
                <span>Rutina completa (30–40 min)</span>
                <span className="bg-pink-600 px-3 py-1 rounded-xl text-[11px]">Empezar ›</span>
              </button>

              <button
                onClick={() => { 
                  setDiaSeleccionadoKey(diaHoyKey === 'domingo' || diaHoyKey === 'sabado' ? 'lunes' : diaHoyKey);
                  setModoSeleccionado('15min'); 
                  sound.playClick(); 
                  setIniciandoEntrenamiento(true);
                }}
                className={`w-full py-3 font-bold rounded-2xl text-xs border flex justify-between px-4 items-center transition ${
                  tema === 'light' ? 'bg-white border-pink-200 text-zinc-700 hover:bg-pink-50' : 'bg-zinc-950 border-zinc-800 text-zinc-300'
                }`}
              >
                <span>Rutina rápida (15–20 min)</span>
                <span className="text-pink-500 text-[11px]">Empezar ›</span>
              </button>
            </div>
          </div>

          {/* 📅 2. MI RUTINA SEMANAL */}
          <div onClick={() => { sound.playClick(); setVistaActual('selectorRutinas'); }}
            className={`p-4 rounded-3xl border shadow-sm cursor-pointer transition hover:border-pink-500 flex justify-between items-center ${
              tema === 'light' ? 'bg-white border-pink-200 text-zinc-800' : 'bg-zinc-900 border-zinc-800 text-white'
            }`}
          >
            <div>
              <h3 className="text-xs font-black uppercase text-pink-500 tracking-wider">📅 Mi rutina semanal</h3>
              <p className={`text-xs mt-0.5 ${tema === 'light' ? 'text-zinc-500' : 'text-zinc-400'}`}>Tus 5 días de entrenamiento.</p>
            </div>
            <span className="text-pink-500 text-xs font-bold">Ver más ›</span>
          </div>

          {/* 🧘 3. MOVIMIENTO */}
          <div onClick={() => { sound.playClick(); setVistaActual('movimiento'); }}
            className={`p-4 rounded-3xl border shadow-sm cursor-pointer transition hover:border-pink-500 flex justify-between items-center ${
              tema === 'light' ? 'bg-white border-pink-200 text-zinc-800' : 'bg-zinc-900 border-zinc-800 text-white'
            }`}
          >
            <div>
              <h3 className="text-xs font-black uppercase text-pink-500 tracking-wider">🧘 Movimiento</h3>
              <p className={`text-xs mt-0.5 ${tema === 'light' ? 'text-zinc-500' : 'text-zinc-400'}`}>Postura, movilidad y estiramientos opcionales.</p>
            </div>
            <span className="text-pink-500 text-xs font-bold">Ver más ›</span>
          </div>

          {/* 🩺 4. ADAPTACIONES POR LESIONES */}
          <div onClick={() => { sound.playClick(); setVistaActual('selectorLesiones'); }}
            className={`p-4 rounded-3xl border shadow-sm cursor-pointer transition hover:border-pink-500 flex justify-between items-center ${
              tema === 'light' ? 'bg-white border-pink-200 text-zinc-800' : 'bg-zinc-900 border-zinc-800 text-white'
            }`}
          >
            <div>
              <h3 className="text-xs font-black uppercase text-pink-500 tracking-wider">🩺 ¿Qué te pasa? (Lesiones)</h3>
              <p className={`text-xs mt-0.5 ${tema === 'light' ? 'text-zinc-500' : 'text-zinc-400'}`}>Adaptaciones y rutinas recomendadas.</p>
            </div>
            <span className="text-pink-500 text-xs font-bold">Ver más ›</span>
          </div>

          {/* 📚 5. EJERCICIOS */}
          <div onClick={() => { sound.playClick(); setVistaActual('biblioteca'); }}
            className={`p-4 rounded-3xl border shadow-sm cursor-pointer transition hover:border-pink-500 flex justify-between items-center ${
              tema === 'light' ? 'bg-white border-pink-200 text-zinc-800' : 'bg-zinc-900 border-zinc-800 text-white'
            }`}
          >
            <div>
              <h3 className="text-xs font-black uppercase text-pink-500 tracking-wider">📚 Ejercicios</h3>
              <p className={`text-xs mt-0.5 ${tema === 'light' ? 'text-zinc-500' : 'text-zinc-400'}`}>Biblioteca, técnica y variaciones.</p>
            </div>
            <span className="text-pink-500 text-xs font-bold">Ver más ›</span>
          </div>

          {/* 🌱 6. CUIDADO DIARIO (Muestra entrenamientos y horas de sueño reales con opción de registrar) */}
          <div className={`p-4 rounded-3xl border shadow-sm space-y-2 ${
            tema === 'light' ? 'bg-white border-pink-200 text-zinc-800' : 'bg-zinc-900 border-zinc-800 text-white'
          }`}>
            <div className="flex justify-between items-center">
              <h3 className="text-xs font-black uppercase text-pink-500 tracking-wider">🌱 Cuidado diario</h3>
              <button 
                type="button"
                onClick={() => setMostrarModalHorasSueno(true)}
                className="text-[10px] font-bold text-pink-500 hover:underline"
              >
                + Registrar horas 🌙
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2 text-center text-xs pt-1">
              <div className={`p-2 rounded-xl border ${tema === 'light' ? 'bg-pink-50/50 border-pink-100 text-zinc-800' : 'bg-zinc-800/50 border-zinc-800 text-white'}`}>
                <span className="block text-[10px] text-zinc-400">🍑 Entrenamientos hoy</span>
                <span className="font-black text-pink-500 text-sm">{entrenamientosHoyCount} completados</span>
              </div>
              <div className={`p-2 rounded-xl border ${tema === 'light' ? 'bg-pink-50/50 border-pink-100 text-zinc-800' : 'bg-zinc-800/50 border-zinc-800 text-white'}`}>
                <span className="block text-[10px] text-zinc-400">🌙 Descanso</span>
                <span className="font-black text-pink-500 text-sm">{horasSuenoTexto}</span>
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};