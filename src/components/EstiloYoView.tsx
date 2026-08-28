import React, { useEffect, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { useTheme } from '../context/ThemeContext';
import { db, type AreaEstilo, type CategoriaRegistroEstilo, type AreaIdeaEstilo } from '../db/database';
import { sound } from '../utils/audioAndNotifications';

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

type SubCabelloTab = 'semana' | 'rutinas' | 'productos' | 'recetas';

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
  const [subCabello, setSubCabello] = useState<SubCabelloTab>('semana');
  const [toast, setToast] = useState<string | null>(null);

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

  // Estados Formularios Skincare
  const [nuevoNombreProd, setNuevoNombreProd] = useState('');
  const [nuevaCatProd, setNuevaCatProd] = useState('hidratante');
  const horaActualDefault = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
  const [horaSunscreen, setHoraSunscreen] = useState(horaActualDefault);
  const [pasosAM, setPasosAM] = useState<string[]>(['Limpieza facial suave', 'Hidratante', 'Protector solar ☀️']);
  const [pasosPM, setPasosPM] = useState<string[]>(['Limpieza / Desmaquillado', 'Tratamiento nocturno', 'Crema hidratante']);
  const [nuevoPasoSkin, setNuevoPasoSkin] = useState('');
  const [tipoPasoSkin, setTipoPasoSkin] = useState<'am' | 'pm'>('am');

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

  // ESTADOS BIBLIOTECA UNIVERSAL (TikTok / IG / YT)
  const [libArea, setLibArea] = useState<AreaIdeaEstilo>('cabello');
  const [libTitulo, setLibTitulo] = useState('');
  const [libFuente, setLibFuente] = useState<'TikTok' | 'Instagram' | 'YouTube' | 'Enlace' | 'Nota'>('TikTok');
  const [libObjetivo, setLibObjetivo] = useState('Frizz');
  const [libNotas, setLibNotas] = useState('');

  // ESTADOS MÓDULO CABELLO PRO & PLANIFICADOR SEMANAL
  const [fechaPlanBase, setFechaPlanBase] = useState<Date>(new Date());
  const [rutinaNombre, setRutinaNombre] = useState('');
  const [rutinaTipo, setRutinaTipo] = useState<'Lavado' | 'Definición' | 'Tratamiento' | 'Noche' | 'Refresh' | 'Especial' | 'Receta'>('Lavado');
  const [rutinaObjetivo, setRutinaObjetivo] = useState('Hidratación');
  const [pasosRutinaCabello, setPasosRutinaCabello] = useState<string[]>(['Shampoo', 'Acondicionador', 'Leave-in']);
  const [nuevoPasoCabello, setNuevoPasoCabello] = useState('');

  const [recetaNombre, setRecetaNombre] = useState('');
  const [recetaObjetivo, setRecetaObjetivo] = useState('Hidratación profunda');
  const [recetaIngredientes, setRecetaIngredientes] = useState('');
  const [recetaPrep, setRecetaPrep] = useState('');

  const [rutinaActivaEjecucion, setRutinaActivaEjecucion] = useState<{ id: number; nombre: string; pasos: string[] } | null>(null);
  const [pasosEjecutadosMap, setPasosEjecutadosMap] = useState<Record<string, boolean>>({});
  const [estrellasEval, setEstrellasEval] = useState(5);
  const [comentarioEval, setComentarioEval] = useState('');
  const [mostrarModalEval, setMostrarModalEval] = useState(false);

  // Autocuidado & Galería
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

  // Estilo, Armario, Maquillaje, Visión, Evolución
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
  const [textoVision, setTextoVision] = useState('');
  useEffect(() => { if (vision?.verme) setTextoVision(vision.verme); }, [vision]);
  const [resultadoQMP, setResultadoQMP] = useState<any | null>(null);
  const [evolucionNota, setEvolucionNota] = useState('');
  const [evolucionCat, setEvolucionCat] = useState<'piel' | 'cabello' | 'estilo' | 'autocuidado' | 'maquillaje' | 'general'>('general');
  const [evolucionImg, setEvolucionImg] = useState<string | undefined>();

  useEffect(() => {
    localStorage.setItem('yes_skincare_activos_lista', JSON.stringify(activosSkincare));
    localStorage.setItem('yes_skincare_calendario_multiactivo', JSON.stringify(calendarioData));
    localStorage.setItem('yes_auto_acciones', JSON.stringify(accionesAutocuidado));
    localStorage.setItem('yes_auto_rutinas', JSON.stringify(rutinasAutocuidado));
    localStorage.setItem('yes_galeria_inspiracion', JSON.stringify(galeriaInspiracion));
  }, [activosSkincare, calendarioData, accionesAutocuidado, rutinasAutocuidado, galeriaInspiracion]);

  const mostrarToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2200);
  };

  const cardBg = tema === 'light' ? 'bg-white border-pink-200 text-zinc-900 shadow-sm' : 'bg-zinc-900 border-pink-500/20 text-white';
  const subText = tema === 'light' ? 'text-zinc-500' : 'text-zinc-400';
  const inputBg = tema === 'light' ? 'bg-pink-50/50 border-pink-200 text-zinc-900' : 'bg-zinc-950 border-zinc-800 text-white';
  const subCardBg = tema === 'light' ? 'bg-pink-50/40 border-pink-100 text-zinc-800' : 'bg-zinc-950/50 border-zinc-800 text-zinc-200';

  const convertirImagenABlob = (file: File): Promise<string> => {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(reader.result as string);
      reader.readAsDataURL(file);
    });
  };

  const registrarActividad = async (area: AreaEstilo, categoria: CategoriaRegistroEstilo, titulo: string, nota?: string) => {
    await db.registrosEstilo.add({ area, categoria, titulo, fecha: hoyISO, timestamp: Date.now(), nota });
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

  // Derivados
  const productosSkincare = productos.filter(p => p.area === 'skincare');
  const productosCabello = productos.filter(p => p.area === 'cabello');
  const armarioPrendas = productos.filter(p => p.area === 'estilo');
  const reaplicacionesSolHoy = registros.filter(r => r.area === 'skincare' && r.categoria === 'protector_solar' && r.fecha === hoyISO);

  // Generador de 7 días de la semana actual basado en fechaPlanBase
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

  // Calendario Multiactivo Piel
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
      const random = outfits[Math.floor(Math.random() * outfits.length)];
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
    <div className="max-w-md mx-auto space-y-4 font-sans pb-28 animate-fadeIn p-4 relative">
      
      {toast && (
        <div className="fixed top-5 left-1/2 -translate-x-1/2 z-[999999] bg-pink-500 text-white px-5 py-3 rounded-2xl shadow-xl text-xs font-black animate-bounce flex items-center gap-2">
          <span>✨</span>
          <span>{toast}</span>
        </div>
      )}

      {/* ========================================== */}
      {/* 1. DASHBOARD / HUB PRINCIPAL               */}
      {/* ========================================== */}
      {seccion === 'hub' && (
        <div className="space-y-4 animate-fadeIn">
          
          <div className={`p-5 rounded-3xl border shadow-sm flex justify-between items-center ${cardBg}`}>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={onVolver}
                className="w-9 h-9 rounded-2xl bg-pink-500/20 border border-pink-500/30 flex items-center justify-center text-pink-500 text-base font-bold hover:scale-105 transition"
              >
                ‹
              </button>
              <div>
                <h1 className="text-base font-black tracking-tight">🌷 Estilo & Yo</h1>
                <p className={`text-[11px] ${subText}`}>Cuida de ti. Exprésate. Siéntete tú.</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => { sound.playClick(); setSeccion('perfil_estilo'); }}
              className="px-3 py-1.5 rounded-xl bg-pink-500/10 text-pink-500 font-bold text-xs"
            >
              ✨ Para ti
            </button>
          </div>

          <div className={`p-4 rounded-3xl border space-y-2 ${
            tema === 'light' ? 'bg-gradient-to-br from-pink-50/80 via-rose-50/40 to-white border-pink-200' : 'bg-gradient-to-br from-purple-950/40 to-pink-950/30 border-pink-500/20'
          }`}>
            <div className="flex justify-between items-center">
              <h2 className="text-xs font-black uppercase tracking-wider text-pink-500">✨ Hoy ({formatearFecha(hoyISO)})</h2>
              <span className="text-[10px] bg-pink-500/10 text-pink-500 px-2 py-0.5 rounded-full font-bold">En curso</span>
            </div>
            <div className="grid grid-cols-2 gap-2 pt-1 text-xs">
              <div className="p-2 rounded-xl bg-white/60 dark:bg-zinc-900/60 border border-pink-100 dark:border-zinc-800 flex items-center justify-between">
                <span>☀️ Skincare AM</span>
                <span className="text-pink-500 font-bold">✓</span>
              </div>
              <div className="p-2 rounded-xl bg-white/60 dark:bg-zinc-900/60 border border-pink-100 dark:border-zinc-800 flex items-center justify-between">
                <span>💇🏻‍♀️ Cabello</span>
                <span className="text-purple-500 font-bold">○</span>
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
                className={`p-4 rounded-3xl border transition hover:scale-[1.02] hover:border-pink-500 flex flex-col items-center justify-center text-center ${cardBg}`}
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
              className={`p-3 rounded-2xl border text-left flex items-center gap-3 ${cardBg}`}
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
              className={`p-3 rounded-2xl border text-left flex items-center gap-3 ${cardBg}`}
            >
              <span className="text-xl">📸</span>
              <div>
                <h4 className="text-xs font-bold">Mi Armario</h4>
                <p className={`text-[9px] ${subText}`}>{armarioPrendas.length} prendas</p>
              </div>
            </button>
          </div>

          <p className="text-center text-xs text-pink-500 font-bold italic pt-2">
            “Cuidarme, expresarme y sentirme bien conmigo misma ✨🌷”
          </p>
        </div>
      )}

      {/* ========================================== */}
      {/* BIBLIOTECA & DESCUBRIMIENTOS GLOBAL 💡      */}
      {/* ========================================== */}
      {seccion === 'biblioteca_global' && (
        <div className="space-y-4 animate-fadeIn">
          <div className={`p-4 rounded-3xl border shadow-sm flex items-center justify-between ${cardBg}`}>
            <button onClick={() => setSeccion('hub')} className="text-xs font-black text-pink-500">‹ Volver</button>
            <span className="text-xs font-black uppercase tracking-wider text-pink-500">💡 Biblioteca & TikTok</span>
            <span className="w-6" />
          </div>

          <div className={`p-4 rounded-3xl border space-y-3 ${cardBg}`}>
            <h3 className="text-xs font-black uppercase text-pink-500">📌 Guardar inspiración de TikTok / IG / YouTube</h3>
            <p className={`text-[11px] ${subText}`}>Guarda cualquier rutina, outfit, peinado o tip para probarlo cuando quieras.</p>

            <div className="space-y-2 pt-1 text-xs">
              <input type="text" placeholder="Título (ej. Outfit para universidad)..." value={libTitulo} onChange={e => setLibTitulo(e.target.value)} className={`w-full p-2.5 rounded-xl border outline-none ${inputBg}`} />
              <div className="grid grid-cols-2 gap-2">
                <select value={libArea} onChange={e => setLibArea(e.target.value as any)} className={`p-2.5 rounded-xl border outline-none ${inputBg}`}>
                  <option value="skincare">🧴 Piel / Skincare</option>
                  <option value="cabello">💇🏻‍♀️ Cabello</option>
                  <option value="autocuidado">🫧 Autocuidado</option>
                  <option value="estilo">👗 Estilo / Outfit</option>
                  <option value="maquillaje">💄 Maquillaje</option>
                  <option value="general">✨ General</option>
                </select>
                <select value={libFuente} onChange={e => setLibFuente(e.target.value as any)} className={`p-2.5 rounded-xl border outline-none ${inputBg}`}>
                  <option value="TikTok">TikTok</option>
                  <option value="Instagram">Instagram</option>
                  <option value="YouTube">YouTube</option>
                  <option value="Enlace">Enlace</option>
                  <option value="Nota">Nota</option>
                </select>
              </div>
              <input type="text" placeholder="Objetivo o Tag (Ej. Universidad, Frizz)..." value={libObjetivo} onChange={e => setLibObjetivo(e.target.value)} className={`w-full p-2.5 rounded-xl border outline-none ${inputBg}`} />
              <textarea placeholder="Notas, pasos o detalles..." value={libNotas} onChange={e => setLibNotas(e.target.value)} className={`w-full p-2.5 rounded-xl border outline-none resize-none h-20 ${inputBg}`} />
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
                  setLibTitulo(''); setLibObjetivo(''); setLibNotas('');
                  sound.playPorNombre('chime_floral');
                  mostrarToast('💡 Idea guardada en biblioteca');
                }}
                className="w-full py-2.5 bg-pink-500 text-white rounded-xl font-black shadow-md"
              >
                + Guardar en mi biblioteca 📌
              </button>
            </div>
          </div>

          <div className={`p-4 rounded-3xl border space-y-3 ${cardBg}`}>
            <h3 className="text-xs font-black uppercase text-pink-500">📚 Mis Descubrimientos ({bibliotecaGlobal.length})</h3>
            <div className="space-y-3 text-xs">
              {bibliotecaGlobal.length === 0 ? (
                <p className={`text-xs ${subText} italic`}>Aún no has guardado ninguna idea. ¡Agrega tu primera inspiración arriba! ✨</p>
              ) : (
                bibliotecaGlobal.map(item => (
                  <div key={item.id} className={`p-3 rounded-2xl border space-y-1.5 ${subCardBg}`}>
                    <div className="flex justify-between items-center">
                      <span className="font-bold text-sm">{item.titulo}</span>
                      <button type="button" onClick={() => db.bibliotecaEstilo.delete(item.id!)} className="text-zinc-400 hover:text-rose-500 font-bold">✕</button>
                    </div>
                    <div className="flex gap-2 text-[10px]">
                      <span className="px-2 py-0.5 rounded bg-pink-500/10 text-pink-600 dark:text-pink-300 font-bold uppercase">{item.area}</span>
                      <span className="px-2 py-0.5 rounded bg-purple-500/10 text-purple-600 dark:text-purple-300 font-bold">{item.fuente}</span>
                      <span className="px-2 py-0.5 rounded bg-amber-500/10 text-amber-600 font-bold">📌 {item.objetivoOTag}</span>
                    </div>
                    {item.notas && <p className={subText}>{item.notas}</p>}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* ========================================== */}
      {/* 2. SECCIÓN PIEL & SKINCARE                  */}
      {/* ========================================== */}
      {seccion === 'piel' && (
        <div className="space-y-4 animate-fadeIn">
          <div className={`p-4 rounded-3xl border shadow-sm flex items-center justify-between ${cardBg}`}>
            <button onClick={() => setSeccion('hub')} className="text-xs font-black text-pink-500">‹ Volver</button>
            <span className="text-xs font-black uppercase tracking-wider text-pink-500">🧴 Piel & Skincare</span>
            <span className="w-6" />
          </div>

          <div className={`p-4 rounded-3xl border space-y-2 ${cardBg}`}>
            <h3 className="text-xs font-black uppercase text-pink-500">💡 Mis Ideas de Piel (TikTok / IG)</h3>
            <div className="space-y-2 text-xs">
              {bibliotecaGlobal.filter(b => b.area === 'skincare' || b.area === 'general').length === 0 ? (
                <p className={`text-[11px] italic ${subText}`}>No hay ideas de skincare guardadas aún.</p>
              ) : (
                bibliotecaGlobal.filter(b => b.area === 'skincare' || b.area === 'general').map(b => (
                  <div key={b.id} className={`p-2.5 rounded-xl border flex justify-between items-center ${subCardBg}`}>
                    <span>✨ <b>{b.titulo}</b> <span className="text-[10px] opacity-70">({b.fuente})</span></span>
                    <button type="button" onClick={() => db.bibliotecaEstilo.delete(b.id!)} className="text-zinc-400 hover:text-rose-500 text-xs font-bold">✕</button>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className={`p-4 rounded-3xl border space-y-3 ${cardBg}`}>
            <div className="flex justify-between items-center">
              <div>
                <h3 className="text-xs font-black uppercase tracking-wider text-pink-500">📅 Calendario de Activos (Skincare)</h3>
                <p className={`text-[10px] capitalize ${subText}`}>{tituloPeriodoCal}</p>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setVistaCal(vistaCal === '2semanas' ? 'mes' : '2semanas')}
                  className="px-2 py-1 bg-pink-500/10 text-pink-500 rounded-lg text-[10px] font-bold"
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
                  className={`w-7 h-7 rounded-lg flex items-center justify-center font-bold text-xs ${tema === 'light' ? 'bg-pink-100 text-pink-600' : 'bg-zinc-800 text-pink-400'}`}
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
                  className={`w-7 h-7 rounded-lg flex items-center justify-center font-bold text-xs ${tema === 'light' ? 'bg-pink-100 text-pink-600' : 'bg-zinc-800 text-pink-400'}`}
                >
                  ›
                </button>
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5 pt-1">
              {activosSkincare.map((act) => (
                <div
                  key={act.id}
                  className={`px-2.5 py-1 rounded-xl text-[10px] font-bold text-white flex items-center gap-1.5 transition ${activoSelId === act.id ? 'ring-2 ring-pink-500 scale-105' : 'opacity-75'}`}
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
                    className="hover:text-zinc-200 font-bold ml-0.5"
                  >
                    ✕
                  </button>
                </div>
              ))}
            </div>

            <div className="flex gap-2 pt-2 border-t border-pink-100 dark:border-zinc-800">
              <input
                type="text"
                placeholder="Nuevo activo (Ej. Niacinamida)..."
                value={nuevoActivoNom}
                onChange={e => setNuevoActivoNom(e.target.value)}
                className={`flex-1 p-2 rounded-xl border text-xs outline-none ${inputBg}`}
              />
              <input
                type="color"
                value={nuevoActivoCol}
                onChange={e => setNuevoActivoCol(e.target.value)}
                className="w-9 h-9 p-1 rounded-xl bg-transparent cursor-pointer border"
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
                className="px-3 py-2 bg-pink-500 text-white rounded-xl text-xs font-bold"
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
                    className={`py-2 rounded-xl font-bold text-xs flex flex-col items-center justify-center transition relative ${
                      esHoy
                        ? 'border-2 border-pink-500 bg-pink-100/60 dark:bg-pink-950/40'
                        : tema === 'light' ? 'bg-pink-50/60 text-zinc-800' : 'bg-zinc-800/40 text-zinc-300'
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

            <div className="pt-2 border-t border-pink-100 dark:border-zinc-800 flex flex-wrap gap-3 text-[10px]">
              {activosSkincare.map((a) => (
                <div key={a.id} className="flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: a.color }} />
                  <span className="font-semibold">{a.nombre}</span>
                </div>
              ))}
            </div>
          </div>

          <div className={`p-4 rounded-3xl border space-y-3 ${tema === 'light' ? 'bg-amber-50/80 border-amber-200 text-zinc-900' : 'bg-amber-950/30 border-amber-500/30 text-white'}`}>
            <div className="flex justify-between items-center">
              <div>
                <h3 className="text-xs font-black uppercase text-amber-600 dark:text-amber-400">☀️ Reaplicación de Bloqueador</h3>
                <p className="text-[10px] text-zinc-500">Hoy: {reaplicacionesSolHoy.length} reaplicaciones</p>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="time"
                  value={horaSunscreen}
                  onChange={(e) => setHoraSunscreen(e.target.value)}
                  className={`p-1.5 rounded-xl border text-xs font-bold text-center outline-none ${tema === 'light' ? 'bg-white border-amber-300 text-zinc-900' : 'bg-zinc-900 border-amber-500/40 text-white'}`}
                />
                <button
                  type="button"
                  onClick={() => registrarActividad('skincare', 'protector_solar', `☀️ Protector solar reaplicado a las ${horaSunscreen}`)}
                  className="px-3 py-2 bg-amber-500 text-white rounded-xl text-xs font-black shadow-md"
                >
                  Registrar ⏰
                </button>
              </div>
            </div>

            {reaplicacionesSolHoy.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-2 border-t border-amber-200/50">
                {reaplicacionesSolHoy.map((r) => (
                  <span key={r.id} className="px-2.5 py-1 rounded-lg bg-amber-500/20 text-amber-800 dark:text-amber-300 font-bold text-[11px] flex items-center gap-1.5">
                    <span>🕒</span> {r.titulo.replace('☀️ Protector solar reaplicado a las ', '')}
                    <button type="button" onClick={() => eliminarRegistro(r.id)} className="text-amber-900 dark:text-amber-200 hover:text-rose-500 ml-1 font-bold">✕</button>
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className={`p-4 rounded-3xl border space-y-3 ${cardBg}`}>
            <h3 className="text-xs font-black uppercase tracking-wider text-pink-500">☀️ Rutina de Mañana (AM)</h3>
            <div className="space-y-2 text-xs">
              {pasosAM.map((paso, idx) => {
                const tituloReg = `☀️ AM · ${paso}`;
                const regHoy = registros.find(r => r.area === 'skincare' && r.fecha === hoyISO && r.titulo === tituloReg);
                const hecho = !!regHoy;

                return (
                  <div key={idx} className={`p-2.5 rounded-2xl border flex justify-between items-center transition ${hecho ? 'bg-pink-500/10 border-pink-300 text-pink-900 dark:text-pink-200' : subCardBg}`}>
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
                        className={`px-2.5 py-1 rounded-xl text-[10px] font-bold transition ${
                          hecho ? 'bg-pink-500 text-white hover:bg-pink-600' : 'bg-pink-500/10 text-pink-600 dark:text-pink-400 hover:bg-pink-500/20'
                        }`}
                      >
                        {hecho ? 'Hecho ✓ (Desmarcar)' : 'Registrar ✓'}
                      </button>
                      <button type="button" onClick={() => setPasosAM(pasosAM.filter((_, i) => i !== idx))} className="text-zinc-400 hover:text-rose-500">✕</button>
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="flex gap-2 pt-1">
              <input value={tipoPasoSkin === 'am' ? nuevoPasoSkin : ''} onChange={e => { setTipoPasoSkin('am'); setNuevoPasoSkin(e.target.value); }} placeholder="Nuevo paso AM..." className={`flex-1 p-2 rounded-xl border text-xs outline-none ${inputBg}`} />
              <button type="button" onClick={() => { if (!nuevoPasoSkin.trim() || tipoPasoSkin !== 'am') return; setPasosAM([...pasosAM, nuevoPasoSkin.trim()]); setNuevoPasoSkin(''); mostrarToast('✨ Paso AM añadido'); }} className="px-3 py-2 bg-pink-500 text-white font-black text-xs rounded-xl">+</button>
            </div>
          </div>

          <div className={`p-4 rounded-3xl border space-y-3 ${cardBg}`}>
            <h3 className="text-xs font-black uppercase tracking-wider text-purple-500 dark:text-purple-400">🌙 Rutina de Noche (PM)</h3>
            <div className="space-y-2 text-xs">
              {pasosPM.map((paso, idx) => {
                const tituloReg = `🌙 PM · ${paso}`;
                const regHoy = registros.find(r => r.area === 'skincare' && r.fecha === hoyISO && r.titulo === tituloReg);
                const hecho = !!regHoy;

                return (
                  <div key={idx} className={`p-2.5 rounded-2xl border flex justify-between items-center transition ${hecho ? 'bg-purple-500/10 border-purple-300 text-purple-900 dark:text-purple-200' : subCardBg}`}>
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
                        className={`px-2.5 py-1 rounded-xl text-[10px] font-bold transition ${
                          hecho ? 'bg-purple-600 text-white hover:bg-purple-700' : 'bg-purple-500/10 text-purple-600 dark:text-purple-400 hover:bg-purple-500/20'
                        }`}
                      >
                        {hecho ? 'Hecho ✓ (Desmarcar)' : 'Registrar ✓'}
                      </button>
                      <button type="button" onClick={() => setPasosPM(pasosPM.filter((_, i) => i !== idx))} className="text-zinc-400 hover:text-rose-500">✕</button>
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="flex gap-2 pt-1">
              <input value={tipoPasoSkin === 'pm' ? nuevoPasoSkin : ''} onChange={e => { setTipoPasoSkin('pm'); setNuevoPasoSkin(e.target.value); }} placeholder="Nuevo paso PM..." className={`flex-1 p-2 rounded-xl border text-xs outline-none ${inputBg}`} />
              <button type="button" onClick={() => { if (!nuevoPasoSkin.trim() || tipoPasoSkin !== 'pm') return; setPasosPM([...pasosPM, nuevoPasoSkin.trim()]); setNuevoPasoSkin(''); mostrarToast('✨ Paso PM añadido'); }} className="px-3 py-2 bg-purple-600 text-white font-black text-xs rounded-xl">+</button>
            </div>
          </div>

          <div className={`p-4 rounded-3xl border space-y-3 ${cardBg}`}>
            <h3 className="text-xs font-black uppercase tracking-wider text-pink-500">🛍️ Mis Productos de Piel ({productosSkincare.length})</h3>
            <div className="space-y-2 text-xs">
              {productosSkincare.map(prod => (
                <div key={prod.id} className={`flex justify-between items-center p-2 rounded-xl border ${subCardBg}`}>
                  <span><b>{prod.categoria}</b> · {prod.nombre}</span>
                  <button type="button" onClick={() => eliminarProducto(prod.id)} className="text-zinc-400 hover:text-rose-500 text-xs">✕</button>
                </div>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-2 pt-2">
              <input type="text" placeholder="Categoría..." value={nuevaCatProd} onChange={e => setNuevaCatProd(e.target.value)} className={`p-2 rounded-xl border text-xs outline-none ${inputBg}`} />
              <input type="text" placeholder="Nombre..." value={nuevoNombreProd} onChange={e => setNuevoNombreProd(e.target.value)} className={`p-2 rounded-xl border text-xs outline-none ${inputBg}`} />
            </div>
            <button
              type="button"
              onClick={async () => {
                if (!nuevoNombreProd.trim()) return;
                await db.productosEstilo.add({ area: 'skincare', categoria: nuevaCatProd, nombre: nuevoNombreProd.trim(), creadoEn: Date.now() });
                setNuevoNombreProd('');
                sound.playPorNombre('chime_floral');
                mostrarToast('✨ Producto guardado');
              }}
              className="w-full py-2 bg-pink-500 text-white rounded-xl text-xs font-black"
            >
              + Agregar producto de piel
            </button>
          </div>
        </div>
      )}

      {/* ========================================== */}
      {/* 3. SECCIÓN CABELLO PRO (PLANIFICADOR 7 DÍAS) */}
      {/* ========================================== */}
      {seccion === 'cabello' && (
        <div className="space-y-4 animate-fadeIn">
          <div className={`p-4 rounded-3xl border shadow-sm flex items-center justify-between ${cardBg}`}>
            <button onClick={() => setSeccion('hub')} className="text-xs font-black text-pink-500">‹ Volver</button>
            <span className="text-xs font-black uppercase tracking-wider text-purple-500">💇🏻‍♀️ Cabello Pro</span>
            <span className="w-6" />
          </div>

          <div className="grid grid-cols-4 gap-1 bg-purple-500/10 p-1.5 rounded-2xl text-[11px] font-bold text-center">
            {[
              { id: 'semana' as SubCabelloTab, label: '📅 Plan 7 Días' },
              { id: 'rutinas' as SubCabelloTab, label: '🧩 Rutinas' },
              { id: 'productos' as SubCabelloTab, label: '🧴 Prod.' },
              { id: 'recetas' as SubCabelloTab, label: '🍃 Recetas' },
            ].map(tab => (
              <button
                key={tab.id}
                type="button"
                onClick={() => { sound.playClick(); setSubCabello(tab.id); }}
                className={`py-2 rounded-xl transition ${subCabello === tab.id ? 'bg-purple-600 text-white shadow-sm' : 'text-purple-600 dark:text-purple-300 hover:bg-purple-500/10'}`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {subCabello === 'semana' && (
            <div className={`p-4 rounded-3xl border space-y-3 ${cardBg}`}>
              <div className="flex justify-between items-center">
                <div>
                  <h3 className="text-xs font-black uppercase text-purple-600 dark:text-purple-400">📅 Planificador Semanal (7 Días)</h3>
                  <p className={`text-[10px] ${subText}`}>Visualiza toda tu semana de Lunes a Domingo y planifica en orden.</p>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      const prev = new Date(fechaPlanBase);
                      prev.setDate(prev.getDate() - 7);
                      setFechaPlanBase(prev);
                    }}
                    className={`w-7 h-7 rounded-lg flex items-center justify-center font-bold text-xs ${tema === 'light' ? 'bg-purple-100 text-purple-600' : 'bg-zinc-800 text-purple-400'}`}
                  >
                    ‹
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const next = new Date(fechaPlanBase);
                      next.setDate(next.getDate() + 7);
                      setFechaPlanBase(next);
                    }}
                    className={`w-7 h-7 rounded-lg flex items-center justify-center font-bold text-xs ${tema === 'light' ? 'bg-purple-100 text-purple-600' : 'bg-zinc-800 text-purple-400'}`}
                  >
                    ›
                  </button>
                </div>
              </div>

              {/* Vista de los 7 días de la semana */}
              <div className="space-y-2 pt-1 text-xs">
                {diasSemanaPlan.map(dia => {
                  const planDia = planCabelloDb.filter(p => p.fechaISO === dia.fechaIso);
                  const ideasCabello = bibliotecaGlobal.filter(b => b.area === 'cabello' || b.area === 'general');
                  const esHoy = dia.fechaIso === hoyISO;

                  return (
                    <div key={dia.fechaIso} className={`p-3 rounded-2xl border space-y-2 ${esHoy ? 'border-2 border-purple-500 bg-purple-50/50 dark:bg-purple-950/30' : subCardBg}`}>
                      <div className="flex justify-between items-center font-bold text-purple-600 dark:text-purple-300">
                        <span>🗓️ {dia.nombreDia} ({dia.etiqueta}) {esHoy && <span className="text-[9px] bg-purple-600 text-white px-2 py-0.5 rounded-full ml-1">Hoy</span>}</span>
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
                          className="p-1 rounded-lg border text-[11px] bg-white dark:bg-zinc-900 outline-none max-w-[150px] truncate"
                          defaultValue=""
                        >
                          <option value="" disabled>+ Planificar...</option>
                          <optgroup label="🧩 Mis Rutinas">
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
                        <div className="space-y-1.5">
                          {planDia.map(p => (
                            <div key={p.id} className="flex justify-between items-center bg-white dark:bg-zinc-900 p-2 rounded-xl border">
                              <span className={p.completado ? 'line-through opacity-70' : 'font-semibold'}>💇🏻‍♀️ {p.tituloActividad}</span>
                              <div className="flex items-center gap-1.5">
                                {!p.completado ? (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const rutinaMatch = rutinasCabelloDb.find(r => r.nombre === p.tituloActividad);
                                      if (rutinaMatch) {
                                        setRutinaActivaEjecucion({ id: p.id!, nombre: rutinaMatch.nombre, pasos: rutinaMatch.pasos });
                                        setPasosEjecutadosMap({});
                                      } else {
                                        mostrarToast('✨ Actividad completada');
                                        db.planCabello.update(p.id!, { completado: true });
                                      }
                                    }}
                                    className="px-2.5 py-1 bg-purple-600 text-white rounded-lg text-[10px] font-bold"
                                  >
                                    ▶ Comenzar
                                  </button>
                                ) : (
                                  <span className="text-[10px] text-emerald-500 font-bold">Completado ✓</span>
                                )}
                                <button type="button" onClick={() => db.planCabello.delete(p.id!)} className="text-zinc-400 hover:text-rose-500 text-xs">✕</button>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {rutinaActivaEjecucion && (
            <div className="fixed inset-0 z-[999999] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 animate-fadeIn">
              <div className={`max-w-sm w-full p-6 rounded-3xl border shadow-2xl space-y-4 ${cardBg}`}>
                <div className="flex justify-between items-center">
                  <h3 className="text-sm font-black text-purple-600 dark:text-purple-400">▶ Ejecutando: {rutinaActivaEjecucion.nombre}</h3>
                  <button type="button" onClick={() => setRutinaActivaEjecucion(null)} className="text-zinc-400 hover:text-rose-500 font-bold">✕</button>
                </div>
                <p className={`text-[11px] ${subText}`}>Marca cada paso conforme lo vayas realizando:</p>

                <div className="space-y-2 text-xs max-h-60 overflow-y-auto pr-1">
                  {rutinaActivaEjecucion.pasos.map((paso, idx) => {
                    const hecho = pasosEjecutadosMap[paso] || false;
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setPasosEjecutadosMap({ ...pasosEjecutadosMap, [paso]: !hecho })}
                        className={`w-full p-2.5 rounded-xl border text-left flex justify-between items-center transition ${hecho ? 'bg-purple-500/10 border-purple-300 line-through opacity-80' : subCardBg}`}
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
                  className="w-full py-2.5 bg-purple-600 text-white rounded-xl text-xs font-black shadow-md"
                >
                  ✅ Rutina Completada
                </button>
              </div>
            </div>
          )}

          {mostrarModalEval && (
            <div className="fixed inset-0 z-[999999] bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 animate-fadeIn">
              <div className={`max-w-sm w-full p-6 rounded-3xl border shadow-2xl space-y-4 ${cardBg}`}>
                <h3 className="text-sm font-black text-purple-600 dark:text-purple-400">✨ ¿Cómo funcionó tu rutina?</h3>
                <div className="flex justify-center gap-2 text-2xl py-2">
                  {[1, 2, 3, 4, 5].map(star => (
                    <button key={star} type="button" onClick={() => setEstrellasEval(star)} className={star <= estrellasEval ? 'text-amber-400 scale-110' : 'text-zinc-300'}>★</button>
                  ))}
                </div>
                <textarea
                  placeholder="¿Te gustó? ¿Cómo quedó tu cabello?"
                  value={comentarioEval}
                  onChange={e => setComentarioEval(e.target.value)}
                  className={`w-full p-2.5 rounded-xl border text-xs outline-none resize-none h-20 ${inputBg}`}
                />
                <button
                  type="button"
                  onClick={async () => {
                    if (rutinaActivaEjecucion) {
                      await db.planCabello.update(rutinaActivaEjecucion.id, {
                        completado: true,
                        evaluacion: { estrellas: estrellasEval, gusta: true, repetir: true, comentario: comentarioEval }
                      });
                      await registrarActividad('cabello', 'rutina', `💇🏻‍♀️ Rutina completada: ${rutinaActivaEjecucion.nombre}`, `Calificación: ${estrellasEval}★`);
                    }
                    setRutinaActivaEjecucion(null);
                    setMostrarModalEval(false);
                    setComentarioEval('');
                    mostrarToast('🎉 ¡Evaluación guardada con éxito!');
                  }}
                  className="w-full py-2.5 bg-purple-600 text-white rounded-xl text-xs font-black shadow-md"
                >
                  Guardar y finalizar 💖
                </button>
              </div>
            </div>
          )}

          {subCabello === 'rutinas' && (
            <div className={`p-4 rounded-3xl border space-y-3 ${cardBg}`}>
              <h3 className="text-xs font-black uppercase text-purple-600 dark:text-purple-400">🧩 Mis Rutinas Capilares ({rutinasCabelloDb.length})</h3>
              <div className="space-y-3 text-xs">
                {rutinasCabelloDb.map(rut => (
                  <div key={rut.id} className={`p-3 rounded-2xl border space-y-2 ${subCardBg}`}>
                    <div className="flex justify-between items-center">
                      <div>
                        <span className="font-bold text-sm">{rut.nombre}</span>
                        <span className="block text-[10px] text-purple-600 dark:text-purple-400 font-semibold">{rut.tipo} · 🎯 {rut.objetivo}</span>
                      </div>
                      <button type="button" onClick={() => db.rutinasCabello.delete(rut.id!)} className="text-zinc-400 hover:text-rose-500 font-bold">✕</button>
                    </div>
                    <ul className="list-disc pl-4 space-y-0.5 text-[11px] opacity-80">
                      {rut.pasos.map((p, i) => <li key={i}>{p}</li>)}
                    </ul>
                  </div>
                ))}
              </div>

              <div className="space-y-2 pt-2 border-t border-purple-100 dark:border-zinc-800 text-xs">
                <input type="text" placeholder="Nombre de la rutina (ej. Rutina anti-frizz)..." value={rutinaNombre} onChange={e => setRutinaNombre(e.target.value)} className={`w-full p-2 rounded-xl border outline-none ${inputBg}`} />
                <div className="grid grid-cols-2 gap-2">
                  <select value={rutinaTipo} onChange={e => setRutinaTipo(e.target.value as any)} className={`p-2 rounded-xl border outline-none ${inputBg}`}>
                    <option value="Lavado">Lavado</option>
                    <option value="Definición">Definición</option>
                    <option value="Tratamiento">Tratamiento</option>
                    <option value="Refresh">Refresh</option>
                    <option value="Especial">Especial</option>
                  </select>
                  <input type="text" placeholder="Objetivo..." value={rutinaObjetivo} onChange={e => setRutinaObjetivo(e.target.value)} className={`w-full p-2 rounded-xl border outline-none ${inputBg}`} />
                </div>
                <div className="space-y-1">
                  <p className="font-bold text-[11px]">Pasos de la rutina:</p>
                  {pasosRutinaCabello.map((paso, idx) => (
                    <div key={idx} className="flex justify-between items-center p-1.5 rounded-lg border bg-white dark:bg-zinc-900">
                      <span>{idx + 1}. {paso}</span>
                      <button type="button" onClick={() => setPasosRutinaCabello(pasosRutinaCabello.filter((_, i) => i !== idx))} className="text-zinc-400 hover:text-rose-500 text-[10px]">✕</button>
                    </div>
                  ))}
                  <div className="flex gap-2 pt-1">
                    <input type="text" placeholder="Añadir paso..." value={nuevoPasoCabello} onChange={e => setNuevoPasoCabello(e.target.value)} className={`flex-1 p-2 rounded-xl border outline-none ${inputBg}`} />
                    <button type="button" onClick={() => { if (!nuevoPasoCabello.trim()) return; setPasosRutinaCabello([...pasosRutinaCabello, nuevoPasoCabello.trim()]); setNuevoPasoCabello(''); }} className="px-3 py-2 bg-purple-600 text-white font-bold rounded-xl">+</button>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    if (!rutinaNombre.trim()) return;
                    await db.rutinasCabello.add({ nombre: rutinaNombre.trim(), tipo: rutinaTipo, objetivo: rutinaObjetivo, pasos: pasosRutinaCabello, frecuente: true });
                    setRutinaNombre(''); setPasosRutinaCabello(['Shampoo', 'Acondicionador']);
                    sound.playPorNombre('chime_floral');
                    mostrarToast('🧩 Rutina guardada');
                  }}
                  className="w-full py-2.5 bg-purple-600 text-white rounded-xl text-xs font-black shadow-md"
                >
                  + Guardar nueva rutina
                </button>
              </div>
            </div>
          )}

          {subCabello === 'productos' && (
            <div className={`p-4 rounded-3xl border space-y-3 ${cardBg}`}>
              <h3 className="text-xs font-black uppercase text-purple-600 dark:text-purple-400">🧴 Mis Productos de Cabello</h3>
              <div className="space-y-2 text-xs">
                {productosCabello.map(prod => (
                  <div key={prod.id} className={`flex justify-between items-center p-2.5 rounded-xl border ${subCardBg}`}>
                    <div>
                      <span className="font-bold block"><b>{prod.categoria}</b> · {prod.nombre}</span>
                      {prod.notas && <span className={`text-[10px] ${subText}`}>💡 {prod.notas}</span>}
                    </div>
                    <button type="button" onClick={() => eliminarProducto(prod.id)} className="text-zinc-400 hover:text-rose-500 text-xs font-bold">✕</button>
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-2 gap-2 pt-2 text-xs">
                <input type="text" placeholder="Categoría (Shampoo)..." value={nuevaCatProd} onChange={e => setNuevaCatProd(e.target.value)} className={`p-2 rounded-xl border outline-none ${inputBg}`} />
                <input type="text" placeholder="Nombre del producto..." value={nuevoNombreProd} onChange={e => setNuevoNombreProd(e.target.value)} className={`p-2 rounded-xl border outline-none ${inputBg}`} />
              </div>
              <button
                type="button"
                onClick={async () => {
                  if (!nuevoNombreProd.trim()) return;
                  await db.productosEstilo.add({ area: 'cabello', categoria: nuevaCatProd, nombre: nuevoNombreProd.trim(), creadoEn: Date.now() });
                  setNuevoNombreProd('');
                  sound.playPorNombre('chime_floral');
                  mostrarToast('🧴 Producto de cabello guardado');
                }}
                className="w-full py-2.5 bg-purple-600 text-white rounded-xl text-xs font-black"
              >
                + Guardar producto
              </button>
            </div>
          )}

          {subCabello === 'recetas' && (
            <div className={`p-4 rounded-3xl border space-y-3 ${cardBg}`}>
              <h3 className="text-xs font-black uppercase text-purple-600 dark:text-purple-400">🍃 Recetas & Tratamientos Caseros ({recetasCabelloDb.length})</h3>
              <div className="space-y-3 text-xs">
                {recetasCabelloDb.map(rc => (
                  <div key={rc.id} className={`p-3 rounded-2xl border space-y-1.5 ${subCardBg}`}>
                    <div className="flex justify-between items-center">
                      <span className="font-bold text-sm">{rc.nombre}</span>
                      <button type="button" onClick={() => db.recetasCabello.delete(rc.id!)} className="text-zinc-400 hover:text-rose-500 font-bold">✕</button>
                    </div>
                    <p className="text-[10px] text-purple-600 dark:text-purple-400 font-bold">🎯 {rc.objetivo}</p>
                    <p className={subText}><b>Ingredientes:</b> {rc.ingredientes.join(', ')}</p>
                    <p className={subText}><b>Preparación:</b> {rc.preparacion}</p>
                  </div>
                ))}
              </div>

              <div className="space-y-2 pt-2 border-t border-purple-100 dark:border-zinc-800 text-xs">
                <input type="text" placeholder="Nombre de mascarilla casera..." value={recetaNombre} onChange={e => setRecetaNombre(e.target.value)} className={`w-full p-2 rounded-xl border outline-none ${inputBg}`} />
                <input type="text" placeholder="Objetivo (Hidratación, Brillo...)" value={recetaObjetivo} onChange={e => setRecetaObjetivo(e.target.value)} className={`w-full p-2 rounded-xl border outline-none ${inputBg}`} />
                <textarea placeholder="Ingredientes (separados por coma)..." value={recetaIngredientes} onChange={e => setRecetaIngredientes(e.target.value)} className={`w-full p-2 rounded-xl border outline-none resize-none ${inputBg}`} />
                <textarea placeholder="Preparación y modo de uso..." value={recetaPrep} onChange={e => setRecetaPrep(e.target.value)} className={`w-full p-2 rounded-xl border outline-none resize-none ${inputBg}`} />
                <button
                  type="button"
                  onClick={async () => {
                    if (!recetaNombre.trim()) return;
                    await db.recetasCabello.add({
                      nombre: recetaNombre.trim(),
                      objetivo: recetaObjetivo,
                      ingredientes: recetaIngredientes.split(',').map(s => s.trim()),
                      preparacion: recetaPrep.trim(),
                      estado: 'Por probar'
                    });
                    setRecetaNombre(''); setRecetaIngredientes(''); setRecetaPrep('');
                    sound.playPorNombre('chime_floral');
                    mostrarToast('🍃 Receta guardada');
                  }}
                  className="w-full py-2.5 bg-purple-600 text-white rounded-xl text-xs font-black shadow-md"
                >
                  + Guardar receta capilar
                </button>
              </div>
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
            <button onClick={() => setSeccion('hub')} className="text-xs font-black text-pink-500">‹ Volver</button>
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
                  <div key={b.id} className={`p-2.5 rounded-xl border flex justify-between items-center ${subCardBg}`}>
                    <span>✨ <b>{b.titulo}</b> <span className="text-[10px] opacity-70">({b.fuente})</span></span>
                    <button type="button" onClick={() => db.bibliotecaEstilo.delete(b.id!)} className="text-zinc-400 hover:text-rose-500 text-xs font-bold">✕</button>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className={`p-4 rounded-3xl border space-y-4 ${cardBg}`}>
            <h3 className="text-xs font-black uppercase tracking-wider text-rose-500">🌸 Mis Rutinas de Autocuidado</h3>
            
            {rutinasAutocuidado.map(rutina => (
              <div key={rutina.id} className={`p-3.5 rounded-2xl border space-y-2.5 ${subCardBg}`}>
                <div className="flex justify-between items-center">
                  <span className="font-black text-xs text-rose-600 dark:text-rose-400">{rutina.titulo}</span>
                  <button
                    type="button"
                    onClick={() => {
                      setRutinasAutocuidado(rutinasAutocuidado.filter(r => r.id !== rutina.id));
                      mostrarToast('Rutina eliminada');
                    }}
                    className="text-zinc-400 hover:text-rose-500 text-xs font-bold"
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
                      <div key={accId} className={`p-2.5 rounded-xl border flex justify-between items-center text-xs transition ${hecho ? 'bg-rose-500/10 border-rose-300 text-rose-900 dark:text-rose-200' : 'bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800'}`}>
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
                          className={`px-2.5 py-1 rounded-xl text-[10px] font-bold transition ${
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

            <div className="space-y-2 pt-2 border-t border-rose-100 dark:border-zinc-800 text-xs">
              <input
                type="text"
                placeholder="Título de nueva rutina (Ej. Domingo de reset)..."
                value={nuevaRutinaTitulo}
                onChange={e => setNuevaRutinaTitulo(e.target.value)}
                className={`w-full p-2 rounded-xl border outline-none ${inputBg}`}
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
                className="w-full py-2 bg-rose-500 text-white rounded-xl text-xs font-black"
              >
                + Crear nueva rutina
              </button>
            </div>
          </div>

          <div className={`p-4 rounded-3xl border space-y-3 ${cardBg}`}>
            <h3 className="text-xs font-black uppercase tracking-wider text-rose-500">✨ Mis Acciones y Hábitos ({accionesAutocuidado.length})</h3>
            <div className="space-y-2 text-xs">
              {accionesAutocuidado.map(acc => (
                <div key={acc.id} className="flex justify-between items-center p-2 rounded-xl border border-rose-100 dark:border-zinc-800">
                  <span>{acc.icono || '✨'} <b>{acc.nombre}</b> <span className="text-[10px] opacity-70">({acc.categoria})</span></span>
                  <button type="button" onClick={() => { setAccionesAutocuidado(accionesAutocuidado.filter(a => a.id !== acc.id)); mostrarToast('Acción eliminada'); }} className="text-zinc-400 hover:text-rose-500 text-xs font-bold">✕</button>
                </div>
              ))}
            </div>

            <div className="space-y-2 pt-2 border-t border-rose-100 dark:border-zinc-800 text-xs">
              <div className="grid grid-cols-3 gap-2">
                <input type="text" placeholder="Emoji" value={nuevoIconoAccion} onChange={e => setNuevoIconoAccion(e.target.value)} className={`p-2 rounded-xl border outline-none text-center ${inputBg}`} maxLength={2} />
                <input type="text" placeholder="Nombre de acción..." value={nuevoNombreAccion} onChange={e => setNuevoNombreAccion(e.target.value)} className={`col-span-2 p-2 rounded-xl border outline-none ${inputBg}`} />
              </div>
              <select value={nuevaCatAccion} onChange={e => setNuevaCatAccion(e.target.value)} className={`w-full p-2 rounded-xl border outline-none ${inputBg}`}>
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
                className="w-full py-2 bg-rose-500 text-white rounded-xl text-xs font-black"
              >
                + Agregar acción de autocuidado
              </button>
            </div>
          </div>

          <div className={`p-4 rounded-3xl border space-y-3 ${cardBg}`}>
            <h3 className="text-xs font-black text-rose-500">📸 Galería de Inspiración & Resultados</h3>
            <label className="w-full h-24 rounded-2xl border-2 border-dashed border-rose-300 flex items-center justify-center cursor-pointer overflow-hidden text-xs text-rose-500 font-bold bg-rose-50/20">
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
                <div key={idx} className="relative w-full h-20 rounded-xl overflow-hidden border">
                  <img src={img} alt="" className="w-full h-full object-cover" />
                  <button type="button" onClick={() => setGaleriaInspiracion(galeriaInspiracion.filter((_, i) => i !== idx))} className="absolute top-1 right-1 bg-black/60 text-white w-4 h-4 rounded-full text-[9px]">✕</button>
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
            <button onClick={() => setSeccion('hub')} className="text-xs font-black text-pink-500">‹ Volver</button>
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
                  <div key={b.id} className={`p-2.5 rounded-xl border flex justify-between items-center ${subCardBg}`}>
                    <span>✨ <b>{b.titulo}</b> <span className="text-[10px] opacity-70">({b.fuente})</span></span>
                    <button type="button" onClick={() => db.bibliotecaEstilo.delete(b.id!)} className="text-zinc-400 hover:text-rose-500 text-xs font-bold">✕</button>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className={`p-4 rounded-3xl border space-y-3 ${cardBg}`}>
            <h3 className="text-xs font-black uppercase tracking-wider text-amber-500">📸 Mi Armario ({armarioPrendas.length} prendas)</h3>
            <div className="grid grid-cols-2 gap-2">
              {armarioPrendas.map(p => (
                <div key={p.id} className={`p-2.5 rounded-2xl border space-y-1 ${subCardBg}`}>
                  {p.imagen && <img src={p.imagen} alt="" className="w-full h-24 rounded-xl object-cover" />}
                  <div className="flex justify-between items-center text-xs">
                    <span className="font-bold truncate">{p.nombre}</span>
                    <button type="button" onClick={() => eliminarProducto(p.id)} className="text-zinc-400 hover:text-rose-500 text-xs">✕</button>
                  </div>
                  <span className="inline-block px-2 py-0.5 rounded bg-amber-500/10 text-amber-500 text-[9px] font-bold uppercase">{p.categoria}</span>
                </div>
              ))}
            </div>
            <div className="space-y-2 pt-2 border-t border-amber-100 dark:border-zinc-800 text-xs">
              <input type="text" placeholder="Nombre de prenda..." value={nombrePrenda} onChange={e => setNombrePrenda(e.target.value)} className={`w-full p-2 rounded-xl border outline-none ${inputBg}`} />
              <select value={catPrenda} onChange={e => setCatPrenda(e.target.value)} className={`w-full p-2 rounded-xl border outline-none ${inputBg}`}>
                <option value="Tops">Tops</option>
                <option value="Pantalones">Pantalones</option>
                <option value="Vestidos">Vestidos</option>
                <option value="Zapatos">Zapatos</option>
              </select>
              <label className="w-full h-16 rounded-xl border-2 border-dashed border-amber-300 flex items-center justify-center cursor-pointer overflow-hidden text-xs text-amber-600 font-bold bg-amber-50/20">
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
                className="w-full py-2 bg-amber-500 text-white rounded-xl font-black"
              >
                + Guardar prenda
              </button>
            </div>
          </div>

          <div className={`p-4 rounded-3xl border space-y-3 ${cardBg}`}>
            <h3 className="text-xs font-black uppercase tracking-wider text-pink-500">✨ Mis Outfits ({outfits.length})</h3>
            <div className="space-y-3 text-xs">
              {outfits.map(o => (
                <div key={o.id} className={`p-3 rounded-2xl border space-y-2 ${subCardBg}`}>
                  {o.imagen && <img src={o.imagen} alt="" className="w-full h-40 rounded-xl object-cover" />}
                  <div className="flex justify-between items-center font-black">
                    <span>{o.icono || '✨'} {o.nombre}</span>
                    <button type="button" onClick={async () => { await db.outfitsEstilo.delete(o.id!); mostrarToast('Outfit eliminado'); }} className="text-zinc-400 hover:text-rose-500 text-[10px]">Eliminar</button>
                  </div>
                  <p className={subText}>{o.descripcion}</p>
                </div>
              ))}
            </div>

            <div className="space-y-2 pt-2 border-t border-pink-100 dark:border-zinc-800 text-xs">
              <input type="text" placeholder="Nombre del look..." value={nombreOutfit} onChange={e => setNombreOutfit(e.target.value)} className={`w-full p-2 rounded-xl border outline-none ${inputBg}`} />
              <input type="text" placeholder="Descripción de prendas..." value={descOutfit} onChange={e => setDescOutfit(e.target.value)} className={`w-full p-2 rounded-xl border outline-none ${inputBg}`} />
              <label className="w-full h-16 rounded-xl border-2 border-dashed border-pink-300 flex items-center justify-center cursor-pointer overflow-hidden text-xs text-pink-500 font-bold bg-pink-50/20">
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
                className="w-full py-2 bg-pink-500 text-white rounded-xl font-black"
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
            <button onClick={() => setSeccion('hub')} className="text-xs font-black text-pink-500">‹ Volver</button>
            <span className="text-xs font-black uppercase tracking-wider text-pink-600">💄 Maquillaje & Cosas por Probar</span>
            <span className="w-6" />
          </div>

          <div className={`p-4 rounded-3xl border space-y-2 ${cardBg}`}>
            <h3 className="text-xs font-black uppercase text-pink-600">💡 Mis Ideas de Maquillaje (TikTok / IG)</h3>
            <div className="space-y-2 text-xs">
              {bibliotecaGlobal.filter(b => b.area === 'maquillaje' || b.area === 'general').length === 0 ? (
                <p className={`text-[11px] italic ${subText}`}>No hay ideas de maquillaje guardadas aún.</p>
              ) : (
                bibliotecaGlobal.filter(b => b.area === 'maquillaje' || b.area === 'general').map(b => (
                  <div key={b.id} className={`p-2.5 rounded-xl border flex justify-between items-center ${subCardBg}`}>
                    <span>✨ <b>{b.titulo}</b> <span className="text-[10px] opacity-70">({b.fuente})</span></span>
                    <button type="button" onClick={() => db.bibliotecaEstilo.delete(b.id!)} className="text-zinc-400 hover:text-rose-500 text-xs font-bold">✕</button>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className={`p-4 rounded-3xl border space-y-3 ${cardBg}`}>
            <h3 className="text-xs font-black uppercase tracking-wider text-pink-500">✨ Biblioteca & Inspiración ({maquis.length})</h3>
            <div className="space-y-3 text-xs">
              {maquis.map(m => (
                <div key={m.id} className={`p-3 rounded-2xl border space-y-1 ${subCardBg}`}>
                  {m.imagen && <img src={m.imagen} alt="" className="w-full h-32 rounded-xl object-cover" />}
                  <div className="flex justify-between items-center font-bold">
                    <span>{m.nombre}</span>
                    <button type="button" onClick={async () => { await db.maquillajeItems.delete(m.id!); mostrarToast('Eliminado'); }} className="text-zinc-400 hover:text-rose-500 text-[10px]">✕</button>
                  </div>
                  <p className={subText}>{m.instrucciones}</p>
                </div>
              ))}
            </div>

            <div className="space-y-2 pt-2 border-t border-pink-100 dark:border-zinc-800 text-xs">
              <input type="text" placeholder="Nombre (ej. Labial nude / Delineado)..." value={maquiNombre} onChange={e => setMaquiNombre(e.target.value)} className={`w-full p-2 rounded-xl border outline-none ${inputBg}`} />
              <textarea placeholder="Instrucciones o notas..." value={maquiInstrucciones} onChange={e => setMaquiInstrucciones(e.target.value)} className={`w-full p-2 rounded-xl border outline-none resize-none ${inputBg}`} />
              <label className="w-full h-16 rounded-xl border-2 border-dashed border-pink-300 flex items-center justify-center cursor-pointer overflow-hidden text-xs text-pink-500 font-bold bg-pink-50/20">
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
                className="w-full py-2 bg-pink-500 text-white rounded-xl font-black"
              >
                + Guardar maquillaje / look
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================== */}
      {/* 7. MI IMAGEN & VISIÓN                      */}
      {/* ========================================== */}
      {seccion === 'imagen' && (
        <div className="space-y-4 animate-fadeIn">
          <div className={`p-4 rounded-3xl border shadow-sm flex items-center justify-between ${cardBg}`}>
            <button onClick={() => setSeccion('hub')} className="text-xs font-black text-pink-500">‹ Volver</button>
            <span className="text-xs font-black uppercase tracking-wider text-purple-400">🪞 Mi Imagen & Visión</span>
            <span className="w-6" />
          </div>

          <div className={`p-4 rounded-3xl border space-y-3 ${cardBg}`}>
            <h3 className="text-xs font-black uppercase tracking-wider text-purple-500">🌷 ¿Cómo quiero verme y sentirme?</h3>
            <textarea
              value={textoVision}
              onChange={e => setTextoVision(e.target.value)}
              onBlur={async () => {
                if (vision?.id) {
                  await db.visionPersonal.update(vision.id, { verme: textoVision, actualizadoEn: Date.now() });
                } else {
                  await db.visionPersonal.add({ verme: textoVision, sentirme: '', mejorar: '', conservar: '', construirEstilo: '', actualizadoEn: Date.now() });
                }
                mostrarToast('✨ Visión guardada');
              }}
              placeholder="Escribe aquí tu visión personal..."
              className={`w-full p-3 rounded-2xl border text-xs outline-none resize-none h-40 ${inputBg}`}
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
            <button onClick={() => setSeccion('hub')} className="text-xs font-black text-pink-500">‹ Volver</button>
            <span className="text-xs font-black uppercase tracking-wider text-amber-500">📸 Mi Evolución (Timeline)</span>
            <span className="w-6" />
          </div>

          <div className={`p-4 rounded-3xl border space-y-3 ${cardBg}`}>
            <h3 className="text-xs font-black uppercase tracking-wider text-amber-500">✨ Registrar foto de evolución</h3>
            <select value={evolucionCat} onChange={e => setEvolucionCat(e.target.value as any)} className={`w-full p-2 rounded-xl border text-xs outline-none ${inputBg}`}>
              <option value="piel">Piel</option>
              <option value="cabello">Cabello</option>
              <option value="estilo">Estilo</option>
              <option value="autocuidado">Autocuidado</option>
              <option value="general">General</option>
            </select>
            <input type="text" placeholder="Nota o reflexión..." value={evolucionNota} onChange={e => setEvolucionNota(e.target.value)} className={`w-full p-2 rounded-xl border text-xs outline-none ${inputBg}`} />
            <label className="w-full h-24 rounded-2xl border-2 border-dashed border-amber-300 flex items-center justify-center cursor-pointer overflow-hidden text-xs text-amber-600 font-bold bg-amber-50/20">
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
              className="w-full py-2.5 bg-amber-500 text-white rounded-xl text-xs font-black"
            >
              Guardar en mi evolución ✨
            </button>
          </div>

          <div className={`p-4 rounded-3xl border space-y-3 ${cardBg}`}>
            <h3 className="text-xs font-black uppercase tracking-wider text-amber-500">⏳ Línea de tiempo ({evolucion.length})</h3>
            <div className="space-y-3 text-xs">
              {evolucion.map(ev => (
                <div key={ev.id} className={`p-3 rounded-2xl border space-y-2 ${subCardBg}`}>
                  <div className="flex justify-between items-center font-bold">
                    <span className="text-amber-600 uppercase text-[10px]">{ev.categoria} · {formatearFecha(ev.fecha)}</span>
                    <button type="button" onClick={async () => { await db.evolucionRegistros.delete(ev.id!); mostrarToast('Registro eliminado'); }} className="text-zinc-400 hover:text-rose-500 text-xs">✕</button>
                  </div>
                  {ev.imagen && <img src={ev.imagen} alt="" className="w-full h-48 rounded-xl object-cover" />}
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
            <button onClick={() => setSeccion('hub')} className="text-xs font-black text-pink-500">‹ Volver</button>
            <span className="text-xs font-black uppercase tracking-wider text-pink-500">🎓 Mi Capítulo: YES — 8 MESES</span>
            <span className="w-6" />
          </div>

          <div className={`p-5 rounded-3xl border space-y-4 ${
            tema === 'light' ? 'bg-gradient-to-br from-pink-100 via-rose-50 to-white border-pink-300' : 'bg-gradient-to-br from-purple-950/60 to-pink-950/40 border-pink-500/30'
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

            <div className="pt-2 border-t border-pink-200 dark:border-zinc-800 text-xs space-y-1 font-semibold text-pink-600 dark:text-pink-400">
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
            <button onClick={() => setSeccion('hub')} className="text-xs font-black text-pink-500">‹ Volver</button>
            <span className="text-xs font-black uppercase tracking-wider text-pink-500">¿Qué me pongo hoy?</span>
            <span className="w-6" />
          </div>

          <div className={`p-4 rounded-3xl border space-y-3 ${cardBg}`}>
            <h3 className="text-xs font-black text-pink-500">🤖 Recomendador inteligente</h3>
            <button
              type="button"
              onClick={generarRecomendacionQMP}
              className="w-full py-2.5 bg-pink-500 text-white rounded-xl text-xs font-black"
            >
              Generar sugerencia ✨
            </button>
            {resultadoQMP && (
              <div className={`p-3 rounded-2xl border space-y-1 text-xs ${tema === 'light' ? 'bg-pink-50/90 border-pink-200 text-zinc-900' : 'bg-zinc-950 border-zinc-800 text-white'}`}>
                <p className="font-bold text-pink-500">{resultadoQMP.titulo}</p>
                <ul className="list-disc pl-4 space-y-0.5">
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
            <button onClick={() => setSeccion('hub')} className="text-xs font-black text-pink-500">‹ Volver</button>
            <span className="text-xs font-black uppercase tracking-wider text-pink-500">✨ Para ti</span>
            <span className="w-6" />
          </div>

          <div className={`p-4 rounded-3xl border space-y-3 ${cardBg}`}>
            <h3 className="text-xs font-black text-pink-500">Preferencias de estilo</h3>
            <input value={perfilEstilo.estatura} onChange={e => setPerfilEstilo({ ...perfilEstilo, estatura: e.target.value })} placeholder="Estatura (ej. 1.60 m)" className={`w-full p-2.5 rounded-xl border text-xs outline-none ${inputBg}`} />
            <input value={perfilEstilo.silueta} onChange={e => setPerfilEstilo({ ...perfilEstilo, silueta: e.target.value })} placeholder="Silueta o proporciones (opcional)" className={`w-full p-2.5 rounded-xl border text-xs outline-none ${inputBg}`} />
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
              className="w-full py-2.5 bg-pink-500 text-white rounded-xl text-xs font-black"
            >
              Guardar mi estilo 🌷
            </button>
          </div>
        </div>
      )}

    </div>
  );
};