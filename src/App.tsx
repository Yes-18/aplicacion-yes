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
      <header className={`sticky top-0 z-50 backdrop-blur-md border-b px-4 py-3 flex justify-between items-center w-full max-w-6xl mx-auto transition-colors ${
        tema === 'light' ? 'bg-white/90 border-zinc-200' : 'bg-zinc-950/90 border-zinc-800'
      }`}>
        <div className="flex items-center gap-2">
          <AppIcon icon="🌷" className="text-xl" />
          <h1 className="text-sm font-bold tracking-tight">YES — 8 MESES</h1>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => handleNavegarArea('disponibilidad')}
            className={`p-1.5 rounded-xl border text-xs font-semibold flex items-center gap-1 transition ${
              tema === 'light' ? 'bg-rose-50 border-rose-200 text-rose-700 hover:bg-rose-100' : 'bg-zinc-900 border-zinc-800 text-rose-300 hover:bg-zinc-800'
            }`}
          >
            <AppIcon icon="⏰" /> Horarios
          </button>

          <button
            type="button"
            onClick={toggleTema}
            className={`p-1.5 rounded-xl border text-xs font-semibold flex items-center gap-1 transition ${
              tema === 'light' ? 'bg-rose-50 border-rose-200 text-rose-700 hover:bg-rose-100' : 'bg-zinc-900 border-zinc-800 text-rose-300 hover:bg-zinc-800'
            }`}
          >
            <AppIcon icon={tema === 'light' ? '🌸' : '🌙'} /> {tema === 'light' ? 'Claro' : 'Oscuro'}
          </button>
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
      <nav className={`fixed bottom-0 left-0 right-0 z-50 backdrop-blur-lg border-t px-2 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] w-full max-w-xl mx-auto flex justify-between sm:justify-around transition-colors ${
        tema === 'light' ? 'bg-white/95 border-zinc-200' : 'bg-zinc-900/95 border-zinc-800'
      }`}>
        <button
          type="button"
          onClick={() => { setActiveTab('inicio'); setVistaActual('inicio'); }}
          aria-current={activeTab === 'inicio' && vistaActual === 'inicio' ? 'page' : undefined}
          className={`min-w-0 flex flex-col items-center gap-0.5 px-2 sm:px-3 py-1 rounded-2xl transition-colors ${
            activeTab === 'inicio' && vistaActual === 'inicio' ? 'text-rose-700 dark:text-rose-300 font-bold' : 'text-zinc-500 dark:text-zinc-400'
          }`}
        >
          <AppIcon icon="🏠" className="text-lg" />
          <span className="text-[10px]">Inicio</span>
        </button>

        <button
          type="button"
          onClick={() => { setActiveTab('plan'); setVistaActual('plan'); setSubVistaPlanInicial('hoy'); }}
          aria-current={activeTab === 'plan' ? 'page' : undefined}
          className={`min-w-0 flex flex-col items-center gap-0.5 px-2 sm:px-3 py-1 rounded-2xl transition-colors ${
            activeTab === 'plan' ? 'text-rose-700 dark:text-rose-300 font-bold' : 'text-zinc-500 dark:text-zinc-400'
          }`}
        >
          <AppIcon icon="📋" className="text-lg" />
          <span className="text-[10px]">Plan</span>
        </button>

        <button
          type="button"
          onClick={() => setMostrarModalRapido(true)}
          className="w-10 h-10 bg-gradient-to-br from-rose-500 to-violet-500 hover:from-rose-600 hover:to-violet-600 text-white rounded-full flex items-center justify-center text-xl font-bold shadow-md -mt-3 border-2 border-white dark:border-zinc-900 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400"
          title="Registro rápido"
        >
          +
        </button>

        <button
          type="button"
          onClick={() => { setActiveTab('progreso'); setVistaActual('progreso'); }}
          aria-current={activeTab === 'progreso' ? 'page' : undefined}
          className={`min-w-0 flex flex-col items-center gap-0.5 px-2 sm:px-3 py-1 rounded-2xl transition-colors ${
            activeTab === 'progreso' ? 'text-rose-700 dark:text-rose-300 font-bold' : 'text-zinc-500 dark:text-zinc-400'
          }`}
        >
          <AppIcon icon="📊" className="text-lg" />
          <span className="text-[10px]">Progreso</span>
        </button>

        <button
          type="button"
          onClick={() => { setActiveTab('perfil'); setVistaActual('perfil'); }}
          aria-current={activeTab === 'perfil' ? 'page' : undefined}
          className={`min-w-0 flex flex-col items-center gap-0.5 px-2 sm:px-3 py-1 rounded-2xl transition-colors ${
            activeTab === 'perfil' ? 'text-rose-700 dark:text-rose-300 font-bold' : 'text-zinc-500 dark:text-zinc-400'
          }`}
        >
          <AppIcon icon="👤" className="text-lg" />
          <span className="text-[10px]">Perfil</span>
        </button>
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