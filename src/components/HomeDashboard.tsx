import React from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { useTheme } from '../context/useTheme';
import { db } from '../db/database';
import { getLocalDateISO } from '../utils/date';
import { sound } from '../utils/audioAndNotifications';
import { AppIcon } from './AppIcon';
import { useCareerModuleConfig } from '../hooks/useCareerModuleConfig';

interface Saludo {
  titulo: string;
  subtitulo: string;
}

const mensajesManana: Saludo[] = [
  { titulo: '¡Buenos días, Yesenia! 🌷', subtitulo: 'Amaneció un gran día para avanzar hacia tus metas.' },
  { titulo: 'Mañana de propósito, Yesenia ☀️', subtitulo: '¿Lista para construir tu camino paso a paso?' },
  { titulo: 'Un nuevo despertar para cuidarte 🌸', subtitulo: 'Haz tu check-in y comienza con una sonrisa.' },
];

const mensajesTarde: Saludo[] = [
  { titulo: 'Buenas tardes, Yesenia ☕', subtitulo: 'Vas excelente en tu día. Tómate un respiro si lo necesitas.' },
  { titulo: 'Mitad del día, Yesenia 💪', subtitulo: 'Mantén el enfoque, cada pequeña acción cuenta.' },
  { titulo: 'Tarde productiva y consciente 🌿', subtitulo: '¿Cómo va tu energía en este momento?' },
];

const mensajesNoche: Saludo[] = [
  { titulo: 'Buenas noches, Yesenia 🌙', subtitulo: 'Es hora de desconectar, reflexionar y descansar.' },
  { titulo: 'Cerrando el día con orgullo 💫', subtitulo: 'Gran esfuerzo hoy. Toca recargar energías para mañana.' },
  { titulo: 'Noche de paz y autocuidado ✨', subtitulo: 'Revisa cómo te fue hoy y descansa tranquila.' },
];

function elegirSaludo(fecha: Date): Saludo {
  const hora = fecha.getHours();
  const mensajes = hora >= 12 && hora < 19
    ? mensajesTarde
    : hora >= 19 || hora < 5
      ? mensajesNoche
      : mensajesManana;
  return mensajes[Math.floor(Math.random() * mensajes.length)];
}

const saludoInicial = elegirSaludo(new Date());

interface HomeDashboardProps {
  onNavigateArea: (areaId: string) => void;
}

