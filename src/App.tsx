import { useState } from 'react';
import { ThemeProvider } from './context/ThemeProvider';
import { useTheme } from './context/useTheme';
import { AppIcon } from './components/AppIcon';
import { BackHomeButton } from './components/BackHomeButton';
import { HomeDashboard } from './components/HomeDashboard';
import { MiDiaView } from './components/MiDiaView';
import { MoneyManager } from './components/MoneyManager';
import { MiEspacio } from './components/MiEspacio';
import { ProgresoView } from './components/ProgresoView';
import { DisponibilidadView } from './components/DisponibilidadView';
import { MetasPlanView } from './components/MetasPlanView';
import { CuerpoSaludView } from './components/CuerpoSaludView';
import { QuickRegisterModal } from './components/QuickRegisterModal';
import { EstiloYoView } from './components/EstiloYoView';
import { CarreraEstudioView } from './components/CarreraEstudioView';
import { MenteCrecimientoView } from './components/MenteCrecimientoView';

type ActiveTab = 'inicio' | 'plan' | 'espacio' | 'progreso' | 'finanzas' | 'perfil';

function MainApp() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('inicio');
  const [vistaActual, setVistaActual] = useState<string>('inicio');
  const [subVistaPlanInicial, setSubVistaPlanInicial] = useState<'metas' | 'hoy' | 'semana' | 'calendario' | 'horarios'>('metas');
  const [mostrarModalRapido, setMostrarModalRapido] = useState<boolean>(false);
  const { tema, toggleTema } = useTheme();

  // Navegación inteligente
  const handleNavegarArea = (areaId: string) => {
    setVistaActual(areaId);
    if (areaId === 'espacio') {
      setActiveTab('espacio');
    } else if (areaId === 'mente') {
      setActiveTab('inicio');
      setVistaActual('mente');
    } else if (areaId === 'finanzas') {
      setActiveTab('finanzas');
    } else if (areaId === 'salud') { 
      setActiveTab('inicio');
      setVistaActual('salud');
    } else if (areaId === 'cuerpo_salud') {
      setActiveTab('inicio');
      setVistaActual('salud');
    } else if (areaId === 'estilo' || areaId === 'estilo_yo') { 
      setActiveTab('inicio');
      setVistaActual('estilo_yo');
    } else if (areaId === 'carrera') {
      setActiveTab('inicio');
      setVistaActual('carrera_estudio');
    } else if (areaId === 'metas' || areaId === 'metas_plan') {
      setActiveTab('plan');
      setSubVistaPlanInicial('metas');
    } else if (areaId === 'mi_dia') {
      setActiveTab('inicio');
      setVistaActual('mi_dia');
    } else if (areaId === 'disponibilidad' || areaId === 'horarios') {
      setActiveTab('plan');
      setSubVistaPlanInicial('horarios');
    } else {
      setActiveTab('plan');
      setSubVistaPlanInicial('hoy');
    }
  };

  return (
    <div className={`min-h-screen pb-24 font-sans selection:bg-rose-500/30 transition-colors duration-300 ${
      tema === 'light' ? 'bg-zinc-100 text-zinc-800' : 'bg-zinc-950 text-white'
    }`}>
      
      {/* Encabezado Superior */}
      <header className={`sticky top-0 z-40 backdrop-blur-md border-b px-3 sm:px-6 py-2.5 sm:py-3.5 flex justify-between items-center w-full transition-colors ${
        tema === 'light' ? 'bg-white/90 border-zinc-200' : 'bg-zinc-950/90 border-zinc-800'
      }`}>
        <div className="w-full max-w-6xl mx-auto flex justify-between items-center">
          <div className="flex items-center gap-2 sm:gap-2.5">
            <AppIcon icon="🌷" className="text-lg sm:text-xl lg:text-2xl" />
            <span className="text-xs sm:text-sm lg:text-base font-extrabold tracking-tight">YES — 8 MESES</span>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2.5">
            <button
              type="button"
              onClick={() => handleNavegarArea('disponibilidad')}
              className={`px-2.5 py-1.5 rounded-xl border text-[11px] sm:text-xs font-semibold flex items-center gap-1.5 transition hover:scale-105 active:scale-95 ${
                tema === 'light' ? 'bg-rose-50 border-rose-200 text-rose-700 hover:bg-rose-100' : 'bg-zinc-900 border-zinc-800 text-rose-300 hover:bg-zinc-800'
              }`}
            >
              <AppIcon icon="⏰" className="text-xs sm:text-sm" /> 
              <span className="inline">Horarios</span>
            </button>

            <button
              type="button"
              onClick={toggleTema}
              className={`px-2.5 py-1.5 rounded-xl border text-[11px] sm:text-xs font-semibold flex items-center gap-1.5 transition hover:scale-105 active:scale-95 ${
                tema === 'light' ? 'bg-rose-50 border-rose-200 text-rose-700 hover:bg-rose-100' : 'bg-zinc-900 border-zinc-800 text-rose-300 hover:bg-zinc-800'
              }`}
            >
              <AppIcon icon={tema === 'light' ? '🌸' : '🌙'} className="text-xs sm:text-sm" /> 
              <span>{tema === 'light' ? 'Claro' : 'Oscuro'}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Contenido Dinámico Principal */}
      <main
        key={`${activeTab}-${vistaActual}-${subVistaPlanInicial}`}
        className="page-enter w-full max-w-6xl mx-auto px-3 sm:px-5 lg:px-8 py-4 space-y-6"
      >
        {activeTab === 'inicio' && (
          vistaActual === 'mi_dia' ? (
            <MiDiaView onVolver={() => setVistaActual('inicio')} />
          ) : vistaActual === 'mente' ? (
            <MenteCrecimientoView onVolver={() => setVistaActual('inicio')} />
          ) : vistaActual === 'carrera_estudio' ? (
            <CarreraEstudioView onVolver={() => setVistaActual('inicio')} />
          ) : vistaActual === 'disponibilidad' ? (
            <DisponibilidadView onVolver={() => setVistaActual('inicio')} />
          ) : vistaActual === 'salud' ? ( 
            <CuerpoSaludView 
              onVolver={() => setVistaActual('inicio')} 
              onNavigateProgreso={() => setActiveTab('progreso')} 
            />
          ) : vistaActual === 'estilo_yo' ? ( 
            <EstiloYoView 
              onVolver={() => setVistaActual('inicio')} 
            />
          ) : (
            <HomeDashboard onNavigateArea={handleNavegarArea} />
          )
        )}

        {activeTab === 'plan' && (
          <MetasPlanView 
            subVistaInicial={subVistaPlanInicial}
            onVolver={() => { setActiveTab('inicio'); setVistaActual('inicio'); }}
            onNavigateProgreso={() => setActiveTab('progreso')}
          />
        )}

        {activeTab === 'espacio' && <MiEspacio onVolver={() => { setActiveTab('inicio'); setVistaActual('inicio'); }} />}
        {activeTab === 'progreso' && (
          <ProgresoView
            onVolver={() => { setActiveTab('inicio'); setVistaActual('inicio'); }}
            onNavigate={(tab, seccion) => {
              setActiveTab(tab);
              if (seccion) setSubVistaPlanInicial(seccion);
            }}
          />
        )}
        {activeTab === 'finanzas' && <MoneyManager onVolver={() => { setActiveTab('inicio'); setVistaActual('inicio'); }} />}

        {activeTab === 'perfil' && (
          <div className={`w-full max-w-xl mx-auto p-5 rounded-3xl border text-center space-y-4 ${
            tema === 'light' ? 'bg-white border-rose-100' : 'bg-zinc-900 border-zinc-800'
          }`}>
            <div className="flex items-center gap-3 text-left">
              <BackHomeButton onClick={() => { setActiveTab('inicio'); setVistaActual('inicio'); }} />
              <div>
                <h2 className="text-base font-bold"><AppIcon icon="🌷" /> Ajustes & Privacidad</h2>
                <p className="text-xs text-zinc-400">Tus datos están guardados de forma privada y local en tu dispositivo.</p>
              </div>
            </div>
            <button
              type="button"
              onClick={toggleTema}
              className="w-full py-3 bg-rose-600 hover:bg-rose-700 dark:bg-rose-500 dark:hover:bg-rose-400 text-white font-bold rounded-2xl text-xs transition shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-zinc-900"
            >
              Cambiar Tema ({tema === 'light' ? 'Modo Oscuro' : 'Modo Claro'})
            </button>
          </div>
        )}
      </main>

      {/* Modal de Registro Rápido */}
      <QuickRegisterModal
        isOpen={mostrarModalRapido}
        onClose={() => setMostrarModalRapido(false)}
        onNavigateArea={handleNavegarArea}
      />

      {/* Navegación Inferior */}
      <nav className={`fixed bottom-0 left-0 right-0 z-40 backdrop-blur-lg border-t px-2 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] transition-colors ${
        tema === 'light' ? 'bg-white/95 border-zinc-200 shadow-[0_-4px_16px_rgba(0,0,0,0.03)]' : 'bg-zinc-900/95 border-zinc-800 shadow-[0_-4px_16px_rgba(0,0,0,0.3)]'
      }`}>
        <div className="w-full max-w-xl mx-auto flex justify-around items-center">
          <button
            type="button"
            onClick={() => { setActiveTab('inicio'); setVistaActual('inicio'); }}
            aria-current={activeTab === 'inicio' && vistaActual === 'inicio' ? 'page' : undefined}
            className={`min-w-0 flex flex-col items-center gap-0.5 px-3 py-1 rounded-2xl transition-all duration-200 active:scale-95 ${
              activeTab === 'inicio' && vistaActual === 'inicio' ? 'text-rose-600 dark:text-rose-400 font-bold scale-105' : 'text-zinc-500 hover:text-zinc-700 dark:text-zinc-400 dark:hover:text-zinc-200'
            }`}
          >
            <AppIcon icon="🏠" className="text-lg sm:text-xl" />
            <span className="text-[10px] sm:text-[11px] font-semibold">Inicio</span>
          </button>

          <button
            type="button"
            onClick={() => { setActiveTab('plan'); setVistaActual('plan'); setSubVistaPlanInicial('hoy'); }}
            aria-current={activeTab === 'plan' ? 'page' : undefined}
            className={`min-w-0 flex flex-col items-center gap-0.5 px-3 py-1 rounded-2xl transition-all duration-200 active:scale-95 ${
              activeTab === 'plan' ? 'text-rose-600 dark:text-rose-400 font-bold scale-105' : 'text-zinc-500 hover:text-zinc-700 dark:text-zinc-400 dark:hover:text-zinc-200'
            }`}
          >
            <AppIcon icon="📋" className="text-lg sm:text-xl" />
            <span className="text-[10px] sm:text-[11px] font-semibold">Plan</span>
          </button>

          <button
            type="button"
            onClick={() => setMostrarModalRapido(true)}
            className="w-11 h-11 sm:w-12 sm:h-12 bg-gradient-to-br from-rose-500 via-pink-500 to-violet-500 hover:from-rose-600 hover:to-violet-600 active:scale-90 text-white rounded-full flex items-center justify-center text-2xl font-bold shadow-lg shadow-rose-500/25 -mt-4 border-2 border-white dark:border-zinc-900 transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400"
            title="Registro rápido"
          >
            +
          </button>

          <button
            type="button"
            onClick={() => { setActiveTab('progreso'); setVistaActual('progreso'); }}
            aria-current={activeTab === 'progreso' ? 'page' : undefined}
            className={`min-w-0 flex flex-col items-center gap-0.5 px-3 py-1 rounded-2xl transition-all duration-200 active:scale-95 ${
              activeTab === 'progreso' ? 'text-rose-600 dark:text-rose-400 font-bold scale-105' : 'text-zinc-500 hover:text-zinc-700 dark:text-zinc-400 dark:hover:text-zinc-200'
            }`}
          >
            <AppIcon icon="📊" className="text-lg sm:text-xl" />
            <span className="text-[10px] sm:text-[11px] font-semibold">Progreso</span>
          </button>

          <button
            type="button"
            onClick={() => { setActiveTab('perfil'); setVistaActual('perfil'); }}
            aria-current={activeTab === 'perfil' ? 'page' : undefined}
            className={`min-w-0 flex flex-col items-center gap-0.5 px-3 py-1 rounded-2xl transition-all duration-200 active:scale-95 ${
              activeTab === 'perfil' ? 'text-rose-600 dark:text-rose-400 font-bold scale-105' : 'text-zinc-500 hover:text-zinc-700 dark:text-zinc-400 dark:hover:text-zinc-200'
            }`}
          >
            <AppIcon icon="👤" className="text-lg sm:text-xl" />
            <span className="text-[10px] sm:text-[11px] font-semibold">Perfil</span>
          </button>
        </div>
      </nav>

    </div>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <MainApp />
    </ThemeProvider>
  );
}