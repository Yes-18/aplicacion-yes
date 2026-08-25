import React, { useState, useEffect } from 'react';
import { useTheme } from '../context/ThemeContext';
import { sound } from '../utils/audioAndNotifications';

interface HomeDashboardProps {
  onNavigateArea: (areaId: string) => void;
}

export const HomeDashboard: React.FC<HomeDashboardProps> = ({ onNavigateArea }) => {
  const { tema } = useTheme();
  const [saludoDinamico, setSaludoDinamico] = useState<{ titulo: string; subtitulo: string }>({
    titulo: '¿Cómo está tu energía hoy, Yesenia?',
    subtitulo: 'Haz tu check-in emocional y cuídate un momentito.'
  });

  useEffect(() => {
    const hora = new Date().getHours();

    const mensajesManana = [
      { titulo: '¡Buenos días, Yesenia! 🌷', subtitulo: 'Amaneció un gran día para avanzar hacia tus metas.' },
      { titulo: 'Mañana de propósito, Yesenia ☀️', subtitulo: '¿Lista para construir tu camino paso a paso?' },
      { titulo: 'Un nuevo despertar para cuidarte 🌸', subtitulo: 'Haz tu check-in y comienza con una sonrisa.' },
    ];

    const mensajesTarde = [
      { titulo: 'Buenas tardes, Yesenia ☕', subtitulo: 'Vas excelente en tu día. Tómate un respiro si lo necesitas.' },
      { titulo: 'Mitad del día, Yesenia 💪', subtitulo: 'Mantén el enfoque, cada pequeña acción cuenta.' },
      { titulo: 'Tarde productiva y consciente 🌿', subtitulo: '¿Cómo va tu energía en este momento?' },
    ];

    const mensajesNoche = [
      { titulo: 'Buenas noches, Yesenia 🌙', subtitulo: 'Es hora de desconectar, reflexionar y descansar.' },
      { titulo: 'Cerrando el día con orgullo 💫', subtitulo: 'Gran esfuerzo hoy. Toca recargar energías para mañana.' },
      { titulo: 'Noche de paz y autocuidado ✨', subtitulo: 'Revisa cómo te fue hoy y descansa tranquila.' },
    ];

    let seleccionados = mensajesManana;
    if (hora >= 12 && hora < 19) {
      seleccionados = mensajesTarde;
    } else if (hora >= 19 || hora < 5) {
      seleccionados = mensajesNoche;
    }

    const aleatorio = seleccionados[Math.floor(Math.random() * seleccionados.length)];
    setSaludoDinamico(aleatorio);
  }, []);

  const areasDeVida = [
    { 
      id: 'salud', 
      nombre: 'Cuerpo & Salud', 
      icono: '🏋️', 
      desc: 'Rutinas y bienestar', 
      bgClass: tema === 'light' ? 'bg-emerald-50/80 border-emerald-200 text-emerald-900' : 'bg-emerald-950/30 border-emerald-500/40 text-emerald-100',
      iconBg: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30'
    },
    { 
      id: 'finanzas', 
      nombre: 'Finanzas', 
      icono: '💰', 
      desc: 'Presupuesto y ahorro', 
      bgClass: tema === 'light' ? 'bg-amber-50/80 border-amber-200 text-amber-900' : 'bg-amber-950/30 border-amber-500/40 text-amber-100',
      iconBg: 'bg-amber-500/20 text-amber-400 border-amber-500/30'
    },
    { 
      id: 'estilo', 
      nombre: 'Estilo & Yo', 
      icono: '✨', 
      desc: 'Skincare y autocuidado', 
      bgClass: tema === 'light' ? 'bg-purple-50/80 border-purple-200 text-purple-900' : 'bg-purple-950/30 border-purple-500/40 text-purple-100',
      iconBg: 'bg-purple-500/20 text-purple-400 border-purple-500/30'
    },
    { 
      id: 'carrera', 
      nombre: 'Carrera & Estudio', 
      icono: '💼', 
      desc: 'Universidad y proyectos', 
      bgClass: tema === 'light' ? 'bg-blue-50/80 border-blue-200 text-blue-900' : 'bg-blue-950/30 border-blue-500/40 text-blue-100',
      iconBg: 'bg-blue-500/20 text-blue-400 border-blue-500/30'
    },
    { 
      id: 'mente', 
      nombre: 'Mente & Crecimiento', 
      icono: '🧠', 
      desc: 'Lectura y desarrollo', 
      bgClass: tema === 'light' ? 'bg-indigo-50/80 border-indigo-200 text-indigo-900' : 'bg-indigo-950/30 border-indigo-500/40 text-indigo-100',
      iconBg: 'bg-indigo-500/20 text-indigo-400 border-indigo-500/30'
    },
    { 
      id: 'relaciones', 
      nombre: 'Relaciones', 
      icono: '❤️', 
      desc: 'Familia y pareja', 
      bgClass: tema === 'light' ? 'bg-rose-50/80 border-rose-200 text-rose-900' : 'bg-rose-950/30 border-rose-500/40 text-rose-100',
      iconBg: 'bg-rose-500/20 text-rose-400 border-rose-500/30'
    },
  ];

  return (
    <div className="max-w-md md:max-w-xl mx-auto space-y-4 animate-fadeIn pb-12">
      
      {/* 🌷 TARJETA PRINCIPAL */}
      <div 
        onClick={() => { sound.playClick(); onNavigateArea('espacio'); }}
        className={`p-4 rounded-3xl border cursor-pointer transition-all hover:scale-[1.01] shadow-md flex items-center justify-between ${
          tema === 'light' 
            ? 'bg-gradient-to-r from-pink-50 via-rose-50 to-white border-pink-200 text-pink-950' 
            : 'bg-gradient-to-r from-pink-950/40 via-purple-950/30 to-zinc-900 border-pink-500/40 text-white'
        }`}
      >
        <div className="flex items-center gap-3.5">
          <span className="text-2xl p-2.5 bg-pink-500/20 rounded-2xl border border-pink-500/30 shadow-inner block">
            🌷
          </span>
          <div className="space-y-0.5">
            <span className="text-[9px] font-black uppercase tracking-wider text-pink-500 block">
              Tu Refugio Diario
            </span>
            <h2 className="text-xs font-black tracking-tight leading-tight">
              {saludoDinamico.titulo}
            </h2>
            <p className="text-[10px] opacity-75">
              {saludoDinamico.subtitulo}
            </p>
          </div>
        </div>
        <span className="text-xs font-bold text-pink-500 pl-2">›</span>
      </div>

      {/* 🌎 ÁREAS DE TU VIDA (Adaptativo: 2 columnas en móvil, 3 en pantallas grandes) */}
      <div className="space-y-2.5">
        <div className="px-1 flex justify-between items-center">
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-pink-500">Áreas de tu vida</h3>
            <p className="text-[10px] text-zinc-400">Los pilares que estás construyendo en este camino.</p>
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 gap-2.5">
          {areasDeVida.map((area) => (
            <div
              key={area.id}
              onClick={() => {
                sound.playClick();
                onNavigateArea(area.id);
              }}
              className={`p-3.5 rounded-3xl border cursor-pointer transition-all hover:scale-[1.02] shadow-sm flex flex-col items-center text-center justify-between ${
                area.bgClass
              }`}
            >
              <span className={`text-2xl p-3 rounded-2xl border ${area.iconBg} shadow-sm my-1 block`}>
                {area.icono}
              </span>

              <div className="w-full mt-1">
                <h4 className="text-xs font-black tracking-tight">{area.nombre}</h4>
                <p className="text-[9px] opacity-75 leading-tight mt-0.5">{area.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Frase Motivacional */}
      <div className={`p-3 rounded-2xl border text-center text-[11px] italic ${
        tema === 'light' ? 'bg-pink-50/50 border-pink-100 text-zinc-600' : 'bg-zinc-900/40 border-zinc-800 text-zinc-400'
      }`}>
        “No se trata de ser perfecta, se trata de ser constante contigo misma.” 🌷
      </div>

    </div>
  );
};