export const HomeDashboard: React.FC<HomeDashboardProps> = ({ onNavigateArea }) => {
  const { tema } = useTheme();
  const careerConfig = useCareerModuleConfig();
  const saludoDinamico = saludoInicial;
  const hoyISO = getLocalDateISO();
  const pendientesCarrera = useLiveQuery(
    () => db.pendientesAcademicos.filter(pendiente => !pendiente.completado).count(),
    [],
  ) ?? 0;
  const sesionesEstudioHoy = useLiveQuery(
    () => db.sesionesEstudio.where('fecha').equals(hoyISO).toArray(),
    [hoyISO],
  ) ?? [];
  const minutosEstudioHoy = sesionesEstudioHoy.reduce((total, sesion) => total + sesion.minutos, 0);
  const proximosCumpleanos = useLiveQuery(
    () => db.relacionesPersonas.toArray(),
    [],
  ) ?? [];
  const cumpleanosProximos = proximosCumpleanos
    .filter(persona => !persona.eliminadoEn && persona.cumpleanos)
    .map(persona => {
      const [, month, day] = persona.cumpleanos!.split('-').map(Number);
      const today = new Date();
      const todayAtNoon = new Date(today.getFullYear(), today.getMonth(), today.getDate(), 12);
      let nextBirthday = new Date(today.getFullYear(), month - 1, day, 12);
      if (nextBirthday < todayAtNoon) nextBirthday = new Date(today.getFullYear() + 1, month - 1, day, 12);
      return { persona, days: Math.round((nextBirthday.getTime() - todayAtNoon.getTime()) / 86_400_000) };
    })
    .filter(item => item.days <= 7)
    .sort((a, b) => a.days - b.days)
    .slice(0, 3);

  const areasDeVida = [
    { 
      id: 'salud', 
      nombre: 'Cuerpo & Salud', 
      icono: '🏋️', 
      desc: 'Rutinas y bienestar', 
      color: '#FF5CA8',
    },
    { 
      id: 'finanzas', 
      nombre: 'Finanzas', 
      icono: '💰', 
      desc: 'Presupuesto y ahorro', 
      color: '#FFB86B',
    },
    { 
      id: 'estilo', 
      nombre: 'Estilo & Yo', 
      icono: '✨', 
      desc: 'Skincare y autocuidado', 
      color: '#BC6CFF',
    },
    { 
      id: 'carrera', 
      nombre: careerConfig.nombre,
      icono: '💼', 
      desc: 'Universidad y proyectos', 
      color: '#2563EB',
    },
    { 
      id: 'mente', 
      nombre: 'Mente & Crecimiento', 
      icono: '🧠', 
      desc: 'Lectura y desarrollo', 
      color: '#00F0FF',
    },
    { 
      id: 'relaciones', 
      nombre: 'Relaciones', 
      icono: '❤️', 
      desc: 'Familia y pareja', 
      color: '#E11D48',
    },
  ];

  return (
    <div className="w-full max-w-6xl mx-auto space-y-5 animate-fadeIn pb-12">
      
      {/* 🌷 TARJETA PRINCIPAL */}
      <button
        type="button"
        onClick={() => { sound.playClick(); onNavigateArea('espacio'); }}
        className={`w-full text-left p-4 sm:p-5 rounded-3xl border cursor-pointer transition-all hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400 flex items-center justify-between ${
          tema === 'light'
            ? 'bg-white border-zinc-200 text-zinc-900'
            : 'bg-zinc-900 border-zinc-800 text-white'
        }`}
        style={{
          backgroundColor: tema === 'light' ? 'rgba(255, 255, 255, 0.48)' : 'rgba(24, 24, 27, 0.3)',
        }}
      >
        <div className="flex items-center gap-3 sm:gap-4">
          <span className={`text-2xl sm:text-3xl p-2.5 sm:p-3 rounded-2xl border shadow-inner flex items-center justify-center shrink-0 ${tema === 'light' ? 'bg-rose-50 border-rose-200' : 'bg-rose-950/50 border-rose-800/70'}`}>
            <AppIcon icon="🌷" className="text-xl sm:text-2xl" />
          </span>
          <div className="space-y-0.5 sm:space-y-1">
            <span className="text-[10px] sm:text-xs font-black uppercase tracking-wider text-rose-600 dark:text-rose-300 block">
              Tu Refugio Diario
            </span>
            <h2 className="text-sm sm:text-base lg:text-lg font-black tracking-tight leading-tight">
              {saludoDinamico.titulo}
            </h2>
            <p className="text-xs sm:text-sm opacity-75">
              {saludoDinamico.subtitulo}
            </p>
          </div>
        </div>
        <span className="text-base sm:text-lg font-bold text-rose-600 dark:text-rose-300 pl-2">›</span>
      </button>

      {/* 🌎 ÁREAS DE TU VIDA (Adaptativo: 2 cols móvil pequeño, 3 cols tablet, 6 cols desktop/laptop) */}
      <div className="space-y-3">
        <div className="px-1 flex justify-between items-center">
          <div>
            <h3 className="text-xs sm:text-sm font-bold uppercase tracking-wider text-pink-500">Áreas de tu vida</h3>
            <p className="text-[11px] sm:text-xs text-zinc-400">Los pilares que estás construyendo en este camino.</p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3 2xl:grid-cols-6">
          {areasDeVida.map((area) => (
            <button
              key={area.id}
              type="button"
              onClick={() => {
                sound.playClick();
                onNavigateArea(area.id);
              }}
              className={`w-full min-h-36 sm:min-h-40 p-3.5 sm:p-4 rounded-3xl border cursor-pointer transition-all duration-200 hover:-translate-y-1 hover:shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400 flex flex-col items-center text-center justify-center group ${
                tema === 'light' ? 'text-zinc-900' : 'text-zinc-100'
              }`}
              style={{
                backgroundColor: tema === 'light'
                  ? `color-mix(in srgb, ${area.color} 16%, rgba(255, 255, 255, 0.48))`
                  : `color-mix(in srgb, ${area.color} 26%, rgba(9, 9, 11, 0.3))`,
                borderColor: tema === 'light'
                  ? `color-mix(in srgb, ${area.color} 72%, white)`
                  : `color-mix(in srgb, ${area.color} 62%, var(--bg-main))`,
              }}
            >
              <span
                className="text-2xl sm:text-3xl p-3 sm:p-3.5 rounded-2xl border shadow-sm my-1 flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-110"
                style={{
                  backgroundColor: tema === 'light'
                    ? `color-mix(in srgb, ${area.color} 18%, rgba(255, 255, 255, 0.44))`
                    : `color-mix(in srgb, ${area.color} 30%, rgba(9, 9, 11, 0.28))`,
                  borderColor: tema === 'light'
                    ? `color-mix(in srgb, ${area.color} 72%, white)`
                    : `color-mix(in srgb, ${area.color} 68%, var(--bg-main))`,
                }}
              >
                <AppIcon icon={area.icono} color={area.color} className="text-xl sm:text-2xl" />
              </span>

              <div className="w-full mt-1.5 space-y-0.5">
                <h4 className="text-xs sm:text-sm font-black tracking-tight">{area.nombre}</h4>
                <p className="text-[10px] sm:text-xs opacity-75 leading-tight">
                  {area.id === 'carrera'
                    ? `${careerConfig.descripcion} · ${pendientesCarrera} pendientes · ${minutosEstudioHoy} min hoy`
                    : area.desc}
                </p>
              </div>
            </button>
          ))}
        </div>
      </div>

      {cumpleanosProximos.length > 0 && (
        <button
          type="button"
          onClick={() => onNavigateArea('relaciones')}
          className={`w-full rounded-2xl border p-3 text-left transition hover:border-rose-400 ${
            tema === 'light' ? 'border-rose-200 bg-rose-50/80' : 'border-rose-900/60 bg-rose-950/25'
          }`}
        >
          <span className="flex items-center gap-2 text-xs font-bold text-rose-700 dark:text-rose-200">
            <AppIcon icon="🎂" color="#e11d48" /> Fechas próximas
          </span>
          <span className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
            {cumpleanosProximos.map(({ persona, days }) => (
              <span key={persona.id} className="text-[11px] text-zinc-700 dark:text-zinc-300">
                {persona.nombre} · {days === 0 ? 'hoy' : `en ${days} días`}
              </span>
            ))}
          </span>
        </button>
      )}

      {/* Frase Motivacional */}
      <div className={`p-3.5 sm:p-4 rounded-2xl border text-center text-xs sm:text-sm italic ${
        tema === 'light' ? 'bg-white border-zinc-200 text-zinc-600' : 'bg-zinc-900 border-zinc-800 text-zinc-300'
      }`}>
        “No se trata de ser perfecta, se trata de ser constante contigo misma.” 🌷
      </div>

    </div>
  );
};
