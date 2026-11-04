import React, { useState, useEffect } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, eliminarTransaccion, actualizarTransaccion, type TransaccionDinero } from '../db/database';
import { getLocalDateISO } from '../utils/date';

interface CategoriaItem {
  id: string;
  nombre: string;
  icono: string;
  color: string;
}

interface CategoriaEnEdicion extends CategoriaItem {
  nombreAnterior: string;
  tipo: 'gasto' | 'ingreso';
}

const CATEGORIAS_GASTO_INICIALES: CategoriaItem[] = [
  { id: '1', nombre: 'Transporte', icono: '🚌', color: 'bg-blue-500/20 text-blue-300 border-blue-500/30' },
  { id: '2', nombre: 'Universidad', icono: '🎓', color: 'bg-purple-500/20 text-purple-300 border-purple-500/30' },
  { id: '4', nombre: 'Comida', icono: '🥑', color: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30' },
  { id: '5', nombre: 'Skincare', icono: '✨', color: 'bg-rose-500/20 text-rose-300 border-rose-500/30' },
  { id: '6', nombre: 'Otros', icono: '🛍️', color: 'bg-amber-500/20 text-amber-300 border-amber-500/30' },
];

const CATEGORIAS_INGRESO_INICIALES: CategoriaItem[] = [
  { id: '101', nombre: 'Beca', icono: '🎓', color: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30' },
  { id: '102', nombre: 'Proyectos', icono: '💻', color: 'bg-blue-500/20 text-blue-300 border-blue-500/30' },
  { id: '103', nombre: 'Apoyo', icono: '🎁', color: 'bg-purple-500/20 text-purple-300 border-purple-500/30' },
  { id: '104', nombre: 'Otros', icono: '💵', color: 'bg-amber-500/20 text-amber-300 border-amber-500/30' },
];

function leerCategorias(key: string, iniciales: CategoriaItem[]): CategoriaItem[] {
  const guardadas = localStorage.getItem(key);
  if (!guardadas) return iniciales;
  try {
    const categorias = JSON.parse(guardadas) as CategoriaItem[];
    if (!Array.isArray(categorias)) return iniciales;
    return key === 'yes_finanzas_categorias_gasto'
      ? categorias.filter(categoria => !(categoria.id === '3' && categoria.nombre === 'Moto'))
      : categorias;
  } catch {
    return iniciales;
  }
}

export const MoneyManager: React.FC = () => {
  const transacciones = useLiveQuery(
    () => db.finanzas.orderBy('timestamp').reverse().toArray(),
    [],
  ) ?? [];
  const [vista, setVista] = useState<'diario' | 'calendario' | 'analisis' | 'nuevo'>('diario');
  const [ocultarSaldos, setOcultarSaldos] = useState<boolean>(false);
  
  // Estado para el Límite de Presupuesto Mensual editable
  const [presupuestoMensual, setPresupuestoMensual] = useState<number>(() => {
    const guardado = Number(localStorage.getItem('yes_finanzas_presupuesto'));
    return Number.isFinite(guardado) && guardado > 0 ? guardado : 2500;
  });
  const [editandoPresupuesto, setEditandoPresupuesto] = useState<boolean>(false);
  const [nuevoPresupuestoInput, setNuevoPresupuestoInput] = useState<string>('2500');

  // Navegación de Meses
  const [offsetMes, setOffsetMes] = useState<number>(0);

  // Categorías personalizables
  const [categoriasGasto, setCategoriasGasto] = useState<CategoriaItem[]>(() => leerCategorias('yes_finanzas_categorias_gasto', CATEGORIAS_GASTO_INICIALES));
  const [categoriasIngreso, setCategoriasIngreso] = useState<CategoriaItem[]>(() => leerCategorias('yes_finanzas_categorias_ingreso', CATEGORIAS_INGRESO_INICIALES));

  // Modales
  const [mostrarModalCat, setMostrarModalCat] = useState<boolean>(false);
  const [nuevaCatNombre, setNuevaCatNombre] = useState<string>('');
  const [nuevaCatIcono, setNuevaCatIcono] = useState<string>('⭐');
  const [nuevaCatTipo, setNuevaCatTipo] = useState<'gasto' | 'ingreso'>('gasto');

  const [catEditando, setCatEditando] = useState<CategoriaEnEdicion | null>(null);

  // Modal para Confirmar Borrado Estilizado 🗑️
  const [idParaBorrar, setIdParaBorrar] = useState<number | null>(null);

  // Modal rápido para fondo de Ahorro 💎
  const [mostrarModalAhorro, setMostrarModalAhorro] = useState<boolean>(false);
  const [montoAhorroInput, setMontoAhorroInput] = useState<string>('');
  const [tipoAccionAhorro, setTipoAccionAhorro] = useState<'ingreso' | 'gasto'>('ingreso');

  // Formulario de alta
  const [tipo, setTipo] = useState<'gasto' | 'ingreso'>('gasto');
  const [montoStr, setMontoStr] = useState<string>('0');
  const [concepto, setConcepto] = useState<string>('');
  const [categoriaSel, setCategoriaSel] = useState<string>('Transporte');
  const [fechaRegistro, setFechaRegistro] = useState<string>(() => getLocalDateISO());

  // Estado para Edición
  const [editandoTransaccion, setEditandoTransaccion] = useState<TransaccionDinero | null>(null);

  useEffect(() => {
    localStorage.setItem('yes_finanzas_categorias_gasto', JSON.stringify(categoriasGasto));
    localStorage.setItem('yes_finanzas_categorias_ingreso', JSON.stringify(categoriasIngreso));
    localStorage.setItem('yes_finanzas_presupuesto', String(presupuestoMensual));
  }, [categoriasGasto, categoriasIngreso, presupuestoMensual]);

  const cambiarTipo = (nuevoTipo: 'gasto' | 'ingreso') => {
    setTipo(nuevoTipo);
    const categorias = nuevoTipo === 'gasto' ? categoriasGasto : categoriasIngreso;
    setCategoriaSel(categorias[0]?.nombre ?? '');
  };

  // Teclado Numérico
  const handleNumClick = (val: string) => {
    if (val === 'C') {
      setMontoStr('0');
      return;
    }
    if (val === '⌫') {
      setMontoStr(prev => (prev.length > 1 ? prev.slice(0, -1) : '0'));
      return;
    }
    if (montoStr === '0' && val !== '.') {
      setMontoStr(val);
    } else {
      if (val === '.' && montoStr.includes('.')) return;
      setMontoStr(prev => prev + val);
    }
  };

  const guardarMovimiento = async () => {
    const montoNum = parseFloat(montoStr);
    if (isNaN(montoNum) || montoNum <= 0) return;
    const categorias = tipo === 'gasto' ? categoriasGasto : categoriasIngreso;
    if (!categorias.some(categoria => categoria.nombre === categoriaSel)) return;

    await db.finanzas.add({
      fecha: fechaRegistro,
      timestamp: new Date(fechaRegistro + 'T12:00:00').getTime(),
      concepto: concepto.trim() || categoriaSel,
      monto: montoNum,
      categoria: categoriaSel,
      tipo
    });

    setMontoStr('0');
    setConcepto('');
    setVista('diario');
  };

  // Guardar movimiento directo de Ahorro 💎
  const guardarAhorroDirecto = async () => {
    const montoNum = parseFloat(montoAhorroInput);
    if (isNaN(montoNum) || montoNum <= 0) return;

    const hoyISO = getLocalDateISO();

    await db.finanzas.add({
      fecha: hoyISO,
      timestamp: Date.now(),
      concepto: tipoAccionAhorro === 'ingreso' ? 'Ahorro Guardado 💎' : 'Retiro de Ahorro 💎',
      monto: montoNum,
      categoria: 'Ahorro',
      tipo: tipoAccionAhorro
    });

    setMontoAhorroInput('');
    setMostrarModalAhorro(false);
  };

  const iniciarEdicion = (item: TransaccionDinero) => {
    setEditandoTransaccion(item);
  };

  const guardarEdicion = async () => {
    if (!editandoTransaccion || !editandoTransaccion.id) return;
    
    await actualizarTransaccion(editandoTransaccion.id, {
      concepto: editandoTransaccion.concepto,
      monto: editandoTransaccion.monto,
      fecha: editandoTransaccion.fecha,
      categoria: editandoTransaccion.categoria
    });

    setEditandoTransaccion(null);
  };

  const confirmarBorrado = async () => {
    if (idParaBorrar !== null) {
      await eliminarTransaccion(idParaBorrar);
      setIdParaBorrar(null);
    }
  };

  // Categorías
  const agregarCategoria = () => {
    if (!nuevaCatNombre.trim()) return;
    const nuevaItem: CategoriaItem = {
      id: Date.now().toString(),
      nombre: nuevaCatNombre.trim(),
      icono: nuevaCatIcono || '⭐',
      color: 'bg-pink-500/20 text-pink-300 border-pink-500/30'
    };

    if (nuevaCatTipo === 'gasto') {
      setCategoriasGasto([...categoriasGasto, nuevaItem]);
    } else {
      setCategoriasIngreso([...categoriasIngreso, nuevaItem]);
    }

    setNuevaCatNombre('');
    setMostrarModalCat(false);
  };

  const guardarCategoria = async () => {
    if (!catEditando) return;
    const nombre = catEditando.nombre.trim();
    if (!nombre) return;

    const categorias = catEditando.tipo === 'gasto' ? categoriasGasto : categoriasIngreso;
    if (categorias.some(c => c.id !== catEditando.id && c.nombre.toLocaleLowerCase() === nombre.toLocaleLowerCase())) return;

    const actualizarLista = (lista: CategoriaItem[]) =>
      lista.map(c => c.id === catEditando.id ? { id: c.id, nombre, icono: catEditando.icono, color: c.color } : c);

    if (catEditando.tipo === 'gasto') {
      setCategoriasGasto(actualizarLista(categoriasGasto));
    } else {
      setCategoriasIngreso(actualizarLista(categoriasIngreso));
    }

    if (nombre !== catEditando.nombreAnterior) {
      const movimientosCategoria = transacciones.filter(t =>
        t.categoria === catEditando.nombreAnterior &&
        (catEditando.tipo === 'ingreso' ? t.tipo === 'ingreso' : t.tipo === 'gasto' || t.tipo === 'abono_moto')
      );
      await Promise.all(movimientosCategoria.map(t =>
        t.id ? actualizarTransaccion(t.id, { categoria: nombre }) : Promise.resolve()
      ));
      if (categoriaSel === catEditando.nombreAnterior) setCategoriaSel(nombre);
    }

    setCatEditando(null);
  };

  const eliminarCategoriaLocal = (id: string, tipoCat: 'gasto' | 'ingreso') => {
    if (tipoCat === 'gasto') {
      const categoriasRestantes = categoriasGasto.filter(c => c.id !== id);
      setCategoriasGasto(categoriasRestantes);
      if (categoriasGasto.find(c => c.id === id)?.nombre === categoriaSel) {
        setCategoriaSel(categoriasRestantes[0]?.nombre ?? '');
      }
    } else {
      const categoriasRestantes = categoriasIngreso.filter(c => c.id !== id);
      setCategoriasIngreso(categoriasRestantes);
      if (categoriasIngreso.find(c => c.id === id)?.nombre === categoriaSel) {
        setCategoriaSel(categoriasRestantes[0]?.nombre ?? '');
      }
    }
  };

  // Cálculos de Totales
  const totalIngresosGral = transacciones.filter(t => t.tipo === 'ingreso' && t.categoria !== 'Ahorro').reduce((a, b) => a + b.monto, 0);
  const totalGastosGral = transacciones.filter(t => (t.tipo === 'gasto' || t.tipo === 'abono_moto') && t.categoria !== 'Ahorro').reduce((a, b) => a + b.monto, 0);

  // Cálculo Fondo Ahorro Aparte 💎
  const ahorroEntradas = transacciones.filter(t => t.categoria === 'Ahorro' && t.tipo === 'ingreso').reduce((a, b) => a + b.monto, 0);
  const ahorroSalidas = transacciones.filter(t => t.categoria === 'Ahorro' && t.tipo === 'gasto').reduce((a, b) => a + b.monto, 0);
  const totalAhorroCuenta = ahorroEntradas - ahorroSalidas;

  const balance = totalIngresosGral - (totalGastosGral + ahorroEntradas);

  const formatMonto = (num: number) => {
    if (ocultarSaldos) return '$••••••';
    return `$${num.toFixed(2)}`;
  };

  // Fechas
  const fechaVisual = new Date();
  fechaVisual.setMonth(fechaVisual.getMonth() + offsetMes);

  const anioVisual = fechaVisual.getFullYear();
  const mesVisualIdx = fechaVisual.getMonth();
  const mesNombreVisual = fechaVisual.toLocaleString('es-ES', { month: 'long' });

  const diasEnMesVisual = new Date(anioVisual, mesVisualIdx + 1, 0).getDate();
  const diasMesArray = Array.from({ length: diasEnMesVisual }, (_, i) => i + 1);

  const obtenerGastoDia = (dia: number) => {
    const mesStr = String(mesVisualIdx + 1).padStart(2, '0');
    const diaStr = String(dia).padStart(2, '0');
    const fechaBusqueda = `${anioVisual}-${mesStr}-${diaStr}`;

    return transacciones
      .filter(t => t.fecha === fechaBusqueda && t.tipo !== 'ingreso' && t.categoria !== 'Ahorro')
      .reduce((a, b) => a + b.monto, 0);
  };

  const gastosMesSeleccionado = transacciones.filter(t => {
    const f = new Date(t.fecha + 'T12:00:00');
    return f.getFullYear() === anioVisual && f.getMonth() === mesVisualIdx && (t.tipo === 'gasto' || t.tipo === 'abono_moto') && t.categoria !== 'Ahorro';
  });

  const totalGastosMesVisual = gastosMesSeleccionado.reduce((a, b) => a + b.monto, 0);
  const porcentajePresupuesto = Math.min(Math.round((totalGastosMesVisual / presupuestoMensual) * 100), 100);
  const categoriasGastoAnalisis = [
    ...categoriasGasto,
    ...Array.from(new Set(gastosMesSeleccionado.map(t => t.categoria)))
      .filter(nombre => !categoriasGasto.some(categoria => categoria.nombre === nombre))
      .map(nombre => ({
        id: `historial-${nombre}`,
        nombre,
        icono: '💸',
        color: 'bg-pink-500/20 text-pink-300 border-pink-500/30'
      }))
  ];

  const listaCategoriasActual = tipo === 'ingreso' ? categoriasIngreso : categoriasGasto;

  return (
    <div className="max-w-md mx-auto p-4 space-y-5 text-zinc-100 font-sans pb-28">
      
      {/* Header Estilo Money+ */}
      <div className="bg-gradient-to-r from-pink-950/40 via-purple-950/40 to-pink-950/40 backdrop-blur-md p-5 rounded-3xl border border-pink-500/20 flex justify-between items-center shadow-lg">
        <div>
          <span className="text-[10px] uppercase font-bold tracking-widest text-pink-400">Libro Contable</span>
          <h1 className="text-xl font-bold text-zinc-100 flex items-center gap-2">
            Money+ YES 🌷
          </h1>
        </div>
        <div className="text-right">
          <div className="flex items-center gap-1.5 justify-end">
            <span className="text-[10px] text-zinc-400">Disponible</span>
            <button 
              onClick={() => setOcultarSaldos(!ocultarSaldos)}
              className="text-xs text-zinc-400 hover:text-pink-300 transition"
              title="Ocultar/Mostrar saldo"
            >
              {ocultarSaldos ? '🙈' : '👁️'}
            </button>
          </div>
          <span className={`text-lg font-extrabold ${balance >= 0 ? 'text-pink-300' : 'text-red-400'}`}>
            {formatMonto(balance)}
          </span>
        </div>
      </div>

      {/* Navegación Interna de Pestañas */}
      <div className="flex bg-zinc-900/90 p-1.5 rounded-2xl border border-zinc-800 text-xs text-center font-semibold">
        <button
          onClick={() => setVista('diario')}
          className={`flex-1 py-2 rounded-xl transition ${vista === 'diario' ? 'bg-pink-500/20 text-pink-300 border border-pink-500/30' : 'text-zinc-500'}`}
        >
          📖 Registro
        </button>
        <button
          onClick={() => setVista('calendario')}
          className={`flex-1 py-2 rounded-xl transition ${vista === 'calendario' ? 'bg-pink-500/20 text-pink-300 border border-pink-500/30' : 'text-zinc-500'}`}
        >
          📅 Calendario
        </button>
        <button
          onClick={() => setVista('analisis')}
          className={`flex-1 py-2 rounded-xl transition ${vista === 'analisis' ? 'bg-pink-500/20 text-pink-300 border border-pink-500/30' : 'text-zinc-500'}`}
        >
          📊 Análisis
        </button>
        <button
          onClick={() => setVista('nuevo')}
          className="flex-1 py-2 rounded-xl bg-gradient-to-r from-pink-500 to-purple-600 text-white font-bold shadow-md hover:opacity-90 transition"
        >
          + Agregar
        </button>
      </div>

      {/* VISTA 1: REGISTRO DIARIO */}
      {vista === 'diario' && (
        <div className="space-y-4">
          
          {/* Cuenta de Ahorros Aparte */}
          <div className="grid grid-cols-1 gap-3">
            <div className="bg-gradient-to-br from-emerald-950/40 to-teal-950/30 p-3.5 rounded-2xl border border-emerald-500/20 flex justify-between items-center">
              <div>
                <p className="text-[11px] font-bold text-emerald-300 flex items-center gap-1">
                  <span>💎</span> Mi Ahorro
                </p>
                <span className="text-sm font-black text-emerald-400">{formatMonto(totalAhorroCuenta)}</span>
              </div>
              <button
                onClick={() => setMostrarModalAhorro(true)}
                className="text-[10px] bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 px-2 py-1 rounded-lg font-bold hover:bg-emerald-500/30 transition"
              >
                + / -
              </button>
            </div>
          </div>

          <div className="bg-zinc-900/70 p-4 rounded-3xl border border-zinc-800 space-y-3">
            <h3 className="text-xs font-bold text-zinc-400 uppercase tracking-wider">Movimientos Recientes</h3>
            
            {transacciones.length === 0 ? (
              <p className="text-xs text-zinc-500 italic text-center py-4">No hay gastos ni ingresos aún.</p>
            ) : (
              <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
                {transacciones.map((t) => {
                  const catObj = [...categoriasGasto, ...categoriasIngreso].find(c => c.nombre === t.categoria);
                  const icono = t.categoria === 'Ahorro' ? '💎' : t.tipo === 'ingreso' ? (catObj?.icono || '💵') : (catObj?.icono || '💸');

                  return (
                    <div key={t.id} className="p-3 bg-zinc-950/80 rounded-2xl border border-zinc-800/80 flex justify-between items-center text-xs">
                      <div className="flex items-center gap-3">
                        <span className="text-lg p-2 bg-zinc-900 rounded-xl border border-zinc-800">{icono}</span>
                        <div>
                          <p className="font-semibold text-zinc-200">{t.concepto}</p>
                          <p className="text-[10px] text-zinc-500">{t.fecha} • {t.categoria}</p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <span className={`font-bold ${
                          t.categoria === 'Ahorro' ? 'text-teal-300' :
                          t.tipo === 'ingreso' ? 'text-emerald-400' : 'text-pink-400'
                        }`}>
                          {t.tipo === 'ingreso' ? '+' : '-'}{formatMonto(t.monto)}
                        </span>
                        
                        <button 
                          onClick={() => iniciarEdicion(t)} 
                          className="text-zinc-400 hover:text-amber-300 p-1 transition"
                          title="Editar movimiento"
                        >
                          ✏️
                        </button>

                        {t.id && (
                          <button 
                            onClick={() => setIdParaBorrar(t.id!)} 
                            className="text-zinc-500 hover:text-red-400 p-1 transition" 
                            title="Eliminar movimiento"
                          >
                            🗑️
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* MODAL RAPIDO PARA REGISTRAR EN MI AHORRO 💎 */}
      {mostrarModalAhorro && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-zinc-900 border border-emerald-500/30 p-5 rounded-3xl w-full max-w-sm space-y-4 animate-fadeIn">
            <h3 className="text-sm font-bold text-emerald-300 flex items-center gap-2">
              <span>💎</span> Movimiento en Fondo de Ahorro
            </h3>

            <div className="grid grid-cols-2 gap-2 text-xs">
              <button
                onClick={() => setTipoAccionAhorro('ingreso')}
                className={`py-2 rounded-xl font-bold border ${tipoAccionAhorro === 'ingreso' ? 'bg-emerald-500/20 border-emerald-500 text-emerald-300' : 'bg-zinc-950 border-zinc-800 text-zinc-500'}`}
              >
                + Guardar Ahorro
              </button>
              <button
                onClick={() => setTipoAccionAhorro('gasto')}
                className={`py-2 rounded-xl font-bold border ${tipoAccionAhorro === 'gasto' ? 'bg-amber-500/20 border-amber-500 text-amber-300' : 'bg-zinc-950 border-zinc-800 text-zinc-500'}`}
              >
                - Retirar de Ahorro
              </button>
            </div>

            <div>
              <label className="text-[11px] text-zinc-400 block mb-1">Monto ($ MXN)</label>
              <input
                type="number"
                step="0.01"
                value={montoAhorroInput}
                onChange={(e) => setMontoAhorroInput(e.target.value)}
                placeholder="0.00"
                className="w-full bg-zinc-950 border border-zinc-800 rounded-xl p-2.5 text-xs text-zinc-100 focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => setMostrarModalAhorro(false)}
                className="flex-1 py-2.5 bg-zinc-800 text-zinc-300 font-bold rounded-xl text-xs"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={guardarAhorroDirecto}
                className="flex-1 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl text-xs"
              >
                Confirmar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL DE CONFIRMACIÓN DE BORRADO DE REGISTRO 🗑️ */}
      {idParaBorrar !== null && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-zinc-900 border border-red-500/30 p-6 rounded-3xl w-full max-w-xs space-y-4 text-center shadow-2xl animate-fadeIn">
            <div className="w-12 h-12 bg-red-500/20 text-red-400 rounded-full flex items-center justify-center mx-auto text-xl border border-red-500/30">
              🗑️
            </div>
            <h3 className="text-base font-bold text-zinc-100">¿Eliminar este registro?</h3>
            <p className="text-xs text-zinc-400">
              Esta acción no se puede deshacer. Se reajustará de tus totales de inmediato.
            </p>

            <div className="grid grid-cols-2 gap-2 pt-2">
              <button
                type="button"
                onClick={() => setIdParaBorrar(null)}
                className="py-2.5 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 font-bold rounded-xl text-xs transition"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={confirmarBorrado}
                className="py-2.5 bg-red-600 hover:bg-red-500 text-white font-bold rounded-xl text-xs shadow-lg shadow-red-600/20 transition"
              >
                Sí, eliminar 🗑️
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL DE EDICIÓN DE MOVIMIENTO */}
      {editandoTransaccion && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-zinc-900 border border-zinc-800 p-5 rounded-3xl w-full max-w-sm space-y-4 animate-fadeIn">
            <h3 className="text-sm font-bold text-pink-400">✏️ Editar Movimiento</h3>

            <div>
              <label className="text-[11px] text-zinc-400 block mb-1">Concepto / Nota</label>
              <input
                type="text"
                value={editandoTransaccion.concepto}
                onChange={(e) => setEditandoTransaccion({ ...editandoTransaccion, concepto: e.target.value })}
                className="w-full bg-zinc-950 border border-zinc-800 rounded-xl p-2.5 text-xs text-zinc-100 focus:outline-none focus:border-pink-500"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-[11px] text-zinc-400 block mb-1">Monto ($ MXN)</label>
                <input
                  type="number"
                  step="0.01"
                  value={editandoTransaccion.monto}
                  onChange={(e) => setEditandoTransaccion({ ...editandoTransaccion, monto: parseFloat(e.target.value) || 0 })}
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-xl p-2.5 text-xs text-zinc-100 focus:outline-none focus:border-pink-500"
                />
              </div>

              <div>
                <label className="text-[11px] text-zinc-400 block mb-1">Fecha</label>
                <input
                  type="date"
                  value={editandoTransaccion.fecha}
                  onChange={(e) => setEditandoTransaccion({ ...editandoTransaccion, fecha: e.target.value })}
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-xl p-2.5 text-xs text-zinc-100 focus:outline-none focus:border-pink-500"
                />
              </div>
            </div>

            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditandoTransaccion(null)}
                className="flex-1 py-2.5 bg-zinc-800 text-zinc-300 font-bold rounded-xl text-xs"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={guardarEdicion}
                className="flex-1 py-2.5 bg-pink-600 hover:bg-pink-500 text-white font-bold rounded-xl text-xs"
              >
                Guardar Cambios
              </button>
            </div>
          </div>
        </div>
      )}

      {/* VISTA 2: CALENDARIO MENSUAL 📅 */}
      {vista === 'calendario' && (
        <div className="bg-zinc-900/80 p-5 rounded-3xl border border-zinc-800 space-y-4">
          <div className="flex justify-between items-center bg-zinc-950 p-2.5 rounded-2xl border border-zinc-800">
            <button
              onClick={() => setOffsetMes(offsetMes - 1)}
              className="p-1.5 px-3 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-pink-400 font-bold text-xs"
            >
              ◀ Mes anterior
            </button>
            
            <span className="text-xs font-bold text-pink-300 capitalize">
              {mesNombreVisual} {anioVisual}
            </span>

            <button
              onClick={() => setOffsetMes(offsetMes + 1)}
              className="p-1.5 px-3 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-pink-400 font-bold text-xs"
            >
              Siguiente ▶
            </button>
          </div>

          <div className="grid grid-cols-7 gap-1.5 text-center">
            {['D', 'L', 'M', 'M', 'J', 'V', 'S'].map((d, idx) => (
              <span key={idx} className="text-[10px] text-zinc-500 font-bold py-1">{d}</span>
            ))}

            {diasMesArray.map((dia) => {
              const gastoDia = obtenerGastoDia(dia);
              const hoyReal = new Date();
              const esHoy = offsetMes === 0 && dia === hoyReal.getDate();

              return (
                <div
                  key={dia}
                  className={`p-1.5 rounded-xl border flex flex-col items-center justify-between min-h-[52px] ${
                    esHoy ? 'border-pink-500 bg-pink-950/20' : 'border-zinc-800/80 bg-zinc-950/60'
                  }`}
                >
                  <span className={`text-[10px] font-bold ${esHoy ? 'text-pink-400' : 'text-zinc-400'}`}>{dia}</span>
                  {gastoDia > 0 ? (
                    <span className="text-[9px] font-extrabold text-pink-300 bg-pink-500/20 px-1 py-0.5 rounded-md w-full truncate">
                      ${gastoDia < 1000 ? gastoDia : `${(gastoDia/1000).toFixed(1)}k`}
                    </span>
                  ) : (
                    <span className="text-[8px] text-zinc-600">-</span>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* VISTA 3: NUEVO MOVIMIENTO */}
      {vista === 'nuevo' && (
        <div className="bg-zinc-900/90 backdrop-blur-md p-5 rounded-3xl border border-pink-500/20 space-y-4 shadow-xl animate-fadeIn">
          <div className="grid grid-cols-2 gap-2 text-xs">
            <button
              onClick={() => cambiarTipo('gasto')}
              className={`py-2 rounded-xl font-bold border ${tipo === 'gasto' ? 'bg-pink-500/20 border-pink-500 text-pink-300' : 'bg-zinc-950 border-zinc-800 text-zinc-500'}`}
            >
              💸 Gasto
            </button>
            <button
              onClick={() => cambiarTipo('ingreso')}
              className={`py-2 rounded-xl font-bold border ${tipo === 'ingreso' ? 'bg-emerald-500/20 border-emerald-500 text-emerald-300' : 'bg-zinc-950 border-zinc-800 text-zinc-500'}`}
            >
              💵 Ingreso
            </button>
          </div>

          <div className="flex justify-between items-center bg-zinc-950 p-2.5 rounded-xl border border-zinc-800 text-xs">
            <span className="text-zinc-400 font-medium">Fecha del movimiento:</span>
            <input
              type="date"
              value={fechaRegistro}
              onChange={(e) => setFechaRegistro(e.target.value)}
              className="bg-zinc-900 border border-zinc-800 rounded-lg p-1 text-zinc-200 text-xs focus:outline-none focus:border-pink-500"
            />
          </div>

          <div className="bg-zinc-950 p-4 rounded-2xl border border-zinc-800 text-right space-y-1">
            <span className="text-[10px] text-zinc-500 uppercase tracking-wider block">Monto a registrar</span>
            <span className="text-3xl font-black text-pink-400">${montoStr}</span>
          </div>

          <div>
              <div className="flex justify-between items-center mb-2">
                <p className="text-[11px] text-zinc-400 font-medium">Categorías de {tipo}:</p>
                <button
                  type="button"
                  onClick={() => {
                    setNuevaCatTipo(tipo === 'ingreso' ? 'ingreso' : 'gasto');
                    setMostrarModalCat(true);
                  }}
                  className="text-[10px] text-pink-400 font-bold underline hover:text-pink-300"
                >
                  + Nueva Categoría
                </button>
              </div>

              <div className="grid grid-cols-3 gap-2">
                {listaCategoriasActual.map((cat) => (
                  <div key={cat.id} className="relative group">
                    <button
                      type="button"
                      onClick={() => setCategoriaSel(cat.nombre)}
                      className={`w-full p-2.5 rounded-2xl border flex flex-col items-center gap-1 transition ${
                        categoriaSel === cat.nombre ? cat.color + ' scale-105 shadow-md' : 'bg-zinc-950/60 border-zinc-800/80 text-zinc-400'
                      }`}
                    >
                      <span className="text-xl">{cat.icono}</span>
                      <span className="text-[10px] font-bold truncate max-w-[80px]">{cat.nombre}</span>
                    </button>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setCatEditando({ ...cat, nombreAnterior: cat.nombre, tipo });
                      }}
                      className="absolute top-1 left-1 bg-zinc-900 text-zinc-400 hover:text-amber-300 rounded-full w-4 h-4 text-[9px] border border-zinc-700 flex items-center justify-center opacity-80"
                      title="Editar categoría"
                    >
                      ✏️
                    </button>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        eliminarCategoriaLocal(cat.id, tipo === 'ingreso' ? 'ingreso' : 'gasto');
                      }}
                      className="absolute top-1 right-1 bg-zinc-900 text-zinc-500 hover:text-red-400 rounded-full w-4 h-4 text-[9px] border border-zinc-700 flex items-center justify-center opacity-80"
                      title="Eliminar categoría"
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
          </div>

          <input
            type="text"
            value={concepto}
            onChange={(e) => setConcepto(e.target.value)}
            placeholder="Nota o detalle (opcional)..."
            className="w-full bg-zinc-950 border border-zinc-800 rounded-2xl p-3 text-xs text-zinc-200 focus:outline-none focus:border-pink-500"
          />

          <div className="grid grid-cols-4 gap-2 pt-2">
            {['1', '2', '3', 'C', '4', '5', '6', '⌫', '7', '8', '9', '.', '0'].map((btn) => (
              <button
                key={btn}
                type="button"
                onClick={() => handleNumClick(btn)}
                className={`py-3 rounded-2xl font-bold text-sm transition ${
                  btn === 'C' ? 'bg-red-500/20 text-red-300 border border-red-500/30' :
                  btn === '⌫' ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30' :
                  'bg-zinc-950 border border-zinc-800 text-zinc-200 hover:bg-zinc-800'
                }`}
              >
                {btn}
              </button>
            ))}
            <button
              onClick={guardarMovimiento}
              className="col-span-3 py-3 bg-gradient-to-r from-pink-500 to-purple-600 text-white font-black rounded-2xl shadow-lg shadow-pink-500/20 text-sm"
            >
              ✓ Confirmar
            </button>
          </div>
        </div>
      )}

      {/* MODAL EDITAR CATEGORÍA */}
      {catEditando && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-zinc-900 border border-zinc-800 p-5 rounded-3xl w-full max-w-sm space-y-4 animate-fadeIn">
            <h3 className="text-sm font-bold text-pink-400">✏️ Editar categoría</h3>

            <div>
              <label className="text-[11px] text-zinc-400 block mb-1">Nombre</label>
              <input
                type="text"
                value={catEditando.nombre}
                onChange={(e) => setCatEditando({ ...catEditando, nombre: e.target.value })}
                className="w-full bg-zinc-950 border border-zinc-800 rounded-xl p-2.5 text-xs text-zinc-100 focus:outline-none focus:border-pink-500"
              />
            </div>

            <div>
              <label className="text-[11px] text-zinc-400 block mb-1">Icono (Emoji)</label>
              <input
                type="text"
                value={catEditando.icono}
                onChange={(e) => setCatEditando({ ...catEditando, icono: e.target.value })}
                className="w-full bg-zinc-950 border border-zinc-800 rounded-xl p-3 text-center text-2xl text-zinc-100 focus:outline-none focus:border-pink-500"
              />
            </div>

            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => setCatEditando(null)}
                className="flex-1 py-2.5 bg-zinc-800 text-zinc-300 font-bold rounded-xl text-xs"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={guardarCategoria}
                className="flex-1 py-2.5 bg-pink-600 hover:bg-pink-500 text-white font-bold rounded-xl text-xs"
              >
                Guardar Cambios
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL AGREGAR NUEVA CATEGORÍA */}
      {mostrarModalCat && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-zinc-900 border border-zinc-800 p-5 rounded-3xl w-full max-w-sm space-y-4 animate-fadeIn">
            <h3 className="text-sm font-bold text-pink-400">✨ Nueva Categoría de {nuevaCatTipo}</h3>

            <div>
              <label className="text-[11px] text-zinc-400 block mb-1">Nombre de la categoría</label>
              <input
                type="text"
                value={nuevaCatNombre}
                onChange={(e) => setNuevaCatNombre(e.target.value)}
                placeholder="Ej. Libros, Ropa, Regalo..."
                className="w-full bg-zinc-950 border border-zinc-800 rounded-xl p-2.5 text-xs text-zinc-100 focus:outline-none focus:border-pink-500"
              />
            </div>

            <div>
              <label className="text-[11px] text-zinc-400 block mb-1">Icono (Emoji)</label>
              <input
                type="text"
                value={nuevaCatIcono}
                onChange={(e) => setNuevaCatIcono(e.target.value)}
                placeholder="Ej. 📚, 👔, 🎁"
                className="w-full bg-zinc-950 border border-zinc-800 rounded-xl p-2.5 text-xs text-zinc-100 focus:outline-none focus:border-pink-500 text-center text-lg"
              />
            </div>

            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => setMostrarModalCat(false)}
                className="flex-1 py-2.5 bg-zinc-800 text-zinc-300 font-bold rounded-xl text-xs"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={agregarCategoria}
                className="flex-1 py-2.5 bg-pink-600 hover:bg-pink-500 text-white font-bold rounded-xl text-xs"
              >
                Agregar Categoría
              </button>
            </div>
          </div>
        </div>
      )}

      {/* VISTA 4: ANÁLISIS DE GASTOS Y EDITAR PRESUPUESTO MENSUAL 📊 */}
      {vista === 'analisis' && (
        <div className="space-y-4">
          <div className="flex justify-between items-center bg-zinc-900/90 p-3 rounded-2xl border border-zinc-800 text-xs">
            <button
              onClick={() => setOffsetMes(offsetMes - 1)}
              className="px-2.5 py-1 bg-zinc-950 text-pink-400 rounded-xl border border-zinc-800 font-bold"
            >
              ◀
            </button>
            <span className="font-bold text-pink-300 capitalize">{mesNombreVisual} {anioVisual}</span>
            <button
              onClick={() => setOffsetMes(offsetMes + 1)}
              className="px-2.5 py-1 bg-zinc-950 text-pink-400 rounded-xl border border-zinc-800 font-bold"
            >
              ▶
            </button>
          </div>

          {/* Barra de Presupuesto Mensual con opción de Edición ✏️ */}
          <div className="bg-zinc-900/80 p-5 rounded-3xl border border-zinc-800 space-y-3">
            <div className="flex justify-between items-center text-xs">
              <div className="flex items-center gap-2">
                <span className="font-bold text-pink-400">Presupuesto de {mesNombreVisual}</span>
                <button
                  type="button"
                  onClick={() => {
                    setNuevoPresupuestoInput(presupuestoMensual.toString());
                    setEditandoPresupuesto(true);
                  }}
                  className="text-zinc-400 hover:text-pink-300 transition text-[11px]"
                  title="Editar presupuesto límite"
                >
                  ✏️
                </button>
              </div>
              <span className="text-zinc-400 font-semibold">{porcentajePresupuesto}% Usado</span>
            </div>

            <div className="w-full h-3 bg-zinc-950 rounded-full overflow-hidden border border-zinc-800">
              <div 
                className={`h-full transition-all duration-500 rounded-full ${
                  porcentajePresupuesto > 90 ? 'bg-red-500' :
                  porcentajePresupuesto > 70 ? 'bg-amber-500' : 'bg-gradient-to-r from-pink-500 to-purple-500'
                }`}
                style={{ width: `${porcentajePresupuesto}%` }}
              />
            </div>

            <div className="flex justify-between items-center text-[11px] text-zinc-400 pt-1">
              <span>Gastado: {formatMonto(totalGastosMesVisual)}</span>
              <span>Límite: ${presupuestoMensual}</span>
            </div>
          </div>

          {/* Modal para Editar Límite de Presupuesto */}
          {editandoPresupuesto && (
            <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
              <div className="bg-zinc-900 border border-zinc-800 p-5 rounded-3xl w-full max-w-sm space-y-4 animate-fadeIn">
                <h3 className="text-sm font-bold text-pink-400">✏️ Cambiar Presupuesto Mensual</h3>

                <div>
                  <label className="text-[11px] text-zinc-400 block mb-1">Nuevo Límite de Gastos ($ MXN)</label>
                  <input
                    type="number"
                    value={nuevoPresupuestoInput}
                    onChange={(e) => setNuevoPresupuestoInput(e.target.value)}
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-xl p-2.5 text-xs text-zinc-100 focus:outline-none focus:border-pink-500"
                  />
                </div>

                <div className="flex gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setEditandoPresupuesto(false)}
                    className="flex-1 py-2.5 bg-zinc-800 text-zinc-300 font-bold rounded-xl text-xs"
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const num = parseFloat(nuevoPresupuestoInput);
                      if (!isNaN(num) && num > 0) {
                        setPresupuestoMensual(num);
                      }
                      setEditandoPresupuesto(false);
                    }}
                    className="flex-1 py-2.5 bg-pink-600 hover:bg-pink-500 text-white font-bold rounded-xl text-xs"
                  >
                    Guardar
                  </button>
                </div>
              </div>
            </div>
          )}

          <div className="bg-zinc-900/80 p-5 rounded-3xl border border-zinc-800 space-y-4">
            <h3 className="text-xs font-bold text-pink-400 uppercase tracking-wider">Gastos por Categoría</h3>

            {gastosMesSeleccionado.length === 0 ? (
              <p className="text-xs text-zinc-500 italic text-center py-2">No hay gastos registrados en {mesNombreVisual}.</p>
            ) : (
              <div className="space-y-3">
                {categoriasGastoAnalisis.map((cat) => {
                  const totalCat = gastosMesSeleccionado
                    .filter(t => t.categoria === cat.nombre)
                    .reduce((a, b) => a + b.monto, 0);

                  const porcentaje = totalGastosMesVisual > 0 ? ((totalCat / totalGastosMesVisual) * 100).toFixed(0) : '0';

                  if (totalCat === 0) return null;

                  return (
                    <div key={cat.id} className="space-y-1 text-xs">
                      <div className="flex justify-between items-center text-zinc-300 font-medium">
                        <span className="flex items-center gap-2">
                          <span>{cat.icono}</span>
                          <span>{cat.nombre}</span>
                        </span>
                        <span className="font-bold">{formatMonto(totalCat)} ({porcentaje}%)</span>
                      </div>
                      <div className="w-full h-2 bg-zinc-950 rounded-full overflow-hidden">
                        <div 
                          className="h-full bg-gradient-to-r from-pink-500 to-purple-500 rounded-full transition-all duration-500"
                          style={{ width: `${porcentaje}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

    </div>
  );
};