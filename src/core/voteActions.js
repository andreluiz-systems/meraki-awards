// As ações da votação que falam com o banco e com o telão. Usadas só pelo painel.
import { pickN } from './draw.js'
import { getLastScreenState, rememberScreenState, showOnScreen } from './channel.js'
import { isScreenLocked, useScreenLock } from './screenLock.js'
import { detachTimer } from './timerSync.js'
import { useStore } from './store.js'
import {
  adminAbrir,
  adminAtualizarConfig,
  adminContagem,
  adminEstado,
  adminReiniciar,
  adminResultado,
  adminTestar,
} from './voteApi.js'
import { effectiveCounts, nameMap, qrScreenState, rank, revealQuesitos, revealScreenState, topGroup, voteLink } from './vote.js'
import { useVote, useVoteLive } from './voteStore.js'

function need(res) {
  if (res === 'ok') return res
  if (res && typeof res === 'object') {
    if (res.erro === 'senha_incorreta') throw new Error('Senha do operador incorreta.')
    return res
  }
  if (res === 'senha_incorreta') throw new Error('Senha do operador incorreta.')
  throw new Error(`O banco respondeu: ${String(res)}`)
}

export async function testConnection() {
  const { senha } = useVote.getState()
  need(await adminTestar(senha))
}

/** O que o operador precisa ajustar antes de abrir. Lista vazia = pronto. */
export function openProblems() {
  const v = useVote.getState()
  const problems = []
  if (!v.quesitos.length) problems.push('Crie pelo menos um quesito.')
  const guests = new Set(useStore.getState().guests.map((g) => g.id))
  const poucos = v.quesitos.filter((q) => (q.candidatos ?? []).filter((id) => guests.has(id)).length < 2)
  if (poucos.length === 1) problems.push(`O quesito "${poucos[0].nome}" precisa de pelo menos 2 candidatos.`)
  else if (poucos.length > 1) problems.push(`${poucos.length} quesitos precisam de pelo menos 2 candidatos: ${poucos.map((q) => `"${q.nome}"`).join(', ')}.`)
  if (!voteLink(v.publicUrl)) problems.push('Informe o endereço público da votação.')
  if (!v.senha) problems.push('Informe a senha do operador.')
  return problems
}

export function showQr() {
  const v = useVote.getState()
  if (isScreenLocked() || v.phase !== 'aberta') return false
  const counts = useVoteLive.getState().counts
  detachTimer()
  showOnScreen(
    qrScreenState({
      nonce: 'vote-qr',
      url: voteLink(v.publicUrl),
      total: Number(counts?.total ?? 0),
      quesitos: v.snapshot?.quesitos?.filter((q) => !q.fechado).length ?? 0,
    }),
  )
  return true
}

export async function openVote() {
  const v = useVote.getState()
  const guests = useStore.getState().guests
  const byId = new Map(guests.map((g) => [g.id, g]))
  const lists = v.quesitos.map((q) => (q.candidatos ?? []).filter((id) => byId.has(id)))
  // Lista global = união das listas dos quesitos (o banco confere o candidato nela e depois na lista do quesito).
  const union = new Set(lists.flat())
  const candidatos = guests.filter((g) => union.has(g.id)).map((g) => ({ id: g.id, nome: g.name }))
  // Cada rodada usa ids novos: os celulares lembram em que quesito votaram, e uma rodada nova não pode herdar isso.
  const round = Math.random().toString(36).slice(2, 6)
  const config = { quesitos: v.quesitos.map((q, i) => ({ id: `${q.id}_${round}`, nome: q.nome, candidatos: lists[i] })), candidatos }
  need(await adminAbrir(v.senha, config))
  useVote.getState().resetRound()
  useVote.setState({ phase: 'aberta', snapshot: config })
  useVoteLive.getState().setCounts({ estado: 'aberta', total: 0, por_quesito: {} })
  showQr()
}

export async function closeVote() {
  const { senha } = useVote.getState()
  need(await adminEstado(senha, 'encerrada'))
  const results = need(await adminResultado(senha))
  useVote.setState({ phase: 'encerrada', results })
}

export async function resetVote() {
  const { senha } = useVote.getState()
  need(await adminReiniciar(senha))
  useVote.getState().resetRound()
  useVoteLive.getState().setCounts(null)
}

/** Abre uma votação extra só entre os empatados de um quesito. */
export async function startTieBreak(qid) {
  const v = useVote.getState()
  const snap = v.snapshot
  const orig = snap.quesitos.find((q) => q.id === qid)
  const names = nameMap(snap)
  const tied = topGroup(rank(effectiveCounts(v.results, v.desempates, qid), names)).map((r) => r.id)
  const round = snap.quesitos.filter((q) => q.desempateDe === qid).length + 1
  const newQid = `${qid}-d${round}`
  const config = {
    candidatos: snap.candidatos,
    quesitos: [
      ...snap.quesitos.map((q) => ({ ...q, fechado: true })),
      { id: newQid, nome: `${orig.nome} (desempate)`, desempateDe: qid, candidatos: tied },
    ],
  }
  need(await adminAtualizarConfig(v.senha, config))
  need(await adminEstado(v.senha, 'aberta'))
  v.setDesempate(qid, newQid)
  useVote.setState({ phase: 'aberta', snapshot: config })
  useVoteLive.getState().setCounts({ estado: 'aberta', total: 0, por_quesito: {} })
  showQr()
}

