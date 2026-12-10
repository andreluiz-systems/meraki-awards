// Comunicação entre a janela do painel e a janela do telão (mesma origem, sem servidor).
import { CHANNEL_NAME } from '../config.js'

const channel = new BroadcastChannel(CHANNEL_NAME)

// Último estado enviado ao telão. Se o telão abrir ou recarregar, o painel reenvia.
let lastScreenState = { view: 'idle' }

export function showOnScreen(state) {
  lastScreenState = state
  channel.postMessage({ type: 'SCREEN', state })
}

/** Atualiza só a memória do último estado, sem enviar nada ao telão (usado para o telão não repetir animações ao recarregar). */
export function rememberScreenState(state) {
  lastScreenState = state
}

export function getLastScreenState() {
  return lastScreenState
}

export function sendRaw(message) {
  channel.postMessage(message)
}

export function listen(handler) {
  const fn = (event) => handler(event.data)
  channel.addEventListener('message', fn)
  return () => channel.removeEventListener('message', fn)
}

/** Abre a janela do telão. Precisa ser chamado a partir de um clique. */
export function openScreenWindow() {
  const url = `${window.location.pathname}#/telao`
  return window.open(url, 'meraki-telao', 'popup,width=1280,height=720')
}
