import React, { useEffect, useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, type ActividadRelacion, type CategoriaRecuerdo, type MetaRelacion, type PerfilRelaciones, type PersonaRelacion, type RecuerdoRelacion, type ReflexionRelacion, type TipoRelacion } from '../db/database';
import { getLocalDateISO } from '../utils/date';
import { AppIcon } from './AppIcon';
import { BackHomeButton } from './BackHomeButton';
import { useTheme } from '../context/useTheme';

type RelacionesTab = 'resumen' | 'familia' | 'amistades' | 'pareja' | 'comunicacion' | 'limites' | 'recuerdos' | 'evolucion' | 'ajustes';
type AccionInicial = 'persona' | 'recuerdo' | 'reflexion';

const TABS: { id: RelacionesTab; label: string; icon: string }[] = [
  { id: 'resumen', label: 'Resumen', icon: '❤️' },
  { id: 'familia', label: 'Familia', icon: '🏠' },
  { id: 'amistades', label: 'Amigos', icon: '🫂' },
  { id: 'pareja', label: 'Pareja', icon: '💕' },
  { id: 'comunicacion', label: 'Comunicación', icon: '💬' },
  { id: 'limites', label: 'Límites', icon: '🛡️' },
];
const TABS_MAS: { id: RelacionesTab; label: string; icon: string }[] = [
  { id: 'recuerdos', label: 'Recuerdos', icon: '📷' },
  { id: 'evolucion', label: 'Mi evolución', icon: '🌱' },
  { id: 'ajustes', label: 'Ajustes', icon: '⚙' },
];

const EJERCICIOS = [
  { titulo: 'Decir que no', ejemplo: 'Gracias por pensar en mí. En esta ocasión no puedo comprometerme con eso.' },
  { titulo: 'Expresar sentimientos', ejemplo: 'Cuando sucede esto, me siento ____. Me gustaría que pudiéramos ____.' },
  { titulo: 'Comunicar una necesidad', ejemplo: 'Para sentirme acompañada, necesito ____. ¿Podemos hablar de cómo hacerlo?' },
  { titulo: 'Pedir apoyo', ejemplo: 'Estoy pasando por ____. ¿Podrías escucharme o ayudarme con ____?' },
  { titulo: 'Disculparme', ejemplo: 'Lamento haber ____. Entiendo que pudo afectarte. Quiero escuchar cómo lo viviste.' },
  { titulo: 'Expresar desacuerdo', ejemplo: 'Veo este tema de otra manera. ¿Podemos compartir nuestros puntos de vista sin juzgarnos?' },
  { titulo: 'Establecer un límite', ejemplo: 'Para cuidar mi bienestar, no me siento cómoda con ____. Necesito que ____.' },
];

const SIN_PERSONAS: PersonaRelacion[] = [];
const SIN_RECUERDOS: RecuerdoRelacion[] = [];
const SIN_ACTIVIDADES: ActividadRelacion[] = [];
const SIN_REFLEXIONES: ReflexionRelacion[] = [];
const SIN_METAS: MetaRelacion[] = [];

const PERFIL_INICIAL: PerfilRelaciones = {
  key: 'perfil',
  situacionSentimental: '',
  busco: '',
  valores: '',
  cualidades: '',
  noNegociables: '',
  limites: '',
  necesidades: '',
  comunicacion: '',
  recordatoriosActivos: false,
  bienestar: undefined,
  seguridadLimites: undefined,
  estadoGrupos: {},
  notasGrupos: {},
  acuerdosPareja: '',
  estiloComunicacion: {},
  diasPapelera: 90,
  actualizadaEn: Date.now(),
};

function timestampActual(): number {
  return Date.now();
}

function tabInicial(action?: AccionInicial): RelacionesTab {
  if (action === 'persona') return 'familia';
  if (action === 'recuerdo') return 'recuerdos';
  if (action === 'reflexion') return 'comunicacion';
  return 'resumen';
}

const textoInput = 'w-full rounded-xl border border-rose-200 bg-white px-3 py-2 text-xs text-zinc-900 placeholder:text-zinc-400 outline-none transition focus:border-rose-400 focus:ring-2 focus:ring-rose-200 dark:border-rose-900/70 dark:bg-zinc-950/70 dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-rose-500 dark:focus:ring-rose-950';
const botonPrimario = 'inline-flex items-center justify-center gap-2 rounded-xl bg-rose-600 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-rose-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400 focus-visible:ring-offset-2 dark:bg-rose-600 dark:hover:bg-rose-500';

function ProvisionalImage({ image, className = '' }: { image?: Blob; className?: string }) {
  const [url, setUrl] = useState('');
  useEffect(() => {
    if (!image) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setUrl(reader.result);
    };
    reader.readAsDataURL(image);
    return () => reader.abort();
  }, [image]);
  return image && url ? <img src={url} alt="" className={className} /> : null;
}

function formatDate(value: string): string {
  if (!value) return '';
  const date = new Date(`${value}T12:00:00`);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString('es-MX', { day: 'numeric', month: 'long', year: 'numeric' });
}

function formatSpecialDate(value: string): string {
  const date = new Date(`${value}T12:00:00`);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString('es-MX', { day: 'numeric', month: 'short' });
}

function relationshipDuration(value: string): string {
  const start = new Date(`${value}T12:00:00`);
  const today = new Date();
  if (Number.isNaN(start.getTime()) || start > today) return '';
  let years = today.getFullYear() - start.getFullYear();
  if (today.getMonth() < start.getMonth() || (today.getMonth() === start.getMonth() && today.getDate() < start.getDate())) years -= 1;
  if (years > 0) return `${years} ${years === 1 ? 'año' : 'años'}+`;
  let months = (today.getFullYear() - start.getFullYear()) * 12 + today.getMonth() - start.getMonth();
  if (today.getDate() < start.getDate()) months -= 1;
  return months > 0 ? `${months} ${months === 1 ? 'mes' : 'meses'}` : 'Hace poco';
}

function fileAsDataUrl(blob?: Blob): Promise<string | undefined> {
  if (!blob) return Promise.resolve(undefined);
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : undefined);
    reader.onerror = () => reject(reader.error ?? new Error('No se pudo leer una fotografía.'));
    reader.readAsDataURL(blob);
  });
}

interface RelacionesViewProps {
  onVolver: () => void;
  initialAction?: AccionInicial;
}

