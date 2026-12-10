import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { EVENT_NAME, EVENT_TAGLINE, WELCOME } from '../config.js'
import { listen, sendRaw } from '../core/channel.js'
import { createConfetti } from '../core/confetti.js'
import { alarm, audioReady, fanfare, secondTick, tick, unlockAudio } from '../core/sound.js'
import { formatTime } from '../core/timer.js'
import BingoStage from './BingoStage.jsx'
import { VoteQrStage, VoteRevealStage } from './VoteStages.jsx'
import { fitTeams } from './fitTeams.js'

export default function Screen() {
  const [state, setState] = useState({ view: 'idle' })
  const [audioOn, setAudioOn] = useState(false)
  const canvasRef = useRef(null)
  const confettiRef = useRef(null)

  useEffect(() => {
    document.title = `${EVENT_NAME} | Telão`
    const off = listen((msg) => {
      if (msg?.type === 'SCREEN') setState(msg.state)
      if (msg?.type === 'PANEL_READY') sendRaw({ type: 'HELLO' })
    })
    sendRaw({ type: 'HELLO' })
    const beat = setInterval(() => sendRaw({ type: 'ALIVE' }), 2000)
    return () => {
      off()
      clearInterval(beat)
    }
  }, [])

  useEffect(() => {
    confettiRef.current = createConfetti(canvasRef.current)
    return () => confettiRef.current?.destroy()
  }, [])

  const burst = useCallback(() => confettiRef.current?.burst(), [])

  // O navegador só libera som e tela cheia depois de um clique nesta janela.
  function activate() {
    setAudioOn(unlockAudio())
    if (!document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => {})
  }

  return (
    <div className="screen" onClick={activate}>
      <div className="screen-glow" />
      <div className="screen-frame outer" />
      <div className="screen-frame inner" />
      <canvas ref={canvasRef} className="confetti" />

      <header className="screen-title">{EVENT_NAME.toUpperCase()}</header>

      <main className="screen-main">
        {state.view === 'idle' && <Idle />}
        {state.view === 'draw' && <DrawStage key={state.nonce} state={state} burst={burst} />}
        {state.view === 'bingo' && <BingoStage key={state.nonce} state={state} />}
        {state.view === 'vote-qr' && <VoteQrStage state={state} />}
        {state.view === 'vote-reveal' && <VoteRevealStage key={state.nonce} state={state} burst={burst} />}
        {state.view === 'timer' && <TimerStage state={state} />}
        {state.view === 'winners' && <WinnersStage state={state} />}
      </main>

      {!audioOn && !audioReady() && <div className="screen-hint">Clique na tela para ativar o som e a tela cheia</div>}
    </div>
  )
}

function Idle() {
  return (
    <div className="idle">
      <div className="eyebrow">{WELCOME.toUpperCase()}</div>
      <h1 className="idle-name">{EVENT_NAME}</h1>
      <Ornament />
      <p className="idle-tagline">{EVENT_TAGLINE}</p>
    </div>
  )
}

function Ornament() {
  return (
    <div className="ornament" aria-hidden="true">
      <span />
      <i />
      <span />
    </div>
  )
}

const KIND_LABEL = { name: 'Sorteio de nomes', number: 'Sorteio de números', team: 'Formação de equipes' }

