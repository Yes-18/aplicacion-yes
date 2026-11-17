import { useState, type FormEvent } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  db,
  type CheckInMiEspacio,
  type CategoriaCrecimiento,
  type CategoriaDiario,
  type CategoriaEspiritual,
  type EntradaDiario,
  type HabitoPersonal,
  type RegistroHabitoPersonal,
  type RegistroAprendizaje,
  type RegistroCrecimiento,
  type RegistroEspiritual,
  type TipoAprendizaje,
} from '../db/database';
import { getLocalDateISO } from '../utils/date';
import { useTheme } from '../context/useTheme';
import { BackHomeButton } from './BackHomeButton';

type Seccion = 'diario' | 'autoestima' | 'habitos' | 'espiritual' | 'aprendizaje' | 'evolucion';

const secciones: { id: Seccion; nombre: string; icono: string }[] = [
  { id: 'diario', nombre: 'Diario', icono: '📔' },
  { id: 'autoestima', nombre: 'Autoestima', icono: '🌷' },
  { id: 'habitos', nombre: 'Hábitos', icono: '🌱' },
  { id: 'espiritual', nombre: 'Espiritual', icono: '🙏' },
  { id: 'aprendizaje', nombre: 'Aprendizaje', icono: '📚' },
  { id: 'evolucion', nombre: 'Evolución', icono: '📈' },
];

const categoriasDiario: { valor: CategoriaDiario; nombre: string }[] = [
  { valor: 'pensamientos', nombre: 'Pensamientos' },
  { valor: 'experiencias', nombre: 'Experiencias' },
  { valor: 'aprendizajes', nombre: 'Aprendizajes' },
  { valor: 'preocupaciones', nombre: 'Preocupaciones' },
  { valor: 'reflexiones', nombre: 'Reflexiones' },
  { valor: 'carta_futuro', nombre: 'Carta a mi yo del futuro' },
];

const categoriasCrecimiento: { valor: CategoriaCrecimiento; nombre: string }[] = [
  { valor: 'cualidad', nombre: 'Cualidad o fortaleza' },
  { valor: 'logro', nombre: 'Logro personal' },
  { valor: 'inseguridad', nombre: 'Inseguridad o pensamiento negativo' },
  { valor: 'afirmacion', nombre: 'Afirmación personalizada' },
  { valor: 'me_gusta', nombre: 'Algo que me gusta de mí' },
  { valor: 'mejorar', nombre: 'Algo que deseo mejorar' },
];

const categoriasEspirituales: { valor: CategoriaEspiritual; nombre: string }[] = [
  { valor: 'versiculo', nombre: 'Versículo bíblico' },
  { valor: 'reflexion', nombre: 'Reflexión' },
  { valor: 'oracion', nombre: 'Diario de oración' },
  { valor: 'peticion', nombre: 'Petición' },
  { valor: 'agradecimiento', nombre: 'Agradecimiento' },
  { valor: 'lectura', nombre: 'Lectura pendiente' },
  { valor: 'ensenanza', nombre: 'Enseñanza importante' },
  { valor: 'objetivo', nombre: 'Objetivo espiritual' },
];

const preguntasGuiadas = [
  '¿Qué cualidad mía me ayudó a superar un momento difícil?',
  '¿Qué le diría hoy a una persona que quiero y se siente como yo?',
  '¿Qué pequeño logro reciente merece que lo reconozca?',
  '¿Qué pensamiento sobre mí puedo mirar con más compasión?',
  '¿Qué aspecto de mí quiero cuidar y cómo puedo empezar?',
];
const getTimestamp = () => Date.now();

const cardClass = (light: boolean) => `rounded-3xl border p-4 shadow-sm transition-colors sm:p-5 ${light ? 'bg-white/90 border-teal-100 shadow-teal-950/[0.03]' : 'bg-zinc-900/80 border-zinc-800 shadow-black/10'}`;
const inputClass = (light: boolean) => `min-h-11 w-full rounded-2xl border px-3.5 py-2.5 text-sm outline-none transition placeholder:text-zinc-400 focus:border-teal-400 focus:ring-4 focus:ring-teal-500/10 ${light ? 'bg-white border-zinc-200 text-zinc-800' : 'bg-zinc-950 border-zinc-700 text-zinc-100'}`;
const primaryClass = 'inline-flex min-h-11 items-center justify-center rounded-2xl bg-teal-500 px-4 py-2.5 text-sm font-bold text-white shadow-sm shadow-teal-900/15 transition hover:bg-teal-600 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-400 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50';
const secondaryClass = 'inline-flex min-h-10 items-center justify-center rounded-xl border border-zinc-200 bg-white/70 px-3 py-2 text-xs font-semibold text-zinc-600 transition hover:border-teal-200 hover:bg-teal-50 hover:text-teal-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-400 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:border-teal-800 dark:hover:bg-teal-950/40 dark:hover:text-teal-200';

const sectionDescriptions: Record<Seccion, string> = {
  diario: 'Un lugar tranquilo para ordenar tus ideas y guardar lo que quieres recordar.',
  autoestima: 'Reconoce tus fortalezas y háblate con la misma amabilidad que ofreces a los demás.',
  habitos: 'Construye rutinas realistas, paso a paso y sin castigar los días difíciles.',
  espiritual: 'Guarda tus reflexiones, agradecimientos y momentos de conexión.',
  aprendizaje: 'Organiza lo que estás leyendo, aprendiendo y quieres explorar.',
  evolucion: 'Observa tus avances con curiosidad: cada registro cuenta una historia.',
};

interface MenteCrecimientoViewProps {
  onVolver: () => void;
}

