import React, { useState, useEffect, useRef } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, type MetaItem, type ActividadPlanificador, type MetaAccion, type MomentoBloque, type PrioridadActividad, type TipoActividadHorario } from '../db/database';
import { useTheme } from '../context/useTheme';
import { sound, solicitarPermisoNotificaciones, emitirNotificacionDispositivo, type TipoSonido } from '../utils/audioAndNotifications';
import { getCurrentTimestamp, getLocalDateISO } from '../utils/date';
import { useDeviceType } from '../hooks/useDeviceType';
import { AppIcon } from './AppIcon';
import { BackHomeButton, BackButton } from './BackHomeButton';
import DateTimePicker from './DateTimePicker';

interface MetasPlanViewProps {
  onVolver: () => void;
  onNavigateProgreso?: () => void;
  subVistaInicial?: 'metas' | 'hoy' | 'semana' | 'calendario' | 'horarios';
}

export const MetasPlanView: React.FC<MetasPlanViewProps> = ({ 
  onVolver, 
  onNavigateProgreso,
  subVistaInicial = 'metas' 
}) => {
  const { tema } = useTheme();
  const { isDesktop } = useDeviceType();

  // 5 Vistas Principales del Módulo Plan
  const [tab, setTab] = useState<'metas' | 'hoy' | 'semana' | 'calendario' | 'horarios'>(subVistaInicial);
  
  // Meta en detalle
  const [metaSeleccionadaId, setMetaSeleccionadaId] = useState<number | null>(null);

  // Fechas y Calendario
  const hoyISO = getLocalDateISO();
  const [fechaSeleccionada, setFechaSeleccionada] = useState<string>(hoyISO);
  const [mesCalendario, setMesCalendario] = useState<Date>(new Date());

  // Actividad seleccionada y modal posponer
  const [actividadSeleccionada, setActividadSeleccionada] = useState<ActividadPlanificador | null>(null);
  const [mostrarModalPosponer, setMostrarModalPosponer] = useState<boolean>(false);

  // Acción individual seleccionada para opciones
  const [accionMenuSeleccionada, setAccionMenuSeleccionada] = useState<MetaAccion | null>(null);

  // 🔔 Banner flotante de recordatorio interactivo
  const [toastAlarma, setToastAlarma] = useState<{ actividad: ActividadPlanificador; hora: string } | null>(null);
  const actividadesNotificadas = useRef<Set<string>>(new Set());

  // Base de datos
  const metasSinOrden = useLiveQuery(() => db.metas.toArray(), []) ?? [];
  const metas = [...metasSinOrden].sort((a, b) => {
    const aCompleta = (a.progreso || 0) >= 100 || a.estado === 'completada';
    const bCompleta = (b.progreso || 0) >= 100 || b.estado === 'completada';
    if (!aCompleta && bCompleta) return -1;
    if (aCompleta && !bCompleta) return 1;
    const pesoPrioridad = { alta: 3, media: 2, baja: 1 };
    return (pesoPrioridad[b.prioridad] || 2) - (pesoPrioridad[a.prioridad] || 2);
  });
  const metaSeleccionadaDetalle = metas.find(meta => meta.id === metaSeleccionadaId) ?? null;
  const actividades = useLiveQuery(
    () => db.planificador.where('fechaISO').equals(fechaSeleccionada).toArray(),
    [fechaSeleccionada],
  ) ?? [];
  const bloquesHorarios = useLiveQuery(
    () => db.disponibilidad.where('diaSemana').equals(new Date(`${fechaSeleccionada}T12:00:00`).getDay()).toArray(),
    [fechaSeleccionada],
  ) ?? [];

  // Modal Meta
  const [mostrarModalMeta, setMostrarModalMeta] = useState<boolean>(false);
  const [metaEditandoId, setMetaEditandoId] = useState<number | null>(null);
  const [nombreMeta, setNombreMeta] = useState<string>('');
  const [motivoMeta, setMotivoMeta] = useState<string>('');
  const [iconoMeta, setIconoMeta] = useState<string>('🎯');
  const [areaMeta, setAreaMeta] = useState<string>('carrera');
  const [fechaObjMeta, setFechaObjMeta] = useState<string>('');
  const [prioridadMeta, setPrioridadMeta] = useState<'alta' | 'media' | 'baja'>('alta');

  // Modal Avanzado: "+ Nueva Acción / Hábito"
  const [mostrarModalNuevaAccion, setMostrarModalNuevaAccion] = useState<boolean>(false);
  const [accionEnDetalleNombre, setAccionEnDetalleNombre] = useState<string>('');
  const [accionEnDetalleDuracion, setAccionEnDetalleDuracion] = useState<number>(15);
  const [accionEnDetalleEsHabito, setAccionEnDetalleEsHabito] = useState<boolean>(true);
  const [diasSemanaSeleccionados, setDiasSemanaSeleccionados] = useState<number[]>([1, 2, 3, 4, 5]);
  const [accionEnDetallePrioridad, setAccionEnDetallePrioridad] = useState<'alta' | 'media' | 'baja'>('alta');
  const [franjaSeleccionada, setFranjaSeleccionada] = useState<MomentoBloque>('manana');
  const [vecesAlDia, setVecesAlDia] = useState<number>(1);
  const [recordatoriosLista, setRecordatoriosLista] = useState<string[]>(['07:55']);
  const [nuevoRecordatorioInput, setNuevoRecordatorioInput] = useState<string>('12:00');
  const [sonidoElegido, setSonidoElegido] = useState<TipoSonido>('chime_floral');

  // Modal Crear / Editar Actividad General (Planificador)
  const [mostrarModalActividad, setMostrarModalActividad] = useState<boolean>(false);
  const [actividadEditandoId, setActividadEditandoId] = useState<number | null>(null);
  const [nuevaActNombre, setNuevaActNombre] = useState<string>('');
  const [nuevaActArea, setNuevaActArea] = useState<string>('carrera');
  const [nuevaActHoraInicio, setNuevaActHoraInicio] = useState<string>('17:00');
  const [nuevaActHoraFin, setNuevaActHoraFin] = useState<string>('17:45');
  const [nuevaActDuracion, setNuevaActDuracion] = useState<number>(45);
  const [nuevaActTipo, setNuevaActTipo] = useState<'fija' | 'preferida' | 'flexible' | 'recurrente' | 'opcional'>('flexible');
  const [nuevaActPrioridad, setNuevaActPrioridad] = useState<'alta' | 'media' | 'baja'>('alta');
  const [nuevaActMetaId, setNuevaActMetaId] = useState<number | undefined>(undefined);

  // Formulario Horarios
  const [etiquetaHorario, setEtiquetaHorario] = useState<string>('');
  const [horaInicioDisp, setHoraInicioDisp] = useState<string>('08:00');
  const [horaFinDisp, setHoraFinDisp] = useState<string>('14:00');
  const [esOcupadoDisp, setEsOcupadoDisp] = useState<boolean>(true);

  // Modales Borrado
  const [idMetaParaBorrar, setIdMetaParaBorrar] = useState<number | null>(null);
  const [idActividadParaBorrar, setIdActividadParaBorrar] = useState<number | null>(null);

  const iconosDisponibles: string[] = ['🎯', '💻', '🇬🇧', '🏋️', '🎓', '💰', '❤️', '✨', '📚', '🌱', '🧘', '🚀', '🏆', '🎨', '🧴', '🏍️', '🌸', '☀️'];
  const horasRapidas: string[] = ['07:00', '08:00', '09:00', '11:00', '13:00', '15:00', '16:30', '17:00', '18:00', '19:00', '20:00', '21:30'];

  const diasNombres = [
    { id: 1, label: 'L' },
    { id: 2, label: 'M' },
    { id: 3, label: 'M' },
    { id: 4, label: 'J' },
    { id: 5, label: 'V' },
    { id: 6, label: 'S' },
    { id: 0, label: 'D' },
  ];

  const listaSonidos: { id: TipoSonido; nombre: string; icono: string }[] = [
    { id: 'chime_floral', nombre: 'Campana Floral', icono: '🌸' },
    { id: 'cristal_bell', nombre: 'Cristal Bell', icono: '🔔' },
    { id: 'arpegio_magico', nombre: 'Arpegio Mágico', icono: '✨' },
    { id: 'gota_agua', nombre: 'Gota de Agua', icono: '💧' },
    { id: 'marimba', nombre: 'Marimba Suave', icono: '🎵' },
  ];

  useEffect(() => {
    void solicitarPermisoNotificaciones().catch(error => {
      console.warn('No se pudo solicitar permiso para notificaciones:', error);
    });
  }, []);

  // Monitor en tiempo real de recordatorios
  useEffect(() => {
    const timer = setInterval(async () => {
      try {
        const ahora = new Date();
        const horaActualStr = `${String(ahora.getHours()).padStart(2, '0')}:${String(ahora.getMinutes()).padStart(2, '0')}`;
        const fechaActualISO = getLocalDateISO(ahora);

        const actividadesHoy = await db.planificador.where('fechaISO').equals(fechaActualISO).toArray();
        
        for (const act of actividadesHoy) {
          const tieneRecordatorioAhora = act.recordatoriosHoras?.includes(horaActualStr) || act.horaInicio === horaActualStr;
          if (tieneRecordatorioAhora && act.estado !== 'completada') {
            const keyAlarma = `${act.id}_${fechaActualISO}_${horaActualStr}`;
            if (!actividadesNotificadas.current.has(keyAlarma)) {
              actividadesNotificadas.current.add(keyAlarma);
              
              emitirNotificacionDispositivo(
                `⏰ Recordatorio: ${act.titulo || 'Actividad'}`,
                `Es hora de tu actividad (${horaActualStr}).`,
                sonidoElegido
              );

              setToastAlarma({ actividad: act, hora: horaActualStr });
            }
          }
        }
      } catch {
        // Safe check
      }
    }, 20000);

    return () => clearInterval(timer);
  }, [sonidoElegido]);

  const toggleDiaSemana = (diaId: number) => {
    sound.playClick();
    if (diasSemanaSeleccionados.includes(diaId)) {
      setDiasSemanaSeleccionados(diasSemanaSeleccionados.filter(d => d !== diaId));
    } else {
      setDiasSemanaSeleccionados([...diasSemanaSeleccionados, diaId]);
    }
  };

  const agregarHoraRecordatorio = () => {
    if (!recordatoriosLista.includes(nuevoRecordatorioInput)) {
      sound.playClick();
      setRecordatoriosLista([...recordatoriosLista, nuevoRecordatorioInput].sort());
    }
  };

  const eliminarHoraRecordatorio = (hora: string) => {
    sound.playClick();
    setRecordatoriosLista(recordatoriosLista.filter(h => h !== hora));
  };

  const recalcularProgresoMeta = async (metaId: number) => {
    const metaObj = await db.metas.get(metaId);
    if (!metaObj) return;

    const totalAcciones = metaObj.acciones?.length || 1;
    let accionesCumplidas = 0;

    if (metaObj.acciones) {
      accionesCumplidas = metaObj.acciones.filter(a =>
        a.progresoFecha === hoyISO && (a.progresoVecesHoy || 0) >= (a.vecesPorDia || 1)
      ).length;
    }

    const nuevoPorcentaje = Math.min(100, Math.round((accionesCumplidas / totalAcciones) * 100));

    await db.metas.update(metaId, {
      progreso: nuevoPorcentaje,
      estado: nuevoPorcentaje === 100 ? 'completada' : 'activa'
    });

  };

  const resetearProgresoMeta = async (metaId: number) => {
    const metaObj = await db.metas.get(metaId);
    if (!metaObj) return;
    sound.playClick();

    const accionesReseteadas = metaObj.acciones?.map(a => ({
      ...a,
      progresoVecesHoy: 0
    })) || [];

    await db.metas.update(metaId, {
      progreso: 0,
      estado: 'activa',
      acciones: accionesReseteadas
    });

    const acts = await db.planificador.where('metaId').equals(metaId).toArray();
    for (const a of acts) {
      if (a.id) {
        await db.planificador.update(a.id, {
          estado: 'pendiente',
          vecesCompletadas: 0,
          fechaCompletado: undefined
        });
      }
    }

  };

  const incrementarContadorAccion = async (metaId: number | undefined, accion: MetaAccion) => {
    if (!metaId) return;

    const metaObj = await db.metas.get(metaId);
    if (!metaObj || !metaObj.acciones) return;

    const vecesMax = accion.vecesPorDia || 1;
    const progresoActual = accion.progresoFecha === hoyISO ? accion.progresoVecesHoy || 0 : 0;
    const nuevoProgreso = progresoActual + 1;

    let completado = false;
    if (nuevoProgreso >= vecesMax) {
      completado = true;
      sound.playPorNombre(sonidoElegido);
    } else {
      sound.playClick();
    }

    const accionesActualizadas = metaObj.acciones.map(a => {
      if (a.id === accion.id) {
        return {
          ...a,
          progresoVecesHoy: completado ? vecesMax : nuevoProgreso,
          progresoFecha: hoyISO
        };
      }
      return a;
    });

    await db.metas.update(metaId, { acciones: accionesActualizadas });

    const act = actividades.find(a => a.metaId === metaId && (a.accionId === accion.id || a.titulo.trim() === accion.nombre.trim()));
    if (act && act.id) {
      await db.planificador.update(act.id, {
        vecesCompletadas: completado ? vecesMax : nuevoProgreso,
        estado: completado ? 'completada' : 'en_progreso',
        fechaCompletado: completado ? hoyISO : undefined
      });
    }

    await recalcularProgresoMeta(metaId);
  };

  const resetearAccionIndividual = async (metaId: number | undefined, accionId: string) => {
    if (!metaId) return;
    const metaObj = await db.metas.get(metaId);
    if (!metaObj || !metaObj.acciones) return;
    sound.playClick();

    const accionesActualizadas = metaObj.acciones.map(a => {
      if (a.id === accionId) {
        return { ...a, progresoVecesHoy: 0, progresoFecha: hoyISO };
      }
      return a;
    });

    await db.metas.update(metaId, { acciones: accionesActualizadas });

    const act = actividades.find(a => a.metaId === metaId && a.accionId === accionId);
    if (act && act.id) {
      await db.planificador.update(act.id, {
        vecesCompletadas: 0,
        estado: 'pendiente',
        fechaCompletado: undefined
      });
    }

    setAccionMenuSeleccionada(null);
    await recalcularProgresoMeta(metaId);
  };

  const eliminarAccionDeMeta = async (metaId: number | undefined, accionId: string) => {
    if (!metaId) return;
    const metaObj = await db.metas.get(metaId);
    if (!metaObj || !metaObj.acciones) return;
    sound.playClick();

    const accionesActualizadas = metaObj.acciones.filter(a => a.id !== accionId);
    await db.metas.update(metaId, { acciones: accionesActualizadas });

    await db.planificador.where('metaId').equals(metaId).filter(a => a.accionId === accionId).delete();

    setAccionMenuSeleccionada(null);
    await recalcularProgresoMeta(metaId);
  };

  const guardarAccionEnDetalleMeta = async () => {
    if (!metaSeleccionadaDetalle?.id || !accionEnDetalleNombre.trim()) return;
    sound.playPorNombre(sonidoElegido);

    const nuevaAccion: MetaAccion = {
      id: getCurrentTimestamp().toString(),
      nombre: accionEnDetalleNombre.trim(),
      duracionMin: accionEnDetalleDuracion || 15,
      prioridad: accionEnDetallePrioridad || 'alta',
      esHabito: accionEnDetalleEsHabito,
      diasSemana: accionEnDetalleEsHabito ? diasSemanaSeleccionados : undefined,
      franja: franjaSeleccionada || 'manana',
      vecesPorDia: vecesAlDia || 1,
      progresoVecesHoy: 0,
      progresoFecha: hoyISO,
      recordatoriosHoras: recordatoriosLista
    };

    const accionesActualizadas = [...(metaSeleccionadaDetalle.acciones || []), nuevaAccion];

    await db.metas.update(metaSeleccionadaDetalle.id, {
      acciones: accionesActualizadas
    });

    await db.planificador.add({
      metaId: metaSeleccionadaDetalle.id,
      accionId: nuevaAccion.id,
      titulo: nuevaAccion.nombre,
      area: metaSeleccionadaDetalle.area || 'carrera',
      fechaISO: hoyISO,
      horaInicio: recordatoriosLista[0] || '08:00',
      duracionMinutos: nuevaAccion.duracionMin,
      tipoHorario: nuevaAccion.esHabito ? 'recurrente' : 'flexible',
      prioridad: nuevaAccion.prioridad,
      bloque: franjaSeleccionada || 'manana',
      estado: 'pendiente',
      esHabito: nuevaAccion.esHabito,
      recordatoriosHoras: recordatoriosLista,
      vecesObjetivo: vecesAlDia || 1,
      vecesCompletadas: 0
    });

    setAccionEnDetalleNombre('');
    setMostrarModalNuevaAccion(false);
    await recalcularProgresoMeta(metaSeleccionadaDetalle.id);
  };

  const abrirEditarMeta = (meta: MetaItem) => {
    sound.playClick();
    setMetaEditandoId(meta.id || null);
    setNombreMeta(meta.nombre || '');
    setMotivoMeta(meta.motivo || '');
    setIconoMeta(meta.icono || '🎯');
    setAreaMeta(meta.area || 'carrera');
    setFechaObjMeta(meta.fechaObjetivo || '');
    setPrioridadMeta(meta.prioridad || 'alta');
    setMostrarModalMeta(true);
  };

  const confirmarEliminarMeta = async () => {
    if (!idMetaParaBorrar) return;
    sound.playClick();
    await db.metas.delete(idMetaParaBorrar);
    await db.planificador.where('metaId').equals(idMetaParaBorrar).delete();
    setIdMetaParaBorrar(null);
    setMetaSeleccionadaId(null);
  };

  const guardarMetaModal = async () => {
    if (!nombreMeta.trim()) return;
    sound.playPorNombre(sonidoElegido);

    if (metaEditandoId !== null) {
      await db.metas.update(metaEditandoId, {
        nombre: nombreMeta.trim(),
        motivo: motivoMeta.trim() || undefined,
        icono: iconoMeta || '🎯',
        area: areaMeta || 'carrera',
        fechaObjetivo: fechaObjMeta || undefined,
        prioridad: prioridadMeta || 'alta'
      });
      await recalcularProgresoMeta(metaEditandoId);
    } else {
      await db.metas.add({
        nombre: nombreMeta.trim(),
        motivo: motivoMeta.trim() || undefined,
        icono: iconoMeta || '🎯',
        area: areaMeta || 'carrera',
        fechaObjetivo: fechaObjMeta || undefined,
        prioridad: prioridadMeta || 'alta',
        estado: 'activa',
        progreso: 0,
        fechaCreacion: hoyISO,
        acciones: []
      });
    }

    setMostrarModalMeta(false);
    setMetaEditandoId(null);
    setNombreMeta('');
    setMotivoMeta('');
    setFechaObjMeta('');
  };

  const toggleCompletarActividad = async (act: ActividadPlanificador) => {
    if (!act?.id) return;
    const nuevoEstado = act.estado === 'completada' ? 'pendiente' : 'completada';
    
    if (nuevoEstado === 'completada') {
      sound.playPorNombre(sonidoElegido);
    } else {
      sound.playClick();
    }

    await db.planificador.update(act.id, {
      estado: nuevoEstado,
      fechaCompletado: nuevoEstado === 'completada' ? hoyISO : undefined
    });

    if (act.metaId) {
      await recalcularProgresoMeta(act.metaId);
    }

    if (actividadSeleccionada?.id === act.id) {
      setActividadSeleccionada({ ...actividadSeleccionada, estado: nuevoEstado });
    }
  };

  const ejecutarPosponerConMinutos = async (minutos: number, esParaManana: boolean = false) => {
    if (!actividadSeleccionada?.id) return;
    sound.playClick();

    if (esParaManana) {
      const manana = new Date(fechaSeleccionada + 'T12:00:00');
      manana.setDate(manana.getDate() + 1);
      const mananaISO = getLocalDateISO(manana);
      await db.planificador.update(actividadSeleccionada.id, { fechaISO: mananaISO, estado: 'pospuesta' });
    } else {
      const ahora = new Date();
      ahora.setMinutes(ahora.getMinutes() + minutos);
      const nuevaHora = `${String(ahora.getHours()).padStart(2, '0')}:${String(ahora.getMinutes()).padStart(2, '0')}`;
      
      await db.planificador.update(actividadSeleccionada.id, { 
        horaInicio: nuevaHora, 
        estado: 'pospuesta' 
      });

      solicitarPermisoNotificaciones().catch(() => {});
      setTimeout(() => {
        emitirNotificacionDispositivo(
          `Recordatorio: ${actividadSeleccionada.titulo || 'Actividad'} 🌷`,
          `Es momento de realizar tu actividad pendiente (${minutos} min después).`,
          sonidoElegido
        );
        setToastAlarma({ actividad: actividadSeleccionada, hora: nuevaHora });
      }, minutos * 60 * 1000);
    }

    setMostrarModalPosponer(false);
    setActividadSeleccionada(null);
  };

  const cancelarActividad = async (act: ActividadPlanificador) => {
    if (!act?.id) return;
    sound.playClick();
    await db.planificador.update(act.id, { estado: 'cancelada' });
    setActividadSeleccionada(null);
  };

  const confirmarEliminarActividad = async () => {
    if (!idActividadParaBorrar) return;
    sound.playClick();
    const act = actividades.find(a => a.id === idActividadParaBorrar);
    await db.planificador.delete(idActividadParaBorrar);
    if (act?.metaId) {
      await recalcularProgresoMeta(act.metaId);
    }
    setIdActividadParaBorrar(null);
    setActividadSeleccionada(null);
  };

  const guardarActividadModal = async () => {
    if (!nuevaActNombre.trim()) return;
    sound.playPorNombre(sonidoElegido);

    if (actividadEditandoId !== null) {
      await db.planificador.update(actividadEditandoId, {
        titulo: nuevaActNombre.trim(),
        area: nuevaActArea || 'carrera',
        horaInicio: nuevaActHoraInicio,
        horaFin: nuevaActHoraFin,
        duracionMinutos: nuevaActDuracion || 15,
        tipoHorario: nuevaActTipo || 'flexible',
        prioridad: nuevaActPrioridad || 'alta',
        metaId: nuevaActMetaId
      });
    } else {
      await db.planificador.add({
        titulo: nuevaActNombre.trim(),
        area: nuevaActArea || 'carrera',
        fechaISO: fechaSeleccionada,
        horaInicio: nuevaActHoraInicio,
        horaFin: nuevaActHoraFin,
        duracionMinutos: nuevaActDuracion || 15,
        tipoHorario: nuevaActTipo || 'flexible',
        prioridad: nuevaActPrioridad || 'alta',
        bloque: 'tarde',
        estado: 'pendiente',
        metaId: nuevaActMetaId
      });
    }

    setMostrarModalActividad(false);
    setActividadEditandoId(null);
    setNuevaActNombre('');
  };

  const guardarBloqueHorario = async () => {
    if (!etiquetaHorario.trim()) return;
    sound.playClick();
    await db.disponibilidad.add({
      diaSemana: new Date(fechaSeleccionada + 'T12:00:00').getDay(),
      etiqueta: etiquetaHorario.trim(),
      horaInicio: horaInicioDisp,
      horaFin: horaFinDisp,
      esOcupado: esOcupadoDisp
    });
    setEtiquetaHorario('');
  };

  const eliminarBloqueHorario = async (id: number) => {
    sound.playClick();
    await db.disponibilidad.delete(id);
  };

  const calcularDiasSemanaActual = () => {
    try {
      const base = new Date(fechaSeleccionada + 'T12:00:00');
      const diaSemana = base.getDay();
      const primerDia = new Date(base);
      primerDia.setDate(base.getDate() - diaSemana + (diaSemana === 0 ? -6 : 1));

      return Array.from({ length: 7 }, (_, i) => {
        const d = new Date(primerDia);
        d.setDate(primerDia.getDate() + i);
        const iso = getLocalDateISO(d);
        return {
          nombre: ['L', 'M', 'M', 'J', 'V', 'S', 'D'][i],
          numero: d.getDate(),
          iso: iso,
          esSeleccionado: iso === fechaSeleccionada
        };
      });
    } catch {
      return [];
    }
  };

  const diasEnMes = (year: number, month: number) => new Date(year, month + 1, 0).getDate();
  const primerDiaMes = (year: number, month: number) => new Date(year, month, 1).getDay();

  const anioActual = mesCalendario.getFullYear();
  const mesActualNum = mesCalendario.getMonth();
  const totalDias = diasEnMes(anioActual, mesActualNum);
  const offsetDias = primerDiaMes(anioActual, mesActualNum);

  const cambiarMes = (direccion: number) => {
    sound.playClick();
    setMesCalendario(new Date(anioActual, mesActualNum + direccion, 1));
  };

  const conflictoHorarioDetectado = bloquesHorarios.find(b => 
    b.esOcupado && 
    nuevaActHoraInicio >= b.horaInicio && 
    nuevaActHoraInicio < b.horaFin
  );

  // Filtrar actividades válidas para hoy
  const actividadesValidas = actividades.filter(a => a?.estado !== 'cancelada');
  const importanteList = actividadesValidas.filter(a => a?.prioridad === 'alta');
  const energiaList = actividadesValidas.filter(a => a?.prioridad === 'media');
  const opcionalList = actividadesValidas.filter(a => a?.prioridad === 'baja');

  // Proyección de Metas y Hábitos en el Calendario
  const obtenerElementosDelDiaCalendario = (fechaISO: string) => {
    const diaDate = new Date(fechaISO + 'T12:00:00');
    const diaSemanaNum = diaDate.getDay();

    const acts = actividades.filter(a => a.fechaISO === fechaISO && a.estado !== 'cancelada');

    const metasVigentes = metas.filter(m => {
      if (m.estado !== 'activa') return false;
      if (!m.fechaObjetivo) return true;
      return m.fechaObjetivo >= fechaISO;
    });

    const habitosDelDia: { nombre: string; metaNombre: string; icono: string }[] = [];
    metasVigentes.forEach(m => {
      m.acciones?.forEach(acc => {
        if (acc.esHabito) {
          const dias = acc.diasSemana || [1, 2, 3, 4, 5];
          if (dias.includes(diaSemanaNum)) {
            habitosDelDia.push({
              nombre: acc.nombre,
              metaNombre: m.nombre,
              icono: m.icono || '🎯'
            });
          }
        }
      });
    });

    return { acts, metasVigentes, habitosDelDia };
  };

  const elementosDelDia = obtenerElementosDelDiaCalendario(fechaSeleccionada);

  return (
    <div className={`plan-view mx-auto space-y-5 font-sans pb-28 animate-fadeIn relative w-full ${
      isDesktop ? 'max-w-4xl' : 'max-w-xl'
    } ${tema === 'light' ? 'text-zinc-800' : 'text-zinc-100'}`}>
      
      {/* 🔔 BANNER FLOTANTE DE NOTIFICACIÓN INTERACTIVO */}
      {toastAlarma && (
        <div className="fixed top-4 left-4 right-4 max-w-md mx-auto z-50 animate-fadeIn">
          <div className="bg-zinc-900 p-4 rounded-3xl text-white shadow-2xl border-2 border-pink-500 flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <span className="text-2xl p-2 bg-pink-500/20 rounded-2xl">⏰</span>
                <div>
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-pink-400 block">
                    Recordatorio ({toastAlarma.hora})
                  </span>
                  <h4 className="text-xs font-bold leading-tight text-white truncate max-w-[200px]">
                    {toastAlarma.actividad.titulo}
                  </h4>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setToastAlarma(null)}
                className="text-zinc-400 hover:text-white text-base font-bold p-1"
              >
                ×
              </button>
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => { 
                  toggleCompletarActividad(toastAlarma.actividad); 
                  setToastAlarma(null); 
                }}
                className="flex-1 py-2.5 bg-emerald-600 hover:bg-emerald-500 rounded-xl text-[11px] font-black text-white transition"
              >
                Completar ✓
              </button>
              <button
                type="button"
                onClick={() => { 
                  setActividadSeleccionada(toastAlarma.actividad); 
                  setMostrarModalPosponer(true); 
                  setToastAlarma(null); 
                }}
                className="flex-1 py-2.5 bg-zinc-700 hover:bg-zinc-600 rounded-xl text-[11px] font-bold text-white transition"
              >
                Posponer ⏱️
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 1. ENCABEZADO */}
      <div className={`p-4 rounded-3xl border space-y-3 shadow-sm ${
        tema === 'light' ? 'bg-white border-pink-200' : 'bg-zinc-900/90 border-zinc-800'
      }`}>
        <div className="flex justify-between items-center">
          <div className="flex items-center gap-2.5">
            <BackHomeButton onClick={onVolver} />
            <div>
              <h1 className="text-base font-bold tracking-tight">Plan (El Camino)</h1>
            </div>
          </div>

          {tab === 'metas' ? (
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                setMetaEditandoId(null);
                setNombreMeta('');
                setMotivoMeta('');
                setIconoMeta('🎯');
                setFechaObjMeta('');
                setAreaMeta('carrera');
                setPrioridadMeta('alta');
                setMostrarModalMeta(true);
              }}
              className="px-3 py-1.5 bg-pink-600 hover:bg-pink-500 text-white text-xs font-bold rounded-xl shadow-md transition"
            >
              + Nueva meta
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                setActividadEditandoId(null);
                setNuevaActNombre('');
                setNuevaActMetaId(undefined);
                setMostrarModalActividad(true);
              }}
              className="px-3 py-1.5 bg-pink-600 hover:bg-pink-500 text-white text-xs font-bold rounded-xl shadow-md transition"
            >
              + Actividad
            </button>
          )}
        </div>

        {/* Pestañas con Scroll Invisible */}
        <div className="flex bg-zinc-950/60 p-1 rounded-2xl border border-zinc-800/80 text-xs font-semibold overflow-x-auto gap-1 no-scrollbar">
          {(['metas', 'hoy', 'semana', 'calendario', 'horarios'] as const).map((vistaKey) => (
            <button
              key={vistaKey}
              type="button"
              onClick={() => { sound.playClick(); setTab(vistaKey); setMetaSeleccionadaId(null); }}
              className={`flex-1 py-1.5 px-3 rounded-xl whitespace-nowrap transition capitalize ${
                tab === vistaKey && !metaSeleccionadaDetalle
                  ? 'bg-pink-600 text-white shadow-sm font-bold'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              {vistaKey === 'metas' ? 'Mis metas' : vistaKey}
            </button>
          ))}
        </div>
      </div>

      {/* 2. VISTA DETALLE DE UNA META */}
      {metaSeleccionadaDetalle ? (
        <div className="space-y-4 animate-fadeIn">
          <div className="flex justify-between items-center px-1">
            <BackButton
              onClick={() => { sound.playClick(); setMetaSeleccionadaId(null); }}
              color="pink"
              label="Mis metas"
            />

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => resetearProgresoMeta(metaSeleccionadaDetalle.id!)}
                className="text-xs text-amber-400 hover:text-amber-300 font-semibold px-2 py-1 bg-amber-950/40 border border-amber-800/60 rounded-lg"
                title="Reiniciar progreso a 0%"
              >
                🔄 Resetear
              </button>
              <button
                type="button"
                onClick={() => abrirEditarMeta(metaSeleccionadaDetalle)}
                className="text-xs text-zinc-300 hover:text-pink-400 font-semibold px-2 py-1 bg-zinc-800 rounded-lg"
              >
                ✏️ Editar
              </button>
              <button
                type="button"
                onClick={() => metaSeleccionadaDetalle.id && setIdMetaParaBorrar(metaSeleccionadaDetalle.id)}
                className="text-xs text-red-400 hover:text-red-300 font-semibold px-2 py-1 bg-red-950/40 border border-red-800/60 rounded-lg"
              >
                🗑️ Borrar
              </button>
            </div>
          </div>

          <div className={`p-5 rounded-3xl border space-y-4 ${
            tema === 'light' ? 'bg-white border-pink-100' : 'bg-zinc-900/90 border-zinc-800'
          }`}>
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-zinc-950 border border-zinc-800 flex items-center justify-center text-2xl">
                <AppIcon icon={metaSeleccionadaDetalle.icono || '🎯'} className="text-2xl" />
              </div>
              <div>
                <h2 className="text-base font-bold text-zinc-100">{metaSeleccionadaDetalle.nombre}</h2>
                <span className="text-xs text-zinc-400 capitalize">{(metaSeleccionadaDetalle.area || 'carrera').replace('_', ' & ')}</span>
              </div>
            </div>

            {metaSeleccionadaDetalle.motivo && (
              <div className="p-3 bg-zinc-950/60 rounded-2xl border border-zinc-800 text-xs text-zinc-300 italic">
                "{metaSeleccionadaDetalle.motivo}"
              </div>
            )}

            {/* Donut % */}
            <div className="flex items-center justify-around py-3 border-y border-zinc-800/80">
              <div className="relative w-24 h-24 flex items-center justify-center">
                <svg className="w-full h-full transform -rotate-90" viewBox="0 0 36 36">
                  <path className="text-zinc-800" strokeWidth="4" stroke="currentColor" fill="none" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" />
                  <path
                    className="text-pink-500 transition-all duration-700 ease-out"
                    strokeDasharray={`${metaSeleccionadaDetalle.progreso || 0}, 100`}
                    strokeWidth="4"
                    strokeLinecap="round"
                    stroke="currentColor"
                    fill="none"
                    d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                  />
                </svg>
                <span className="absolute text-base font-black text-white">{metaSeleccionadaDetalle.progreso || 0}%</span>
              </div>

              <div className="text-xs space-y-1">
                <p className="text-zinc-400">Estado: <span className="text-emerald-400 font-bold capitalize">{metaSeleccionadaDetalle.estado || 'Activa'}</span></p>
                <p className="text-zinc-400">Prioridad: <span className="text-pink-400 font-bold uppercase">{metaSeleccionadaDetalle.prioridad || 'Alta'}</span></p>
                <p className="text-zinc-400">Límite: <span className="text-zinc-300 font-medium">{metaSeleccionadaDetalle.fechaObjetivo || 'Sin fecha'}</span></p>
                {onNavigateProgreso && (
                  <button
                    type="button"
                    onClick={onNavigateProgreso}
                    className="text-[11px] text-pink-400 font-bold hover:underline block pt-1"
                  >
                    Ver en Progreso ›
                  </button>
                )}
              </div>
            </div>

            {/* Lista de Acciones / Hábitos */}
            <div className="space-y-2.5">
              <div className="flex justify-between items-center">
                <span className="text-xs font-bold uppercase tracking-wider text-pink-400 block">Acciones y Hábitos:</span>
                <button
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    setAccionEnDetalleNombre('');
                    setMostrarModalNuevaAccion(true);
                  }}
                  className="text-[11px] text-pink-400 hover:underline font-bold"
                >
                  + Nueva acción / hábito
                </button>
              </div>

              {metaSeleccionadaDetalle.acciones && metaSeleccionadaDetalle.acciones.length > 0 ? (
                metaSeleccionadaDetalle.acciones.map((acc) => {
                  const vecesMax = acc.vecesPorDia || 1;
                  const progreso = acc.progresoFecha === hoyISO ? acc.progresoVecesHoy || 0 : 0;
                  const completado = progreso >= vecesMax;

                  return (
                    <div
                      key={acc.id}
                      className={`p-3.5 rounded-2xl border flex flex-col gap-2 transition ${
                        completado
                          ? 'bg-zinc-950/40 border-zinc-800/60 opacity-70'
                          : 'bg-zinc-950/80 border-zinc-800 hover:border-pink-500/40'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <button
                            type="button"
                            onClick={() => incrementarContadorAccion(metaSeleccionadaDetalle.id, acc)}
                            className={`w-7 h-7 rounded-xl flex items-center justify-center font-bold text-xs transition shadow ${
                              completado
                                ? 'bg-emerald-500 text-zinc-950'
                                : 'bg-pink-600/30 border border-pink-500/50 text-pink-300 hover:scale-105'
                            }`}
                          >
                            {completado ? '✓' : `+1`}
                          </button>

                          <div>
                            <span className={`font-bold text-xs block ${completado ? 'line-through text-zinc-500' : 'text-zinc-200'}`}>
                              {acc.nombre}
                            </span>
                            <span className="text-[10px] text-zinc-400">
                              {acc.franja ? `🌅 ${acc.franja.toUpperCase()} • ` : ''}
                              {vecesMax > 1 ? `Progreso: ${progreso}/${vecesMax} veces • ` : ''}
                              {acc.duracionMin || 15} min
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          {acc.recordatoriosHoras && acc.recordatoriosHoras.length > 0 && (
                            <div className="flex flex-wrap gap-1 justify-end max-w-[120px]">
                              {acc.recordatoriosHoras.map(hr => (
                                <span key={hr} className="text-[9px] font-mono bg-zinc-900 border border-zinc-700 px-1.5 py-0.5 rounded-md text-pink-300">
                                  🔔 {hr}
                                </span>
                              ))}
                            </div>
                          )}

                          <button
                            type="button"
                            onClick={() => setAccionMenuSeleccionada(acc)}
                            className="text-zinc-400 hover:text-white p-1 text-sm font-bold"
                            title="Opciones de acción"
                          >
                            ⋮
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })
              ) : (
                <p className="text-xs text-zinc-500 italic">No hay acciones registradas.</p>
              )}
            </div>
          </div>
        </div>
      ) : tab === 'metas' ? (
        /* 3. VISTA 1: "MIS METAS" */
        <div className="space-y-5 animate-fadeIn">
          <div className="space-y-3">
            <h2 className="text-xs font-bold uppercase tracking-wider text-pink-500 px-1">Mis metas activas</h2>

            {metas.length === 0 ? (
              <div className={`p-6 rounded-3xl border text-center space-y-2 ${
                tema === 'light' ? 'bg-white border-pink-100' : 'bg-zinc-900/60 border-zinc-800'
              }`}>
                <span className="text-3xl block">🌱</span>
                <p className="text-xs text-zinc-400">Aún no tienes metas activas. Toca "+ Nueva meta" para comenzar.</p>
              </div>
            ) : (
              metas.map((meta, idx) => {
                const estaCompletada = (meta.progreso || 0) >= 100 || meta.estado === 'completada';

                return (
                  <div
                    key={meta.id || idx}
                    onClick={() => { sound.playClick(); setMetaSeleccionadaId(meta.id ?? null); }}
                    className={`p-4 rounded-3xl border transition space-y-3 cursor-pointer ${
                      estaCompletada
                        ? 'border-zinc-800/60 bg-zinc-950/40 opacity-75'
                        : 'border-zinc-800 bg-zinc-900/90 hover:border-pink-500/50 shadow-sm'
                    }`}
                  >
                    <div className="flex justify-between items-start">
                      <div className="flex items-center gap-3">
                        <div className={`w-11 h-11 rounded-2xl border flex items-center justify-center text-xl ${
                          estaCompletada ? 'bg-emerald-950/30 border-emerald-800/40' : 'bg-zinc-950 border-zinc-800'
                        }`}>
                          <AppIcon icon={meta.icono || '🎯'} className="text-lg" />
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <h3 className={`text-xs font-bold ${estaCompletada ? 'text-zinc-300' : 'text-zinc-100'}`}>
                              {meta.nombre}
                            </h3>
                            {estaCompletada && (
                              <span className="text-[9px] bg-emerald-950/60 text-emerald-400 border border-emerald-800 px-1.5 py-0.2 rounded font-black">
                                ✓ Lograda
                              </span>
                            )}
                          </div>
                          <span className="text-[10px] text-zinc-400 capitalize">{(meta.area || 'carrera').replace('_', ' & ')}</span>
                        </div>
                      </div>
                      
                      <span className={`text-xs font-extrabold ${estaCompletada ? 'text-emerald-400' : 'text-pink-400'}`}>
                        {meta.progreso || 0}%
                      </span>
                    </div>

                    <div className="w-full h-2 bg-zinc-950 rounded-full overflow-hidden">
                      <div 
                        className={`h-full transition-all duration-500 ${
                          estaCompletada
                            ? 'bg-emerald-500'
                            : 'bg-gradient-to-r from-pink-500 to-rose-400'
                        }`} 
                        style={{ width: `${meta.progreso || 0}%` }} 
                      />
                    </div>

                    {meta.fechaObjetivo && (
                      <div className="flex justify-between items-center text-[10px] text-zinc-400 pt-1 border-t border-zinc-800/60">
                        <span>Límite:</span>
                        <span className="font-mono text-zinc-300">{meta.fechaObjetivo}</span>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      ) : tab === 'hoy' ? (
        /* 4. VISTA 2: "HOY" (BLOQUES MAÑANA, TARDE, NOCHE Y PRIORIDADES) */
        <div className="space-y-5 animate-fadeIn">
          
          {/* Encabezado del Día */}
          <div className={`p-5 rounded-3xl border shadow-sm flex justify-between items-center transition-all ${
            tema === 'light'
              ? 'bg-gradient-to-br from-pink-50 via-rose-50 to-white border-pink-200'
              : 'bg-gradient-to-br from-purple-950/40 to-pink-950/30 border-pink-500/20'
          }`}>
            <div>
              <span className="text-xs text-pink-500 font-bold mb-0.5 block">☀️ Tu Centro Diario</span>
              <h2 className="text-lg font-black">Mi Día</h2>
            </div>
            <span className="text-xs font-semibold text-zinc-400 bg-zinc-900/10 px-3 py-1.5 rounded-xl border border-pink-200/30">
              {new Date(fechaSeleccionada + 'T12:00:00').toLocaleDateString('es-ES', { weekday: 'short', day: 'numeric', month: 'short' })}
            </span>
          </div>

          {/* ⭐ LO IMPORTANTE DE HOY (Prioridad Alta) */}
          <div className={`p-5 rounded-3xl border space-y-3 shadow-sm ${
            tema === 'light' ? 'bg-amber-50/60 border-amber-200' : 'bg-amber-950/20 border-amber-500/20'
          }`}>
            <div className="flex justify-between items-center">
              <h2 className={`text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 ${
                tema === 'light' ? 'text-amber-800' : 'text-amber-300'
              }`}>
                <span>⭐</span> Lo Importante de Hoy (Prioridad)
              </h2>
              <span className={`text-[10px] font-semibold ${
                tema === 'light' ? 'text-amber-800' : 'text-amber-200'
              }`}>Enfócate aquí primero</span>
            </div>

            <div className="space-y-2">
              {importanteList.length === 0 ? (
                <p className={`text-xs italic py-1 ${tema === 'light' ? 'text-zinc-600' : 'text-zinc-300'}`}>
                  No hay tareas de alta prioridad hoy.
                </p>
              ) : (
                importanteList.map((item) => (
                  <div
                    key={item.id}
                    onClick={() => toggleCompletarActividad(item)}
                    className={`p-3 rounded-2xl border flex items-center justify-between cursor-pointer transition ${
                      item.estado === 'completada'
                        ? (tema === 'light' ? 'bg-white/60 border-amber-200 text-zinc-400 line-through' : 'bg-zinc-950/40 border-zinc-800 text-zinc-500 line-through')
                        : (tema === 'light' ? 'bg-white border-amber-200 text-zinc-800 shadow-sm' : 'bg-zinc-900 border-amber-500/30 text-zinc-100')
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <span className="text-lg">⭐</span>
                      <div>
                        <span className="text-xs font-bold block">{item.titulo}</span>
                        <span className="text-[10px] text-zinc-400">{item.horaInicio || 'Flexible'} hs • {item.duracionMinutos || 15} min</span>
                      </div>
                    </div>

                    <input
                      type="checkbox"
                      checked={item.estado === 'completada'}
                      onChange={() => {}}
                      className="w-4 h-4 accent-amber-500 rounded cursor-pointer"
                    />
                  </div>
                ))
              )}
            </div>
          </div>

          {/* 📋 TODAS TUS ACTIVIDADES ORGANIZADAS POR MOMENTOS */}
          <div className={`p-5 rounded-3xl border space-y-4 shadow-sm ${
            tema === 'light' ? 'bg-white border-pink-100' : 'bg-zinc-900/80 border-zinc-800'
          }`}>
            <div className="flex justify-between items-center">
              <h2 className={`text-xs font-bold uppercase tracking-wider ${
                tema === 'light' ? 'text-pink-700' : 'text-pink-300'
              }`}>
                Tus momentos del día
              </h2>
              <button
                type="button"
                onClick={() => {
                  sound.playClick();
                  setActividadEditandoId(null);
                  setNuevaActNombre('');
                  setMostrarModalActividad(true);
                }}
                className={`text-[10px] font-bold hover:underline ${
                  tema === 'light' ? 'text-pink-700' : 'text-pink-300'
                }`}
              >
                + Agregar
              </button>
            </div>

            {/* Bloque Mañana */}
            <div className="space-y-2">
              <span className={`text-[11px] font-bold uppercase tracking-wider block ${
                tema === 'light' ? 'text-amber-700' : 'text-amber-300'
              }`}>🌅 Mañana</span>
              {actividadesValidas.filter(a => a.bloque === 'manana' || (!a.bloque && Number(a.horaInicio?.split(':')[0]) < 12)).length === 0 ? (
                <p className={`text-[11px] italic pl-2 ${tema === 'light' ? 'text-zinc-600' : 'text-zinc-300'}`}>
                  Sin actividades por la mañana.
                </p>
              ) : (
                actividadesValidas
                  .filter(a => a.bloque === 'manana' || (!a.bloque && Number(a.horaInicio?.split(':')[0]) < 12))
                  .map(item => (
                    <div
                      key={item.id}
                      onClick={() => { sound.playClick(); setActividadSeleccionada(item); }}
                      className={`p-3 rounded-2xl border flex items-center justify-between cursor-pointer transition ${
                        item.estado === 'completada'
                          ? 'bg-zinc-950/20 border-transparent text-zinc-400 line-through'
                          : 'bg-zinc-950/40 border-zinc-800 text-zinc-200 hover:border-pink-500/40'
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <span className="text-base">{item.esHabito ? '🔄' : '📌'}</span>
                        <span className="text-xs font-medium">{item.horaInicio || '08:00'} — {item.titulo}</span>
                      </div>
                      <input 
                        type="checkbox" 
                        checked={item.estado === 'completada'} 
                        onChange={(e) => { e.stopPropagation(); toggleCompletarActividad(item); }} 
                        className="w-4 h-4 accent-pink-500 rounded cursor-pointer" 
                      />
                    </div>
                  ))
              )}
            </div>

            {/* Bloque Tarde */}
            <div className="space-y-2 pt-2 border-t border-zinc-800/60">
              <span className={`text-[11px] font-bold uppercase tracking-wider block ${
                tema === 'light' ? 'text-orange-700' : 'text-orange-300'
              }`}>🌆 Tarde</span>
              {actividadesValidas.filter(a => a.bloque === 'tarde' || (!a.bloque && Number(a.horaInicio?.split(':')[0]) >= 12 && Number(a.horaInicio?.split(':')[0]) < 19)).length === 0 ? (
                <p className={`text-[11px] italic pl-2 ${tema === 'light' ? 'text-zinc-600' : 'text-zinc-300'}`}>
                  Sin actividades por la tarde.
                </p>
              ) : (
                actividadesValidas
                  .filter(a => a.bloque === 'tarde' || (!a.bloque && Number(a.horaInicio?.split(':')[0]) >= 12 && Number(a.horaInicio?.split(':')[0]) < 19))
                  .map(item => (
                    <div
                      key={item.id}
                      onClick={() => { sound.playClick(); setActividadSeleccionada(item); }}
                      className={`p-3 rounded-2xl border flex items-center justify-between cursor-pointer transition ${
                        item.estado === 'completada'
                          ? 'bg-zinc-950/20 border-transparent text-zinc-400 line-through'
                          : 'bg-zinc-950/40 border-zinc-800 text-zinc-200 hover:border-pink-500/40'
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <span className="text-base">{item.esHabito ? '🔄' : '📌'}</span>
                        <span className="text-xs font-medium">{item.horaInicio || '15:00'} — {item.titulo}</span>
                      </div>
                      <input 
                        type="checkbox" 
                        checked={item.estado === 'completada'} 
                        onChange={(e) => { e.stopPropagation(); toggleCompletarActividad(item); }} 
                        className="w-4 h-4 accent-pink-500 rounded cursor-pointer" 
                      />
                    </div>
                  ))
              )}
            </div>

            {/* Bloque Noche */}
            <div className="space-y-2 pt-2 border-t border-zinc-800/60">
              <span className={`text-[11px] font-bold uppercase tracking-wider block ${
                tema === 'light' ? 'text-violet-700' : 'text-violet-300'
              }`}>🌙 Noche</span>
              {actividadesValidas.filter(a => a.bloque === 'noche' || (!a.bloque && Number(a.horaInicio?.split(':')[0]) >= 19)).length === 0 ? (
                <p className={`text-[11px] italic pl-2 ${tema === 'light' ? 'text-zinc-600' : 'text-zinc-300'}`}>
                  Sin actividades por la noche.
                </p>
              ) : (
                actividadesValidas
                  .filter(a => a.bloque === 'noche' || (!a.bloque && Number(a.horaInicio?.split(':')[0]) >= 19))
                  .map(item => (
                    <div
                      key={item.id}
                      onClick={() => { sound.playClick(); setActividadSeleccionada(item); }}
                      className={`p-3 rounded-2xl border flex items-center justify-between cursor-pointer transition ${
                        item.estado === 'completada'
                          ? 'bg-zinc-950/20 border-transparent text-zinc-400 line-through'
                          : 'bg-zinc-950/40 border-zinc-800 text-zinc-200 hover:border-pink-500/40'
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <span className="text-base">{item.esHabito ? '🔄' : '📌'}</span>
                        <span className="text-xs font-medium">{item.horaInicio || '21:00'} — {item.titulo}</span>
                      </div>
                      <input 
                        type="checkbox" 
                        checked={item.estado === 'completada'} 
                        onChange={(e) => { e.stopPropagation(); toggleCompletarActividad(item); }} 
                        className="w-4 h-4 accent-pink-500 rounded cursor-pointer" 
                      />
                    </div>
                  ))
              )}
            </div>

          </div>

          {/* 🌷 BLOQUES SECUNDARIOS (Energía & Opcional) */}
          <div className="grid grid-cols-2 gap-3">
            <div className={`p-4 rounded-3xl border space-y-2 ${
              tema === 'light' ? 'bg-pink-50/50 border-pink-100' : 'bg-zinc-900/60 border-zinc-800'
            }`}>
              <span className={`text-xs font-bold block ${tema === 'light' ? 'text-pink-700' : 'text-pink-300'}`}>
                🌷 Si tienes energía
              </span>
              <p className={`text-[10px] leading-tight ${tema === 'light' ? 'text-zinc-600' : 'text-zinc-300'}`}>
                {energiaList.filter(a => a.estado === 'completada').length} de {energiaList.length} completados
              </p>
            </div>

            <div className={`p-4 rounded-3xl border space-y-2 ${
              tema === 'light' ? 'bg-purple-50/50 border-purple-100' : 'bg-zinc-900/60 border-zinc-800'
            }`}>
              <span className={`text-xs font-bold block ${tema === 'light' ? 'text-purple-700' : 'text-purple-300'}`}>
                🌙 Opcional
              </span>
              <p className={`text-[10px] leading-tight ${tema === 'light' ? 'text-zinc-600' : 'text-zinc-300'}`}>
                {opcionalList.filter(a => a.estado === 'completada').length} de {opcionalList.length} completados
              </p>
            </div>
          </div>

        </div>
      ) : tab === 'semana' ? (
        /* 5. VISTA 3: "SEMANA" */
        <div className="space-y-4 animate-fadeIn">
          <div className={`p-5 rounded-3xl border space-y-4 shadow-sm ${
            tema === 'light' ? 'bg-white border-pink-100' : 'bg-zinc-900/90 border-zinc-800'
          }`}>
            <h2 className="text-xs font-bold uppercase tracking-wider text-pink-500">Planificador Semanal</h2>

            <div className="grid grid-cols-7 gap-1 text-center">
              {calcularDiasSemanaActual().map((diaItem, idx) => (
                <div 
                  key={idx} 
                  onClick={() => { 
                    sound.playClick(); 
                    setFechaSeleccionada(diaItem.iso);
                    setTab('hoy'); 
                  }}
                  className={`p-2 rounded-xl border text-xs cursor-pointer transition ${
                    diaItem.esSeleccionado
                      ? 'bg-pink-600 border-pink-600 text-white font-bold shadow-md'
                      : 'bg-zinc-950 border-zinc-800 hover:border-pink-500'
                  }`}
                >
                  <span className="text-[10px] text-zinc-500 font-bold block">{diaItem.nombre}</span>
                  <span className="text-xs font-bold mt-1 block">{diaItem.numero}</span>
                </div>
              ))}
            </div>

            <div className="space-y-2 pt-2 border-t border-zinc-800">
              <span className="text-xs font-bold text-zinc-400 block">Actividades del {fechaSeleccionada}:</span>
              {actividades.length === 0 ? (
                <p className="text-xs text-zinc-500 italic py-2">Sin actividades programadas para este día.</p>
              ) : (
                actividades.map(act => (
                  <div key={act.id} onClick={() => { sound.playClick(); setActividadSeleccionada(act); }} className="p-2.5 bg-zinc-950/60 rounded-xl border border-zinc-800 text-xs flex justify-between cursor-pointer hover:border-pink-500/40">
                    <span className={`text-zinc-200 ${act.estado === 'completada' ? 'line-through text-zinc-500' : ''}`}>{act.titulo}</span>
                    <span className="text-zinc-500">{act.horaInicio || 'Flexible'}</span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      ) : tab === 'calendario' ? (
        /* 6. VISTA 4: "CALENDARIO" */
        <div className="space-y-4 animate-fadeIn">
          <div className={`p-5 rounded-3xl border space-y-4 shadow-sm ${
            tema === 'light' ? 'bg-white border-pink-100' : 'bg-zinc-900/90 border-zinc-800'
          }`}>
            <div className="flex justify-between items-center">
              <button 
                type="button" 
                onClick={() => cambiarMes(-1)}
                className="w-8 h-8 rounded-xl bg-zinc-950 border border-zinc-800 flex items-center justify-center text-xs text-zinc-300 hover:text-pink-400 font-bold"
              >
                ‹
              </button>
              
              <h2 className="text-sm font-bold uppercase tracking-wider text-pink-500">
                {mesCalendario.toLocaleDateString('es-ES', { month: 'long', year: 'numeric' })}
              </h2>

              <button 
                type="button" 
                onClick={() => cambiarMes(1)}
                className="w-8 h-8 rounded-xl bg-zinc-950 border border-zinc-800 flex items-center justify-center text-xs text-zinc-300 hover:text-pink-400 font-bold"
              >
                ›
              </button>
            </div>

            <div className="grid grid-cols-7 gap-1 text-center text-[10px] text-zinc-500 font-bold">
              <span>D</span><span>L</span><span>M</span><span>M</span><span>J</span><span>V</span><span>S</span>
            </div>

            <div className="grid grid-cols-7 gap-1.5 text-center text-xs">
              {Array.from({ length: offsetDias }).map((_, i) => (
                <div key={`empty-${i}`} className="h-9 rounded-xl opacity-0" />
              ))}

              {Array.from({ length: totalDias }).map((_, i) => {
                const diaNum = i + 1;
                const fechaDiaISO = `${anioActual}-${String(mesActualNum + 1).padStart(2, '0')}-${String(diaNum).padStart(2, '0')}`;
                const esSeleccionado = fechaSeleccionada === fechaDiaISO;
                const esHoyReal = hoyISO === fechaDiaISO;

                const { acts, habitosDelDia } = obtenerElementosDelDiaCalendario(fechaDiaISO);
                const tieneCosas = acts.length > 0 || habitosDelDia.length > 0;

                return (
                  <button
                    key={diaNum}
                    type="button"
                    onClick={() => { sound.playClick(); setFechaSeleccionada(fechaDiaISO); }}
                    className={`h-9 rounded-2xl flex flex-col items-center justify-center transition font-semibold relative ${
                      esSeleccionado
                        ? 'bg-pink-600 text-white font-black shadow-md scale-105'
                        : esHoyReal
                        ? 'bg-pink-500/20 border border-pink-500/40 text-pink-300'
                        : 'bg-zinc-950/60 border border-zinc-800/80 text-zinc-300 hover:border-pink-500/40'
                    }`}
                  >
                    <span>{diaNum}</span>
                    {tieneCosas && !esSeleccionado && (
                      <span className="w-1 h-1 rounded-full bg-pink-500 absolute bottom-1" />
                    )}
                  </button>
                );
              })}
            </div>

            <div className="space-y-3 pt-3 border-t border-zinc-800">
              <div className="flex justify-between items-center">
                <span className="text-xs font-bold text-zinc-200">
                  Tareas y Hábitos para el {fechaSeleccionada}:
                </span>
                <button
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    setActividadEditandoId(null);
                    setNuevaActNombre('');
                    setNuevaActMetaId(undefined);
                    setMostrarModalActividad(true);
                  }}
                  className="text-[10px] text-pink-400 font-bold hover:underline"
                >
                  + Agregar
                </button>
              </div>

              {elementosDelDia.habitosDelDia.length > 0 && (
                <div className="space-y-1.5">
                  <span className="text-[10px] font-bold text-pink-400 uppercase tracking-wider block">Hábitos y Metas Diarias:</span>
                  {elementosDelDia.habitosDelDia.map((hab, idx) => (
                    <div key={idx} className="p-2.5 bg-zinc-950/80 rounded-xl border border-zinc-800 flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2">
                        <AppIcon icon={hab.icono} />
                        <div>
                          <span className="font-bold text-zinc-100 block">{hab.nombre}</span>
                          <span className="text-[9px] text-zinc-400">Meta: {hab.metaNombre}</span>
                        </div>
                      </div>
                      <span className="text-[9px] bg-pink-950/40 text-pink-300 px-2 py-0.5 rounded-md border border-pink-800/40 font-semibold">
                        Diario
                      </span>
                    </div>
                  ))}
                </div>
              )}

              {elementosDelDia.acts.length > 0 && (
                <div className="space-y-1.5">
                  <span className="text-[10px] font-bold text-purple-400 uppercase tracking-wider block">Actividades Programadas:</span>
                  {elementosDelDia.acts.map(act => (
                    <div 
                      key={act.id} 
                      onClick={() => { sound.playClick(); setActividadSeleccionada(act); }} 
                      className="p-2.5 bg-zinc-950/60 rounded-xl border border-zinc-800 text-xs flex justify-between cursor-pointer hover:border-pink-500/40 transition"
                    >
                      <span className={`font-semibold ${act.estado === 'completada' ? 'line-through text-zinc-500' : 'text-zinc-200'}`}>
                        {act.titulo}
                      </span>
                      <span className="text-zinc-400 font-mono text-[10px]">{act.horaInicio || 'Flexible'}</span>
                    </div>
                  ))}
                </div>
              )}

              {elementosDelDia.acts.length === 0 && elementosDelDia.habitosDelDia.length === 0 && (
                <p className="text-xs text-zinc-500 italic py-2">Sin actividades ni hábitos diarios para esta fecha.</p>
              )}
            </div>
          </div>
        </div>
      ) : (
        /* 7. VISTA 5: "HORARIOS" */
        <div className="space-y-4 animate-fadeIn">
          <div className={`p-5 rounded-3xl border space-y-4 shadow-sm ${
            tema === 'light' ? 'bg-white border-pink-100' : 'bg-zinc-900/90 border-zinc-800'
          }`}>
            <div>
              <h2 className="text-xs font-bold uppercase tracking-wider text-pink-500">Mis Horarios & Disponibilidad ⏰</h2>
              <p className="text-[11px] text-zinc-400 mt-1">Configura tus horas fijas para que la app no empalme tareas.</p>
            </div>

            <div className="space-y-2">
              {bloquesHorarios.map(b => (
                <div key={b.id} className="p-2.5 bg-zinc-950/60 rounded-xl border border-zinc-800 text-xs flex justify-between items-center">
                  <div>
                    <span className="font-bold text-zinc-200 block">{b.etiqueta}</span>
                    <span className="text-[10px] text-zinc-500">{b.horaInicio} - {b.horaFin} ({b.esOcupado ? '🔒 Ocupado' : '🟢 Libre'})</span>
                  </div>
                  <button type="button" onClick={() => b.id && eliminarBloqueHorario(b.id)} className="text-zinc-500 hover:text-red-400 p-1">🗑️</button>
                </div>
              ))}
            </div>

            <div className="pt-3 border-t border-zinc-800 space-y-2.5">
              <span className="text-xs font-bold text-zinc-300 block">+ Agregar Franja Horaria</span>
              <input
                type="text"
                value={etiquetaHorario}
                onChange={(e) => setEtiquetaHorario(e.target.value)}
                placeholder="Ej. Sueño, Universidad, Clases..."
                className="w-full bg-zinc-950 border border-zinc-800 rounded-xl p-2 text-xs text-zinc-100 focus:outline-none"
              />

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[10px] text-zinc-400 block mb-1">Hora Inicio</label>
                  <DateTimePicker
                    type="time"
                    value={horaInicioDisp}
                    onChange={setHoraInicioDisp}
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-xl p-1.5 text-xs text-zinc-100"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-zinc-400 block mb-1">Hora Fin</label>
                  <DateTimePicker
                    type="time"
                    value={horaFinDisp}
                    onChange={setHoraFinDisp}
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-xl p-1.5 text-xs text-zinc-100"
                  />
                </div>
              </div>

              <div className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  id="ocupadoCheckHorario"
                  checked={esOcupadoDisp}
                  onChange={(e) => setEsOcupadoDisp(e.target.checked)}
                  className="accent-pink-500 rounded"
                />
                <label htmlFor="ocupadoCheckHorario" className="text-xs text-zinc-400 cursor-pointer">Es horario ocupado (fijo)</label>
              </div>

              <button
                type="button"
                onClick={guardarBloqueHorario}
                className="w-full py-2.5 bg-pink-600 hover:bg-pink-500 text-white font-bold rounded-xl text-xs shadow-md transition"
              >
                Guardar Horario
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          MODAL DE OPCIONES PARA ACCIÓN INDIVIDUAL
      ───────────────────────────────────────────────────────────── */}
      {accionMenuSeleccionada && metaSeleccionadaDetalle && (
        <div className="fixed inset-0 bg-black/85 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-zinc-900 border border-pink-500/40 p-5 rounded-3xl w-full max-w-xs space-y-4 animate-fadeIn shadow-2xl">
            <div className="flex justify-between items-center border-b border-zinc-800 pb-2">
              <h4 className="text-xs font-bold text-pink-400 truncate max-w-[200px]">{accionMenuSeleccionada.nombre}</h4>
              <button type="button" onClick={() => setAccionMenuSeleccionada(null)} className="text-zinc-400 hover:text-white text-base font-bold">×</button>
            </div>

            <div className="space-y-2 pt-1 text-xs font-bold">
              <button
                type="button"
                onClick={() => resetearAccionIndividual(metaSeleccionadaDetalle.id, accionMenuSeleccionada.id)}
                className="w-full py-2.5 bg-amber-950/40 border border-amber-800/60 hover:bg-amber-900/60 text-amber-300 rounded-xl transition flex items-center justify-center gap-2"
              >
                <span>🔄 Resetear a 0</span>
              </button>

              <button
                type="button"
                onClick={() => eliminarAccionDeMeta(metaSeleccionadaDetalle.id, accionMenuSeleccionada.id)}
                className="w-full py-2.5 bg-red-950/40 border border-red-800/60 hover:bg-red-900/60 text-red-300 rounded-xl transition flex items-center justify-center gap-2"
              >
                <span>🗑️ Eliminar Acción</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          MODAL AVANZADO: EDITAR / CREAR HÁBITO
      ───────────────────────────────────────────────────────────── */}
      {mostrarModalNuevaAccion && metaSeleccionadaDetalle && (
        <div className="fixed inset-0 bg-black/90 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div className="bg-zinc-900 border border-pink-500/40 p-5 rounded-3xl w-full max-w-sm space-y-4 animate-fadeIn shadow-2xl max-h-[90vh] overflow-y-auto no-scrollbar">
            
            <div className="flex justify-between items-center border-b border-zinc-800 pb-2.5">
              <h3 className="text-sm font-black text-white">
                Editar / Crear Hábito
              </h3>
              <button 
                type="button" 
                onClick={() => setMostrarModalNuevaAccion(false)} 
                className="text-zinc-400 hover:text-white text-lg font-bold"
              >
                ×
              </button>
            </div>

            <div>
              <label className="text-xs font-bold text-zinc-200 block mb-1.5">Nombre del hábito</label>
              <input
                type="text"
                value={accionEnDetalleNombre}
                onChange={(e) => setAccionEnDetalleNombre(e.target.value)}
                placeholder="Ej. Protección de la piel, Skincare..."
                className="w-full bg-zinc-950 border border-zinc-700 text-zinc-100 rounded-2xl p-3 text-xs focus:outline-none focus:border-pink-500"
              />
            </div>

            <div className="p-3.5 bg-zinc-950/80 rounded-2xl border border-zinc-800 space-y-2">
              <div className="flex justify-between items-center">
                <label className="text-xs font-bold text-zinc-200">Frecuencia (Días)</label>
                <label className="text-[11px] text-pink-400 font-semibold flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={accionEnDetalleEsHabito}
                    onChange={(e) => setAccionEnDetalleEsHabito(e.target.checked)}
                    className="w-3.5 h-3.5 accent-pink-500 rounded"
                  />
                  <span>Hábito recurrente</span>
                </label>
              </div>

              <div className="grid grid-cols-7 gap-1.5">
                {diasNombres.map((d) => {
                  const estaMarcado = diasSemanaSeleccionados.includes(d.id);
                  return (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() => toggleDiaSemana(d.id)}
                      className={`py-2 rounded-xl text-xs font-bold transition ${
                        estaMarcado
                          ? 'bg-emerald-500 text-zinc-950 shadow-md font-black'
                          : 'bg-zinc-900 border border-zinc-800 text-zinc-500'
                      }`}
                    >
                      {d.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-bold text-zinc-200 block mb-1.5">Duración (min)</label>
                <input
                  type="number"
                  value={accionEnDetalleDuracion}
                  onChange={(e) => setAccionEnDetalleDuracion(Number(e.target.value))}
                  className="w-full bg-zinc-950 border border-zinc-700 text-xs text-white font-bold rounded-2xl p-2.5 focus:outline-none focus:border-pink-500"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-zinc-200 block mb-1.5">Prioridad</label>
                <select
                  value={accionEnDetallePrioridad}
                  onChange={(e) => setAccionEnDetallePrioridad(e.target.value as 'alta' | 'media' | 'baja')}
                  className="w-full bg-zinc-950 border border-zinc-700 rounded-2xl p-2.5 text-xs text-white font-semibold focus:outline-none focus:border-pink-500"
                >
                  <option value="alta">⭐ Alta</option>
                  <option value="media">🟡 Media</option>
                  <option value="baja">⚪ Baja</option>
                </select>
              </div>
            </div>

            {/* Objetivo Diario */}
            <div className="p-3.5 bg-zinc-950/80 rounded-2xl border border-zinc-800 flex justify-between items-center">
              <div>
                <label className="text-xs font-bold text-zinc-200 block">Objetivo diario</label>
                <span className="text-[10px] text-zinc-400">Contar diariamente</span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setVecesAlDia(Math.max(1, vecesAlDia - 1))}
                  className="w-7 h-7 bg-zinc-900 border border-zinc-700 rounded-lg text-white font-bold"
                >
                  -
                </button>
                <span className="text-xs font-extrabold text-pink-400 px-1">{vecesAlDia}</span>
                <button
                  type="button"
                  onClick={() => setVecesAlDia(vecesAlDia + 1)}
                  className="w-7 h-7 bg-zinc-900 border border-zinc-700 rounded-lg text-white font-bold"
                >
                  +
                </button>
              </div>
            </div>

            {/* Sección / Momento del Día */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-zinc-200 block">Sección del día</label>
              <div className="grid grid-cols-4 gap-1 text-[11px] font-bold">
                {(['manana', 'tarde', 'noche', 'otros'] as const).map((fr) => (
                  <button
                    key={fr}
                    type="button"
                    onClick={() => setFranjaSeleccionada(fr)}
                    className={`py-2 rounded-xl capitalize transition ${
                      franjaSeleccionada === fr
                        ? 'bg-pink-600 text-white shadow'
                        : 'bg-zinc-950 border border-zinc-800 text-zinc-400'
                    }`}
                  >
                    {fr === 'manana' ? 'Mañana' : fr}
                  </button>
                ))}
              </div>
            </div>

            {/* Múltiples Recordatorios */}
            <div className="p-3.5 bg-zinc-950/80 rounded-2xl border border-zinc-800 space-y-2.5">
              <label className="text-xs font-bold text-zinc-200 block">Recordatorios múltiples</label>
              <div className="flex flex-wrap gap-1.5">
                {recordatoriosLista.map(hr => (
                  <span key={hr} className="bg-zinc-900 border border-zinc-700 px-2.5 py-1 rounded-xl text-xs text-pink-300 font-mono flex items-center gap-1.5">
                    {hr}
                    <button type="button" onClick={() => eliminarHoraRecordatorio(hr)} className="text-zinc-500 hover:text-red-400 font-bold">×</button>
                  </span>
                ))}
              </div>

              <div className="flex gap-2 pt-1">
                <DateTimePicker
                  type="time"
                  value={nuevoRecordatorioInput}
                  onChange={setNuevoRecordatorioInput}
                  className="bg-zinc-900 border border-zinc-700 rounded-xl px-2 py-1 text-xs text-white"
                />
                <button
                  type="button"
                  onClick={agregarHoraRecordatorio}
                  className="px-3 py-1 bg-zinc-800 hover:bg-zinc-700 text-pink-300 text-xs font-bold rounded-xl border border-zinc-700"
                >
                  + Añadir
                </button>
              </div>
            </div>

            {/* Selector de Sonido */}
            <div className="p-3.5 bg-zinc-950/80 rounded-2xl border border-zinc-800 space-y-2">
              <div className="flex justify-between items-center">
                <label className="text-xs font-bold text-zinc-200">Tono de alerta</label>
                <button
                  type="button"
                  onClick={() => sound.playPorNombre(sonidoElegido)}
                  className="text-[10px] font-bold text-pink-400 hover:underline flex items-center gap-1"
                >
                  <span>▶ Probar</span>
                </button>
              </div>

              <select
                value={sonidoElegido}
                onChange={(e) => {
                  const s = e.target.value as TipoSonido;
                  setSonidoElegido(s);
                  sound.playPorNombre(s);
                }}
                className="w-full bg-zinc-900 border border-zinc-700 text-xs text-zinc-200 font-medium rounded-xl p-2.5 focus:outline-none focus:border-pink-500"
              >
                {listaSonidos.map(s => (
                  <option key={s.id} value={s.id}>{s.icono} {s.nombre}</option>
                ))}
              </select>
            </div>

            {/* Botón Guardar */}
            <div className="flex gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setMostrarModalNuevaAccion(false)}
                className="flex-1 py-3 bg-zinc-800 text-zinc-300 font-bold rounded-2xl text-xs"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={guardarAccionEnDetalleMeta}
                className="flex-1 py-3 bg-pink-600 hover:bg-pink-500 text-white font-bold rounded-2xl text-xs shadow-lg"
              >
                Guardar Hábito
              </button>
            </div>

          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          MODAL DETALLE DE ACTIVIDAD UNIVERSAL
      ───────────────────────────────────────────────────────────── */}
      {actividadSeleccionada && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-zinc-900 border border-pink-500/30 p-5 rounded-3xl w-full max-w-xs space-y-4 animate-fadeIn shadow-2xl">
            <div className="flex justify-between items-start border-b border-zinc-800 pb-2">
              <div>
                <span className="text-xs font-bold text-pink-400 block">{actividadSeleccionada.titulo}</span>
                <span className="text-[10px] text-zinc-400 font-mono">{actividadSeleccionada.horaInicio || '17:00'} - {actividadSeleccionada.horaFin || '17:45'} ({actividadSeleccionada.duracionMinutos || 15} min)</span>
              </div>
              <button type="button" onClick={() => { sound.playClick(); setActividadSeleccionada(null); }} className="text-zinc-400 hover:text-zinc-200 text-base font-bold">×</button>
            </div>

            <div className="space-y-1.5 text-xs text-zinc-300">
              <p><span className="text-zinc-500">Fecha:</span> {actividadSeleccionada.fechaISO}</p>
              <p><span className="text-zinc-500">Tipo:</span> {actividadSeleccionada.tipoHorario}</p>
              <p><span className="text-zinc-500">Prioridad:</span> <span className="text-pink-400 font-bold uppercase">{actividadSeleccionada.prioridad}</span></p>
              <p><span className="text-zinc-500">Estado:</span> <span className="text-emerald-400 font-bold capitalize">{actividadSeleccionada.estado}</span></p>
            </div>

            <div className="space-y-2 pt-2 border-t border-zinc-800">
              <button
                type="button"
                onClick={() => toggleCompletarActividad(actividadSeleccionada)}
                className={`w-full py-2.5 text-xs font-bold rounded-xl transition ${
                  actividadSeleccionada.estado === 'completada'
                    ? 'bg-zinc-800 text-zinc-300'
                    : 'bg-emerald-600 hover:bg-emerald-500 text-white'
                }`}
              >
                {actividadSeleccionada.estado === 'completada' ? 'Desmarcar completada' : 'Marcar como completada ✓'}
              </button>

              <button
                type="button"
                onClick={() => { sound.playClick(); setMostrarModalPosponer(true); }}
                className="w-full py-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-bold rounded-xl transition flex items-center justify-center gap-1.5"
              >
                <span>⏱️ Posponer con tiempo...</span>
              </button>

              <button
                type="button"
                onClick={() => cancelarActividad(actividadSeleccionada)}
                className="w-full py-2 bg-amber-950/40 hover:bg-amber-900/60 border border-amber-800 text-amber-300 text-xs font-bold rounded-xl transition"
              >
                Cancelar actividad ⏸️
              </button>

              <button
                type="button"
                onClick={() => actividadSeleccionada.id && setIdActividadParaBorrar(actividadSeleccionada.id)}
                className="w-full py-2 bg-red-950/40 hover:bg-red-900/60 border border-red-800 text-red-300 text-xs font-bold rounded-xl transition"
              >
                Eliminar definitivamente 🗑️
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          MODAL POSPONER
      ───────────────────────────────────────────────────────────── */}
      {mostrarModalPosponer && actividadSeleccionada && (
        <div className="fixed inset-0 bg-black/85 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-zinc-900 border border-pink-500/40 p-5 rounded-3xl w-full max-w-xs space-y-4 animate-fadeIn shadow-2xl">
            <div className="flex justify-between items-center border-b border-zinc-800 pb-2">
              <h4 className="text-xs font-bold text-pink-400">⏱️ Posponer y Recordarme</h4>
              <button type="button" onClick={() => setMostrarModalPosponer(false)} className="text-zinc-400 hover:text-zinc-200 text-sm font-bold">×</button>
            </div>

            <p className="text-[11px] text-zinc-400">¿En cuánto tiempo quieres que la app te vuelva a recordar esta actividad?</p>

            <div className="grid grid-cols-2 gap-2 text-xs font-bold">
              <button
                type="button"
                onClick={() => ejecutarPosponerConMinutos(10)}
                className="p-3 bg-zinc-950 border border-zinc-800 hover:border-pink-500/60 text-zinc-200 rounded-2xl transition"
              >
                +10 minutos
              </button>
              <button
                type="button"
                onClick={() => ejecutarPosponerConMinutos(30)}
                className="p-3 bg-zinc-950 border border-zinc-800 hover:border-pink-500/60 text-zinc-200 rounded-2xl transition"
              >
                +30 minutos
              </button>
              <button
                type="button"
                onClick={() => ejecutarPosponerConMinutos(60)}
                className="p-3 bg-zinc-950 border border-zinc-800 hover:border-pink-500/60 text-zinc-200 rounded-2xl transition"
              >
                +1 hora
              </button>
              <button
                type="button"
                onClick={() => ejecutarPosponerConMinutos(0, true)}
                className="p-3 bg-pink-950/40 border border-pink-500/40 text-pink-300 rounded-2xl transition"
              >
                Para Mañana 🌅
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL CREAR / EDITAR META */}
      {mostrarModalMeta && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-zinc-900 border border-pink-500/30 p-5 rounded-3xl w-full max-w-xs space-y-4 animate-fadeIn">
            <h3 className="text-sm font-bold text-pink-400">
              {metaEditandoId !== null ? '✏️ Editar Meta' : '🎯 Crear Nueva Meta'}
            </h3>
            
            <div>
              <label className="text-[11px] text-zinc-400 block mb-1">Icono de la Meta</label>
              <div className="flex flex-wrap gap-1.5 p-2 bg-zinc-950 rounded-2xl border border-zinc-800 max-h-20 overflow-y-auto no-scrollbar">
                {iconosDisponibles.map(icon => (
                  <button
                    key={icon}
                    type="button"
                    onClick={() => { sound.playClick(); setIconoMeta(icon); }}
                    className={`text-lg p-1 rounded-xl transition ${iconoMeta === icon ? 'bg-pink-500/30 border border-pink-400 scale-110' : 'opacity-60'}`}
                  >
                    <AppIcon icon={icon} />
                  </button>
                ))}
              </div>
            </div>

            <input
              type="text"
              value={nombreMeta}
              onChange={(e) => setNombreMeta(e.target.value)}
              placeholder="Nombre de la meta..."
              className="w-full bg-zinc-950 border border-zinc-800 rounded-xl p-2.5 text-xs text-zinc-100 focus:outline-none focus:border-pink-500"
            />
            <input
              type="text"
              value={motivoMeta}
              onChange={(e) => setMotivoMeta(e.target.value)}
              placeholder="¿Por qué es importante? (Motivo)..."
              className="w-full bg-zinc-950 border border-zinc-800 rounded-xl p-2.5 text-xs text-zinc-100 focus:outline-none"
            />

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-[11px] text-zinc-400 block mb-1">Área</label>
                <select
                  value={areaMeta}
                  onChange={(e) => setAreaMeta(e.target.value)}
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-xl p-2 text-xs text-zinc-100"
                >
                  <option value="carrera">Carrera</option>
                  <option value="cuerpo_salud">Salud</option>
                  <option value="mente">Mente</option>
                  <option value="finanzas">Finanzas</option>
                  <option value="estilo">Estilo</option>
                  <option value="relaciones">Relaciones</option>
                </select>
              </div>

              <div>
                <label className="text-[11px] text-zinc-400 block mb-1">Prioridad</label>
                <select
                  value={prioridadMeta}
                  onChange={(e) => setPrioridadMeta(e.target.value as 'alta' | 'media' | 'baja')}
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-xl p-2 text-xs text-zinc-100"
                >
                  <option value="alta">⭐ Alta</option>
                  <option value="media">🟡 Media</option>
                  <option value="baja">⚪ Baja</option>
                </select>
              </div>
            </div>

            <div>
              <label className="text-[11px] text-zinc-400 block mb-1">Fecha Límite (Opcional)</label>
              <DateTimePicker
                type="date"
                value={fechaObjMeta}
                onChange={setFechaObjMeta}
                className="w-full bg-zinc-950 border border-zinc-800 rounded-xl p-2 text-xs text-zinc-100"
              />
            </div>

            <div className="flex gap-2 pt-1">
              <button type="button" onClick={() => setMostrarModalMeta(false)} className="flex-1 py-2.5 bg-zinc-800 text-zinc-300 font-bold rounded-xl text-xs">
                Cancelar
              </button>
              <button type="button" onClick={guardarMetaModal} className="flex-1 py-2.5 bg-pink-600 text-white font-bold rounded-xl text-xs">
                Guardar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL CREAR / EDITAR ACTIVIDAD */}
      {mostrarModalActividad && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-zinc-900 border border-pink-500/30 p-5 rounded-3xl w-full max-w-xs space-y-4 animate-fadeIn max-h-[90vh] overflow-y-auto no-scrollbar">
            <h3 className="text-sm font-bold text-pink-400">
              {actividadEditandoId !== null ? '✏️ Editar Actividad' : '📅 Nueva Actividad'}
            </h3>

            {conflictoHorarioDetectado && (
              <div className="p-2.5 bg-amber-950/40 border border-amber-500/40 rounded-2xl text-[10px] text-amber-300 flex items-center gap-1.5 animate-fadeIn">
                <span>⚠️</span>
                <span>Coincide con tu bloque ocupado <b>{conflictoHorarioDetectado.etiqueta}</b> ({conflictoHorarioDetectado.horaInicio}-{conflictoHorarioDetectado.horaFin}). Puedes guardarlo si lo prefieres.</span>
              </div>
            )}

            <div>
              <label className="text-[11px] text-zinc-400 block mb-1">Nombre</label>
              <input
                type="text"
                value={nuevaActNombre}
                onChange={(e) => setNuevaActNombre(e.target.value)}
                placeholder="Ej. Practicar inglés..."
                className="w-full bg-zinc-950 border border-zinc-800 rounded-xl p-2.5 text-xs text-zinc-100 focus:outline-none"
              />
            </div>

            <div>
              <label className="text-[11px] text-zinc-400 block mb-1.5">Hora de inicio rápida</label>
              <div className="grid grid-cols-4 gap-1.5 p-2 bg-zinc-950 rounded-2xl border border-zinc-800 max-h-24 overflow-y-auto no-scrollbar">
                {horasRapidas.map(hr => (
                  <button
                    key={hr}
                    type="button"
                    onClick={() => {
                      setNuevaActHoraInicio(hr);
                      const [h, m] = hr.split(':').map(Number);
                      const fin = `${String((h + 1) % 24).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
                      setNuevaActHoraFin(fin);
                    }}
                    className={`py-1 rounded-xl text-[10px] font-mono font-bold transition ${
                      nuevaActHoraInicio === hr
                        ? 'bg-pink-600 text-white shadow-md'
                        : 'bg-zinc-900 text-zinc-400 hover:text-zinc-200 border border-zinc-800'
                    }`}
                  >
                    {hr}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="text-[11px] text-zinc-400 block mb-1">Área</label>
                <select
                  value={nuevaActArea}
                  onChange={(e) => setNuevaActArea(e.target.value)}
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-xl p-2 text-xs text-zinc-100"
                >
                  <option value="carrera">Carrera</option>
                  <option value="cuerpo_salud">Salud</option>
                  <option value="mente">Mente</option>
                  <option value="finanzas">Finanzas</option>
                  <option value="estilo">Estilo</option>
                </select>
              </div>

              <div>
                <label className="text-[11px] text-zinc-400 block mb-1">Tipo</label>
                <select
                  value={nuevaActTipo}
                  onChange={(e) => setNuevaActTipo(e.target.value as TipoActividadHorario)}
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-xl p-2 text-xs text-zinc-100"
                >
                  <option value="flexible">Flexible</option>
                  <option value="fija">Fija</option>
                  <option value="preferida">Preferida</option>
                  <option value="recurrente">Recurrente</option>
                </select>
              </div>

              <div>
                <label className="text-[11px] text-zinc-400 block mb-1">Prioridad</label>
                <select
                  value={nuevaActPrioridad}
                  onChange={(e) => setNuevaActPrioridad(e.target.value as PrioridadActividad)}
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-xl p-2 text-xs text-zinc-100"
                >
                  <option value="alta">Alta</option>
                  <option value="media">Media</option>
                  <option value="baja">Baja</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-[11px] text-zinc-400 block mb-1">Hora Inicio</label>
                <DateTimePicker
                  type="time"
                  value={nuevaActHoraInicio}
                  onChange={setNuevaActHoraInicio}
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-xl p-1.5 text-xs text-zinc-100"
                />
              </div>

              <div>
                <label className="text-[11px] text-zinc-400 block mb-1">Duración (min)</label>
                <input
                  type="number"
                  value={nuevaActDuracion}
                  onChange={(e) => setNuevaActDuracion(Number(e.target.value))}
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-xl p-1.5 text-xs text-zinc-100"
                />
              </div>
            </div>

            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => setMostrarModalActividad(false)}
                className="flex-1 py-2.5 bg-zinc-800 text-zinc-300 font-bold rounded-xl text-xs"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={guardarActividadModal}
                className="flex-1 py-2.5 bg-pink-600 text-white font-bold rounded-xl text-xs"
              >
                Guardar Actividad
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL CONFIRMACIÓN BORRAR META */}
      {idMetaParaBorrar !== null && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-zinc-900 border border-red-500/30 p-6 rounded-3xl w-full max-w-xs space-y-4 text-center shadow-2xl animate-fadeIn">
            <div className="w-12 h-12 bg-red-500/20 text-red-400 rounded-full flex items-center justify-center mx-auto text-xl border border-red-500/30">
              🗑️
            </div>
            <h3 className="text-base font-bold text-zinc-100">¿Eliminar esta meta?</h3>
            <p className="text-xs text-zinc-400 leading-relaxed">
              Se borrarán sus acciones asociadas y se actualizará tu plan.
            </p>

            <div className="grid grid-cols-2 gap-2 pt-2">
              <button type="button" onClick={() => setIdMetaParaBorrar(null)} className="py-2.5 bg-zinc-800 text-zinc-200 font-bold rounded-xl text-xs">
                Cancelar
              </button>
              <button type="button" onClick={confirmarEliminarMeta} className="py-2.5 bg-red-600 text-white font-bold rounded-xl text-xs shadow-lg">
                Sí, eliminar 🗑️
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL CONFIRMACIÓN BORRAR ACTIVIDAD */}
      {idActividadParaBorrar !== null && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-zinc-900 border border-red-500/30 p-6 rounded-3xl w-full max-w-xs space-y-4 text-center shadow-2xl animate-fadeIn">
            <div className="w-12 h-12 bg-red-500/20 text-red-400 rounded-full flex items-center justify-center mx-auto text-xl border border-red-500/30">
              🗑️
            </div>
            <h3 className="text-base font-bold text-zinc-100">¿Eliminar actividad?</h3>
            <p className="text-xs text-zinc-400 leading-relaxed">
              Se borrará de tu planificador y actualizará el progreso de la meta vinculada.
            </p>

            <div className="grid grid-cols-2 gap-2 pt-2">
              <button type="button" onClick={() => setIdActividadParaBorrar(null)} className="py-2.5 bg-zinc-800 text-zinc-200 font-bold rounded-xl text-xs">
                Cancelar
              </button>
              <button type="button" onClick={confirmarEliminarActividad} className="py-2.5 bg-red-600 text-white font-bold rounded-xl text-xs shadow-lg">
                Sí, eliminar 🗑️
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};