function DrawStage({ state, burst }) {
  const { kind, prize, seconds, sound, confetti, startedAt, animate, items = [], teams = [], pool = [], min = 1, max = 100 } = state

  // Se o telão foi recarregado (F5) ou aberto depois, o sorteio pode já ter acontecido.
  // Nesse caso mostra o resultado direto, sem repetir o suspense, o som e o confete.
  // Se o recarregamento foi no meio do suspense, só roda o tempo que ainda falta.
  const [elapsed] = useState(() => (startedAt ? (Date.now() - startedAt) / 1000 : 0))
  const [replay] = useState(() => animate === false || elapsed >= seconds)

  const [phase, setPhase] = useState(replay ? 'reveal' : 'roll')
  const [shown, setShown] = useState('')
  const revealRef = useRef(null)

  // Fase 1: nomes ou números passando, cada vez mais devagar, até acabar o tempo.
  useEffect(() => {
    if (replay) return
    let cancelled = false
    let timer = 0
    const start = performance.now()
    const total = Math.max(0.3, seconds - elapsed) * 1000
    const names = pool.length ? pool : items.length ? items : ['...']
    const random = () =>
      kind === 'number' ? String(min + Math.floor(Math.random() * (max - min + 1))) : names[Math.floor(Math.random() * names.length)]

    function step() {
      if (cancelled) return
      const t = (performance.now() - start) / total
      if (t >= 1) {
        setPhase('reveal')
        if (sound) fanfare()
        if (confetti) burst()
        return
      }
      setShown(random())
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

  // Fase 2: entrada dos vencedores com GSAP.
  useLayoutEffect(() => {
    if (phase !== 'reveal' || !revealRef.current) return
    const ctx = gsap.context(() => {
      gsap.from('.reveal-item', {
        opacity: 0,
        y: 36,
        scale: 0.92,
        duration: 0.9,
        ease: 'power3.out',
        stagger: 0.28,
      })
      gsap.from('.reveal-congrats', { opacity: 0, y: 12, duration: 0.8, delay: 0.6 + items.length * 0.1 })
    }, revealRef)
    return () => ctx.revert()
  }, [phase, items.length])

  const heading = prize || KIND_LABEL[kind]

  return (
    <div className={`draw ${kind === 'team' ? 'is-teams' : ''}`}>
      <div className="eyebrow">{prize ? 'PRÊMIO' : 'SORTEIO'}</div>
      <h2 className="draw-prize">{heading}</h2>
      <Ornament />

      {phase === 'roll' ? (
        <div className="roll">
          <div className="roll-slot">{shown}</div>
          <div className="roll-label">{kind === 'team' ? 'Formando as equipes' : 'Sorteando'}</div>
        </div>
      ) : (
        <div className="reveal" ref={revealRef}>
          {kind === 'team' ? (
            <TeamsGrid teams={teams} />
          ) : (
            <div className={`winners ${items.length > 1 ? 'multi' : ''} ${items.length > 4 ? 'many' : ''}`}>
              {items.map((w, i) => (
                <div key={`${w}-${i}`} className={`winner reveal-item ${kind === 'number' ? 'is-number' : ''}`}>
                  {w}
                </div>
              ))}
            </div>
          )}
          <div className="reveal-congrats">Parabéns!</div>
        </div>
      )}
    </div>
  )
}

// Quadro de equipes que se ajusta sozinho ao tamanho do telão (ver fitTeams.js).
// O ajuste roda no layout effect do filho, antes da animação GSAP do pai começar.
function TeamsGrid({ teams }) {
  const ref = useRef(null)

  useLayoutEffect(() => {
    const box = ref.current
    const fit = () => fitTeams(box)
    fit()
    window.addEventListener('resize', fit)
    // Se a fonte ainda estiver carregando, mede de novo quando terminar.
    if (document.fonts && document.fonts.status !== 'loaded') document.fonts.ready.then(fit)
    return () => window.removeEventListener('resize', fit)
  }, [teams])

  return (
    <div className="teams" ref={ref}>
      {teams.map((t) => (
        <div key={t.name} className="team reveal-item">
          <div className="team-name">{t.name}</div>
          <ul>
            {t.members.map((m, i) => (
              <li key={`${m}-${i}`}>{m}</li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  )
}

function TimerStage({ state }) {
  const { remaining, total, running, finished, label, sound } = state

  useEffect(() => {
    if (sound && running && remaining > 0 && remaining <= 10) secondTick()
  }, [remaining, running, sound])

  useEffect(() => {
    if (finished && sound) alarm()
  }, [finished, sound])

  const pct = total > 0 ? Math.max(0, Math.min(100, (remaining / total) * 100)) : 0
  const urgent = running && remaining <= 10 && remaining > 0

  return (
    <div className="timer-stage">
      {label && <div className="eyebrow">{label.toUpperCase()}</div>}
      <div className={`timer-digits ${urgent ? 'urgent' : ''} ${finished ? 'finished' : ''}`}>{formatTime(remaining)}</div>
      <div className="timer-bar" aria-hidden="true">
        <div style={{ width: `${pct}%` }} />
      </div>
      <div className="timer-note">{finished ? 'Tempo esgotado' : running ? ' ' : 'Em pausa'}</div>
    </div>
  )
}

function WinnersStage({ state }) {
  const ref = useRef(null)
  const groups = []
  for (const it of state.items ?? []) {
    const key = it.prize || 'Sem prêmio definido'
    let g = groups.find((x) => x.key === key)
    if (!g) groups.push((g = { key, rows: [] }))
    g.rows.push(it.label)
  }

  useLayoutEffect(() => {
    const ctx = gsap.context(() => {
      gsap.from('.wg', { opacity: 0, y: 20, duration: 0.6, stagger: 0.12, ease: 'power2.out' })
    }, ref)
    return () => ctx.revert()
  }, [])

  return (
    <div className="winners-stage" ref={ref}>
      <div className="eyebrow">VENCEDORES DA NOITE</div>
      <Ornament />
      <div className={`wg-grid ${groups.length > 4 ? 'dense' : ''}`}>
        {groups.map((g) => (
          <div key={g.key} className="wg">
            <div className="wg-prize">{g.key}</div>
            <ul>
              {g.rows.map((r, i) => (
                <li key={i}>{r}</li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </div>
  )
}
