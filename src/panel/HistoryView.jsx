import { showOnScreen } from '../core/channel.js'
import { download, fileStamp, winnersToCsv, winnersToTxt } from '../core/export.js'
import { isScreenLocked, useScreenLock } from '../core/screenLock.js'
import { useStore } from '../core/store.js'
import { detachTimer } from '../core/timerSync.js'
import { Card, ScreenLockNotice } from './ui.jsx'

const KIND = { name: 'Nome', number: 'Número', team: 'Equipe' }

export default function HistoryView() {
  const { winners, removeWinner, clearWinners } = useStore()
  const locked = useScreenLock((s) => s.locked)

  function showOnTv() {
    if (isScreenLocked()) return
    detachTimer()
    showOnScreen({
      view: 'winners',
      items: winners.map((w) => ({ kind: w.kind, prize: w.prize, label: w.label })),
    })
  }

  function onClear() {
    if (window.confirm('Apagar todo o histórico? Todos voltam a poder ser sorteados.')) clearWinners()
  }

  return (
    <>
      <header className="view-head">
        <div>
          <h1>Histórico</h1>
          <p>{winners.length} resultado(s) registrado(s)</p>
        </div>
        <div className="actions">
          <button className="btn outline" onClick={showOnTv} disabled={!winners.length || locked}>
            Mostrar no telão
          </button>
          <button
            className="btn ghost"
            onClick={() => download(`meraki-vencedores-${fileStamp()}.txt`, winnersToTxt(winners))}
            disabled={!winners.length}
          >
            Exportar TXT
          </button>
          <button
            className="btn ghost"
            onClick={() => download(`meraki-vencedores-${fileStamp()}.csv`, winnersToCsv(winners), 'text/csv')}
            disabled={!winners.length}
          >
            Exportar CSV
          </button>
          <button className="btn ghost danger" onClick={onClear} disabled={!winners.length}>
            Limpar
          </button>
        </div>
      </header>

      <ScreenLockNotice />

      <Card className="grow">
        {winners.length === 0 ? (
          <p className="muted">Nenhum sorteio registrado ainda.</p>
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>#</th>
                <th>Tipo</th>
                <th>Prêmio</th>
                <th>Resultado</th>
                <th>Hora</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {winners.map((w, i) => (
                <tr key={w.id}>
                  <td>{i + 1}</td>
                  <td>{KIND[w.kind]}</td>
                  <td>{w.prize || '-'}</td>
                  <td>{w.label}</td>
                  <td>{new Date(w.at).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}</td>
                  <td>
                    <button className="icon-btn" onClick={() => removeWinner(w.id)} aria-label="Remover do histórico">
                      ×
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>
    </>
  )
}
