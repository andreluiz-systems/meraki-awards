import { useEffect, useState } from 'react'
import { EVENT_NAME } from '../config.js'
import { getLastScreenState, listen, openScreenWindow, sendRaw, showOnScreen } from '../core/channel.js'
import { useTimer } from '../core/timer.js'
import { useScreenLock } from '../core/screenLock.js'
import { setTimerOnScreen, startTimerSync } from '../core/timerSync.js'
import BingoView from './BingoView.jsx'
import DrawView from './DrawView.jsx'
import GuestsView from './GuestsView.jsx'
import PrizesView from './PrizesView.jsx'
import HistoryView from './HistoryView.jsx'
import TimerView from './TimerView.jsx'
import VoteView from './VoteView.jsx'
import { pollCounts } from '../core/voteActions.js'
import SettingsView from './SettingsView.jsx'

const NAV = [
  { id: 'draw', label: 'Sorteio', View: DrawView },
  { id: 'bingo', label: 'Bingo', View: BingoView },
  { id: 'vote', label: 'Votação', View: VoteView },
  { id: 'guests', label: 'Convidados', View: GuestsView },
  { id: 'prizes', label: 'Prêmios', View: PrizesView },
  { id: 'history', label: 'Histórico', View: HistoryView },
  { id: 'timer', label: 'Cronômetro', View: TimerView },
  { id: 'settings', label: 'Configurações', View: SettingsView },
]

export default function Panel() {
  const [tab, setTab] = useState('draw')
  const [screenAlive, setScreenAlive] = useState(false)
  const locked = useScreenLock((s) => s.locked)

  // Telão: responde ao "HELLO" reenviando o último estado e acompanha o "ALIVE".
  useEffect(() => {
    let lastAlive = 0
    const off = listen((msg) => {
      if (msg?.type === 'HELLO') {
        showOnScreen(getLastScreenState())
        lastAlive = Date.now()
        setScreenAlive(true)
      }
      if (msg?.type === 'ALIVE') {
        lastAlive = Date.now()
        setScreenAlive(true)
      }
    })
    const check = setInterval(() => setScreenAlive(Date.now() - lastAlive < 5000), 1500)
    sendRaw({ type: 'PANEL_READY' })
    return () => {
      off()
      clearInterval(check)
    }
  }, [])

  // O cronômetro roda aqui, no topo, para não parar quando o operador troca de aba.
  const tick = useTimer((s) => s.tick)
  useEffect(() => {
    const id = setInterval(tick, 250)
    const stopSync = startTimerSync()
    return () => {
      clearInterval(id)
      stopSync()
    }
  }, [tick])

  // Placar da votação: consulta o banco a cada 3 s enquanto ela está aberta (mesmo em outra aba do painel).
  useEffect(() => {
    pollCounts()
    const id = setInterval(pollCounts, 3000)
    return () => clearInterval(id)
  }, [])

  const Active = NAV.find((n) => n.id === tab).View

  return (
    <div className="panel">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-name">{EVENT_NAME.toUpperCase()}</div>
          <div className="brand-sub">Painel do operador</div>
        </div>
        <nav className="nav" aria-label="Seções">
          {NAV.map((n) => (
            <button
              key={n.id}
              className={`nav-item ${tab === n.id ? 'active' : ''}`}
              aria-current={tab === n.id ? 'page' : undefined}
              onClick={() => setTab(n.id)}
            >
              <span className="nav-dot" />
              {n.label}
            </button>
          ))}
        </nav>
        <div className="sidebar-foot">
          <button className="btn outline block" onClick={openScreenWindow}>
            Abrir telão
          </button>
          <button
            className="btn ghost block"
            disabled={locked}
            title={locked ? 'Aguarde a animação do sorteio terminar' : undefined}
            onClick={() => {
              setTimerOnScreen(false)
            }}
          >
            Mostrar tela de espera
          </button>
          <div className={`status ${screenAlive ? 'on' : ''}`}>
            <span className="status-dot" />
            {screenAlive ? 'Telão conectado' : 'Telão desconectado'}
          </div>
        </div>
      </aside>
      <main className="content">
        <Active goTo={setTab} />
      </main>
    </div>
  )
}
