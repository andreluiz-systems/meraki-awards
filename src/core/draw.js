// Sorteio justo: usa a Web Crypto API e rejeição para evitar viés de módulo.

/** Inteiro uniforme em [0, max). */
export function randInt(max) {
  if (!Number.isInteger(max) || max <= 0) throw new Error('randInt: max inválido')
  const buf = new Uint32Array(1)
  const limit = Math.floor(0x100000000 / max) * max
  let x
  do {
    crypto.getRandomValues(buf)
    x = buf[0]
  } while (x >= limit)
  return x % max
}

/** Fisher-Yates. Não altera o array original. */
export function shuffle(list) {
  const a = [...list]
  for (let i = a.length - 1; i > 0; i--) {
    const j = randInt(i + 1)
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

/** Sorteia até `count` itens distintos da lista. */
export function pickN(list, count) {
  return shuffle(list).slice(0, Math.max(0, Math.min(count, list.length)))
}

/**
 * Sorteia números distintos em [min, max], ignorando os de `exclude`.
 * Retorna no máximo a quantidade de números ainda disponíveis.
 */
export function pickNumbers(min, max, count, exclude = new Set()) {
  if (!Number.isInteger(min) || !Number.isInteger(max) || max < min) return []
  const size = max - min + 1
  let excludedInRange = 0
  for (const n of exclude) if (n >= min && n <= max) excludedInRange++
  const available = size - excludedInRange
  const wanted = Math.min(count, available)
  if (wanted <= 0) return []

  // Faixa pequena: embaralha a lista de disponíveis. Faixa grande: sorteia e rejeita repetidos.
  if (size <= 5000) {
    const pool = []
    for (let n = min; n <= max; n++) if (!exclude.has(n)) pool.push(n)
    return pickN(pool, wanted)
  }
  const chosen = new Set()
  while (chosen.size < wanted) {
    const n = min + randInt(size)
    if (!exclude.has(n)) chosen.add(n)
  }
  return [...chosen]
}

/**
 * Divide nomes em equipes de tamanhos o mais parecidos possível.
 * mode 'count': value = número de equipes. mode 'size': value = pessoas por equipe.
 */
export function makeTeams(names, mode, value) {
  const people = shuffle(names)
  if (people.length === 0 || !Number.isInteger(value) || value < 1) return []
  const teamCount = mode === 'size' ? Math.ceil(people.length / value) : Math.min(value, people.length)
  const teams = Array.from({ length: teamCount }, (_, i) => ({ name: `Equipe ${i + 1}`, members: [] }))
  people.forEach((person, i) => teams[i % teamCount].members.push(person))
  return teams
}

/** Separa nomes colados em texto: uma linha por nome, ou separados por vírgula ou ponto e vírgula. */
export function parseNames(text) {
  return text
    .split(/[\n\r,;]+/)
    .map((s) => s.trim())
    .filter(Boolean)
}

/** Lê um CSV simples e devolve a primeira coluna de cada linha (ignora cabeçalho comum). */
export function parseCsvFirstColumn(text) {
  const rows = text
    .split(/\r?\n/)
    .map((line) => line.split(/[;,\t]/)[0].replace(/^"|"$/g, '').trim())
    .filter(Boolean)
  if (rows.length && /^(nome|name|convidado|participante)s?$/i.test(rows[0])) rows.shift()
  return rows
}
