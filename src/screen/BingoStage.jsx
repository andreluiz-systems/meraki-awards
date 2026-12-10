import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { bingoLetter } from '../core/bingo.js'
import { bell, rumble } from '../core/sound.js'
import BingoBoard from '../shared/BingoBoard.jsx'
import BingoGlobe from './BingoGlobe.jsx'

function Ball({ n, letter = '', small = false }) {
  return (
    <div className={`bingo-ball ${small ? 'small' : ''}`}>
      <div className="bingo-ball-face">
        {letter && <span className="bingo-ball-letter">{letter}</span>}
        <span className="bingo-ball-num">{n}</span>
      </div>
    </div>
  )
}

/**
 * Tela do bingo no telão.
 * Fases: 'tumble' (globo girando) -> 'reveal' (a bola sai) -> 'rest' (bola grande parada).
 * Se o estado chega com animate falso (telão recarregado, "mostrar quadro", desfazer), vai direto para 'rest'.
 * O pai usa key={nonce}, então cada bola nova começa uma animação nova.
 */
export default function BingoStage({ state }) {
  const { max, called = [], number, animate, sound, letters, seconds = 4 } = state
  const [phase, setPhase] = useState(animate && number != null ? 'tumble' : 'rest')
  const globeRef = useRef(null)
  const ballRef = useRef(null)
  const ringRef = useRef(null)

  // Globo girando por `seconds`, depois a bola sai.
  useEffect(() => {
    if (phase !== 'tumble') return
    if (sound) rumble(seconds)
    const t = setTimeout(() => setPhase('reveal'), seconds * 1000)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // A bola sobe do globo, cresce e um anel dourado se abre.
  useLayoutEffect(() => {
    if (phase !== 'reveal') return
    if (sound) bell()
    const tl = gsap.timeline({ onComplete: () => setPhase('rest') })
    tl.to(globeRef.current, { opacity: 0, scale: 0.86, duration: 0.7, ease: 'power2.in' }, 0)
      .fromTo(
        ballRef.current,
        { scale: 0.15, yPercent: 14, rotation: -50, opacity: 0 },
        { scale: 1, yPercent: 0, rotation: 0, opacity: 1, duration: 1.2, ease: 'back.out(1.6)' },
        0.1,
      )
      .fromTo(ringRef.current, { scale: 0.7, opacity: 0.8 }, { scale: 2.3, opacity: 0, duration: 1.3, ease: 'power2.out' }, 0.55)
    return () => tl.kill()
  }, [phase, sound])

  const last = number ?? (called.length ? called[called.length - 1] : null)
  const showGlobe = phase !== 'rest' || last == null
  const showBall = last != null && phase !== 'tumble'
  // No quadro, a bola nova só acende quando ela aparece.
  const boardCalled = phase === 'tumble' ? called.filter((n) => n !== number) : called
  const previous = called.slice(0, -1).slice(-5).reverse()
  const withLetters = letters && max === 75

  let caption = 'Aguardando a primeira bola'
  if (phase === 'tumble') caption = 'Sorteando a bola'
  else if (last != null) caption = `Bola ${called.length} de ${max}`

  return (
    <div className="bingo">
      <div className="bingo-stage">
        <div className="bingo-art">
          {showGlobe && (
            <div className="bingo-globe-wrap" ref={globeRef}>
              <div className="bingo-globe">
                <BingoGlobe running={phase === 'tumble'} max={max} />
              </div>
              <div className="bingo-globe-base" />
            </div>
          )}
          <div className="bingo-ring" ref={ringRef} />
          {showBall && (
            <div className="bingo-ball-wrap" ref={ballRef}>
              <Ball n={last} letter={withLetters ? bingoLetter(last, max) : ''} />
            </div>
          )}
        </div>
        <div className={`bingo-caption ${phase === 'tumble' ? 'pulse' : ''}`}>{caption}</div>
        <div className="bingo-previous" aria-label="Últimas bolas">
          {previous.map((n) => (
            <Ball key={n} n={n} letter={withLetters ? bingoLetter(n, max) : ''} small />
          ))}
        </div>
      </div>

      <div className="bingo-side">
        <div className="eyebrow">BOLAS SORTEADAS</div>
        <BingoBoard max={max} called={boardCalled} highlight={animate ? number : null} letters={withLetters} />
      </div>
    </div>
  )
}