export function MenteCrecimientoView({ onVolver }: MenteCrecimientoViewProps) {
  const { tema } = useTheme();
  const light = tema === 'light';
  const [seccion, setSeccion] = useState<Seccion>('diario');
  const [error, setError] = useState('');
  const [mensaje, setMensaje] = useState('');
  const checkins = useLiveQuery<CheckInMiEspacio[]>(() => db.miEspacio.toArray(), []) ?? [];
  const liveDiario = useLiveQuery<EntradaDiario[]>(() => db.diarioPersonal.orderBy('fecha').reverse().toArray(), []) ?? [];
  const liveCrecimiento = useLiveQuery<RegistroCrecimiento[]>(() => db.registrosCrecimiento.orderBy('fecha').reverse().toArray(), []) ?? [];
  const liveHabitos = useLiveQuery<HabitoPersonal[]>(() => db.habitosPersonales.toArray(), []) ?? [];
  const liveRegistrosHabitos = useLiveQuery<RegistroHabitoPersonal[]>(() => db.registrosHabitosPersonales.toArray(), []) ?? [];
  const liveEspiritual = useLiveQuery<RegistroEspiritual[]>(() => db.registrosEspirituales.orderBy('fecha').reverse().toArray(), []) ?? [];
  const liveAprendizajes = useLiveQuery<RegistroAprendizaje[]>(() => db.aprendizajesPersonales.orderBy('fecha').reverse().toArray(), []) ?? [];
  const seccionActual = secciones.find(item => item.id === seccion)!;

  const notifyError = (reason: unknown) => {
    console.error('No se pudo guardar la información de Mente & Crecimiento:', reason);
    setError('No se pudo guardar el cambio. Inténtalo de nuevo.');
    setMensaje('');
  };
  const notifySaved = (text: string) => {
    setError('');
    setMensaje(text);
  };

  return (
    <div className="mx-auto max-w-5xl space-y-5 pb-28 animate-fadeIn">
      <header className={`relative isolate overflow-hidden rounded-[2rem] border p-4 shadow-sm sm:p-6 ${light ? 'bg-gradient-to-br from-teal-50 via-white to-teal-50 border-teal-200 shadow-teal-900/[0.04]' : 'bg-gradient-to-br from-teal-950/70 via-zinc-900 to-teal-950/40 border-teal-900/80 shadow-black/20'}`}>
        <div aria-hidden="true" className={`pointer-events-none absolute -right-12 -top-20 -z-10 h-48 w-48 rounded-full blur-3xl ${light ? 'bg-teal-200/50' : 'bg-teal-700/20'}`} />
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 items-center gap-3">
          <BackHomeButton onClick={onVolver} color="teal" />
            <div className="min-w-0">
              <p className="mb-1 text-[10px] font-black uppercase tracking-[0.18em] text-teal-500">Tu espacio personal</p>
              <h1 className="text-lg font-black tracking-tight sm:text-xl"><span className="mr-1.5">🧠</span>Mente &amp; Crecimiento</h1>
              <p className="mt-1 max-w-xl text-xs leading-relaxed text-zinc-500 dark:text-zinc-400 sm:text-sm">{sectionDescriptions[seccion]}</p>
            </div>
          </div>
          <div className={`flex w-fit items-center gap-2 rounded-2xl border px-3 py-2 text-xs font-semibold ${light ? 'border-teal-100 bg-white/80 text-teal-700' : 'border-teal-900/70 bg-zinc-950/50 text-teal-200'}`}>
            <span className="text-base">{seccionActual.icono}</span>
            <span>{seccionActual.nombre}</span>
          </div>
        </div>
      </header>

      <nav className={`no-scrollbar -mx-1 flex gap-2 overflow-x-auto rounded-3xl border p-2 pb-3 ${light ? 'border-teal-100 bg-white/70' : 'border-zinc-800 bg-zinc-900/60'}`} aria-label="Secciones de Mente y Crecimiento">
        {secciones.map(item => (
          <button key={item.id} type="button" onClick={() => setSeccion(item.id)} aria-pressed={seccion === item.id}
            className={`inline-flex min-h-11 shrink-0 items-center gap-2 rounded-2xl border px-3.5 text-xs font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-400 ${seccion === item.id ? 'border-teal-500 bg-teal-500 text-white shadow-md shadow-teal-950/15' : light ? 'border-transparent bg-transparent text-zinc-600 hover:border-teal-100 hover:bg-teal-50' : 'border-transparent bg-transparent text-zinc-300 hover:border-zinc-700 hover:bg-zinc-800'}`}>
            <span className={`grid h-7 w-7 place-items-center rounded-xl ${seccion === item.id ? 'bg-white/15' : light ? 'bg-teal-50' : 'bg-zinc-800'}`}>{item.icono}</span>
            {item.nombre}
          </button>
        ))}
      </nav>
      {error && <p role="alert" className="rounded-xl bg-red-100 p-3 text-sm text-red-800 dark:bg-red-950/50 dark:text-red-200">{error}</p>}
      {mensaje && <p role="status" className="rounded-xl bg-emerald-100 p-3 text-sm text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-200">{mensaje}</p>}

      {seccion === 'diario' && <DiarioSection entries={liveDiario} light={light} onError={notifyError} onSaved={notifySaved} />}
      {seccion === 'autoestima' && <CrecimientoSection entries={liveCrecimiento} light={light} onError={notifyError} onSaved={notifySaved} />}
      {seccion === 'habitos' && <HabitosSection habits={liveHabitos} logs={liveRegistrosHabitos} light={light} onError={notifyError} onSaved={notifySaved} />}
      {seccion === 'espiritual' && <EspiritualSection entries={liveEspiritual} light={light} onError={notifyError} onSaved={notifySaved} />}
      {seccion === 'aprendizaje' && <AprendizajeSection entries={liveAprendizajes} light={light} onError={notifyError} onSaved={notifySaved} />}
      {seccion === 'evolucion' && <EvolucionSection checkins={checkins} logs={liveRegistrosHabitos} habits={liveHabitos} entries={liveDiario} learnings={liveAprendizajes} light={light} />}
    </div>
  );
}

