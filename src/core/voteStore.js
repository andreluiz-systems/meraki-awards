import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { VOTE_DEFAULTS, VOTE_STORAGE_KEY } from '../config.js'

const newId = () => `q${crypto.randomUUID().slice(0, 8)}`

const fresh = () => ({
  phase: 'config', // config -> aberta -> encerrada (e de volta a aberta num desempate)
  snapshot: null, // o que foi enviado ao banco: { quesitos, candidatos }
  results: null, // { por_quesito: { quesito: { candidato: votos } } } depois de encerrar
  desempates: {}, // quesito original -> id do último quesito de desempate
  reveal: { index: 0, done: {} }, // done[quesito] = { winners: [ids], via: 'voto' | 'sorteio' | 'dividir' | 'sem-votos' }
})

export const useVote = create(
  persist(
    (set) => ({
      quesitos: [], // { id, nome, candidatos: [ids de convidados que podem ser votados neste quesito] }
      options: { ...VOTE_DEFAULTS },
      publicUrl: '',
      senha: '',
      ...fresh(),

      /** Cria um quesito. `candidatos` é a lista inicial (o painel passa uma cópia da lista do quesito aberto). */
      addQuesito: (nome, candidatos = []) => {
        const clean = nome.trim()
        if (!clean) return
        set((s) => ({ quesitos: [...s.quesitos, { id: newId(), nome: clean, candidatos: [...candidatos] }] }))
      },
      renameQuesito: (id, nome) =>
        set((s) => ({ quesitos: s.quesitos.map((q) => (q.id === id ? { ...q, nome } : q)) })),
      removeQuesito: (id) => set((s) => ({ quesitos: s.quesitos.filter((q) => q.id !== id) })),
      moveQuesito: (id, dir) =>
        set((s) => {
          const i = s.quesitos.findIndex((q) => q.id === id)
          const j = i + dir
          if (i < 0 || j < 0 || j >= s.quesitos.length) return s
          const next = [...s.quesitos]
          ;[next[i], next[j]] = [next[j], next[i]]
          return { quesitos: next }
        }),

      toggleCandidate: (qid, id) =>
        set((s) => ({
          quesitos: s.quesitos.map((q) => {
            if (q.id !== qid) return q
            const has = q.candidatos.includes(id)
            return { ...q, candidatos: has ? q.candidatos.filter((x) => x !== id) : [...q.candidatos, id] }
          }),
        })),
      setCandidates: (qid, ids) =>
        set((s) => ({ quesitos: s.quesitos.map((q) => (q.id === qid ? { ...q, candidatos: [...ids] } : q)) })),
      /** Copia a lista de candidatos de um quesito para todos os outros. */
      copyCandidatesToAll: (qid) =>
        set((s) => {
          const from = s.quesitos.find((q) => q.id === qid)
          if (!from) return s
          return { quesitos: s.quesitos.map((q) => ({ ...q, candidatos: [...from.candidatos] })) }
        }),

      setVoteOptions: (patch) => set((s) => ({ options: { ...s.options, ...patch } })),
      setConn: (patch) => set(patch),

      setPhase: (phase) => set({ phase }),
      setSnapshot: (snapshot) => set({ snapshot }),
      setResults: (results) => set({ results }),
      setDesempate: (qid, newQid) => set((s) => ({ desempates: { ...s.desempates, [qid]: newQid } })),
      setRevealIndex: (index) => set((s) => ({ reveal: { ...s.reveal, index } })),
      markRevealed: (qid, info) => set((s) => ({ reveal: { ...s.reveal, done: { ...s.reveal.done, [qid]: info } } })),
      /** Começa uma votação nova do zero (guarda quesitos, candidatos, opções e conexão). */
      resetRound: () => set({ ...fresh() }),
    }),
    {
      name: VOTE_STORAGE_KEY,
      version: 2,
      // v1 tinha uma lista única de candidatos (candidateIds). Cada quesito existente passa a começar com essa mesma lista.
      migrate: (old, version) => {
        if (version >= 2) return old
        const { candidateIds = [], ...rest } = old ?? {}
        return {
          ...rest,
          quesitos: (rest.quesitos ?? []).map((q) => ({ ...q, candidatos: q.candidatos ?? [...candidateIds] })),
        }
      },
    },
  ),
)

// Dados que mudam a cada poucos segundos e não precisam sobreviver a um F5.
export const useVoteLive = create((set) => ({
  counts: null, // { estado, total, por_quesito }
  error: '',
  setCounts: (counts) => set({ counts, error: '' }),
  setError: (error) => set({ error }),
}))
