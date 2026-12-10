import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import QRCode from 'qrcode'
import { fanfare, tick } from '../core/sound.js'

function Ornament() {
  return (
    <div className="ornament" aria-hidden="true">
      <span />
      <i />
      <span />
    </div>
  )
}

/** QR Code da votação, gerado aqui mesmo (não usa internet). */
export function VoteQrStage({ state }) {
  const { url, total = 0, quesitos = 0 } = state
  const [src, setSrc] = useState('')

  useEffect(() => {
    let alive = true
    QRCode.toDataURL(url, { margin: 1, width: 720, errorCorrectionLevel: 'M', color: { dark: '#0d0d0f', light: '#fff4de' } })
      .then((data) => alive && setSrc(data))
      .catch(() => alive && setSrc(''))
    return () => {
      alive = false
    }
  }, [url])

  return (
    <div className="vs-qr">
      <div className="vs-qr-text">
        <div className="eyebrow">VOTAÇÃO</div>
        <h2 className="vs-qr-title">Hora de votar</h2>
        <p className="vs-qr-sub">
          Abra a câmera do celular e aponte para o QR Code.{' '}
          {quesitos > 1 ? `São ${quesitos} quesitos, com um voto em cada.` : 'Um voto por pessoa.'}
        </p>
        <Ornament />
        <div className="vs-qr-count">
          <b>{total}</b>
          <span>{total === 1 ? 'voto recebido' : 'votos recebidos'}</span>
        </div>
      </div>
      <div className="vs-qr-box">
        {src ? <img src={src} alt="QR Code para votar" /> : <div className="vs-qr-wait" />}
        <div className="vs-qr-cap">APONTE A CÂMERA</div>
      </div>
    </div>
  )
}

/** Revelação do vencedor de um quesito: suspense com os nomes passando e depois o resultado. */
export function VoteRevealStage({ state, burst }) {
  const { quesito, n, total, winners = [], votes = 0, podium = [], showVotes, split, pool = [], seconds, sound, confetti, startedAt, animate } = state

  // Telão recarregado (F5) ou aberto depois: mostra o resultado direto, sem repetir suspense, som e confete.
  const [elapsed] = useState(() => (startedAt ? (Date.now() - startedAt) / 1000 : 0))
  const [replay] = useState(() => animate === false || elapsed >= seconds)
  const [phase, setPhase] = useState(replay ? 'reveal' : 'roll')
  const [shown, setShown] = useState('')
  const ref = useRef(null)

  useEffect(() => {
    if (replay) return
    let cancelled = false
    let timer = 0
    const start = performance.now()
    const totalMs = Math.max(0.3, seconds - elapsed) * 1000
    const names = pool.length ? pool : ['...']
    function step() {
      if (cancelled) return
      const t = (performance.now() - start) / totalMs
      if (t >= 1) {
        setPhase('reveal')
        if (sound) fanfare()
        if (confetti) burst()
        return
      }
      setShown(names[Math.floor(Math.random() * names.length)])
      if (sound) tick()
      timer = setTimeout(step, 45 + 420 * t * t * t)
    }
    step()
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useLayoutEffect(() => {
    if (phase !== 'reveal' || !ref.current) return
    const ctx = gsap.context(() => {
      gsap.from('.vs-win', { opacity: 0, y: 36, scale: 0.92, duration: 0.9, ease: 'power3.out', stagger: 0.25 })
      gsap.from('.vs-pod', { opacity: 0, y: 18, duration: 0.7, delay: 0.7, stagger: 0.18 })
      gsap.from('.vs-cong', { opacity: 0, y: 12, duration: 0.8, delay: 0.5 + winners.length * 0.15 })
    }, ref)
    return () => ctx.revert()
  }, [phase, winners.length])

  return (
    <div className="draw vs-reveal">
      <div className="eyebrow">{`QUESITO ${n} DE ${total}`}</div>
      <h2 className="draw-prize">{quesito}</h2>
      <Ornament />
      {phase === 'roll' ? (
        <div className="roll">
          <div className="roll-slot">{shown}</div>
          <div className="roll-label">Apurando os votos</div>
        </div>
      ) : (
        <div className="reveal" ref={ref}>
          {split && <div className="vs-split">EMPATE: O TÍTULO É DIVIDIDO</div>}
          <div className={`winners ${split ? 'multi' : ''}`}>
            {winners.map((w, i) => (
              <div key={`${w}-${i}`} className="winner vs-win">
                {w}
              </div>
            ))}
          </div>
          {showVotes && <div className="vs-votes">{votes === 1 ? '1 voto' : `${votes} votos`}</div>}
          {podium.length > 0 && (
            <div className="vs-podium">
              {podium.map((p) => (
                <div key={p.nome} className="vs-pod">
                  <span className="vs-pos">{p.pos}º</span>
                  <span className="vs-pname">
                    {p.nome}
                    {showVotes && <small>{p.votos === 1 ? '1 voto' : `${p.votos} votos`}</small>}
                  </span>
                </div>
              ))}
            </div>
          )}
          <div className="reveal-congrats vs-cong">Parabéns!</div>
        </div>
      )}
    </div>
  )
}