function DiarioSection({ entries, light, onError, onSaved }: { entries: EntradaDiario[]; light: boolean; onError: (reason: unknown) => void; onSaved: (text: string) => void }) {
  const [editId, setEditId] = useState<number>();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [date, setDate] = useState(getLocalDateISO());
  const [category, setCategory] = useState<CategoriaDiario>('reflexiones');
  const [tags, setTags] = useState('');
  const [photo, setPhoto] = useState('');
  const [search, setSearch] = useState('');
  const [filterCategory, setFilterCategory] = useState('');
  const [filterDate, setFilterDate] = useState('');
  const [favoritesOnly, setFavoritesOnly] = useState(false);

  const visible = entries.filter(entry => {
    const text = `${entry.titulo} ${entry.descripcion} ${entry.etiquetas.join(' ')}`.toLocaleLowerCase();
    return text.includes(search.toLocaleLowerCase()) && (!filterCategory || entry.categoria === filterCategory)
      && (!filterDate || entry.fecha.startsWith(filterDate)) && (!favoritesOnly || entry.favorita);
  });
  const lastMonth = new Date();
  lastMonth.setMonth(lastMonth.getMonth() - 1);
  const memory = entries.find(entry => entry.fecha.slice(5) === getLocalDateISO(lastMonth).slice(5) && entry.fecha.slice(0, 4) !== getLocalDateISO().slice(0, 4));
  const reset = () => { setEditId(undefined); setTitle(''); setDescription(''); setDate(getLocalDateISO()); setCategory('reflexiones'); setTags(''); setPhoto(''); };

  const save = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!title.trim() || !description.trim()) return;
    const record = { titulo: title.trim(), descripcion: description.trim(), fecha: date, categoria: category,
      etiquetas: tags.split(',').map(tag => tag.trim()).filter(Boolean), fotografia: photo || undefined, favorita: entries.find(entry => entry.id === editId)?.favorita ?? false, timestamp: Date.now() };
    try {
      if (editId !== undefined) await db.diarioPersonal.update(editId, record);
      else await db.diarioPersonal.add(record);
      reset();
      onSaved(editId === undefined ? 'Entrada guardada.' : 'Entrada actualizada.');
    } catch (reason) { onError(reason); }
  };

  const edit = (entry: EntradaDiario) => {
    setEditId(entry.id); setTitle(entry.titulo); setDescription(entry.descripcion); setDate(entry.fecha);
    setCategory(entry.categoria); setTags(entry.etiquetas.join(', ')); setPhoto(entry.fotografia ?? '');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  const setImage = (file?: File) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = () => setPhoto(typeof reader.result === 'string' ? reader.result : '');
    reader.onerror = () => onError(reader.error);
    reader.readAsDataURL(file);
  };

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
      <form className={`${cardClass(light)} space-y-4`} onSubmit={save}>
        <div>
          <p className="text-[10px] font-black uppercase tracking-widest text-teal-500">{editId === undefined ? 'Un momento para ti' : 'Continuar escribiendo'}</p>
          <h2 className="mt-1 text-base font-black">{editId === undefined ? 'Escribir en mi diario' : 'Editar entrada'}</h2>
        </div>
        <input className={inputClass(light)} value={title} onChange={event => setTitle(event.target.value)} placeholder="Título" required />
        <textarea className={inputClass(light)} rows={4} value={description} onChange={event => setDescription(event.target.value)} placeholder="¿Qué tienes en mente?" required />
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <input className={inputClass(light)} type="date" value={date} onChange={event => setDate(event.target.value)} required />
          <select className={inputClass(light)} value={category} onChange={event => setCategory(event.target.value as CategoriaDiario)}>
            {categoriasDiario.map(item => <option key={item.valor} value={item.valor}>{item.nombre}</option>)}
          </select>
        </div>
        <input className={inputClass(light)} value={tags} onChange={event => setTags(event.target.value)} placeholder="Etiquetas separadas por coma" />
        <label className="block text-xs text-zinc-500">Fotografía (opcional)<input className={`${inputClass(light)} mt-1`} type="file" accept="image/*" onChange={event => setImage(event.target.files?.[0])} /></label>
        {photo && <div className="flex items-center gap-3"><img src={photo} alt="Vista previa del recuerdo" className="h-16 w-16 rounded-xl object-cover" /><button type="button" className={secondaryClass} onClick={() => setPhoto('')}>Quitar foto</button></div>}
        <div className="flex gap-2"><button className={primaryClass} type="submit">{editId === undefined ? 'Guardar entrada' : 'Actualizar'}</button>{editId !== undefined && <button className={secondaryClass} type="button" onClick={reset}>Cancelar</button>}</div>
      </form>

      <div className="space-y-4">
        {memory && <aside className={`${cardClass(light)} border-amber-200 bg-amber-50/70 dark:border-amber-900 dark:bg-amber-950/20`}><p className="text-xs font-bold text-amber-700 dark:text-amber-300">📆 Un recuerdo de otro año</p><p className="mt-1 text-sm font-semibold">{memory.titulo}</p><p className="text-xs text-zinc-500">{memory.fecha} · {memory.descripcion}</p></aside>}
        <div className={`${cardClass(light)} space-y-2`}>
          <input className={inputClass(light)} value={search} onChange={event => setSearch(event.target.value)} placeholder="Buscar palabras o etiquetas" />
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <select className={inputClass(light)} value={filterCategory} onChange={event => setFilterCategory(event.target.value)}><option value="">Todas las categorías</option>{categoriasDiario.map(item => <option key={item.valor} value={item.valor}>{item.nombre}</option>)}</select>
            <input className={inputClass(light)} type="month" value={filterDate} onChange={event => setFilterDate(event.target.value)} aria-label="Filtrar por mes" />
          </div>
          <label className="flex items-center gap-2 text-xs"><input type="checkbox" checked={favoritesOnly} onChange={event => setFavoritesOnly(event.target.checked)} /> Solo favoritas</label>
        </div>
        <div className="space-y-3">
          {visible.map(entry => <article key={entry.id} className={`${cardClass(light)} space-y-2`}>
            <div className="flex items-start justify-between gap-2"><div><p className="text-[11px] font-semibold uppercase text-teal-500">{categoriasDiario.find(item => item.valor === entry.categoria)?.nombre} · {entry.fecha}</p><h3 className="font-bold">{entry.titulo}</h3></div>
              <button type="button" aria-label={entry.favorita ? 'Quitar de favoritas' : 'Marcar favorita'} onClick={() => db.diarioPersonal.update(entry.id!, { favorita: !entry.favorita }).catch(onError)}>{entry.favorita ? '⭐' : '☆'}</button></div>
            <p className="whitespace-pre-wrap text-sm text-zinc-600 dark:text-zinc-300">{entry.descripcion}</p>
            {entry.fotografia && <img src={entry.fotografia} alt={`Fotografía: ${entry.titulo}`} className="max-h-56 w-full rounded-xl object-cover" />}
            {entry.etiquetas.length > 0 && <p className="text-xs text-teal-500">{entry.etiquetas.map(tag => `#${tag}`).join(' ')}</p>}
            <div className="flex gap-2"><button type="button" className={secondaryClass} onClick={() => edit(entry)}>Editar</button><button type="button" className={secondaryClass} onClick={() => window.confirm('¿Eliminar esta entrada?') && db.diarioPersonal.delete(entry.id!).then(() => onSaved('Entrada eliminada.')).catch(onError)}>Eliminar</button></div>
          </article>)}
          {visible.length === 0 && <p className="p-4 text-center text-sm text-zinc-500">No hay entradas con estos filtros.</p>}
        </div>
      </div>
    </div>
  );
}

