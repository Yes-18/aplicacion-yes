import React, { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, type PendienteAcademico, type ProyectoUniversitario } from '../db/database';
import { getLocalDateISO } from '../utils/date';
import { useTheme } from '../context/useTheme';
import { BackHomeButton } from './BackHomeButton';
import { AppIcon } from './AppIcon';
import DateTimePicker from './DateTimePicker';
import {
  DEFAULT_CAREER_MODULE_CONFIG,
  saveCareerModuleConfig,
  useCareerModuleConfig,
} from '../hooks/useCareerModuleConfig';

type SeccionCarrera = 'resumen' | 'universidad' | 'proyectos' | 'estudio' | 'ajustes';
type TipoPendiente = PendienteAcademico['tipo'];
type HabilidadEstudio = 'Python' | 'Ciberseguridad' | 'Inglés' | 'Otra';

const nombresTipo: Record<TipoPendiente, string> = {
  tarea: 'Tarea',
  examen: 'Examen',
  fecha_importante: 'Fecha importante',
};

const fechaLegible = (fecha: string) => new Date(`${fecha}T12:00:00`).toLocaleDateString('es-ES', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
});

interface CarreraEstudioViewProps {
  onVolver: () => void;
}

export const CarreraEstudioView: React.FC<CarreraEstudioViewProps> = ({ onVolver }) => {
  const { tema } = useTheme();
  const config = useCareerModuleConfig();
  const hoyISO = getLocalDateISO();
  const [seccion, setSeccion] = useState<SeccionCarrera>('resumen');
  const [nombreMateria, setNombreMateria] = useState('');
  const [tituloPendiente, setTituloPendiente] = useState('');
  const [tipoPendiente, setTipoPendiente] = useState<TipoPendiente>('tarea');
  const [materiaPendiente, setMateriaPendiente] = useState('');
  const [fechaPendiente, setFechaPendiente] = useState(hoyISO);
  const [prioridadPendiente, setPrioridadPendiente] = useState<PendienteAcademico['prioridad']>('media');
  const [nombreProyecto, setNombreProyecto] = useState('');
  const [notasProyecto, setNotasProyecto] = useState('');
  const [temaEstudio, setTemaEstudio] = useState('');
  const [habilidadEstudio, setHabilidadEstudio] = useState<HabilidadEstudio>('Python');
  const [minutosEstudio, setMinutosEstudio] = useState('30');
  const [fechasReprogramacion, setFechasReprogramacion] = useState<Record<number, string>>({});
  const [error, setError] = useState('');
  const [nombrePersonalizado, setNombrePersonalizado] = useState(config.nombre);
  const [descripcionPersonalizada, setDescripcionPersonalizada] = useState(config.descripcion);

  const materias = useLiveQuery(() => db.materiasAcademicas.orderBy('nombre').toArray(), []) ?? [];
  const pendientes = useLiveQuery(() => db.pendientesAcademicos.orderBy('fecha').toArray(), []) ?? [];
  const proyectos = useLiveQuery(() => db.proyectosUniversitarios.orderBy('actualizadoEn').reverse().toArray(), []) ?? [];
  const sesiones = useLiveQuery(() => db.sesionesEstudio.orderBy('timestamp').reverse().toArray(), []) ?? [];
  const pendientesActivos = pendientes.filter(pendiente => !pendiente.completado);
  const minutosHoy = sesiones
    .filter(sesion => sesion.fecha === hoyISO)
    .reduce((total, sesion) => total + sesion.minutos, 0);

  const cardBg = tema === 'light'
    ? 'bg-white border-blue-100 text-zinc-900'
    : 'bg-zinc-900 border-zinc-800 text-white';
  const inputStyle = `w-full rounded-xl border px-3 py-2 text-xs outline-none focus:border-blue-400 ${
    tema === 'light'
      ? 'bg-white border-zinc-200 text-zinc-800'
      : 'bg-zinc-950 border-zinc-700 text-zinc-100'
  }`;
  const mutedText = tema === 'light' ? 'text-zinc-500' : 'text-zinc-400';

  const reportarError = (accion: string, causa: unknown) => {
    console.error(`No se pudo ${accion} en Carrera & Estudio.`, causa);
    setError(`No se pudo ${accion}. Inténtalo de nuevo.`);
  };

  const agregarMateria = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nombre = nombreMateria.trim();
    if (!nombre) return;
    try {
      await db.materiasAcademicas.add({ nombre, creadoEn: Date.now() });
      setNombreMateria('');
      setError('');
    } catch (causa) {
      reportarError('guardar la materia', causa);
    }
  };

  const agregarPendiente = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const titulo = tituloPendiente.trim();
    if (!titulo || !fechaPendiente) return;
    try {
      await db.pendientesAcademicos.add({
        titulo,
        tipo: tipoPendiente,
        materiaId: materiaPendiente ? Number(materiaPendiente) : undefined,
        fecha: fechaPendiente,
        prioridad: prioridadPendiente,
        completado: false,
      });
      setTituloPendiente('');
      setError('');
    } catch (causa) {
      reportarError('guardar el pendiente', causa);
    }
  };

  const cambiarPendiente = async (id: number, cambios: Partial<PendienteAcademico>) => {
    try {
      await db.pendientesAcademicos.update(id, cambios);
      setError('');
    } catch (causa) {
      reportarError('actualizar el pendiente', causa);
    }
  };

  const agregarProyecto = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nombre = nombreProyecto.trim();
    if (!nombre) return;
    try {
      await db.proyectosUniversitarios.add({
        nombre,
        etapa: 'Idea',
        notas: notasProyecto.trim() || undefined,
        progreso: 0,
        actualizadoEn: Date.now(),
      });
      setNombreProyecto('');
      setNotasProyecto('');
      setError('');
    } catch (causa) {
      reportarError('guardar el proyecto', causa);
    }
  };

  const actualizarProyecto = async (proyecto: ProyectoUniversitario, cambios: Partial<ProyectoUniversitario>) => {
    if (!proyecto.id) return;
    try {
      await db.proyectosUniversitarios.update(proyecto.id, { ...cambios, actualizadoEn: Date.now() });
      setError('');
    } catch (causa) {
      reportarError('actualizar el proyecto', causa);
    }
  };

  const agregarSesion = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const tema = temaEstudio.trim();
    const minutos = Number(minutosEstudio);
    if (!tema || !Number.isInteger(minutos) || minutos < 1 || minutos > 1440) return;
    try {
      await db.sesionesEstudio.add({
        fecha: hoyISO,
        tema,
        habilidad: habilidadEstudio,
        minutos,
        timestamp: Date.now(),
      });
      setTemaEstudio('');
      setError('');
    } catch (causa) {
      reportarError('guardar la sesión de estudio', causa);
    }
  };

  const eliminarRegistro = async (tabla: 'materia' | 'pendiente' | 'proyecto' | 'sesion', id: number) => {
    try {
      if (tabla === 'materia') {
        await db.transaction('rw', db.materiasAcademicas, db.pendientesAcademicos, async () => {
          await db.pendientesAcademicos.where('materiaId').equals(id).modify({ materiaId: undefined });
          await db.materiasAcademicas.delete(id);
        });
      } else if (tabla === 'pendiente') {
        await db.pendientesAcademicos.delete(id);
      } else if (tabla === 'proyecto') {
        await db.proyectosUniversitarios.delete(id);
      } else {
        await db.sesionesEstudio.delete(id);
      }
      setError('');
    } catch (causa) {
      reportarError('eliminar el registro', causa);
    }
  };

  const guardarConfiguracion = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nombre = nombrePersonalizado.trim();
    const descripcion = descripcionPersonalizada.trim();
    if (!nombre || !descripcion) {
      setError('El nombre y la descripción no pueden quedar vacíos.');
      return;
    }
    try {
      saveCareerModuleConfig({ ...config, nombre, descripcion });
      setError('');
    } catch (causa) {
      reportarError('guardar la configuración del módulo', causa);
    }
  };

  const cambiarVisibilidad = (campo: 'mostrarUniversidad' | 'mostrarProyectos' | 'mostrarEstudio', visible: boolean) => {
    try {
      saveCareerModuleConfig({ ...config, [campo]: visible });
      if (!visible && (
        (campo === 'mostrarUniversidad' && seccion === 'universidad')
        || (campo === 'mostrarProyectos' && seccion === 'proyectos')
        || (campo === 'mostrarEstudio' && seccion === 'estudio')
      )) {
        setSeccion('ajustes');
      }
      setError('');
    } catch (causa) {
      reportarError('actualizar las secciones del módulo', causa);
    }
  };

  const botonesSeccion: { id: SeccionCarrera; texto: string; icono: string }[] = [
    { id: 'resumen', texto: 'Resumen', icono: '✨' },
    ...(config.mostrarUniversidad ? [{ id: 'universidad' as const, texto: 'Universidad', icono: '🎓' }] : []),
    ...(config.mostrarProyectos ? [{ id: 'proyectos' as const, texto: 'Proyectos', icono: '🧩' }] : []),
    ...(config.mostrarEstudio ? [{ id: 'estudio' as const, texto: 'Estudio', icono: '📚' }] : []),
    { id: 'ajustes', texto: 'Ajustes', icono: '⚙️' },
  ];

  return (
    <div className="career-view w-full max-w-4xl mx-auto space-y-4 pb-28 animate-fadeIn">
      <header className={`p-4 sm:p-6 rounded-3xl border shadow-sm ${
        tema === 'light'
          ? 'bg-gradient-to-br from-blue-50 via-white to-blue-50 border-blue-200 text-zinc-900'
          : 'bg-gradient-to-br from-blue-950/70 via-zinc-900 to-blue-950/40 border-blue-900/80 text-white'
      }`}>
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2.5">
              <BackHomeButton onClick={onVolver} color="blue" />
              <div>
                <p className="text-[10px] sm:text-xs uppercase tracking-widest font-bold text-blue-600">{config.descripcion}</p>
                <h1 className="text-lg sm:text-2xl font-black mt-0.5 flex items-center gap-1.5">{config.nombre} <AppIcon icon="💼" color="#2563EB" /></h1>
              </div>
            </div>
            <p className={`text-xs sm:text-sm mt-1 ${mutedText}`}>Avanza a tu ritmo, un paso a la vez.</p>
          </div>
          <span className="text-2xl sm:text-3xl"><AppIcon icon="📖" color="#2563EB" /></span>
        </div>
        <div className="grid grid-cols-3 gap-2 sm:gap-3 mt-4 text-center">
          <div className="rounded-2xl bg-blue-600/10 p-2 sm:p-3">
            <strong className="block text-sm sm:text-lg text-blue-600">{pendientesActivos.length}</strong>
            <span className={`text-[9px] sm:text-xs ${mutedText}`}>Pendientes</span>
          </div>
          <div className="rounded-2xl bg-violet-500/10 p-2 sm:p-3">
            <strong className="block text-sm sm:text-lg text-violet-500">{proyectos.length}</strong>
            <span className={`text-[9px] sm:text-xs ${mutedText}`}>Proyectos</span>
          </div>
          <div className="rounded-2xl bg-blue-600/10 p-2 sm:p-3">
            <strong className="block text-sm sm:text-lg text-blue-600">{minutosHoy}</strong>
            <span className={`text-[9px] sm:text-xs ${mutedText}`}>Min de estudio hoy</span>
          </div>
        </div>
      </header>

      <nav className="grid gap-1.5 sm:gap-2" style={{ gridTemplateColumns: `repeat(${botonesSeccion.length}, minmax(0, 1fr))` }}>
        {botonesSeccion.map(boton => (
          <button
            key={boton.id}
            type="button"
            onClick={() => setSeccion(boton.id)}
            className={`rounded-xl py-2 sm:py-2.5 text-[10px] sm:text-xs font-bold transition flex flex-col items-center justify-center gap-0.5 sm:gap-1 ${
              seccion === boton.id
                ? 'bg-blue-600 text-white shadow-sm'
                : tema === 'light' ? 'bg-white text-zinc-500 border border-zinc-200 hover:bg-zinc-50' : 'bg-zinc-900 text-zinc-400 border border-zinc-800 hover:bg-zinc-800'
            }`}
          >
            <span className="text-base sm:text-lg"><AppIcon icon={boton.icono} /></span>
            <span className="truncate">{boton.texto}</span>
          </button>
        ))}
      </nav>

      {error && (
        <p role="alert" className="rounded-xl bg-rose-500/10 border border-rose-500/30 p-3 text-xs text-rose-500">
          {error}
        </p>
      )}

      {seccion === 'ajustes' && (
        <section className={`p-4 rounded-3xl border space-y-4 ${cardBg}`}>
          <div>
            <h2 className="text-sm font-black">Adapta este espacio ⚙️</h2>
            <p className={`text-xs mt-1 ${mutedText}`}>
              Puedes cambiar su nombre o esconder secciones. Ocultarlas no elimina tus registros; puedes volver a mostrarlas cuando quieras.
            </p>
          </div>
          <form onSubmit={guardarConfiguracion} className="space-y-3">
            <label className="block space-y-1">
              <span className="text-xs font-semibold">Nombre del módulo</span>
              <input
                className={inputStyle}
                value={nombrePersonalizado}
                onChange={event => setNombrePersonalizado(event.target.value)}
                maxLength={40}
                required
              />
            </label>
            <label className="block space-y-1">
              <span className="text-xs font-semibold">Descripción breve</span>
              <input
                className={inputStyle}
                value={descripcionPersonalizada}
                onChange={event => setDescripcionPersonalizada(event.target.value)}
                maxLength={80}
                required
              />
            </label>
            <button type="submit" className="w-full rounded-xl bg-blue-600 py-2.5 text-xs font-bold text-white">
              Guardar nombre y descripción
            </button>
          </form>

          <div className="space-y-2 border-t border-zinc-200/50 dark:border-zinc-800 pt-3">
            <p className="text-xs font-bold">Secciones visibles</p>
            {([
              ['mostrarUniversidad', 'Universidad, materias y fechas'],
              ['mostrarProyectos', 'Proyectos por etapas'],
              ['mostrarEstudio', 'Sesiones de estudio y habilidades'],
            ] as const).map(([campo, texto]) => (
              <label key={campo} className="flex items-center justify-between gap-3 rounded-xl bg-blue-600/5 p-3 text-xs">
                <span>{texto}</span>
                <input
                  type="checkbox"
                  checked={config[campo]}
                  onChange={event => cambiarVisibilidad(campo, event.target.checked)}
                  className="h-4 w-4 accent-blue-600"
                />
              </label>
            ))}
          </div>
          <button
            type="button"
            onClick={() => {
              setNombrePersonalizado(DEFAULT_CAREER_MODULE_CONFIG.nombre);
              setDescripcionPersonalizada(DEFAULT_CAREER_MODULE_CONFIG.descripcion);
              try {
                saveCareerModuleConfig(DEFAULT_CAREER_MODULE_CONFIG);
                setError('');
              } catch (causa) {
                reportarError('restablecer la configuración del módulo', causa);
              }
            }}
            className={`text-xs font-semibold ${mutedText}`}
          >
            Restablecer nombre y secciones iniciales
          </button>
        </section>
      )}

      {seccion === 'resumen' && (
        <section className={`p-4 rounded-3xl border space-y-3 ${cardBg}`}>
          <h2 className="text-sm font-black">Tu espacio académico 🌱</h2>
          <p className={`text-xs ${mutedText}`}>
            Aquí puedes organizar tus materias, fechas importantes, proyectos y sesiones. Tus registros se guardan en este dispositivo.
          </p>
          <div className="space-y-2">
            {pendientesActivos.slice(0, 4).map(pendiente => (
              <div key={pendiente.id} className="flex items-center gap-2 rounded-2xl bg-blue-600/5 p-3">
                <span>{pendiente.tipo === 'examen' ? '📝' : pendiente.tipo === 'tarea' ? '📌' : '🗓️'}</span>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-bold truncate">{pendiente.titulo}</p>
                  <p className={`text-[10px] ${mutedText}`}>{fechaLegible(pendiente.fecha)}</p>
                </div>
                <span className={`text-[9px] font-bold ${pendiente.prioridad === 'alta' ? 'text-rose-500' : 'text-blue-600'}`}>
                  {pendiente.prioridad}
                </span>
              </div>
            ))}
            {pendientesActivos.length === 0 && (
              <p className={`text-xs text-center py-3 ${mutedText}`}>No tienes pendientes académicos. Puedes agregar uno en Universidad.</p>
            )}
          </div>
          <button
            type="button"
            onClick={() => setSeccion(config.mostrarUniversidad ? 'universidad' : 'ajustes')}
            className="text-xs font-bold text-blue-600"
          >
            {config.mostrarUniversidad ? 'Organizar universidad →' : 'Configurar este espacio →'}
          </button>
        </section>
      )}

      {seccion === 'universidad' && config.mostrarUniversidad && (
        <>
          <section className={`p-4 rounded-3xl border space-y-3 ${cardBg}`}>
            <h2 className="text-sm font-black">Materias 🎓</h2>
            <form onSubmit={agregarMateria} className="flex gap-2">
              <input aria-label="Nombre de la materia" className={inputStyle} value={nombreMateria} onChange={event => setNombreMateria(event.target.value)} placeholder="Ej. Redes de computadoras" required maxLength={80} />
              <button className="px-4 rounded-xl bg-blue-600 text-white text-xs font-bold" type="submit">Agregar</button>
            </form>
            <div className="space-y-2">
              {materias.map(materia => (
                <div key={materia.id} className="flex justify-between items-center rounded-xl bg-blue-600/5 px-3 py-2">
                  <span className="text-xs font-semibold">{materia.nombre}</span>
                  <button type="button" onClick={() => materia.id && eliminarRegistro('materia', materia.id)} className="text-xs text-zinc-400 hover:text-rose-500" aria-label={`Eliminar ${materia.nombre}`}>×</button>
                </div>
              ))}
              {materias.length === 0 && <p className={`text-xs ${mutedText}`}>Agrega tus materias para asociarlas a tus pendientes.</p>}
            </div>
          </section>

          <section className={`p-4 rounded-3xl border space-y-3 ${cardBg}`}>
            <h2 className="text-sm font-black">Tareas, exámenes y fechas 📅</h2>
            <form onSubmit={agregarPendiente} className="space-y-2">
              <input aria-label="Título del pendiente" className={inputStyle} value={tituloPendiente} onChange={event => setTituloPendiente(event.target.value)} placeholder="¿Qué necesitas recordar?" required maxLength={120} />
              <div className="grid grid-cols-2 gap-2">
                <select aria-label="Tipo de pendiente" className={inputStyle} value={tipoPendiente} onChange={event => setTipoPendiente(event.target.value as TipoPendiente)}>
                  <option value="tarea">Tarea</option>
                  <option value="examen">Examen</option>
                  <option value="fecha_importante">Fecha importante</option>
                </select>
                <select aria-label="Prioridad" className={inputStyle} value={prioridadPendiente} onChange={event => setPrioridadPendiente(event.target.value as PendienteAcademico['prioridad'])}>
                  <option value="alta">Prioridad alta</option>
                  <option value="media">Prioridad media</option>
                  <option value="baja">Prioridad baja</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <DateTimePicker aria-label="Fecha límite" type="date" className={inputStyle} value={fechaPendiente} onChange={setFechaPendiente} required />
                <select aria-label="Materia" className={inputStyle} value={materiaPendiente} onChange={event => setMateriaPendiente(event.target.value)}>
                  <option value="">Sin materia</option>
                  {materias.map(materia => <option key={materia.id} value={materia.id}>{materia.nombre}</option>)}
                </select>
              </div>
              <button className="w-full rounded-xl bg-blue-600 py-2.5 text-xs font-bold text-white" type="submit">Guardar pendiente</button>
            </form>
            <div className="space-y-2">
              {pendientes.map(pendiente => (
                <div key={pendiente.id} className={`rounded-2xl border p-3 ${tema === 'light' ? 'border-zinc-100 bg-zinc-50' : 'border-zinc-800 bg-zinc-950'}`}>
                  <div className="flex items-start gap-2">
                    <input type="checkbox" checked={pendiente.completado} onChange={event => pendiente.id && cambiarPendiente(pendiente.id, { completado: event.target.checked })} aria-label={`Marcar ${pendiente.titulo} como completado`} className="mt-1 accent-blue-600" />
                    <div className="min-w-0 flex-1">
                      <p className={`text-xs font-bold ${pendiente.completado ? 'line-through opacity-50' : ''}`}>{pendiente.titulo}</p>
                      <p className={`text-[10px] ${mutedText}`}>
                        {nombresTipo[pendiente.tipo]} · {fechaLegible(pendiente.fecha)} · {pendiente.prioridad}
                        {materias.find(materia => materia.id === pendiente.materiaId)?.nombre && ` · ${materias.find(materia => materia.id === pendiente.materiaId)?.nombre}`}
                      </p>
                    </div>
                    <button type="button" onClick={() => pendiente.id && eliminarRegistro('pendiente', pendiente.id)} className="text-xs text-zinc-400 hover:text-rose-500" aria-label={`Eliminar ${pendiente.titulo}`}>×</button>
                  </div>
                  {!pendiente.completado && pendiente.id && (
                    <div className="flex gap-2 mt-2 pl-6">
                      <DateTimePicker
                        type="date"
                        aria-label={`Nueva fecha para ${pendiente.titulo}`}
                        className={`${inputStyle} py-1`}
                        min={hoyISO}
                        value={fechasReprogramacion[pendiente.id] ?? pendiente.fecha}
                        onChange={fecha => setFechasReprogramacion(actual => ({ ...actual, [pendiente.id!]: fecha }))}
                      />
                      <button
                        type="button"
                        onClick={() => cambiarPendiente(pendiente.id!, { fecha: fechasReprogramacion[pendiente.id!] ?? pendiente.fecha })}
                        className="shrink-0 rounded-lg bg-blue-600/10 px-2 text-[10px] font-bold text-blue-600"
                      >
                        Reprogramar
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </section>
        </>
      )}

      {seccion === 'proyectos' && config.mostrarProyectos && (
        <section className={`p-4 rounded-3xl border space-y-3 ${cardBg}`}>
          <h2 className="text-sm font-black">Proyectos por etapas 🧩</h2>
          <form onSubmit={agregarProyecto} className="space-y-2">
            <input aria-label="Nombre del proyecto" className={inputStyle} value={nombreProyecto} onChange={event => setNombreProyecto(event.target.value)} placeholder="Nombre del proyecto" required maxLength={100} />
            <textarea aria-label="Notas del proyecto" className={`${inputStyle} min-h-16 resize-y`} value={notasProyecto} onChange={event => setNotasProyecto(event.target.value)} placeholder="Idea o siguiente paso (opcional)" maxLength={500} />
            <button type="submit" className="w-full rounded-xl bg-blue-600 py-2.5 text-xs font-bold text-white">Crear proyecto</button>
          </form>
          <div className="space-y-3">
            {proyectos.map(proyecto => (
              <article key={proyecto.id} className={`rounded-2xl border p-3 space-y-2 ${tema === 'light' ? 'border-zinc-100 bg-zinc-50' : 'border-zinc-800 bg-zinc-950'}`}>
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-xs font-bold">{proyecto.nombre}</h3>
                  <button type="button" onClick={() => proyecto.id && eliminarRegistro('proyecto', proyecto.id)} className="text-xs text-zinc-400 hover:text-rose-500" aria-label={`Eliminar ${proyecto.nombre}`}>×</button>
                </div>
                {proyecto.notas && <p className={`text-[10px] ${mutedText}`}>{proyecto.notas}</p>}
                <select aria-label={`Etapa de ${proyecto.nombre}`} className={inputStyle} value={proyecto.etapa} onChange={event => actualizarProyecto(proyecto, { etapa: event.target.value })}>
                  <option>Idea</option>
                  <option>Planificación</option>
                  <option>En desarrollo</option>
                  <option>En revisión</option>
                  <option>Completado</option>
                </select>
                <div className="flex items-center gap-2">
                  <input aria-label={`Avance de ${proyecto.nombre}`} type="range" min="0" max="100" step="5" value={proyecto.progreso} onChange={event => actualizarProyecto(proyecto, { progreso: Number(event.target.value) })} className="w-full accent-blue-600" />
                  <span className="w-9 text-right text-[10px] font-bold text-blue-600">{proyecto.progreso}%</span>
                </div>
              </article>
            ))}
            {proyectos.length === 0 && <p className={`text-xs text-center py-3 ${mutedText}`}>Tus proyectos y su avance aparecerán aquí.</p>}
          </div>
        </section>
      )}

      {seccion === 'estudio' && config.mostrarEstudio && (
        <>
          <section className={`p-4 rounded-3xl border space-y-3 ${cardBg}`}>
            <h2 className="text-sm font-black">Registrar sesión de estudio 📚</h2>
            <form onSubmit={agregarSesion} className="space-y-2">
              <input aria-label="Tema repasado" className={inputStyle} value={temaEstudio} onChange={event => setTemaEstudio(event.target.value)} placeholder="Tema que repasaste" required maxLength={120} />
              <div className="grid grid-cols-2 gap-2">
                <select aria-label="Habilidad practicada" className={inputStyle} value={habilidadEstudio} onChange={event => setHabilidadEstudio(event.target.value as HabilidadEstudio)}>
                  <option>Python</option>
                  <option>Ciberseguridad</option>
                  <option>Inglés</option>
                  <option>Otra</option>
                </select>
                <input aria-label="Duración en minutos" type="number" min="1" max="1440" step="1" className={inputStyle} value={minutosEstudio} onChange={event => setMinutosEstudio(event.target.value)} required />
              </div>
              <button type="submit" className="w-full rounded-xl bg-blue-600 py-2.5 text-xs font-bold text-white">Guardar sesión de hoy</button>
            </form>
          </section>
          <section className={`p-4 rounded-3xl border space-y-3 ${cardBg}`}>
            <h2 className="text-sm font-black">Temas repasados</h2>
            {sesiones.length === 0 ? (
              <p className={`text-xs text-center py-3 ${mutedText}`}>Tus sesiones de Python, ciberseguridad e inglés aparecerán aquí.</p>
            ) : sesiones.map(sesion => (
              <div key={sesion.id} className="flex items-center gap-3 border-b border-zinc-200/50 dark:border-zinc-800 pb-2 last:border-0">
                <span className="text-xl">{sesion.habilidad === 'Inglés' ? '🇬🇧' : sesion.habilidad === 'Python' ? '🐍' : sesion.habilidad === 'Ciberseguridad' ? '🔐' : '📘'}</span>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-bold truncate">{sesion.tema}</p>
                  <p className={`text-[10px] ${mutedText}`}>{sesion.habilidad} · {fechaLegible(sesion.fecha)}</p>
                </div>
                <span className="text-[10px] font-bold text-blue-600">{sesion.minutos} min</span>
                {sesion.id && <button type="button" onClick={() => eliminarRegistro('sesion', sesion.id!)} className="text-xs text-zinc-400 hover:text-rose-500" aria-label={`Eliminar sesión ${sesion.tema}`}>×</button>}
              </div>
            ))}
          </section>
        </>
      )}
    </div>
  );
};
