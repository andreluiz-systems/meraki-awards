// Regras e utilidades do bingo. A bola é sorteada com a mesma Web Crypto do resto do sistema.
import { pickNumbers } from './draw.js'

export const BINGO_SIZES = [75, 90]
const LETTERS = ['B', 'I', 'N', 'G', 'O']

/** Letra da bola no bingo de 75 (B 1-15, I 16-30, N 31-45, G 46-60, O 61-75). No de 90 não há letra. */
export function bingoLetter(n, max) {
  if (max !== 75) return ''
  return LETTERS[Math.min(4, Math.floor((n - 1) / 15))]
}

/** Sorteia uma bola que ainda não saiu. Devolve null quando todas já foram chamadas. */
export function pickBall(max, called) {
  const [n] = pickNumbers(1, max, 1, new Set(called))
  return n ?? null
}

/** Quadro padrão: 15 colunas no bingo de 75 (5 linhas) e 10 colunas no de 90 (9 linhas). */
export const boardColumns = (max) => (max === 75 ? 15 : 10)

/** Estado que o telão recebe. `animate` só é verdadeiro no sorteio de uma bola nova. */
export function bingoScreenState(st, { animate = false, number } = {}) {
  const { max, called, letters, seconds } = st.bingo
  return {
    view: 'bingo',
    nonce: Date.now(),
    max,
    called: [...called],
    number: number ?? called[called.length - 1] ?? null,
    animate,
    seconds,
    sound: st.options.sound,
    letters: max === 75 && letters,
  }
}