function CrecimientoSection({ entries, light, onError, onSaved }: { entries: RegistroCrecimiento[]; light: boolean; onError: (reason: unknown) => void; onSaved: (text: string) => void }) {
  const [category, setCategory] = useState<CategoriaCrecimiento>('cualidad');
  const [content, setContent] = useState('');
  const [answer, setAnswer] = useState('');
  const [filter, setFilter] = useState('');
  const question = preguntasGuiadas[0];
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    try {
      await db.registrosCrecimiento.add({ categoria: category, contenido: content.trim(), respuesta: answer.trim() || undefined, fecha: getLocalDateISO(), timestamp: Date.now() });
      setContent(''); setAnswer(''); onSaved('Registro de crecimiento guardado.');
    } catch (reason) { onError(reason); }
  };
  return <div className="grid gap-4 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
    <div className="space-y-4">
      <form onSubmit={submit} className={`${cardClass(light)} space-y-3`}>
        <h2 className="font-bold">Conocerme con amabilidad</h2>
        <select className={inputClass(light)} value={category} onChange={event => setCategory(event.target.value as CategoriaCrecimiento)}>{categoriasCrecimiento.map(item => <option key={item.valor} value={item.valor}>{item.nombre}</option>)}</select>
        <input className={inputClass(light)} value={content} onChange={event => setContent(event.target.value)} placeholder={category === 'afirmacion' ? 'Ej. Estoy aprendiendo a confiar en mí' : 'Anota aquí'} required />
        <div className="rounded-2xl bg-teal-50 p-3 text-sm text-teal-900 dark:bg-teal-950/50 dark:text-teal-100"><p className="text-xs font-bold">Pregunta guiada</p><p>{question}</p><textarea className={`${inputClass(light)} mt-2`} rows={2} value={answer} onChange={event => setAnswer(event.target.value)} placeholder="Tu respuesta (opcional)" /></div>
        <button className={primaryClass} type="submit">Guardar reflexión</button>
      </form>
      <div className={`${cardClass(light)} space-y-2`}><label className="text-sm font-bold">Aspecto que quiero trabajar</label><p className="text-xs text-zinc-500">Regístralo como “Algo que deseo mejorar”; puedes acompañarlo con una acción pequeña y realista.</p></div>
    </div>
    <div className="space-y-3">
      <select className={inputClass(light)} value={filter} onChange={event => setFilter(event.target.value)}><option value="">Todos mis registros</option>{categoriasCrecimiento.map(item => <option key={item.valor} value={item.valor}>{item.nombre}</option>)}</select>
      {entries.filter(item => !filter || item.categoria === filter).map(item => <article key={item.id} className={`${cardClass(light)} space-y-1`}>
        <p className="text-[11px] font-bold uppercase text-teal-500">{categoriasCrecimiento.find(option => option.valor === item.categoria)?.nombre} · {item.fecha}</p><p className="text-sm font-medium">{item.contenido}</p>{item.respuesta && <p className="whitespace-pre-wrap text-sm text-zinc-500">{item.respuesta}</p>}
        <button className={secondaryClass} type="button" onClick={() => window.confirm('¿Eliminar este registro?') && db.registrosCrecimiento.delete(item.id!).then(() => onSaved('Registro eliminado.')).catch(onError)}>Eliminar</button>
      </article>)}
      {entries.length === 0 && <p className="p-4 text-center text-sm text-zinc-500">Tus cualidades, logros y reflexiones aparecerán aquí.</p>}
    </div>
  </div>;
}

