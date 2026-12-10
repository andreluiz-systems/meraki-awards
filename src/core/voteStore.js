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
      quesitos: [], // { id, nome }
      candidateIds: [], // ids de convidados que podem ser votados
      options: { ...VOTE_DEFAULTS },
      publicUrl: '',
      senha: '',
      ...fresh(),

      addQuesito: (nome) => {
        const clean = nome.trim()
        if (!clean) return
        set((s) => ({ quesitos: [...s.quesitos, { id: newId(), nome: clean }] }))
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

      toggleCandidate: (id) =>
        set((s) => ({
          candidateIds: s.candidateIds.includes(id) ? s.candidateIds.filter((x) => x !== id) : [...s.candidateIds, id],
        })),
      setCandidates: (ids) => set({ candidateIds: ids }),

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
      version: 1,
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