export const RelacionesView: React.FC<RelacionesViewProps> = ({ onVolver, initialAction }) => {
  const { tema } = useTheme();
  const personasTodas = useLiveQuery(() => db.relacionesPersonas.toArray(), []) ?? SIN_PERSONAS;
  const recuerdosTodos = useLiveQuery(() => db.relacionesRecuerdos.toArray(), []) ?? SIN_RECUERDOS;
  const actividadesTodas = useLiveQuery(() => db.relacionesActividades.toArray(), []) ?? SIN_ACTIVIDADES;
  const reflexionesTodas = useLiveQuery(() => db.relacionesReflexiones.toArray(), []) ?? SIN_REFLEXIONES;
  const metasTodas = useLiveQuery(() => db.metasRelaciones.toArray(), []) ?? SIN_METAS;
  const perfilGuardado = useLiveQuery(() => db.perfilRelaciones.get('perfil'), []) ?? PERFIL_INICIAL;

  const [tab, setTab] = useState<RelacionesTab>(() => tabInicial(initialAction));
  const [masAbierto, setMasAbierto] = useState(false);
  const [mesCalendario, setMesCalendario] = useState(() => { const hoy = new Date(); return new Date(hoy.getFullYear(), hoy.getMonth(), 1); });
  const [diaCalendario, setDiaCalendario] = useState(getLocalDateISO());
  const [personaModal, setPersonaModal] = useState(initialAction === 'persona');
  const [personaEditando, setPersonaEditando] = useState<PersonaRelacion | null>(null);
  const [recuerdoModal, setRecuerdoModal] = useState(initialAction === 'recuerdo');
  const [recuerdoEditando, setRecuerdoEditando] = useState<RecuerdoRelacion | null>(null);
  const [actividadModal, setActividadModal] = useState(false);
  const [actividadEditando, setActividadEditando] = useState<ActividadRelacion | null>(null);
  const [actividadEsRecordatorio, setActividadEsRecordatorio] = useState(false);
  const [reflexionModal, setReflexionModal] = useState(initialAction === 'reflexion');
  const [reflexionEditando, setReflexionEditando] = useState<ReflexionRelacion | null>(null);
  const [busqueda, setBusqueda] = useState('');
  const [recuerdoFiltroPersona, setRecuerdoFiltroPersona] = useState('todas');
  const [error, setError] = useState('');
  const [personaDraft, setPersonaDraft] = useState({
    nombre: '', tipo: 'familia' as TipoRelacion, parentesco: '', cumpleanos: '', fechaConocimos: '',
    intereses: '', detalles: '', notas: '', favorita: false, foto: undefined as Blob | undefined,
  });
  const [recuerdoDraft, setRecuerdoDraft] = useState({
    titulo: '', descripcion: '', fecha: getLocalDateISO(), lugar: '', album: '', categoria: 'general' as CategoriaRecuerdo,
    personaIds: [] as number[], foto: undefined as Blob | undefined, favorito: false,
  });
  const [actividadDraft, setActividadDraft] = useState({
    titulo: '', fecha: getLocalDateISO(), hora: '09:00', tipo: 'plan' as 'plan' | 'recordatorio', propuestoPorPareja: false, personaIds: [] as number[], notas: '',
  });
  const [metaEditandoId, setMetaEditandoId] = useState<number | null>(null);
  const [reflexionDraft, setReflexionDraft] = useState({
    situacion: '', emociones: '', necesidad: '', mensaje: '', resultado: '', limite: '', ejercicio: '', personaId: 0,
  });
  const [metaDraft, setMetaDraft] = useState('');
  const [perfilCambios, setPerfilCambios] = useState<Partial<PerfilRelaciones>>({});
  const perfilDraft = { ...perfilGuardado, ...perfilCambios };
  const actualizarPerfilDraft = (cambios: Partial<PerfilRelaciones>) => setPerfilCambios(actual => ({ ...actual, ...cambios }));

  const personas = useMemo(() => personasTodas.filter(persona => !persona.eliminadoEn), [personasTodas]);
  const recuerdos = useMemo(() => recuerdosTodos.filter(recuerdo => !recuerdo.eliminadoEn), [recuerdosTodos]);
  const actividades = useMemo(() => actividadesTodas.filter(actividad => !actividad.eliminadoEn), [actividadesTodas]);
  const reflexiones = useMemo(() => reflexionesTodas.filter(reflexion => !reflexion.eliminadoEn), [reflexionesTodas]);
  const metas = useMemo(() => metasTodas.filter(meta => !meta.eliminadoEn), [metasTodas]);

  useEffect(() => {
    const cutoff = timestampActual() - perfilGuardado.diasPapelera * 86_400_000;
    const purgar = async () => {
      try {
        await Promise.all([
          db.relacionesPersonas.where('eliminadoEn').below(cutoff).filter(persona => !(persona.tipo === 'pareja' && persona.nombre.trim().toLocaleLowerCase() === 'alexander')).delete(),
          db.relacionesRecuerdos.where('eliminadoEn').below(cutoff).delete(),
          db.relacionesReflexiones.where('eliminadoEn').below(cutoff).delete(),
          db.metasRelaciones.where('eliminadoEn').below(cutoff).delete(),
          db.transaction('rw', db.relacionesActividades, db.planificador, async () => {
            const expiradas = await db.relacionesActividades.where('eliminadoEn').below(cutoff).toArray();
            await Promise.all(expiradas.map(async actividad => {
              if (actividad.plannerActivityId) await db.planificador.delete(actividad.plannerActivityId);
              if (actividad.id) await db.relacionesActividades.delete(actividad.id);
            }));
          }),
        ]);
      } catch (causa) {
        console.error('No se pudo vaciar la papelera de Relaciones.', causa);
        setError('No se pudo vaciar la papelera de Relaciones. Inténtalo de nuevo.');
      }
    };
    void purgar();
  }, [perfilGuardado.diasPapelera]);

  const nombresPersonas = (ids: number[]) => ids.map(id => personas.find(persona => persona.id === id)?.nombre).filter(Boolean).join(', ');
  const eventosCalendario = useMemo(() => {
    const eventos: { id: string; fecha: string; titulo: string; detalle: string; icono: string; tipo: 'especial' | 'plan' }[] = [];
    const anio = mesCalendario.getFullYear();
    const mes = mesCalendario.getMonth();
    const iso = (year: number, month: number, day: number) => `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    for (const persona of personas) {
      for (const [campo, etiqueta, icono] of [[persona.cumpleanos, 'Cumpleaños', '🎂'], [persona.fechaConocimos, 'Aniversario', '💞']] as const) {
        if (!campo) continue;
        const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(campo);
        if (!match) continue;
        const fechaMes = iso(anio, mes, Number(match[3]));
        if (Number(match[2]) - 1 === mes && Number(match[3]) <= new Date(anio, mes + 1, 0).getDate()) eventos.push({ id: `${etiqueta}-${persona.id}`, fecha: fechaMes, titulo: persona.nombre, detalle: etiqueta, icono, tipo: 'especial' });
      }
    }
    for (const actividad of actividades) if (actividad.estado === 'pendiente' && actividad.fecha.startsWith(`${anio}-${String(mes + 1).padStart(2, '0')}-`)) eventos.push({ id: `plan-${actividad.id}`, fecha: actividad.fecha, titulo: actividad.titulo, detalle: `${actividad.tipo === 'recordatorio' ? 'Aviso' : 'Plan'} · ${actividad.hora ?? '09:00'}${nombresPersonas(actividad.personaIds) ? ` · ${nombresPersonas(actividad.personaIds)}` : ''}`, icono: actividad.tipo === 'recordatorio' ? '🔔' : '📅', tipo: 'plan' });
    return eventos.sort((a, b) => a.fecha.localeCompare(b.fecha));
  }, [actividades, mesCalendario, nombresPersonas, personas]);
  const diasMesCalendario = useMemo(() => {
    const inicio = new Date(mesCalendario.getFullYear(), mesCalendario.getMonth(), 1);
    const desplazamiento = (inicio.getDay() + 6) % 7;
    const totalDias = new Date(mesCalendario.getFullYear(), mesCalendario.getMonth() + 1, 0).getDate();
    return [...Array(desplazamiento).fill(null), ...Array.from({ length: totalDias }, (_, index) => index + 1)];
  }, [mesCalendario]);
  const eventosDelDia = eventosCalendario.filter(evento => evento.fecha === diaCalendario);

  const objetivosActivos = metas.filter(meta => !meta.completada);
  const recuerdosRecientes = [...recuerdos].sort((a, b) => b.fecha.localeCompare(a.fecha)).slice(0, 4);
  const recuerdosFiltrados = [...recuerdos]
    .filter(recuerdo => recuerdoFiltroPersona === 'todas' || recuerdo.personaIds.includes(Number(recuerdoFiltroPersona)))
    .filter(recuerdo => {
      const termino = busqueda.trim().toLocaleLowerCase();
      return !termino || [recuerdo.titulo, recuerdo.descripcion, recuerdo.lugar, recuerdo.album, recuerdo.categoria, nombresPersonas(recuerdo.personaIds)].some(valor => valor.toLocaleLowerCase().includes(termino));
    })
    .sort((a, b) => b.fecha.localeCompare(a.fecha));
  const recuerdosPorMes = new Map<string, RecuerdoRelacion[]>();
  for (const recuerdo of recuerdosFiltrados) {
    const claveMes = recuerdo.fecha.slice(0, 7);
    recuerdosPorMes.set(claveMes, [...(recuerdosPorMes.get(claveMes) ?? []), recuerdo]);
  }
  const tipoActual = tab === 'familia' ? 'familia' : tab === 'amistades' ? 'amistad' : tab === 'pareja' ? 'pareja' : null;
  const grupoKey = tab === 'familia' ? 'familia' as const : tab === 'amistades' ? 'amistad' as const : 'pareja' as const;
  const grupoNombre = grupoKey === 'familia' ? 'familia' : grupoKey === 'amistad' ? 'amistades' : 'pareja';
  const personasDelGrupo = personas.filter(persona => persona.tipo === grupoKey);
  const idsGrupo = new Set(personasDelGrupo.map(persona => persona.id));
  const actividadesDelGrupo = actividades.filter(actividad => actividad.personaIds.some(id => idsGrupo.has(id)) && actividad.estado !== 'cancelada').sort((a, b) => a.fecha.localeCompare(b.fecha));
  const metasDelGrupo = metas.filter(meta => !meta.tipo || meta.tipo === grupoKey);
  const etiquetaEstadoGrupo = (valor?: number) => ['Aún no lo sé', 'Me está costando', 'Hay cosas por mejorar', 'Me siento bien', 'Me siento muy bien', 'Me siento acompañada'][valor ?? 0];
  const personasVisibles = personas.filter(persona => {
    if (tipoActual && persona.tipo !== tipoActual) return false;
    const termino = busqueda.trim().toLocaleLowerCase();
    return !termino || [persona.nombre, persona.parentesco, persona.intereses, persona.detalles, persona.notas]
      .some(campo => campo?.toLocaleLowerCase().includes(termino));
  });

  const abrirPersona = (persona?: PersonaRelacion) => {
    setError('');
    setPersonaEditando(persona ?? null);
    setPersonaDraft(persona
      ? { nombre: persona.nombre, tipo: persona.tipo, parentesco: persona.parentesco ?? '', cumpleanos: persona.cumpleanos ?? '', fechaConocimos: persona.fechaConocimos ?? '', intereses: persona.intereses, detalles: persona.detalles, notas: persona.notas, favorita: persona.favorita, foto: persona.foto }
      : { nombre: '', tipo: tipoActual ?? 'familia', parentesco: '', cumpleanos: '', fechaConocimos: '', intereses: '', detalles: '', notas: '', favorita: false, foto: undefined });
    setPersonaModal(true);
  };

  const cambiarFavoritaPersona = async (persona: PersonaRelacion) => {
    if (!persona.id) return;
    try {
      await db.relacionesPersonas.update(persona.id, { favorita: !persona.favorita });
    } catch (causa) {
      console.error('No se pudo actualizar el favorito.', causa);
      setError('No se pudo actualizar el favorito. Inténtalo de nuevo.');
    }
  };

  const cambiarFavoritoRecuerdo = async (recuerdo: RecuerdoRelacion) => {
    if (!recuerdo.id) return;
    try {
      await db.relacionesRecuerdos.update(recuerdo.id, { favorito: !recuerdo.favorito });
    } catch (causa) {
      console.error('No se pudo actualizar el favorito del recuerdo.', causa);
      setError('No se pudo actualizar el favorito. Inténtalo de nuevo.');
    }
  };

  const guardarPersona = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nombre = personaDraft.nombre.trim();
    if (!nombre) return;
    const now = timestampActual();
    try {
      if (personaEditando?.id) {
        await db.relacionesPersonas.update(personaEditando.id, { ...personaDraft, nombre, actualizadaEn: now });
      } else {
        await db.relacionesPersonas.add({ ...personaDraft, nombre, creadaEn: now, actualizadaEn: now });
      }
      setPersonaModal(false);
    } catch (causa) {
      console.error('No se pudo guardar la persona.', causa);
      setError('No se pudo guardar la persona. Inténtalo de nuevo.');
    }
  };

  const abrirRecuerdo = (recuerdo?: RecuerdoRelacion, defaults?: { personaIds: number[]; categoria: CategoriaRecuerdo }) => {
    setError('');
    setRecuerdoEditando(recuerdo ?? null);
    setRecuerdoDraft(recuerdo
      ? { titulo: recuerdo.titulo, descripcion: recuerdo.descripcion, fecha: recuerdo.fecha, lugar: recuerdo.lugar, album: recuerdo.album ?? '', categoria: recuerdo.categoria, personaIds: [...recuerdo.personaIds], foto: recuerdo.foto, favorito: recuerdo.favorito }
      : { titulo: '', descripcion: '', fecha: getLocalDateISO(), lugar: '', album: '', categoria: defaults?.categoria ?? 'general', personaIds: defaults?.personaIds ?? [], foto: undefined, favorito: false });
    setRecuerdoModal(true);
  };

  const guardarRecuerdo = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const titulo = recuerdoDraft.titulo.trim();
    if (!titulo) return;
    try {
      if (recuerdoEditando?.id) {
        await db.relacionesRecuerdos.update(recuerdoEditando.id, { ...recuerdoDraft, titulo });
      } else {
        await db.relacionesRecuerdos.add({ ...recuerdoDraft, titulo, creadoEn: timestampActual() });
      }
      setRecuerdoModal(false);
    } catch (causa) {
      console.error('No se pudo guardar el recuerdo.', causa);
      setError('No se pudo guardar el recuerdo. Inténtalo de nuevo.');
    }
  };

  const guardarActividad = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const titulo = actividadDraft.titulo.trim();
    if (!titulo) return;
    try {
      await db.transaction('rw', db.relacionesActividades, db.planificador, async () => {
        if (actividadEditando?.id) {
          await db.relacionesActividades.update(actividadEditando.id, { ...actividadDraft, titulo });
          if (actividadEditando.plannerActivityId) {
            await db.planificador.update(actividadEditando.plannerActivityId, { titulo, fechaISO: actividadDraft.fecha, horaInicio: actividadDraft.hora });
          }
          return;
        }
        const plannerActivityId = await db.planificador.add({
          titulo,
          area: 'relaciones',
          fechaISO: actividadDraft.fecha,
          horaInicio: actividadDraft.hora,
          tipoHorario: 'flexible',
          prioridad: 'media',
          bloque: 'otros',
          estado: 'pendiente',
        });
        await db.relacionesActividades.add({
          ...actividadDraft,
          titulo,
          estado: 'pendiente',
          plannerActivityId,
          creadaEn: timestampActual(),
        });
      });
      if (actividadDraft.tipo === 'recordatorio' && !perfilDraft.recordatoriosActivos) {
        try {
          const permiso = typeof Notification === 'undefined' ? 'unsupported' : Notification.permission === 'default' ? await Notification.requestPermission() : Notification.permission;
          if (permiso === 'granted') await db.perfilRelaciones.put({ ...perfilDraft, recordatoriosActivos: true, actualizadaEn: timestampActual() });
          else setError(permiso === 'unsupported' ? 'El recordatorio se guardó, pero este navegador no permite notificaciones.' : 'El recordatorio se guardó. Activa los avisos para recibir notificaciones.');
        } catch (causa) {
          console.error('No se pudo habilitar el aviso del recordatorio.', causa);
          setError('El recordatorio se guardó, pero no se pudo habilitar la notificación.');
        }
      }
      setActividadModal(false);
      setActividadEditando(null);
      setActividadDraft({ titulo: '', fecha: getLocalDateISO(), hora: '09:00', tipo: 'plan', propuestoPorPareja: false, personaIds: [], notas: '' });
    } catch (causa) {
      console.error('No se pudo agregar la actividad de relaciones al Plan.', causa);
      setError('No se pudo guardar la actividad. Inténtalo de nuevo.');
    }
  };

  const abrirActividad = (actividad?: ActividadRelacion, personaIds: number[] = [], esRecordatorio = false, propuestoPorPareja = false) => {
    setError('');
    setActividadEditando(actividad ?? null);
    setActividadDraft(actividad
      ? { titulo: actividad.titulo, fecha: actividad.fecha, hora: actividad.hora ?? '09:00', tipo: actividad.tipo ?? 'plan', propuestoPorPareja: actividad.propuestoPorPareja ?? false, personaIds: [...actividad.personaIds], notas: actividad.notas }
      : { titulo: '', fecha: getLocalDateISO(), hora: '09:00', tipo: esRecordatorio ? 'recordatorio' : 'plan', propuestoPorPareja, personaIds, notas: '' });
    setActividadEsRecordatorio(esRecordatorio || actividad?.tipo === 'recordatorio');
    setActividadModal(true);
  };

  const posponerActividad = async (actividad: ActividadRelacion) => {
    if (!actividad.id) return;
    const fechaActividad = new Date(`${actividad.fecha}T12:00:00`);
    const hoy = new Date(`${getLocalDateISO()}T12:00:00`);
    const nuevaFecha = fechaActividad < hoy ? hoy : fechaActividad;
    nuevaFecha.setDate(nuevaFecha.getDate() + 1);
    const fecha = getLocalDateISO(nuevaFecha);
    try {
      await db.transaction('rw', db.relacionesActividades, db.planificador, async () => {
        await db.relacionesActividades.update(actividad.id!, { fecha, estado: 'pendiente', completadaEn: undefined });
        if (actividad.plannerActivityId) await db.planificador.update(actividad.plannerActivityId, { fechaISO: fecha, estado: 'pendiente', fechaCompletado: undefined });
      });
    } catch (causa) {
      console.error('No se pudo posponer el plan.', causa);
      setError('No se pudo posponer el plan. Inténtalo de nuevo.');
    }
  };

  const cambiarEstadoActividad = async (actividad: ActividadRelacion) => {
    if (!actividad.id) return;
    const completada = actividad.estado !== 'completada';
    try {
      await db.transaction('rw', db.relacionesActividades, db.planificador, async () => {
        await db.relacionesActividades.update(actividad.id!, {
          estado: completada ? 'completada' : 'pendiente',
          completadaEn: completada ? timestampActual() : undefined,
        });
        if (actividad.plannerActivityId) {
          await db.planificador.update(actividad.plannerActivityId, {
            estado: completada ? 'completada' : 'pendiente',
            fechaCompletado: completada ? getLocalDateISO() : undefined,
          });
        }
      });
    } catch (causa) {
      console.error('No se pudo actualizar la actividad.', causa);
      setError('No se pudo actualizar la actividad. Inténtalo de nuevo.');
    }
  };

  const guardarReflexion = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!reflexionDraft.situacion.trim()) return;
    try {
      if (reflexionEditando?.id) {
        await db.relacionesReflexiones.update(reflexionEditando.id, { ...reflexionDraft, personaId: reflexionDraft.personaId || undefined, tipo: tab === 'familia' ? 'familia' : tab === 'amistades' ? 'amistad' : tab === 'pareja' ? 'pareja' : undefined });
      } else {
        await db.relacionesReflexiones.add({ ...reflexionDraft, personaId: reflexionDraft.personaId || undefined, tipo: tab === 'familia' ? 'familia' : tab === 'amistades' ? 'amistad' : tab === 'pareja' ? 'pareja' : undefined, fecha: getLocalDateISO(), creadoEn: timestampActual() });
      }
      setReflexionDraft({ situacion: '', emociones: '', necesidad: '', mensaje: '', resultado: '', limite: '', ejercicio: '', personaId: 0 });
      setReflexionEditando(null);
      setReflexionModal(false);
    } catch (causa) {
      console.error('No se pudo guardar la reflexión.', causa);
      setError('No se pudo guardar la reflexión. Inténtalo de nuevo.');
    }
  };

  const abrirReflexion = (reflexion?: ReflexionRelacion, prompt = '') => {
    setError('');
    setReflexionEditando(reflexion ?? null);
    setReflexionDraft(reflexion
      ? { situacion: reflexion.situacion, emociones: reflexion.emociones, necesidad: reflexion.necesidad, mensaje: reflexion.mensaje, resultado: reflexion.resultado, limite: reflexion.limite, ejercicio: reflexion.ejercicio ?? '', personaId: reflexion.personaId ?? 0 }
      : { situacion: prompt, emociones: '', necesidad: '', mensaje: '', resultado: '', limite: '', ejercicio: '', personaId: 0 });
    setReflexionModal(true);
  };

  const agregarMeta = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const titulo = metaDraft.trim();
    if (!titulo) return;
    try {
      if (metaEditandoId !== null) {
        await db.metasRelaciones.update(metaEditandoId, { titulo });
        setMetaEditandoId(null);
      } else {
        const tipo = tab === 'familia' ? 'familia' : tab === 'amistades' ? 'amistad' : tab === 'pareja' ? 'pareja' : undefined;
        await db.metasRelaciones.add({ titulo, tipo, completada: false, creadaEn: timestampActual() });
      }
      setMetaDraft('');
    } catch (causa) {
      console.error('No se pudo guardar el objetivo.', causa);
      setError('No se pudo guardar el objetivo. Inténtalo de nuevo.');
    }
  };

  const cambiarMeta = async (meta: MetaRelacion) => {
    if (!meta.id) return;
    try {
      await db.metasRelaciones.update(meta.id, {
        completada: !meta.completada,
        completadaEn: meta.completada ? undefined : timestampActual(),
      });
    } catch (causa) {
      console.error('No se pudo actualizar el objetivo.', causa);
      setError('No se pudo actualizar el objetivo. Inténtalo de nuevo.');
    }
  };

  const guardarPerfil = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    await persistirPerfil(perfilDraft);
  };

  const persistirPerfil = async (perfil: PerfilRelaciones) => {
    try {
      await db.perfilRelaciones.put({ ...perfil, key: 'perfil', actualizadaEn: timestampActual() });
      setPerfilCambios({});
      setError('');
    } catch (causa) {
      console.error('No se pudo guardar tu perfil de relaciones.', causa);
      setError('No se pudieron guardar tus preferencias. Inténtalo de nuevo.');
    }
  };

  const solicitarRecordatorios = async () => {
    if (typeof Notification === 'undefined') {
      setError('Este navegador no permite notificaciones.');
      return;
    }
    try {
      const permiso = Notification.permission === 'default' ? await Notification.requestPermission() : Notification.permission;
      if (permiso !== 'granted') {
        setError('No se concedió permiso para mostrar notificaciones.');
        return;
      }
      const actualizado = { ...perfilDraft, recordatoriosActivos: !perfilDraft.recordatoriosActivos, actualizadaEn: timestampActual() };
      await db.perfilRelaciones.put(actualizado);
      setPerfilCambios({});
      setError('');
    } catch (causa) {
      console.error('No se pudo configurar el recordatorio.', causa);
      setError('No se pudieron configurar las notificaciones.');
    }
  };

  const guardarDiasPapelera = async (diasPapelera: number) => {
    const actualizado = { ...perfilDraft, diasPapelera, actualizadaEn: timestampActual() };
    actualizarPerfilDraft({ diasPapelera });
    try {
      await db.perfilRelaciones.put(actualizado);
      setPerfilCambios({});
    } catch (causa) {
      console.error('No se pudo guardar el periodo de la papelera.', causa);
      setError('No se pudo guardar el periodo de la papelera.');
    }
  };

  const papelera = useMemo(() => [
    ...personasTodas.filter(item => item.eliminadoEn).map(item => ({ tipo: 'persona' as const, id: item.id!, titulo: item.nombre, eliminadoEn: item.eliminadoEn! })),
    ...recuerdosTodos.filter(item => item.eliminadoEn).map(item => ({ tipo: 'recuerdo' as const, id: item.id!, titulo: item.titulo, eliminadoEn: item.eliminadoEn! })),
    ...actividadesTodas.filter(item => item.eliminadoEn).map(item => ({ tipo: 'actividad' as const, id: item.id!, titulo: item.titulo, eliminadoEn: item.eliminadoEn! })),
    ...reflexionesTodas.filter(item => item.eliminadoEn).map(item => ({ tipo: 'reflexion' as const, id: item.id!, titulo: item.situacion, eliminadoEn: item.eliminadoEn! })),
    ...metasTodas.filter(item => item.eliminadoEn).map(item => ({ tipo: 'meta' as const, id: item.id!, titulo: item.titulo, eliminadoEn: item.eliminadoEn! })),
  ].sort((a, b) => b.eliminadoEn - a.eliminadoEn), [actividadesTodas, metasTodas, personasTodas, recuerdosTodos, reflexionesTodas]);
  const alexanderEnPapelera = personasTodas.find(persona => persona.eliminadoEn && persona.tipo === 'pareja' && persona.nombre.trim().toLocaleLowerCase() === 'alexander');

  const restaurarPapelera = async (item: (typeof papelera)[number]) => {
    try {
      if (item.tipo === 'actividad') {
        await db.transaction('rw', db.relacionesActividades, db.planificador, async () => {
          await db.relacionesActividades.update(item.id, { eliminadoEn: undefined });
          const actividad = await db.relacionesActividades.get(item.id);
          if (actividad?.plannerActivityId) await db.planificador.update(actividad.plannerActivityId, { estado: actividad.estado });
        });
      } else {
        const tabla = {
          persona: db.relacionesPersonas,
          recuerdo: db.relacionesRecuerdos,
          reflexion: db.relacionesReflexiones,
          meta: db.metasRelaciones,
        }[item.tipo];
        await tabla.update(item.id, { eliminadoEn: undefined });
      }
    } catch (causa) {
      console.error('No se pudo restaurar el elemento de Relaciones.', causa);
      setError('No se pudo restaurar el elemento. Inténtalo de nuevo.');
    }
  };

  const eliminarDefinitivo = async (item: (typeof papelera)[number]) => {
    if (!window.confirm(`¿Eliminar definitivamente «${item.titulo}»? Esta acción no se puede deshacer.`)) return;
    try {
      if (item.tipo === 'actividad') {
        await db.transaction('rw', db.relacionesActividades, db.planificador, async () => {
          const actividad = await db.relacionesActividades.get(item.id);
          if (actividad?.plannerActivityId) await db.planificador.delete(actividad.plannerActivityId);
          await db.relacionesActividades.delete(item.id);
        });
        return;
      }
      const tabla = {
        persona: db.relacionesPersonas,
        recuerdo: db.relacionesRecuerdos,
        reflexion: db.relacionesReflexiones,
        meta: db.metasRelaciones,
      }[item.tipo];
      await tabla.delete(item.id);
    } catch (causa) {
      console.error('No se pudo eliminar definitivamente el elemento de Relaciones.', causa);
      setError('No se pudo eliminar definitivamente. Inténtalo de nuevo.');
    }
  };

  const moverPapelera = async (tipo: (typeof papelera)[number]['tipo'], id: number) => {
    const eliminadoEn = timestampActual();
    try {
      if (tipo === 'persona') await db.relacionesPersonas.update(id, { eliminadoEn });
      if (tipo === 'recuerdo') await db.relacionesRecuerdos.update(id, { eliminadoEn });
      if (tipo === 'reflexion') await db.relacionesReflexiones.update(id, { eliminadoEn });
      if (tipo === 'meta') await db.metasRelaciones.update(id, { eliminadoEn });
      if (tipo === 'actividad') {
        const actividad = await db.relacionesActividades.get(id);
        await db.transaction('rw', db.relacionesActividades, db.planificador, async () => {
          await db.relacionesActividades.update(id, { eliminadoEn });
          if (actividad?.plannerActivityId) await db.planificador.update(actividad.plannerActivityId, { estado: 'cancelada' });
        });
      }
    } catch (causa) {
      console.error('No se pudo mover el elemento a la papelera de Relaciones.', causa);
      setError('No se pudo mover el elemento a la papelera. Inténtalo de nuevo.');
    }
  };

  const exportarDatos = async () => {
    try {
      const [allPeople, allMemories, allActivities, allReflections, allGoals, profile] = await Promise.all([
        db.relacionesPersonas.toArray(),
        db.relacionesRecuerdos.toArray(),
        db.relacionesActividades.toArray(),
        db.relacionesReflexiones.toArray(),
        db.metasRelaciones.toArray(),
        db.perfilRelaciones.get('perfil'),
      ]);
      const people = await Promise.all(allPeople.map(async person => ({ ...person, foto: await fileAsDataUrl(person.foto) })));
      const memories = await Promise.all(allMemories.map(async memory => ({ ...memory, foto: await fileAsDataUrl(memory.foto) })));
      const backup = { exportadoEn: new Date().toISOString(), personas: people, recuerdos: memories, actividades: allActivities, reflexiones: allReflections, objetivos: allGoals, perfil: profile };
      const url = URL.createObjectURL(new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' }));
      const link = document.createElement('a');
      link.href = url;
      link.download = `yes-relaciones-${getLocalDateISO()}.json`;
      link.click();
      URL.revokeObjectURL(url);
    } catch (causa) {
      console.error('No se pudo exportar la información de Relaciones.', causa);
      setError('No se pudo crear el respaldo. Inténtalo de nuevo.');
    }
  };

  const compartirInformacion = async (titulo: string, texto: string) => {
    try {
      if (navigator.share) await navigator.share({ title: titulo, text: texto });
      else if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(texto);
        setError('Información copiada para compartir.');
      } else setError('Este navegador no permite compartir desde la aplicación.');
    } catch (causa) {
      if (causa instanceof Error && causa.name === 'AbortError') return;
      console.error('No se pudo compartir la información.', causa);
      setError('No se pudo compartir. Inténtalo de nuevo.');
    }
  };

  const salirRelaciones = () => {
    if (window.confirm('¿Quieres salir del módulo de Relaciones y volver al inicio?')) onVolver();
  };

  const recuperarRecuerdoAnterior = recuerdos.find(recuerdo => {
    const fechaRecuerdo = new Date(`${recuerdo.fecha}T12:00:00`);
    const hoy = new Date();
    return fechaRecuerdo.getMonth() === hoy.getMonth() && fechaRecuerdo.getDate() === hoy.getDate() && fechaRecuerdo.getFullYear() < hoy.getFullYear();
  });

  const esteMes = new Date();
  const inicioMes = new Date(esteMes.getFullYear(), esteMes.getMonth(), 1).getTime();
  const inicioMesAnterior = new Date(esteMes.getFullYear(), esteMes.getMonth() - 1, 1).getTime();
  const inicioMesSiguiente = new Date(esteMes.getFullYear(), esteMes.getMonth() + 1, 1).getTime();
  const actividadEsteMes = actividades.filter(item => item.completadaEn && item.completadaEn >= inicioMes && item.completadaEn < inicioMesSiguiente).length;
  const actividadMesAnterior = actividades.filter(item => item.completadaEn && item.completadaEn >= inicioMesAnterior && item.completadaEn < inicioMes).length;
  const recuerdoEsteMes = recuerdos.filter(item => {
    const fecha = new Date(`${item.fecha}T12:00:00`).getTime();
    return fecha >= inicioMes && fecha < inicioMesSiguiente;
  }).length;
  const reflexionesEsteMes = reflexiones.filter(item => item.creadoEn >= inicioMes && item.creadoEn < inicioMesSiguiente).length;

  return (
    <div className="relationship-view mx-auto w-full max-w-6xl space-y-5 pb-28">
      <header className={`relative isolate flex min-h-[112px] items-center justify-between overflow-hidden rounded-3xl border px-4 py-4 shadow-sm sm:px-7 ${
        tema === 'light' ? 'border-rose-200 bg-gradient-to-r from-pink-200 via-rose-100 to-fuchsia-100' : 'border-rose-900/70 bg-gradient-to-r from-rose-950 via-zinc-900 to-pink-950'
      }`}>
        <div className="pointer-events-none absolute -right-3 -top-8 -z-10 text-[130px] leading-none opacity-20">♡</div>
        <div className="flex items-center gap-3">
          <BackHomeButton onClick={salirRelaciones} color="rose" />
          <div><span className="text-[10px] font-black uppercase tracking-[0.18em] text-rose-700 dark:text-rose-300">Familia, amistades y vida afectiva</span><h1 className="text-2xl font-black text-rose-950 dark:text-white sm:text-3xl">Relaciones <span className="text-rose-600">♡</span></h1><p className="text-xs font-medium text-rose-900/80 dark:text-rose-100">Conecta, cuida y comparte.</p></div>
        </div>
        <div className="hidden select-none pr-5 text-6xl text-rose-600/70 dark:text-rose-300/70 sm:block" aria-hidden="true">🫶</div>
      </header>

      <nav className="no-scrollbar flex gap-2 overflow-x-auto pb-1" aria-label="Secciones de Relaciones">
        {TABS.map(item => (
          <button key={item.id} type="button" onClick={() => { setTab(item.id); setBusqueda(''); setMasAbierto(false); }}
            aria-current={tab === item.id ? 'page' : undefined}
            className={`inline-flex shrink-0 items-center gap-2 rounded-xl border px-3 py-2 text-xs font-bold transition ${
              tab === item.id ? 'border-rose-600 bg-rose-600 text-white shadow-sm' : 'border-zinc-200 bg-white/70 text-zinc-600 hover:border-rose-300 hover:text-rose-700 dark:border-zinc-800 dark:bg-zinc-900/70 dark:text-zinc-300 dark:hover:border-rose-800 dark:hover:text-rose-200'
            }`}>
            <AppIcon icon={item.icon} color={tab === item.id ? '#fff' : tema === 'light' ? '#be123c' : '#fda4af'} />{item.label}
          </button>
        ))}
        <button type="button" onClick={() => setMasAbierto(value => !value)} aria-expanded={masAbierto} aria-controls="relaciones-mas-menu" className={`inline-flex shrink-0 items-center gap-2 rounded-xl border px-3 py-2 text-xs font-bold transition ${TABS_MAS.some(item => item.id === tab) ? 'border-rose-600 bg-rose-600 text-white shadow-sm' : 'border-zinc-200 bg-white/70 text-zinc-600 hover:border-rose-300 hover:text-rose-700 dark:border-zinc-800 dark:bg-zinc-900/70 dark:text-zinc-300'}`}><AppIcon icon="⋯" color={TABS_MAS.some(item => item.id === tab) ? '#fff' : tema === 'light' ? '#be123c' : '#fda4af'} /> Más</button>
      </nav>
      {masAbierto && <div id="relaciones-mas-menu" className="flex flex-wrap justify-end gap-2 rounded-2xl border border-rose-200 bg-white/90 p-2 shadow-sm dark:border-rose-900 dark:bg-zinc-900/90">{TABS_MAS.map(item => <button key={item.id} type="button" onClick={() => { setTab(item.id); setBusqueda(''); setMasAbierto(false); }} className="inline-flex min-h-10 items-center gap-2 rounded-xl px-3 py-2 text-left text-xs font-bold text-zinc-700 transition hover:bg-rose-50 dark:text-zinc-200 dark:hover:bg-rose-950/40"><AppIcon icon={item.icon} color="#e11d48" />{item.label}</button>)}</div>}

      {error && <p role="alert" className="rounded-xl border border-rose-300 bg-rose-50 px-3 py-2 text-xs text-rose-800 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-200">{error}</p>}

      {tab === 'resumen' && (
        <div className="space-y-5">
          <section className="grid grid-cols-1 gap-3 lg:grid-cols-[0.8fr_1.2fr]">
            <div className="rounded-3xl border border-rose-200 bg-white/80 p-4 shadow-sm dark:border-rose-900/60 dark:bg-zinc-900/75">
              <h2 className="flex items-center gap-2 font-black text-rose-800 dark:text-rose-200"><AppIcon icon="💗" color="#e11d48" /> Tu bienestar en tus relaciones</h2>
              <div className="mt-3 flex items-center gap-4">
                <div className="grid h-24 w-24 shrink-0 place-items-center rounded-full p-2" style={{ background: `conic-gradient(#ec4899 ${(perfilDraft.bienestar ?? 0) * 20}%, #fce7f3 0)` }}><div className="grid h-full w-full place-items-center rounded-full bg-white text-center dark:bg-zinc-900"><span className="text-xl font-black text-rose-700 dark:text-rose-200">{perfilDraft.bienestar ? `${perfilDraft.bienestar}/5` : '—'}</span><span className="text-[9px] text-zinc-500">tu equilibrio</span></div></div>
                <div className="min-w-0"><p className="text-xs font-semibold text-zinc-700 dark:text-zinc-200">¿Cómo te has sentido últimamente?</p><p className="mt-1 text-[10px] text-zinc-500">Es una valoración personal, no una medida de tus vínculos.</p></div>
              </div>
              <div className="mt-3 flex justify-between rounded-xl bg-rose-50/80 p-2 dark:bg-rose-950/30">{['😟', '🙁', '😐', '🙂', '🥰'].map((cara, index) => <button key={cara} type="button" onClick={() => { const bienestar = index + 1; actualizarPerfilDraft({ bienestar }); void persistirPerfil({ ...perfilDraft, bienestar }); }} aria-label={`Mi bienestar: ${index + 1} de 5`} aria-pressed={perfilDraft.bienestar === index + 1} className={`rounded-full px-1 text-xl transition hover:scale-110 ${perfilDraft.bienestar === index + 1 ? 'bg-white ring-2 ring-rose-400 dark:bg-zinc-800' : ''}`}>{cara}</button>)}</div>
            </div>
            <div className="rounded-3xl border border-rose-200 bg-gradient-to-br from-pink-50 via-white to-rose-100 p-4 shadow-sm dark:border-rose-900/60 dark:from-rose-950/50 dark:via-zinc-900 dark:to-pink-950/30">
              <h2 className="font-black text-rose-800 dark:text-rose-200">Tus relaciones, a tu manera 💕</h2><p className="mt-2 text-sm text-rose-950 dark:text-rose-100">Los vínculos importantes se cuidan con tiempo, escucha y límites sanos.</p>
              <div className="mt-4 grid grid-cols-2 gap-2 text-center sm:grid-cols-4">{[{ n: personas.length, t: 'personas' }, { n: personas.filter(item => item.cumpleanos).length, t: 'cumpleaños' }, { n: actividades.filter(item => item.estado === 'pendiente').length, t: 'planes pendientes' }, { n: recuerdos.length, t: 'momentos guardados' }].map(item => <div key={item.t} className="rounded-2xl bg-white/75 p-2 dark:bg-zinc-900/50"><b className="text-lg text-rose-700 dark:text-rose-200">{item.n}</b><p className="text-[10px] text-zinc-600 dark:text-zinc-400">{item.t}</p></div>)}</div>
            </div>
          </section>
          <section className="rounded-3xl border border-rose-200 bg-white/75 p-4 shadow-sm dark:border-rose-900/60 dark:bg-zinc-900/75">
            <h2 className="mb-3 flex items-center gap-2 font-black text-rose-700 dark:text-rose-200"><AppIcon icon="⚡" color="#e11d48" /> Acciones rápidas</h2>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              <button type="button" onClick={() => abrirReflexion(undefined, '¿Qué momento bonito quiero recordar de hoy?')} className="rounded-2xl border border-rose-100 bg-rose-50/80 p-3 text-left text-xs font-bold text-rose-800 transition hover:-translate-y-0.5 hover:border-rose-300 hover:shadow-md dark:border-rose-950 dark:bg-rose-950/30 dark:text-rose-100"><AppIcon icon="💗" color="#e11d48" /> <span className="ml-2">Registrar interacción</span></button>
              <button type="button" onClick={() => abrirActividad()} className="rounded-2xl border border-rose-100 bg-rose-50/80 p-3 text-left text-xs font-bold text-rose-800 transition hover:-translate-y-0.5 hover:border-rose-300 hover:shadow-md dark:border-rose-950 dark:bg-rose-950/30 dark:text-rose-100"><AppIcon icon="📅" color="#e11d48" /> <span className="ml-2">Planear tiempo</span></button>
              <button type="button" onClick={() => abrirReflexion(undefined, '¿Qué quiero expresar con honestidad y calma?')} className="rounded-2xl border border-rose-100 bg-rose-50/80 p-3 text-left text-xs font-bold text-rose-800 transition hover:-translate-y-0.5 hover:border-rose-300 hover:shadow-md dark:border-rose-950 dark:bg-rose-950/30 dark:text-rose-100"><AppIcon icon="💬" color="#e11d48" /> <span className="ml-2">Escribir en tu diario</span></button>
              <button type="button" onClick={() => abrirActividad(undefined, [], true)} className="rounded-2xl border border-rose-100 bg-rose-50/80 p-3 text-left text-xs font-bold text-rose-800 transition hover:-translate-y-0.5 hover:border-rose-300 hover:shadow-md dark:border-rose-950 dark:bg-rose-950/30 dark:text-rose-100"><AppIcon icon="🔔" color="#e11d48" /> <span className="ml-2">Crear recordatorio</span></button>
            </div>
          </section>

          <section className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {([
              ['familia', 'Familia', '👨‍👩‍👧', 'rose'],
              ['amistades', 'Amistades', '🫂', 'violet'],
              ['pareja', 'Pareja', '💕', 'pink'],
            ] as const).map(([id, label, icon]) => (
              <button key={id} type="button" onClick={() => setTab(id)} className="flex items-center gap-3 rounded-2xl border border-rose-200 bg-rose-50/80 p-4 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-rose-400 hover:shadow-md dark:border-rose-900/60 dark:bg-rose-950/20">
                <AppIcon icon={icon} color="#e11d48" className="text-2xl" />
                <span className="font-bold text-zinc-800 dark:text-zinc-100">{label}</span>
                <span className="ml-auto text-sm font-bold text-rose-600 dark:text-rose-300">{personas.filter(persona => persona.tipo === (id === 'amistades' ? 'amistad' : id)).length}</span>
              </button>
            ))}
          </section>

          <section className="grid grid-cols-1 gap-4 lg:grid-cols-[1.15fr_0.85fr]">
            <div className="rounded-3xl border border-rose-200 bg-white/75 p-4 shadow-sm dark:border-rose-900/60 dark:bg-zinc-900/75">
              <div className="mb-3 flex items-center justify-between gap-2">
                <div><h2 className="font-black text-rose-700 dark:text-rose-200">Calendario de Relaciones</h2><p className="text-[10px] text-zinc-500">Cumpleaños, aniversarios y planes en un solo lugar.</p></div>
                <button type="button" onClick={() => void solicitarRecordatorios()} className="text-[10px] font-bold text-rose-600 hover:underline dark:text-rose-300">{perfilDraft.recordatoriosActivos ? 'Avisos activos' : 'Activar avisos'}</button>
              </div>
              <div className="mb-3 flex items-center justify-between">
                <button type="button" aria-label="Mes anterior" onClick={() => setMesCalendario(current => new Date(current.getFullYear(), current.getMonth() - 1, 1))} className="rounded-lg px-2 py-1 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40">‹</button>
                <h3 className="text-sm font-black capitalize text-zinc-800 dark:text-zinc-100">{mesCalendario.toLocaleDateString('es-MX', { month: 'long', year: 'numeric' })}</h3>
                <button type="button" aria-label="Mes siguiente" onClick={() => setMesCalendario(current => new Date(current.getFullYear(), current.getMonth() + 1, 1))} className="rounded-lg px-2 py-1 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40">›</button>
              </div>
              <div className="grid grid-cols-7 gap-1 text-center">
                {['L', 'M', 'X', 'J', 'V', 'S', 'D'].map((dia, index) => <span key={`${dia}-${index}`} className="pb-1 text-[10px] font-bold text-zinc-400">{dia}</span>)}
                {diasMesCalendario.map((dia, index) => {
                  if (!dia) return <span key={`vacio-${index}`} />;
                  const fecha = `${mesCalendario.getFullYear()}-${String(mesCalendario.getMonth() + 1).padStart(2, '0')}-${String(dia).padStart(2, '0')}`;
                  const tieneEventos = eventosCalendario.some(evento => evento.fecha === fecha);
                  return <button key={fecha} type="button" onClick={() => setDiaCalendario(fecha)} className={`relative mx-auto flex h-8 w-8 items-center justify-center rounded-full text-xs transition ${diaCalendario === fecha ? 'bg-rose-600 font-black text-white shadow-md' : fecha === getLocalDateISO() ? 'border border-rose-400 font-bold text-rose-700 dark:text-rose-200' : 'text-zinc-700 hover:bg-rose-50 dark:text-zinc-300 dark:hover:bg-rose-950/40'}`}>{dia}{tieneEventos && <span className={`absolute bottom-0.5 h-1 w-1 rounded-full ${diaCalendario === fecha ? 'bg-white' : 'bg-rose-500'}`} />}</button>;
                })}
              </div>
            </div>
            <div className="rounded-3xl border border-rose-200 bg-white/75 p-4 shadow-sm dark:border-rose-900/60 dark:bg-zinc-900/75">
              <div className="mb-3 flex items-center justify-between gap-2"><h2 className="font-black text-rose-700 dark:text-rose-200">{diaCalendario === getLocalDateISO() ? 'Fechas de hoy' : formatDate(diaCalendario)}</h2><button type="button" onClick={() => setDiaCalendario(getLocalDateISO())} className="text-[10px] font-bold text-rose-600 hover:underline dark:text-rose-300">Hoy</button></div>
              {eventosDelDia.length ? <div className="space-y-2">{eventosDelDia.map(evento => {
                const actividad = evento.tipo === 'plan' ? actividades.find(item => `plan-${item.id}` === evento.id) : undefined;
                return <div key={evento.id} className="rounded-xl bg-rose-50 p-2.5 text-xs dark:bg-rose-950/30"><div className="flex items-center gap-2"><AppIcon icon={evento.icono} color="#e11d48" /><div className="min-w-0"><p className="truncate font-bold">{evento.titulo}</p><p className="text-[10px] text-zinc-500">{evento.detalle}</p></div></div>{actividad && <div className="mt-2 flex flex-wrap gap-3 pl-7 text-[10px]"><button type="button" onClick={() => abrirActividad(actividad)} className="font-bold text-rose-600">Editar</button><button type="button" onClick={() => void posponerActividad(actividad)} className="font-bold text-rose-600">Posponer un día</button><button type="button" onClick={() => void moverPapelera('actividad', actividad.id!)} className="font-bold text-zinc-500">Eliminar</button></div>}</div>;
              })}</div>
                : <p className="rounded-xl bg-rose-50/70 p-3 text-xs text-zinc-500 dark:bg-rose-950/20">No hay fechas para este día. Marca otro día o agrega un plan.</p>}
              <button type="button" onClick={() => abrirActividad()} className="mt-3 w-full rounded-xl border border-rose-200 px-3 py-2 text-xs font-bold text-rose-700 transition hover:bg-rose-50 dark:border-rose-900 dark:text-rose-200 dark:hover:bg-rose-950/40">+ Agregar plan al calendario</button>
              <p className="mt-2 text-[10px] text-zinc-400">Los avisos se revisan mientras la aplicación está abierta.</p>
            </div>
          </section>

          {recuperarRecuerdoAnterior && (
            <section className="rounded-3xl border border-rose-300 bg-gradient-to-r from-rose-100 to-pink-50 p-4 dark:border-rose-800 dark:from-rose-950/60 dark:to-zinc-900">
              <p className="text-[10px] font-black uppercase tracking-wider text-rose-700 dark:text-rose-300">Un día como hoy</p>
              <h2 className="mt-1 font-bold">{recuperarRecuerdoAnterior.titulo}</h2>
              <p className="mt-1 text-xs text-zinc-600 dark:text-zinc-300">{formatDate(recuperarRecuerdoAnterior.fecha)}{recuperarRecuerdoAnterior.lugar ? ` · ${recuperarRecuerdoAnterior.lugar}` : ''}</p>
              <p className="mt-2 text-xs">{recuperarRecuerdoAnterior.descripcion}</p>
            </section>
          )}

          <section className="rounded-3xl border border-rose-200 bg-white/75 p-4 dark:border-rose-900/60 dark:bg-zinc-900/75">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-black text-rose-700 dark:text-rose-200">Últimos recuerdos</h2>
              <button type="button" onClick={() => setTab('recuerdos')} className="text-[11px] font-bold text-rose-600 hover:underline dark:text-rose-300">Ver álbum</button>
            </div>
            {recuerdosRecientes.length === 0 ? <p className="text-xs text-zinc-500 dark:text-zinc-400">Tu espacio de recuerdos está listo para tus experiencias.</p> : (
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {recuerdosRecientes.map(recuerdo => (
                  <button type="button" key={recuerdo.id} onClick={() => { setTab('recuerdos'); abrirRecuerdo(recuerdo); }} className="flex items-center gap-3 rounded-2xl border border-zinc-200 p-2 text-left transition hover:border-rose-300 dark:border-zinc-800 dark:hover:border-rose-800">
                    {recuerdo.foto ? <ProvisionalImage image={recuerdo.foto} className="h-12 w-12 rounded-xl object-cover" /> : <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-rose-100 dark:bg-rose-950/50"><AppIcon icon="📷" color="#e11d48" /></span>}
                    <span className="min-w-0"><span className="block truncate text-xs font-bold">{recuerdo.titulo}</span><span className="text-[10px] text-zinc-500">{formatDate(recuerdo.fecha)}</span></span>
                  </button>
                ))}
              </div>
            )}
          </section>

          <section className="rounded-3xl border border-rose-200 bg-white/75 p-4 dark:border-rose-900/60 dark:bg-zinc-900/75">
            <div className="mb-3 flex items-center justify-between">
              <div><h2 className="font-black text-rose-700 dark:text-rose-200">Objetivos de convivencia</h2><p className="text-[10px] text-zinc-500">A tu ritmo, sin obligaciones.</p></div>
              <span className="text-xs font-bold text-rose-600 dark:text-rose-300">{objetivosActivos.length} pendientes</span>
            </div>
            <form onSubmit={agregarMeta} className="mb-3 flex gap-2">
              <input aria-label="Nuevo objetivo de convivencia" value={metaDraft} onChange={event => setMetaDraft(event.target.value)} placeholder="Algo que te gustaría compartir…" className={textoInput} />
              <button type="submit" className={botonPrimario}>{metaEditandoId === null ? 'Agregar' : 'Guardar'}</button>
              {metaEditandoId !== null && <button type="button" onClick={() => { setMetaEditandoId(null); setMetaDraft(''); }} className="rounded-xl bg-zinc-100 px-3 text-xs font-bold dark:bg-zinc-800">Cancelar</button>}
            </form>
            {metas.slice(0, 8).map(meta => <p key={meta.id} className="mb-1 flex items-center gap-2 text-xs">
              <button type="button" onClick={() => void cambiarMeta(meta)} className="text-rose-600" aria-label={`${meta.completada ? 'Reabrir' : 'Completar'} objetivo ${meta.titulo}`}>{meta.completada ? '✓' : '○'}</button>
              <span className={`flex-1 ${meta.completada ? 'text-zinc-500 line-through' : ''}`}>{meta.titulo}</span>
              <button type="button" onClick={() => { setMetaEditandoId(meta.id ?? null); setMetaDraft(meta.titulo); }} className="text-[10px] font-bold text-rose-600 dark:text-rose-300">Editar</button>
              <button type="button" onClick={() => void moverPapelera('meta', meta.id!)} className="text-[10px] font-bold text-zinc-500">Papelera</button>
            </p>)}
          </section>
          <section className="grid grid-cols-1 gap-3 lg:grid-cols-2">
            <div className="rounded-3xl border border-rose-200 bg-white/80 p-4 dark:border-rose-900/60 dark:bg-zinc-900/75"><h2 className="font-black text-rose-700 dark:text-rose-200">Diario de relaciones</h2><p className="mt-1 rounded-xl bg-pink-100 px-3 py-2 text-xs text-rose-900 dark:bg-rose-950/40 dark:text-rose-100">¿Cómo te sentiste hoy en tus relaciones?</p><div className="my-2 flex justify-around">{['😟', '🙁', '😐', '🙂', '🥰'].map(cara => <button key={cara} type="button" onClick={() => { abrirReflexion(); setReflexionDraft(draft => ({ ...draft, situacion: '¿Cómo me sentí hoy en mis relaciones?', emociones: cara })); }} className="rounded-full p-1 text-xl transition hover:scale-110">{cara}</button>)}</div>{reflexiones[0] ? <p className="line-clamp-2 text-xs text-zinc-600 dark:text-zinc-300">Última nota: {reflexiones[0].situacion}</p> : <p className="text-xs text-zinc-500">Tu diario es privado y solo tú puedes verlo.</p>}<button type="button" onClick={() => abrirReflexion()} className="mt-3 w-full rounded-xl bg-rose-500 px-3 py-2 text-xs font-bold text-white transition hover:bg-rose-600">Escribir una entrada ✨</button></div>
            <div className="flex flex-col justify-between rounded-3xl border border-rose-200 bg-gradient-to-br from-rose-50 to-pink-100 p-4 dark:border-rose-900/60 dark:from-rose-950/40 dark:to-zinc-900"><div><h2 className="font-black text-rose-800 dark:text-rose-200">Una frase para ti ♡</h2><p className="mt-3 text-sm text-rose-950 dark:text-rose-100">“Puedes cuidar tus vínculos y también cuidar de ti.”</p></div><button type="button" onClick={() => setTab('limites')} className="mt-4 self-start text-xs font-bold text-rose-700 underline dark:text-rose-300">Revisar mis límites →</button></div>
          </section>
        </div>
      )}

      {['familia', 'amistades', 'pareja'].includes(tab) && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div><h2 className="text-lg font-black text-rose-700 dark:text-rose-200">{tab === 'familia' ? 'Familia' : tab === 'amistades' ? 'Amistades' : 'Pareja y vida afectiva'}</h2><p className="text-xs text-zinc-600 dark:text-zinc-400">Perfiles personales y detalles que quieres recordar.</p></div>
            <button type="button" onClick={() => abrirPersona()} className={botonPrimario}>+ Agregar persona</button>
          </div>
          {tab === 'pareja' && alexanderEnPapelera && <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-rose-300 bg-rose-50 p-3 text-xs dark:border-rose-800 dark:bg-rose-950/40"><span className="flex-1">Alexander está en la papelera.</span><button type="button" onClick={() => void restaurarPapelera({ tipo: 'persona', id: alexanderEnPapelera.id!, titulo: alexanderEnPapelera.nombre, eliminadoEn: alexanderEnPapelera.eliminadoEn! })} className="rounded-xl bg-rose-600 px-3 py-2 font-bold text-white">Restaurar a Alexander</button></div>}
          <input value={busqueda} onChange={event => setBusqueda(event.target.value)} placeholder="Buscar por nombre, gustos o notas…" aria-label="Buscar personas" className={textoInput} />
          <div className="flex items-center gap-4 overflow-x-auto rounded-3xl border border-rose-200 bg-white/75 p-3 dark:border-rose-900/60 dark:bg-zinc-900/70">
            {personasVisibles.slice(0, 8).map(persona => <button key={persona.id} type="button" onClick={() => abrirPersona(persona)} className="flex w-16 shrink-0 flex-col items-center gap-1 text-[10px] font-semibold"><span className="grid h-14 w-14 place-items-center overflow-hidden rounded-full bg-rose-100 ring-2 ring-rose-200 dark:bg-rose-950/60 dark:ring-rose-900">{persona.foto ? <ProvisionalImage image={persona.foto} className="h-full w-full object-cover" /> : <AppIcon icon={persona.tipo === 'familia' ? '👨‍👩‍👧' : persona.tipo === 'amistad' ? '🫂' : '💕'} color="#e11d48" className="text-xl" />}</span><span className="max-w-full truncate">{persona.nombre}</span></button>)}
            <button type="button" onClick={() => abrirPersona()} className="flex w-16 shrink-0 flex-col items-center gap-1 text-[10px] font-semibold text-rose-700 dark:text-rose-200"><span className="grid h-14 w-14 place-items-center rounded-full bg-pink-100 text-3xl text-rose-600 transition hover:scale-105 dark:bg-rose-950/50">+</span>Agregar</button>
          </div>
          <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
            <article className="rounded-3xl border border-rose-200 bg-white/80 p-4 shadow-sm dark:border-rose-900/60 dark:bg-zinc-900/75">
              <h3 className="font-black text-rose-800 dark:text-rose-200">{tab === 'familia' ? 'Estado de mi familia' : tab === 'amistades' ? 'Estado de mis amistades' : 'Cómo me siento en esta relación'}</h3>
              <p className="mt-1 text-xs text-zinc-500">{perfilDraft.estadoGrupos?.[grupoKey] ? etiquetaEstadoGrupo(perfilDraft.estadoGrupos[grupoKey]) : 'Tu percepción personal, sin calificar a nadie.'}</p>
              <div className="mt-3 flex gap-2">{['😟', '🙁', '😐', '🙂', '🥰'].map((cara, index) => {
                const valor = index + 1;
                return <button key={cara} type="button" onClick={() => { const estadoGrupos = { ...perfilDraft.estadoGrupos, [grupoKey]: valor }; actualizarPerfilDraft({ estadoGrupos }); void persistirPerfil({ ...perfilDraft, estadoGrupos }); }} aria-label={`Mi percepción: ${valor} de 5`} aria-pressed={perfilDraft.estadoGrupos?.[grupoKey] === valor} className={`rounded-full px-2 py-1 text-xl transition hover:scale-110 ${perfilDraft.estadoGrupos?.[grupoKey] === valor ? 'bg-rose-100 ring-2 ring-rose-400 dark:bg-rose-950/60' : ''}`}>{cara}</button>;
              })}</div>
            </article>
            <article className="rounded-3xl border border-rose-200 bg-gradient-to-br from-rose-50 to-pink-100 p-4 dark:border-rose-900/60 dark:from-rose-950/40 dark:to-zinc-900">
              <h3 className="font-black text-rose-800 dark:text-rose-200">Notas sobre {grupoNombre}</h3>
              <textarea aria-label={`Notas sobre ${grupoNombre}`} value={perfilDraft.notasGrupos?.[grupoKey] ?? ''} onChange={event => actualizarPerfilDraft({ notasGrupos: { ...perfilDraft.notasGrupos, [grupoKey]: event.target.value } })} rows={2} placeholder="Algo que agradeces o quieres recordar…" className={`${textoInput} mt-2`} />
              <button type="button" onClick={() => void persistirPerfil(perfilDraft)} className="mt-2 rounded-xl bg-white/80 px-3 py-1.5 text-[10px] font-bold text-rose-700 transition hover:bg-white dark:bg-zinc-900/70 dark:text-rose-200">Guardar nota</button>
            </article>
          </div>
          {tab === 'pareja' && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <article className="rounded-3xl border border-rose-200 bg-white/80 p-4 shadow-sm dark:border-rose-900/60 dark:bg-zinc-900/75"><h3 className="font-black text-rose-800 dark:text-rose-200">Tiempo juntos (aprox.)</h3>{personasDelGrupo.find(persona => persona.fechaConocimos) ? <><p className="mt-2 text-2xl font-black text-rose-700 dark:text-rose-200">{relationshipDuration(personasDelGrupo.find(persona => persona.fechaConocimos)!.fechaConocimos!)}</p><p className="text-[10px] text-zinc-500">Desde {formatDate(personasDelGrupo.find(persona => persona.fechaConocimos)!.fechaConocimos!)}</p></> : <p className="mt-2 text-xs text-zinc-500">Agrega la fecha en que se conocieron al perfil para verla aquí.</p>}<button type="button" onClick={() => personasDelGrupo[0] ? abrirPersona(personasDelGrupo[0]) : abrirPersona()} className="mt-2 text-[10px] font-bold text-rose-600 underline dark:text-rose-300">{personasDelGrupo.length ? 'Editar perfil' : 'Agregar pareja'}</button></article>
              <article className="rounded-3xl border border-rose-200 bg-gradient-to-br from-pink-50 to-rose-100 p-4 dark:border-rose-900/60 dark:from-rose-950/40 dark:to-zinc-900"><h3 className="font-black text-rose-800 dark:text-rose-200">Acuerdos importantes</h3><textarea value={perfilDraft.acuerdosPareja ?? ''} onChange={event => actualizarPerfilDraft({ acuerdosPareja: event.target.value })} rows={2} placeholder="Acuerdos que quieren cuidar…" className={`${textoInput} mt-2`} /><button type="button" onClick={() => void persistirPerfil(perfilDraft)} className="mt-2 rounded-xl bg-white/80 px-3 py-1.5 text-[10px] font-bold text-rose-700 dark:bg-zinc-900/70 dark:text-rose-200">Guardar acuerdos</button></article>
            </div>
          )}
          {tab === 'pareja' && <p className="rounded-2xl bg-rose-50 px-3 py-2 text-[10px] text-zinc-600 dark:bg-rose-950/30 dark:text-zinc-300">Tú y tu pareja pueden registrar propuestas en este dispositivo. Compartir envía un resumen; la app todavía no sincroniza cambios entre teléfonos.</p>}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <article className="rounded-3xl border border-rose-200 bg-white/80 p-4 dark:border-rose-900/60 dark:bg-zinc-900/75"><div className="mb-2 flex items-center justify-between gap-2"><h3 className="font-black text-rose-800 dark:text-rose-200">{tab === 'amistades' ? 'Planes con amigos' : tab === 'familia' ? 'Actividades familiares' : 'Planes para compartir'}</h3><button type="button" onClick={() => abrirActividad(undefined, personasDelGrupo.map(persona => persona.id!).filter(Boolean), false, tab === 'pareja')} className="text-[10px] font-bold text-rose-600">{tab === 'pareja' ? '+ Propuesta de pareja' : '+ Agregar'}</button></div>{actividadesDelGrupo.length ? actividadesDelGrupo.slice(0, 4).map(actividad => <div key={actividad.id} className="border-b border-rose-100 py-2 last:border-0 dark:border-rose-950"><div className="flex items-center gap-2 text-xs"><button type="button" onClick={() => void cambiarEstadoActividad(actividad)} className="text-rose-600" aria-label={`${actividad.estado === 'completada' ? 'Reabrir' : 'Completar'} ${actividad.titulo}`}>{actividad.estado === 'completada' ? '✓' : '○'}</button><span className="min-w-0 flex-1 truncate">{actividad.titulo}{actividad.propuestoPorPareja ? <small className="ml-1 text-rose-600">· propuesta de pareja</small> : null}</span><span className="shrink-0 text-[10px] text-zinc-500">{formatSpecialDate(actividad.fecha)} {actividad.hora ?? '09:00'}</span></div><div className="mt-1 flex flex-wrap gap-3 pl-6 text-[10px]"><button type="button" onClick={() => abrirActividad(actividad)} className="font-semibold text-rose-700 dark:text-rose-300">Editar</button>{actividad.estado !== 'completada' && <button type="button" onClick={() => void posponerActividad(actividad)} className="font-semibold text-rose-700 dark:text-rose-300">Posponer un día</button>}<button type="button" onClick={() => void compartirInformacion(actividad.titulo, `${actividad.titulo}\n${formatDate(actividad.fecha)} · ${actividad.hora ?? '09:00'}${actividad.notas ? `\n${actividad.notas}` : ''}`)} className="font-semibold text-rose-700 dark:text-rose-300">{tab === 'pareja' ? 'Compartir plan' : 'Compartir solo lectura'}</button><button type="button" onClick={() => void moverPapelera('actividad', actividad.id!)} className="font-semibold text-zinc-500">Eliminar</button></div></div>) : <p className="text-xs text-zinc-500">Los planes que vincules con {grupoNombre} aparecerán aquí.</p>}</article>
            <article className="rounded-3xl border border-rose-200 bg-white/80 p-4 dark:border-rose-900/60 dark:bg-zinc-900/75"><h3 className="mb-2 font-black text-rose-800 dark:text-rose-200">Fechas especiales</h3>{personasDelGrupo.filter(persona => persona.cumpleanos).length ? personasDelGrupo.filter(persona => persona.cumpleanos).slice(0, 4).map(persona => <div key={persona.id} className="flex items-center gap-2 py-1.5 text-xs"><AppIcon icon="🎂" color="#e11d48" /><span className="flex-1">{persona.nombre}</span><span className="text-zinc-500">{formatSpecialDate(persona.cumpleanos!)}</span></div>) : <p className="text-xs text-zinc-500">Agrega cumpleaños a los perfiles; también se mostrarán en el calendario unificado.</p>}{tab === 'amistades' && <button type="button" onClick={() => { setTab('resumen'); setDiaCalendario(getLocalDateISO()); }} className="mt-2 text-[10px] font-bold text-rose-600 underline">Ver calendario →</button>}</article>
          </div>
          {tab !== 'pareja' && <section className="rounded-3xl border border-rose-200 bg-white/80 p-4 dark:border-rose-900/60 dark:bg-zinc-900/75"><div className="mb-2 flex items-center justify-between"><h3 className="font-black text-rose-800 dark:text-rose-200">{tab === 'familia' ? 'Metas en familia' : 'Retos de amistad'}</h3><span className="text-[10px] text-zinc-500">{metasDelGrupo.filter(meta => !meta.completada).length} pendientes</span></div><form onSubmit={event => void agregarMeta(event)} className="flex gap-2"><input aria-label={`Nueva meta: ${grupoNombre}`} value={metaDraft} onChange={event => setMetaDraft(event.target.value)} placeholder={tab === 'familia' ? 'Algo que quieren hacer juntos…' : 'Algo que quieres intentar…'} className={textoInput} /><button type="submit" className={botonPrimario}>Agregar</button></form>{metasDelGrupo.map(meta => <div key={meta.id} className="flex items-center gap-2 border-b border-rose-100 py-2 text-xs dark:border-rose-950"><button type="button" onClick={() => void cambiarMeta(meta)} className="text-rose-600">{meta.completada ? '✓' : '○'}</button><span className={`flex-1 ${meta.completada ? 'line-through text-zinc-400' : ''}`}>{meta.titulo}</span></div>)}</section>}
          {tab === 'amistades' && <aside className="rounded-3xl border border-rose-200 bg-gradient-to-r from-rose-50 to-pink-100 p-4 text-xs dark:border-rose-900/60 dark:from-rose-950/40 dark:to-zinc-900"><b className="text-rose-800 dark:text-rose-200">Una amistad también se cuida en ambos sentidos.</b><p className="mt-1">Escucha, pide apoyo cuando lo necesites y reserva espacio para tus propios límites.</p></aside>}
          {personasVisibles.length === 0 ? <div className="rounded-3xl border border-dashed border-rose-300 p-8 text-center dark:border-rose-900"><AppIcon icon={tab === 'familia' ? '👨‍👩‍👧' : tab === 'amistades' ? '🫂' : '💕'} color="#e11d48" className="text-3xl" /><p className="mt-2 text-sm font-bold">Todavía no agregas personas aquí</p><p className="mt-1 text-xs text-zinc-500">Agrega solo a quienes quieras recordar en tu espacio privado.</p></div> : (
            <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
              {personasVisibles.map(persona => (
                <article key={persona.id} className="rounded-3xl border border-rose-200 bg-white/80 p-4 dark:border-rose-900/60 dark:bg-zinc-900/80">
                  <div className="flex gap-3">
                    {persona.foto ? <ProvisionalImage image={persona.foto} className="h-16 w-16 shrink-0 rounded-2xl object-cover" /> : <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-rose-100 dark:bg-rose-950/50"><AppIcon icon={persona.tipo === 'familia' ? '👨‍👩‍👧' : persona.tipo === 'amistad' ? '🫂' : persona.tipo === 'pareja' ? '💕' : '👤'} color="#e11d48" className="text-2xl" /></span>}
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2"><div><h3 className="truncate font-black">{persona.nombre}</h3><p className="text-[10px] capitalize text-rose-600 dark:text-rose-300">{persona.parentesco || persona.tipo}</p></div><button type="button" onClick={() => void cambiarFavoritaPersona(persona)} className="text-lg text-rose-600" aria-label={persona.favorita ? 'Quitar de favoritos' : 'Marcar favorito'}>{persona.favorita ? '♥' : '♡'}</button></div>
                      {persona.cumpleanos && <p className="mt-1 text-[10px] text-zinc-500">Cumpleaños: {formatDate(persona.cumpleanos)}</p>}
                      {persona.fechaConocimos && <p className="text-[10px] text-zinc-500">Nos conocimos: {formatDate(persona.fechaConocimos)}</p>}
                    </div>
                  </div>
                  {persona.intereses && <p className="mt-3 text-xs"><span className="font-bold text-rose-700 dark:text-rose-300">Intereses: </span>{persona.intereses}</p>}
                  {persona.detalles && <p className="mt-1 text-xs"><span className="font-bold text-rose-700 dark:text-rose-300">Le gusta: </span>{persona.detalles}</p>}
                  {persona.notas && <p className="mt-1 whitespace-pre-wrap text-xs text-zinc-600 dark:text-zinc-300">{persona.notas}</p>}
                  <div className="mt-3 flex flex-wrap gap-2 border-t border-rose-100 pt-3 dark:border-rose-950">
                    <button type="button" onClick={() => abrirPersona(persona)} className="rounded-lg bg-rose-50 px-2.5 py-1.5 text-[10px] font-bold text-rose-700 dark:bg-rose-950/50 dark:text-rose-200">Editar perfil</button>
                    <button type="button" onClick={() => abrirActividad(undefined, persona.id ? [persona.id] : [])} className="rounded-lg bg-rose-50 px-2.5 py-1.5 text-[10px] font-bold text-rose-700 dark:bg-rose-950/50 dark:text-rose-200">+ Plan</button>
                    <button type="button" onClick={() => abrirRecuerdo(undefined, { personaIds: persona.id ? [persona.id] : [], categoria: persona.tipo })} className="rounded-lg bg-rose-50 px-2.5 py-1.5 text-[10px] font-bold text-rose-700 dark:bg-rose-950/50 dark:text-rose-200">+ Recuerdo</button>
                    <button type="button" onClick={() => void moverPapelera('persona', persona.id!)} className="ml-auto rounded-lg px-2.5 py-1.5 text-[10px] font-bold text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800">Papelera</button>
                  </div>
                  <div className="mt-2 text-[10px] text-zinc-500">
                    {recuerdos.filter(item => item.personaIds.includes(persona.id!)).length} recuerdos · {actividades.filter(item => item.personaIds.includes(persona.id!)).length} actividades
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      )}

      {tab === 'recuerdos' && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-3"><div><h2 className="text-lg font-black text-rose-700 dark:text-rose-200">Álbum de recuerdos</h2><p className="text-xs text-zinc-600 dark:text-zinc-400">Momentos importantes, guardados en este dispositivo.</p></div><button type="button" onClick={() => abrirRecuerdo()} className={botonPrimario}>+ Guardar recuerdo</button></div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-[1fr_240px]"><input value={busqueda} onChange={event => setBusqueda(event.target.value)} placeholder="Buscar por título, lugar o persona…" aria-label="Buscar recuerdos" className={textoInput} /><label className="text-[10px] font-bold">Filtrar por persona<select value={recuerdoFiltroPersona} onChange={event => setRecuerdoFiltroPersona(event.target.value)} className={`${textoInput} mt-1`}><option value="todas">Todas las personas</option>{personas.map(persona => <option key={persona.id} value={persona.id}>{persona.nombre}</option>)}</select></label></div>
          {recuerdos.length === 0 ? <div className="rounded-3xl border border-dashed border-rose-300 p-8 text-center dark:border-rose-900"><AppIcon icon="📷" color="#e11d48" className="text-3xl" /><p className="mt-2 text-sm font-bold">Aún no hay recuerdos</p><p className="mt-1 text-xs text-zinc-500">Puedes guardar un momento con fecha, personas y fotografía.</p></div> : recuerdosFiltrados.length === 0 ? <p className="rounded-2xl bg-rose-50 p-4 text-xs text-zinc-600 dark:bg-rose-950/30 dark:text-zinc-300">No hay recuerdos que coincidan con esos filtros.</p> : [...recuerdosPorMes.entries()].map(([mes, items]) => <section key={mes} className="space-y-2"><h3 className="rounded-xl bg-rose-100 px-3 py-2 text-xs font-black capitalize text-rose-800 dark:bg-rose-950/50 dark:text-rose-200">{new Date(`${mes}-01T12:00:00`).toLocaleDateString('es-MX', { month: 'long', year: 'numeric' })} · {items.length} {items.length === 1 ? 'recuerdo' : 'recuerdos'}</h3><div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">{items.map(recuerdo => (
                <article key={recuerdo.id} className="overflow-hidden rounded-3xl border border-rose-200 bg-white/80 dark:border-rose-900/60 dark:bg-zinc-900/80">
                  {recuerdo.foto ? <ProvisionalImage image={recuerdo.foto} className="h-44 w-full object-cover" /> : <div className="flex h-28 items-center justify-center bg-gradient-to-br from-rose-100 to-pink-50 dark:from-rose-950/50 dark:to-zinc-900"><AppIcon icon="📷" color="#e11d48" className="text-3xl" /></div>}
                  <div className="space-y-2 p-4">
                    <div className="flex items-start justify-between gap-2"><div><p className="text-[10px] font-bold uppercase text-rose-600 dark:text-rose-300">{recuerdo.album || (recuerdo.categoria === 'general' ? 'General' : recuerdo.categoria)}</p><h3 className="font-black">{recuerdo.titulo}</h3></div><button type="button" onClick={() => void cambiarFavoritoRecuerdo(recuerdo)} aria-label={recuerdo.favorito ? 'Quitar recuerdo de favoritos' : 'Marcar recuerdo favorito'} className="text-lg text-rose-600">{recuerdo.favorito ? '♥' : '♡'}</button></div>
                    <p className="text-[10px] text-zinc-500">{formatDate(recuerdo.fecha)}{recuerdo.lugar ? ` · ${recuerdo.lugar}` : ''}</p>
                    {recuerdo.descripcion && <p className="line-clamp-3 whitespace-pre-wrap text-xs text-zinc-700 dark:text-zinc-300">{recuerdo.descripcion}</p>}
                    {nombresPersonas(recuerdo.personaIds) && <p className="text-[10px] text-rose-700 dark:text-rose-300">{nombresPersonas(recuerdo.personaIds)}</p>}
                    <div className="flex flex-wrap gap-3 border-t border-rose-100 pt-2 dark:border-rose-950"><button type="button" onClick={() => abrirRecuerdo(recuerdo)} className="text-[10px] font-bold text-rose-700 dark:text-rose-300">Editar</button>{['familia', 'amistad', 'pareja'].includes(recuerdo.categoria) && <button type="button" onClick={() => void compartirInformacion(recuerdo.titulo, `${recuerdo.titulo}\n${formatDate(recuerdo.fecha)}${recuerdo.lugar ? ` · ${recuerdo.lugar}` : ''}${recuerdo.descripcion ? `\n${recuerdo.descripcion}` : ''}`)} className="text-[10px] font-bold text-rose-700 dark:text-rose-300">Compartir resumen</button>}<button type="button" onClick={() => void moverPapelera('recuerdo', recuerdo.id!)} className="ml-auto text-[10px] font-bold text-zinc-500">Papelera</button></div>
                  </div>
                </article>
              ))}</div></section>)}
        </section>
      )}

      {tab === 'comunicacion' && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-3"><div><h2 className="text-lg font-black text-rose-700 dark:text-rose-200">Registro de conversaciones</h2><p className="text-xs text-zinc-600 dark:text-zinc-400">Anota cómo te comunicaste y cómo te sentiste.</p></div><button type="button" onClick={() => abrirReflexion()} className={botonPrimario}>+ Nueva entrada</button></div>
          <div className="grid grid-cols-1 gap-3 lg:grid-cols-[1.1fr_0.9fr]">
            <article className="rounded-3xl border border-rose-200 bg-white/80 p-4 dark:border-rose-900/60 dark:bg-zinc-900/75"><h3 className="mb-3 font-black text-rose-800 dark:text-rose-200">Conversaciones recientes</h3>{reflexiones.length ? [...reflexiones].sort((a, b) => b.creadoEn - a.creadoEn).slice(0, 4).map(reflexion => <div key={reflexion.id} className="mb-2 flex items-center gap-2 rounded-xl bg-rose-50/70 p-2.5 text-xs dark:bg-rose-950/25"><AppIcon icon="💬" color="#e11d48" /><span className="min-w-0 flex-1"><b className="block truncate">{reflexion.situacion}</b><span className="text-[10px] text-zinc-500">{formatDate(reflexion.fecha)}{reflexion.personaId ? ` · Con ${personas.find(persona => persona.id === reflexion.personaId)?.nombre ?? 'persona'}` : ''}{reflexion.emociones ? ` · ${reflexion.emociones}` : ''}</span></span><button type="button" onClick={() => abrirReflexion(reflexion)} className="text-[10px] font-bold text-rose-600">Editar</button></div>) : <p className="text-xs text-zinc-500">Tus entradas aparecerán aquí.</p>}</article>
            <article className="rounded-3xl border border-rose-200 bg-white/80 p-4 dark:border-rose-900/60 dark:bg-zinc-900/75"><h3 className="font-black text-rose-800 dark:text-rose-200">Mi estilo de comunicación</h3><p className="mb-3 mt-1 text-[10px] text-zinc-500">Autoevaluación opcional.</p>{([['asertiva', 'Asertiva'], ['tranquila', 'Tranquila'], ['ansiosa', 'Ansiosa']] as const).map(([key, label]) => <label key={key} className="mb-2 grid grid-cols-[68px_1fr_48px] items-center gap-2 text-[10px]"><span>{label}</span><input type="range" min="0" max="100" value={perfilDraft.estiloComunicacion?.[key] ?? 50} onChange={event => actualizarPerfilDraft({ estiloComunicacion: { ...perfilDraft.estiloComunicacion, [key]: Number(event.target.value) } })} className="accent-rose-500" aria-label={`Nivel ${label}`} /><b className="text-right text-rose-700 dark:text-rose-200">{perfilDraft.estiloComunicacion?.[key] === undefined ? '—' : `${perfilDraft.estiloComunicacion?.[key]}%`}</b></label>)}<button type="button" onClick={() => void persistirPerfil(perfilDraft)} className="mt-2 rounded-xl bg-rose-100 px-3 py-2 text-[10px] font-bold text-rose-800 dark:bg-rose-950/60 dark:text-rose-200">Guardar estilo</button></article>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {EJERCICIOS.map(ejercicio => <article key={ejercicio.titulo} className="rounded-2xl border border-rose-200 bg-white/75 p-4 dark:border-rose-900/60 dark:bg-zinc-900/75"><h3 className="text-xs font-black text-rose-700 dark:text-rose-200">{ejercicio.titulo}</h3><p className="mt-2 text-xs text-zinc-600 dark:text-zinc-300">“{ejercicio.ejemplo}”</p><button type="button" onClick={() => { abrirReflexion(); setReflexionDraft(draft => ({ ...draft, ejercicio: ejercicio.titulo, mensaje: ejercicio.ejemplo })); }} className="mt-3 text-[10px] font-bold text-rose-600 underline dark:text-rose-300">Reflexionar con este ejercicio</button></article>)}
          </div>
          <div className="rounded-3xl border border-rose-200 bg-white/75 p-4 dark:border-rose-900/60 dark:bg-zinc-900/75"><h3 className="mb-3 font-black">Mis reflexiones</h3>
            {reflexiones.length === 0 ? <p className="text-xs text-zinc-500">Aún no has guardado reflexiones.</p> : [...reflexiones].sort((a, b) => b.creadoEn - a.creadoEn).map(reflexion => <article key={reflexion.id} className="mb-3 rounded-2xl bg-rose-50/70 p-3 dark:bg-rose-950/20"><div className="flex items-start justify-between gap-2"><div><p className="text-[10px] text-zinc-500">{formatDate(reflexion.fecha)}{reflexion.ejercicio ? ` · ${reflexion.ejercicio}` : ''}</p><h4 className="mt-1 text-xs font-bold">{reflexion.situacion}</h4></div><div className="flex gap-3"><button type="button" onClick={() => abrirReflexion(reflexion)} className="text-[10px] font-bold text-rose-600 dark:text-rose-300">Editar</button><button type="button" onClick={() => void moverPapelera('reflexion', reflexion.id!)} className="text-[10px] text-zinc-500">Papelera</button></div></div>{reflexion.emociones && <p className="mt-2 text-xs"><b>Sentí:</b> {reflexion.emociones}</p>}{reflexion.necesidad && <p className="mt-1 text-xs"><b>Necesitaba:</b> {reflexion.necesidad}</p>}{reflexion.mensaje && <p className="mt-1 whitespace-pre-wrap text-xs"><b>Quería expresar:</b> {reflexion.mensaje}</p>}{reflexion.resultado && <p className="mt-1 text-xs"><b>Resultado:</b> {reflexion.resultado}</p>}{reflexion.limite && <p className="mt-1 text-xs"><b>Límite/acuerdo:</b> {reflexion.limite}</p>}</article>)}
          </div>
        </section>
      )}

      {tab === 'limites' && (
        <section className="space-y-4">
          <div><h2 className="text-lg font-black text-rose-700 dark:text-rose-200">Mis límites</h2><p className="text-xs text-zinc-600 dark:text-zinc-400">Recordatorios para cuidar tu bienestar y comunicar lo que necesitas.</p></div>
          <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
            <form onSubmit={guardarPerfil} className="rounded-3xl border border-rose-200 bg-white/80 p-4 dark:border-rose-900/60 dark:bg-zinc-900/75"><h3 className="mb-3 font-black text-rose-800 dark:text-rose-200">Lo que quiero cuidar</h3><label className="mb-3 block space-y-1 text-xs font-bold">Mis límites<textarea value={perfilDraft.limites} onChange={event => actualizarPerfilDraft({ limites: event.target.value })} rows={4} placeholder="Ej. Necesito tiempo para mí…" className={textoInput} /></label><label className="mb-3 block space-y-1 text-xs font-bold">No negociables<textarea value={perfilDraft.noNegociables} onChange={event => actualizarPerfilDraft({ noNegociables: event.target.value })} rows={3} placeholder="Lo que es importante para mi bienestar…" className={textoInput} /></label><button type="submit" className={botonPrimario}>Guardar mis límites</button></form>
            <div className="space-y-3"><article className="rounded-3xl border border-rose-200 bg-white/80 p-4 dark:border-rose-900/60 dark:bg-zinc-900/75"><h3 className="font-black text-rose-800 dark:text-rose-200">¿Cómo me siento al poner límites?</h3><div className="mt-3 flex items-center gap-4"><div className="grid h-20 w-20 place-items-center rounded-full border-[8px] border-rose-300 text-lg font-black text-rose-700 dark:text-rose-200">{perfilDraft.seguridadLimites ? `${perfilDraft.seguridadLimites}/5` : '—'}</div><p className="text-xs text-zinc-600 dark:text-zinc-300">Registra tu percepción personal; puede cambiar según la situación.</p></div><div className="mt-2 flex gap-1">{['😟', '🙁', '😐', '🙂', '🥰'].map((cara, index) => <button key={cara} type="button" onClick={() => { const seguridadLimites = index + 1; actualizarPerfilDraft({ seguridadLimites }); void persistirPerfil({ ...perfilDraft, seguridadLimites }); }} className="rounded-full p-1 text-xl hover:bg-rose-50 dark:hover:bg-rose-950/40" aria-label={`Seguridad al poner límites: ${index + 1} de 5`}>{cara}</button>)}</div></article><article className="rounded-3xl border border-rose-200 bg-gradient-to-br from-pink-50 to-rose-100 p-4 dark:border-rose-900/60 dark:from-rose-950/40 dark:to-zinc-900"><h3 className="font-black text-rose-800 dark:text-rose-200">Situaciones difíciles</h3><p className="mt-2 text-xs">¿Qué conversación te cuesta tener? Preparar lo que quieres decir puede ayudarte.</p><button type="button" onClick={() => abrirReflexion(undefined, '¿Qué conversación me cuesta tener?')} className="mt-3 text-xs font-bold text-rose-700 underline dark:text-rose-300">Preparar una conversación →</button></article></div>
          </div>
          <div className="rounded-3xl border border-rose-200 bg-white/80 p-4 dark:border-rose-900/60 dark:bg-zinc-900/75"><h3 className="mb-3 font-black text-rose-800 dark:text-rose-200">Frases para practicar</h3><div className="grid grid-cols-1 gap-2 sm:grid-cols-2">{EJERCICIOS.filter(ejercicio => ejercicio.titulo === 'Decir que no' || ejercicio.titulo === 'Establecer un límite' || ejercicio.titulo === 'Comunicar una necesidad').map(ejercicio => <button key={ejercicio.titulo} type="button" onClick={() => { abrirReflexion(); setReflexionDraft(draft => ({ ...draft, ejercicio: ejercicio.titulo, mensaje: ejercicio.ejemplo })); }} className="rounded-2xl bg-rose-50 p-3 text-left text-xs text-rose-900 dark:bg-rose-950/30 dark:text-rose-100"><b>{ejercicio.titulo}</b><p className="mt-1">{ejercicio.ejemplo}</p></button>)}</div></div>
        </section>
      )}

      {tab === 'pareja' && (
        <section className="space-y-4">
          <div className="rounded-3xl border border-rose-200 bg-white/75 p-4 dark:border-rose-900/60 dark:bg-zinc-900/75">
            <h2 className="font-black text-rose-700 dark:text-rose-200">Mis valores y necesidades afectivas</h2>
            <p className="mb-4 mt-1 text-xs text-zinc-600 dark:text-zinc-400">Este espacio también es tuyo aunque actualmente no tengas pareja.</p>
            <form onSubmit={guardarPerfil} className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="space-y-1 text-[11px] font-bold">Mi situación sentimental<input value={perfilDraft.situacionSentimental} onChange={event => actualizarPerfilDraft({ situacionSentimental: event.target.value })} placeholder="Opcional" className={textoInput} /></label>
              <label className="space-y-1 text-[11px] font-bold">Qué busco en una relación<textarea value={perfilDraft.busco} onChange={event => actualizarPerfilDraft({ busco: event.target.value })} rows={2} className={textoInput} /></label>
              <label className="space-y-1 text-[11px] font-bold">Valores importantes<textarea value={perfilDraft.valores} onChange={event => actualizarPerfilDraft({ valores: event.target.value })} rows={2} className={textoInput} /></label>
              <label className="space-y-1 text-[11px] font-bold">Cualidades que valoro<textarea value={perfilDraft.cualidades} onChange={event => actualizarPerfilDraft({ cualidades: event.target.value })} rows={2} className={textoInput} /></label>
              <label className="space-y-1 text-[11px] font-bold">No negociables<textarea value={perfilDraft.noNegociables} onChange={event => actualizarPerfilDraft({ noNegociables: event.target.value })} rows={2} className={textoInput} /></label>
              <label className="space-y-1 text-[11px] font-bold">Mis límites personales<textarea value={perfilDraft.limites} onChange={event => actualizarPerfilDraft({ limites: event.target.value })} rows={2} className={textoInput} /></label>
              <label className="space-y-1 text-[11px] font-bold">Necesidades afectivas<textarea value={perfilDraft.necesidades} onChange={event => actualizarPerfilDraft({ necesidades: event.target.value })} rows={2} className={textoInput} /></label>
              <label className="space-y-1 text-[11px] font-bold">Expectativas de comunicación<textarea value={perfilDraft.comunicacion} onChange={event => actualizarPerfilDraft({ comunicacion: event.target.value })} rows={2} className={textoInput} /></label>
              <div className="sm:col-span-2"><button type="submit" className={botonPrimario}>Guardar mi reflexión personal</button></div>
            </form>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {['¿Cómo quiero sentirme en una relación?', '¿Qué necesito emocionalmente?', '¿Qué cosas no estoy dispuesta a negociar?', '¿Estoy expresando mis necesidades?', '¿Mis límites están siendo respetados?', '¿Mis vínculos son coherentes con mis valores?'].map(prompt => <button key={prompt} type="button" onClick={() => abrirReflexion(undefined, prompt)} className="rounded-2xl border border-rose-200 bg-rose-50/70 p-3 text-left text-xs font-semibold text-rose-900 hover:bg-rose-100 dark:border-rose-900/60 dark:bg-rose-950/25 dark:text-rose-100">{prompt}</button>)}
          </div>
          <section className="rounded-3xl border border-rose-200 bg-white/80 p-4 dark:border-rose-900/60 dark:bg-zinc-900/75"><div className="mb-3 flex items-center justify-between"><div><h3 className="font-black text-rose-800 dark:text-rose-200">Metas en pareja</h3><p className="text-[10px] text-zinc-500">Pequeños pasos que elijan cuidar.</p></div><span className="text-[10px] text-rose-600">{metasDelGrupo.filter(meta => !meta.completada).length} pendientes</span></div><form onSubmit={event => void agregarMeta(event)} className="flex gap-2"><input aria-label="Nueva meta en pareja" value={metaDraft} onChange={event => setMetaDraft(event.target.value)} placeholder="Ej. Reservar una tarde para conversar…" className={textoInput} /><button type="submit" className={botonPrimario}>Agregar</button></form>{metasDelGrupo.map(meta => <div key={meta.id} className="flex items-center gap-2 border-b border-rose-100 py-2 text-xs dark:border-rose-950"><button type="button" onClick={() => void cambiarMeta(meta)} className="text-rose-600">{meta.completada ? '✓' : '○'}</button><span className={`flex-1 ${meta.completada ? 'line-through text-zinc-400' : ''}`}>{meta.titulo}</span></div>)}</section>
          <div className="rounded-3xl border border-rose-200 bg-white/75 p-4 dark:border-rose-900/60 dark:bg-zinc-900/75"><div className="mb-3 flex items-center justify-between"><h3 className="font-black">Registro de momentos</h3><button type="button" onClick={() => abrirRecuerdo(undefined, { personaIds: personasDelGrupo.map(persona => persona.id!).filter(Boolean), categoria: 'pareja' })} className="text-[10px] font-bold text-rose-600">+ Agregar momento</button></div>{recuerdos.filter(item => item.categoria === 'pareja').length === 0 ? <p className="text-xs text-zinc-500">Tus recuerdos afectivos aparecerán aquí cuando los registres.</p> : <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">{recuerdos.filter(item => item.categoria === 'pareja').slice(0, 8).map(item => <button key={item.id} type="button" onClick={() => abrirRecuerdo(item)} className="overflow-hidden rounded-xl border border-rose-100 text-left dark:border-rose-950">{item.foto ? <ProvisionalImage image={item.foto} className="h-20 w-full object-cover" /> : <div className="grid h-20 place-items-center bg-rose-50 dark:bg-rose-950/30"><AppIcon icon="💗" color="#e11d48" /></div>}<span className="block truncate p-2 text-[10px] font-bold">{item.titulo}</span></button>)}</div>}</div>
        </section>
      )}

      {tab === 'evolucion' && (
        <section className="space-y-4">
          <div><h2 className="text-lg font-black text-rose-700 dark:text-rose-200">Mi evolución</h2><p className="text-xs text-zinc-600 dark:text-zinc-400">Revisa tus actividades y registros; no son una medida del valor de tus vínculos.</p></div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              ['Actividades compartidas este mes', actividadEsteMes],
              ['Recuerdos registrados este mes', recuerdoEsteMes],
              ['Reflexiones realizadas este mes', reflexionesEsteMes],
              ['Objetivos alcanzados', metasTodas.filter(meta => !meta.eliminadoEn && meta.completada).length],
            ].map(([label, valor]) => <div key={label} className="rounded-2xl border border-rose-200 bg-white/75 p-4 dark:border-rose-900/60 dark:bg-zinc-900/75"><p className="text-2xl font-black text-rose-700 dark:text-rose-200">{valor}</p><p className="text-[10px] text-zinc-500">{label}</p></div>)}
          </div>
          <div className="rounded-3xl border border-rose-200 bg-white/75 p-4 dark:border-rose-900/60 dark:bg-zinc-900/75"><h3 className="font-black">Comparación de actividades completadas</h3><p className="mt-2 text-xs text-zinc-600 dark:text-zinc-400">Este mes: <b>{actividadEsteMes}</b> · Mes anterior: <b>{actividadMesAnterior}</b></p><div className="mt-3 flex h-3 overflow-hidden rounded-full bg-rose-100 dark:bg-zinc-800"><div className="rounded-full bg-rose-500 transition-all" style={{ width: `${Math.min(100, actividadEsteMes / Math.max(1, actividadEsteMes, actividadMesAnterior) * 100)}%` }} /></div><p className="mt-3 text-[10px] text-zinc-500">Las cifras cuentan tus propios registros y planes, no califican a ninguna persona ni relación.</p></div>
          <div className="rounded-3xl border border-rose-200 bg-white/75 p-4 dark:border-rose-900/60 dark:bg-zinc-900/75"><h3 className="mb-3 font-black">Historial reciente</h3>{[...actividades.filter(item => !item.eliminadoEn), ...recuerdos].sort((a, b) => ('completadaEn' in b ? b.completadaEn ?? 0 : new Date(`${b.fecha}T12:00:00`).getTime()) - ('completadaEn' in a ? a.completadaEn ?? 0 : new Date(`${a.fecha}T12:00:00`).getTime())).slice(0, 10).map(item => <div key={`${'estado' in item ? 'actividad' : 'recuerdo'}-${item.id}`} className="flex items-center gap-2 border-b border-zinc-100 py-2 text-xs dark:border-zinc-800"><AppIcon icon={'estado' in item ? '🫂' : '📷'} color="#e11d48" /><span className="flex-1">{'titulo' in item ? item.titulo : ''}</span><span className="text-[10px] text-zinc-500">{'fecha' in item ? formatDate(item.fecha) : ''}</span></div>)}</div>
        </section>
      )}

      {tab === 'ajustes' && (
        <section className="space-y-4">
          <div className="rounded-3xl border border-rose-200 bg-white/75 p-4 dark:border-rose-900/60 dark:bg-zinc-900/75">
            <h2 className="font-black text-rose-700 dark:text-rose-200">Privacidad y recordatorios</h2>
            <p className="mb-4 mt-1 text-xs text-zinc-600 dark:text-zinc-400">Toda la información se guarda localmente en este dispositivo. Las notificaciones se revisan mientras YES está abierto.</p>
            <div className="flex flex-wrap items-center gap-3">
              <button type="button" onClick={() => void solicitarRecordatorios()} className={botonPrimario}>{perfilDraft.recordatoriosActivos ? 'Desactivar avisos' : 'Activar avisos de fechas'}</button>
              <label className="flex items-center gap-2 text-xs">Conservar en papelera
                <select value={perfilDraft.diasPapelera} onChange={event => void guardarDiasPapelera(Number(event.target.value))} className={textoInput + ' w-auto'}>
                  <option value={30}>30 días</option><option value={90}>90 días</option><option value={365}>1 año</option>
                </select>
              </label>
              <button type="button" onClick={() => void exportarDatos()} className="rounded-xl border border-rose-300 bg-white px-4 py-2.5 text-xs font-bold text-rose-700 hover:bg-rose-50 dark:border-rose-800 dark:bg-zinc-900 dark:text-rose-200 dark:hover:bg-rose-950/40">Exportar respaldo JSON</button>
            </div>
          </div>
          {alexanderEnPapelera && <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-rose-300 bg-rose-50 p-3 text-xs dark:border-rose-800 dark:bg-rose-950/40"><span className="flex-1"><b>Alexander</b> está en la papelera de Pareja.</span><button type="button" onClick={() => void restaurarPapelera({ tipo: 'persona', id: alexanderEnPapelera.id!, titulo: alexanderEnPapelera.nombre, eliminadoEn: alexanderEnPapelera.eliminadoEn! })} className="rounded-xl bg-rose-600 px-3 py-2 font-bold text-white">Restaurar a Alexander</button></div>}
          <div className="rounded-3xl border border-rose-200 bg-white/75 p-4 dark:border-rose-900/60 dark:bg-zinc-900/75"><h3 className="font-black">Papelera ({papelera.length})</h3><p className="mb-3 mt-1 text-[10px] text-zinc-500">Los elementos se eliminan definitivamente después de {perfilGuardado.diasPapelera} días. Alexander en Pareja se conserva hasta restaurarlo o eliminarlo manualmente.</p>{papelera.length === 0 ? <p className="text-xs text-zinc-500">La papelera está vacía.</p> : papelera.map(item => <div key={`${item.tipo}-${item.id}`} className="flex flex-wrap items-center gap-2 border-b border-zinc-100 py-2 text-xs dark:border-zinc-800"><span className="min-w-0 flex-1 truncate">{item.titulo}</span><span className="text-[10px] text-zinc-500">{item.tipo}</span><button type="button" onClick={() => void restaurarPapelera(item)} className="font-bold text-rose-600 dark:text-rose-300">Restaurar</button><button type="button" onClick={() => void eliminarDefinitivo(item)} className="font-bold text-zinc-500">Eliminar</button></div>)}</div>
          <div className="rounded-2xl border border-rose-200 bg-rose-50/70 p-4 text-xs text-rose-950 dark:border-rose-900/60 dark:bg-rose-950/20 dark:text-rose-100"><b>Un espacio personal, no de vigilancia.</b><p className="mt-1">Las estadísticas reflejan tus actividades y recuerdos. No se asignan puntuaciones a las personas ni se mide cuánto te quieren.</p></div>
        </section>
      )}

      {personaModal && (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/70 p-3 pt-[calc(env(safe-area-inset-top)+0.75rem)] backdrop-blur-sm sm:items-center sm:p-5">
          <form onSubmit={event => void guardarPersona(event)} className="my-0 max-h-[calc(100dvh-1.5rem)] w-full max-w-xl space-y-3 overflow-y-auto overscroll-contain rounded-3xl border border-rose-300 bg-white p-4 text-zinc-900 shadow-2xl sm:my-auto sm:max-h-[90dvh] sm:p-5 dark:border-rose-900 dark:bg-zinc-900 dark:text-zinc-100">
            <div className="flex items-center justify-between"><h2 className="font-black text-rose-700 dark:text-rose-200">{personaEditando ? 'Editar persona' : 'Agregar persona'}</h2><button type="button" onClick={() => setPersonaModal(false)} aria-label="Cerrar cuadro, permanecer en Relaciones" className="rounded-full p-2 text-2xl leading-none text-zinc-500 hover:bg-rose-50 dark:hover:bg-rose-950/40">×</button></div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="space-y-1 text-[11px] font-bold">Nombre<input required maxLength={100} value={personaDraft.nombre} onChange={event => setPersonaDraft(draft => ({ ...draft, nombre: event.target.value }))} className={textoInput} /></label>
              <fieldset className="space-y-1"><legend className="text-[11px] font-bold">Tipo de persona</legend><div className="grid grid-cols-2 gap-1.5">{([['familia', 'Familia', '🏠'], ['amistad', 'Amistad', '🫂'], ['pareja', 'Pareja', '💞'], ['otro', 'Otro', '👤']] as const).map(([tipo, etiqueta, icono]) => <button key={tipo} type="button" onClick={() => setPersonaDraft(draft => ({ ...draft, tipo }))} aria-pressed={personaDraft.tipo === tipo} className={`flex items-center gap-2 rounded-xl border px-2 py-2 text-left text-[10px] font-bold transition ${personaDraft.tipo === tipo ? 'border-rose-500 bg-rose-100 text-rose-800 shadow-sm dark:bg-rose-950/60 dark:text-rose-100' : 'border-rose-100 bg-white text-zinc-600 hover:border-rose-300 dark:border-rose-950 dark:bg-zinc-950 dark:text-zinc-300'}`}><AppIcon icon={icono} color="#e11d48" />{etiqueta}</button>)}</div></fieldset>
              <label className="space-y-1 text-[11px] font-bold">Parentesco / relación<input value={personaDraft.parentesco} onChange={event => setPersonaDraft(draft => ({ ...draft, parentesco: event.target.value }))} placeholder="Opcional" className={textoInput} /></label>
              <label className="space-y-1 text-[11px] font-bold">Cumpleaños<input type="date" value={personaDraft.cumpleanos} onChange={event => setPersonaDraft(draft => ({ ...draft, cumpleanos: event.target.value }))} className={textoInput} /></label>
              <label className="space-y-1 text-[11px] font-bold">Fecha en que se conocieron<input type="date" value={personaDraft.fechaConocimos} onChange={event => setPersonaDraft(draft => ({ ...draft, fechaConocimos: event.target.value }))} className={textoInput} /></label>
              <label className="flex items-center gap-2 text-xs font-bold"><input type="checkbox" checked={personaDraft.favorita} onChange={event => setPersonaDraft(draft => ({ ...draft, favorita: event.target.checked }))} className="accent-rose-600" /> Favorita</label>
            </div>
            <label className="block space-y-1 text-[11px] font-bold">Gustos e intereses<textarea rows={2} value={personaDraft.intereses} onChange={event => setPersonaDraft(draft => ({ ...draft, intereses: event.target.value }))} className={textoInput} /></label>
            <label className="block space-y-1 text-[11px] font-bold">Comidas, actividades o detalles que le gustan<textarea rows={2} value={personaDraft.detalles} onChange={event => setPersonaDraft(draft => ({ ...draft, detalles: event.target.value }))} className={textoInput} /></label>
            <label className="block space-y-1 text-[11px] font-bold">Notas personales<textarea rows={3} value={personaDraft.notas} onChange={event => setPersonaDraft(draft => ({ ...draft, notas: event.target.value }))} className={textoInput} /></label>
            <div className="flex flex-wrap items-center gap-3"><label className="text-[11px] font-bold">Fotografía<input type="file" accept="image/*" onChange={event => { const file = event.target.files?.[0]; if (file) setPersonaDraft(draft => ({ ...draft, foto: file })); }} className="mt-1 block max-w-full text-[10px]" /></label>{personaDraft.foto && <><ProvisionalImage image={personaDraft.foto} className="h-12 w-12 rounded-xl object-cover" /><button type="button" onClick={() => setPersonaDraft(draft => ({ ...draft, foto: undefined }))} className="text-[10px] text-rose-600 underline">Quitar foto</button></>}</div>
            {error && <p role="alert" className="text-xs text-rose-600">{error}</p>}
            <div className="flex justify-end gap-2 border-t border-rose-100 pt-3 dark:border-rose-950"><button type="button" onClick={() => setPersonaModal(false)} className="rounded-xl bg-zinc-100 px-4 py-2 text-xs font-bold text-zinc-700 dark:bg-zinc-800 dark:text-zinc-200">Cerrar y permanecer aquí</button><button type="submit" className={botonPrimario}>Guardar persona</button></div>
          </form>
        </div>
      )}

      {recuerdoModal && (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/70 p-3 pt-[calc(env(safe-area-inset-top)+0.75rem)] backdrop-blur-sm sm:items-center sm:p-5">
          <form onSubmit={event => void guardarRecuerdo(event)} className="my-0 max-h-[calc(100dvh-1.5rem)] w-full max-w-xl space-y-3 overflow-y-auto overscroll-contain rounded-3xl border border-rose-300 bg-white p-4 text-zinc-900 shadow-2xl sm:my-auto sm:max-h-[90dvh] sm:p-5 dark:border-rose-900 dark:bg-zinc-900 dark:text-zinc-100">
            <div className="flex items-center justify-between"><h2 className="font-black text-rose-700 dark:text-rose-200">{recuerdoEditando ? 'Editar recuerdo' : 'Guardar recuerdo'}</h2><button type="button" onClick={() => setRecuerdoModal(false)} aria-label="Cerrar cuadro, permanecer en Relaciones" className="rounded-full p-2 text-2xl leading-none text-zinc-500 hover:bg-rose-50 dark:hover:bg-rose-950/40">×</button></div>
            <label className="block space-y-1 text-[11px] font-bold">Título<input required maxLength={120} value={recuerdoDraft.titulo} onChange={event => setRecuerdoDraft(draft => ({ ...draft, titulo: event.target.value }))} className={textoInput} /></label>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <label className="space-y-1 text-[11px] font-bold">Fecha<input required type="date" value={recuerdoDraft.fecha} onChange={event => setRecuerdoDraft(draft => ({ ...draft, fecha: event.target.value }))} className={textoInput} /></label>
              <label className="space-y-1 text-[11px] font-bold">Lugar<input value={recuerdoDraft.lugar} onChange={event => setRecuerdoDraft(draft => ({ ...draft, lugar: event.target.value }))} className={textoInput} /></label>
              <label className="space-y-1 text-[11px] font-bold">Álbum<input maxLength={60} value={recuerdoDraft.album} onChange={event => setRecuerdoDraft(draft => ({ ...draft, album: event.target.value }))} className={textoInput} placeholder="Ej. Vacaciones" /></label>
            </div>
            <label className="block space-y-1 text-[11px] font-bold">Categoría<select value={recuerdoDraft.categoria} onChange={event => setRecuerdoDraft(draft => ({ ...draft, categoria: event.target.value as CategoriaRecuerdo }))} className={textoInput}><option value="general">General</option><option value="familia">Familia</option><option value="amistad">Amistades</option><option value="pareja">Vida afectiva</option><option value="otro">Otro</option></select></label>
            <label className="block space-y-1 text-[11px] font-bold">Descripción<textarea rows={3} value={recuerdoDraft.descripcion} onChange={event => setRecuerdoDraft(draft => ({ ...draft, descripcion: event.target.value }))} className={textoInput} /></label>
            <fieldset><legend className="mb-1 text-[11px] font-bold">Personas relacionadas</legend><div className="flex max-h-24 flex-wrap gap-2 overflow-y-auto">{personas.map(persona => <label key={persona.id} className="flex items-center gap-1 rounded-lg bg-rose-50 px-2 py-1 text-[10px] dark:bg-rose-950/30"><input type="checkbox" checked={recuerdoDraft.personaIds.includes(persona.id!)} onChange={event => setRecuerdoDraft(draft => ({ ...draft, personaIds: event.target.checked ? [...draft.personaIds, persona.id!] : draft.personaIds.filter(id => id !== persona.id) }))} className="accent-rose-600" />{persona.nombre}</label>)}</div></fieldset>
            <div className="flex flex-wrap items-center gap-3"><label className="text-[11px] font-bold">Fotografía<input type="file" accept="image/*" onChange={event => { const file = event.target.files?.[0]; if (file) setRecuerdoDraft(draft => ({ ...draft, foto: file })); }} className="mt-1 block max-w-full text-[10px]" /></label><label className="flex items-center gap-1 text-xs"><input type="checkbox" checked={recuerdoDraft.favorito} onChange={event => setRecuerdoDraft(draft => ({ ...draft, favorito: event.target.checked }))} className="accent-rose-600" /> Favorito</label>{recuerdoDraft.foto && <><ProvisionalImage image={recuerdoDraft.foto} className="h-12 w-12 rounded-xl object-cover" /><button type="button" onClick={() => setRecuerdoDraft(draft => ({ ...draft, foto: undefined }))} className="text-[10px] text-rose-600 underline">Quitar foto</button></>}</div>
            {error && <p role="alert" className="text-xs text-rose-600">{error}</p>}
            <div className="flex justify-end gap-2 border-t border-rose-100 pt-3 dark:border-rose-950"><button type="button" onClick={() => setRecuerdoModal(false)} className="rounded-xl bg-zinc-100 px-4 py-2 text-xs font-bold text-zinc-700 dark:bg-zinc-800 dark:text-zinc-200">Cerrar y permanecer aquí</button><button type="submit" className={botonPrimario}>Guardar recuerdo</button></div>
          </form>
        </div>
      )}

      {actividadModal && (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/70 p-3 pt-[calc(env(safe-area-inset-top)+0.75rem)] backdrop-blur-sm sm:items-center sm:p-5">
          <form onSubmit={event => void guardarActividad(event)} className="my-0 max-h-[calc(100dvh-1.5rem)] w-full max-w-md space-y-3 overflow-y-auto overscroll-contain rounded-3xl border border-rose-300 bg-white p-4 text-zinc-900 shadow-2xl sm:my-auto sm:max-h-[90dvh] sm:p-5 dark:border-rose-900 dark:bg-zinc-900 dark:text-zinc-100">
            <div className="flex items-center justify-between"><h2 className="font-black text-rose-700 dark:text-rose-200">{actividadEditando ? (actividadEsRecordatorio ? 'Editar recordatorio' : 'Editar plan') : actividadEsRecordatorio ? 'Crear recordatorio' : 'Planear tiempo juntos'}</h2><button type="button" onClick={() => { setActividadModal(false); setActividadEditando(null); }} aria-label="Cerrar cuadro, permanecer en Relaciones" className="rounded-full p-2 text-2xl leading-none text-zinc-500 hover:bg-rose-50 dark:hover:bg-rose-950/40">×</button></div>
            <label className="block space-y-1 text-[11px] font-bold">{actividadEsRecordatorio ? 'Recordatorio' : 'Actividad'}<input required value={actividadDraft.titulo} onChange={event => setActividadDraft(draft => ({ ...draft, titulo: event.target.value }))} placeholder={actividadEsRecordatorio ? 'Ej. Llamar a mamá' : 'Ej. Preparar una comida juntas'} className={textoInput} /></label>
            <div className="grid grid-cols-2 gap-3"><label className="space-y-1 text-[11px] font-bold">Día<input type="date" required value={actividadDraft.fecha} onChange={event => setActividadDraft(draft => ({ ...draft, fecha: event.target.value }))} className={textoInput} /></label><label className="space-y-1 text-[11px] font-bold">Hora<input type="time" required value={actividadDraft.hora} onChange={event => setActividadDraft(draft => ({ ...draft, hora: event.target.value }))} className={textoInput} /></label></div>
            {tab === 'pareja' && <label className="flex items-center gap-2 rounded-xl bg-rose-50 p-2 text-[11px] font-semibold text-rose-800 dark:bg-rose-950/30 dark:text-rose-200"><input type="checkbox" checked={actividadDraft.propuestoPorPareja} onChange={event => setActividadDraft(draft => ({ ...draft, propuestoPorPareja: event.target.checked }))} className="accent-rose-600" /> Propuesta agregada por mi pareja</label>}
            <fieldset><legend className="mb-1 text-[11px] font-bold">Con quién (opcional)</legend><div className="flex max-h-24 flex-wrap gap-2 overflow-y-auto">{personas.map(persona => <label key={persona.id} className="flex items-center gap-1 rounded-lg bg-rose-50 px-2 py-1 text-[10px] dark:bg-rose-950/30"><input type="checkbox" checked={actividadDraft.personaIds.includes(persona.id!)} onChange={event => setActividadDraft(draft => ({ ...draft, personaIds: event.target.checked ? [...draft.personaIds, persona.id!] : draft.personaIds.filter(id => id !== persona.id) }))} className="accent-rose-600" />{persona.nombre}</label>)}</div></fieldset>
            <label className="block space-y-1 text-[11px] font-bold">Notas<textarea rows={2} value={actividadDraft.notas} onChange={event => setActividadDraft(draft => ({ ...draft, notas: event.target.value }))} className={textoInput} /></label>
            <p className="text-[10px] text-zinc-500">También aparecerá en Plan como actividad de Relaciones.</p>
            {error && <p role="alert" className="text-xs text-rose-600">{error}</p>}
            <div className="flex justify-end gap-2 border-t border-rose-100 pt-3 dark:border-rose-950"><button type="button" onClick={() => { setActividadModal(false); setActividadEditando(null); }} className="rounded-xl bg-zinc-100 px-4 py-2 text-xs font-bold text-zinc-700 dark:bg-zinc-800 dark:text-zinc-200">Cerrar y permanecer aquí</button><button type="submit" className={botonPrimario}>{actividadEditando ? 'Guardar cambios' : actividadEsRecordatorio ? 'Guardar recordatorio' : 'Guardar plan'}</button></div>
          </form>
        </div>
      )}

      {reflexionModal && (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/70 p-3 pt-[calc(env(safe-area-inset-top)+0.75rem)] backdrop-blur-sm sm:items-center sm:p-5">
          <form onSubmit={event => void guardarReflexion(event)} className="my-0 max-h-[calc(100dvh-1.5rem)] w-full max-w-xl space-y-3 overflow-y-auto overscroll-contain rounded-3xl border border-rose-300 bg-white p-4 text-zinc-900 shadow-2xl sm:my-auto sm:max-h-[90dvh] sm:p-5 dark:border-rose-900 dark:bg-zinc-900 dark:text-zinc-100">
            <div className="flex items-center justify-between"><h2 className="font-black text-rose-700 dark:text-rose-200">{reflexionEditando ? 'Editar reflexión' : 'Diario de comunicación'}</h2><button type="button" onClick={() => { setReflexionModal(false); setReflexionEditando(null); }} aria-label="Cerrar cuadro, permanecer en Relaciones" className="rounded-full p-2 text-2xl leading-none text-zinc-500 hover:bg-rose-50 dark:hover:bg-rose-950/40">×</button></div>
            {reflexionDraft.ejercicio && <p className="rounded-xl bg-rose-50 p-2 text-[10px] text-rose-800 dark:bg-rose-950/40 dark:text-rose-200">Ejercicio: {reflexionDraft.ejercicio}</p>}
            <label className="block space-y-1 text-[11px] font-bold">¿Con quién fue la conversación?<select value={reflexionDraft.personaId} onChange={event => setReflexionDraft(draft => ({ ...draft, personaId: Number(event.target.value) }))} className={textoInput}><option value={0}>Sin asociar</option>{personas.map(persona => <option key={persona.id} value={persona.id}>{persona.nombre}</option>)}</select></label>
            {([
              ['situacion', '¿Qué sucedió?', true],
              ['emociones', '¿Qué sentí?', false],
              ['necesidad', '¿Qué necesitaba expresar?', false],
              ['mensaje', '¿Qué quería comunicar?', false],
              ['resultado', '¿Qué esperaba o qué ocurrió?', false],
              ['limite', '¿Qué límite o acuerdo quiero recordar?', false],
            ] as const).map(([key, label, required]) => <label key={key} className="block space-y-1 text-[11px] font-bold">{label}<textarea required={required} rows={2} value={reflexionDraft[key]} onChange={event => setReflexionDraft(draft => ({ ...draft, [key]: event.target.value }))} className={textoInput} /></label>)}
            {error && <p role="alert" className="text-xs text-rose-600">{error}</p>}
            <div className="flex justify-end gap-2 border-t border-rose-100 pt-3 dark:border-rose-950"><button type="button" onClick={() => { setReflexionModal(false); setReflexionEditando(null); }} className="rounded-xl bg-zinc-100 px-4 py-2 text-xs font-bold text-zinc-700 dark:bg-zinc-800 dark:text-zinc-200">Cerrar y permanecer aquí</button><button type="submit" className={botonPrimario}>{reflexionEditando ? 'Guardar cambios' : 'Guardar reflexión'}</button></div>
          </form>
        </div>
      )}
    </div>
  );
};
