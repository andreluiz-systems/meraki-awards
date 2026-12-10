import { useState } from 'react'
import { isScreenLocked, useScreenLock } from '../core/screenLock.js'
import { formatTime, useTimer } from '../core/timer.js'
import { setTimerOnScreen } from '../core/timerSync.js'
import { Card, Field, ScreenLockNotice } from './ui.jsx'

const PRESETS = [
  { label: '1 min', s: 60 },
  { label: '3 min', s: 180 },
  { label: '5 min', s: 300 },
  { label: '10 min', s: 600 },
  { label: '15 min', s: 900 },
]

export default function TimerView() {
  const t = useTimer()
  const locked = useScreenLock((s) => s.locked)
  const [mins, setMins] = useState(Math.floor(t.total / 60))
  const [secs, setSecs] = useState(t.total % 60)

  // Os campos sempre mostram o tempo configurado (muda com os atalhos e com + ou − 30 s).
  const [seenTotal, setSeenTotal] = useState(t.total)
  if (seenTotal !== t.total) {
    setSeenTotal(t.total)
    setMins(Math.floor(t.total / 60))
    setSecs(t.total % 60)
  }

  function applyFields() {
    const total = Math.max(1, (parseInt(mins, 10) || 0) * 60 + (parseInt(secs, 10) || 0))
    // Só reconfigura se o valor mudou. Clicar no campo e sair sem mexer não pode zerar o cronômetro.
    if (total !== t.total) t.configure(total)
    setMins(Math.floor(total / 60))
    setSecs(total % 60)
  }

  function start() {
    if (isScreenLocked()) return
    setTimerOnScreen(true)
    t.start()
  }

  return (
    <>
      <header className="view-head">
        <div>
          <h1>Cronômetro</h1>
          <p>Contagem regressiva em tela cheia no telão</p>
        </div>
        <div className="actions">
          <button className="btn outline" onClick={() => setTimerOnScreen(true)} disabled={locked}>
            Mostrar no telão
          </button>
          <button className="btn ghost" onClick={() => setTimerOnScreen(false)} disabled={locked}>
            Voltar para a espera
          </button>
        </div>
      </header>

      <ScreenLockNotice />

      <div className="two-col">
        <Card title="Tempo" className="grow">
          <div className={`timer-readout ${t.finished ? 'finished' : ''} ${t.running && t.remaining <= 10 ? 'urgent' : ''}`}>
            {formatTime(t.remaining)}
          </div>
          <div className="row">
            <button className="btn solid grow" onClick={start} disabled={t.running || locked}>
              {t.remaining < t.total && !t.finished && t.remaining > 0 ? 'Continuar' : 'Iniciar'}
            </button>
            <button className="btn ghost grow" onClick={t.pause} disabled={!t.running}>
              Pausar
            </button>
            <button className="btn ghost grow" onClick={t.reset}>
              Zerar
            </button>
          </div>
          <div className="row">
            <button className="btn ghost grow" onClick={() => t.addSeconds(-30)}>
              − 30 s
            </button>
            <button className="btn ghost grow" onClick={() => t.addSeconds(30)}>
              + 30 s
            </button>
          </div>
        </Card>

        <Card title="Ajustar" className="side-fixed">
          <div className="presets">
            {PRESETS.map((p) => (
              <button key={p.s} className="chip" onClick={() => t.configure(p.s)} disabled={t.running}>
                {p.label}
              </button>
            ))}
          </div>
          <div className="row">
            <Field label="Minutos">
              <input
                type="number"
                min="0"
                value={mins}
                disabled={t.running}
                onChange={(e) => setMins(e.target.value)}
                onBlur={applyFields}
              />
            </Field>
            <Field label="Segundos">
              <input
                type="number"
                min="0"
                max="59"
                value={secs}
                disabled={t.running}
                onChange={(e) => setSecs(e.target.value)}
                onBlur={applyFields}
              />
            </Field>
          </div>
          {t.running && <p className="muted">Pause o cronômetro para mudar o tempo.</p>}
          <Field label="Texto no telão" hint="Opcional. Ex.: Intervalo, Próxima atração">
            <input value={t.label} onChange={(e) => t.setLabel(e.target.value)} placeholder="Sem texto" />
          </Field>
        </Card>
      </div>
    </>
  )
}
