import { useState } from 'react'
import { useStore } from '../core/store.js'
import { Card } from './ui.jsx'

export default function PrizesView() {
  const { prizes, addPrize, removePrize, movePrize } = useStore()
  const [name, setName] = useState('')

  function submit(e) {
    e.preventDefault()
    addPrize(name)
    setName('')
  }

  return (
    <>
      <header className="view-head">
        <div>
          <h1>Prêmios</h1>
          <p>A ordem da lista é a ordem do sorteio. Depois de cada sorteio, o próximo prêmio é selecionado.</p>
        </div>
      </header>

      <div className="two-col">
        <Card title="Novo prêmio" className="side-fixed">
          <form onSubmit={submit} className="stack">
            <label className="field">
              <span className="field-label">Nome do prêmio</span>
              <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Ex.: Jantar para dois" />
            </label>
            <button className="btn solid" disabled={!name.trim()}>
              Adicionar prêmio
            </button>
          </form>
        </Card>

        <Card title={`Lista de prêmios (${prizes.length})`} className="grow">
          {prizes.length === 0 ? (
            <p className="muted">Nenhum prêmio cadastrado.</p>
          ) : (
            <ol className="list numbered">
              {prizes.map((p, i) => (
                <li key={p.id}>
                  <span>
                    <span className="num">{i + 1}º</span> {p.name}
                  </span>
                  <span className="list-right">
                    <button className="icon-btn" onClick={() => movePrize(p.id, -1)} disabled={i === 0} aria-label="Subir">
                      ↑
                    </button>
                    <button
                      className="icon-btn"
                      onClick={() => movePrize(p.id, 1)}
                      disabled={i === prizes.length - 1}
                      aria-label="Descer"
                    >
                      ↓
                    </button>
                    <button className="icon-btn" onClick={() => removePrize(p.id)} aria-label={`Remover ${p.name}`}>
                      ×
                    </button>
                  </span>
                </li>
              ))}
            </ol>
          )}
        </Card>
      </div>
    </>
  )
}
