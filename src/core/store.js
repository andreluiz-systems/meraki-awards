import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { BINGO_DEFAULTS, DEFAULT_OPTIONS, STORAGE_KEY } from '../config.js'
import { parseNames } from './draw.js'

const uid = () => crypto.randomUUID()

export const useStore = create(
  persist(
    (set, get) => ({
      guests: [], // { id, name }
      prizes: [], // { id, name }
      winners: [], // { id, kind, prize, label, raw, at }
      options: { ...DEFAULT_OPTIONS },
      draw: {
        kind: 'name', // 'name' | 'number' | 'team'
        prizeId: '',
        count: 1,
        min: 1,
        max: 100,
        teamMode: 'count', // 'count' | 'size'
        teamValue: 4,
        test: false,
      },

      // Bingo: as bolas que já saíram, em ordem. A bola é gravada assim que sorteada.
      bingo: { ...BINGO_DEFAULTS, called: [] },

      setBingo: (patch) => set((s) => ({ bingo: { ...s.bingo, ...patch } })),
      callBall: (n) => set((s) => ({ bingo: { ...s.bingo, called: [...s.bingo.called, n] } })),
      undoBall: () => set((s) => ({ bingo: { ...s.bingo, called: s.bingo.called.slice(0, -1) } })),
      newBingoRound: () => set((s) => ({ bingo: { ...s.bingo, called: [] } })),

      setDraw: (patch) => set((s) => ({ draw: { ...s.draw, ...patch } })),
      setOptions: (patch) => set((s) => ({ options: { ...s.options, ...patch } })),

      /** Aceita um texto colado ou uma lista de nomes. Ignora duplicados (sem diferenciar maiúsculas). */
      addGuests: (input) => {
        const names = Array.isArray(input) ? input : parseNames(input)
        const seen = new Set(get().guests.map((g) => g.name.toLowerCase()))
        const added = []
        for (const name of names) {
          const key = name.toLowerCase()
          if (seen.has(key)) continue
          seen.add(key)
          added.push({ id: uid(), name })
        }
        if (added.length) set((s) => ({ guests: [...s.guests, ...added] }))
        return { added: added.length, ignored: names.length - added.length }
      },
      removeGuest: (id) => set((s) => ({ guests: s.guests.filter((g) => g.id !== id) })),
      clearGuests: () => set({ guests: [] }),

      addPrize: (name) => {
        const clean = name.trim()
        if (!clean) return
        set((s) => ({ prizes: [...s.prizes, { id: uid(), name: clean }] }))
      },
      removePrize: (id) => set((s) => ({ prizes: s.prizes.filter((p) => p.id !== id) })),
      movePrize: (id, dir) =>
        set((s) => {
          const i = s.prizes.findIndex((p) => p.id === id)
          const j = i + dir
          if (i < 0 || j < 0 || j >= s.prizes.length) return s
          const next = [...s.prizes]
          ;[next[i], next[j]] = [next[j], next[i]]
          return { prizes: next }
        }),

      addWinners: (entries) =>
        set((s) => ({
          winners: [...s.winners, ...entries.map((e) => ({ id: uid(), at: Date.now(), ...e }))],
        })),
      removeWinner: (id) => set((s) => ({ winners: s.winners.filter((w) => w.id !== id) })),
      clearWinners: () => set({ winners: [] }),

      /** Backup e restauração completos. */
      exportAll: () => {
        const { guests, prizes, winners, options, draw, bingo } = get()
        return JSON.stringify({ app: 'meraki-awards', version: 1, guests, prizes, winners, options, draw, bingo }, null, 2)
      },
      importAll: (json) => {
        const data = JSON.parse(json)
        if (data.app !== 'meraki-awards') throw new Error('Arquivo de backup inválido')
        set((s) => ({
          guests: data.guests ?? s.guests,
          prizes: data.prizes ?? s.prizes,
          winners: data.winners ?? s.winners,
          options: { ...DEFAULT_OPTIONS, ...(data.options ?? {}) },
          draw: { ...s.draw, ...(data.draw ?? {}) },
          bingo: { ...s.bingo, ...(data.bingo ?? {}) },
        }))
      },
      resetAll: () =>
        set({
          guests: [],
          prizes: [],
          winners: [],
          options: { ...DEFAULT_OPTIONS },
          bingo: { ...BINGO_DEFAULTS, called: [] },
        }),
    }),
    { name: STORAGE_KEY, version: 1 },
  ),
)

/** Convidados que ainda podem ser sorteados, respeitando a opção "não repetir ganhador". */
export function eligibleGuests(state) {
  const { guests, winners, options } = state
  if (!options.noRepeat) return guests
  const won = new Set(winners.filter((w) => w.kind === 'name').map((w) => w.raw))
  return guests.filter((g) => !won.has(g.name))
}

/** Números já sorteados (para a opção "não repetir"). */
export function drawnNumbers(state) {
  return new Set(state.winners.filter((w) => w.kind === 'number').map((w) => w.raw))
}