function HabitosSection({ habits, logs, light, onError, onSaved }: { habits: HabitoPersonal[]; logs: RegistroHabitoPersonal[]; light: boolean; onError: (reason: unknown) => void; onSaved: (text: string) => void }) {
  const [editId, setEditId] = useState<number>();
  const [name, setName] = useState('');
  const [frequency, setFrequency] = useState<HabitoPersonal['frecuencia']>('diaria');
  const [days, setDays] = useState<number[]>([1, 2, 3, 4, 5, 6, 0]);
  const [schedule, setSchedule] = useState('');
  const [minimum, setMinimum] = useState('');
  const [medium, setMedium] = useState('');
  const [full, setFull] = useState('');
  const [reminder, setReminder] = useState('');
  const [reasonByHabit, setReasonByHabit] = useState<Record<number, string>>({});
  const today = getLocalDateISO();
  const clearForm = () => { setEditId(undefined); setName(''); setMinimum(''); setMedium(''); setFull(''); setSchedule(''); setReminder(''); setDays([1, 2, 3, 4, 5, 6, 0]); setFrequency('diaria'); };
  const save = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = { nombre: name.trim(), frecuencia: frequency, diasSemana: days, horario: schedule || undefined, minimo: minimum.trim(), intermedio: medium.trim(), completo: full.trim(), recordatorio: reminder || undefined, pausado: habits.find(habit => habit.id === editId)?.pausado ?? false, creadoEn: Date.now() };
    try { if (editId !== undefined) await db.habitosPersonales.update(editId, data); else await db.habitosPersonales.add(data); clearForm(); onSaved('Hábito guardado.'); } catch (reason) { onError(reason); }
  };
  const edit = (habit: HabitoPersonal) => { setEditId(habit.id); setName(habit.nombre); setFrequency(habit.frecuencia); setDays(habit.diasSemana); setSchedule(habit.horario ?? ''); setMinimum(habit.minimo); setMedium(habit.intermedio); setFull(habit.completo); setReminder(habit.recordatorio ?? ''); };
  const logLevel = async (habitId: number, level: 'minimo' | 'intermedio' | 'completo' | 'omitido') => {
    const existing = logs.find(log => log.habitoId === habitId && log.fecha === today);
    try {
      const data = { habitoId: habitId, fecha: today, nivel: level, motivo: level === 'omitido' ? reasonByHabit[habitId]?.trim() || undefined : undefined, timestamp: getTimestamp() };
      if (existing?.id !== undefined) await db.registrosHabitosPersonales.update(existing.id, data);
      else await db.registrosHabitosPersonales.add(data);
      onSaved(level === 'omitido' ? 'Día registrado sin penalización.' : 'Progreso del hábito guardado.');
    } catch (reason) { onError(reason); }
  };
  const toggleDay = (day: number) => setDays(current => current.includes(day) ? current.filter(item => item !== day) : [...current, day]);
  return <div className="grid gap-4 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]">
    <form onSubmit={save} className={`${cardClass(light)} space-y-3`}>
      <h2 className="font-bold">{editId === undefined ? 'Crear hábito personal' : 'Editar hábito'}</h2>
      <input className={inputClass(light)} value={name} onChange={event => setName(event.target.value)} placeholder="Nombre del hábito" required />
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <select className={inputClass(light)} value={frequency} onChange={event => setFrequency(event.target.value as HabitoPersonal['frecuencia'])}><option value="diaria">Diaria</option><option value="semanal">Semanal</option><option value="personalizada">Días elegidos</option></select>
        <input className={inputClass(light)} type="time" value={schedule} onChange={event => setSchedule(event.target.value)} aria-label="Horario del hábito" />
      </div>
      <div className="flex flex-wrap gap-2">{['D', 'L', 'M', 'X', 'J', 'V', 'S'].map((day, index) => <label key={day} className={`grid h-9 w-9 cursor-pointer place-items-center rounded-xl border text-xs font-bold transition has-[:checked]:border-teal-500 has-[:checked]:bg-teal-500 has-[:checked]:text-white ${light ? 'border-zinc-200 text-zinc-500' : 'border-zinc-700 text-zinc-400'}`}><input className="sr-only" type="checkbox" checked={days.includes(index)} onChange={() => toggleDay(index)} aria-label={`Día ${day}`} />{day}</label>)}</div>
      <input className={inputClass(light)} value={minimum} onChange={event => setMinimum(event.target.value)} placeholder="Nivel mínimo (ej. leer 1 página)" required />
      <input className={inputClass(light)} value={medium} onChange={event => setMedium(event.target.value)} placeholder="Nivel intermedio (ej. leer 10 páginas)" required />
      <input className={inputClass(light)} value={full} onChange={event => setFull(event.target.value)} placeholder="Nivel completo (ej. leer 1 capítulo)" required />
      <label className="block text-xs text-zinc-500">Recordatorio flexible (opcional)<input className={`${inputClass(light)} mt-1`} type="time" value={reminder} onChange={event => setReminder(event.target.value)} /></label>
      <div className="flex gap-2"><button className={primaryClass} type="submit">{editId === undefined ? 'Guardar hábito' : 'Actualizar'}</button>{editId !== undefined && <button className={secondaryClass} type="button" onClick={clearForm}>Cancelar</button>}</div>
    </form>
    <div className="space-y-3">
      {habits.map(habit => {
        const todayLog = logs.find(log => log.habitoId === habit.id && log.fecha === today);
        const pastLogs = logs.filter(log => log.habitoId === habit.id && log.nivel !== 'omitido');
        const scheduled = logs.filter(log => log.habitoId === habit.id);
        const weekly = scheduled.filter(log => log.fecha >= getLocalDateISO(new Date(Date.now() - 6 * 86400000)));
        const monthly = scheduled.filter(log => log.fecha.slice(0, 7) === today.slice(0, 7));
        const completed = (items: RegistroHabitoPersonal[]) => items.filter(log => log.nivel !== 'omitido').length;
        const streak = (() => { let count = 0; const cursor = new Date(); while (true) { const date = getLocalDateISO(cursor); if (!logs.some(log => log.habitoId === habit.id && log.fecha === date && log.nivel !== 'omitido')) break; count++; cursor.setDate(cursor.getDate() - 1); } return count; })();
        return <article key={habit.id} className={`${cardClass(light)} space-y-3 ${habit.pausado ? 'opacity-70' : ''}`}>
          <div className="flex items-start justify-between gap-2"><div><h3 className="font-bold">{habit.nombre} {habit.pausado && <span className="text-xs text-amber-600">(pausado)</span>}</h3><p className="text-xs text-zinc-500">{habit.horario ? `Horario: ${habit.horario}` : 'Sin horario'}{habit.recordatorio ? ` · Recordatorio: ${habit.recordatorio}` : ''} · Racha actual: {streak} días</p></div>
            <div className="flex flex-wrap gap-1"><button className={secondaryClass} type="button" onClick={() => edit(habit)}>Editar</button><button className={secondaryClass} type="button" onClick={() => db.habitosPersonales.update(habit.id!, { pausado: !habit.pausado }).then(() => onSaved(habit.pausado ? 'Hábito reanudado.' : 'Hábito pausado.')).catch(onError)}>{habit.pausado ? 'Reanudar' : 'Pausar'}</button><button className={secondaryClass} type="button" onClick={() => window.confirm('¿Eliminar el hábito y su historial?') && db.transaction('rw', db.habitosPersonales, db.registrosHabitosPersonales, async () => { await db.registrosHabitosPersonales.where('habitoId').equals(habit.id!).delete(); await db.habitosPersonales.delete(habit.id!); }).then(() => onSaved('Hábito eliminado.')).catch(onError)}>Eliminar</button></div></div>
          <p className="text-xs text-zinc-500">Mínimo: {habit.minimo} · Intermedio: {habit.intermedio} · Completo: {habit.completo}</p>
          {!habit.pausado && <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">{(['minimo', 'intermedio', 'completo', 'omitido'] as const).map(level => <button key={level} type="button" aria-pressed={todayLog?.nivel === level} onClick={() => void logLevel(habit.id!, level)} className={`min-h-11 rounded-2xl border px-2 py-2 text-xs font-semibold capitalize transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-400 ${todayLog?.nivel === level ? 'border-teal-500 bg-teal-500 text-white shadow-sm' : light ? 'border-zinc-200 bg-white text-zinc-600 hover:border-teal-300 hover:bg-teal-50' : 'border-zinc-700 bg-zinc-950 text-zinc-300 hover:border-teal-700 hover:bg-teal-950/40'}`}>{level === 'omitido' ? 'Hoy no pude' : level}</button>)}</div>}
          {todayLog?.nivel === 'omitido' && <input className={inputClass(light)} value={reasonByHabit[habit.id!] ?? todayLog.motivo ?? ''} onChange={event => setReasonByHabit({ ...reasonByHabit, [habit.id!]: event.target.value })} onBlur={() => void logLevel(habit.id!, 'omitido')} placeholder="Motivo (opcional, sin penalización)" />}
          <p className="text-xs text-zinc-500">Cumplimiento registrado: semana {weekly.length ? Math.round(completed(weekly) / weekly.length * 100) : 0}% · mes {monthly.length ? Math.round(completed(monthly) / monthly.length * 100) : 0}% · {pastLogs.length} días de historial</p>
          {logs.filter(log => log.habitoId === habit.id).sort((a, b) => b.fecha.localeCompare(a.fecha)).slice(0, 5).map(log => <p key={log.id} className="text-xs text-zinc-500">{log.fecha}: {log.nivel}{log.motivo ? ` — ${log.motivo}` : ''}</p>)}
        </article>;
      })}
      {habits.length === 0 && <p className={`${cardClass(light)} text-center text-sm text-zinc-500`}>Crea hábitos a tu medida. Un día sin completar no resta tus avances.</p>}
    </div>
  </div>;
}

