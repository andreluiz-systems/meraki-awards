// Cronômetro regressivo. Fica fora das telas do painel para continuar rodando ao trocar de aba.
import { create } from 'zustand'

export const useTimer = create((set, get) => ({
  total: 300, // segundos configurados
  remaining: 300,
  running: false,
  finished: false,
  endAt: 0,
  label: '',

  configure: (seconds) => {
    const total = Math.max(1, Math.floor(seconds))
    set({ total, remaining: total, running: false, finished: false, endAt: 0 })
  },
  setLabel: (label) => set({ label }),

  start: () => {
    const { remaining, finished, total } = get()
    const from = finished || remaining <= 0 ? total : remaining
    set({ running: true, finished: false, remaining: from, endAt: Date.now() + from * 1000 })
  },
  pause: () => {
    const { running, endAt } = get()
    if (!running) return
    set({ running: false, remaining: Math.max(0, Math.ceil((endAt - Date.now()) / 1000)) })
  },
  reset: () => set((s) => ({ running: false, finished: false, remaining: s.total, endAt: 0 })),
  addSeconds: (delta) =>
    set((s) => {
      const remaining = Math.max(1, s.remaining + delta)
      return {
        remaining,
        total: Math.max(s.total, remaining),
        endAt: s.running ? Date.now() + remaining * 1000 : 0,
        finished: false,
      }
    }),

  /** Chamado a cada 250 ms pelo painel enquanto roda. */
  tick: () => {
    const { running, endAt } = get()
    if (!running) return
    const remaining = Math.max(0, Math.ceil((endAt - Date.now()) / 1000))
    if (remaining <= 0) set({ remaining: 0, running: false, finished: true })
    else if (remaining !== get().remaining) set({ remaining })
  },
}))

export function formatTime(totalSeconds) {
  const s = Math.max(0, totalSeconds)
  const mm = String(Math.floor(s / 60)).padStart(2, '0')
  const ss = String(s % 60).padStart(2, '0')
  return `${mm}:${ss}`
}
