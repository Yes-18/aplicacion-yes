import { useState } from 'react';
import { ThemeProvider } from './context/ThemeProvider';
import { useTheme } from './context/useTheme';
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
    <div className={`min-h-screen pb-24 font-sans selection:bg-pink-500/30 transition-colors duration-300 ${
      tema === 'light' ? 'bg-[#fdf8f5] text-zinc-800' : 'bg-zinc-950 text-white'
    }`}>
      
      {/* Encabezado Superior */}
      <header className={`sticky top-0 z-50 backdrop-blur-md border-b px-4 py-3 flex justify-between items-center max-w-md mx-auto transition-colors ${
        tema === 'light' ? 'bg-white/80 border-pink-100' : 'bg-zinc-950/80 border-zinc-800'
      }`}>
        <div className="flex items-center gap-2">
          <span className="text-xl">🌷</span>
          <h1 className="text-sm font-bold tracking-tight">YES — 8 MESES</h1>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => handleNavegarArea('disponibilidad')}
            className={`p-1.5 rounded-xl border text-xs font-semibold flex items-center gap-1 transition ${
              tema === 'light' ? 'bg-pink-50 border-pink-200 text-pink-600' : 'bg-zinc-900 border-zinc-800 text-pink-400'
            }`}
          >
            ⏰ Horarios
          </button>

          <button
            type="button"
            onClick={toggleTema}
            className={`p-1.5 rounded-xl border text-xs font-semibold flex items-center gap-1 transition ${
              tema === 'light' ? 'bg-pink-100/60 border-pink-200 text-pink-600' : 'bg-zinc-900 border-zinc-800 text-pink-400'
            }`}
          >
            {tema === 'light' ? '🌸 Claro' : '🌙 Oscuro'}
          </button>
        </div>
      </header>

      {/* Contenido Dinámico Principal */}
      <main className="p-4 max-w-md mx-auto space-y-6 mt-2">
        {activeTab === 'inicio' && (
          vistaActual === 'mi_dia' ? (
            <MiDiaView onVolver={() => setVistaActual('inicio')} />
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

        {activeTab === 'espacio' && <MiEspacio />}
        {activeTab === 'progreso' && (
          <ProgresoView onNavigate={(tab, seccion) => {
            setActiveTab(tab);
            if (seccion) setSubVistaPlanInicial(seccion);
          }} />
        )}
        {activeTab === 'finanzas' && <MoneyManager />}

        {activeTab === 'perfil' && (
          <div className={`p-5 rounded-3xl border text-center space-y-4 ${
            tema === 'light' ? 'bg-white border-pink-100' : 'bg-zinc-900 border-zinc-800'
          }`}>
            <span className="text-4xl block">🌷</span>
            <h2 className="text-base font-bold">Ajustes & Privacidad</h2>
            <p className="text-xs text-zinc-400">Tus datos están guardados de forma privada y local en tu dispositivo.</p>
            <button
              type="button"
              onClick={toggleTema}
              className="w-full py-3 bg-pink-500 hover:bg-pink-600 text-white font-bold rounded-2xl text-xs transition shadow-md"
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
      <nav className={`fixed bottom-0 left-0 right-0 z-50 backdrop-blur-lg border-t p-2 max-w-md mx-auto flex justify-around transition-colors ${
        tema === 'light' ? 'bg-white/90 border-pink-100' : 'bg-zinc-900/90 border-zinc-800'
      }`}>
        <button
          type="button"
          onClick={() => { setActiveTab('inicio'); setVistaActual('inicio'); }}
          className={`flex flex-col items-center gap-0.5 px-3 py-1 rounded-2xl transition ${
            activeTab === 'inicio' && vistaActual === 'inicio' ? (tema === 'light' ? 'text-rose-500 font-bold' : 'text-pink-400 font-bold') : 'text-zinc-400'
          }`}
        >
          <span className="text-lg">🏠</span>
          <span className="text-[10px]">Inicio</span>
        </button>

        <button
          type="button"
          onClick={() => { setActiveTab('plan'); setVistaActual('plan'); setSubVistaPlanInicial('hoy'); }}
          className={`flex flex-col items-center gap-0.5 px-3 py-1 rounded-2xl transition ${
            activeTab === 'plan' ? (tema === 'light' ? 'text-rose-500 font-bold' : 'text-pink-400 font-bold') : 'text-zinc-400'
          }`}
        >
          <span className="text-lg">📋</span>
          <span className="text-[10px]">Plan</span>
        </button>

        <button
          type="button"
          onClick={() => setMostrarModalRapido(true)}
          className="w-10 h-10 bg-gradient-to-r from-pink-500 to-purple-600 text-white rounded-full flex items-center justify-center text-xl font-bold shadow-lg -mt-3 border-2 border-white dark:border-zinc-900 transition hover:scale-105"
          title="Registro rápido"
        >
          +
        </button>

        <button
          type="button"
          onClick={() => { setActiveTab('progreso'); setVistaActual('progreso'); }}
          className={`flex flex-col items-center gap-0.5 px-3 py-1 rounded-2xl transition ${
            activeTab === 'progreso' ? (tema === 'light' ? 'text-rose-500 font-bold' : 'text-pink-400 font-bold') : 'text-zinc-400'
          }`}
        >
          <span className="text-lg">📊</span>
          <span className="text-[10px]">Progreso</span>
        </button>

        <button
          type="button"
          onClick={() => { setActiveTab('perfil'); setVistaActual('perfil'); }}
          className={`flex flex-col items-center gap-0.5 px-3 py-1 rounded-2xl transition ${
            activeTab === 'perfil' ? (tema === 'light' ? 'text-amber-600 font-bold' : 'text-amber-400 font-bold') : 'text-zinc-400'
          }`}
        >
          <span className="text-lg">👤</span>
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