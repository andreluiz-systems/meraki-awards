import { useRef, useState } from 'react'
import { download, fileStamp } from '../core/export.js'
import { useStore } from '../core/store.js'
import { Card, Notice } from './ui.jsx'

export default function SettingsView() {
  const { exportAll, importAll, resetAll, guests, prizes, winners } = useStore()
  const fileRef = useRef(null)
  const [msg, setMsg] = useState(null)

  async function onImport(e) {
    const file = e.target.files?.[0]
    if (!file) return
    try {
      importAll(await file.text())
      setMsg({ kind: 'info', text: 'Backup restaurado.' })
    } catch (err) {
      setMsg({ kind: 'error', text: err.message || 'Não foi possível ler o arquivo.' })
    }
    e.target.value = ''
  }

  function onReset() {
    if (window.confirm('Apagar convidados, prêmios e histórico? Faça um backup antes se precisar.')) resetAll()
  }

  return (
    <>
      <header className="view-head">
        <div>
          <h1>Configurações</h1>
          <p>Backup e dados do sistema</p>
        </div>
      </header>

      <div className="two-col">
        <Card title="Backup" className="grow">
          <p className="muted">
            Tudo fica salvo neste navegador. Se alguém limpar os dados do navegador, a lista e o histórico somem.
            Baixe um backup antes do evento e outro no fim da noite.
          </p>
          <ul className="facts">
            <li>{guests.length} convidados</li>
            <li>{prizes.length} prêmios</li>
            <li>{winners.length} resultados no histórico</li>
          </ul>
          <div className="row">
            <button className="btn solid" onClick={() => download(`meraki-backup-${fileStamp()}.json`, exportAll(), 'application/json')}>
              Baixar backup
            </button>
            <button className="btn ghost" onClick={() => fileRef.current?.click()}>
              Restaurar backup
            </button>
            <input ref={fileRef} type="file" accept=".json,application/json" hidden onChange={onImport} />
          </div>
          <Notice kind={msg?.kind}>{msg?.text}</Notice>
        </Card>

        <Card title="Zona de risco" className="side-fixed">
          <p className="muted">Apaga tudo e deixa o sistema como novo.</p>
          <button className="btn ghost danger" onClick={onReset}>
            Apagar todos os dados
          </button>
        </Card>
      </div>
    </>
  )
}
