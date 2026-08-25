import { type CheckInMiEspacio } from '../db/database';

export function generarResumenContexto(registro: CheckInMiEspacio): string {
  const emocionesTexto = registro.emocionesPrincipales && registro.emocionesPrincipales.length > 0
    ? `Emociones sentidas: ${registro.emocionesPrincipales.join(', ')}.`
    : '';

  const comparacionTexto = registro.comparacion
    ? `Me estuve comparando con: ${registro.comparacion.conQue} (${registro.comparacion.emociones.join(', ')}). Detalle: "${registro.comparacion.notaDetalle}".`
    : '';

  const notaTexto = registro.notaReflexion ? `Reflexión del día: "${registro.notaReflexion}".` : '';

  return `Hola ChatGPT, este es mi registro emocional de hoy en mi app YES:
- Estado de Ánimo: ${registro.animo}/5
- Nivel de Energía: ${registro.energia}/5
- Estrés: ${registro.estres}/5
- Calidad de Sueño: ${registro.sueno}/5
${emocionesTexto}
${comparacionTexto}
${notaTexto}

Por favor, dame una respuesta empática, corta y un consejo constructivo para procesar esto sin juzgarme.`;
}

export function abrirChatGPT() {
  window.open('https://chatgpt.com', '_blank');
}