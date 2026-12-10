// Regras da votação: ranking, empate e os estados que o telão recebe. Sem rede e sem React.

/** Endereço que o QR Code abre: o endereço do site mais #/votar. Devolve '' se o endereço for inválido. */
export function voteLink(publicUrl) {
  const raw = String(publicUrl ?? '').trim()
  if (!raw) return ''
  try {
    const u = new URL(/^https?:\/\//i.test(raw) ? raw : `https://${raw}`)
    u.hash = '#/votar'
    return u.toString()
  } catch {
    return ''
  }
}

/** Ordena os candidatos de um quesito. `counts` = { idDoCandidato: votos }. Posição no estilo 1, 2, 2, 4. */
export function rank(counts, names) {
  const rows = Object.entries(counts ?? {})
    .map(([id, votos]) => ({ id, nome: names[id] ?? '?', votos: Number(votos) }))
    .filter((r) => r.votos > 0)
    .sort((a, b) => b.votos - a.votos || a.nome.localeCompare(b.nome, 'pt-BR'))
  return rows.map((r) => ({ ...r, pos: 1 + rows.filter((o) => o.votos > r.votos).length }))
}

/** Quem está em 1º lugar (mais de um = empate). */
export const topGroup = (ranked) => ranked.filter((r) => r.pos === 1)

/** Votos do quesito, usando o desempate mais recente quando existir. */
export function effectiveCounts(results, desempates, qid) {
  const id = desempates?.[qid] ?? qid
  return results?.por_quesito?.[id] ?? {}
}

/** Mapa id -> nome a partir da configuração enviada ao banco. */
export const nameMap = (snapshot) => Object.fromEntries((snapshot?.candidatos ?? []).map((c) => [c.id, c.nome]))

/** Quesitos que aparecem na revelação (os de desempate não entram, eles só decidem o original). */
export const revealQuesitos = (snapshot) => (snapshot?.quesitos ?? []).filter((q) => !q.desempateDe)

/** Estado do telão para o QR Code. */
export function qrScreenState({ nonce, url, total, quesitos }) {
  return { view: 'vote-qr', nonce, url, total, quesitos }
}

/** Estado do telão para a revelação de um quesito. `animate` só é verdadeiro na primeira exibição. */
export function revealScreenState({ quesito, n, total, winners, podium, votes, showVotes, podiumOn, split, pool, seconds, sound, confetti, animate }) {
  return {
    view: 'vote-reveal',
    nonce: Date.now(),
    startedAt: Date.now(),
    animate,
    quesito,
    n,
    total,
    winners, // nomes
    votes, // votos do vencedor
    podium: podiumOn ? podium : [],
    showVotes,
    split, // vários vencedores (título dividido)
    pool,
    seconds,
    sound,
    confetti,
  }
}
