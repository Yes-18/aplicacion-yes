import React, { useState, useEffect } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, eliminarTransaccion, actualizarTransaccion, type CuentaFinanciera, type TransaccionDinero } from '../db/database';
import { getLocalDateISO } from '../utils/date';
import { AppIcon } from './AppIcon';
import { useTheme } from '../context/useTheme';
import { BackHomeButton } from './BackHomeButton';
import DateTimePicker from './DateTimePicker';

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

const ICONOS_CUENTA = ['💳', '🏦', '💵', '📒', '🐷'] as const;
const CUENTAS_VACIAS: CuentaFinanciera[] = [];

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

export const MoneyManager: React.FC<{ onVolver: () => void }> = ({ onVolver }) => {
  const { tema } = useTheme();
  const transacciones = useLiveQuery(
    () => db.finanzas.orderBy('timestamp').reverse().toArray(),
    [],
  ) ?? [];
  const cuentas = useLiveQuery(
    () => db.cuentasFinanzas.orderBy('creadaEn').toArray(),
    [],
  ) ?? CUENTAS_VACIAS;
  const [vista, setVista] = useState<'diario' | 'calendario' | 'analisis' | 'nuevo'>('diario');
  const [ocultarSaldos, setOcultarSaldos] = useState<boolean>(false);
  const [cuentaSeleccionadaId, setCuentaSeleccionadaId] = useState<number | null>(null);
  const [mostrarFormularioCuenta, setMostrarFormularioCuenta] = useState(false);
  const [nombreCuentaNueva, setNombreCuentaNueva] = useState('');
  const [iconoCuentaNueva, setIconoCuentaNueva] = useState<string>('💳');
  const [saldoInicialCuenta, setSaldoInicialCuenta] = useState('0');
  const [errorCuenta, setErrorCuenta] = useState('');
  const [cuentaParaEliminar, setCuentaParaEliminar] = useState<CuentaFinanciera | null>(null);
  const [cuentaDestinoMovimientos, setCuentaDestinoMovimientos] = useState<number | null>(null);
  const [errorEliminarCuenta, setErrorEliminarCuenta] = useState('');
  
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
  const [errorCategoria, setErrorCategoria] = useState<string>('');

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
  const [categoriaSel, setCategoriaSel] = useState<string>(() => categoriasGasto[0]?.nombre ?? '');
  const [fechaRegistro, setFechaRegistro] = useState<string>(() => getLocalDateISO());

  // Estado para Edición
  const [editandoTransaccion, setEditandoTransaccion] = useState<TransaccionDinero | null>(null);

  const cuentaSeleccionadaIdActiva = cuentas.some(cuenta => cuenta.id === cuentaSeleccionadaId)
    ? cuentaSeleccionadaId
    : cuentas[0]?.id ?? null;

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
    if (isNaN(montoNum) || montoNum <= 0 || cuentaSeleccionadaIdActiva === null) return;
    const categorias = tipo === 'gasto' ? categoriasGasto : categoriasIngreso;
    if (!categorias.some(categoria => categoria.nombre === categoriaSel)) return;

    await db.finanzas.add({
      fecha: fechaRegistro,
      timestamp: new Date(fechaRegistro + 'T12:00:00').getTime(),
      concepto: concepto.trim() || categoriaSel,
      monto: montoNum,
      categoria: categoriaSel,
      tipo,
      cuentaId: cuentaSeleccionadaIdActiva,
    });

    setMontoStr('0');
    setConcepto('');
    setVista('diario');
  };

  // Guardar movimiento directo de Ahorro 💎
  const guardarAhorroDirecto = async () => {
    const montoNum = Number(montoAhorroInput);
    if (isNaN(montoNum) || montoNum <= 0 || cuentaSeleccionadaIdActiva === null) return;

    const hoyISO = getLocalDateISO();

    await db.finanzas.add({
      fecha: hoyISO,
      timestamp: Date.now(),
      concepto: tipoAccionAhorro === 'ingreso' ? 'Ahorro Guardado 💎' : 'Retiro de Ahorro 💎',
      monto: montoNum,
      categoria: 'Ahorro',
      tipo: tipoAccionAhorro,
      cuentaId: cuentaSeleccionadaIdActiva,
    });

    setMontoAhorroInput('');
    setMostrarModalAhorro(false);
  };

  const agregarCuenta = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nombre = nombreCuentaNueva.trim();
    const saldoInicial = Number(saldoInicialCuenta);
    if (!nombre) {
      setErrorCuenta('Escribe un nombre para la cuenta.');
      return;
    }
    if (!Number.isFinite(saldoInicial) || saldoInicial < 0) {
      setErrorCuenta('El saldo inicial debe ser cero o mayor.');
      return;
    }
    if (cuentas.some(cuenta => cuenta.nombre.toLocaleLowerCase() === nombre.toLocaleLowerCase())) {
      setErrorCuenta('Ya existe una cuenta con ese nombre.');
      return;
    }
    try {
      const id = await db.cuentasFinanzas.add({
        nombre,
        icono: iconoCuentaNueva,
        saldoInicial,
        creadaEn: Date.now(),
      });
      setCuentaSeleccionadaId(id);
      setNombreCuentaNueva('');
      setIconoCuentaNueva('💳');
      setSaldoInicialCuenta('0');
      setErrorCuenta('');
      setMostrarFormularioCuenta(false);
    } catch (causa) {
      console.error('No se pudo crear la cuenta financiera.', causa);
      setErrorCuenta('No se pudo crear la cuenta. Inténtalo de nuevo.');
    }
  };

  const solicitarEliminarCuenta = (cuenta: CuentaFinanciera) => {
    setCuentaParaEliminar(cuenta);
    setCuentaDestinoMovimientos(cuentas.find(otra => otra.id !== cuenta.id)?.id ?? null);
    setErrorEliminarCuenta('');
  };

  const confirmarEliminarCuenta = async (conservarMovimientos: boolean) => {
    const cuentaId = cuentaParaEliminar?.id;
    const destinoId = cuentaDestinoMovimientos;
    if (cuentaId === undefined) {
      setErrorEliminarCuenta('No se pudo identificar la cuenta que quieres eliminar.');
      return;
    }

    if (conservarMovimientos && (destinoId === null || destinoId === cuentaId)) {
      setErrorEliminarCuenta('Selecciona otra cuenta para conservar los movimientos.');
      return;
    }

    try {
      await db.transaction('rw', db.cuentasFinanzas, db.finanzas, async () => {
        const cuentaOrigen = await db.cuentasFinanzas.get(cuentaId);
        if (!cuentaOrigen) throw new Error('La cuenta ya no existe.');
        const movimientosCuenta = db.finanzas.where('cuentaId').equals(cuentaId);
        if (conservarMovimientos) {
          if (destinoId === null) throw new Error('Falta seleccionar la cuenta de destino.');
          const cuentaDestino = await db.cuentasFinanzas.get(destinoId);
          if (!cuentaDestino) throw new Error('La cuenta de destino ya no existe.');
          await movimientosCuenta.modify({ cuentaId: destinoId });
          await db.cuentasFinanzas.update(destinoId, {
            saldoInicial: cuentaDestino.saldoInicial + cuentaOrigen.saldoInicial,
          });
        } else {
          await movimientosCuenta.delete();
        }
        await db.cuentasFinanzas.delete(cuentaId);
      });

      if (cuentaSeleccionadaId === cuentaId) setCuentaSeleccionadaId(null);
      setCuentaParaEliminar(null);
      setCuentaDestinoMovimientos(null);
      setErrorEliminarCuenta('');
    } catch (causa) {
      console.error('No se pudo eliminar la cuenta financiera.', causa);
      setErrorEliminarCuenta('No se pudo eliminar la cuenta. Inténtalo de nuevo.');
    }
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
    const nombre = nuevaCatNombre.trim();
    const categorias = nuevaCatTipo === 'gasto' ? categoriasGasto : categoriasIngreso;
    if (!nombre) {
      setErrorCategoria('Escribe un nombre para la categoría.');
      return;
    }
    if (categorias.some(categoria => categoria.nombre.toLocaleLowerCase() === nombre.toLocaleLowerCase())) {
      setErrorCategoria('Ya existe una categoría con ese nombre.');
      return;
    }

    const nuevaItem: CategoriaItem = {
      id: Date.now().toString(),
      nombre,
      icono: nuevaCatIcono || '⭐',
      color: nuevaCatTipo === 'ingreso'
        ? 'bg-emerald-100 text-emerald-800 border-emerald-300 dark:bg-emerald-950/50 dark:text-emerald-200 dark:border-emerald-800'
        : 'bg-red-100 text-red-800 border-red-300 dark:bg-red-950/50 dark:text-red-200 dark:border-red-800'
    };

    if (nuevaCatTipo === 'gasto') {
      setCategoriasGasto([...categoriasGasto, nuevaItem]);
    } else {
      setCategoriasIngreso([...categoriasIngreso, nuevaItem]);
    }
    if (tipo === nuevaCatTipo) setCategoriaSel(nuevaItem.nombre);

    setNuevaCatNombre('');
    setErrorCategoria('');
    setMostrarModalCat(false);
  };

  const guardarCategoria = async () => {
    if (!catEditando) return;
    const nombre = catEditando.nombre.trim();
    if (!nombre) {
      setErrorCategoria('Escribe un nombre para la categoría.');
      return;
    }

    const categorias = catEditando.tipo === 'gasto' ? categoriasGasto : categoriasIngreso;
    if (categorias.some(c => c.id !== catEditando.id && c.nombre.toLocaleLowerCase() === nombre.toLocaleLowerCase())) {
      setErrorCategoria('Ya existe una categoría con ese nombre.');
      return;
    }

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
    setErrorCategoria('');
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

  // Cálculo Fondo Ahorro Aparte 💎
  const ahorroEntradas = transacciones.filter(t => t.categoria === 'Ahorro' && t.tipo === 'ingreso').reduce((a, b) => a + b.monto, 0);
  const ahorroSalidas = transacciones.filter(t => t.categoria === 'Ahorro' && t.tipo === 'gasto').reduce((a, b) => a + b.monto, 0);
  const totalAhorroCuenta = ahorroEntradas - ahorroSalidas;

  const calcularSaldoCuenta = (cuenta: CuentaFinanciera) => cuenta.saldoInicial + transacciones
    .filter(transaccion => transaccion.cuentaId === cuenta.id)
    .reduce((saldo, transaccion) => {
      if (transaccion.categoria === 'Ahorro') {
        return saldo + (transaccion.tipo === 'ingreso' ? -transaccion.monto : transaccion.tipo === 'gasto' ? transaccion.monto : 0);
      }
      if (transaccion.tipo === 'ingreso') return saldo + transaccion.monto;
      if (transaccion.tipo === 'gasto' || transaccion.tipo === 'abono_moto') return saldo - transaccion.monto;
      return saldo;
    }, 0);
  const balance = cuentas.reduce((total, cuenta) => total + calcularSaldoCuenta(cuenta), 0);
  const movimientosCuentaSeleccionada = transacciones.filter(transaccion => transaccion.cuentaId === cuentaSeleccionadaIdActiva);
  const cuentaSeleccionada = cuentas.find(cuenta => cuenta.id === cuentaSeleccionadaIdActiva);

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
  const movimientosCuentaParaEliminar = cuentaParaEliminar
    ? transacciones.filter(transaccion => transaccion.cuentaId === cuentaParaEliminar.id).length
    : 0;
  const categoriasGastoAnalisis = [
    ...categoriasGasto,
    ...Array.from(new Set(gastosMesSeleccionado.map(t => t.categoria)))
      .filter(nombre => !categoriasGasto.some(categoria => categoria.nombre === nombre))
      .map(nombre => ({
        id: `historial-${nombre}`,
        nombre,
        icono: '💸',
        color: 'bg-red-100 text-red-800 border-red-300 dark:bg-red-950/50 dark:text-red-200 dark:border-red-800'
      }))
  ];

  const listaCategoriasActual = tipo === 'ingreso' ? categoriasIngreso : categoriasGasto;

  return (
    <div data-finance-theme={tema} className="finance-view w-full max-w-6xl mx-auto p-3 sm:p-4 lg:p-6 space-y-5 text-zinc-900 dark:text-zinc-100 font-sans pb-28">
      
      {/* Header Estilo Money+ */}
      <div className={`backdrop-blur-md p-5 rounded-3xl border flex flex-wrap gap-3 justify-between items-center shadow-sm ${
        tema === 'light'
          ? 'bg-gradient-to-br from-orange-50 via-white to-orange-50 border-orange-200 text-zinc-900'
          : 'bg-gradient-to-br from-orange-950/70 via-zinc-900 to-orange-950/40 border-orange-900/80 text-zinc-100'
      }`}>
        <div className="flex items-center gap-3">
        <BackHomeButton onClick={onVolver} color="orange" />
        <span className="text-2xl">
            <AppIcon icon="💵" />
          </span>
          <div>
          <span className="text-[10px] uppercase font-bold tracking-widest text-orange-500 dark:text-orange-300">Finanzas personales</span>
          <h1 className="text-xl font-bold flex items-center gap-2">
            Dinero & Cuentas
          </h1>
          </div>
        </div>
        <div className="text-right">
          <div className="flex items-center gap-1.5 justify-end">
            <span className="text-[10px] text-zinc-500 dark:text-zinc-400">Total disponible</span>
            <button 
              onClick={() => setOcultarSaldos(!ocultarSaldos)}
              type="button"
              className="text-xs text-zinc-500 dark:text-zinc-400 hover:text-orange-500 dark:hover:text-orange-300 transition"
              title="Ocultar/Mostrar saldo"
              aria-label={ocultarSaldos ? 'Mostrar saldos' : 'Ocultar saldos'}
            >
              <AppIcon icon={ocultarSaldos ? '🔒' : '🔓'} color={tema === 'light' ? '#c2410c' : '#fdba74'} />
            </button>
          </div>
          <span className={`text-lg font-extrabold ${balance >= 0 ? 'text-emerald-700 dark:text-emerald-300' : 'text-red-700 dark:text-red-300'}`}>
            {formatMonto(balance)}
          </span>
        </div>
      </div>

      <section className={`p-4 rounded-3xl border space-y-3 ${
        tema === 'light' ? 'bg-white border-zinc-200' : 'bg-zinc-900/80 border-zinc-800'
      }`}>
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="flex items-center gap-2 text-sm font-bold">
              <span className={`flex h-7 w-7 items-center justify-center rounded-lg ${tema === 'light' ? 'bg-orange-100' : 'bg-orange-950/60'}`}>
                <AppIcon icon="💳" color={tema === 'light' ? '#c2410c' : '#fdba74'} />
              </span>
              Mis cuentas
            </h2>
            <p className="text-[10px] text-zinc-500 dark:text-zinc-400">Separa efectivo, tarjeta y otras cuentas.</p>
          </div>
          <button
            type="button"
            onClick={() => { setMostrarFormularioCuenta(!mostrarFormularioCuenta); setErrorCuenta(''); }}
            className="shrink-0 rounded-xl bg-orange-500 px-3 py-2 text-[10px] font-bold text-white transition hover:bg-orange-600"
          >
            + Nueva cuenta
          </button>
        </div>
        {mostrarFormularioCuenta && (
          <form onSubmit={agregarCuenta} className={`grid grid-cols-1 sm:grid-cols-[1fr_110px_140px_auto] gap-2 rounded-2xl p-3 ${
            tema === 'light' ? 'bg-zinc-50' : 'bg-zinc-950/70'
          }`}>
            <input
              aria-label="Nombre de la nueva cuenta"
              value={nombreCuentaNueva}
              onChange={event => setNombreCuentaNueva(event.target.value)}
              placeholder="Ej. Tarjeta del banco"
              maxLength={50}
              required
              className="min-w-0 rounded-xl border border-zinc-200 bg-white px-3 py-2 text-xs text-zinc-900 outline-none focus:border-orange-400 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
            />
            <label className="flex items-center gap-2 rounded-xl border border-zinc-200 bg-white px-3 dark:border-zinc-700 dark:bg-zinc-900">
              <AppIcon icon={iconoCuentaNueva} />
              <select
                aria-label="Icono de la nueva cuenta"
                value={iconoCuentaNueva}
                onChange={event => setIconoCuentaNueva(event.target.value)}
                className="min-w-0 flex-1 bg-transparent py-2 text-xs text-zinc-900 outline-none dark:text-zinc-100"
              >
                {ICONOS_CUENTA.map(icono => (
                  <option key={icono} value={icono}>{icono}</option>
                ))}
              </select>
            </label>
            <input
              aria-label="Saldo inicial"
              type="number"
              min="0"
              step="0.01"
              value={saldoInicialCuenta}
              onChange={event => setSaldoInicialCuenta(event.target.value)}
              placeholder="Saldo inicial"
              className="min-w-0 rounded-xl border border-zinc-200 bg-white px-3 py-2 text-xs text-zinc-900 outline-none focus:border-orange-400 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
            />
            <button type="submit" className="rounded-xl bg-orange-500 px-4 py-2 text-xs font-bold text-white hover:bg-orange-600 dark:bg-orange-500 dark:hover:bg-orange-400">
              Crear cuenta
            </button>
            {errorCuenta && <p role="alert" className="text-xs text-red-600 dark:text-red-300 sm:col-span-4">{errorCuenta}</p>}
          </form>
        )}
        {cuentas.length === 0 ? (
          <p className="text-xs text-zinc-500 dark:text-zinc-400">No hay cuentas todavía. Usa «+ Nueva cuenta» para agregar una.</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
            {cuentas.map(cuenta => (
              <div
                key={cuenta.id}
                className={`flex min-w-0 items-center gap-2 rounded-2xl border p-3 transition ${
                  cuenta.id === cuentaSeleccionadaIdActiva
                    ? 'border-orange-500 bg-orange-500 text-white dark:border-orange-500 dark:bg-orange-500 dark:text-white'
                    : 'border-zinc-200 bg-zinc-50 text-zinc-700 hover:border-orange-200 dark:border-zinc-800 dark:bg-zinc-950/60 dark:text-zinc-300 dark:hover:border-orange-900'
                }`}
              >
                <button
                  type="button"
                  onClick={() => setCuentaSeleccionadaId(cuenta.id ?? null)}
                  aria-pressed={cuenta.id === cuentaSeleccionadaIdActiva}
                  className="min-w-0 flex-1 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-300 rounded-lg"
                >
                  <span className="flex items-center justify-between gap-2">
                    <span className="flex min-w-0 items-center gap-2">
                      <AppIcon icon={cuenta.icono} className="text-lg" />
                      <span className="truncate text-xs font-bold">{cuenta.nombre}</span>
                    </span>
                    {cuenta.esPrincipal && <span className="shrink-0 text-[9px] text-zinc-500 dark:text-zinc-400">Principal</span>}
                  </span>
                  <span className="mt-2 block text-sm font-black">{formatMonto(calcularSaldoCuenta(cuenta))}</span>
                </button>
                <button
                  type="button"
                  onClick={() => solicitarEliminarCuenta(cuenta)}
                  aria-label={`Eliminar cuenta ${cuenta.nombre}`}
                  title="Eliminar cuenta"
                  className={`shrink-0 rounded-xl p-2 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400 ${
                    cuenta.id === cuentaSeleccionadaIdActiva
                      ? 'text-white/90 hover:bg-white/15'
                      : 'text-rose-600 hover:bg-rose-100 dark:text-rose-300 dark:hover:bg-rose-950/60'
                  }`}
                >
                  <AppIcon icon="🗑️" color={cuenta.id === cuentaSeleccionadaIdActiva ? '#ffffff' : undefined} />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {cuentaParaEliminar && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="eliminar-cuenta-titulo"
            className={`w-full max-w-sm space-y-4 rounded-3xl border p-5 shadow-2xl ${
              tema === 'light' ? 'border-rose-200 bg-white text-zinc-900' : 'border-rose-900/70 bg-zinc-900 text-zinc-100'
            }`}
          >
            <div className="flex items-center gap-3">
              <span className={`flex h-10 w-10 items-center justify-center rounded-xl ${tema === 'light' ? 'bg-rose-100' : 'bg-rose-950/70'}`}>
                <AppIcon icon="🗑️" color={tema === 'light' ? '#be123c' : '#fda4af'} />
              </span>
              <h3 id="eliminar-cuenta-titulo" className="text-sm font-bold">Eliminar cuenta</h3>
            </div>

            {movimientosCuentaParaEliminar > 0 ? (
              <>
                <p className="text-xs leading-relaxed text-zinc-600 dark:text-zinc-300">
                  <span className="font-bold">{cuentaParaEliminar.nombre}</span> tiene {movimientosCuentaParaEliminar} {movimientosCuentaParaEliminar === 1 ? 'movimiento' : 'movimientos'}.
                  ¿Necesitas conservar esos registros?
                </p>
                {cuentas.some(cuenta => cuenta.id !== cuentaParaEliminar.id) && (
                  <>
                    <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                      Puedes trasladar también el saldo inicial de {formatMonto(cuentaParaEliminar.saldoInicial)} a otra cuenta.
                    </p>
                    <label className="block space-y-1 text-[11px] font-medium text-zinc-600 dark:text-zinc-300">
                      Mover los movimientos a:
                      <select
                        aria-label="Cuenta de destino para los movimientos"
                        value={cuentaDestinoMovimientos ?? ''}
                        onChange={event => setCuentaDestinoMovimientos(event.target.value ? Number(event.target.value) : null)}
                        className="w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-xs text-zinc-900 outline-none focus:border-orange-400 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
                      >
                        {cuentas.filter(cuenta => cuenta.id !== cuentaParaEliminar.id).map(cuenta => (
                          <option key={cuenta.id} value={cuenta.id}>{cuenta.nombre}</option>
                        ))}
                      </select>
                    </label>
                  </>
                )}
                {!cuentas.some(cuenta => cuenta.id !== cuentaParaEliminar.id) && (
                  <p className="text-[11px] text-rose-600 dark:text-rose-300">
                    No hay otra cuenta para guardar los movimientos; si continúas, se eliminarán junto con el saldo inicial de {formatMonto(cuentaParaEliminar.saldoInicial)}.
                  </p>
                )}
              </>
            ) : (
              <p className="text-xs text-zinc-600 dark:text-zinc-300">
                ¿Seguro que quieres eliminar la cuenta <span className="font-bold">{cuentaParaEliminar.nombre}</span>? También se quitará su saldo inicial de {formatMonto(cuentaParaEliminar.saldoInicial)}.
              </p>
            )}

            {errorEliminarCuenta && <p role="alert" className="text-xs text-rose-600 dark:text-rose-300">{errorEliminarCuenta}</p>}

            <div className="flex flex-col gap-2">
              {movimientosCuentaParaEliminar > 0 && cuentas.some(cuenta => cuenta.id !== cuentaParaEliminar.id) && (
                <button
                  type="button"
                  onClick={() => void confirmarEliminarCuenta(true)}
                  className="rounded-xl bg-orange-500 px-3 py-2.5 text-xs font-bold text-white transition hover:bg-orange-600"
                >
                  Conservar registros y eliminar cuenta
                </button>
              )}
              <button
                type="button"
                onClick={() => void confirmarEliminarCuenta(false)}
                className="rounded-xl bg-rose-600 px-3 py-2.5 text-xs font-bold text-white transition hover:bg-rose-700"
              >
                {movimientosCuentaParaEliminar > 0 ? 'Eliminar cuenta y movimientos' : 'Sí, eliminar cuenta'}
              </button>
              <button
                type="button"
                onClick={() => { setCuentaParaEliminar(null); setErrorEliminarCuenta(''); }}
                className={`rounded-xl px-3 py-2.5 text-xs font-bold transition ${
                  tema === 'light' ? 'bg-zinc-100 text-zinc-700 hover:bg-zinc-200' : 'bg-zinc-800 text-zinc-200 hover:bg-zinc-700'
                }`}
              >
                Cancelar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Navegación Interna de Pestañas */}
      <div className={`flex bg-zinc-900/90 p-1.5 rounded-2xl border border-zinc-800 text-xs text-center font-semibold ${
        tema === 'light' ? 'bg-white border-zinc-200' : ''
      }`}>
        <button
          onClick={() => setVista('diario')}
          className={`flex-1 py-2 rounded-xl transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400 ${vista === 'diario' ? 'bg-orange-500 text-white border border-orange-500 shadow-sm' : 'text-zinc-600 hover:bg-orange-50 dark:text-zinc-400 dark:hover:bg-zinc-800'}`}
        >
          <span className="inline-flex items-center justify-center gap-1.5">
            <AppIcon icon="📖" color={vista === 'diario' ? '#ffffff' : tema === 'light' ? '#c2410c' : '#fdba74'} />
            Registro
          </span>
        </button>
        <button
          onClick={() => setVista('calendario')}
          className={`flex-1 py-2 rounded-xl transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400 ${vista === 'calendario' ? 'bg-orange-500 text-white border border-orange-500 shadow-sm' : 'text-zinc-600 hover:bg-orange-50 dark:text-zinc-400 dark:hover:bg-zinc-800'}`}
        >
          <span className="inline-flex items-center justify-center gap-1.5">
            <AppIcon icon="📅" color={vista === 'calendario' ? '#ffffff' : tema === 'light' ? '#2563eb' : '#60a5fa'} />
            Calendario
          </span>
        </button>
        <button
          onClick={() => setVista('analisis')}
          className={`flex-1 py-2 rounded-xl transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400 ${vista === 'analisis' ? 'bg-orange-500 text-white border border-orange-500 shadow-sm' : 'text-zinc-600 hover:bg-orange-50 dark:text-zinc-400 dark:hover:bg-zinc-800'}`}
        >
          <span className="inline-flex items-center justify-center gap-1.5">
            <AppIcon icon="📊" color={vista === 'analisis' ? '#ffffff' : tema === 'light' ? '#047857' : '#34d399'} />
            Análisis
          </span>
        </button>
        <button
          onClick={() => setVista('nuevo')}
          className="flex-1 py-2 rounded-xl bg-orange-500 hover:bg-orange-600 dark:bg-orange-500 dark:hover:bg-orange-400 text-white font-bold shadow-sm transition"
        >
          + Agregar
        </button>
      </div>

      {/* VISTA 1: REGISTRO DIARIO */}
      {vista === 'diario' && (
        <div className="space-y-4">
          
          {/* Cuenta de Ahorros Aparte */}
          <div className="grid grid-cols-1 gap-3">
            <div className={`p-3.5 rounded-2xl border flex justify-between items-center ${
              tema === 'light' ? 'bg-emerald-50 border-emerald-200' : 'bg-emerald-950/30 border-emerald-900/70'
            }`}>
              <div>
                <p className="text-[11px] font-bold text-emerald-800 dark:text-emerald-200 flex items-center gap-2">
                  <AppIcon icon="🐷" className="text-lg" /> Mi Ahorro
                </p>
                <span className="text-sm font-black text-emerald-700 dark:text-emerald-300">{formatMonto(totalAhorroCuenta)}</span>
              </div>
              <button
                type="button"
                onClick={() => setMostrarModalAhorro(true)}
                className="text-[10px] bg-emerald-100 text-emerald-800 border border-emerald-200 px-3 py-2 rounded-lg font-bold hover:bg-emerald-200 transition dark:bg-emerald-900/50 dark:text-emerald-200 dark:border-emerald-800 dark:hover:bg-emerald-900"
              >
                Guardar / retirar
              </button>
            </div>
          </div>

          <div className={`p-4 rounded-3xl border space-y-3 ${
            tema === 'light' ? 'bg-white border-zinc-200' : 'bg-zinc-900/70 border-zinc-800'
          }`}>
            <div className="flex items-center justify-between gap-2">
              <h3 className="flex items-center gap-2 text-xs font-bold text-zinc-600 dark:text-zinc-300 uppercase tracking-wider">
                <span className={`flex h-7 w-7 items-center justify-center rounded-lg ${tema === 'light' ? 'bg-blue-100' : 'bg-blue-950/60'}`}>
                  <AppIcon icon="📋" color={tema === 'light' ? '#2563eb' : '#60a5fa'} />
                </span>
                Movimientos Recientes
              </h3>
              <span className="text-[10px] text-zinc-500 dark:text-zinc-400">{cuentaSeleccionada?.nombre ?? 'Selecciona una cuenta'}</span>
            </div>
            
            {movimientosCuentaSeleccionada.length === 0 ? (
              <p className="text-xs text-zinc-500 dark:text-zinc-400 italic text-center py-4">No hay movimientos en esta cuenta todavía.</p>
            ) : (
              <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
                {movimientosCuentaSeleccionada.map((t) => {
                  const catObj = [...categoriasGasto, ...categoriasIngreso].find(c => c.nombre === t.categoria);
                  const icono = t.categoria === 'Ahorro' ? '🐷' : t.tipo === 'ingreso' ? (catObj?.icono || '💵') : (catObj?.icono || '💸');

                  return (
                    <div key={t.id} className={`p-3 rounded-2xl border flex justify-between items-center text-xs ${
                      tema === 'light' ? 'bg-zinc-50 border-zinc-200' : 'bg-zinc-950/80 border-zinc-800/80'
                    }`}>
                      <div className="flex items-center gap-3">
                        <span className={`text-lg p-2 rounded-xl border ${
                          tema === 'light' ? 'bg-white border-zinc-200' : 'bg-zinc-900 border-zinc-800'
                        }`}><AppIcon icon={icono} /></span>
                        <div>
                          <p className="font-semibold text-zinc-800 dark:text-zinc-200">{t.concepto}</p>
                          <p className="text-[10px] text-zinc-500 dark:text-zinc-400">{t.fecha} • {t.categoria}</p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <span className={`font-bold ${t.tipo === 'ingreso' ? 'text-emerald-700 dark:text-emerald-300' : 'text-red-700 dark:text-red-300'}`}>
                          {t.tipo === 'ingreso' ? '+' : '-'}{formatMonto(t.monto)}
                        </span>
                        
                        <button 
                          onClick={() => iniciarEdicion(t)} 
                          className="rounded-lg p-1.5 text-amber-700 transition hover:bg-amber-100 dark:text-amber-300 dark:hover:bg-amber-950/50"
                          title="Editar movimiento"
                          aria-label={`Editar movimiento ${t.concepto}`}
                        >
                          <AppIcon icon="✏" color={tema === 'light' ? '#b45309' : '#fbbf24'} />
                        </button>

                        {t.id && (
                          <button 
                            onClick={() => setIdParaBorrar(t.id!)} 
                            className="rounded-lg p-1.5 text-rose-700 transition hover:bg-rose-100 dark:text-rose-300 dark:hover:bg-rose-950/50"
                            title="Eliminar movimiento"
                            aria-label={`Eliminar movimiento ${t.concepto}`}
                          >
                            <AppIcon icon="🗑️" color={tema === 'light' ? '#be123c' : '#fb7185'} />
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
          <div className={`border p-5 rounded-3xl w-full max-w-sm space-y-4 animate-fadeIn ${
            tema === 'light' ? 'bg-white border-emerald-200 text-zinc-900' : 'bg-zinc-900 border-emerald-900 text-zinc-100'
          }`}>
            <h3 className="text-sm font-bold text-emerald-800 dark:text-emerald-200 flex items-center gap-2">
              <AppIcon icon="🐷" /> Movimiento en Mi Ahorro
            </h3>
            <p className="text-[10px] text-zinc-500 dark:text-zinc-400">
              Se registra en {cuentaSeleccionada?.nombre ?? 'la cuenta seleccionada'}.
            </p>

            <div className="grid grid-cols-2 gap-2 text-xs">
              <button
                type="button"
                onClick={() => setTipoAccionAhorro('ingreso')}
                className={`py-2 rounded-xl font-bold border ${tipoAccionAhorro === 'ingreso' ? 'bg-emerald-100 border-emerald-300 text-emerald-800 dark:bg-emerald-950/50 dark:border-emerald-800 dark:text-emerald-200' : 'bg-zinc-100 border-zinc-200 text-zinc-500 dark:bg-zinc-950 dark:border-zinc-800'}`}
              >
                + Guardar Ahorro
              </button>
              <button
                type="button"
                onClick={() => setTipoAccionAhorro('gasto')}
                className={`py-2 rounded-xl font-bold border ${tipoAccionAhorro === 'gasto' ? 'bg-red-100 border-red-300 text-red-800 dark:bg-red-950/50 dark:border-red-800 dark:text-red-200' : 'bg-zinc-100 border-zinc-200 text-zinc-500 dark:bg-zinc-950 dark:border-zinc-800'}`}
              >
                - Retirar de Ahorro
              </button>
            </div>

            <div>
              <label className="text-[11px] text-zinc-400 block mb-1">Monto ($ MXN)</label>
              <input
                type="text"
                inputMode="decimal"
                value={montoAhorroInput}
                onChange={(e) => setMontoAhorroInput(e.target.value)}
                placeholder="0.00"
                className="w-full bg-zinc-50 border border-zinc-200 rounded-xl p-2.5 text-xs text-zinc-900 focus:outline-none focus:border-emerald-500 dark:bg-zinc-950 dark:border-zinc-800 dark:text-zinc-100"
              />
            </div>

            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => setMostrarModalAhorro(false)}
                className="flex-1 py-2.5 bg-zinc-100 text-zinc-700 font-bold rounded-xl text-xs dark:bg-zinc-800 dark:text-zinc-300"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={guardarAhorroDirecto}
                className={`flex-1 py-2.5 text-white font-bold rounded-xl text-xs ${tipoAccionAhorro === 'ingreso' ? 'bg-emerald-700 hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-500' : 'bg-red-700 hover:bg-red-800 dark:bg-red-600 dark:hover:bg-red-500'}`}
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
            <h3 className="text-sm font-bold text-orange-400">✏️ Editar Movimiento</h3>

            <div>
              <label className="text-[11px] text-zinc-400 block mb-1">Concepto / Nota</label>
              <input
                type="text"
                value={editandoTransaccion.concepto}
                onChange={(e) => setEditandoTransaccion({ ...editandoTransaccion, concepto: e.target.value })}
                className="w-full bg-zinc-950 border border-zinc-800 rounded-xl p-2.5 text-xs text-zinc-100 focus:outline-none focus:border-orange-500"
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
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-xl p-2.5 text-xs text-zinc-100 focus:outline-none focus:border-orange-500"
                />
              </div>

              <div>
                <label className="text-[11px] text-zinc-400 block mb-1">Fecha</label>
                <DateTimePicker
                  type="date"
                  value={editandoTransaccion.fecha}
                  onChange={(fecha) => setEditandoTransaccion({ ...editandoTransaccion, fecha })}
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-xl p-2.5 text-xs text-zinc-100 focus:outline-none focus:border-orange-500"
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
                className="flex-1 py-2.5 bg-orange-500 hover:bg-orange-500 text-white font-bold rounded-xl text-xs"
              >
                Guardar Cambios
              </button>
            </div>
          </div>
        </div>
      )}

      {/* VISTA 2: CALENDARIO MENSUAL 📅 */}
      {vista === 'calendario' && (
        <div className={`p-5 rounded-3xl border space-y-4 ${tema === 'light' ? 'bg-white border-zinc-200' : 'bg-zinc-900/80 border-zinc-800'}`}>
          <div className={`flex justify-between items-center p-2.5 rounded-2xl border ${tema === 'light' ? 'bg-zinc-50 border-zinc-200' : 'bg-zinc-950 border-zinc-800'}`}>
            <button
              onClick={() => setOffsetMes(offsetMes - 1)}
              aria-label="Mes anterior"
              className={`inline-flex items-center gap-2 p-1.5 px-3 rounded-xl font-bold text-xs transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400 ${tema === 'light' ? 'bg-white hover:bg-orange-50 text-orange-700' : 'bg-zinc-900 hover:bg-zinc-800 text-orange-300'}`}
            >
              <AppIcon icon="⬅" color={tema === 'light' ? '#c2410c' : '#fdba74'} />
            </button>
            
            <span className="text-xs font-bold text-orange-700 dark:text-orange-300 capitalize">
              {mesNombreVisual} {anioVisual}
            </span>

            <button
              onClick={() => setOffsetMes(offsetMes + 1)}
              aria-label="Mes siguiente"
              className={`inline-flex items-center gap-2 p-1.5 px-3 rounded-xl font-bold text-xs transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400 ${tema === 'light' ? 'bg-white hover:bg-orange-50 text-orange-700' : 'bg-zinc-900 hover:bg-zinc-800 text-orange-300'}`}
            >
              <AppIcon icon="➡" color={tema === 'light' ? '#c2410c' : '#fdba74'} />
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
                    esHoy
                      ? 'border-orange-400 bg-orange-50 dark:border-orange-700 dark:bg-orange-950/20'
                      : 'border-zinc-200 bg-white dark:border-zinc-800/80 dark:bg-zinc-950/60'
                  }`}
                >
                  <span className={`text-[10px] font-bold ${esHoy ? 'text-orange-700 dark:text-orange-300' : 'text-zinc-600 dark:text-zinc-400'}`}>{dia}</span>
                  {gastoDia > 0 ? (
                    <span className="text-[9px] font-extrabold text-red-800 bg-red-100 px-1 py-0.5 rounded-md w-full truncate dark:text-red-200 dark:bg-red-500/20">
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
        <div className={`backdrop-blur-md p-5 rounded-3xl border space-y-4 shadow-xl animate-fadeIn ${
          tema === 'light' ? 'bg-white border-orange-200' : 'bg-orange-950/40 border-orange-900/70'
        }`}>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <button
              type="button"
              onClick={() => cambiarTipo('gasto')}
              className={`py-2 rounded-xl font-bold border transition ${tipo === 'gasto' ? 'bg-orange-100 border-orange-300 text-orange-900 dark:bg-orange-900/70 dark:border-orange-700 dark:text-orange-100' : 'bg-zinc-50 border-zinc-200 text-zinc-500 dark:bg-orange-950/40 dark:border-orange-900/70 dark:text-orange-100/70'}`}
            >
              <span className="text-orange-700 dark:text-orange-300">−</span> Gasto
            </button>
            <button
              type="button"
              onClick={() => cambiarTipo('ingreso')}
              className={`py-2 rounded-xl font-bold border transition ${tipo === 'ingreso' ? 'bg-emerald-100 border-emerald-300 text-emerald-800 dark:bg-emerald-950/50 dark:border-emerald-800 dark:text-emerald-200' : 'bg-zinc-50 border-zinc-200 text-zinc-500 dark:bg-orange-950/40 dark:border-orange-900/70 dark:text-orange-100/70'}`}
            >
              <span className="text-emerald-700 dark:text-emerald-300">+</span> Ingreso
            </button>
          </div>

          <div className={`flex justify-between items-center p-2.5 rounded-xl border text-xs ${
            tema === 'light' ? 'bg-orange-50 border-orange-200' : 'bg-orange-950/45 border-orange-900/70'
          }`}>
            <span className="text-zinc-400 font-medium">Fecha del movimiento:</span>
            <DateTimePicker
              type="date"
              value={fechaRegistro}
              onChange={setFechaRegistro}
              className={`rounded-lg border p-1 text-xs focus:outline-none focus:border-orange-500 ${
                tema === 'light' ? 'bg-white border-orange-200 text-zinc-900' : 'bg-orange-950/70 border-orange-800 text-orange-50'
              }`}
            />
          </div>

          <label className="block space-y-1">
            <span className="text-[11px] text-zinc-500 dark:text-zinc-400 font-medium">Cuenta donde registrar</span>
            <select
              aria-label="Cuenta del movimiento"
              value={cuentaSeleccionadaIdActiva ?? ''}
              onChange={event => setCuentaSeleccionadaId(event.target.value ? Number(event.target.value) : null)}
              className="w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-xs text-zinc-900 focus:outline-none focus:border-orange-400 dark:border-orange-900 dark:bg-orange-950/70 dark:text-orange-50"
              required
            >
              {cuentas.map(cuenta => (
                <option key={cuenta.id} value={cuenta.id}>{cuenta.nombre}</option>
              ))}
            </select>
          </label>

          <div className={`p-4 rounded-2xl border text-right space-y-1 ${
            tema === 'light' ? 'bg-orange-50 border-orange-200' : 'bg-orange-950/45 border-orange-900/70'
          }`}>
            <span className="text-[10px] text-zinc-500 uppercase tracking-wider block">Monto a registrar</span>
            <span className={`text-3xl font-black ${tipo === 'ingreso' ? 'text-emerald-700 dark:text-emerald-300' : 'text-orange-700 dark:text-orange-300'}`}>${montoStr}</span>
          </div>

          <div>
              <div className="flex justify-between items-center mb-2">
                <p className="text-[11px] text-zinc-400 font-medium">Categorías de {tipo}:</p>
                <button
                  type="button"
                  onClick={() => {
                    setNuevaCatTipo(tipo === 'ingreso' ? 'ingreso' : 'gasto');
                    setErrorCategoria('');
                    setMostrarModalCat(true);
                  }}
                  className="text-[10px] text-orange-400 font-bold underline hover:text-orange-300"
                >
                  + Nueva Categoría
                </button>
              </div>

              <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2">
                {listaCategoriasActual.map((cat) => (
                  <div key={cat.id} className="relative group">
                    <button
                      type="button"
                      onClick={() => setCategoriaSel(cat.nombre)}
                      className={`w-full p-2.5 rounded-2xl border flex flex-col items-center gap-1 transition ${
                        categoriaSel === cat.nombre
                          ? (tipo === 'ingreso'
                            ? 'bg-emerald-100 text-emerald-800 border-emerald-300 dark:bg-emerald-950/50 dark:text-emerald-200 dark:border-emerald-800'
                            : 'bg-orange-100 text-orange-900 border-orange-300 dark:bg-orange-950/50 dark:text-orange-200 dark:border-orange-800') + ' scale-105 shadow-md'
                          : 'bg-zinc-50 border-zinc-200 text-zinc-500 dark:bg-orange-950/40 dark:border-orange-900/70 dark:text-orange-100/80'
                      }`}
                    >
                      <AppIcon icon={cat.icono} className="text-xl" />
                      <span className="text-[10px] font-bold truncate max-w-full">{cat.nombre}</span>
                    </button>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setErrorCategoria('');
                        setCatEditando({ ...cat, nombreAnterior: cat.nombre, tipo });
                      }}
                      className="absolute top-1 left-1 bg-orange-950 text-amber-200 hover:bg-orange-900 rounded-full w-4 h-4 text-[9px] border border-orange-800 flex items-center justify-center opacity-90"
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
                      className="absolute top-1 right-1 bg-orange-950 text-rose-200 hover:bg-rose-900 rounded-full w-4 h-4 text-[9px] border border-orange-800 flex items-center justify-center opacity-90"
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
            className={`w-full rounded-2xl border p-3 text-xs focus:outline-none focus:border-orange-500 ${
              tema === 'light' ? 'bg-orange-50 border-orange-200 text-zinc-900 placeholder:text-zinc-500' : 'bg-orange-950/45 border-orange-900/70 text-orange-50 placeholder:text-orange-200/60'
            }`}
          />

          <div className="grid grid-cols-4 gap-2 pt-2">
            {['1', '2', '3', 'C', '4', '5', '6', '⌫', '7', '8', '9', '.', '0'].map((btn) => (
              <button
                key={btn}
                type="button"
                onClick={() => handleNumClick(btn)}
                className={`py-3 rounded-2xl font-bold text-sm transition ${
                  btn === 'C'
                    ? (tema === 'light' ? 'bg-rose-100 text-rose-800 border border-rose-200 hover:bg-rose-200' : 'bg-rose-200 text-rose-900 border border-rose-300 hover:bg-rose-300') :
                  btn === '⌫'
                    ? (tema === 'light' ? 'bg-orange-200 text-orange-900 border border-orange-300 hover:bg-orange-300' : 'bg-orange-200 text-orange-950 border border-orange-300 hover:bg-orange-300') :
                  tema === 'light'
                    ? 'bg-orange-50 border border-orange-200 text-orange-950 hover:bg-orange-100 hover:border-orange-300'
                    : 'bg-orange-100 border border-orange-200 text-orange-950 hover:bg-orange-200 hover:border-orange-300'
                }`}
              >
                {btn}
              </button>
            ))}
            <button
              type="button"
              onClick={guardarMovimiento}
              disabled={cuentaSeleccionadaIdActiva === null}
              className={`col-span-3 py-3 font-black rounded-2xl shadow-sm text-sm transition disabled:opacity-50 ${
                tipo === 'ingreso'
                  ? 'bg-emerald-700 hover:bg-emerald-800 text-white dark:bg-emerald-600 dark:hover:bg-emerald-500'
                  : 'bg-orange-400 hover:bg-orange-500 text-orange-950'
              }`}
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
            <h3 className="text-sm font-bold text-orange-400">✏️ Editar categoría</h3>

            <div>
              <label className="text-[11px] text-zinc-400 block mb-1">Nombre</label>
              <input
                type="text"
                value={catEditando.nombre}
                onChange={(e) => {
                  setCatEditando({ ...catEditando, nombre: e.target.value });
                  setErrorCategoria('');
                }}
                className="w-full bg-zinc-950 border border-zinc-800 rounded-xl p-2.5 text-xs text-zinc-100 focus:outline-none focus:border-orange-500"
              />
            </div>
            {errorCategoria && <p className="text-[11px] text-red-400">{errorCategoria}</p>}

            <div>
              <label className="text-[11px] text-zinc-400 block mb-1">Icono (Emoji)</label>
              <input
                type="text"
                value={catEditando.icono}
                onChange={(e) => setCatEditando({ ...catEditando, icono: e.target.value })}
                className="w-full bg-zinc-950 border border-zinc-800 rounded-xl p-3 text-center text-2xl text-zinc-100 focus:outline-none focus:border-orange-500"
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
                className="flex-1 py-2.5 bg-orange-500 hover:bg-orange-500 text-white font-bold rounded-xl text-xs"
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
            <h3 className="text-sm font-bold text-orange-400">✨ Nueva Categoría de {nuevaCatTipo}</h3>

            <div>
              <label className="text-[11px] text-zinc-400 block mb-1">Nombre de la categoría</label>
              <input
                type="text"
                value={nuevaCatNombre}
                onChange={(e) => {
                  setNuevaCatNombre(e.target.value);
                  setErrorCategoria('');
                }}
                placeholder="Ej. Libros, Ropa, Regalo..."
                className="w-full bg-zinc-950 border border-zinc-800 rounded-xl p-2.5 text-xs text-zinc-100 focus:outline-none focus:border-orange-500"
              />
            </div>
            {errorCategoria && <p className="text-[11px] text-red-400">{errorCategoria}</p>}

            <div>
              <label className="text-[11px] text-zinc-400 block mb-1">Icono (Emoji)</label>
              <input
                type="text"
                value={nuevaCatIcono}
                onChange={(e) => setNuevaCatIcono(e.target.value)}
                placeholder="Ej. 📚, 👔, 🎁"
                className="w-full bg-zinc-950 border border-zinc-800 rounded-xl p-2.5 text-xs text-zinc-100 focus:outline-none focus:border-orange-500 text-center text-lg"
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
                className="flex-1 py-2.5 bg-orange-500 hover:bg-orange-500 text-white font-bold rounded-xl text-xs"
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
          <div className={`flex justify-between items-center p-3 rounded-2xl border text-xs ${tema === 'light' ? 'bg-white border-zinc-200' : 'bg-zinc-900/90 border-zinc-800'}`}>
            <button
              onClick={() => setOffsetMes(offsetMes - 1)}
              aria-label="Mes anterior"
              className={`px-2.5 py-1 rounded-xl border font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400 ${tema === 'light' ? 'bg-zinc-50 text-orange-700 border-zinc-200 hover:bg-orange-50' : 'bg-zinc-950 text-orange-300 border-zinc-800 hover:bg-zinc-800'}`}
            >
              <AppIcon icon="⬅" color={tema === 'light' ? '#c2410c' : '#fdba74'} />
            </button>
            <span className="font-bold text-orange-700 dark:text-orange-300 capitalize">{mesNombreVisual} {anioVisual}</span>
            <button
              onClick={() => setOffsetMes(offsetMes + 1)}
              aria-label="Mes siguiente"
              className={`px-2.5 py-1 rounded-xl border font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400 ${tema === 'light' ? 'bg-zinc-50 text-orange-700 border-zinc-200 hover:bg-orange-50' : 'bg-zinc-950 text-orange-300 border-zinc-800 hover:bg-zinc-800'}`}
            >
              <AppIcon icon="➡" color={tema === 'light' ? '#c2410c' : '#fdba74'} />
            </button>
          </div>

          {/* Barra de Presupuesto Mensual con opción de Edición ✏️ */}
          <div className={`p-5 rounded-3xl border space-y-3 ${tema === 'light' ? 'bg-white border-zinc-200' : 'bg-zinc-900/80 border-zinc-800'}`}>
            <div className="flex justify-between items-center text-xs">
              <div className="flex items-center gap-2">
                <span className="font-bold text-orange-400">Presupuesto de {mesNombreVisual}</span>
                <button
                  type="button"
                  onClick={() => {
                    setNuevoPresupuestoInput(presupuestoMensual.toString());
                    setEditandoPresupuesto(true);
                  }}
                  className="text-zinc-400 hover:text-orange-300 transition text-[11px]"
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
                  porcentajePresupuesto > 70 ? 'bg-amber-500' : 'bg-gradient-to-r from-red-400 to-rose-600'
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
                <h3 className="text-sm font-bold text-orange-400">✏️ Cambiar Presupuesto Mensual</h3>

                <div>
                  <label className="text-[11px] text-zinc-400 block mb-1">Nuevo Límite de Gastos ($ MXN)</label>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={nuevoPresupuestoInput}
                    onChange={(e) => setNuevoPresupuestoInput(e.target.value)}
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-xl p-2.5 text-xs text-zinc-100 focus:outline-none focus:border-orange-500"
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
                      const num = Number(nuevoPresupuestoInput);
                      if (Number.isFinite(num) && num > 0) {
                        setPresupuestoMensual(num);
                      }
                      setEditandoPresupuesto(false);
                    }}
                    className="flex-1 py-2.5 bg-orange-500 hover:bg-orange-500 text-white font-bold rounded-xl text-xs"
                  >
                    Guardar
                  </button>
                </div>
              </div>
            </div>
          )}

          <div className={`p-5 rounded-3xl border space-y-4 ${tema === 'light' ? 'bg-white border-zinc-200' : 'bg-zinc-900/80 border-zinc-800'}`}>
            <h3 className="text-xs font-bold text-orange-400 uppercase tracking-wider">Gastos por Categoría</h3>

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
                          <AppIcon icon={cat.icono} />
                          <span>{cat.nombre}</span>
                        </span>
                        <span className="font-bold text-red-700 dark:text-red-300">{formatMonto(totalCat)} ({porcentaje}%)</span>
                      </div>
                      <div className="w-full h-2 bg-zinc-950 rounded-full overflow-hidden">
                        <div 
                          className="h-full bg-gradient-to-r from-red-500 to-orange-600 rounded-full transition-all duration-500"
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