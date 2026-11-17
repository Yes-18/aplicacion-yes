import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import '@fortawesome/fontawesome-free/css/all.min.css'
import App from './App.tsx'
import { migrateLegacyData } from './db/migrateLegacyData'

const rootElement = document.getElementById('root')

if (!rootElement) throw new Error('No se encontró el elemento raíz de la aplicación')

const root = createRoot(rootElement)
root.render(<p role="status">Preparando tus datos locales…</p>)

migrateLegacyData()
  .then(() => {
    root.render(
      <StrictMode>
        <App />
      </StrictMode>,
    )
  })
  .catch((error: unknown) => {
    console.error('No se pudieron preparar los datos locales:', error)
    root.render(<p role="alert">No se pudieron cargar tus datos locales. Recarga la página para volver a intentarlo.</p>)
  })