/** Consulta o placar do banco. Chamado pelo painel a cada poucos segundos enquanto a votação está aberta. */
export async function pollCounts() {
  const { senha, phase } = useVote.getState()
  if (phase !== 'aberta' || !senha) return
  const live = useVoteLive.getState()
  try {
    const res = await adminContagem(senha)
    if (res?.erro) throw new Error('Senha do operador incorreta.')
    live.setCounts(res)
    const last = getLastScreenState()
    if (last?.view === 'vote-qr' && last.total !== Number(res.total)) {
      showOnScreen({ ...last, total: Number(res.total) })
    }
  } catch (e) {
    live.setError(e.message || 'Falha ao consultar o placar.')
  }
}

/** Resumo do quesito atual para o painel: ranking, empate, vencedores já definidos. */
export function quesitoInfo(qid) {
  const v = useVote.getState()
  const names = nameMap(v.snapshot)
  const ranked = rank(effectiveCounts(v.results, v.desempates, qid), names)
  const top = topGroup(ranked)
  return { ranked, top, tie: top.length > 1, done: v.reveal.done[qid] ?? null, names }
}

/** Nomes que giram no suspense: só os candidatos do quesito (ou todos, se o quesito não tiver lista). */
function poolNames(snapshot, qid) {
  const q = snapshot.quesitos.find((x) => x.id === qid)
  const ids = q?.candidatos?.length ? new Set(q.candidatos) : null
  return snapshot.candidatos
    .filter((c) => !ids || ids.has(c.id))
    .map((c) => c.nome)
    .slice(0, 60)
}

function stateFor(qid, winnersIds, animate) {
  const v = useVote.getState()
  const list = revealQuesitos(v.snapshot)
  const i = list.findIndex((q) => q.id === qid)
  const { ranked, names } = quesitoInfo(qid)
  const winSet = new Set(winnersIds)
  const winners = winnersIds.map((id) => names[id])
  const votes = ranked.find((r) => r.id === winnersIds[0])?.votos ?? 0
  const podium = ranked.filter((r) => !winSet.has(r.id) && r.pos <= 3).slice(0, 2)
  return revealScreenState({
    quesito: list[i].nome,
    n: i + 1,
    total: list.length,
    winners,
    votes,
    podium: podium.map((r) => ({ pos: r.pos, nome: r.nome, votos: r.votos })),
    showVotes: v.options.showVotes,
    podiumOn: v.options.podium,
    split: winnersIds.length > 1,
    pool: poolNames(v.snapshot, qid),
    seconds: v.options.seconds,
    sound: v.options.sound && useStore.getState().options.sound !== false,
    confetti: useStore.getState().options.confetti,
    animate,
  })
}

/** Mostra de novo, sem animação, um quesito que já foi revelado (botão Voltar, F5 do telão). */
export function showRevealed(qid) {
  const done = useVote.getState().reveal.done[qid]
  if (!done || isScreenLocked()) return false
  if (!done.winners.length) return false
  detachTimer()
  showOnScreen(stateFor(qid, done.winners, false))
  return true
}

/**
 * Revela o vencedor de um quesito no telão. `via` diz como foi decidido:
 * 'voto' (sem empate), 'sorteio' ou 'dividir' (empate). Trava o telão até a animação acabar.
 */
export function revealQuesito(qid, via) {
  if (isScreenLocked()) return false
  const { top } = quesitoInfo(qid)
  if (!top.length) return false
  let winners = top.map((r) => r.id)
  if (via === 'sorteio') winners = pickN(winners, 1)
  const payload = stateFor(qid, winners, true)
  useVote.getState().markRevealed(qid, { winners, via })
  useScreenLock.getState().lock()
  detachTimer()
  showOnScreen(payload)
  setTimeout(() => {
    try {
      // Daqui em diante, um F5 no telão mostra o resultado pronto, sem repetir o suspense.
      if (getLastScreenState() === payload) rememberScreenState({ ...payload, animate: false })
    } finally {
      useScreenLock.getState().unlock()
    }
  }, payload.seconds * 1000 + 2500)
  return true
}

/** Dá o quesito como sem votos e segue em frente. */
export function skipQuesito(qid) {
  useVote.getState().markRevealed(qid, { winners: [], via: 'sem-votos' })
}

/** Lista de vencedores de todos os quesitos revelados, no formato da tela de vencedores. */
export function showSummary() {
  if (isScreenLocked()) return false
  const v = useVote.getState()
  const names = nameMap(v.snapshot)
  const items = []
  for (const q of revealQuesitos(v.snapshot)) {
    const d = v.reveal.done[q.id]
    if (!d?.winners.length) continue
    for (const id of d.winners) items.push({ prize: q.nome, label: names[id] })
  }
  detachTimer()
  showOnScreen({ view: 'winners', nonce: Date.now(), items })
  return true
}
