// Mantém o telão em dia com o cronômetro enquanto ele estiver "no telão".
import { showOnScreen } from './channel.js'
import { isScreenLocked } from './screenLock.js'
import { useStore } from './store.js'
import { useTimer } from './timer.js'

let onScreen = false

export function isTimerOnScreen() {
  return onScreen
}

/** Solta o telão sem enviar nada. Use antes de mostrar outra coisa, para o cronômetro não sobrescrever. */
export function detachTimer() {
  onScreen = false
}

export function pushTimerToScreen() {
  const t = useTimer.getState()
  showOnScreen({
    view: 'timer',
    remaining: t.remaining,
    total: t.total,
    running: t.running,
    finished: t.finished,
    label: t.label,
    sound: useStore.getState().options.sound,
  })
}

/** Mostra o cronômetro (true) ou a tela de espera (false). Devolve false se o telão estiver travado por uma animação. */
export function setTimerOnScreen(value) {
  if (isScreenLocked()) return false
  onScreen = value
  if (value) pushTimerToScreen()
  else showOnScreen({ view: 'idle' })
  return true
}

export function startTimerSync() {
  return useTimer.subscribe((s, prev) => {
    if (!onScreen) return
    if (
      s.remaining !== prev.remaining ||
      s.running !== prev.running ||
      s.finished !== prev.finished ||
      s.label !== prev.label ||
      s.total !== prev.total
    ) {
      pushTimerToScreen()
    }
  })
}