function EspiritualSection({ entries, light, onError, onSaved }: { entries: RegistroEspiritual[]; light: boolean; onError: (reason: unknown) => void; onSaved: (text: string) => void }) {
  const [category, setCategory] = useState<CategoriaEspiritual>('reflexion');
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [reference, setReference] = useState('');
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    try { await db.registrosEspirituales.add({ categoria: category, titulo: title.trim(), contenido: content.trim(), referencia: reference.trim() || undefined, completado: false, fecha: getLocalDateISO(), timestamp: Date.now() }); setTitle(''); setContent(''); setReference(''); onSaved('Registro espiritual guardado.'); } catch (reason) { onError(reason); }
  };
  return <div className="grid gap-4 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
    <form onSubmit={submit} className={`${cardClass(light)} space-y-3`}><h2 className="font-bold">Mi espacio espiritual</h2>
      <select className={inputClass(light)} value={category} onChange={event => setCategory(event.target.value as CategoriaEspiritual)}>{categoriasEspirituales.map(item => <option key={item.valor} value={item.valor}>{item.nombre}</option>)}</select>
      <input className={inputClass(light)} value={title} onChange={event => setTitle(event.target.value)} placeholder="Título o tema" required />
      <input className={inputClass(light)} value={reference} onChange={event => setReference(event.target.value)} placeholder="Referencia bíblica (opcional)" />
      <textarea className={inputClass(light)} rows={4} value={content} onChange={event => setContent(event.target.value)} placeholder="Escribe tu reflexión, oración, petición o agradecimiento..." required />
      <button className={primaryClass} type="submit">Guardar</button>
    </form>
    <div className="space-y-3">{entries.map(entry => <article key={entry.id} className={`${cardClass(light)} space-y-2`}>
      <div className="flex items-start justify-between gap-2"><div><p className="text-[11px] font-bold uppercase text-teal-500">{categoriasEspirituales.find(item => item.valor === entry.categoria)?.nombre} · {entry.fecha}</p><h3 className="font-bold">{entry.titulo}</h3></div>
        {(entry.categoria === 'lectura' || entry.categoria === 'objetivo') && <label className="flex items-center gap-1 text-xs"><input type="checkbox" checked={entry.completado} onChange={event => db.registrosEspirituales.update(entry.id!, { completado: event.target.checked }).then(() => onSaved('Progreso actualizado.')).catch(onError)} />Completado</label>}</div>
      {entry.referencia && <p className="text-xs text-teal-500">{entry.referencia}</p>}<p className="whitespace-pre-wrap text-sm text-zinc-600 dark:text-zinc-300">{entry.contenido}</p>
      <button type="button" className={secondaryClass} onClick={() => window.confirm('¿Eliminar este registro?') && db.registrosEspirituales.delete(entry.id!).then(() => onSaved('Registro eliminado.')).catch(onError)}>Eliminar</button>
    </article>)}{entries.length === 0 && <p className={`${cardClass(light)} text-center text-sm text-zinc-500`}>Guarda aquí tus lecturas, enseñanzas, oraciones y objetivos.</p>}</div>
  </div>;
}

