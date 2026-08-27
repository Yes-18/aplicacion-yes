import React, { useState, useEffect } from 'react';
import { useTheme } from '../context/ThemeContext';
import { sound } from '../utils/audioAndNotifications';

interface EstiloYoViewProps {
  onVolver: () => void;
}

interface ItemRutina {
  id: string;
  nombre: string;
  completado: boolean;
}

interface ProductoItem {
  id: string;
  categoria: string;
  nombre: string;
}

interface CuidadoItem {
  id: string;
  nombre: string;
  ultimaVez: string;
}

interface OutfitItem {
  id: string;
  nombre: string;
  descripcion: string;
  categoria: 'universidad' | 'casual' | 'formal' | 'especial';
  favorito: boolean;
  imagen?: string;
}

export const EstiloYoView: React.FC<EstiloYoViewProps> = ({ onVolver }) => {
  const { tema } = useTheme();

  // Navegación interna del módulo: 'hub' o alguna de las 4 secciones
  const [seccionActiva, setSeccionActiva] = useState<'hub' | 'skincare' | 'cabello' | 'autocuidado' | 'estilo'>('hub');
  const [toastMensaje, setToastMensaje] = useState<string | null>(null);

  // ==========================================
  // 1. ESTADOS DE SKINCARE
  // ==========================================
  const [skincareAM, setSkincareAM] = useState<ItemRutina[]>(() => {
    const saved = localStorage.getItem('yes_skin_am');
    return saved ? JSON.parse(saved) : [
      { id: '1', nombre: 'Limpieza facial suave', completado: true },
      { id: '2', nombre: 'Hidratante', completado: true },
      { id: '3', nombre: 'Protector solar', completado: true }
    ];
  });

  const [skincarePM, setSkincarePM] = useState<ItemRutina[]>(() => {
    const saved = localStorage.getItem('yes_skin_pm');
    return saved ? JSON.parse(saved) : [
      { id: '1', nombre: 'Limpieza / Desmaquillado', completado: false },
      { id: '2', nombre: 'Tratamiento / Sérum nocturno', completado: false },
      { id: '3', nombre: 'Hidratante reparadora', completado: false }
    ];
  });

  const [productosSkincare, setProductosSkincare] = useState<ProductoItem[]>(() => {
    const saved = localStorage.getItem('yes_skin_productos');
    return saved ? JSON.parse(saved) : [
      { id: '1', categoria: 'Limpiador', nombre: 'CeraVe' },
      { id: '2', categoria: 'Hidratante', nombre: 'Cetaphil' },
      { id: '3', categoria: 'Protector', nombre: 'Neutrogena' }
    ];
  });
  const [nuevoProdSkin, setNuevoProdSkin] = useState('');

  // ==========================================
  // 2. ESTADOS DE CABELLO
  // ==========================================
  const [perfilCapilar, setPerfilCapilar] = useState(() => {
    const saved = localStorage.getItem('yes_cabello_perfil');
    return saved ? JSON.parse(saved) : { tipo: 'Ondulado', objetivo: 'Menos frizz y más definición' };
  });

  const [rutinaCabelloHoy, setRutinaCabelloHoy] = useState<ItemRutina[]>(() => {
    const saved = localStorage.getItem('yes_cabello_rutina');
    return saved ? JSON.parse(saved) : [
      { id: '1', nombre: 'Lavar el cabello', completado: false },
      { id: '2', nombre: 'Hidratación', completado: false },
      { id: '3', nombre: 'Definir', completado: false },
      { id: '4', nombre: 'Anti-frizz', completado: false }
    ];
  });

  const [ultimosCuidadosCabello, setUltimosCuidadosCabello] = useState(() => {
    const saved = localStorage.getItem('yes_cabello_ultimos');
    return saved ? JSON.parse(saved) : { lavado: 'Hoy', hidratacion: 'Hace 4 días', tratamiento: 'Hace 2 semanas' };
  });

  const [productosCabello, setProductosCabello] = useState<ProductoItem[]>(() => {
    const saved = localStorage.getItem('yes_cabello_productos');
    return saved ? JSON.parse(saved) : [
      { id: '1', categoria: 'Shampoo', nombre: 'Herbal Essences' },
      { id: '2', categoria: 'Crema', nombre: 'Dove Anti-Frizz' },
      { id: '3', categoria: 'Tratamiento', nombre: 'Crema para peinar' }
    ];
  });
  const [nuevoProdCabello, setNuevoProdCabello] = useState('');

  // ==========================================
  // 3. ESTADOS DE AUTOCUIDADO
  // ==========================================
  const [cuidadosLista, setCuidadosLista] = useState<CuidadoItem[]>(() => {
    const saved = localStorage.getItem('yes_autocuidado_lista');
    return saved ? JSON.parse(saved) : [
      { id: '1', nombre: 'Uñas', ultimaVez: 'Hace 1 semana' },
      { id: '2', nombre: 'Cuidado corporal', ultimaVez: 'Hace 4 días' },
      { id: '3', nombre: 'Depilación', ultimaVez: 'Hace 1 semana' }
    ];
  });
  const [nuevoCuidado, setNuevoCuidado] = useState('');

  // ==========================================
  // 4. ESTADOS DE ESTILO
  // ==========================================
  const [filtroEstilo, setFiltroEstilo] = useState<string>('todos');
  const [outfitsLista, setOutfitsLista] = useState<OutfitItem[]>(() => {
    const saved = localStorage.getItem('yes_outfits_lista');
    return saved ? JSON.parse(saved) : [
      { id: '1', nombre: 'Casual chic', descripcion: 'Jeans, playera blanca, tenis y blazer rosa', categoria: 'casual', favorito: true },
      { id: '2', nombre: 'Universidad', descripcion: 'Pantalón sastre, blusa y zapatos cómodos', categoria: 'universidad', favorito: true },
      { id: '3', nombre: 'Noche especial', descripcion: 'Vestido negro y accesorios dorados', categoria: 'especial', favorito: true }
    ];
  });

  const [nuevoOutfitNom, setNuevoOutfitNom] = useState('');
  const [nuevoOutfitDesc, setNuevoOutfitDesc] = useState('');
  const [nuevoOutfitCat, setNuevoOutfitCat] = useState<'universidad' | 'casual' | 'formal' | 'especial'>('casual');

  // Guardado automático en LocalStorage
  useEffect(() => {
    localStorage.setItem('yes_skin_am', JSON.stringify(skincareAM));
    localStorage.setItem('yes_skin_pm', JSON.stringify(skincarePM));
    localStorage.setItem('yes_skin_productos', JSON.stringify(productosSkincare));
    localStorage.setItem('yes_cabello_perfil', JSON.stringify(perfilCapilar));
    localStorage.setItem('yes_cabello_rutina', JSON.stringify(rutinaCabelloHoy));
    localStorage.setItem('yes_cabello_ultimos', JSON.stringify(ultimosCuidadosCabello));
    localStorage.setItem('yes_cabello_productos', JSON.stringify(productosCabello));
    localStorage.setItem('yes_autocuidado_lista', JSON.stringify(cuidadosLista));
    localStorage.setItem('yes_outfits_lista', JSON.stringify(outfitsLista));
  }, [skincareAM, skincarePM, productosSkincare, perfilCapilar, rutinaCabelloHoy, ultimosCuidadosCabello, productosCabello, cuidadosLista, outfitsLista]);

  const mostrarToast = (msg: string) => {
    setToastMensaje(msg);
    setTimeout(() => setToastMensaje(null), 2000);
  };

  const cardBg = tema === 'light' ? 'bg-white border-pink-200 text-zinc-900 shadow-sm' : 'bg-zinc-900 border-zinc-800 text-white';
  const subText = tema === 'light' ? 'text-zinc-600' : 'text-zinc-400';

  // Cálculos para el resumen superior
  const skincareCompletadosCount = skincareAM.filter(i => i.completado).length + skincarePM.filter(i => i.completado).length;
  const skincareTotalCount = skincareAM.length + skincarePM.length;

  return (
    <div className="max-w-md mx-auto space-y-4 font-sans pb-28 animate-fadeIn p-4 relative">
      
      {toastMensaje && (
        <div className="fixed top-5 left-1/2 -translate-x-1/2 z-[999999] bg-pink-500 text-white px-5 py-3 rounded-2xl shadow-xl text-xs font-black animate-bounce flex items-center gap-2">
          <span>✨</span>
          <span>{toastMensaje}</span>
        </div>
      )}

      {/* ========================================== */}
      // VISTA PRINCIPAL (HUB)
      // ==========================================
      {seccionActiva === 'hub' && (
        <div className="space-y-4 animate-fadeIn">
          
          {/* Encabezado */}
          <div className={`p-4 rounded-3xl border shadow-sm flex justify-between items-center ${cardBg}`}>
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={onVolver}
                className="w-9 h-9 rounded-2xl bg-pink-500/20 border border-pink-500/30 flex items-center justify-center text-pink-500 text-base font-bold hover:scale-105 transition"
              >
                ‹
              </button>
              <div>
                <h1 className="text-base font-black tracking-tight">Estilo & Yo</h1>
                <p className={`text-[10px] ${subText}`}>Mi cuidado, imagen y estilo 💖</p>
              </div>
            </div>
          </div>

          {/* Mi pequeño espacio (Resumen) */}
          <div className={`p-5 rounded-3xl border shadow-sm space-y-3 ${
            tema === 'light' 
              ? 'bg-gradient-to-br from-pink-50/80 via-rose-50/40 to-white border-pink-200 text-zinc-900' 
              : 'bg-gradient-to-br from-purple-950/40 to-pink-950/30 border-pink-500/20 text-white'
          }`}>
            <div className="flex items-center gap-1.5">
              <span className="text-sm">✨</span>
              <h2 className="text-xs font-black uppercase tracking-wider text-pink-500">Mi pequeño espacio</h2>
            </div>
            <p className={`text-[11px] ${subText}`}>Cuida lo que te hace sentir tú.</p>

            <div className="grid grid-cols-4 gap-2 pt-1 text-center">
              <div className={`p-2.5 rounded-2xl border ${tema === 'light' ? 'bg-white/90 border-pink-200/60' : 'bg-zinc-900/80 border-zinc-800'}`}>
                <span className="text-lg block">🧴</span>
                <span className="text-xs font-black block mt-1">{skincareCompletadosCount}/{skincareTotalCount}</span>
                <span className={`text-[9px] font-semibold ${subText}`}>Skincare</span>
              </div>
              <div className={`p-2.5 rounded-2xl border ${tema === 'light' ? 'bg-white/90 border-pink-200/60' : 'bg-zinc-900/80 border-zinc-800'}`}>
                <span className="text-lg block">💇‍♀️</span>
                <span className="text-xs font-black block mt-1">Hoy</span>
                <span className={`text-[9px] font-semibold ${subText}`}>Cabello</span>
              </div>
              <div className={`p-2.5 rounded-2xl border ${tema === 'light' ? 'bg-white/90 border-pink-200/60' : 'bg-zinc-900/80 border-zinc-800'}`}>
                <span className="text-lg block">💅</span>
                <span className="text-xs font-black block mt-1">3 est.</span>
                <span className={`text-[9px] font-semibold ${subText}`}>Autocuidado</span>
              </div>
              <div className={`p-2.5 rounded-2xl border ${tema === 'light' ? 'bg-white/90 border-pink-200/60' : 'bg-zinc-900/80 border-zinc-800'}`}>
                <span className="text-lg block">👗</span>
                <span className="text-xs font-black block mt-1">{outfitsLista.length} looks</span>
                <span className={`text-[9px] font-semibold ${subText}`}>Estilo</span>
              </div>
            </div>
          </div>

          {/* Tarjetas de Navegación del Hub */}
          <div className="grid grid-cols-2 gap-3 pt-1">
            <div
              onClick={() => { sound.playClick(); setSeccionActiva('skincare'); }}
              className={`p-5 rounded-3xl border shadow-sm cursor-pointer transition hover:scale-[1.02] hover:border-pink-500 space-y-6 flex flex-col justify-between ${cardBg}`}
            >
              <div className="w-12 h-12 rounded-2xl bg-pink-500/10 flex items-center justify-center text-2xl">
                🧴
              </div>
              <div>
                <h3 className="text-sm font-black">Skincare</h3>
                <p className={`text-[10px] mt-0.5 ${subText}`}>Rutinas y productos</p>
              </div>
            </div>

            <div
              onClick={() => { sound.playClick(); setSeccionActiva('cabello'); }}
              className={`p-5 rounded-3xl border shadow-sm cursor-pointer transition hover:scale-[1.02] hover:border-pink-500 space-y-6 flex flex-col justify-between ${cardBg}`}
            >
              <div className="w-12 h-12 rounded-2xl bg-purple-500/10 flex items-center justify-center text-2xl">
                💇‍♀️
              </div>
              <div>
                <h3 className="text-sm font-black">Cabello</h3>
                <p className={`text-[10px] mt-0.5 ${subText}`}>Rutina y perfil capilar</p>
              </div>
            </div>

            <div
              onClick={() => { sound.playClick(); setSeccionActiva('autocuidado'); }}
              className={`p-5 rounded-3xl border shadow-sm cursor-pointer transition hover:scale-[1.02] hover:border-pink-500 space-y-6 flex flex-col justify-between ${cardBg}`}
            >
              <div className="w-12 h-12 rounded-2xl bg-rose-500/10 flex items-center justify-center text-2xl">
                💅
              </div>
              <div>
                <h3 className="text-sm font-black">Autocuidado</h3>
                <p className={`text-[10px] mt-0.5 ${subText}`}>Uñas, cuerpo y notas</p>
              </div>
            </div>

            <div
              onClick={() => { sound.playClick(); setSeccionActiva('estilo'); }}
              className={`p-5 rounded-3xl border shadow-sm cursor-pointer transition hover:scale-[1.02] hover:border-pink-500 space-y-6 flex flex-col justify-between ${cardBg}`}
            >
              <div className="w-12 h-12 rounded-2xl bg-amber-500/10 flex items-center justify-center text-2xl">
                👗
              </div>
              <div>
                <h3 className="text-sm font-black">Estilo</h3>
                <p className={`text-[10px] mt-0.5 ${subText}`}>Outfits y qué me pongo</p>
              </div>
            </div>
          </div>

          {/* Frase final */}
          <p className="text-center text-xs text-pink-500 font-bold italic pt-2">
            “Tu mejor proyecto eres tú ✨🌷”
          </p>
        </div>
      )}

      {/* ========================================== */}
      {/* 2. SECCIÓN SKINCARE                         */}
      {/* ========================================== */}
      {seccionActiva === 'skincare' && (
        <div className="space-y-4 animate-fadeIn">
          <div className={`p-4 rounded-3xl border shadow-sm flex items-center justify-between ${cardBg}`}>
            <button onClick={() => setSeccionActiva('hub')} className="text-xs text-pink-500 font-bold hover:underline">
              ‹ Volver a Estilo & Yo
            </button>
            <span className="text-xs font-black uppercase tracking-wider text-pink-500">Skincare</span>
            <span className="w-6"></span>
          </div>

          <div className={`p-3 rounded-2xl border text-xs bg-pink-50/50 dark:bg-zinc-900 border-pink-200 text-pink-600 dark:text-pink-400 font-semibold text-center`}>
            Rutina diaria para una piel sana ✨
          </div>

          {/* Rutina AM */}
          <div className={`p-4 rounded-3xl border space-y-3 shadow-sm ${cardBg}`}>
            <h3 className="text-xs font-black uppercase tracking-wider text-pink-500">☀️ Rutina de Mañana (AM)</h3>
            <div className="space-y-2 text-xs">
              {skincareAM.map((item) => (
                <label key={item.id} className="flex items-center justify-between p-2.5 rounded-2xl border border-pink-100 dark:border-zinc-800 cursor-pointer bg-pink-50/30 dark:bg-zinc-950/40">
                  <span className={`font-semibold ${item.completado ? 'line-through text-zinc-400' : ''}`}>{item.nombre}</span>
                  <input
                    type="checkbox"
                    checked={item.completado}
                    onChange={() => {
                      sound.playClick();
                      setSkincareAM(skincareAM.map(i => i.id === item.id ? { ...i, completado: !i.completado } : i));
                    }}
                    className="w-4 h-4 accent-pink-500 rounded cursor-pointer"
                  />
                </label>
              ))}
            </div>
          </div>

          {/* Rutina PM */}
          <div className={`p-4 rounded-3xl border space-y-3 shadow-sm ${cardBg}`}>
            <h3 className="text-xs font-black uppercase tracking-wider text-purple-400">🌙 Rutina de Noche (PM)</h3>
            <div className="space-y-2 text-xs">
              {skincarePM.map((item) => (
                <label key={item.id} className="flex items-center justify-between p-2.5 rounded-2xl border border-purple-100 dark:border-zinc-800 cursor-pointer bg-purple-50/30 dark:bg-zinc-950/40">
                  <span className={`font-semibold ${item.completado ? 'line-through text-zinc-400' : ''}`}>{item.nombre}</span>
                  <input
                    type="checkbox"
                    checked={item.completado}
                    onChange={() => {
                      sound.playClick();
                      setSkincarePM(skincarePM.map(i => i.id === item.id ? { ...i, completado: !i.completado } : i));
                    }}
                    className="w-4 h-4 accent-purple-500 rounded cursor-pointer"
                  />
                </label>
              ))}
            </div>
          </div>

          {/* Mis productos */}
          <div className={`p-4 rounded-3xl border space-y-3 shadow-sm ${cardBg}`}>
            <h3 className="text-xs font-black uppercase tracking-wider text-pink-500">🧴 Mis productos</h3>
            <div className="space-y-1.5 text-xs">
              {productosSkincare.map((prod) => (
                <div key={prod.id} className="flex justify-between items-center py-1.5 border-b border-pink-100 dark:border-zinc-800/60 last:border-0">
                  <span><b>{prod.categoria}</b> · {prod.nombre}</span>
                  <button type="button" onClick={() => setProductosSkincare(productosSkincare.filter(p => p.id !== prod.id))} className="text-zinc-400 hover:text-rose-500 text-xs">✕</button>
                </div>
              ))}
            </div>
            <div className="flex gap-2 pt-2">
              <input
                type="text"
                value={nuevoProdSkin}
                onChange={(e) => setNuevoProdSkin(e.target.value)}
                placeholder="Ej. CeraVe Limpiador..."
                className="flex-1 p-2.5 rounded-xl border text-xs bg-zinc-950 text-white border-zinc-700 outline-none"
              />
              <button
                type="button"
                onClick={() => {
                  if (!nuevoProdSkin.trim()) return;
                  sound.playPorNombre('chime_floral');
                  setProductosSkincare([...productosSkincare, { id: Date.now().toString(), categoria: 'General', nombre: nuevoProdSkin.trim() }]);
                  setNuevoProdSkin('');
                  mostrarToast("✨ Producto añadido");
                }}
                className="px-4 py-2 bg-pink-500 hover:bg-pink-600 text-white font-black text-xs rounded-xl shadow-md"
              >
                + Agregar producto
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================== */}
      {/* 3. SECCIÓN CABELLO                          */}
      {/* ========================================== */}
      {seccionActiva === 'cabello' && (
        <div className="space-y-4 animate-fadeIn">
          <div className={`p-4 rounded-3xl border shadow-sm flex items-center justify-between ${cardBg}`}>
            <button onClick={() => setSeccionActiva('hub')} className="text-xs text-pink-500 font-bold hover:underline">
              ‹ Volver a Estilo & Yo
            </button>
            <span className="text-xs font-black uppercase tracking-wider text-pink-500">Cabello</span>
            <span className="w-6"></span>
          </div>

          <div className={`p-3 rounded-2xl border text-xs bg-purple-50/50 dark:bg-zinc-900 border-purple-200 text-purple-600 dark:text-purple-400 font-semibold text-center`}>
            Cuida tu cabello, refleja tu esencia ✨
          </div>

          {/* Mi perfil capilar */}
          <div className={`p-4 rounded-3xl border space-y-3 shadow-sm ${cardBg}`}>
            <h3 className="text-xs font-black uppercase tracking-wider text-pink-500">💇‍♀️ Mi perfil capilar</h3>
            <div className="space-y-2 text-xs">
              <div>
                <span className="text-[10px] text-zinc-400 font-bold uppercase block">Tipo:</span>
                <input
                  type="text"
                  value={perfilCapilar.tipo}
                  onChange={(e) => setPerfilCapilar({ ...perfilCapilar, tipo: e.target.value })}
                  className="w-full p-2 rounded-xl border text-xs bg-zinc-950 text-white border-zinc-700 outline-none font-bold"
                />
              </div>
              <div>
                <span className="text-[10px] text-zinc-400 font-bold uppercase block">Objetivo:</span>
                <input
                  type="text"
                  value={perfilCapilar.objetivo}
                  onChange={(e) => setPerfilCapilar({ ...perfilCapilar, objetivo: e.target.value })}
                  className="w-full p-2 rounded-xl border text-xs bg-zinc-950 text-white border-zinc-700 outline-none font-bold"
                />
              </div>
            </div>
          </div>

          {/* Mi rutina de hoy */}
          <div className={`p-4 rounded-3xl border space-y-3 shadow-sm ${cardBg}`}>
            <h3 className="text-xs font-black uppercase tracking-wider text-pink-500">🧴 Mi rutina de hoy</h3>
            <div className="space-y-2 text-xs">
              {rutinaCabelloHoy.map((item) => (
                <label key={item.id} className="flex items-center justify-between p-2.5 rounded-2xl border border-pink-100 dark:border-zinc-800 cursor-pointer bg-pink-50/20 dark:bg-zinc-950/40">
                  <span className={`font-semibold ${item.completado ? 'line-through text-zinc-400' : ''}`}>{item.nombre}</span>
                  <input
                    type="checkbox"
                    checked={item.completado}
                    onChange={() => {
                      sound.playClick();
                      setRutinaCabelloHoy(rutinaCabelloHoy.map(i => i.id === item.id ? { ...i, completado: !i.completado } : i));
                    }}
                    className="w-4 h-4 accent-pink-500 rounded cursor-pointer"
                  />
                </label>
              ))}
            </div>
          </div>

          {/* Últimos cuidados */}
          <div className={`p-4 rounded-3xl border space-y-3 shadow-sm ${cardBg}`}>
            <h3 className="text-xs font-black uppercase tracking-wider text-pink-500">📅 Últimos cuidados</h3>
            <div className="space-y-2 text-xs">
              {[
                { key: 'lavado', label: 'Último lavado' },
                { key: 'hidratacion', label: 'Última hidratación' },
                { key: 'tratamiento', label: 'Último tratamiento' }
              ].map((c) => (
                <div key={c.key} className="flex justify-between items-center p-2.5 rounded-2xl border border-pink-100 dark:border-zinc-800 bg-pink-50/20 dark:bg-zinc-950/40">
                  <span className="font-bold">{c.label}: <span className="text-pink-500 font-normal">{(ultimosCuidadosCabello as any)[c.key]}</span></span>
                  <button
                    type="button"
                    onClick={() => {
                      sound.playArpegioMagico();
                      setUltimosCuidadosCabello({ ...ultimosCuidadosCabello, [c.key]: 'Hoy' });
                      mostrarToast(`🌸 ¡Registrado "${c.label}" como Hoy!`);
                    }}
                    className="px-3 py-1.5 rounded-xl bg-pink-500/10 text-pink-500 font-bold hover:bg-pink-500/20 text-[10px]"
                  >
                    Hecho hoy ✓
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Mis productos */}
          <div className={`p-4 rounded-3xl border space-y-3 shadow-sm ${cardBg}`}>
            <h3 className="text-xs font-black uppercase tracking-wider text-pink-500">📦 Mis productos</h3>
            <div className="space-y-1.5 text-xs">
              {productosCabello.map((prod) => (
                <div key={prod.id} className="flex justify-between items-center py-1.5 border-b border-pink-100 dark:border-zinc-800/60 last:border-0">
                  <span><b>{prod.categoria}</b> · {prod.nombre}</span>
                  <button type="button" onClick={() => setProductosCabello(productosCabello.filter(p => p.id !== prod.id))} className="text-zinc-400 hover:text-rose-500 text-xs">✕</button>
                </div>
              ))}
            </div>
            <div className="flex gap-2 pt-2">
              <input
                type="text"
                value={nuevoProdCabello}
                onChange={(e) => setNuevoProdCabello(e.target.value)}
                placeholder="Añadir producto capilar..."
                className="flex-1 p-2.5 rounded-xl border text-xs bg-zinc-950 text-white border-zinc-700 outline-none"
              />
              <button
                type="button"
                onClick={() => {
                  if (!nuevoProdCabello.trim()) return;
                  sound.playPorNombre('chime_floral');
                  setProductosCabello([...productosCabello, { id: Date.now().toString(), categoria: 'Cuidado', nombre: nuevoProdCabello.trim() }]);
                  setNuevoProdCabello('');
                  mostrarToast("✨ Producto capilar añadido");
                }}
                className="px-4 py-2 bg-pink-500 hover:bg-pink-600 text-white font-black text-xs rounded-xl shadow-md"
              >
                + Agregar producto
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================== */}
      {/* 4. SECCIÓN AUTOCUIDADO                      */}
      {/* ========================================== */}
      {seccionActiva === 'autocuidado' && (
        <div className="space-y-4 animate-fadeIn">
          <div className={`p-4 rounded-3xl border shadow-sm flex items-center justify-between ${cardBg}`}>
            <button onClick={() => setSeccionActiva('hub')} className="text-xs text-pink-500 font-bold hover:underline">
              ‹ Volver a Estilo & Yo
            </button>
            <span className="text-xs font-black uppercase tracking-wider text-pink-500">Autocuidado</span>
            <span className="w-6"></span>
          </div>

          <div className={`p-3 rounded-2xl border text-xs bg-rose-50/50 dark:bg-zinc-900 border-rose-200 text-rose-600 dark:text-rose-400 font-semibold text-center`}>
            Pequeños cuidados, grandes cambios ✨
          </div>

          <div className={`p-4 rounded-3xl border space-y-4 shadow-sm ${cardBg}`}>
            <div className="flex gap-2">
              <input
                type="text"
                value={nuevoCuidado}
                onChange={(e) => setNuevoCuidado(e.target.value)}
                placeholder="Nuevo cuidado (ej. Mascarilla, pedicura...)"
                className="flex-1 p-2.5 rounded-xl border text-xs bg-zinc-950 text-white border-zinc-700 outline-none"
              />
              <button
                type="button"
                onClick={() => {
                  if (!nuevoCuidado.trim()) return;
                  sound.playPorNombre('chime_floral');
                  setCuidadosLista([...cuidadosLista, { id: Date.now().toString(), nombre: nuevoCuidado.trim(), ultimaVez: 'Hoy' }]);
                  setNuevoCuidado('');
                  mostrarToast("✨ Cuidado añadido");
                }}
                className="px-4 py-2.5 bg-pink-500 hover:bg-pink-600 text-white font-black text-xs rounded-xl shadow-md"
              >
                +
              </button>
            </div>

            <div className="space-y-3 text-xs pt-1">
              {cuidadosLista.map((c) => (
                <div key={c.id} className="p-3.5 rounded-2xl border border-pink-100 dark:border-zinc-800 bg-pink-50/20 dark:bg-zinc-950/40 flex justify-between items-center">
                  <div>
                    <span className="font-black text-sm block">{c.nombre}</span>
                    <span className="text-[10px] text-pink-500 font-semibold">Última vez: {c.ultimaVez}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      sound.playArpegioMagico();
                      const hoyStr = new Date().toLocaleDateString('es-ES', { day: 'numeric', month: 'short' });
                      setCuidadosLista(cuidadosLista.map(i => i.id === c.id ? { ...i, ultimaVez: hoyStr } : i));
                      mostrarToast(`🌸 ¡Registrado hoy (${hoyStr})!`);
                    }}
                    className="px-3 py-2 rounded-xl bg-pink-500/10 text-pink-500 font-bold hover:bg-pink-500/20 transition text-xs"
                  >
                    Registrar cuidado
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ========================================== */}
      {/* 5. SECCIÓN ESTILO                           */}
      {/* ========================================== */}
      {seccionActiva === 'estilo' && (
        <div className="space-y-4 animate-fadeIn">
          <div className={`p-4 rounded-3xl border shadow-sm flex items-center justify-between ${cardBg}`}>
            <button onClick={() => setSeccionActiva('hub')} className="text-xs text-pink-500 font-bold hover:underline">
              ‹ Volver a Estilo & Yo
            </button>
            <span className="text-xs font-black uppercase tracking-wider text-pink-500">Estilo</span>
            <span className="w-6"></span>
          </div>

          <div className={`p-3 rounded-2xl border text-xs bg-amber-50/50 dark:bg-zinc-900 border-amber-200 text-amber-600 dark:text-amber-400 font-semibold text-center`}>
            Inspirate y expresa tu estilo ✨
          </div>

          {/* Filtros */}
          <div className="flex gap-1 overflow-x-auto pb-1 text-xs font-bold">
            {[
              { key: 'todos', label: 'Todos' },
              { key: 'universidad', label: 'Universidad' },
              { key: 'casual', label: 'Casual' },
              { key: 'especial', label: 'Especial' }
            ].map((f) => (
              <button
                key={f.key}
                type="button"
                onClick={() => { sound.playClick(); setFiltroEstilo(f.key); }}
                className={`px-3.5 py-1.5 rounded-xl uppercase text-[10px] whitespace-nowrap transition ${
                  filtroEstilo === f.key ? 'bg-pink-500 text-white shadow' : 'bg-zinc-800/40 text-zinc-400 border border-zinc-800'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          {/* Formulario Nuevo Outfit */}
          <div className={`p-4 rounded-3xl border space-y-3 shadow-sm ${cardBg}`}>
            <h3 className="text-xs font-black uppercase tracking-wider text-pink-500">+ Nuevo outfit / Look</h3>
            <input
              type="text"
              value={nuevoOutfitNom}
              onChange={(e) => setNuevoOutfitNom(e.target.value)}
              placeholder="Nombre del look (ej. Casual chic)..."
              className="w-full p-2.5 rounded-xl border text-xs bg-zinc-950 text-white border-zinc-700 outline-none font-bold"
            />
            <input
              type="text"
              value={nuevoOutfitDesc}
              onChange={(e) => setNuevoOutfitDesc(e.target.value)}
              placeholder="Descripción (prendas, zapatos, accesorios)..."
              className="w-full p-2.5 rounded-xl border text-xs bg-zinc-950 text-white border-zinc-700 outline-none"
            />
            <div className="flex gap-2">
              <select
                value={nuevoOutfitCat}
                onChange={(e) => setNuevoOutfitCat(e.target.value as any)}
                className="flex-1 p-2 rounded-xl border text-xs bg-zinc-950 text-white border-zinc-700 outline-none"
              >
                <option value="universidad">Universidad</option>
                <option value="casual">Casual</option>
                <option value="formal">Formal</option>
                <option value="especial">Especial</option>
              </select>
              <button
                type="button"
                onClick={() => {
                  if (!nuevoOutfitNom.trim() || !nuevoOutfitDesc.trim()) return;
                  sound.playPorNombre('chime_floral');
                  setOutfitsLista([
                    { id: Date.now().toString(), nombre: nuevoOutfitNom.trim(), descripcion: nuevoOutfitDesc.trim(), categoria: nuevoOutfitCat, favorito: false },
                    ...outfitsLista
                  ]);
                  setNuevoOutfitNom('');
                  setNuevoOutfitDesc('');
                  mostrarToast("👗 ¡Outfit guardado!");
                }}
                className="px-4 py-2 bg-pink-500 hover:bg-pink-600 text-white font-black text-xs rounded-xl shadow-md"
              >
                Guardar
              </button>
            </div>
          </div>

          {/* Lista de Outfits */}
          <div className="space-y-3">
            {outfitsLista
              .filter(o => filtroEstilo === 'todos' || o.categoria === filtroEstilo)
              .map((outfit) => (
                <div key={outfit.id} className={`p-4 rounded-3xl border shadow-sm space-y-2 ${cardBg}`}>
                  <div className="flex justify-between items-center">
                    <span className="font-black text-sm">{outfit.nombre}</span>
                    <button
                      type="button"
                      onClick={() => {
                        sound.playClick();
                        setOutfitsLista(outfitsLista.map(o => o.id === outfit.id ? { ...o, favorito: !o.favorito } : o));
                      }}
                      className={`text-base transition ${outfit.favorito ? 'text-rose-500 scale-110' : 'text-zinc-400'}`}
                    >
                      {outfit.favorito ? '❤️' : '♡'}
                    </button>
                  </div>
                  <p className={`text-xs ${subText}`}>{outfit.descripcion}</p>
                  <div className="flex justify-between items-center pt-1">
                    <span className="inline-block px-2.5 py-0.5 rounded-lg bg-pink-500/10 text-pink-500 font-bold uppercase text-[9px]">
                      {outfit.categoria}
                    </span>
                    <button
                      type="button"
                      onClick={() => setOutfitsLista(outfitsLista.filter(o => o.id !== outfit.id))}
                      className="text-zinc-500 hover:text-rose-500 text-[10px]"
                    >
                      Eliminar
                    </button>
                  </div>
                </div>
            ))}
          </div>
        </div>
      )}

    </div>
  );
};