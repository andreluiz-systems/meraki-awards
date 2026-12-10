import { useRef, useState } from 'react'
import { parseCsvFirstColumn } from '../core/draw.js'
import { eligibleGuests, useStore } from '../core/store.js'
import { Card, Notice } from './ui.jsx'

export default function GuestsView() {
  const state = useStore()
  const { guests, addGuests, removeGuest, clearGuests } = state
  const [text, setText] = useState('')
  const [msg, setMsg] = useState(null)
  const [query, setQuery] = useState('')
  const fileRef = useRef(null)

  const available = new Set(eligibleGuests(state).map((g) => g.id))
  const visible = guests.filter((g) => g.name.toLowerCase().includes(query.trim().toLowerCase()))

  function report(r) {
    setMsg({
      kind: r.added ? 'info' : 'warn',
      text: `${r.added} adicionado(s)${r.ignored ? `, ${r.ignored} ignorado(s) por já existirem` : ''}.`,
    })
  }

  function onAdd() {
    if (!text.trim()) return
    report(addGuests(text))
    setText('')
  }

  async function onFile(e) {
    const file = e.target.files?.[0]
    if (!file) return
    const content = await file.text()
    report(addGuests(parseCsvFirstColumn(content)))
    e.target.value = ''
  }

  function onClear() {
    if (window.confirm(`Remover os ${guests.length} convidados da lista?`)) clearGuests()
  }

  return (
    <>
      <header className="view-head">
        <div>
          <h1>Convidados</h1>
          <p>{guests.length} cadastrados</p>
        </div>
        <div className="actions">
          <button className="btn ghost" onClick={() => fileRef.current?.click()}>
            Importar CSV
          </button>
          <input ref={fileRef} type="file" accept=".csv,.txt,text/csv,text/plain" hidden onChange={onFile} />
          <button className="btn ghost danger" onClick={onClear} disabled={!guests.length}>
            Limpar lista
          </button>
        </div>
      </header>

      <div className="two-col">
        <Card title="Adicionar nomes" className="side-fixed">
          <label className="field">
            <span className="field-label">Cole os nomes</span>
            <textarea
              rows="10"
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder={'Um nome por linha\nou separados por vírgula'}
            />
          </label>
          <button className="btn solid" onClick={onAdd} disabled={!text.trim()}>
            Adicionar à lista
          </button>
          <Notice kind={msg?.kind}>{msg?.text}</Notice>
        </Card>

        <Card title="Lista" className="grow">
          <input
            className="search"
            type="search"
            placeholder="Buscar convidado"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Buscar convidado"
          />
          {visible.length === 0 ? (
            <p className="muted">{guests.length ? 'Nenhum convidado encontrado.' : 'A lista está vazia.'}</p>
          ) : (
            <ul className="list">
              {visible.map((g) => (
                <li key={g.id}>
                  <span className={available.has(g.id) ? '' : 'dim'}>{g.name}</span>
                  <span className="list-right">
                    {!available.has(g.id) && <span className="tag">já sorteado</span>}
                    <button className="icon-btn" onClick={() => removeGuest(g.id)} aria-label={`Remover ${g.name}`}>
                      ×
                    </button>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </>
  )
}