function AprendizajeSection({ entries, light, onError, onSaved }: { entries: RegistroAprendizaje[]; light: boolean; onError: (reason: unknown) => void; onSaved: (text: string) => void }) {
  const [type, setType] = useState<TipoAprendizaje>('libro');
  const [title, setTitle] = useState('');
  const [progress, setProgress] = useState('');
  const [objective, setObjective] = useState('');
  const [notes, setNotes] = useState('');
  const [filter, setFilter] = useState('');
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    try { await db.aprendizajesPersonales.add({ tipo: type, titulo: title.trim(), estado: 'pendiente', progreso: progress.trim() || undefined, objetivo: objective.trim() || undefined, notas: notes.trim() || undefined, fecha: getLocalDateISO(), timestamp: Date.now() }); setTitle(''); setProgress(''); setObjective(''); setNotes(''); onSaved('Elemento añadido a tu biblioteca.'); } catch (reason) { onError(reason); }
  };
  const update = (item: RegistroAprendizaje, data: Partial<RegistroAprendizaje>) => db.aprendizajesPersonales.update(item.id!, data).then(() => onSaved('Progreso de aprendizaje actualizado.')).catch(onError);
  return <div className="grid gap-4 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
    <form onSubmit={submit} className={`${cardClass(light)} space-y-3`}><h2 className="font-bold">Biblioteca y aprendizajes</h2>
      <select className={inputClass(light)} value={type} onChange={event => setType(event.target.value as TipoAprendizaje)}><option value="libro">Libro</option><option value="curso">Curso</option><option value="video">Video</option><option value="podcast">Podcast</option><option value="tema">Tema por investigar</option></select>
      <input className={inputClass(light)} value={title} onChange={event => setTitle(event.target.value)} placeholder="Título o tema" required />
      <input className={inputClass(light)} value={progress} onChange={event => setProgress(event.target.value)} placeholder="Páginas o capítulos (opcional)" />
      <input className={inputClass(light)} value={objective} onChange={event => setObjective(event.target.value)} placeholder="Objetivo de lectura o aprendizaje" />
      <textarea className={inputClass(light)} rows={3} value={notes} onChange={event => setNotes(event.target.value)} placeholder="Citas, notas o aprendizajes importantes" />
      <button className={primaryClass} type="submit">Añadir a mi biblioteca</button>
    </form>
    <div className="space-y-3"><select className={inputClass(light)} value={filter} onChange={event => setFilter(event.target.value)}><option value="">Todos los estados</option><option value="pendiente">Pendientes</option><option value="leyendo">Leyendo</option><option value="terminado">Terminados</option></select>
      {entries.filter(item => !filter || item.estado === filter).map(item => <article key={item.id} className={`${cardClass(light)} space-y-2`}>
        <div className="flex flex-wrap items-start justify-between gap-2"><div><p className="text-[11px] font-bold uppercase text-teal-500">{item.tipo} · {item.fecha}</p><h3 className="font-bold">{item.titulo}</h3></div>
          <select className={`${inputClass(light)} w-auto`} value={item.estado} onChange={event => update(item, { estado: event.target.value as RegistroAprendizaje['estado'] })}><option value="pendiente">Pendiente</option><option value="leyendo">Leyendo</option><option value="terminado">Terminado</option></select></div>
        {item.progreso && <p className="text-sm text-zinc-500">Páginas/capítulos: {item.progreso}</p>}{item.objetivo && <p className="text-xs text-zinc-500">Objetivo: {item.objetivo}</p>}{item.notas && <p className="whitespace-pre-wrap text-sm">{item.notas}</p>}
        <button type="button" className={secondaryClass} onClick={() => window.prompt('Actualiza páginas o capítulos leídos', item.progreso ?? '') !== null && update(item, { progreso: window.prompt('Páginas o capítulos leídos', item.progreso ?? '') ?? item.progreso })}>Actualizar páginas/capítulos</button>
        <button type="button" className={secondaryClass} onClick={() => window.confirm('¿Eliminar de tu biblioteca?') && db.aprendizajesPersonales.delete(item.id!).then(() => onSaved('Elemento eliminado.')).catch(onError)}>Eliminar</button>
      </article>)}
      {entries.length === 0 && <p className={`${cardClass(light)} text-center text-sm text-zinc-500`}>Añade libros, cursos, podcasts o temas que quieras investigar.</p>}
    </div>
  </div>;
}

