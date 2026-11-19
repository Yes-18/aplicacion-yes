import React, { useEffect, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { useTheme } from '../context/useTheme';
import { db, type AreaEstilo, type CategoriaRegistroEstilo, type AreaIdeaEstilo, type BibliotecaEstiloItem, type RutinaCabelloItem } from '../db/database';
import { sound } from '../utils/audioAndNotifications';
import { getCurrentTimestamp } from '../utils/date';
import { chooseRandom } from '../utils/random';
import { AppIcon } from './AppIcon';
import { BackHomeButton } from './BackHomeButton';

interface EstiloYoViewProps {
  onVolver: () => void;
}

type SeccionEstilo =
  | 'hub'
  | 'piel'
  | 'cabello'
  | 'autocuidado'
  | 'estilo'
  | 'armario'
  | 'maquillaje'
  | 'imagen'
  | 'evolucion'
  | 'capitulo'
  | 'que_me_pongo'
  | 'perfil_estilo'
  | 'biblioteca_global';

type SubCabelloTab = 'ficha' | 'semana' | 'rutinas' | 'productos' | 'extras' | 'evolucion' | 'ia';
type SubPielTab = 'facial' | 'corporal' | 'objetivos' | 'productos' | 'experimentos' | 'evolucion' | 'notas' | 'progreso';

interface ActivoSkincare {
  id: string;
  nombre: string;
  color: string;
}

interface AccionAutocuidado {
  id: string;
  nombre: string;
  categoria: string;
  icono?: string;
  mostrarEnRutina?: boolean;
}

interface RutinaAutocuidadoPersonalizada {
  id: string;
  titulo: string;
  accionesIds: string[];
}

interface ResultadoQMP {
  titulo: string;
  prendas: string[];
}

interface ExperimentoPiel {
  id: number;
  titulo: string;
  productos: string;
  semanas: string;
  estado: 'Quiero probar' | 'Probando' | 'Me funcionó' | 'No me funcionó';
}

interface BibliotecaEstiloEdicion {
  id: number;
  titulo: string;
  fuente: BibliotecaEstiloItem['fuente'];
  objetivoOTag: string;
  notas?: string;
  imagen?: string;
  enlaceUrl?: string;
  estado: BibliotecaEstiloItem['estado'];
}

interface RutinaCabelloEdicion {
  id: number;
  nombre: string;
  tipo: RutinaCabelloItem['tipo'];
  objetivo: string;
  pasos: string[];
}

type EstadoProductoCabello = '⭐ Me funciona' | '🤍 Normal' | '❌ No me funciona';

const obtenerFechaLocal = (): string => {
  const ahora = new Date();
  const year = ahora.getFullYear();
  const month = String(ahora.getMonth() + 1).padStart(2, '0');
  const day = String(ahora.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const formatearFecha = (fecha: string): string => {
  return new Date(`${fecha}T12:00:00`).toLocaleDateString('es-MX', {
    day: 'numeric',
    month: 'short',
  });
};

export const EstiloYoView: React.FC<EstiloYoViewProps> = ({ onVolver }) => {
  const { tema } = useTheme();
  const [seccion, setSeccion] = useState<SeccionEstilo>('hub');
  const [subCabello, setSubCabello] = useState<SubCabelloTab>('ficha');
  const [subPiel, setSubPiel] = useState<SubPielTab>('facial');
  const [toast, setToast] = useState<string | null>(null);
  const [imagenAmpliada, setImagenAmpliada] = useState<string | null>(null);

  // ==========================================
  // DEXIE LIVE QUERIES
  // ==========================================
  const productos = useLiveQuery(() => db.productosEstilo.toArray(), []) ?? [];
  const registros = useLiveQuery(() => db.registrosEstilo.orderBy('timestamp').reverse().toArray(), []) ?? [];
  const outfits = useLiveQuery(() => db.outfitsEstilo.orderBy('timestamp').reverse().toArray(), []) ?? [];
  const maquis = useLiveQuery(() => db.maquillajeItems.toArray(), []) ?? [];
  const evolucion = useLiveQuery(() => db.evolucionRegistros.orderBy('timestamp').reverse().toArray(), []) ?? [];
  const perfiles = useLiveQuery(() => db.perfilesEstilo.toArray(), []) ?? [];
  const vision = useLiveQuery(() => db.visionPersonal.toCollection().first(), []) ?? null;

  // QUERIES UNIVERSALES DE BIBLIOTECA & CABELLO PRO
  const bibliotecaGlobal = useLiveQuery(() => db.bibliotecaEstilo.orderBy('timestamp').reverse().toArray(), []) ?? [];
  const rutinasCabelloDb = useLiveQuery(() => db.rutinasCabello.toArray(), []) ?? [];
  const recetasCabelloDb = useLiveQuery(() => db.recetasCabello.toArray(), []) ?? [];
  const planCabelloDb = useLiveQuery(() => db.planCabello.toArray(), []) ?? [];

  const hoyISO = obtenerFechaLocal();

  // ESTADOS MÓDULO PIEL & SKINCARE
  const [nuevoNombreProd, setNuevoNombreProd] = useState('');
  const [nuevaCatProd, setNuevaCatProd] = useState('Facial');
  const [prodSkincareImg, setProdSkincareImg] = useState<string | undefined>();
  const [prodSkinEditando, setProdSkinEditando] = useState<{ id: number; categoria: string; nombre: string; imagen?: string } | null>(null);

  const horaActualDefault = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
  const [horaSunscreen, setHoraSunscreen] = useState(horaActualDefault);
  const [pasosAM, setPasosAM] = useState<string[]>(['Limpieza facial suave', 'Hidratante dermatológico', 'Protector solar ☀️']);
  const [pasosPM, setPasosPM] = useState<string[]>(['Limpieza suave', 'Tratamiento indicado por dermatóloga', 'Crema hidratante nocturna']);
  const [nuevoPasoSkin, setNuevoPasoSkin] = useState('');
  const [tipoPasoSkin, setTipoPasoSkin] = useState<'am' | 'pm'>('am');

  // Estados Cuidado Corporal corregidos y funcionales
  const [pasosCorporalPostBano, setPasosCorporalPostBano] = useState<string[]>(['Crema corporal hidratante', 'Aceite corporal nutritivo', 'Protector solar corporal']);
  const [pasosCorporalExfoliacion, setPasosCorporalExfoliacion] = useState<string[]>(['Exfoliación en piernas', 'Exfoliación en brazos', 'Exfoliación corporal general']);
  const [nuevoPasoCorp, setNuevoPasoCorp] = useState('');
  const [tipoPasoCorp, setTipoPasoCorp] = useState<'bano' | 'exfoliacion'>('bano');

  // Estados Objetivos de Piel
  const [objetivosPiel, setObjetivosPiel] = useState<string[]>(() => {
    const saved = localStorage.getItem('yes_piel_objetivos');
    return saved ? JSON.parse(saved) : ['Uniformar el tono', 'Mejorar textura', 'Mantener hidratación', 'Mantener protección solar'];
  });
  const [nuevoObjPiel, setNuevoObjPiel] = useState('');

  // Estados Experimentos / TikTok Piel
  const [expTitulo, setExpTitulo] = useState('');
  const [expProductos, setExpProductos] = useState('');
  const [expSemanas, setExpSemanas] = useState('3 semanas');
  const [expEstado, setExpEstado] = useState<'Quiero probar' | 'Probando' | 'Me funcionó' | 'No me funcionó'>('Quiero probar');
  const [experimentosPiel, setExperimentosPiel] = useState<ExperimentoPiel[]>(() => {
    const saved = localStorage.getItem('yes_piel_experimentos');
    return saved ? JSON.parse(saved) : [];
  });

  // Estados Notas y Dermatóloga (corregidos)
  const [notaDermo, setNotaDermo] = useState<string>(() => localStorage.getItem('yes_piel_nota_dermo') || '');
  const [diarioPielNota, setDiarioPielNota] = useState('');
  const [diarioPielSensibilidad, setDiarioPielSensibilidad] = useState('Normal');

  const [activosSkincare, setActivosSkincare] = useState<ActivoSkincare[]>(() => {
    const saved = localStorage.getItem('yes_skincare_activos_lista');
    return saved ? JSON.parse(saved) : [
      { id: 'adapaleno', nombre: 'Adapaleno', color: '#ec4899' },
      { id: 'salicilico', nombre: 'Ác. Salicílico', color: '#8b5cf6' },
      { id: 'vitc', nombre: 'Vitamina C', color: '#f59e0b' }
    ];
  });
  const [nuevoActivoNom, setNuevoActivoNom] = useState('');
  const [nuevoActivoCol, setNuevoActivoCol] = useState('#ec4899');
  const [activoSelId, setActivoSelId] = useState<string>('adapaleno');
  const [calendarioData, setCalendarioData] = useState<Record<string, string[]>>(() => {
    const saved = localStorage.getItem('yes_skincare_calendario_multiactivo');
    return saved ? JSON.parse(saved) : {};
  });
  const [vistaCal, setVistaCal] = useState<'2semanas' | 'mes'>('2semanas');
  const [fechaCalBase, setFechaCalBase] = useState<Date>(new Date());
  const [fechaPlanBase] = useState<Date>(() => new Date());

  // ESTADOS BIBLIOTECA UNIVERSAL (TikTok / IG / YT) APROBADA
  const [libArea, setLibArea] = useState<AreaIdeaEstilo>('cabello');
  const [libTitulo, setLibTitulo] = useState('');
  const [libFuente, setLibFuente] = useState<'TikTok' | 'Instagram' | 'YouTube' | 'Enlace' | 'Nota'>('TikTok');
  const [libObjetivo, setLibObjetivo] = useState('Frizz');
  const [libNotas, setLibNotas] = useState('');
  const [libUrl, setLibUrl] = useState('');
  const [libImg, setLibImg] = useState<string | undefined>();
  const [libBusqueda, setLibBusqueda] = useState('');
  const [libFiltroArea, setLibFiltroArea] = useState<string>('todos');
  const [libEditando, setLibEditando] = useState<BibliotecaEstiloEdicion | null>(null);

  // ESTADOS MÓDULO CABELLO PRO (LOCKED & APPROVED)
  const [rutinaNombre, setRutinaNombre] = useState('');
  const [rutinaTipo, setRutinaTipo] = useState<'Lavado' | 'Definición' | 'Tratamiento' | 'Noche' | 'Refresh' | 'Especial' | 'Receta'>('Lavado');
  const [rutinaObjetivo, setRutinaObjetivo] = useState('Hidratación');
  const [pasosRutinaCabello, setPasosRutinaCabello] = useState<string[]>(['Shampoo', 'Acondicionador', 'Leave-in']);
  const [nuevoPasoCabello, setNuevoPasoCabello] = useState('');
  const [rutinaEditando, setRutinaEditando] = useState<RutinaCabelloEdicion | null>(null);
  const [nuevoPasoEdit, setNuevoPasoEdit] = useState('');

  const [recetaNombre, setRecetaNombre] = useState('');
  const [recetaObjetivo, setRecetaObjetivo] = useState('Hidratación profunda');
  const [recetaIngredientes, setRecetaIngredientes] = useState('');
  const [recetaPrep, setRecetaPrep] = useState('');
  const [recetaImg, setRecetaImg] = useState<string | undefined>();
  const [recetaEditando, setRecetaEditando] = useState<{ id: number; nombre: string; objetivo: string; ingredientes: string[]; preparacion: string; imagen?: string } | null>(null);

  const [prodCabelloCat, setProdCabelloCat] = useState('Shampoo');
  const [prodCabelloNombre, setProdCabelloNombre] = useState('');
  const [prodCabelloNota, setProdCabelloNota] = useState('');
  const [prodCabelloEstado, setProdCabelloEstado] = useState<EstadoProductoCabello>('⭐ Me funciona');
  const [prodCabelloImg, setProdCabelloImg] = useState<string | undefined>();
  const [prodEditando, setProdEditando] = useState<{ id: number; categoria: string; nombre: string; notas?: string; imagen?: string } | null>(null);
  const [prendaEditando, setPrendaEditando] = useState<{ id: number; nombre: string; categoria: string; imagen?: string } | null>(null);

  const [rutinaActivaEjecucion, setRutinaActivaEjecucion] = useState<{ id: number; nombre: string; pasos: string[] } | null>(null);
  const [pasosEjecutadosMap, setPasosEjecutadosMap] = useState<Record<string, boolean>>({});
  const [estrellasEval, setEstrellasEval] = useState(5);
  const [comentarioEval, setComentarioEval] = useState('');
  const [mostrarModalEval, setMostrarModalEval] = useState(false);

  const [planItemEval, setPlanItemEval] = useState<{ id: number; titulo: string } | null>(null);
  const [planNotaEval, setPlanNotaEval] = useState('');

  const [promptIA, setPromptIA] = useState('');
  const [respuestaIA, setRespuestaIA] = useState<string | null>(null);

  const [texturaCabello, setTexturaCabello] = useState<string>(() => localStorage.getItem('yes_cabello_textura') || 'Ondulado');
  const [largoCabello, setLargoCabello] = useState<string>(() => localStorage.getItem('yes_cabello_largo') || 'Largo');
  const [porosidadCabello, setPorosidadCabello] = useState<string>(() => localStorage.getItem('yes_cabello_porosidad') || 'Media');
  const [estadoPuntas, setEstadoPuntas] = useState<string>(() => localStorage.getItem('yes_cabello_puntas') || 'Sanas');
  const [cueroCabelludo, setCueroCabelludo] = useState<string>(() => localStorage.getItem('yes_cabello_cuero') || 'Normal');
  const [cuidadoNocturno, setCuidadoNocturno] = useState<string>(() => localStorage.getItem('yes_cabello_nocturno') || 'Piña suelta + funda satén');
  const [objetivosCabello, setObjetivosCabello] = useState<string[]>(() => {
    const saved = localStorage.getItem('yes_cabello_objetivos');
    return saved ? JSON.parse(saved) : ['Reducir frizz', 'Tener más definición', 'Recuperar hidratación'];
  });

  const [evoluFrizz, setEvoluFrizz] = useState(3);
  const [evoluDefinicion, setEvoluDefinicion] = useState(3);
  const [evoluSuavidad, setEvoluSuavidad] = useState(3);
  const [evoluVolumen, setEvoluVolumen] = useState(3);
  const [evoluQueHice, setEvoluQueHice] = useState('');
  const [evoluSentimiento, setEvoluSentimiento] = useState('');
  const [evoluFoto, setEvoluFoto] = useState<string | undefined>();

  // Estados Evolución Piel
  const [evoluPielZona, setEvoluPielZona] = useState('Rostro - General');
  const [evoluPielNota, setEvoluPielNota] = useState('');
  const [evoluPielFoto, setEvoluPielFoto] = useState<string | undefined>();
  const registrosEvolucionPiel = evolucion.filter(e => e.categoria === 'piel');

  const [galeriaInspiracion, setGaleriaInspiracion] = useState<string[]>(() => {
    const saved = localStorage.getItem('yes_galeria_inspiracion');
    return saved ? JSON.parse(saved) : [];
  });
  const [accionesAutocuidado, setAccionesAutocuidado] = useState<AccionAutocuidado[]>(() => {
    const saved = localStorage.getItem('yes_auto_acciones');
    return saved ? JSON.parse(saved) : [
      { id: '1', nombre: 'Ducha relajante', categoria: 'Higiene', icono: '🚿', mostrarEnRutina: true },
      { id: '2', nombre: 'Crema corporal', categoria: 'Cuerpo', icono: '🧴', mostrarEnRutina: true },
    ];
  });
  const [rutinasAutocuidado, setRutinasAutocuidado] = useState<RutinaAutocuidadoPersonalizada[]>(() => {
    const saved = localStorage.getItem('yes_auto_rutinas');
    return saved ? JSON.parse(saved) : [
      { id: 'r1', titulo: '🌸 Rutina Diaria', accionesIds: ['1', '2'] }
    ];
  });
  const [categoriasAuto] = useState<string[]>(['Higiene', 'Cuerpo', 'Uñas', 'Pies', 'Labial', 'Depilación', 'Relajación', 'Otros']);
  const [nuevoNombreAccion, setNuevoNombreAccion] = useState('');
  const [nuevaCatAccion, setNuevaCatAccion] = useState('Higiene');
  const [nuevoIconoAccion, setNuevoIconoAccion] = useState('✨');
  const [nuevaRutinaTitulo, setNuevaRutinaTitulo] = useState('');

  const [nombrePrenda, setNombrePrenda] = useState('');
  const [catPrenda, setCatPrenda] = useState('Tops');
  const [imgPrenda, setImgPrenda] = useState<string | undefined>();
  const [nombreOutfit, setNombreOutfit] = useState('');
  const [descOutfit, setDescOutfit] = useState('');
  const [imgOutfit, setImgOutfit] = useState<string | undefined>();
  const [maquiNombre, setMaquiNombre] = useState('');
  const [maquiInstrucciones, setMaquiInstrucciones] = useState('');
  const [maquiImg, setMaquiImg] = useState<string | undefined>();
  const [perfilEstilo, setPerfilEstilo] = useState({ estatura: '', silueta: '', evitar: '' });
  const [textoVisionEditado, setTextoVisionEditado] = useState<string | null>(null);
  const textoVision = textoVisionEditado ?? vision?.verme ?? '';
  const [resultadoQMP, setResultadoQMP] = useState<ResultadoQMP | null>(null);
  const [evolucionNota, setEvolucionNota] = useState('');
  const [evolucionCat, setEvolucionCat] = useState<'piel' | 'cabello' | 'estilo' | 'autocuidado' | 'maquillaje' | 'general'>('general');
  const [evolucionImg, setEvolucionImg] = useState<string | undefined>();

  useEffect(() => {
    localStorage.setItem('yes_skincare_activos_lista', JSON.stringify(activosSkincare));
    localStorage.setItem('yes_skincare_calendario_multiactivo', JSON.stringify(calendarioData));
    localStorage.setItem('yes_auto_acciones', JSON.stringify(accionesAutocuidado));
    localStorage.setItem('yes_auto_rutinas', JSON.stringify(rutinasAutocuidado));
    localStorage.setItem('yes_galeria_inspiracion', JSON.stringify(galeriaInspiracion));
    localStorage.setItem('yes_piel_objetivos', JSON.stringify(objetivosPiel));
    localStorage.setItem('yes_piel_experimentos', JSON.stringify(experimentosPiel));
    localStorage.setItem('yes_piel_nota_dermo', notaDermo);
  }, [activosSkincare, calendarioData, accionesAutocuidado, rutinasAutocuidado, galeriaInspiracion, objetivosPiel, experimentosPiel, notaDermo]);

  const mostrarToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2200);
  };

  const cardBg = tema === 'light' ? 'bg-white border-violet-200 text-zinc-900 shadow-sm' : 'bg-zinc-900 border-violet-500/20 text-white';
  const subText = tema === 'light' ? 'text-zinc-500' : 'text-zinc-400';
  const inputBg = tema === 'light' ? 'bg-violet-50/50 border-violet-200 text-zinc-900' : 'bg-zinc-950 border-zinc-800 text-white';
  const subCardBg = tema === 'light' ? 'bg-violet-50/40 border-violet-100 text-zinc-800' : 'bg-zinc-950/50 border-zinc-800 text-zinc-200';

  const convertirImagenABlob = (file: File): Promise<string> => {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(reader.result as string);
      reader.readAsDataURL(file);
    });
  };

  const registrarActividad = async (area: AreaEstilo, categoria: CategoriaRegistroEstilo, titulo: string, nota?: string) => {
    await db.registrosEstilo.add({ area, categoria, titulo, fecha: hoyISO, timestamp: getCurrentTimestamp(), nota });
    sound.playArpegioMagico();
    mostrarToast(`✨ ${titulo} registrado`);
  };

  const eliminarRegistro = async (id?: number) => {
    if (!id) return;
    await db.registrosEstilo.delete(id);
    mostrarToast('Registro eliminado');
  };

  const eliminarProducto = async (id?: number) => {
    if (!id) return;
    await db.productosEstilo.delete(id);
    mostrarToast('Producto eliminado');
  };

  // Derivados Piel
  const productosSkincare = productos.filter(p => p.area === 'skincare');
  const productosCabello = productos.filter(p => p.area === 'cabello');
  const armarioPrendas = productos.filter(p => p.area === 'estilo');
  const reaplicacionesSolHoy = registros.filter(r => r.area === 'skincare' && r.categoria === 'protector_solar' && r.fecha === hoyISO);
  const registrosEvolucionCabello = evolucion.filter(e => e.categoria === 'cabello');
  const pendientesFlexiblesCabello = planCabelloDb.filter(p => !p.completado && p.fechaISO <= hoyISO);

  const ejecutarConsultaIA = (consulta: string) => {
    sound.playArpegioMagico();
    const q = consulta.toLowerCase();
    const prodsTop = productosCabello.filter(p => p.categoria.includes('⭐')).map(p => p.nombre);
    const recetasTop = recetasCabelloDb.map(r => r.nombre);

    if (q.includes('frizz') || q.includes('seco')) {
      setRespuestaIA(`Para combatir el frizz en tu cabello ${texturaCabello.toLowerCase()}, te sugiero aplicar una pequeña cantidad de leave-in con el cabello húmedo y hacer técnica de scrunch. ${prodsTop.length > 0 ? `Puedes usar tu producto estrella: ${prodsTop[0]}.` : ''} Recuerda protegerlo por la noche con tu rutina (${cuidadoNocturno}).`);
    } else if (q.includes('prisa') || q.includes('sin lavar') || q.includes('hoy no quiero')) {
      setRespuestaIA(`¡Día de refresh rápido! 🌸 No necesitas lavar tu cabello hoy. Rociar un poco de agua con leave-in en spray, amasar suavemente hacia arriba con las manos y dejar secar al aire mantendrá tus ondas perfectas sin esfuerzo.`);
    } else if (q.includes('mascarilla') || q.includes('receta')) {
      setRespuestaIA(`Tienes ${recetasCabelloDb.length} mascarillas caseras registradas. ${recetasTop.length > 0 ? `Te recomiendo probar hoy: "${recetasTop[0]}" para asegurar hidratación profunda.` : '¡Crea una nueva mascarilla en la pestaña Extras!'}`);
    } else {
      setRespuestaIA(`Analizando tu perfil (${texturaCabello}, porosidad ${porosidadCabello}): Mantén tu rutina base constante y no satures tu cabello con demasiados productos nuevos de TikTok. Concéntrate en tus objetivos (${objetivosCabello.slice(0, 2).join(', ')}). ¡Vas increíble en tu proyecto de 8 meses! 💖`);
    }
  };

  const obtenerSemanaPlan = () => {
    const curr = new Date(fechaPlanBase);
    const day = curr.getDay();
    const diff = curr.getDate() - day + (day === 0 ? -6 : 1);
    const lunes = new Date(curr.setDate(diff));
    const semana = [];
    for (let i = 0; i < 7; i++) {
      const next = new Date(new Date(lunes).setDate(lunes.getDate() + i));
      const anio = next.getFullYear();
      const mesStr = String(next.getMonth() + 1).padStart(2, '0');
      const diaStr = String(next.getDate()).padStart(2, '0');
      const fechaIso = `${anio}-${mesStr}-${diaStr}`;
      const nombreDia = next.toLocaleDateString('es-ES', { weekday: 'long' });
      const etiqueta = next.toLocaleDateString('es-ES', { day: 'numeric', month: 'short' });
      semana.push({
        fechaIso,
        nombreDia: nombreDia.charAt(0).toUpperCase() + nombreDia.slice(1),
        etiqueta
      });
    }
    return semana;
  };
  const diasSemanaPlan = obtenerSemanaPlan();

  const obtenerDiasCal = () => {
    const dias = [];
    if (vistaCal === '2semanas') {
      const inicio = new Date(fechaCalBase);
      inicio.setDate(inicio.getDate() - 3);
      for (let i = 0; i < 14; i++) {
        const d = new Date(inicio);
        d.setDate(inicio.getDate() + i);
        const anio = d.getFullYear();
        const mesStr = String(d.getMonth() + 1).padStart(2, '0');
        const diaStr = String(d.getDate()).padStart(2, '0');
        dias.push({
          fechaIso: `${anio}-${mesStr}-${diaStr}`,
          diaNum: d.getDate(),
          nombreDia: d.toLocaleDateString('es-ES', { weekday: 'narrow' }),
          mesNombre: d.toLocaleDateString('es-ES', { month: 'short' }),
        });
      }
    } else {
      const anio = fechaCalBase.getFullYear();
      const mes = fechaCalBase.getMonth();
      const totalDias = new Date(anio, mes + 1, 0).getDate();
      for (let i = 1; i <= totalDias; i++) {
        const mesStr = String(mes + 1).padStart(2, '0');
        const diaStr = String(i).padStart(2, '0');
        const d = new Date(anio, mes, i);
        dias.push({
          fechaIso: `${anio}-${mesStr}-${diaStr}`,
          diaNum: i,
          nombreDia: d.toLocaleDateString('es-ES', { weekday: 'narrow' }),
          mesNombre: d.toLocaleDateString('es-ES', { month: 'short' }),
        });
      }
    }
    return dias;
  };
  const diasParaMostrarCal = obtenerDiasCal();
  const tituloPeriodoCal = vistaCal === '2semanas'
    ? `Semana del ${diasParaMostrarCal[0]?.diaNum} ${diasParaMostrarCal[0]?.mesNombre} al ${diasParaMostrarCal[13]?.diaNum} ${diasParaMostrarCal[13]?.mesNombre}`
    : fechaCalBase.toLocaleDateString('es-ES', { month: 'long', year: 'numeric' });

  const generarRecomendacionQMP = () => {
    sound.playArpegioMagico();
    if (armarioPrendas.length === 0 && outfits.length === 0) {
      setResultadoQMP({
        titulo: 'Armario vacío 🧥',
        prendas: ['Agrega prendas en "Mi Armario" o guarda tus "Outfits" para recibir sugerencias inteligentes.']
      });
      return;
    }
    if (outfits.length > 0) {
      const random = chooseRandom(outfits);
      if (!random) return;
      setResultadoQMP({
        titulo: `${random.icono || '✨'} ${random.nombre}`,
        prendas: [random.descripcion || 'Look guardado con éxito']
      });
      return;
    }
    const top = armarioPrendas.find(p => p.categoria === 'Tops') || armarioPrendas[0];
    const pant = armarioPrendas.find(p => p.categoria === 'Pantalones') || armarioPrendas[1];
    const zap = armarioPrendas.find(p => p.categoria === 'Zapatos') || armarioPrendas[2];

    setResultadoQMP({
      titulo: 'Look Sugerido del Armario ✨',
      prendas: [
        top ? `👚 ${top.nombre}` : '👚 Blusa básica',
        pant ? `👖 ${pant.nombre}` : '👖 Pantalón cómodo',
        zap ? `👟 ${zap.nombre}` : '👟 Zapatos favoritos'
      ]
    });
  };

  return (
    <div className="w-full max-w-4xl mx-auto space-y-4 font-sans pb-28 animate-fadeIn p-3 sm:p-5 relative">
      
      {toast && (
        <div className="fixed top-5 left-1/2 -translate-x-1/2 z-[999999] bg-violet-500 text-white px-5 py-3 rounded-2xl shadow-xl text-xs font-black animate-bounce flex items-center gap-2">
          <span>✨</span>
          <span>{toast}</span>
        </div>
      )}

      {/* MODAL PARA AMPLIAR IMÁGENES A PANTALLA COMPLETA */}
      {imagenAmpliada && (
        <div 
          className="fixed inset-0 z-[999999] bg-black/85 backdrop-blur-md flex items-center justify-center p-4 animate-fadeIn cursor-zoom-out"
          onClick={() => setImagenAmpliada(null)}
        >
          <div className="relative max-w-lg w-full max-h-[90vh] flex items-center justify-center">
            <img src={imagenAmpliada} alt="Vista ampliada" className="max-w-full max-h-[85vh] rounded-3xl object-contain shadow-2xl border border-white/20" />
            <button 
              type="button" 
              onClick={() => setImagenAmpliada(null)} 
              className="absolute top-3 right-3 bg-black/70 text-white w-9 h-9 rounded-full font-black text-sm flex items-center justify-center hover:bg-black transition shadow-lg"
            >
              ✕
            </button>
          </div>
        </div>
      )}

      {/* ========================================== */}
      {/* 1. DASHBOARD / HUB PRINCIPAL             */}
      {/* ========================================== */}
      {seccion === 'hub' && (
        <div className="space-y-4 animate-fadeIn">
          
          <div className={`p-5 rounded-3xl border shadow-sm flex justify-between items-center ${
            tema === 'light'
              ? 'bg-gradient-to-br from-violet-50 via-white to-violet-50 border-violet-200 text-zinc-900'
              : 'bg-gradient-to-br from-violet-950/70 via-zinc-900 to-violet-950/40 border-violet-900/80 text-white'
          }`}>
            <div className="flex items-center gap-3">
              <BackHomeButton onClick={onVolver} color="violet" />
              <div>
                <h1 className="text-base font-black tracking-tight">🌷 Estilo & Yo</h1>
                <p className={`text-[11px] ${subText}`}>Cuida de ti. Exprésate. Siéntete tú.</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => { sound.playClick(); setSeccion('perfil_estilo'); }}
              className="px-3.5 py-2 rounded-xl bg-violet-500/10 text-violet-500 font-bold text-xs shadow-sm"
            >
              ✨ Para ti
            </button>
          </div>

          <div className={`p-4 rounded-3xl border space-y-2 ${
            tema === 'light' ? 'bg-gradient-to-br from-violet-50/80 via-rose-50/40 to-white border-violet-200' : 'bg-gradient-to-br from-violet-950/40 to-violet-950/30 border-violet-500/20'
          }`}>
            <div className="flex justify-between items-center">
              <h2 className="text-xs font-black uppercase tracking-wider text-violet-500">✨ Hoy ({formatearFecha(hoyISO)})</h2>
              <span className="text-[10px] bg-violet-500/10 text-violet-500 px-2.5 py-1 rounded-full font-bold">En curso</span>
            </div>
            <div className="grid grid-cols-2 gap-2 pt-1 text-xs">
              <div className="p-2.5 rounded-xl bg-white/60 dark:bg-zinc-900/60 border border-violet-100 dark:border-zinc-800 flex items-center justify-between shadow-sm">
                <span>☀️ Skincare AM</span>
                <span className="text-violet-500 font-bold">✓</span>
              </div>
              <div className="p-2.5 rounded-xl bg-white/60 dark:bg-zinc-900/60 border border-violet-100 dark:border-zinc-800 flex items-center justify-between shadow-sm">
                <span>💇🏻‍♀️ Cabello</span>
                <span className="text-violet-500 font-bold">○</span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-1">
            {[
              { id: 'biblioteca_global' as SeccionEstilo, emoji: '💡', titulo: 'Biblioteca & TikTok', desc: `${bibliotecaGlobal.length} ideas guardadas` },
              { id: 'piel' as SeccionEstilo, emoji: '🧴', titulo: 'Piel & Skincare', desc: `${productosSkincare.length} productos` },
              { id: 'cabello' as SeccionEstilo, emoji: '💇🏻‍♀️', titulo: 'Cabello Pro', desc: `${rutinasCabelloDb.length} rutinas` },
              { id: 'autocuidado' as SeccionEstilo, emoji: '🫧', titulo: 'Autocuidado', desc: `${accionesAutocuidado.length} acciones` },
              { id: 'estilo' as SeccionEstilo, emoji: '👗', titulo: 'Estilo', desc: `${outfits.length} looks` },
              { id: 'maquillaje' as SeccionEstilo, emoji: '💄', titulo: 'Maquillaje', desc: `${maquis.length} items` },
              { id: 'imagen' as SeccionEstilo, emoji: '🪞', titulo: 'Mi imagen', desc: 'Visión personal' },
              { id: 'evolucion' as SeccionEstilo, emoji: '📸', titulo: 'Mi evolución', desc: `${evolucion.length} fotos` },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => { sound.playClick(); setSeccion(item.id); }}
                className={`p-4 rounded-3xl border transition hover:scale-[1.02] hover:border-violet-500 hover:bg-violet-50 dark:hover:bg-violet-950/30 flex flex-col items-center justify-center text-center ${cardBg}`}
              >
                <span className="text-3xl mb-2">{item.emoji}</span>
                <div>
                  <h3 className="text-xs font-black">{item.titulo}</h3>
                  <p className={`text-[9px] mt-0.5 ${subText}`}>{item.desc}</p>
                </div>
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-2 pt-1">
            <button
              type="button"
              onClick={() => { sound.playClick(); setSeccion('que_me_pongo'); }}
              className={`p-3.5 rounded-2xl border text-left flex items-center gap-3 transition hover:border-violet-500 hover:bg-violet-50 dark:hover:bg-violet-950/30 ${cardBg}`}
            >
              <span className="text-xl">🤖</span>
              <div>
                <h4 className="text-xs font-bold">¿Qué me pongo?</h4>
                <p className={`text-[9px] ${subText}`}>Recomendador</p>
              </div>
            </button>
            <button
              type="button"
              onClick={() => { sound.playClick(); setSeccion('estilo'); }}
              className={`p-3.5 rounded-2xl border text-left flex items-center gap-3 transition hover:border-violet-500 hover:bg-violet-50 dark:hover:bg-violet-950/30 ${cardBg}`}
            >
              <span className="text-xl">📸</span>
              <div>
                <h4 className="text-xs font-bold">Mi Armario</h4>
                <p className={`text-[9px] ${subText}`}>{armarioPrendas.length} prendas</p>
              </div>
            </button>
          </div>

          <p className="text-center text-xs text-violet-500 font-bold italic pt-2">
            “Cuidarme, expresarme y sentirme bien conmigo misma ✨🌷”
          </p>
        </div>
      )}

      {/* ========================================== */}
      {/* BIBLIOTECA & DESCUBRIMIENTOS GLOBAL 💡     */}
      {/* ========================================== */}
      {seccion === 'biblioteca_global' && (
        <div className="space-y-4 animate-fadeIn">
          <div className={`p-4 rounded-3xl border shadow-sm flex items-center justify-between ${cardBg}`}>
            <button onClick={() => setSeccion('hub')} className="px-3.5 py-2 rounded-xl bg-violet-500/10 text-xs font-black text-violet-500 shadow-sm">‹ Volver</button>
            <span className="text-xs font-black uppercase tracking-wider text-violet-500">💡 Biblioteca & TikTok</span>
            <span className="w-6" />
          </div>

          <div className={`p-4 rounded-3xl border space-y-3 ${cardBg}`}>
            <h3 className="text-xs font-black uppercase text-violet-500">📌 Guardar inspiración de TikTok / IG / YouTube</h3>
            <p className={`text-[11px] ${subText}`}>Guarda cualquier rutina, outfit, peinado o tip para probarlo cuando quieras.</p>

            <div className="space-y-2.5 pt-1 text-xs">
              <input type="text" placeholder="Título (ej. Outfit para universidad o Peinado)..." value={libTitulo} onChange={e => setLibTitulo(e.target.value)} className={`w-full p-3 rounded-xl border outline-none ${inputBg}`} />
              <div className="grid grid-cols-2 gap-2">
                <select value={libArea} onChange={e => setLibArea(e.target.value as AreaIdeaEstilo)} className={`p-3 rounded-xl border outline-none ${inputBg}`}>
                  <option value="skincare">🧴 Piel / Skincare</option>
                  <option value="cabello">💇🏻‍♀️ Cabello</option>
                  <option value="autocuidado">🫧 Autocuidado</option>
                  <option value="estilo">👗 Estilo / Outfit</option>
                  <option value="maquillaje">💄 Maquillaje</option>
                  <option value="general">✨ General</option>
                </select>
                <select value={libFuente} onChange={e => setLibFuente(e.target.value as BibliotecaEstiloItem['fuente'])} className={`p-3 rounded-xl border outline-none ${inputBg}`}>
                  <option value="TikTok">TikTok</option>
                  <option value="Instagram">Instagram</option>
                  <option value="YouTube">YouTube</option>
                  <option value="Enlace">Enlace</option>
                  <option value="Nota">Nota</option>
                </select>
              </div>
              <input type="text" placeholder="Enlace directo (URL ej. https://tiktok.com/...)" value={libUrl} onChange={e => setLibUrl(e.target.value)} className={`w-full p-3 rounded-xl border outline-none ${inputBg}`} />
              <input type="text" placeholder="Objetivo o Tag (Ej. Peinado, Frizz, Universidad)..." value={libObjetivo} onChange={e => setLibObjetivo(e.target.value)} className={`w-full p-3 rounded-xl border outline-none ${inputBg}`} />
              <textarea placeholder="Notas, pasos o detalles..." value={libNotas} onChange={e => setLibNotas(e.target.value)} className={`w-full p-3 rounded-xl border outline-none resize-none h-20 ${inputBg}`} />
              
              <label className="w-full h-20 rounded-2xl border-2 border-dashed border-violet-300 flex items-center justify-center cursor-pointer overflow-hidden text-xs text-violet-500 font-bold bg-violet-50/20 shadow-sm">
                {libImg ? <img src={libImg} alt="" className="w-full h-full object-cover" /> : '📷 Agregar imagen o captura de recomendación (Opcional)'}
                <input type="file" accept="image/*" onChange={async e => { const f = e.target.files?.[0]; if (f) { const b64 = await convertirImagenABlob(f); setLibImg(b64); } }} className="hidden" />
              </label>

              <button
                type="button"
                onClick={async () => {
                  if (!libTitulo.trim()) return;
                  await db.bibliotecaEstilo.add({
                    area: libArea,
                    titulo: libTitulo.trim(),
                    fuente: libFuente,
                    objetivoOTag: libObjetivo.trim() || 'General',
                    notas: libNotas.trim() || undefined,
                    estado: 'Por probar',
                    timestamp: Date.now()
                  });
                  setLibTitulo(''); setLibObjetivo(''); setLibNotas(''); setLibUrl(''); setLibImg(undefined);
                  sound.playPorNombre('chime_floral');
                  mostrarToast('💡 Idea guardada en biblioteca');
                }}
                className="w-full py-3.5 bg-violet-500 text-white rounded-2xl font-black shadow-md text-xs"
              >
                + Guardar en mi biblioteca 📌
              </button>
            </div>
          </div>

          <div className={`p-4 rounded-3xl border space-y-3 ${cardBg}`}>
            <div className="flex justify-between items-center">
              <h3 className="text-xs font-black uppercase text-violet-500">📚 Mis Descubrimientos</h3>
              <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-violet-500/10 text-violet-500">{bibliotecaGlobal.length} guardados</span>
            </div>

            <input
              type="text"
              placeholder="🔍 Buscar por palabra clave (ej. frizz, peinado, outfit)..."
              value={libBusqueda}
              onChange={e => setLibBusqueda(e.target.value)}
              className={`w-full p-3 rounded-xl border text-xs outline-none ${inputBg}`}
            />

            <div className="flex overflow-x-auto gap-1.5 pb-1 text-[11px] font-bold scrollbar-none">
              {[
                { id: 'todos', label: '✨ Todos' },
                { id: 'cabello', label: '💇🏻‍♀️ Cabello' },
                { id: 'skincare', label: '🧴 Piel' },
                { id: 'autocuidado', label: '🫧 Autocuidado' },
                { id: 'estilo', label: '👗 Estilo' },
                { id: 'maquillaje', label: '💄 Maquillaje' },
                { id: 'general', label: '📌 General' },
              ].map(filtro => (
                <button
                  key={filtro.id}
                  type="button"
                  onClick={() => setLibFiltroArea(filtro.id)}
                  className={`px-3.5 py-1.5 rounded-xl whitespace-nowrap transition shadow-sm ${libFiltroArea === filtro.id ? 'bg-violet-500 text-white font-black' : subCardBg}`}
                >
                  {filtro.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-3">
            {bibliotecaGlobal.filter(item => {
              const matchArea = libFiltroArea === 'todos' || item.area === libFiltroArea;
              const matchBusqueda = !libBusqueda.trim() || 
                item.titulo.toLowerCase().includes(libBusqueda.toLowerCase()) ||
                item.objetivoOTag.toLowerCase().includes(libBusqueda.toLowerCase()) ||
                (item.notas && item.notas.toLowerCase().includes(libBusqueda.toLowerCase()));
              return matchArea && matchBusqueda;
            }).sort((a, b) => (b.estado === 'Favorito' ? 1 : 0) - (a.estado === 'Favorito' ? 1 : 0)).length === 0 ? (
              <div className={`p-6 rounded-3xl border text-center ${cardBg}`}>
                <p className={`text-xs ${subText} italic`}>No se encontraron descubrimientos con ese filtro o búsqueda. ✨</p>
              </div>
            ) : (
              bibliotecaGlobal.filter(item => {
                const matchArea = libFiltroArea === 'todos' || item.area === libFiltroArea;
                const matchBusqueda = !libBusqueda.trim() || 
                  item.titulo.toLowerCase().includes(libBusqueda.toLowerCase()) ||
                  item.objetivoOTag.toLowerCase().includes(libBusqueda.toLowerCase()) ||
                  (item.notas && item.notas.toLowerCase().includes(libBusqueda.toLowerCase()));
                return matchArea && matchBusqueda;
              }).sort((a, b) => (b.estado === 'Favorito' ? 1 : 0) - (a.estado === 'Favorito' ? 1 : 0)).map((item) => (
                <div key={item.id} className={`p-4 rounded-3xl border space-y-2.5 shadow-sm ${cardBg}`}>
                  {item.imagen && (
                    <img 
                      src={item.imagen} 
                      alt="" 
                      className="w-full h-44 rounded-2xl object-cover cursor-pointer hover:opacity-95 transition shadow-sm border" 
                      onClick={() => setImagenAmpliada(item.imagen!)}
                      title="Ver imagen completa"
                    />
                  )}
                  
                  <div className="flex justify-between items-start gap-2">
                    <div>
                      <span className="font-black text-sm">{item.titulo}</span>
                      <div className="flex flex-wrap gap-1.5 pt-1 text-[10px]">
                        <span className="px-2 py-0.5 rounded-full bg-violet-500/10 text-violet-500 dark:text-violet-300 font-bold uppercase">{item.area}</span>
                        <span className="px-2 py-0.5 rounded-full bg-violet-500/10 text-violet-500 dark:text-violet-300 font-bold">{item.fuente}</span>
                        <span className="px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-600 font-bold">📌 {item.objetivoOTag}</span>
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={async () => {
                          const esFav = item.estado === 'Favorito';
                          await db.bibliotecaEstilo.update(item.id!, { estado: esFav ? 'Por probar' : 'Favorito' });
                          mostrarToast(esFav ? 'Removido de favoritos' : '⭐ ¡Marcado como favorito!');
                        }}
                        className={`w-8 h-8 rounded-xl flex items-center justify-center text-sm transition shadow-sm ${item.estado === 'Favorito' ? 'bg-amber-400 text-white' : subCardBg}`}
                        title="Marcar como favorito"
                      >
                        ★
                      </button>
                      
                      <button type="button" onClick={() => setLibEditando({ id: item.id!, titulo: item.titulo, fuente: item.fuente, objetivoOTag: item.objetivoOTag, notas: item.notas, imagen: item.imagen, enlaceUrl: item.enlaceUrl, estado: item.estado })} className="px-2.5 py-1 bg-violet-500/20 text-violet-500 dark:text-violet-300 rounded-xl text-[10px] font-bold">Editar ✏️</button>
                      <button type="button" onClick={() => db.bibliotecaEstilo.delete(item.id!)} className={`w-8 h-8 rounded-xl flex items-center justify-center text-xs font-bold shadow-sm ${tema === 'light' ? 'bg-zinc-100 text-zinc-600 hover:bg-rose-100 hover:text-rose-600' : 'bg-zinc-800 text-zinc-300 hover:bg-rose-950 hover:text-rose-300'}`}>✕</button>
                    </div>
                  </div>

                  {item.notas && <p className={`text-xs whitespace-pre-line leading-relaxed ${subText}`}>{item.notas}</p>}

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-violet-100 dark:border-zinc-800 text-xs">
                    <button
                      type="button"
                      onClick={async () => {
                        const nuevoEstado = item.estado === 'Probado' ? 'Por probar' : 'Probado';
                        await db.bibliotecaEstilo.update(item.id!, { estado: nuevoEstado });
                        mostrarToast(`Estatus actualizado: ${nuevoEstado}`);
                      }}
                      className={`px-3 py-1.5 rounded-xl font-bold text-[10px] transition shadow-sm ${
                        item.estado === 'Probado'
                          ? 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border border-emerald-300/40'
                          : 'bg-amber-500/20 text-amber-700 dark:text-amber-300 border border-amber-300/40'
                      }`}
                    >
                      {item.estado === 'Probado' ? '¡Ya lo probé! ✨' : 'Por probar ⏳'}
                    </button>

                    {item.enlaceUrl && (
                      <a
                        href={item.enlaceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-3 py-1.5 rounded-xl bg-violet-500 text-white font-bold text-[10px] shadow-sm hover:opacity-90 flex items-center gap-1"
                      >
                        Ver enlace ↗️
                      </a>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>

          {libEditando && (
            <div className="fixed inset-0 z-[99999] bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 animate-fadeIn">
              <div className={`max-w-sm w-full p-6 rounded-3xl border shadow-2xl space-y-4 ${cardBg} max-h-[90vh] overflow-y-auto`}>
                <div className="flex justify-between items-center">
                  <h3 className="text-sm font-black text-violet-500">✏️ Editar Idea</h3>
                  <button type="button" onClick={() => setLibEditando(null)} className="text-zinc-400 hover:text-rose-500 font-bold">✕</button>
                </div>
                <div className="space-y-3 text-xs">
                  <div>
                    <label className="font-bold block mb-1">Título:</label>
                    <input type="text" value={libEditando.titulo} onChange={e => setLibEditando({ ...libEditando, titulo: e.target.value })} className={`w-full p-3 rounded-xl border outline-none ${inputBg}`} />
                  </div>
                  <div>
                    <label className="font-bold block mb-1">Enlace (URL):</label>
                    <input type="text" value={libEditando.enlaceUrl || ''} onChange={e => setLibEditando({ ...libEditando, enlaceUrl: e.target.value })} placeholder="https://..." className={`w-full p-3 rounded-xl border outline-none ${inputBg}`} />
                  </div>
                  <div>
                    <label className="font-bold block mb-1">Tag u Objetivo:</label>
                    <input type="text" value={libEditando.objetivoOTag} onChange={e => setLibEditando({ ...libEditando, objetivoOTag: e.target.value })} className={`w-full p-3 rounded-xl border outline-none ${inputBg}`} />
                  </div>
                  <div>
                    <label className="font-bold block mb-1">Notas o pasos:</label>
                    <textarea value={libEditando.notas || ''} onChange={e => setLibEditando({ ...libEditando, notas: e.target.value })} className={`w-full p-3 rounded-xl border outline-none resize-none h-20 ${inputBg}`} />
                  </div>
                  
                  <label className="w-full h-20 rounded-2xl border-2 border-dashed border-violet-300 flex items-center justify-center cursor-pointer overflow-hidden text-xs text-violet-500 font-bold bg-violet-50/20">
                    {libEditando.imagen ? <img src={libEditando.imagen} alt="" className="w-full h-full object-cover" /> : '📷 Cambiar imagen'}
                    <input type="file" accept="image/*" onChange={async e => { const f = e.target.files?.[0]; if (f) { const b64 = await convertirImagenABlob(f); setLibEditando({ ...libEditando, imagen: b64 }); } }} className="hidden" />
                  </label>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    await db.bibliotecaEstilo.update(libEditando.id, {
                      titulo: libEditando.titulo,
                      objetivoOTag: libEditando.objetivoOTag,
                      notas: libEditando.notas,
                      imagen: libEditando.imagen,
                      enlaceUrl: libEditando.enlaceUrl,
                      estado: libEditando.estado
                    });
                    setLibEditando(null);
                    mostrarToast('✨ Idea actualizada');
                  }}
                  className="w-full py-3.5 bg-violet-500 text-white rounded-2xl text-xs font-black shadow-md"
                >
                  Guardar cambios 💖
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ========================================== */}
      {/* 2. SECCIÓN PIEL & SKINCARE (CORREGIDA)     */}
      {/* ========================================== */}
      {seccion === 'piel' && (
        <div className="space-y-4 animate-fadeIn">
          <div className={`p-4 rounded-3xl border shadow-sm flex items-center justify-between ${cardBg}`}>
            <button onClick={() => setSeccion('hub')} className="px-3.5 py-2 rounded-xl bg-violet-500/10 text-xs font-black text-violet-500 shadow-sm">‹ Volver</button>
            <span className="text-xs font-black uppercase tracking-wider text-violet-500">🧴 Piel & Skincare</span>
            <span className="w-6" />
          </div>

          {/* BARRA DE PESTAÑAS PIEL & SKINCARE */}
          <div className="flex overflow-x-auto gap-2 bg-violet-500/10 p-2 rounded-2xl text-xs font-bold scrollbar-none">
            {[
              { id: 'facial' as SubPielTab, label: '👩🏻‍⚕️ Facial (Dermatológico)' },
              { id: 'corporal' as SubPielTab, label: '🤍 Corporal' },
              { id: 'objetivos' as SubPielTab, label: '✨ Tono & Textura' },
              { id: 'productos' as SubPielTab, label: '🧴 Productos' },
              { id: 'experimentos' as SubPielTab, label: '🧪 Experimentos TikTok' },
              { id: 'evolucion' as SubPielTab, label: '📸 Evolución Piel' },
              { id: 'notas' as SubPielTab, label: '📝 Diario & Dermatóloga' },
              { id: 'progreso' as SubPielTab, label: '📊 Progreso' },
            ].map(tab => (
              <button
                key={tab.id}
                type="button"
                onClick={() => { sound.playClick(); setSubPiel(tab.id); }}
                className={`px-4 py-2.5 rounded-xl whitespace-nowrap transition-all shadow-sm ${subPiel === tab.id ? 'bg-violet-500 text-white font-black shadow-md' : 'text-violet-500 dark:text-violet-300 hover:bg-violet-500/20'}`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* 2.1 👩🏻‍⚕️ FACIAL (DERMATOLÓGICO) */}
          {subPiel === 'facial' && (
            <div className="space-y-4">
              <div className={`p-4 rounded-3xl border space-y-3 ${
                tema === 'light' ? 'bg-violet-50/70 border-violet-200 text-zinc-900' : 'bg-violet-950/30 border-violet-500/30 text-white'
              }`}>
                <div className="flex items-center gap-2">
                  <span className="text-xl">👩🏻‍⚕️</span>
                  <div>
                    <h3 className="text-xs font-black uppercase text-violet-500 dark:text-violet-300">Mi Skincare Facial (Tratamiento Dermatóloga)</h3>
                    <p className={`text-[10px] ${subText}`}>Constancia clínica separada de experimentos externos.</p>
                  </div>
                </div>
              </div>

              {/* Calendario de Activos Facial */}
              <div className={`p-4 rounded-3xl border space-y-3 ${cardBg}`}>
                <div className="flex justify-between items-center">
                  <div>
                    <h3 className="text-xs font-black uppercase tracking-wider text-violet-500">📅 Calendario de Activos Clínicos</h3>
                    <p className={`text-[10px] capitalize ${subText}`}>{tituloPeriodoCal}</p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setVistaCal(vistaCal === '2semanas' ? 'mes' : '2semanas')}
                      className="px-2.5 py-1.5 bg-violet-500/10 text-violet-500 rounded-xl text-[10px] font-bold shadow-sm"
                    >
                      {vistaCal === '2semanas' ? 'Ver Mes' : 'Ver 2 Sem.'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const nueva = new Date(fechaCalBase);
                        nueva.setDate(nueva.getDate() - (vistaCal === '2semanas' ? 14 : 30));
                        setFechaCalBase(nueva);
                      }}
                      className={`w-8 h-8 rounded-xl flex items-center justify-center font-bold text-xs shadow-sm ${tema === 'light' ? 'bg-violet-100 text-violet-500' : 'bg-zinc-800 text-violet-400'}`}
                    >
                      ‹
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const nueva = new Date(fechaCalBase);
                        nueva.setDate(nueva.getDate() + (vistaCal === '2semanas' ? 14 : 30));
                        setFechaCalBase(nueva);
                      }}
                      className={`w-8 h-8 rounded-xl flex items-center justify-center font-bold text-xs shadow-sm ${tema === 'light' ? 'bg-violet-100 text-violet-500' : 'bg-zinc-800 text-violet-400'}`}
                    >
                      ›
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap gap-1.5 pt-1">
                  {activosSkincare.map((act) => (
                    <div
                      key={act.id}
                      className={`px-3 py-1.5 rounded-xl text-[10px] font-bold text-white flex items-center gap-1.5 transition shadow-sm ${activoSelId === act.id ? 'ring-2 ring-violet-500 scale-105' : 'opacity-75'}`}
                      style={{ backgroundColor: act.color }}
                    >
                      <span onClick={() => setActivoSelId(act.id)} className="cursor-pointer">{act.nombre}</span>
                      <button
                        type="button"
                        onClick={() => {
                          setActivosSkincare(activosSkincare.filter(a => a.id !== act.id));
                          if (activoSelId === act.id && activosSkincare.length > 1) {
                            setActivoSelId(activosSkincare.find(a => a.id !== act.id)?.id || '');
                          }
                          mostrarToast('Activo eliminado');
                        }}
                        className="hover:text-zinc-200 font-bold ml-1 px-1"
                      >
                        ✕
                      </button>
                    </div>
                  ))}
                </div>

                <div className="flex gap-2 pt-2 border-t border-violet-100 dark:border-zinc-800">
                  <input
                    type="text"
                    placeholder="Nuevo activo (Ej. Ác. Azelaico)..."
                    value={nuevoActivoNom}
                    onChange={e => setNuevoActivoNom(e.target.value)}
                    className={`flex-1 p-3 rounded-xl border text-xs outline-none ${inputBg}`}
                  />
                  <input
                    type="color"
                    value={nuevoActivoCol}
                    onChange={e => setNuevoActivoCol(e.target.value)}
                    className="w-10 h-10 p-1 rounded-xl bg-transparent cursor-pointer border shadow-sm"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!nuevoActivoNom.trim()) return;
                      const id = nuevoActivoNom.toLowerCase().replace(/\s+/g, '_');
                      setActivosSkincare([...activosSkincare, { id, nombre: nuevoActivoNom.trim(), color: nuevoActivoCol }]);
                      setNuevoActivoNom('');
                      mostrarToast('✨ Activo añadido');
                    }}
                    className="px-4 py-2 bg-violet-500 text-white rounded-xl text-xs font-bold shadow-sm"
                  >
                    +
                  </button>
                </div>

                <div className="grid grid-cols-7 gap-1 pt-1 text-center text-xs">
                  {diasParaMostrarCal.map((d) => {
                    const activosDia = calendarioData[d.fechaIso] || [];
                    const esHoy = d.fechaIso === hoyISO;
                    return (
                      <button
                        key={d.fechaIso}
                        type="button"
                        onClick={() => {
                          sound.playClick();
                          const actual = calendarioData[d.fechaIso] || [];
                          let actualizado = [...actual];
                          if (actualizado.includes(activoSelId)) {
                            actualizado = actualizado.filter(id => id !== activoSelId);
                          } else {
                            actualizado.push(activoSelId);
                          }
                          setCalendarioData({ ...calendarioData, [d.fechaIso]: actualizado });
                        }}
                        className={`py-2.5 rounded-xl font-bold text-xs flex flex-col items-center justify-center transition relative shadow-sm ${
                          esHoy
                            ? 'border-2 border-violet-500 bg-violet-100/60 dark:bg-violet-950/40'
                            : tema === 'light' ? 'bg-violet-50/60 text-zinc-800' : 'bg-zinc-800/40 text-zinc-300'
                        }`}
                      >
                        <span className="text-[9px] uppercase opacity-70">{d.nombreDia}</span>
                        <span className="text-xs">{d.diaNum}</span>
                        <div className="flex gap-0.5 mt-1">
                          {activosDia.map((idAct) => {
                            const obj = activosSkincare.find(a => a.id === idAct);
                            return <span key={idAct} className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: obj?.color || '#ec4899' }} />;
                          })}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Protector solar reaplicaciones */}
              <div className={`p-4 rounded-3xl border space-y-3 ${tema === 'light' ? 'bg-amber-50/80 border-amber-200 text-zinc-900' : 'bg-amber-950/30 border-amber-500/30 text-white'}`}>
                <div className="flex justify-between items-center">
                  <div>
                    <h3 className="text-xs font-black uppercase text-amber-600 dark:text-amber-400">☀️ Protector Solar (Reaplicación)</h3>
                    <p className="text-[10px] text-zinc-500">Hoy: {reaplicacionesSolHoy.length} reaplicaciones</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="time"
                      value={horaSunscreen}
                      onChange={(e) => setHoraSunscreen(e.target.value)}
                      className={`p-2 rounded-xl border text-xs font-bold text-center outline-none ${tema === 'light' ? 'bg-white border-amber-300 text-zinc-900' : 'bg-zinc-900 border-amber-500/40 text-white'}`}
                    />
                    <button
                      type="button"
                      onClick={() => registrarActividad('skincare', 'protector_solar', `☀️ Protector solar reaplicado a las ${horaSunscreen}`)}
                      className="px-3.5 py-2.5 bg-amber-500 text-white rounded-xl text-xs font-black shadow-md"
                    >
                      Registrar ⏰
                    </button>
                  </div>
                </div>

                {reaplicacionesSolHoy.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-2 border-t border-amber-200/50">
                    {reaplicacionesSolHoy.map((r) => (
                      <span key={r.id} className="px-3 py-1.5 rounded-xl bg-amber-500/20 text-amber-800 dark:text-amber-300 font-bold text-[11px] flex items-center gap-1.5 shadow-sm">
                        <span>🕒</span> {r.titulo.replace('☀️ Protector solar reaplicado a las ', '')}
                        <button type="button" onClick={() => eliminarRegistro(r.id)} className="text-amber-900 dark:text-amber-200 hover:text-rose-500 ml-1.5 font-bold px-1">✕</button>
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* Rutina Facial AM */}
              <div className={`p-4 rounded-3xl border space-y-3 ${cardBg}`}>
                <h3 className="text-xs font-black uppercase tracking-wider text-violet-500">☀️ Rutina Facial de Mañana (AM)</h3>
                <div className="space-y-2 text-xs">
                  {pasosAM.map((paso, idx) => {
                    const tituloReg = `☀️ AM · ${paso}`;
                    const regHoy = registros.find(r => r.area === 'skincare' && r.fecha === hoyISO && r.titulo === tituloReg);
                    const hecho = !!regHoy;

                    return (
                      <div key={idx} className={`p-3 rounded-2xl border flex justify-between items-center transition shadow-sm ${hecho ? 'bg-violet-500/10 border-violet-300 text-violet-900 dark:text-violet-200' : subCardBg}`}>
                        <span className={`font-semibold ${hecho ? 'line-through opacity-80' : ''}`}>{paso}</span>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={async () => {
                              if (hecho && regHoy?.id) {
                                await eliminarRegistro(regHoy.id);
                                mostrarToast('Paso desmarcado');
                              } else {
                                await registrarActividad('skincare', 'rutina', tituloReg);
                              }
                            }}
                            className={`px-3 py-1.5 rounded-xl text-[10px] font-bold transition shadow-sm ${
                              hecho ? 'bg-violet-500 text-white hover:bg-violet-500' : 'bg-violet-500/10 text-violet-500 dark:text-violet-400 hover:bg-violet-500/20'
                            }`}
                          >
                            {hecho ? 'Hecho ✓ (Desmarcar)' : 'Registrar ✓'}
                          </button>
                          <button type="button" onClick={() => setPasosAM(pasosAM.filter((_, i) => i !== idx))} className="px-2 py-1 text-zinc-400 hover:text-rose-500 font-bold">✕</button>
                        </div>
                      </div>
                    );
                  })}
                </div>
                <div className="flex gap-2 pt-1">
                  <input value={tipoPasoSkin === 'am' ? nuevoPasoSkin : ''} onChange={e => { setTipoPasoSkin('am'); setNuevoPasoSkin(e.target.value); }} placeholder="Nuevo paso facial AM..." className={`flex-1 p-3 rounded-xl border text-xs outline-none ${inputBg}`} />
                  <button type="button" onClick={() => { if (!nuevoPasoSkin.trim() || tipoPasoSkin !== 'am') return; setPasosAM([...pasosAM, nuevoPasoSkin.trim()]); setNuevoPasoSkin(''); mostrarToast('✨ Paso AM añadido'); }} className="px-4 py-2.5 bg-violet-500 text-white font-black text-xs rounded-xl shadow-sm">+</button>
                </div>
              </div>

              {/* Rutina Facial PM */}
              <div className={`p-4 rounded-3xl border space-y-3 ${cardBg}`}>
                <h3 className="text-xs font-black uppercase tracking-wider text-violet-500 dark:text-violet-400">🌙 Rutina Facial de Noche (PM)</h3>
                <div className="space-y-2 text-xs">
                  {pasosPM.map((paso, idx) => {
                    const tituloReg = `🌙 PM · ${paso}`;
                    const regHoy = registros.find(r => r.area === 'skincare' && r.fecha === hoyISO && r.titulo === tituloReg);
                    const hecho = !!regHoy;

                    return (
                      <div key={idx} className={`p-3 rounded-2xl border flex justify-between items-center transition shadow-sm ${hecho ? 'bg-violet-500/10 border-violet-300 text-violet-900 dark:text-violet-200' : subCardBg}`}>
                        <span className={`font-semibold ${hecho ? 'line-through opacity-80' : ''}`}>{paso}</span>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={async () => {
                              if (hecho && regHoy?.id) {
                                await eliminarRegistro(regHoy.id);
                                mostrarToast('Paso desmarcado');
                              } else {
                                await registrarActividad('skincare', 'rutina', tituloReg);
                              }
                            }}
                            className={`px-3 py-1.5 rounded-xl text-[10px] font-bold transition shadow-sm ${
                              hecho ? 'bg-violet-500 text-white hover:bg-violet-600' : 'bg-violet-500/10 text-violet-500 dark:text-violet-400 hover:bg-violet-500/20'
                            }`}
                          >
                            {hecho ? 'Hecho ✓ (Desmarcar)' : 'Registrar ✓'}
                          </button>
                          <button type="button" onClick={() => setPasosPM(pasosPM.filter((_, i) => i !== idx))} className="px-2 py-1 text-zinc-400 hover:text-rose-500 font-bold">✕</button>
                        </div>
                      </div>
                    );
                  })}
                </div>
                <div className="flex gap-2 pt-1">
                  <input value={tipoPasoSkin === 'pm' ? nuevoPasoSkin : ''} onChange={e => { setTipoPasoSkin('pm'); setNuevoPasoSkin(e.target.value); }} placeholder="Nuevo paso facial PM..." className={`flex-1 p-3 rounded-xl border text-xs outline-none ${inputBg}`} />
                  <button type="button" onClick={() => { if (!nuevoPasoSkin.trim() || tipoPasoSkin !== 'pm') return; setPasosPM([...pasosPM, nuevoPasoSkin.trim()]); setNuevoPasoSkin(''); mostrarToast('✨ Paso PM añadido'); }} className="px-4 py-2.5 bg-violet-500 text-white font-black text-xs rounded-xl shadow-sm">+</button>
                </div>
              </div>
            </div>
          )}

          {/* 2.2 🤍 CUIDADO CORPORAL (CORREGIDO Y FUNCIONAL) */}
          {subPiel === 'corporal' && (
            <div className={`p-4 rounded-3xl border space-y-4 ${cardBg}`}>
              <div className="flex items-center gap-2">
                <span className="text-xl">🤍</span>
                <div>
                  <h3 className="text-xs font-black uppercase text-violet-500">Cuidado Corporal Independiente</h3>
                  <p className={`text-[10px] ${subText}`}>Hidratación, exfoliación y protección de todo tu cuerpo.</p>
                </div>
              </div>

              {/* Post-Baño */}
              <div className="space-y-2 pt-2">
                <h4 className="text-xs font-bold text-violet-500 dark:text-violet-400 uppercase">🚿 Rutina Post-Baño</h4>
                <div className="space-y-2 text-xs">
                  {pasosCorporalPostBano.map((paso, idx) => {
                    const tituloReg = `🚿 Corporal · ${paso}`;
                    const regHoy = registros.find(r => r.area === 'autocuidado' && r.fecha === hoyISO && r.titulo === tituloReg);
                    const hecho = !!regHoy;

                    return (
                      <div key={idx} className={`p-3 rounded-2xl border flex justify-between items-center transition shadow-sm ${hecho ? 'bg-violet-500/10 border-violet-300 text-violet-900 dark:text-violet-200' : subCardBg}`}>
                        <span className={`font-semibold ${hecho ? 'line-through opacity-80' : ''}`}>{paso}</span>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={async () => {
                              if (hecho && regHoy?.id) {
                                await eliminarRegistro(regHoy.id);
                                mostrarToast('Paso desmarcado');
                              } else {
                                await registrarActividad('autocuidado', 'otro', tituloReg);
                              }
                            }}
                            className={`px-3 py-1.5 rounded-xl text-[10px] font-bold transition shadow-sm ${
                              hecho ? 'bg-violet-500 text-white' : 'bg-violet-500/10 text-violet-500 dark:text-violet-400'
                            }`}
                          >
                            {hecho ? 'Hecho ✓ (Desmarcar)' : 'Registrar ✓'}
                          </button>
                          <button type="button" onClick={() => setPasosCorporalPostBano(pasosCorporalPostBano.filter((_, i) => i !== idx))} className="px-2 py-1 text-zinc-400 hover:text-rose-500 font-bold">✕</button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Exfoliación */}
              <div className="space-y-2 pt-2 border-t border-violet-100 dark:border-zinc-800">
                <h4 className="text-xs font-bold text-violet-500 dark:text-violet-400 uppercase">✨ Rutina de Exfoliación Corporal</h4>
                <div className="space-y-2 text-xs">
                  {pasosCorporalExfoliacion.map((paso, idx) => {
                    const tituloReg = `✨ Exfoliación · ${paso}`;
                    const regHoy = registros.find(r => r.area === 'autocuidado' && r.fecha === hoyISO && r.titulo === tituloReg);
                    const hecho = !!regHoy;

                    return (
                      <div key={idx} className={`p-3 rounded-2xl border flex justify-between items-center transition shadow-sm ${hecho ? 'bg-violet-500/10 border-violet-300 text-violet-900 dark:text-violet-200' : subCardBg}`}>
                        <span className={`font-semibold ${hecho ? 'line-through opacity-80' : ''}`}>{paso}</span>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={async () => {
                              if (hecho && regHoy?.id) {
                                await eliminarRegistro(regHoy.id);
                                mostrarToast('Paso desmarcado');
                              } else {
                                await registrarActividad('autocuidado', 'otro', tituloReg);
                              }
                            }}
                            className={`px-3 py-1.5 rounded-xl text-[10px] font-bold transition shadow-sm ${
                              hecho ? 'bg-violet-500 text-white' : 'bg-violet-500/10 text-violet-500 dark:text-violet-400'
                            }`}
                          >
                            {hecho ? 'Hecho ✓ (Desmarcar)' : 'Registrar ✓'}
                          </button>
                          <button type="button" onClick={() => setPasosCorporalExfoliacion(pasosCorporalExfoliacion.filter((_, i) => i !== idx))} className="px-2 py-1 text-zinc-400 hover:text-rose-500 font-bold">✕</button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Formulario para agregar pasos corporales */}
              <div className="space-y-2 pt-3 border-t border-violet-100 dark:border-zinc-800 text-xs">
                <label className="font-bold block text-violet-500">Añadir nuevo paso corporal:</label>
                <div className="flex gap-2">
                  <select value={tipoPasoCorp} onChange={e => setTipoPasoCorp(e.target.value as 'bano' | 'exfoliacion')} className={`p-2.5 rounded-xl border outline-none ${inputBg}`}>
                    <option value="bano">Post-Baño</option>
                    <option value="exfoliacion">Exfoliación</option>
                  </select>
                  <input
                    type="text"
                    placeholder="Ej. Aplicar crema en piernas..."
                    value={nuevoPasoCorp}
                    onChange={e => setNuevoPasoCorp(e.target.value)}
                    className={`flex-1 p-2.5 rounded-xl border outline-none ${inputBg}`}
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!nuevoPasoCorp.trim()) return;
                      if (tipoPasoCorp === 'bano') {
                        setPasosCorporalPostBano([...pasosCorporalPostBano, nuevoPasoCorp.trim()]);
                      } else {
                        setPasosCorporalExfoliacion([...pasosCorporalExfoliacion, nuevoPasoCorp.trim()]);
                      }
                      setNuevoPasoCorp('');
                      mostrarToast('✨ Paso corporal añadido');
                    }}
                    className="px-4 py-2.5 bg-violet-500 text-white font-black rounded-xl shadow-sm"
                  >
                    +
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* 2.3 ✨ TONO & TEXTURA (OBJETIVOS) */}
          {subPiel === 'objetivos' && (
            <div className={`p-4 rounded-3xl border space-y-4 ${cardBg}`}>
              <h3 className="text-xs font-black uppercase text-violet-500">✨ Objetivos de Piel Saludable</h3>
              <p className={`text-[11px] ${subText}`}>Enfocado en salud, textura y uniformidad natural de tu tono:</p>

              <div className="flex flex-wrap gap-2 pt-1 text-xs">
                {[
                  'Uniformar el tono',
                  'Mejorar textura',
                  'Mantener hidratación',
                  'Mejorar apariencia de manchas',
                  'Recuperar la piel después del sol',
                  'Mantener protección solar'
                ].map(obj => {
                  const activo = objetivosPiel.includes(obj);
                  return (
                    <button
                      key={obj}
                      type="button"
                      onClick={() => {
                        if (activo) setObjetivosPiel(objetivosPiel.filter(x => x !== obj));
                        else setObjetivosPiel([...objetivosPiel, obj]);
                      }}
                      className={`px-3.5 py-2.5 rounded-xl border font-bold transition shadow-sm ${activo ? 'bg-violet-500 text-white border-violet-500' : subCardBg}`}
                    >
                      {activo ? '☑ ' : '☐ '} {obj}
                    </button>
                  );
                })}
              </div>

              <div className="flex gap-2 pt-3 border-t border-violet-100 dark:border-zinc-800 text-xs">
                <input
                  type="text"
                  placeholder="Agregar objetivo personalizado..."
                  value={nuevoObjPiel}
                  onChange={e => setNuevoObjPiel(e.target.value)}
                  className={`flex-1 p-3 rounded-xl border outline-none ${inputBg}`}
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!nuevoObjPiel.trim()) return;
                    setObjetivosPiel([...objetivosPiel, nuevoObjPiel.trim()]);
                    setNuevoObjPiel('');
                    mostrarToast('✨ Objetivo añadido');
                  }}
                  className="px-4 py-2.5 bg-violet-500 text-white font-black rounded-xl shadow-sm"
                >
                  +
                </button>
              </div>
            </div>
          )}

          {/* 2.4 🧴 MIS PRODUCTOS DE PIEL */}
          {subPiel === 'productos' && (
            <div className={`p-4 rounded-3xl border space-y-4 ${cardBg}`}>
              <h3 className="text-xs font-black uppercase text-violet-500">🧴 Inventario de Productos de Piel ({productosSkincare.length})</h3>
              
              <div className="space-y-2.5 text-xs">
                {productosSkincare.length === 0 ? (
                  <p className={`text-[11px] italic ${subText}`}>No tienes productos de piel registrados aún.</p>
                ) : (
                  productosSkincare.map(prod => (
                    <div key={prod.id} className={`flex justify-between items-center p-3.5 rounded-2xl border shadow-sm ${subCardBg}`}>
                      <div className="flex items-center gap-3">
                        {prod.imagen && (
                          <img 
                            src={prod.imagen} 
                            alt="" 
                            className="w-12 h-12 rounded-xl object-cover border cursor-pointer hover:opacity-90 transition shadow-sm" 
                            onClick={() => setImagenAmpliada(prod.imagen!)}
                            title="Ver imagen completa"
                          />
                        )}
                        <div>
                          <span className="font-bold block text-sm"><b>{prod.categoria}</b> · {prod.nombre}</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button type="button" onClick={() => setProdSkinEditando({ id: prod.id!, categoria: prod.categoria, nombre: prod.nombre, imagen: prod.imagen })} className="px-2 py-1 bg-violet-500/20 text-violet-500 dark:text-violet-300 rounded-lg text-[10px] font-bold">Editar ✏️</button>
                        <button type="button" onClick={() => eliminarProducto(prod.id)} className="px-2.5 py-1 text-zinc-400 hover:text-rose-500 font-bold">✕</button>
                      </div>
                    </div>
                  ))
                )}
              </div>

              {prodSkinEditando && (
                <div className="fixed inset-0 z-[99999] bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 animate-fadeIn">
                  <div className={`max-w-sm w-full p-6 rounded-3xl border shadow-2xl space-y-4 ${cardBg}`}>
                    <div className="flex justify-between items-center">
                      <h3 className="text-sm font-black text-violet-500">✏️ Editar Producto de Piel</h3>
                      <button type="button" onClick={() => setProdSkinEditando(null)} className="text-zinc-400 hover:text-rose-500 font-bold">✕</button>
                    </div>
                    <div className="space-y-3 text-xs">
                      <div>
                        <label className="font-bold block mb-1">Nombre:</label>
                        <input type="text" value={prodSkinEditando.nombre} onChange={e => setProdSkinEditando({ ...prodSkinEditando, nombre: e.target.value })} className={`w-full p-3 rounded-xl border outline-none ${inputBg}`} />
                      </div>
                      <div>
                        <label className="font-bold block mb-1">Categoría:</label>
                        <select value={prodSkinEditando.categoria} onChange={e => setProdSkinEditando({ ...prodSkinEditando, categoria: e.target.value })} className={`w-full p-3 rounded-xl border outline-none ${inputBg}`}>
                          <option value="Facial">Facial</option>
                          <option value="Corporal">Corporal</option>
                          <option value="Protección solar">Protección solar</option>
                          <option value="Limpieza">Limpieza</option>
                          <option value="Exfoliación">Exfoliación</option>
                          <option value="Hidratación">Hidratación</option>
                          <option value="Tratamiento">Tratamiento</option>
                          <option value="Otros">Otros</option>
                        </select>
                      </div>
                      
                      <label className="w-full h-20 rounded-2xl border-2 border-dashed border-violet-300 flex items-center justify-center cursor-pointer overflow-hidden text-xs text-violet-500 font-bold bg-violet-50/20">
                        {prodSkinEditando.imagen ? <img src={prodSkinEditando.imagen} alt="" className="w-full h-full object-cover" /> : '📷 Cambiar foto'}
                        <input type="file" accept="image/*" onChange={async e => { const f = e.target.files?.[0]; if (f) { const b64 = await convertirImagenABlob(f); setProdSkinEditando({ ...prodSkinEditando, imagen: b64 }); } }} className="hidden" />
                      </label>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        await db.productosEstilo.update(prodSkinEditando.id, { nombre: prodSkinEditando.nombre, categoria: prodSkinEditando.categoria, imagen: prodSkinEditando.imagen });
                        setProdSkinEditando(null);
                        mostrarToast('✨ Producto de piel actualizado');
                      }}
                      className="w-full py-3.5 bg-violet-500 text-white rounded-2xl text-xs font-black shadow-md"
                    >
                      Guardar cambios 💖
                    </button>
                  </div>
                </div>
              )}

              <div className="space-y-2.5 pt-3 border-t border-violet-100 dark:border-zinc-800 text-xs">
                <select value={nuevaCatProd} onChange={e => setNuevaCatProd(e.target.value)} className={`w-full p-3 rounded-xl border outline-none ${inputBg}`}>
                  <option value="Facial">🩷 Facial</option>
                  <option value="Corporal">🤍 Corporal</option>
                  <option value="Protección solar">☀️ Protección solar</option>
                  <option value="Limpieza">🧼 Limpieza</option>
                  <option value="Exfoliación">✨ Exfoliación</option>
                  <option value="Hidratación">💧 Hidratación</option>
                  <option value="Tratamiento">🧪 Tratamiento</option>
                  <option value="Otros">🧴 Otros</option>
                </select>
                <input type="text" placeholder="Nombre del producto..." value={nuevoNombreProd} onChange={e => setNuevoNombreProd(e.target.value)} className={`w-full p-3 rounded-xl border outline-none ${inputBg}`} />
                
                <label className="w-full h-20 rounded-2xl border-2 border-dashed border-violet-300 flex items-center justify-center cursor-pointer overflow-hidden text-xs text-violet-500 font-bold bg-violet-50/20 shadow-sm">
                  {prodSkincareImg ? <img src={prodSkincareImg} alt="" className="w-full h-full object-cover" /> : '📷 Foto del producto (Opcional)'}
                  <input type="file" accept="image/*" onChange={async e => { const f = e.target.files?.[0]; if (f) { const b64 = await convertirImagenABlob(f); setProdSkincareImg(b64); } }} className="hidden" />
                </label>

                <button
                  type="button"
                  onClick={async () => {
                    if (!nuevoNombreProd.trim()) return;
                    await db.productosEstilo.add({ 
                      area: 'skincare', 
                      categoria: nuevaCatProd, 
                      nombre: nuevoNombreProd.trim(), 
                      imagen: prodSkincareImg,
                      creadoEn: Date.now() 
                    });
                    setNuevoNombreProd(''); setProdSkincareImg(undefined);
                    sound.playPorNombre('chime_floral');
                    mostrarToast('✨ Producto de piel guardado');
                  }}
                  className="w-full py-3.5 bg-violet-500 text-white rounded-2xl text-xs font-black shadow-md"
                >
                  + Agregar producto de piel
                </button>
              </div>
            </div>
          )}

          {/* 2.5 🧪 EXPERIMENTOS TIKTOK */}
          {subPiel === 'experimentos' && (
            <div className={`p-4 rounded-3xl border space-y-4 ${cardBg}`}>
              <h3 className="text-xs font-black uppercase text-violet-500">🧪 Experimentos de Piel (TikTok / IG)</h3>
              <p className={`text-[11px] ${subText}`}>Prueba rutinas corporales o tips controlando su duración y resultado:</p>

              <div className="space-y-3 text-xs pt-1">
                <input type="text" placeholder="Título del experimento (Ej. Rutina corporal textura)..." value={expTitulo} onChange={e => setExpTitulo(e.target.value)} className={`w-full p-3 rounded-xl border outline-none ${inputBg}`} />
                <input type="text" placeholder="Productos involucrados..." value={expProductos} onChange={e => setExpProductos(e.target.value)} className={`w-full p-3 rounded-xl border outline-none ${inputBg}`} />
                <div className="grid grid-cols-2 gap-2">
                  <input type="text" placeholder="Duración (ej. 3 semanas)..." value={expSemanas} onChange={e => setExpSemanas(e.target.value)} className={`p-3 rounded-xl border outline-none ${inputBg}`} />
                  <select value={expEstado} onChange={e => setExpEstado(e.target.value as ExperimentoPiel['estado'])} className={`p-3 rounded-xl border outline-none ${inputBg}`}>
                    <option value="Quiero probar">Quiero probar ⏳</option>
                    <option value="Probando">Probando 🧪</option>
                    <option value="Me funcionó">Me funcionó ⭐</option>
                    <option value="No me funcionó">No me funcionó ❌</option>
                  </select>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    if (!expTitulo.trim()) return;
                    const nuevoExp = { id: Date.now(), titulo: expTitulo.trim(), productos: expProductos.trim(), semanas: expSemanas, estado: expEstado };
                    const actual = [...experimentosPiel, nuevoExp];
                    setExperimentosPiel(actual);
                    setExpTitulo(''); setExpProductos('');
                    mostrarToast('🧪 Experimento guardado');
                  }}
                  className="w-full py-3 bg-violet-500 text-white rounded-xl font-black shadow-md"
                >
                  + Guardar experimento
                </button>
              </div>

              <div className="space-y-2.5 pt-3 border-t border-violet-100 dark:border-zinc-800 text-xs">
                {experimentosPiel.length === 0 ? (
                  <p className={`text-[11px] italic ${subText}`}>No hay experimentos registrados aún.</p>
                ) : (
                  experimentosPiel.map((exp) => (
                    <div key={exp.id} className={`p-3.5 rounded-2xl border space-y-1.5 shadow-sm ${subCardBg}`}>
                      <div className="flex justify-between items-center font-bold">
                        <span>🧪 {exp.titulo}</span>
                        <button type="button" onClick={() => setExperimentosPiel(experimentosPiel.filter(x => x.id !== exp.id))} className="text-zinc-400 hover:text-rose-500">✕</button>
                      </div>
                      <p className={subText}>🧴 Productos: {exp.productos || 'N/A'} · ⏳ {exp.semanas}</p>
                      <span className="inline-block px-2.5 py-0.5 rounded-full bg-violet-500/10 text-violet-500 dark:text-violet-300 font-bold text-[10px]">
                        {exp.estado}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* 2.6 📸 EVOLUCIÓN PIEL */}
          {subPiel === 'evolucion' && (
            <div className={`p-4 rounded-3xl border space-y-4 ${cardBg}`}>
              <h3 className="text-xs font-black uppercase text-violet-500">📸 Mi Evolución de Piel por Zonas</h3>
              <p className={`text-[11px] ${subText}`}>Compara tus avances fotográficos en rostro o cuerpo durante los 8 meses.</p>

              <div className="space-y-3 text-xs">
                <div>
                  <label className="font-bold block mb-1">Zona evaluada:</label>
                  <select value={evoluPielZona} onChange={e => setEvoluPielZona(e.target.value)} className={`w-full p-3 rounded-xl border outline-none ${inputBg}`}>
                    <optgroup label="Rostro">
                      <option value="Rostro - Frente">Frente</option>
                      <option value="Rostro - Mejillas">Mejillas</option>
                      <option value="Rostro - Mentón">Mentón</option>
                      <option value="Rostro - General">Rostro General</option>
                    </optgroup>
                    <optgroup label="Cuerpo">
                      <option value="Cuerpo - Brazos">Brazos</option>
                      <option value="Cuerpo - Piernas">Piernas</option>
                      <option value="Cuerpo - Manos">Manos</option>
                      <option value="Cuerpo - Escote">Escote</option>
                      <option value="Cuerpo - Espalda">Espalda</option>
                      <option value="Cuerpo - General">Cuerpo General</option>
                    </optgroup>
                  </select>
                </div>

                <input type="text" placeholder="Nota o reflexión de la foto..." value={evoluPielNota} onChange={e => setEvoluPielNota(e.target.value)} className={`w-full p-3 rounded-xl border outline-none ${inputBg}`} />

                <label className="w-full h-24 rounded-2xl border-2 border-dashed border-violet-300 flex items-center justify-center cursor-pointer overflow-hidden text-xs text-violet-500 font-bold bg-violet-50/20 shadow-sm">
                  {evoluPielFoto ? <img src={evoluPielFoto} alt="" className="w-full h-full object-cover" /> : '📷 Subir fotografía de evolución de piel'}
                  <input type="file" accept="image/*" onChange={async e => { const f = e.target.files?.[0]; if (f) { const b64 = await convertirImagenABlob(f); setEvoluPielFoto(b64); } }} className="hidden" />
                </label>

                <button
                  type="button"
                  onClick={async () => {
                    await db.evolucionRegistros.add({
                      fecha: hoyISO,
                      categoria: 'piel',
                      nota: `[${evoluPielZona}] ${evoluPielNota.trim()}`,
                      imagen: evoluPielFoto,
                      timestamp: Date.now()
                    });
                    setEvoluPielNota(''); setEvoluPielFoto(undefined);
                    sound.playPorNombre('chime_floral');
                    mostrarToast('📸 Evolución de piel guardada');
                  }}
                  className="w-full py-3.5 bg-violet-500 text-white rounded-2xl font-black shadow-md"
                >
                  Guardar registro de hoy ✨
                </button>
              </div>

              <div className="space-y-3 pt-3 border-t border-violet-100 dark:border-zinc-800">
                <h4 className="text-xs font-black uppercase text-violet-500">⏳ Historial de Evolución de Piel ({registrosEvolucionPiel.length})</h4>
                {registrosEvolucionPiel.map(ev => (
                  <div key={ev.id} className={`p-3.5 rounded-2xl border space-y-2 shadow-sm ${subCardBg}`}>
                    <div className="flex justify-between items-center text-[10px] font-bold text-violet-500">
                      <span>📅 {formatearFecha(ev.fecha)}</span>
                      <button type="button" onClick={() => db.evolucionRegistros.delete(ev.id!)} className="px-2 py-1 text-zinc-400 hover:text-rose-500">✕</button>
                    </div>
                    {ev.imagen && (
                      <img 
                        src={ev.imagen} 
                        alt="" 
                        className="w-full h-52 rounded-2xl object-cover cursor-pointer hover:opacity-95 transition shadow-sm border" 
                        onClick={() => setImagenAmpliada(ev.imagen!)}
                        title="Ver imagen completa"
                      />
                    )}
                    {ev.nota && <p className={`text-xs whitespace-pre-line ${subText}`}>{ev.nota}</p>}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 2.7 📝 NOTAS & DERMATÓLOGA (CORREGIDO EL BUG DE ONCHANGE) */}
          {subPiel === 'notas' && (
            <div className={`p-4 rounded-3xl border space-y-4 ${cardBg}`}>
              <div className="space-y-2">
                <h3 className="text-xs font-black uppercase text-violet-500">👩🏻‍⚕️ Notas y Preguntas para mi Dermatóloga</h3>
                <p className={`text-[11px] ${subText}`}>Apunta aquí cualquier reacción o duda para tu próxima cita médica:</p>
                <textarea
                  value={notaDermo}
                  onChange={e => setNotaDermo(e.target.value)}
                  placeholder="Ej. Noté ligera sensibilidad al usar el adapaleno los martes..."
                  className={`w-full p-3.5 rounded-2xl border text-xs outline-none resize-none h-32 ${inputBg}`}
                />
              </div>

              <div className="space-y-2 pt-3 border-t border-violet-100 dark:border-zinc-800">
                <h3 className="text-xs font-black uppercase text-violet-500">📝 Diario de Observación de Piel</h3>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div>
                    <label className="font-bold block mb-1">Sensibilidad hoy:</label>
                    <select value={diarioPielSensibilidad} onChange={e => setDiarioPielSensibilidad(e.target.value)} className={`w-full p-2.5 rounded-xl border outline-none ${inputBg}`}>
                      <option value="Normal">Normal</option>
                      <option value="Sensible">Sensible</option>
                      <option value="Irritada">Irritada</option>
                      <option value="Seca">Seca</option>
                    </select>
                  </div>
                </div>
                <textarea
                  value={diarioPielNota}
                  onChange={e => setDiarioPielNota(e.target.value)}
                  placeholder="Observaciones libres sobre textura, brillo o tono..."
                  className={`w-full p-3 rounded-xl border text-xs outline-none resize-none h-20 ${inputBg}`}
                />
                <button
                  type="button"
                  onClick={async () => {
                    if (!diarioPielNota.trim()) return;
                    await registrarActividad('skincare', 'otro', `📝 Observación de piel (${diarioPielSensibilidad})`, diarioPielNota.trim());
                    setDiarioPielNota('');
                    mostrarToast('✨ Nota guardada en tu bitácora');
                  }}
                  className="w-full py-3 bg-violet-500 text-white rounded-xl text-xs font-black shadow-md"
                >
                  Guardar nota en bitácora 💖
                </button>
              </div>
            </div>
          )}

          {/* 2.8 📊 PROGRESO Y CONSTANCIA */}
          {subPiel === 'progreso' && (
            <div className={`p-4 rounded-3xl border space-y-4 ${cardBg}`}>
              <h3 className="text-xs font-black uppercase text-violet-500">📊 Resumen de Constancia (Piel)</h3>
              <p className={`text-[11px] ${subText}`}>Tus estadísticas y hábitos de cuidado clínico y corporal:</p>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className={`p-3.5 rounded-2xl border space-y-1 shadow-sm ${subCardBg}`}>
                  <span className={`text-[10px] uppercase font-bold ${subText}`}>☀️ Protector Solar</span>
                  <p className="text-base font-black text-amber-500">{reaplicacionesSolHoy.length} aplicaciones hoy</p>
                </div>
                <div className={`p-3.5 rounded-2xl border space-y-1 shadow-sm ${subCardBg}`}>
                  <span className={`text-[10px] uppercase font-bold ${subText}`}>🧴 Productos de Piel</span>
                  <p className="text-base font-black text-violet-500">{productosSkincare.length} registrados</p>
                </div>
                <div className={`p-3.5 rounded-2xl border space-y-1 shadow-sm ${subCardBg}`}>
                  <span className={`text-[10px] uppercase font-bold ${subText}`}>✨ Objetivos Activos</span>
                  <p className="text-base font-black text-violet-500">{objetivosPiel.length} metas</p>
                </div>
                <div className={`p-3.5 rounded-2xl border space-y-1 shadow-sm ${subCardBg}`}>
                  <span className={`text-[10px] uppercase font-bold ${subText}`}>📸 Fotos de Evolución</span>
                  <p className="text-base font-black text-emerald-500">{registrosEvolucionPiel.length} registros</p>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ========================================== */}
      {/* 3. SECCIÓN CABELLO PRO                     */}
      {/* ========================================== */}
      {seccion === 'cabello' && (
        <div className="space-y-4 animate-fadeIn">
          <div className={`p-4 rounded-3xl border shadow-sm flex items-center justify-between ${cardBg}`}>
            <button onClick={() => setSeccion('hub')} className="px-3.5 py-2 rounded-xl bg-violet-500/10 text-xs font-black text-violet-500 dark:text-violet-300 shadow-sm">‹ Volver</button>
            <span className="text-xs font-black uppercase tracking-wider text-violet-500">💇🏻‍♀️ Cabello Pro</span>
            <span className="w-6" />
          </div>

          <div className="flex overflow-x-auto gap-2 bg-violet-500/10 p-2 rounded-2xl text-xs font-bold scrollbar-none">
            {[
              { id: 'ficha' as SubCabelloTab, label: '🌷 Ficha & Metas' },
              { id: 'semana' as SubCabelloTab, label: '📅 Plan 7 Días' },
              { id: 'rutinas' as SubCabelloTab, label: '🚿 Rutinas' },
              { id: 'productos' as SubCabelloTab, label: '🧴 Productos' },
              { id: 'extras' as SubCabelloTab, label: '✨ Extras' },
              { id: 'evolucion' as SubCabelloTab, label: '📸 Evolución' },
              { id: 'ia' as SubCabelloTab, label: '🤖 IA Asistente' },
            ].map(tab => (
              <button
                key={tab.id}
                type="button"
                onClick={() => { sound.playClick(); setSubCabello(tab.id); }}
                className={`px-4 py-2.5 rounded-xl whitespace-nowrap transition-all shadow-sm ${subCabello === tab.id ? 'bg-violet-500 text-white font-black shadow-md' : 'text-violet-500 dark:text-violet-300 hover:bg-violet-500/20'}`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {subCabello === 'ficha' && (
            <div className={`p-4 rounded-3xl border space-y-4 ${cardBg}`}>
              <h3 className="text-xs font-black uppercase text-violet-500 dark:text-violet-400">🌷 Diagnóstico & Objetivos de Cabello</h3>
              <p className={`text-[11px] ${subText}`}>Tus características clave y metas personales para estos 8 meses.</p>

              <div className="space-y-3 text-xs">
                <div>
                  <label className="font-bold block mb-1">Textura:</label>
                  <div className="grid grid-cols-3 gap-2">
                    {['Liso', 'Ondulado', 'Rizado'].map(t => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => setTexturaCabello(t)}
                        className={`py-2.5 rounded-xl border font-bold transition shadow-sm ${texturaCabello === t ? 'bg-violet-500 text-white border-violet-600' : subCardBg}`}
                      >
                        {t}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="font-bold block mb-1">Largo:</label>
                  <div className="grid grid-cols-3 gap-2">
                    {['Corto', 'Medio', 'Largo'].map(l => (
                      <button
                        key={l}
                        type="button"
                        onClick={() => setLargoCabello(l)}
                        className={`py-2.5 rounded-xl border font-bold transition shadow-sm ${largoCabello === l ? 'bg-violet-500 text-white border-violet-600' : subCardBg}`}
                      >
                        {l}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 pt-1">
                  <div>
                    <label className="font-bold block mb-1">Porosidad:</label>
                    <select value={porosidadCabello} onChange={e => setPorosidadCabello(e.target.value)} className={`w-full p-2.5 rounded-xl border text-xs outline-none ${inputBg}`}>
                      <option value="Baja">Baja</option>
                      <option value="Media">Media</option>
                      <option value="Alta">Alta</option>
                    </select>
                  </div>
                  <div>
                    <label className="font-bold block mb-1">Estado de puntas:</label>
                    <select value={estadoPuntas} onChange={e => setEstadoPuntas(e.target.value)} className={`w-full p-2.5 rounded-xl border text-xs outline-none ${inputBg}`}>
                      <option value="Sanas">Sanas</option>
                      <option value="Abiertas">Abiertas</option>
                      <option value="Secas">Secas</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="font-bold block mb-1">Cuero cabelludo:</label>
                    <select value={cueroCabelludo} onChange={e => setCueroCabelludo(e.target.value)} className={`w-full p-2.5 rounded-xl border text-xs outline-none ${inputBg}`}>
                      <option value="Normal">Normal</option>
                      <option value="Graso">Graso</option>
                      <option value="Seco">Seco</option>
                    </select>
                  </div>
                  <div>
                    <label className="font-bold block mb-1">Cuidado nocturno:</label>
                    <input type="text" value={cuidadoNocturno} onChange={e => setCuidadoNocturno(e.target.value)} className={`w-full p-2.5 rounded-xl border text-xs outline-none ${inputBg}`} placeholder="Ej. Piña + funda satén" />
                  </div>
                </div>

                <div>
                  <label className="font-bold block mb-1">🎯 Mis Objetivos Capilares:</label>
                  <div className="flex flex-wrap gap-2 pt-1">
                    {['Reducir frizz', 'Tener más definición', 'Recuperar hidratación', 'Brillo intenso', 'Cuidar puntas', 'Dejarlo crecer'].map(obj => {
                      const activo = objetivosCabello.includes(obj);
                      return (
                        <button
                          key={obj}
                          type="button"
                          onClick={() => {
                            if (activo) setObjetivosCabello(objetivosCabello.filter(x => x !== obj));
                            else setObjetivosCabello([...objetivosCabello, obj]);
                          }}
                          className={`px-3.5 py-2 rounded-xl border text-xs font-bold transition shadow-sm ${activo ? 'bg-violet-500 text-white border-violet-500' : subCardBg}`}
                        >
                          {activo ? '☑' : '☐'} {obj}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          )}

          {subCabello === 'semana' && (
            <div className="space-y-4">
              {pendientesFlexiblesCabello.length > 0 && (
                <div className={`p-4 rounded-3xl border space-y-2 shadow-sm ${tema === 'light' ? 'bg-violet-50 border-violet-200 text-zinc-900' : 'bg-violet-950/40 border-violet-500/30 text-white'}`}>
                  <h4 className="text-xs font-black uppercase text-violet-500 dark:text-violet-400">✨ Pendientes flexibles para hoy</h4>
                  <p className={`text-[10px] ${subText}`}>Actividades programadas que aún no marcas como hechas:</p>
                  <div className="space-y-1.5 pt-1">
                    {pendientesFlexiblesCabello.map(item => (
                      <div key={item.id} className={`flex justify-between items-center p-3 rounded-2xl border shadow-sm ${subCardBg}`}>
                        <span className="font-bold text-xs">💇🏻‍♀️ {item.tituloActividad} <span className="text-[10px] opacity-70">({formatearFecha(item.fechaISO)})</span></span>
                        <button
                          type="button"
                          onClick={() => setPlanItemEval({ id: item.id!, titulo: item.tituloActividad })}
                          className="px-3.5 py-1.5 bg-violet-500 text-white rounded-xl text-[10px] font-bold shadow-sm"
                        >
                          Completar ✓
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className={`p-4 rounded-3xl border space-y-3 ${cardBg}`}>
                <div className="flex justify-between items-center">
                  <div>
                    <h3 className="text-xs font-black uppercase text-violet-500 dark:text-violet-400">📅 Planificador Semanal (Lunes a Domingo)</h3>
                    <p className={`text-[10px] ${subText}`}>Elige qué rutina, receta o idea de TikTok usar cada día.</p>
                  </div>
                </div>

                <div className="space-y-2 pt-1 text-xs">
                  {diasSemanaPlan.map(dia => {
                    const planDia = planCabelloDb.filter(p => p.fechaISO === dia.fechaIso);
                    const ideasCabello = bibliotecaGlobal.filter(b => b.area === 'cabello' || b.area === 'general');
                    const esHoy = dia.fechaIso === hoyISO;

                    return (
                      <div key={dia.fechaIso} className={`p-3.5 rounded-2xl border space-y-2.5 ${esHoy ? 'border-2 border-violet-500 bg-violet-50/70 dark:bg-violet-950/30' : subCardBg}`}>
                        <div className="flex justify-between items-center font-bold text-violet-700 dark:text-violet-300">
                          <span>🗓️ {dia.nombreDia} ({dia.etiqueta}) {esHoy && <span className="text-[9px] bg-violet-500 text-white px-2.5 py-0.5 rounded-full ml-1">Hoy</span>}</span>
                          <select
                            onChange={async (e) => {
                              const val = e.target.value;
                              if (!val) return;
                              await db.planCabello.add({
                                fechaISO: dia.fechaIso,
                                diaSemana: dia.nombreDia,
                                tituloActividad: val,
                                tipo: 'rutina',
                                completado: false
                              });
                              mostrarToast(`✨ Asignado a ${dia.nombreDia}`);
                            }}
                            className={`p-2 rounded-xl border text-xs outline-none max-w-[150px] truncate font-semibold shadow-sm ${tema === 'light' ? 'bg-white border-violet-200 text-zinc-900' : 'bg-zinc-900 border-zinc-700 text-white'}`}
                            defaultValue=""
                          >
                            <option value="" disabled>+ Planificar...</option>
                            <optgroup label="🚿 Mis Rutinas">
                              {rutinasCabelloDb.map(r => <option key={r.id} value={r.nombre}>{r.nombre}</option>)}
                            </optgroup>
                            <optgroup label="🍃 Recetas Caseras">
                              {recetasCabelloDb.map(rc => <option key={rc.id} value={rc.nombre}>{rc.nombre}</option>)}
                            </optgroup>
                            <optgroup label="💡 Ideas TikTok / IG">
                              {ideasCabello.map(b => <option key={b.id} value={b.titulo}>💡 {b.titulo} ({b.fuente})</option>)}
                            </optgroup>
                          </select>
                        </div>

                        {planDia.length === 0 ? (
                          <p className={`text-[10px] italic ${subText}`}>Sin actividades este día</p>
                        ) : (
                          <div className="space-y-2">
                            {planDia.map(p => {
                              const rutinaMatch = rutinasCabelloDb.find(r => r.nombre === p.tituloActividad);
                              return (
                                <div key={p.id} className={`p-3 rounded-2xl border space-y-2 shadow-sm ${tema === 'light' ? 'bg-white border-violet-100 text-zinc-900' : 'bg-zinc-900 border-zinc-800 text-white'}`}>
                                  <div className="flex justify-between items-center">
                                    <span className={p.completado ? 'line-through opacity-70 font-semibold text-xs' : 'font-bold text-xs'}>
                                      💇🏻‍♀️ {p.tituloActividad}
                                    </span>
                                    <div className="flex items-center gap-2">
                                      <span className={`text-[10px] font-black px-2 py-0.5 rounded-full ${p.completado ? 'bg-emerald-500/10 text-emerald-600' : 'bg-amber-500/10 text-amber-600'}`}>
                                        {p.completado ? 'Completado' : 'Pendiente'}
                                      </span>
                                      <button type="button" onClick={() => db.planCabello.delete(p.id!)} className="px-2 py-1 text-zinc-400 hover:text-rose-500 text-xs font-bold">✕</button>
                                    </div>
                                  </div>

                                  {rutinaMatch && rutinaMatch.pasos && rutinaMatch.pasos.length > 0 && (
                                    <div className="text-[11px] pl-2 border-l-2 border-violet-400/40 space-y-0.5 opacity-80">
                                      <p className="font-semibold text-violet-500 dark:text-violet-400">Pasos:</p>
                                      <ul className="list-disc pl-4 space-y-0.5">
                                        {rutinaMatch.pasos.map((paso: string, idx: number) => (
                                          <li key={idx}>{paso}</li>
                                        ))}
                                      </ul>
                                    </div>
                                  )}

                                  {!p.completado && (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        if (rutinaMatch) {
                                          setRutinaActivaEjecucion({ id: p.id!, nombre: rutinaMatch.nombre, pasos: rutinaMatch.pasos });
                                          setPasosEjecutadosMap({});
                                        } else {
                                          setPlanItemEval({ id: p.id!, titulo: p.tituloActividad });
                                        }
                                      }}
                                      className="w-full py-2 bg-violet-500 text-white rounded-xl text-[11px] font-black shadow-sm"
                                    >
                                      ▶ Comenzar / Registrar detalles
                                    </button>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {planItemEval && (
            <div className="fixed inset-0 z-[99999] bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 animate-fadeIn">
              <div className={`max-w-sm w-full p-6 rounded-3xl border shadow-2xl space-y-4 ${cardBg}`}>
                <div className="flex justify-between items-center">
                  <h3 className="text-sm font-black text-violet-500 dark:text-violet-400">✨ Detalles de: {planItemEval.titulo}</h3>
                  <button type="button" onClick={() => setPlanItemEval(null)} className="text-zinc-400 hover:text-rose-500 font-bold">✕</button>
                </div>
                <p className={`text-[11px] ${subText}`}>¿Cómo te fue con esta rutina o tratamiento? Agrega notas o detalles:</p>
                <textarea
                  placeholder="Ej. Me puse mascarilla y dejé actuar 20 min, mi cabello quedó súper suave..."
                  value={planNotaEval}
                  onChange={e => setPlanNotaEval(e.target.value)}
                  className={`w-full p-3.5 rounded-2xl border text-xs outline-none resize-none h-24 ${inputBg}`}
                />
                <button
                  type="button"
                  onClick={async () => {
                    await db.planCabello.update(planItemEval.id, { completado: true });
                    await registrarActividad('cabello', 'tratamiento', `💇🏻‍♀️ ${planItemEval.titulo}`, planNotaEval.trim() || undefined);
                    setPlanItemEval(null);
                    setPlanNotaEval('');
                    mostrarToast('🎉 ¡Registrado con éxito!');
                  }}
                  className="w-full py-3.5 bg-violet-500 text-white rounded-2xl text-xs font-black shadow-md"
                >
                  Guardar y completar 💖
                </button>
              </div>
            </div>
          )}

          {rutinaActivaEjecucion && (
            <div className="fixed inset-0 z-[99999] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 animate-fadeIn">
              <div className={`max-w-sm w-full p-6 rounded-3xl border shadow-2xl space-y-4 ${cardBg}`}>
                <div className="flex justify-between items-center">
                  <h3 className="text-sm font-black text-violet-500 dark:text-violet-400">▶ Ejecutando: {rutinaActivaEjecucion.nombre}</h3>
                  <button type="button" onClick={() => setRutinaActivaEjecucion(null)} className="px-2 py-1 text-zinc-400 hover:text-rose-500 font-bold">✕</button>
                </div>
                <p className={`text-[11px] ${subText}`}>Marca cada paso conforme lo vayas realizando:</p>

                <div className="space-y-2 text-xs max-h-60 overflow-y-auto pr-1">
                  {rutinaActivaEjecucion.pasos.map((paso: string, idx: number) => {
                    const hecho = pasosEjecutadosMap[paso] || false;
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setPasosEjecutadosMap({ ...pasosEjecutadosMap, [paso]: !hecho })}
                        className={`w-full p-3.5 rounded-2xl border text-left flex justify-between items-center transition shadow-sm ${hecho ? 'bg-violet-500/10 border-violet-300 line-through opacity-80' : subCardBg}`}
                      >
                        <span className="font-semibold">{idx + 1}. {paso}</span>
                        <span className="font-bold">{hecho ? '✓ Hecho' : '○ Pendiente'}</span>
                      </button>
                    );
                  })}
                </div>

                <button
                  type="button"
                  onClick={() => setMostrarModalEval(true)}
                  className="w-full py-3.5 bg-violet-500 text-white rounded-2xl text-xs font-black shadow-md"
                >
                  ✅ Rutina Completada
                </button>
              </div>
            </div>
          )}

          {mostrarModalEval && (
            <div className="fixed inset-0 z-[99999] bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 animate-fadeIn">
              <div className={`max-w-sm w-full p-6 rounded-3xl border shadow-2xl space-y-4 ${cardBg}`}>
                <h3 className="text-sm font-black text-violet-500 dark:text-violet-400">✨ ¿Cómo funcionó tu rutina?</h3>
                <div className="flex justify-center gap-2 text-2xl py-2">
                  {[1, 2, 3, 4, 5].map(star => (
                    <button key={star} type="button" onClick={() => setEstrellasEval(star)} className={star <= estrellasEval ? 'text-amber-400 scale-110' : 'text-zinc-300'}>★</button>
                  ))}
                </div>
                <textarea
                  placeholder="¿Te gustó? ¿Cómo quedó tu cabello?"
                  value={comentarioEval}
                  onChange={e => setComentarioEval(e.target.value)}
                  className={`w-full p-3.5 rounded-2xl border text-xs outline-none resize-none h-20 ${inputBg}`}
                />
                <button
                  type="button"
                  onClick={async () => {
                    if (rutinaActivaEjecucion) {
                      await registrarActividad('cabello', 'rutina', `💇🏻‍♀️ Rutina completada: ${rutinaActivaEjecucion.nombre}`, `Calificación: ${estrellasEval}★ - ${comentarioEval}`);
                    }
                    setRutinaActivaEjecucion(null);
                    setMostrarModalEval(false);
                    setComentarioEval('');
                    mostrarToast('🎉 ¡Evaluación guardada con fecha de hoy!');
                  }}
                  className="w-full py-3.5 bg-violet-500 text-white rounded-2xl text-xs font-black shadow-md"
                >
                  Guardar y finalizar 💖
                </button>
              </div>
            </div>
          )}

          {subCabello === 'rutinas' && (
            <div className="space-y-4">
              <div className={`p-4 rounded-3xl border space-y-3 ${cardBg}`}>
                <h3 className="text-xs font-black uppercase text-violet-500 dark:text-violet-400">🚿 Mis Rutinas Base</h3>
                <div className="space-y-2.5 text-xs">
                  {rutinasCabelloDb.map(rut => (
                    <div key={rut.id} className={`p-4 rounded-2xl border space-y-2 shadow-sm ${subCardBg}`}>
                      <div className="flex justify-between items-center">
                        <div>
                          <span className="font-bold text-sm">{rut.nombre}</span>
                          <span className="block text-[10px] text-violet-500 dark:text-violet-400 font-semibold">{rut.tipo} · 🎯 {rut.objetivo}</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setRutinaEditando({ id: rut.id!, nombre: rut.nombre, tipo: rut.tipo, objetivo: rut.objetivo, pasos: [...rut.pasos] })}
                            className="px-2.5 py-1 bg-violet-500/20 text-violet-700 dark:text-violet-300 rounded-lg text-[10px] font-bold"
                          >
                            Editar ✏️
                          </button>
                          <button type="button" onClick={() => db.rutinasCabello.delete(rut.id!)} className="px-2.5 py-1 text-zinc-400 hover:text-rose-500 font-bold">✕</button>
                        </div>
                      </div>
                      <ul className="list-disc pl-5 space-y-0.5 text-[11px] opacity-90">
                        {rut.pasos.map((p, i) => <li key={i}>{p}</li>)}
                      </ul>
                    </div>
                  ))}
                </div>

                <div className="space-y-2.5 pt-2 border-t border-violet-100 dark:border-zinc-800 text-xs">
                  <input type="text" placeholder="Nombre de rutina..." value={rutinaNombre} onChange={e => setRutinaNombre(e.target.value)} className={`w-full p-3 rounded-xl border outline-none ${inputBg}`} />
                  <div className="grid grid-cols-2 gap-2">
                    <select value={rutinaTipo} onChange={e => setRutinaTipo(e.target.value as RutinaCabelloItem['tipo'])} className={`p-3 rounded-xl border outline-none ${inputBg}`}>
                      <option value="Lavado">Lavado</option>
                      <option value="Definición">Definición</option>
                      <option value="Tratamiento">Tratamiento</option>
                      <option value="Refresh">Refresh</option>
                      <option value="Noche">Noche</option>
                      <option value="Especial">Especial</option>
                    </select>
                    <input type="text" placeholder="Objetivo..." value={rutinaObjetivo} onChange={e => setRutinaObjetivo(e.target.value)} className={`w-full p-3 rounded-xl border outline-none ${inputBg}`} />
                  </div>
                  <div className="space-y-1">
                    <p className="font-bold text-[11px]">Pasos de la rutina:</p>
                    {pasosRutinaCabello.map((paso, idx) => (
                      <div key={idx} className={`flex justify-between items-center p-2 rounded-xl border shadow-sm ${subCardBg}`}>
                        <span>{idx + 1}. {paso}</span>
                        <button type="button" onClick={() => setPasosRutinaCabello(pasosRutinaCabello.filter((_, i) => i !== idx))} className="px-2 py-0.5 text-zinc-400 hover:text-rose-500 text-xs font-bold">✕</button>
                      </div>
                    ))}
                    <div className="flex gap-2 pt-1">
                      <input type="text" placeholder="Añadir paso..." value={nuevoPasoCabello} onChange={e => setNuevoPasoCabello(e.target.value)} className={`flex-1 p-3 rounded-xl border outline-none ${inputBg}`} />
                      <button type="button" onClick={() => { if (!nuevoPasoCabello.trim()) return; setPasosRutinaCabello([...pasosRutinaCabello, nuevoPasoCabello.trim()]); setNuevoPasoCabello(''); }} className="px-4 py-2.5 bg-violet-500 text-white font-bold rounded-xl">+</button>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      if (!rutinaNombre.trim()) return;
                      await db.rutinasCabello.add({ nombre: rutinaNombre.trim(), tipo: rutinaTipo, objetivo: rutinaObjetivo, pasos: pasosRutinaCabello, frecuente: true });
                      setRutinaNombre(''); setPasosRutinaCabello(['Shampoo', 'Acondicionador']);
                      sound.playPorNombre('chime_floral');
                      mostrarToast('🚿 Rutina guardada');
                    }}
                    className="w-full py-3.5 bg-violet-500 text-white rounded-2xl text-xs font-black shadow-md"
                  >
                    + Guardar rutina base
                  </button>
                </div>
              </div>

              {rutinaEditando && (
                <div className="fixed inset-0 z-[99999] bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 animate-fadeIn">
                  <div className={`max-w-sm w-full p-6 rounded-3xl border shadow-2xl space-y-4 ${cardBg} max-h-[90vh] overflow-y-auto`}>
                    <div className="flex justify-between items-center">
                      <h3 className="text-sm font-black text-violet-500 dark:text-violet-400">✏️ Editar Rutina: {rutinaEditando.nombre}</h3>
                      <button type="button" onClick={() => setRutinaEditando(null)} className="text-zinc-400 hover:text-rose-500 font-bold">✕</button>
                    </div>

                    <div className="space-y-3 text-xs">
                      <div>
                        <label className="font-bold block mb-1">Nombre:</label>
                        <input type="text" value={rutinaEditando.nombre} onChange={e => setRutinaEditando({ ...rutinaEditando, nombre: e.target.value })} className={`w-full p-3 rounded-xl border outline-none ${inputBg}`} />
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="font-bold block mb-1">Tipo:</label>
                          <select value={rutinaEditando.tipo} onChange={e => setRutinaEditando({ ...rutinaEditando, tipo: e.target.value as RutinaCabelloItem['tipo'] })} className={`w-full p-3 rounded-xl border outline-none ${inputBg}`}>
                            <option value="Lavado">Lavado</option>
                            <option value="Definición">Definición</option>
                            <option value="Tratamiento">Tratamiento</option>
                            <option value="Refresh">Refresh</option>
                            <option value="Noche">Noche</option>
                            <option value="Especial">Especial</option>
                          </select>
                        </div>
                        <div>
                          <label className="font-bold block mb-1">Objetivo:</label>
                          <input type="text" value={rutinaEditando.objetivo} onChange={e => setRutinaEditando({ ...rutinaEditando, objetivo: e.target.value })} className={`w-full p-3 rounded-xl border outline-none ${inputBg}`} />
                        </div>
                      </div>

                      <div className="space-y-1.5 pt-1">
                        <label className="font-bold block">Pasos de la rutina:</label>
                        {rutinaEditando.pasos.map((paso, idx) => (
                          <div key={idx} className={`flex justify-between items-center p-2.5 rounded-xl border shadow-sm ${subCardBg}`}>
                            <span>{idx + 1}. {paso}</span>
                            <button type="button" onClick={() => setRutinaEditando({ ...rutinaEditando, pasos: rutinaEditando.pasos.filter((_, i) => i !== idx) })} className="px-2 py-0.5 text-zinc-400 hover:text-rose-500 text-xs font-bold">✕</button>
                          </div>
                        ))}
                        <div className="flex gap-2 pt-1">
                          <input type="text" placeholder="Nuevo paso..." value={nuevoPasoEdit} onChange={e => setNuevoPasoEdit(e.target.value)} className={`flex-1 p-3 rounded-xl border outline-none ${inputBg}`} />
                          <button type="button" onClick={() => { if (!nuevoPasoEdit.trim()) return; setRutinaEditando({ ...rutinaEditando, pasos: [...rutinaEditando.pasos, nuevoPasoEdit.trim()] }); setNuevoPasoEdit(''); }} className="px-4 py-2 bg-violet-500 text-white font-bold rounded-xl">+</button>
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={async () => {
                        if (!rutinaEditando.nombre.trim()) return;
                        await db.rutinasCabello.update(rutinaEditando.id, {
                          nombre: rutinaEditando.nombre.trim(),
                          tipo: rutinaEditando.tipo,
                          objetivo: rutinaEditando.objetivo,
                          pasos: rutinaEditando.pasos
                        });
                        setRutinaEditando(null);
                        sound.playPorNombre('chime_floral');
                        mostrarToast('✨ Rutina actualizada con éxito');
                      }}
                      className="w-full py-3.5 bg-violet-500 text-white rounded-2xl text-xs font-black shadow-md"
                    >
                      Guardar cambios 💖
                    </button>
                  </div>
                </div>
              )}

              <div className={`p-4 rounded-3xl border space-y-2.5 ${cardBg}`}>
                <h3 className="text-xs font-black uppercase text-violet-500 dark:text-violet-400">💡 Ideas de TikTok por incorporar</h3>
                <div className="space-y-2 text-xs">
                  {bibliotecaGlobal.filter(b => b.area === 'cabello' || b.area === 'general').length === 0 ? (
                    <p className={`text-[11px] italic ${subText}`}>No hay ideas de cabello guardadas en la Biblioteca Global.</p>
                  ) : (
                    bibliotecaGlobal.filter(b => b.area === 'cabello' || b.area === 'general').map(b => (
                      <div key={b.id} className={`p-3.5 rounded-2xl border flex justify-between items-center shadow-sm ${subCardBg}`}>
                        <span>💡 <b>{b.titulo}</b> <span className="text-[10px] opacity-70">({b.fuente})</span></span>
                        <button
                          type="button"
                          onClick={async () => {
                            await db.rutinasCabello.add({
                              nombre: b.titulo,
                              tipo: 'Especial',
                              objetivo: b.objetivoOTag,
                              pasos: b.notas ? [b.notas] : ['Seguir recomendación de TikTok'],
                              frecuente: false
                            });
                            mostrarToast('✨ ¡Idea incorporada a tus rutinas!');
                          }}
                          className="px-3.5 py-1.5 bg-violet-500 text-white rounded-xl text-[10px] font-bold shadow-sm"
                        >
                          + Incorporar
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}

          {subCabello === 'productos' && (
            <div className={`p-4 rounded-3xl border space-y-3 ${cardBg}`}>
              <h3 className="text-xs font-black uppercase text-violet-500 dark:text-violet-400">🧴 Inventario de Productos ({productosCabello.length})</h3>
              <div className="space-y-2.5 text-xs">
                {productosCabello.map(prod => (
                  <div key={prod.id} className={`flex justify-between items-center p-3.5 rounded-2xl border shadow-sm ${subCardBg}`}>
                    <div className="flex items-center gap-3">
                      {prod.imagen && (
                        <img 
                          src={prod.imagen} 
                          alt="" 
                          className="w-12 h-12 rounded-xl object-cover border cursor-pointer hover:opacity-90 transition shadow-sm" 
                          onClick={() => setImagenAmpliada(prod.imagen!)}
                          title="Ver imagen completa"
                        />
                      )}
                      <div>
                        <span className="font-bold block text-sm"><b>{prod.categoria}</b> · {prod.nombre}</span>
                        {prod.notas && <span className={`text-[11px] ${subText}`}>💡 {prod.notas}</span>}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button type="button" onClick={() => setProdEditando({ id: prod.id!, categoria: prod.categoria, nombre: prod.nombre, notas: prod.notas, imagen: prod.imagen })} className="px-2 py-1 bg-violet-500/20 text-violet-500 dark:text-violet-300 rounded-lg text-[10px] font-bold">Editar ✏️</button>
                      <button type="button" onClick={() => eliminarProducto(prod.id)} className="px-2.5 py-1 text-zinc-400 hover:text-rose-500 font-bold">✕</button>
                    </div>
                  </div>
                ))}
              </div>

              {prodEditando && (
                <div className="fixed inset-0 z-[99999] bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 animate-fadeIn">
                  <div className={`max-w-sm w-full p-6 rounded-3xl border shadow-2xl space-y-4 ${cardBg}`}>
                    <div className="flex justify-between items-center">
                      <h3 className="text-sm font-black text-violet-500">✏️ Editar Producto</h3>
                      <button type="button" onClick={() => setProdEditando(null)} className="text-zinc-400 hover:text-rose-500 font-bold">✕</button>
                    </div>
                    <div className="space-y-3 text-xs">
                      <input type="text" value={prodEditando.nombre} onChange={e => setProdEditando({ ...prodEditando, nombre: e.target.value })} className={`w-full p-3 rounded-xl border outline-none ${inputBg}`} />
                      <input type="text" value={prodEditando.categoria} onChange={e => setProdEditando({ ...prodEditando, categoria: e.target.value })} className={`w-full p-3 rounded-xl border outline-none ${inputBg}`} />
                      <input type="text" value={prodEditando.notas || ''} onChange={e => setProdEditando({ ...prodEditando, notas: e.target.value })} className={`w-full p-3 rounded-xl border outline-none ${inputBg}`} placeholder="Notas..." />
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        await db.productosEstilo.update(prodEditando.id, { nombre: prodEditando.nombre, categoria: prodEditando.categoria, notas: prodEditando.notas });
                        setProdEditando(null);
                        mostrarToast('✨ Producto actualizado');
                      }}
                      className="w-full py-3 bg-violet-500 text-white rounded-xl text-xs font-black shadow-md"
                    >
                      Guardar cambios 💖
                    </button>
                  </div>
                </div>
              )}

              <div className="space-y-2.5 pt-2 border-t border-violet-100 dark:border-zinc-800 text-xs">
                <input type="text" placeholder="Categoría (Shampoo, Acondicionador)..." value={prodCabelloCat} onChange={e => setProdCabelloCat(e.target.value)} className={`w-full p-3 rounded-xl border outline-none ${inputBg}`} />
                <input type="text" placeholder="Nombre del producto..." value={prodCabelloNombre} onChange={e => setProdCabelloNombre(e.target.value)} className={`w-full p-3 rounded-xl border outline-none ${inputBg}`} />
                <input type="text" placeholder="Nota o definición (Ej. Control frizz)..." value={prodCabelloNota} onChange={e => setProdCabelloNota(e.target.value)} className={`w-full p-3 rounded-xl border outline-none ${inputBg}`} />
                
                <div>
                  <label className="font-bold block mb-1">Estatus del producto:</label>
                  <select value={prodCabelloEstado} onChange={e => setProdCabelloEstado(e.target.value as EstadoProductoCabello)} className={`w-full p-3 rounded-xl border outline-none ${inputBg}`}>
                    <option value="⭐ Me funciona">⭐ Me funciona</option>
                    <option value="🤍 Normal">🤍 Normal</option>
                    <option value="❌ No me funciona">❌ No me funciona</option>
                  </select>
                </div>

                <label className="w-full h-20 rounded-2xl border-2 border-dashed border-violet-300 flex items-center justify-center cursor-pointer overflow-hidden text-xs text-violet-500 font-bold bg-violet-50/20 shadow-sm">
                  {prodCabelloImg ? <img src={prodCabelloImg} alt="" className="w-full h-full object-cover" /> : '📷 Foto del producto (Opcional)'}
                  <input type="file" accept="image/*" onChange={async e => { const f = e.target.files?.[0]; if (f) { const b64 = await convertirImagenABlob(f); setProdCabelloImg(b64); } }} className="hidden" />
                </label>

                <button
                  type="button"
                  onClick={async () => {
                    if (!prodCabelloNombre.trim()) return;
                    await db.productosEstilo.add({
                      area: 'cabello',
                      categoria: `${prodCabelloCat} (${prodCabelloEstado})`,
                      nombre: prodCabelloNombre.trim(),
                      notas: prodCabelloNota.trim() || undefined,
                      imagen: prodCabelloImg,
                      creadoEn: Date.now()
                    });
                    setProdCabelloNombre(''); setProdCabelloNota(''); setProdCabelloImg(undefined);
                    sound.playPorNombre('chime_floral');
                    mostrarToast('🧴 Producto guardado con foto');
                  }}
                  className="w-full py-3.5 bg-violet-500 text-white rounded-2xl text-xs font-black shadow-md"
                >
                  + Guardar producto capilar
                </button>
              </div>
            </div>
          )}

          {subCabello === 'extras' && (
            <div className={`p-4 rounded-3xl border space-y-4 ${cardBg}`}>
              <h3 className="text-xs font-black uppercase text-violet-500 dark:text-violet-400">✨ Recetas Caseras ({recetasCabelloDb.length})</h3>
              
              <div className="space-y-3 text-xs">
                {recetasCabelloDb.map(rc => (
                  <div key={rc.id} className={`p-4 rounded-2xl border space-y-2.5 shadow-sm ${subCardBg}`}>
                    <div className="flex justify-between items-center">
                      <span className="font-bold text-sm">🍃 {rc.nombre}</span>
                      <div className="flex items-center gap-1.5">
                        <button type="button" onClick={() => setRecetaEditando({ id: rc.id!, nombre: rc.nombre, objetivo: rc.objetivo, ingredientes: [...rc.ingredientes], preparacion: rc.preparacion, imagen: rc.imagen })} className="px-2.5 py-1 bg-violet-500/20 text-violet-500 dark:text-violet-300 rounded-lg text-[10px] font-bold">Editar ✏️</button>
                        <button type="button" onClick={() => db.recetasCabello.delete(rc.id!)} className="px-2 py-1 text-zinc-400 hover:text-rose-500 font-bold">✕</button>
                      </div>
                    </div>
                    {rc.imagen && (
                      <img 
                        src={rc.imagen} 
                        alt="" 
                        className="w-full h-40 rounded-xl object-cover cursor-pointer hover:opacity-95 transition shadow-sm border" 
                        onClick={() => setImagenAmpliada(rc.imagen!)}
                        title="Ver imagen completa"
                      />
                    )}
                    <p className="text-[10px] text-violet-500 dark:text-violet-400 font-bold">🎯 Objetivo: {rc.objetivo}</p>
                    
                    <div className="space-y-1 pt-1">
                      <p className="font-bold text-[11px]">Ingredientes:</p>
                      <ul className="list-disc pl-5 space-y-0.5 text-[11px] opacity-90">
                        {rc.ingredientes.map((ing, i) => <li key={i}>{ing}</li>)}
                      </ul>
                    </div>

                    <div className="space-y-1 pt-1">
                      <p className="font-bold text-[11px]">Preparación y modo de uso:</p>
                      <p className={`text-[11px] whitespace-pre-line leading-relaxed ${subText}`}>{rc.preparacion}</p>
                    </div>
                  </div>
                ))}
              </div>

              {recetaEditando && (
                <div className="fixed inset-0 z-[99999] bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 animate-fadeIn">
                  <div className={`max-w-sm w-full p-6 rounded-3xl border shadow-2xl space-y-4 ${cardBg} max-h-[90vh] overflow-y-auto`}>
                    <div className="flex justify-between items-center">
                      <h3 className="text-sm font-black text-violet-500">✏️ Editar Receta</h3>
                      <button type="button" onClick={() => setRecetaEditando(null)} className="text-zinc-400 hover:text-rose-500 font-bold">✕</button>
                    </div>
                    <div className="space-y-3 text-xs">
                      <input type="text" value={recetaEditando.nombre} onChange={e => setRecetaEditando({ ...recetaEditando, nombre: e.target.value })} className={`w-full p-3 rounded-xl border outline-none ${inputBg}`} />
                      <input type="text" value={recetaEditando.objetivo} onChange={e => setRecetaEditando({ ...recetaEditando, objetivo: e.target.value })} className={`w-full p-3 rounded-xl border outline-none ${inputBg}`} />
                      <textarea value={recetaEditando.preparacion} onChange={e => setRecetaEditando({ ...recetaEditando, preparacion: e.target.value })} className={`w-full p-3 rounded-xl border outline-none resize-none h-24 ${inputBg}`} />
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        await db.recetasCabello.update(recetaEditando.id, { nombre: recetaEditando.nombre, objetivo: recetaEditando.objetivo, preparacion: recetaEditando.preparacion });
                        setRecetaEditando(null);
                        mostrarToast('✨ Receta actualizada');
                      }}
                      className="w-full py-3 bg-violet-500 text-white rounded-xl text-xs font-black shadow-md"
                    >
                      Guardar cambios 💖
                    </button>
                  </div>
                </div>
              )}

              <div className="space-y-2.5 pt-2 border-t border-violet-100 dark:border-zinc-800 text-xs">
                <input type="text" placeholder="Nombre de mascarilla..." value={recetaNombre} onChange={e => setRecetaNombre(e.target.value)} className={`w-full p-3 rounded-xl border outline-none ${inputBg}`} />
                <input type="text" placeholder="Objetivo..." value={recetaObjetivo} onChange={e => setRecetaObjetivo(e.target.value)} className={`w-full p-3 rounded-xl border outline-none ${inputBg}`} />
                <textarea placeholder="Ingredientes (separados por coma)..." value={recetaIngredientes} onChange={e => setRecetaIngredientes(e.target.value)} className={`w-full p-3 rounded-xl border outline-none resize-none h-20 ${inputBg}`} />
                <textarea placeholder="Preparación detallada..." value={recetaPrep} onChange={e => setRecetaPrep(e.target.value)} className={`w-full p-3 rounded-xl border outline-none resize-none h-24 ${inputBg}`} />
                
                <label className="w-full h-20 rounded-2xl border-2 border-dashed border-violet-300 flex items-center justify-center cursor-pointer overflow-hidden text-xs text-violet-500 font-bold bg-violet-50/20 shadow-sm">
                  {recetaImg ? <img src={recetaImg} alt="" className="w-full h-full object-cover" /> : '📷 Foto de la receta (Opcional)'}
                  <input type="file" accept="image/*" onChange={async e => { const f = e.target.files?.[0]; if (f) { const b64 = await convertirImagenABlob(f); setRecetaImg(b64); } }} className="hidden" />
                </label>

                <button
                  type="button"
                  onClick={async () => {
                    if (!recetaNombre.trim()) return;
                    await db.recetasCabello.add({
                      nombre: recetaNombre.trim(),
                      objetivo: recetaObjetivo,
                      ingredientes: recetaIngredientes.split(',').map((s: string) => s.trim()),
                      preparacion: recetaPrep.trim(),
                      estado: 'Por probar',
                      imagen: recetaImg
                    });
                    setRecetaNombre(''); setRecetaIngredientes(''); setRecetaPrep(''); setRecetaImg(undefined);
                    sound.playPorNombre('chime_floral');
                    mostrarToast('🍃 Receta guardada');
                  }}
                  className="w-full py-3.5 bg-violet-500 text-white rounded-2xl text-xs font-black shadow-md"
                >
                  + Guardar receta casera
                </button>
              </div>
            </div>
          )}

          {subCabello === 'evolucion' && (
            <div className={`p-4 rounded-3xl border space-y-4 ${cardBg}`}>
              <h3 className="text-xs font-black uppercase text-violet-500 dark:text-violet-400">📸 Mi Evolución Capilar (8 Meses)</h3>
              <p className={`text-[11px] ${subText}`}>Registra tus avances mensuales con fotos y calificaciones de 1 a 5 estrellas.</p>

              <div className={`p-4 rounded-2xl border shadow-sm space-y-2 ${tema === 'light' ? 'bg-violet-50/80 border-violet-200 text-violet-950' : 'bg-violet-950/30 border-violet-500/30 text-violet-200'}`}>
                <h4 className="text-xs font-black uppercase tracking-wider">📊 Lo que mejor funciona (Insights)</h4>
                <div className="grid grid-cols-2 gap-2 text-[11px] pt-1">
                  <div className="p-2 rounded-xl bg-white/60 dark:bg-zinc-900/60 border border-violet-200 dark:border-zinc-800">
                    <span>✨ Registros totales: <b>{registrosEvolucionCabello.length}</b></span>
                  </div>
                  <div className="p-2 rounded-xl bg-white/60 dark:bg-zinc-900/60 border border-violet-200 dark:border-zinc-800">
                    <span>⭐ Productos con ⭐: <b>{productosCabello.filter(p => p.categoria.includes('⭐')).length}</b></span>
                  </div>
                </div>
              </div>

              <div className="space-y-3 text-xs">
                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3 rounded-xl border bg-violet-500/5 space-y-1 shadow-sm">
                    <label className="font-bold block">Frizz: {evoluFrizz}★</label>
                    <input type="range" min="1" max="5" value={evoluFrizz} onChange={e => setEvoluFrizz(Number(e.target.value))} className="w-full accent-violet-600" />
                  </div>
                  <div className="p-3 rounded-xl border bg-violet-500/5 space-y-1 shadow-sm">
                    <label className="font-bold block">Definición: {evoluDefinicion}★</label>
                    <input type="range" min="1" max="5" value={evoluDefinicion} onChange={e => setEvoluDefinicion(Number(e.target.value))} className="w-full accent-violet-600" />
                  </div>
                  <div className="p-3 rounded-xl border bg-violet-500/5 space-y-1 shadow-sm">
                    <label className="font-bold block">Suavidad: {evoluSuavidad}★</label>
                    <input type="range" min="1" max="5" value={evoluSuavidad} onChange={e => setEvoluSuavidad(Number(e.target.value))} className="w-full accent-violet-600" />
                  </div>
                  <div className="p-3 rounded-xl border bg-violet-500/5 space-y-1 shadow-sm">
                    <label className="font-bold block">Volumen: {evoluVolumen}★</label>
                    <input type="range" min="1" max="5" value={evoluVolumen} onChange={e => setEvoluVolumen(Number(e.target.value))} className="w-full accent-violet-600" />
                  </div>
                </div>

                <input type="text" placeholder="¿Qué hice hoy? (ej. Usé crema + gel)" value={evoluQueHice} onChange={e => setEvoluQueHice(e.target.value)} className={`w-full p-3 rounded-xl border outline-none ${inputBg}`} />
                <input type="text" placeholder="¿Cómo me sentí? (ej. Me encantó el resultado)" value={evoluSentimiento} onChange={e => setEvoluSentimiento(e.target.value)} className={`w-full p-3 rounded-xl border outline-none ${inputBg}`} />

                <label className="w-full h-24 rounded-2xl border-2 border-dashed border-violet-300 flex items-center justify-center cursor-pointer overflow-hidden text-xs text-violet-500 font-bold bg-violet-50/20 shadow-sm">
                  {evoluFoto ? <img src={evoluFoto} alt="" className="w-full h-full object-cover" /> : '📷 Foto de evolución capilar'}
                  <input type="file" accept="image/*" onChange={async e => { const f = e.target.files?.[0]; if (f) { const b64 = await convertirImagenABlob(f); setEvoluFoto(b64); } }} className="hidden" />
                </label>

                <button
                  type="button"
                  onClick={async () => {
                    await db.evolucionRegistros.add({
                      fecha: hoyISO,
                      categoria: 'cabello',
                      nota: `Frizz:${evoluFrizz}★ | Def:${evoluDefinicion}★ | Suave:${evoluSuavidad}★\n¿Qué hice?: ${evoluQueHice}\nSentimiento: ${evoluSentimiento}`,
                      imagen: evoluFoto,
                      timestamp: Date.now()
                    });
                    setEvoluQueHice(''); setEvoluSentimiento(''); setEvoluFoto(undefined);
                    sound.playPorNombre('chime_floral');
                    mostrarToast('📸 Evolución capilar guardada');
                  }}
                  className="w-full py-3.5 bg-violet-500 text-white rounded-2xl text-xs font-black shadow-md"
                >
                  Guardar registro de hoy ✨
                </button>
              </div>

              <div className="space-y-3 pt-3 border-t border-violet-100 dark:border-zinc-800">
                <h4 className="text-xs font-black uppercase text-violet-500 dark:text-violet-400">⏳ Historial de Evolución ({registrosEvolucionCabello.length})</h4>
                {registrosEvolucionCabello.map(ev => (
                  <div key={ev.id} className={`p-3.5 rounded-2xl border space-y-2 shadow-sm ${subCardBg}`}>
                    <div className="flex justify-between items-center text-[10px] font-bold text-violet-500">
                      <span>📅 {formatearFecha(ev.fecha)}</span>
                      <button type="button" onClick={() => db.evolucionRegistros.delete(ev.id!)} className="px-2 py-1 text-zinc-400 hover:text-rose-500">✕</button>
                    </div>
                    {ev.imagen && (
                      <img 
                        src={ev.imagen} 
                        alt="" 
                        className="w-full h-52 rounded-2xl object-cover cursor-pointer hover:opacity-95 transition shadow-sm border" 
                        onClick={() => setImagenAmpliada(ev.imagen!)}
                        title="Ver imagen completa"
                      />
                    )}
                    {ev.nota && <p className={`text-xs whitespace-pre-line ${subText}`}>{ev.nota}</p>}
                  </div>
                ))}
              </div>
            </div>
          )}

          {subCabello === 'ia' && (
            <div className={`p-4 rounded-3xl border space-y-4 ${cardBg}`}>
              <div className="flex items-center gap-2.5">
                <span className="text-2xl">🤖</span>
                <div>
                  <h3 className="text-xs font-black uppercase text-violet-500 dark:text-violet-400">Asistente Inteligente de Cabello</h3>
                  <p className={`text-[10px] ${subText}`}>Tus consultas rápidas basadas en tus datos y rutinas.</p>
                </div>
              </div>

              <div className="space-y-1.5 pt-1">
                <p className="text-[11px] font-bold">Preguntas frecuentes:</p>
                <div className="flex flex-wrap gap-1.5">
                  {[
                    "¿Qué rutina hago hoy si tengo frizz?",
                    "Tengo prisa, ¿qué hago hoy?",
                    "Analiza mi estado actual",
                    "¿Cuál mascarilla casera me conviene?"
                  ].map((pregunta, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => ejecutarConsultaIA(pregunta)}
                      className={`px-3.5 py-2 rounded-xl text-[11px] font-bold border transition shadow-sm ${subCardBg} hover:border-violet-500`}
                    >
                      💬 {pregunta}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2.5 pt-2 border-t border-violet-100 dark:border-zinc-800">
                <input
                  type="text"
                  placeholder="Escribe tu duda sobre tu cabello hoy..."
                  value={promptIA}
                  onChange={e => setPromptIA(e.target.value)}
                  className={`w-full p-3 rounded-xl border text-xs outline-none ${inputBg}`}
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!promptIA.trim()) return;
                    ejecutarConsultaIA(promptIA.trim());
                    setPromptIA('');
                  }}
                  className="w-full py-3.5 bg-violet-500 text-white rounded-2xl text-xs font-black shadow-md"
                >
                  Consultar con mi Asistente ✨
                </button>
              </div>

              {respuestaIA && (
                <div className={`p-4 rounded-2xl border space-y-2 animate-fadeIn shadow-sm ${tema === 'light' ? 'bg-violet-50/80 border-violet-200 text-violet-950' : 'bg-violet-950/40 border-violet-500/40 text-violet-200'}`}>
                  <span className="text-xs font-black uppercase block text-violet-500 dark:text-violet-400">✨ Respuesta de tu Asistente:</span>
                  <p className="text-xs whitespace-pre-line leading-relaxed">{respuestaIA}</p>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* ========================================== */}
      {/* 4. SECCIÓN AUTOCUIDADO DINÁMICO             */}
      {/* ========================================== */}
      {seccion === 'autocuidado' && (
        <div className="space-y-4 animate-fadeIn">
          <div className={`p-4 rounded-3xl border shadow-sm flex items-center justify-between ${cardBg}`}>
            <button onClick={() => setSeccion('hub')} className="px-3.5 py-1.5 rounded-xl bg-rose-500/10 text-xs font-black text-rose-500 shadow-sm">‹ Volver</button>
            <span className="text-xs font-black uppercase tracking-wider text-rose-500">🫧 Autocuidado Dinámico</span>
            <span className="w-6" />
          </div>

          <div className={`p-4 rounded-3xl border space-y-2 ${cardBg}`}>
            <h3 className="text-xs font-black uppercase text-rose-500">💡 Mis Ideas de Autocuidado (TikTok / IG)</h3>
            <div className="space-y-2 text-xs">
              {bibliotecaGlobal.filter(b => b.area === 'autocuidado' || b.area === 'general').length === 0 ? (
                <p className={`text-[11px] italic ${subText}`}>No hay ideas de autocuidado guardadas aún.</p>
              ) : (
                bibliotecaGlobal.filter(b => b.area === 'autocuidado' || b.area === 'general').map(b => (
                  <div key={b.id} className={`p-3 rounded-xl border flex justify-between items-center ${subCardBg}`}>
                    <span>✨ <b>{b.titulo}</b> <span className="text-[10px] opacity-70">({b.fuente})</span></span>
                    <button type="button" onClick={() => db.bibliotecaEstilo.delete(b.id!)} className="px-2 py-1 text-zinc-400 hover:text-rose-500 font-bold">✕</button>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className={`p-4 rounded-3xl border space-y-4 ${cardBg}`}>
            <h3 className="text-xs font-black uppercase tracking-wider text-rose-500">🌸 Mis Rutinas de Autocuidado</h3>
            
            {rutinasAutocuidado.map(rutina => (
              <div key={rutina.id} className={`p-3.5 rounded-2xl border space-y-2.5 shadow-sm ${subCardBg}`}>
                <div className="flex justify-between items-center">
                  <span className="font-black text-xs text-rose-600 dark:text-rose-400">{rutina.titulo}</span>
                  <button
                    type="button"
                    onClick={() => {
                      setRutinasAutocuidado(rutinasAutocuidado.filter(r => r.id !== rutina.id));
                      mostrarToast('Rutina eliminada');
                    }}
                    className="px-2 py-1 text-zinc-400 hover:text-rose-500 text-xs font-bold"
                  >
                    ✕
                  </button>
                </div>
                <div className="space-y-1.5 pt-1">
                  {rutina.accionesIds.map(accId => {
                    const acc = accionesAutocuidado.find(a => a.id === accId);
                    if (!acc) return null;
                    
                    const regHoy = registros.find(r => r.area === 'autocuidado' && r.fecha === hoyISO && r.titulo === acc.nombre);
                    const hecho = !!regHoy;

                    return (
                      <div key={accId} className={`p-3 rounded-xl border flex justify-between items-center text-xs transition shadow-sm ${hecho ? 'bg-rose-500/10 border-rose-300 text-rose-900 dark:text-rose-200' : 'bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800'}`}>
                        <span className={`font-semibold ${hecho ? 'line-through opacity-80' : ''}`}>
                          {acc.icono || '✨'} {acc.nombre}
                        </span>
                        
                        <button
                          type="button"
                          onClick={async () => {
                            if (hecho && regHoy?.id) {
                              await eliminarRegistro(regHoy.id);
                              mostrarToast('Acción desmarcada');
                            } else {
                              await registrarActividad('autocuidado', 'otro', acc.nombre);
                            }
                          }}
                          className={`px-3 py-1.5 rounded-xl text-[10px] font-bold transition shadow-sm ${
                            hecho 
                              ? 'bg-rose-500 text-white hover:bg-rose-600' 
                              : 'bg-rose-500/10 text-rose-600 dark:text-rose-400 hover:bg-rose-500/20'
                          }`}
                        >
                          {hecho ? 'Hecho ✓ (Desmarcar)' : 'Registrar ✓'}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}

            <div className="space-y-2.5 pt-2 border-t border-rose-100 dark:border-zinc-800 text-xs">
              <input
                type="text"
                placeholder="Título de nueva rutina (Ej. Domingo de reset)..."
                value={nuevaRutinaTitulo}
                onChange={e => setNuevaRutinaTitulo(e.target.value)}
                className={`w-full p-3 rounded-xl border outline-none ${inputBg}`}
              />
              <button
                type="button"
                onClick={() => {
                  if (!nuevaRutinaTitulo.trim()) return;
                  const nuevaRutina: RutinaAutocuidadoPersonalizada = {
                    id: String(Date.now()),
                    titulo: nuevaRutinaTitulo.trim(),
                    accionesIds: accionesAutocuidado.map(a => a.id)
                  };
                  setRutinasAutocuidado([...rutinasAutocuidado, nuevaRutina]);
                  setNuevaRutinaTitulo('');
                  mostrarToast('✨ Rutina creada');
                }}
                className="w-full py-3.5 bg-rose-500 text-white rounded-2xl text-xs font-black shadow-md"
              >
                + Crear nueva rutina
              </button>
            </div>
          </div>

          <div className={`p-4 rounded-3xl border space-y-3 ${cardBg}`}>
            <h3 className="text-xs font-black uppercase tracking-wider text-rose-500">✨ Mis Acciones y Hábitos ({accionesAutocuidado.length})</h3>
            <div className="space-y-2 text-xs">
              {accionesAutocuidado.map(acc => (
                <div key={acc.id} className="flex justify-between items-center p-3 rounded-xl border border-rose-100 dark:border-zinc-800 shadow-sm">
                  <span><AppIcon icon={acc.icono || '✨'} /> <b>{acc.nombre}</b> <span className="text-[10px] opacity-70">({acc.categoria})</span></span>
                  <button type="button" onClick={() => { setAccionesAutocuidado(accionesAutocuidado.filter(a => a.id !== acc.id)); mostrarToast('Acción eliminada'); }} className="px-2 py-1 text-zinc-400 hover:text-rose-500 font-bold">✕</button>
                </div>
              ))}
            </div>

            <div className="space-y-2.5 pt-2 border-t border-rose-100 dark:border-zinc-800 text-xs">
              <div className="grid grid-cols-3 gap-2">
                <input type="text" placeholder="Emoji" value={nuevoIconoAccion} onChange={e => setNuevoIconoAccion(e.target.value)} className={`p-3 rounded-xl border outline-none text-center ${inputBg}`} maxLength={2} />
                <input type="text" placeholder="Nombre de acción..." value={nuevoNombreAccion} onChange={e => setNuevoNombreAccion(e.target.value)} className={`col-span-2 p-3 rounded-xl border outline-none ${inputBg}`} />
              </div>
              <select value={nuevaCatAccion} onChange={e => setNuevaCatAccion(e.target.value)} className={`w-full p-3 rounded-xl border outline-none ${inputBg}`}>
                {categoriasAuto.map(cat => <option key={cat} value={cat}>{cat}</option>)}
              </select>
              <button
                type="button"
                onClick={() => {
                  if (!nuevoNombreAccion.trim()) return;
                  const nuevaAcc: AccionAutocuidado = {
                    id: String(Date.now()),
                    nombre: nuevoNombreAccion.trim(),
                    categoria: nuevaCatAccion,
                    icono: nuevoIconoAccion || '✨',
                    mostrarEnRutina: true
                  };
                  setAccionesAutocuidado([...accionesAutocuidado, nuevaAcc]);
                  setNuevoNombreAccion('');
                  mostrarToast('✨ Acción guardada');
                }}
                className="w-full py-3.5 bg-rose-500 text-white rounded-2xl text-xs font-black shadow-md"
              >
                + Agregar acción de autocuidado
              </button>
            </div>
          </div>

          <div className={`p-4 rounded-3xl border space-y-3 ${cardBg}`}>
            <h3 className="text-xs font-black text-rose-500">📸 Galería de Inspiración & Resultados</h3>
            <label className="w-full h-24 rounded-2xl border-2 border-dashed border-rose-300 flex items-center justify-center cursor-pointer overflow-hidden text-xs text-rose-500 font-bold bg-rose-50/20 shadow-sm">
              📷 Subir foto de inspiración / resultados
              <input type="file" accept="image/*" onChange={async (e) => {
                const f = e.target.files?.[0];
                if (f) {
                  const b64 = await convertirImagenABlob(f);
                  setGaleriaInspiracion([b64, ...galeriaInspiracion]);
                  mostrarToast('✨ Foto guardada');
                }
              }} className="hidden" />
            </label>
            <div className="grid grid-cols-3 gap-2">
              {galeriaInspiracion.map((img, idx) => (
                <div key={idx} className="relative w-full h-20 rounded-xl overflow-hidden border shadow-sm">
                  <img 
                    src={img} 
                    alt="" 
                    className="w-full h-full object-cover cursor-pointer hover:opacity-95 transition" 
                    onClick={() => setImagenAmpliada(img)}
                    title="Ver imagen completa"
                  />
                  <button type="button" onClick={() => setGaleriaInspiracion(galeriaInspiracion.filter((_, i) => i !== idx))} className="absolute top-1 right-1 bg-black/60 text-white w-5 h-5 rounded-full text-[10px] flex items-center justify-center font-black">✕</button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ========================================== */}
      {/* 5. SECCIÓN ESTILO & ARMARIO                 */}
      {/* ========================================== */}
      {seccion === 'estilo' && (
        <div className="space-y-4 animate-fadeIn">
          <div className={`p-4 rounded-3xl border shadow-sm flex items-center justify-between ${cardBg}`}>
            <button onClick={() => setSeccion('hub')} className="px-3.5 py-1.5 rounded-xl bg-amber-500/10 text-xs font-black text-amber-500 shadow-sm">‹ Volver</button>
            <span className="text-xs font-black uppercase tracking-wider text-amber-500">👗 Estilo & Armario</span>
            <span className="w-6" />
          </div>

          <div className={`p-4 rounded-3xl border space-y-2 ${cardBg}`}>
            <h3 className="text-xs font-black uppercase text-amber-500">💡 Mis Ideas de Estilo & Outfits (TikTok / IG)</h3>
            <div className="space-y-2 text-xs">
              {bibliotecaGlobal.filter(b => b.area === 'estilo' || b.area === 'general').length === 0 ? (
                <p className={`text-[11px] italic ${subText}`}>No hay ideas de estilo guardadas aún.</p>
              ) : (
                bibliotecaGlobal.filter(b => b.area === 'estilo' || b.area === 'general').map(b => (
                  <div key={b.id} className={`p-3 rounded-xl border flex justify-between items-center ${subCardBg}`}>
                    <span>✨ <b>{b.titulo}</b> <span className="text-[10px] opacity-70">({b.fuente})</span></span>
                    <button type="button" onClick={() => db.bibliotecaEstilo.delete(b.id!)} className="px-2 py-1 text-zinc-400 hover:text-rose-500 font-bold">✕</button>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className={`p-4 rounded-3xl border space-y-3 ${cardBg}`}>
            <h3 className="text-xs font-black uppercase tracking-wider text-amber-500">📸 Mi Armario ({armarioPrendas.length} prendas)</h3>
            <div className="grid grid-cols-2 gap-2">
              {armarioPrendas.map(p => (
                <div key={p.id} className={`p-3.5 rounded-2xl border space-y-2 shadow-sm ${subCardBg}`}>
                  {p.imagen && (
                    <img 
                      src={p.imagen} 
                      alt="" 
                      className="w-full h-28 rounded-xl object-cover cursor-pointer hover:opacity-95 transition shadow-sm border" 
                      onClick={() => setImagenAmpliada(p.imagen!)}
                      title="Ver imagen completa"
                    />
                  )}
                  <div className="flex justify-between items-center text-xs">
                    <span className="font-bold truncate">{p.nombre}</span>
                    <div className="flex items-center gap-1">
                      <button type="button" onClick={() => setPrendaEditando({ id: p.id!, nombre: p.nombre, categoria: p.categoria, imagen: p.imagen })} className="px-2 py-0.5 bg-amber-500/20 text-amber-600 dark:text-amber-300 rounded text-[10px] font-bold">✏️</button>
                      <button type="button" onClick={() => eliminarProducto(p.id)} className="px-2 py-0.5 text-zinc-400 hover:text-rose-500 font-bold">✕</button>
                    </div>
                  </div>
                  <span className="inline-block px-2 py-0.5 rounded bg-amber-500/10 text-amber-500 text-[9px] font-bold uppercase">{p.categoria}</span>
                </div>
              ))}
            </div>

            {prendaEditando && (
              <div className="fixed inset-0 z-[99999] bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 animate-fadeIn">
                <div className={`max-w-sm w-full p-6 rounded-3xl border shadow-2xl space-y-4 ${cardBg}`}>
                  <div className="flex justify-between items-center">
                    <h3 className="text-sm font-black text-amber-500">✏️ Editar Prenda</h3>
                    <button type="button" onClick={() => setPrendaEditando(null)} className="text-zinc-400 hover:text-rose-500 font-bold">✕</button>
                  </div>
                  <div className="space-y-3 text-xs">
                    <input type="text" value={prendaEditando.nombre} onChange={e => setPrendaEditando({ ...prendaEditando, nombre: e.target.value })} className={`w-full p-3 rounded-xl border outline-none ${inputBg}`} />
                    <select value={prendaEditando.categoria} onChange={e => setPrendaEditando({ ...prendaEditando, categoria: e.target.value })} className={`w-full p-3 rounded-xl border outline-none ${inputBg}`}>
                      <option value="Tops">Tops</option>
                      <option value="Pantalones">Pantalones</option>
                      <option value="Vestidos">Vestidos</option>
                      <option value="Zapatos">Zapatos</option>
                    </select>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      await db.productosEstilo.update(prendaEditando.id, { nombre: prendaEditando.nombre, categoria: prendaEditando.categoria });
                      setPrendaEditando(null);
                      mostrarToast('✨ Prenda actualizada');
                    }}
                    className="w-full py-3 bg-amber-500 text-white rounded-xl text-xs font-black shadow-md"
                  >
                    Guardar cambios 💖
                  </button>
                </div>
              </div>
            )}

            <div className="space-y-2.5 pt-2 border-t border-amber-100 dark:border-zinc-800 text-xs">
              <input type="text" placeholder="Nombre de prenda..." value={nombrePrenda} onChange={e => setNombrePrenda(e.target.value)} className={`w-full p-3 rounded-xl border outline-none ${inputBg}`} />
              <select value={catPrenda} onChange={e => setCatPrenda(e.target.value)} className={`w-full p-3 rounded-xl border outline-none ${inputBg}`}>
                <option value="Tops">Tops</option>
                <option value="Pantalones">Pantalones</option>
                <option value="Vestidos">Vestidos</option>
                <option value="Zapatos">Zapatos</option>
              </select>
              <label className="w-full h-20 rounded-2xl border-2 border-dashed border-amber-300 flex items-center justify-center cursor-pointer overflow-hidden text-xs text-amber-600 font-bold bg-amber-50/20 shadow-sm">
                {imgPrenda ? <img src={imgPrenda} alt="" className="w-full h-full object-cover" /> : '📷 Foto de prenda'}
                <input type="file" accept="image/*" onChange={async e => { const f = e.target.files?.[0]; if (f) { const b64 = await convertirImagenABlob(f); setImgPrenda(b64); } }} className="hidden" />
              </label>
              <button
                type="button"
                onClick={async () => {
                  if (!nombrePrenda.trim()) return;
                  await db.productosEstilo.add({ area: 'estilo', categoria: catPrenda, nombre: nombrePrenda.trim(), imagen: imgPrenda, creadoEn: Date.now() });
                  setNombrePrenda(''); setImgPrenda(undefined);
                  sound.playPorNombre('chime_floral');
                  mostrarToast('📸 Prenda guardada');
                }}
                className="w-full py-3.5 bg-amber-500 text-white rounded-2xl font-black text-xs shadow-md"
              >
                + Guardar prenda
              </button>
            </div>
          </div>

          <div className={`p-4 rounded-3xl border space-y-3 ${cardBg}`}>
            <h3 className="text-xs font-black uppercase tracking-wider text-violet-500">✨ Mis Outfits ({outfits.length})</h3>
            <div className="space-y-3 text-xs">
              {outfits.map(o => (
                <div key={o.id} className={`p-3.5 rounded-2xl border space-y-2 shadow-sm ${subCardBg}`}>
                  {o.imagen && (
                    <img 
                      src={o.imagen} 
                      alt="" 
                      className="w-full h-44 rounded-xl object-cover cursor-pointer hover:opacity-95 transition shadow-sm border" 
                      onClick={() => setImagenAmpliada(o.imagen!)}
                      title="Ver imagen completa"
                    />
                  )}
                  <div className="flex justify-between items-center font-black">
                    <span><AppIcon icon={o.icono || '✨'} /> {o.nombre}</span>
                    <button type="button" onClick={async () => { await db.outfitsEstilo.delete(o.id!); mostrarToast('Outfit eliminado'); }} className="px-2 py-1 text-zinc-400 hover:text-rose-500 font-bold text-xs">Eliminar</button>
                  </div>
                  <p className={subText}>{o.descripcion}</p>
                </div>
              ))}
            </div>

            <div className="space-y-2.5 pt-2 border-t border-violet-100 dark:border-zinc-800 text-xs">
              <input type="text" placeholder="Nombre del look..." value={nombreOutfit} onChange={e => setNombreOutfit(e.target.value)} className={`w-full p-3 rounded-xl border outline-none ${inputBg}`} />
              <input type="text" placeholder="Descripción de prendas..." value={descOutfit} onChange={e => setDescOutfit(e.target.value)} className={`w-full p-3 rounded-xl border outline-none ${inputBg}`} />
              <label className="w-full h-20 rounded-2xl border-2 border-dashed border-violet-300 flex items-center justify-center cursor-pointer overflow-hidden text-xs text-violet-500 font-bold bg-violet-50/20 shadow-sm">
                {imgOutfit ? <img src={imgOutfit} alt="" className="w-full h-full object-cover" /> : '📷 Foto del outfit'}
                <input type="file" accept="image/*" onChange={async e => { const f = e.target.files?.[0]; if (f) { const b64 = await convertirImagenABlob(f); setImgOutfit(b64); } }} className="hidden" />
              </label>
              <button
                type="button"
                onClick={async () => {
                  if (!nombreOutfit.trim()) return;
                  await db.outfitsEstilo.add({ nombre: nombreOutfit.trim(), descripcion: descOutfit.trim(), categoria: 'Casual', icono: '✨', favorito: false, imagen: imgOutfit, fechaCreacion: hoyISO, timestamp: Date.now() });
                  setNombreOutfit(''); setDescOutfit(''); setImgOutfit(undefined);
                  sound.playPorNombre('chime_floral');
                  mostrarToast('👗 Look guardado');
                }}
                className="w-full py-3.5 bg-violet-500 text-white rounded-2xl font-black text-xs shadow-md"
              >
                + Guardar outfit
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================== */}
      {/* 6. MAQUILLAJE                               */}
      {/* ========================================== */}
      {seccion === 'maquillaje' && (
        <div className="space-y-4 animate-fadeIn">
          <div className={`p-4 rounded-3xl border shadow-sm flex items-center justify-between ${cardBg}`}>
            <button onClick={() => setSeccion('hub')} className="px-3.5 py-1.5 rounded-xl bg-violet-500/10 text-xs font-black text-violet-500 shadow-sm">‹ Volver</button>
            <span className="text-xs font-black uppercase tracking-wider text-violet-500">💄 Maquillaje & Cosas por Probar</span>
            <span className="w-6" />
          </div>

          <div className={`p-4 rounded-3xl border space-y-2 ${cardBg}`}>
            <h3 className="text-xs font-black uppercase text-violet-500">💡 Mis Ideas de Maquillaje (TikTok / IG)</h3>
            <div className="space-y-2 text-xs">
              {bibliotecaGlobal.filter(b => b.area === 'maquillaje' || b.area === 'general').length === 0 ? (
                <p className={`text-[11px] italic ${subText}`}>No hay ideas de maquillaje guardadas aún.</p>
              ) : (
                bibliotecaGlobal.filter(b => b.area === 'maquillaje' || b.area === 'general').map(b => (
                  <div key={b.id} className={`p-3 rounded-xl border flex justify-between items-center ${subCardBg}`}>
                    <span>✨ <b>{b.titulo}</b> <span className="text-[10px] opacity-70">({b.fuente})</span></span>
                    <button type="button" onClick={() => db.bibliotecaEstilo.delete(b.id!)} className="px-2 py-1 text-zinc-400 hover:text-rose-500 font-bold">✕</button>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className={`p-4 rounded-3xl border space-y-3 ${cardBg}`}>
            <h3 className="text-xs font-black uppercase tracking-wider text-violet-500">✨ Biblioteca & Inspiración ({maquis.length})</h3>
            <div className="space-y-3 text-xs">
              {maquis.map(m => (
                <div key={m.id} className={`p-3.5 rounded-2xl border space-y-2 shadow-sm ${subCardBg}`}>
                  {m.imagen && (
                    <img 
                      src={m.imagen} 
                      alt="" 
                      className="w-full h-36 rounded-xl object-cover cursor-pointer hover:opacity-95 transition shadow-sm border" 
                      onClick={() => setImagenAmpliada(m.imagen!)}
                      title="Ver imagen completa"
                    />
                  )}
                  <div className="flex justify-between items-center font-bold">
                    <span>{m.nombre}</span>
                    <button type="button" onClick={async () => { await db.maquillajeItems.delete(m.id!); mostrarToast('Eliminado'); }} className="px-2 py-1 text-zinc-400 hover:text-rose-500 font-bold">✕</button>
                  </div>
                  <p className={subText}>{m.instrucciones}</p>
                </div>
              ))}
            </div>

            <div className="space-y-2.5 pt-2 border-t border-violet-100 dark:border-zinc-800 text-xs">
              <input type="text" placeholder="Nombre (ej. Labial nude / Delineado)..." value={maquiNombre} onChange={e => setMaquiNombre(e.target.value)} className={`w-full p-3 rounded-xl border outline-none ${inputBg}`} />
              <textarea placeholder="Instrucciones o notas..." value={maquiInstrucciones} onChange={e => setMaquiInstrucciones(e.target.value)} className={`w-full p-3 rounded-xl border outline-none resize-none ${inputBg}`} />
              <label className="w-full h-20 rounded-2xl border-2 border-dashed border-violet-300 flex items-center justify-center cursor-pointer overflow-hidden text-xs text-violet-500 font-bold bg-violet-50/20 shadow-sm">
                {maquiImg ? <img src={maquiImg} alt="" className="w-full h-full object-cover" /> : '📷 Foto de referencia / estilo'}
                <input type="file" accept="image/*" onChange={async e => { const f = e.target.files?.[0]; if (f) { const b64 = await convertirImagenABlob(f); setMaquiImg(b64); } }} className="hidden" />
              </label>
              <button
                type="button"
                onClick={async () => {
                  if (!maquiNombre.trim()) return;
                  await db.maquillajeItems.add({ nombre: maquiNombre.trim(), categoria: 'Labial', instrucciones: maquiInstrucciones.trim(), imagen: maquiImg, timestamp: Date.now() });
                  setMaquiNombre(''); setMaquiInstrucciones(''); setMaquiImg(undefined);
                  sound.playPorNombre('chime_floral');
                  mostrarToast('💄 Guardado en maquillaje');
                }}
                className="w-full py-3.5 bg-violet-500 text-white rounded-2xl font-black text-xs shadow-md"
              >
                + Guardar maquillaje / look
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================== */}
      {/* 7. MI IMAGEN & VISIÓN                       */}
      {/* ========================================== */}
      {seccion === 'imagen' && (
        <div className="space-y-4 animate-fadeIn">
          <div className={`p-4 rounded-3xl border shadow-sm flex items-center justify-between ${cardBg}`}>
            <button onClick={() => setSeccion('hub')} className="px-3.5 py-1.5 rounded-xl bg-violet-500/10 text-xs font-black text-violet-500 dark:text-violet-300 shadow-sm">‹ Volver</button>
            <span className="text-xs font-black uppercase tracking-wider text-violet-400">🪞 Mi Imagen & Visión</span>
            <span className="w-6" />
          </div>

          <div className={`p-4 rounded-3xl border space-y-3 ${cardBg}`}>
            <h3 className="text-xs font-black uppercase tracking-wider text-violet-500">🌷 ¿Cómo quiero verme y sentirme?</h3>
            <textarea
              value={textoVision}
              onChange={e => setTextoVisionEditado(e.target.value)}
              onBlur={async () => {
                if (vision?.id) {
                  await db.visionPersonal.update(vision.id, { verme: textoVision, actualizadoEn: Date.now() });
                } else {
                  await db.visionPersonal.add({ verme: textoVision, sentirme: '', mejorar: '', conservar: '', construirEstilo: '', actualizadoEn: Date.now() });
                }
                mostrarToast('✨ Visión guardada');
              }}
              placeholder="Escribe aquí tu visión personal..."
              className={`w-full p-3.5 rounded-2xl border text-xs outline-none resize-none h-44 ${inputBg}`}
            />
            <p className="text-[10px] text-zinc-400 italic">💡 Se guarda automáticamente al hacer clic fuera del cuadro. Siempre lo verás aquí al entrar.</p>
          </div>
        </div>
      )}

      {/* ========================================== */}
      {/* 8. MI EVOLUCIÓN                             */}
      {/* ========================================== */}
      {seccion === 'evolucion' && (
        <div className="space-y-4 animate-fadeIn">
          <div className={`p-4 rounded-3xl border shadow-sm flex items-center justify-between ${cardBg}`}>
            <button onClick={() => setSeccion('hub')} className="px-3.5 py-1.5 rounded-xl bg-amber-500/10 text-xs font-black text-amber-500 shadow-sm">‹ Volver</button>
            <span className="text-xs font-black uppercase tracking-wider text-amber-500">📸 Mi Evolución (Timeline)</span>
            <span className="w-6" />
          </div>

          <div className={`p-4 rounded-3xl border space-y-3 ${cardBg}`}>
            <h3 className="text-xs font-black uppercase tracking-wider text-amber-500">✨ Registrar foto de evolución</h3>
            <select value={evolucionCat} onChange={e => setEvolucionCat(e.target.value as typeof evolucionCat)} className={`w-full p-3 rounded-xl border text-xs outline-none ${inputBg}`}>
              <option value="piel">Piel</option>
              <option value="cabello">Cabello</option>
              <option value="estilo">Estilo</option>
              <option value="autocuidado">Autocuidado</option>
              <option value="general">General</option>
            </select>
            <input type="text" placeholder="Nota o reflexión..." value={evolucionNota} onChange={e => setEvolucionNota(e.target.value)} className={`w-full p-3 rounded-xl border text-xs outline-none ${inputBg}`} />
            <label className="w-full h-24 rounded-2xl border-2 border-dashed border-amber-300 flex items-center justify-center cursor-pointer overflow-hidden text-xs text-amber-600 font-bold bg-amber-50/20 shadow-sm">
              {evolucionImg ? <img src={evolucionImg} alt="" className="w-full h-full object-cover" /> : '📷 Subir fotografía de evolución'}
              <input type="file" accept="image/*" onChange={async e => { const f = e.target.files?.[0]; if (f) { const b64 = await convertirImagenABlob(f); setEvolucionImg(b64); } }} className="hidden" />
            </label>
            <button
              type="button"
              onClick={async () => {
                await db.evolucionRegistros.add({ fecha: hoyISO, categoria: evolucionCat, nota: evolucionNota.trim() || undefined, imagen: evolucionImg, timestamp: Date.now() });
                setEvolucionNota(''); setEvolucionImg(undefined);
                sound.playPorNombre('chime_floral');
                mostrarToast('📸 Registro de evolución guardado');
              }}
              className="w-full py-3.5 bg-amber-500 text-white rounded-2xl text-xs font-black shadow-md"
            >
              Guardar en mi evolución ✨
            </button>
          </div>

          <div className={`p-4 rounded-3xl border space-y-3 ${cardBg}`}>
            <h3 className="text-xs font-black uppercase tracking-wider text-amber-500">⏳ Línea de tiempo ({evolucion.length})</h3>
            <div className="space-y-3 text-xs">
              {evolucion.map(ev => (
                <div key={ev.id} className={`p-3.5 rounded-2xl border space-y-2 shadow-sm ${subCardBg}`}>
                  <div className="flex justify-between items-center font-bold">
                    <span className="text-amber-600 uppercase text-[10px]">{ev.categoria} · {formatearFecha(ev.fecha)}</span>
                    <button type="button" onClick={async () => { await db.evolucionRegistros.delete(ev.id!); mostrarToast('Registro eliminado'); }} className="px-2 py-1 text-zinc-400 hover:text-rose-500 text-xs">✕</button>
                  </div>
                  {ev.imagen && (
                    <img 
                      src={ev.imagen} 
                      alt="" 
                      className="w-full h-52 rounded-2xl object-cover cursor-pointer hover:opacity-95 transition shadow-sm border" 
                      onClick={() => setImagenAmpliada(ev.imagen!)}
                      title="Ver imagen completa"
                    />
                  )}
                  {ev.nota && <p className={subText}>{ev.nota}</p>}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ========================================== */}
      {/* 9. MI CAPÍTULO (YES — 8 MESES)              */}
      {/* ========================================== */}
      {seccion === 'capitulo' && (
        <div className="space-y-4 animate-fadeIn">
          <div className={`p-4 rounded-3xl border shadow-sm flex items-center justify-between ${cardBg}`}>
            <button onClick={() => setSeccion('hub')} className="px-3.5 py-1.5 rounded-xl bg-violet-500/10 text-xs font-black text-violet-500 shadow-sm">‹ Volver</button>
            <span className="text-xs font-black uppercase tracking-wider text-violet-500">🎓 Mi Capítulo: YES — 8 MESES</span>
            <span className="w-6" />
          </div>

          <div className={`p-5 rounded-3xl border space-y-4 ${
            tema === 'light' ? 'bg-gradient-to-br from-violet-100 via-rose-50 to-white border-violet-300' : 'bg-gradient-to-br from-violet-950/60 to-violet-950/40 border-violet-500/30'
          }`}>
            <div className="flex items-center gap-2">
              <span className="text-xl">🎓</span>
              <div>
                <h3 className="text-sm font-black">YES — 8 MESES</h3>
                <p className={`text-[10px] ${subText}`}>Agosto 2026 → Graduación (Abril 2027)</p>
              </div>
            </div>

            <p className="text-xs leading-relaxed">
              Este es tu archivo central y primer capítulo oficial. Todo lo que construyas, cuides, registres en tu evolución, recetas y estilo durante estos 8 meses quedará guardado para siempre aquí como el inicio de tu gran transformación. 🌷
            </p>

            <div className="pt-2 border-t border-violet-200 dark:border-zinc-800 text-xs space-y-1 font-semibold text-violet-500 dark:text-violet-400">
              <p>📌 Estado: Capítulo Activo 🌟</p>
              <p>📌 Meta principal: Ingeniería en Sistemas & Residencia / Graduación</p>
              <p>📌 Registros de evolución acumulados: {evolucion.length}</p>
              <p>📌 Outfits y prendas guardadas: {outfits.length + armarioPrendas.length}</p>
            </div>
          </div>
        </div>
      )}

      {/* ========================================== */}
      {/* 10. RECOMENDADOR "¿QUÉ ME PONGO?"            */}
      {/* ========================================== */}
      {seccion === 'que_me_pongo' && (
        <div className="space-y-4 animate-fadeIn">
          <div className={`p-4 rounded-3xl border shadow-sm flex items-center justify-between ${cardBg}`}>
            <button onClick={() => setSeccion('hub')} className="px-3.5 py-1.5 rounded-xl bg-violet-500/10 text-xs font-black text-violet-500 shadow-sm">‹ Volver</button>
            <span className="text-xs font-black uppercase tracking-wider text-violet-500">¿Qué me pongo hoy?</span>
            <span className="w-6" />
          </div>

          <div className={`p-4 rounded-3xl border space-y-3 ${cardBg}`}>
            <h3 className="text-xs font-black text-violet-500">🤖 Recomendador inteligente</h3>
            <button
              type="button"
              onClick={generarRecomendacionQMP}
              className="w-full py-3.5 bg-violet-500 text-white rounded-2xl text-xs font-black shadow-md"
            >
              Generar sugerencia ✨
            </button>
            {resultadoQMP && (
              <div className={`p-3.5 rounded-2xl border space-y-1.5 text-xs ${tema === 'light' ? 'bg-violet-50/90 border-violet-200 text-zinc-900' : 'bg-zinc-950 border-zinc-800 text-white'}`}>
                <p className="font-bold text-violet-500">{resultadoQMP.titulo}</p>
                <ul className="list-disc pl-4 space-y-1">
                  {resultadoQMP.prendas.map((p: string, i: number) => <li key={i}>{p}</li>)}
                </ul>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ========================================== */}
      {/* 11. PERFIL DE ESTILO ("✨ Para ti")          */}
      {/* ========================================== */}
      {seccion === 'perfil_estilo' && (
        <div className="space-y-4 animate-fadeIn">
          <div className={`p-4 rounded-3xl border shadow-sm flex items-center justify-between ${cardBg}`}>
            <button onClick={() => setSeccion('hub')} className="px-3.5 py-1.5 rounded-xl bg-violet-500/10 text-xs font-black text-violet-500 shadow-sm">‹ Volver</button>
            <span className="text-xs font-black uppercase tracking-wider text-violet-500">✨ Para ti</span>
            <span className="w-6" />
          </div>

          <div className={`p-4 rounded-3xl border space-y-3 ${cardBg}`}>
            <h3 className="text-xs font-black text-violet-500">Preferencias de estilo</h3>
            <input value={perfilEstilo.estatura} onChange={e => setPerfilEstilo({ ...perfilEstilo, estatura: e.target.value })} placeholder="Estatura (ej. 1.60 m)" className={`w-full p-3 rounded-xl border text-xs outline-none ${inputBg}`} />
            <input value={perfilEstilo.silueta} onChange={e => setPerfilEstilo({ ...perfilEstilo, silueta: e.target.value })} placeholder="Silueta o proporciones (opcional)" className={`w-full p-3 rounded-xl border text-xs outline-none ${inputBg}`} />
            <button
              type="button"
              onClick={async () => {
                const existente = perfiles.find(p => p.tipo === 'estilo');
                const datos = { estatura: perfilEstilo.estatura, silueta: perfilEstilo.silueta, evitar: perfilEstilo.evitar };
                if (existente?.id) await db.perfilesEstilo.update(existente.id, { datos, actualizadoEn: Date.now() });
                else await db.perfilesEstilo.add({ tipo: 'estilo', datos, actualizadoEn: Date.now() });
                sound.playPorNombre('chime_floral');
                mostrarToast('✨ Perfil guardado');
              }}
              className="w-full py-3.5 bg-violet-500 text-white rounded-2xl text-xs font-black shadow-md"
            >
              Guardar mi estilo 🌷
            </button>
          </div>
        </div>
      )}

    </div>
  );
};