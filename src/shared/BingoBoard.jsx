import { bingoLetter, boardColumns } from '../core/bingo.js'

/**
 * Quadro com todos os números. Os já chamados ficam dourados.
 * Usado no telão e no painel (o tamanho vem do CSS de cada lugar).
 */
export default function BingoBoard({ max, called, highlight = null, letters = false, className = '' }) {
  const cols = boardColumns(max)
  const rows = max / cols
  const done = new Set(called)
  const withLetters = letters && max === 75

  return (
    <div
      className={`board ${withLetters ? 'with-letters' : ''} ${className}`}
      style={{ '--bcols': cols }}
      role="img"
      aria-label={`Quadro do bingo: ${called.length} de ${max} bolas sorteadas`}
    >
      {Array.from({ length: rows }, (_, r) => (
        <div className="board-row" key={r}>
          {withLetters && <span className="board-letter">{bingoLetter(r * cols + 1, max)}</span>}
          {Array.from({ length: cols }, (_, c) => {
            const n = r * cols + c + 1
            return (
              <span key={n} className={`board-cell ${done.has(n) ? 'on' : ''} ${n === highlight ? 'new' : ''}`}>
                {n}
              </span>
            )
          })}
        </div>
      ))}
    </div>
  )
}