function EvolucionSection({ checkins, logs, habits, entries, learnings, light }: { checkins: CheckInMiEspacio[]; logs: RegistroHabitoPersonal[]; habits: HabitoPersonal[]; entries: EntradaDiario[]; learnings: RegistroAprendizaje[]; light: boolean }) {
  const [period, setPeriod] = useState<'semana' | 'mes'>('semana');
  const now = new Date();
  const start = new Date(now);
  start.setDate(now.getDate() - (period === 'semana' ? 6 : 29));
  const startIso = getLocalDateISO(start);
  const endIso = getLocalDateISO(now);
  const points = checkins.filter(item => item.fecha >= startIso && item.fecha <= endIso).sort((a, b) => a.fecha.localeCompare(b.fecha));
  const periodLogs = logs.filter(item => item.fecha >= startIso && item.fecha <= endIso);
  const doneLogs = periodLogs.filter(item => item.nivel !== 'omitido');
  const expected = habits.filter(habit => !habit.pausado).reduce<number>((sum, habit) => sum + Array.from({ length: period === 'semana' ? 7 : 30 }, (_, index) => {
    const date = new Date(start); date.setDate(start.getDate() + index);
    return habit.diasSemana.includes(date.getDay()) && date <= now ? 1 : 0;
  }).reduce<number>((a, b) => a + b, 0), 0);
  const moodAvg = (key: 'animo' | 'energia' | 'estres' | 'sueno') => points.length ? (points.reduce((sum, item) => sum + item[key], 0) / points.length).toFixed(1) : '—';
  const emotionCounts = new Map<string, number>();
  points.forEach(item => item.emocionesPrincipales?.forEach(emotion => emotionCounts.set(emotion, (emotionCounts.get(emotion) ?? 0) + 1)));
  const topEmotion = [...emotionCounts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? 'Aún sin registros';
  const metric = (label: string, value: string, emoji: string) => <div className={`${cardClass(light)} flex min-w-0 flex-col items-center justify-center gap-1 text-center`}><span className="grid h-10 w-10 place-items-center rounded-2xl bg-teal-50 text-xl dark:bg-teal-950/60">{emoji}</span><p className="max-w-full break-words text-lg font-black">{value}</p><p className="text-xs text-zinc-500">{label}</p></div>;
  const chart = (label: string, key: 'animo' | 'energia' | 'estres' | 'sueno', color: string) => <div className={`${cardClass(light)} space-y-3`}><div className="flex items-center justify-between"><h3 className="text-sm font-bold">{label}</h3><span className="rounded-full bg-teal-50 px-2.5 py-1 text-[10px] font-bold text-teal-500 dark:bg-teal-950/60 dark:text-teal-200">/ 5</span></div>
    {points.length ? <div className="flex h-32 items-end gap-1 border-b border-zinc-200 pb-1 dark:border-zinc-700">{points.slice(-14).map(point => <div key={`${key}-${point.id}`} title={`${point.fecha}: ${point[key]}/5`} className="flex h-full flex-1 flex-col items-center justify-end gap-1"><div className={`w-full max-w-8 rounded-t-md ${color}`} style={{ height: `${point[key] * 20}%` }} /><span className="text-[8px] text-zinc-400">{point.fecha.slice(8)}</span></div>)}</div> : <p className="text-xs text-zinc-500">Completa check-ins en “Mi espacio” para ver tu tendencia.</p>}
    <p className="text-xs text-zinc-500">Promedio del periodo: {moodAvg(key)} / 5</p></div>;
  return <div className="space-y-4">
    <div className={`${cardClass(light)} flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between`}><div><p className="text-[10px] font-black uppercase tracking-widest text-teal-500">Una mirada amable</p><h2 className="mt-1 text-base font-black">Tu evolución</h2><p className="mt-1 text-xs text-zinc-500">{startIso} — {endIso}. Los días sin registro no se penalizan.</p></div><div className={`grid grid-cols-2 gap-1 rounded-2xl p-1 ${light ? 'bg-teal-50' : 'bg-zinc-950'}`}><button type="button" aria-pressed={period === 'semana'} className={`min-h-10 rounded-xl px-3 text-xs font-bold transition ${period === 'semana' ? 'bg-teal-500 text-white shadow-sm' : 'text-zinc-500 hover:text-teal-500'}`} onClick={() => setPeriod('semana')}>7 días</button><button type="button" aria-pressed={period === 'mes'} className={`min-h-10 rounded-xl px-3 text-xs font-bold transition ${period === 'mes' ? 'bg-teal-500 text-white shadow-sm' : 'text-zinc-500 hover:text-teal-500'}`} onClick={() => setPeriod('mes')}>30 días</button></div></div>
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">{metric('Check-ins registrados', String(points.length), '📝')}{metric('Emoción más frecuente', topEmotion, '💭')}{metric('Hábitos cumplidos', `${doneLogs.length}${expected ? ` / ${expected}` : ''}`, '🌱')}{metric('Lecturas terminadas', String(learnings.filter(item => item.estado === 'terminado' && item.fecha >= startIso).length), '📚')}</div>
    <div className="grid gap-3 sm:grid-cols-2">{chart('Estado de ánimo', 'animo', 'bg-teal-500')}{chart('Energía', 'energia', 'bg-emerald-500')}{chart('Estrés', 'estres', 'bg-amber-500')}{chart('Sueño', 'sueno', 'bg-sky-500')}</div>
    <div className={`${cardClass(light)} grid gap-2 sm:grid-cols-3`}><p className="text-sm">Reflexiones escritas: <strong>{entries.filter(item => item.fecha >= startIso && item.fecha <= endIso && item.categoria === 'reflexiones').length}</strong></p><p className="text-sm">Cumplimiento de hábitos: <strong>{expected ? `${Math.round(doneLogs.length / expected * 100)}%` : 'Sin hábitos programados'}</strong></p><p className="text-sm">Aprendizajes iniciados: <strong>{learnings.filter(item => item.fecha >= startIso && item.fecha <= endIso).length}</strong></p></div>
    <p className="text-xs text-zinc-500">Este resumen muestra tus registros, no es una evaluación clínica. El estrés y el sueño se basan en las escalas que guardas en tus check-ins.</p>
  </div>;
}
