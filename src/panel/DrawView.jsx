import { useState } from 'react'
import { create } from 'zustand'
import { drawnNumbers, eligibleGuests, useStore } from '../core/store.js'
import { makeTeams, pickN, pickNumbers, shuffle } from '../core/draw.js'
import { getLastScreenState, rememberScreenState, showOnScreen } from '../core/channel.js'
import { isScreenLocked, useScreenLock } from '../core/screenLock.js'
import { detachTimer } from '../core/timerSync.js'
import { Card, Field, Notice, OptionRow, Toggle } from './ui.jsx'

// Estado da execução fica fora do componente: trocar de aba durante o sorteio não libera o botão.
const useRuntime = create((set) => ({
  busy: false,
  last: null,
  setBusy: (busy) => set({ busy }),
  setLast: (last) => set({ last }),
}))

const KINDS = [
  { id: 'name', label: 'Nomes' },
  { id: 'number', label: 'Números' },
  { id: 'team', label: 'Equipes' },
]

const num = (v, fallback) => {
  const n = parseInt(v, 10)
  return Number.isFinite(n) ? n : fallback
}

export default function DrawView({ goTo }) {
  const state = useStore()
  const { draw, options, prizes, guests } = state
  const { setDraw, setOptions } = state
  const { busy, last } = useRuntime()
  const locked = useScreenLock((s) => s.locked)
  const [message, setMessage] = useState(null)

  const eligible = eligibleGuests(state)
  const nextPrize = prizes.find((p) => p.id === draw.prizeId)

  function run() {
    if (useRuntime.getState().busy || isScreenLocked()) return
    setMessage(null)
    const st = useStore.getState()
    const d = st.draw
    const o = st.options
    const prize = st.prizes.find((p) => p.id === d.prizeId)?.name ?? ''
    const base = {
      view: 'draw',
      nonce: Date.now(),
      startedAt: Date.now(), // o telão usa para saber quanto do suspense já passou se for recarregado
      animate: true,
      kind: d.kind,
      prize,
      seconds: o.suspense,
      sound: o.sound,
      confetti: o.confetti,
    }

    let payload
    let entries
    let warn = ''

    if (d.kind === 'name') {
      const pool = eligibleGuests(st).map((g) => g.name)
      if (!pool.length) {
        setMessage({
          kind: 'error',
          text: st.guests.length
            ? 'Todos os convidados já foram sorteados. Desligue "Não repetir ganhador" ou limpe o histórico.'
            : 'Nenhum convidado cadastrado. Importe a lista na aba Convidados.',
        })
        return
      }
      const count = Math.max(1, d.count)
      const winners = pickN(pool, count)
      if (winners.length < count) warn = `Só havia ${winners.length} convidado(s) disponível(is).`
      payload = { ...base, items: winners, pool: shuffle(st.guests.map((g) => g.name)).slice(0, 80) }
      entries = winners.map((n) => ({ kind: 'name', prize, label: n, raw: n }))
    } else if (d.kind === 'number') {
      if (!(d.max >= d.min)) {
        setMessage({ kind: 'error', text: 'O número máximo precisa ser maior ou igual ao mínimo.' })
        return
      }
      const exclude = o.noRepeat ? drawnNumbers(st) : new Set()
      const count = Math.max(1, d.count)
      const numbers = pickNumbers(d.min, d.max, count, exclude)
      if (!numbers.length) {
        setMessage({ kind: 'error', text: 'Todos os números dessa faixa já foram sorteados.' })
        return
      }
      if (numbers.length < count) warn = `Só restavam ${numbers.length} número(s) nessa faixa.`
      payload = { ...base, items: numbers.map(String), min: d.min, max: d.max }
      entries = numbers.map((n) => ({ kind: 'number', prize, label: String(n), raw: n }))
    } else {
      const names = st.guests.map((g) => g.name)
      if (names.length < 2) {
        setMessage({ kind: 'error', text: 'Cadastre pelo menos 2 convidados para formar equipes.' })
        return
      }
      const teams = makeTeams(names, d.teamMode, Math.max(1, d.teamValue))
      payload = { ...base, teams, pool: shuffle(names).slice(0, 80) }
      entries = teams.map((t) => ({
        kind: 'team',
        prize,
        label: `${t.name}: ${t.members.join(', ')}`,
        raw: t.name,
      }))
    }

    if (warn) setMessage({ kind: 'warn', text: warn })

    const rt = useRuntime.getState()
    rt.setBusy(true)
    useScreenLock.getState().lock() // ninguém troca o telão até a revelação terminar
    detachTimer()
    showOnScreen(payload)

    // A revelação acontece no telão aos `seconds`. O registro entra logo depois.
    setTimeout(() => {
      try {
        const s = useStore.getState()
        if (!d.test) {
          s.addWinners(entries)
          // Avança para o próximo prêmio da lista.
          const i = s.prizes.findIndex((p) => p.id === d.prizeId)
          if (i >= 0 && i < s.prizes.length - 1) s.setDraw({ prizeId: s.prizes[i + 1].id })
        }
        rt.setLast({
          kind: d.kind,
          prize,
          test: d.test,
          lines: payload.teams ? payload.teams.map((t) => `${t.name}: ${t.members.join(', ')}`) : payload.items,
        })
      } finally {
        // Se o telão for recarregado (F5) daqui em diante, ele recebe o resultado pronto, sem repetir o suspense.
        if (getLastScreenState() === payload) rememberScreenState({ ...payload, animate: false })
        rt.setBusy(false)
        useScreenLock.getState().unlock()
      }
    }, o.suspense * 1000 + 1500)
  }

  return (
    <>
      <header className="view-head">
        <div>
          <h1>Novo sorteio</h1>
          <p>Monte o sorteio e envie para o telão</p>
        </div>
        <label className="test-switch">
          <span>Sorteio de teste</span>
          <Toggle checked={draw.test} onChange={(v) => setDraw({ test: v })} label="Sorteio de teste" />
        </label>
      </header>

      {draw.test && (
        <Notice kind="warn">
          Modo de teste ligado. O resultado vai para o telão, mas não entra no histórico e não tira ninguém da lista.
        </Notice>
      )}

      <div className="two-col">
        <Card title="Configuração do sorteio" className="grow">
          <div className="tabs" role="tablist" aria-label="Tipo de sorteio">
            {KINDS.map((k) => (
              <button
                key={k.id}
                role="tab"
                aria-selected={draw.kind === k.id}
                className={`tab ${draw.kind === k.id ? 'active' : ''}`}
                onClick={() => setDraw({ kind: k.id })}
              >
                {k.label}
              </button>
            ))}
          </div>

          <div className="row">
            <Field label="Prêmio">
              <select value={draw.prizeId} onChange={(e) => setDraw({ prizeId: e.target.value })}>
                <option value="">Sem prêmio definido</option>
                {prizes.map((p, i) => (
                  <option key={p.id} value={p.id}>
                    {i + 1}º · {p.name}
                  </option>
                ))}
              </select>
            </Field>
            {draw.kind !== 'team' && (
              <Field label="Vencedores">
                <input
                  type="number"
                  min="1"
                  value={draw.count}
                  onChange={(e) => setDraw({ count: Math.max(1, num(e.target.value, 1)) })}
                />
              </Field>
            )}
          </div>

          {draw.kind === 'name' && (
            <div className="summary">
              <span>
                <strong>{eligible.length}</strong> de {guests.length} convidados disponíveis
              </span>
              <button className="link" onClick={() => goTo('guests')}>
                Editar lista
              </button>
            </div>
          )}

          {draw.kind === 'number' && (
            <div className="row">
              <Field label="Número mínimo">
                <input type="number" value={draw.min} onChange={(e) => setDraw({ min: num(e.target.value, 1) })} />
              </Field>
              <Field label="Número máximo">
                <input type="number" value={draw.max} onChange={(e) => setDraw({ max: num(e.target.value, 100) })} />
              </Field>
            </div>
          )}

          {draw.kind === 'team' && (
            <div className="row">
              <Field label="Dividir por">
                <select value={draw.teamMode} onChange={(e) => setDraw({ teamMode: e.target.value })}>
                  <option value="count">Número de equipes</option>
                  <option value="size">Pessoas por equipe</option>
                </select>
              </Field>
              <Field label={draw.teamMode === 'count' ? 'Quantas equipes' : 'Pessoas em cada equipe'}>
                <input
                  type="number"
                  min="1"
                  value={draw.teamValue}
                  onChange={(e) => setDraw({ teamValue: Math.max(1, num(e.target.value, 2)) })}
                />
              </Field>
            </div>
          )}

          <div className="options">
            <div className="field-label">Opções do sorteio</div>
            <div className="options-box">
              <OptionRow
                title="Não repetir ganhador"
                sub={
                  draw.kind === 'team'
                    ? 'Não se aplica a equipes'
                    : draw.kind === 'number'
                      ? 'Números já sorteados não saem de novo'
                      : 'Quem já ganhou sai da lista dos próximos sorteios'
                }
              >
                <Toggle checked={options.noRepeat} onChange={(v) => setOptions({ noRepeat: v })} label="Não repetir ganhador" />
              </OptionRow>
              <OptionRow title="Sons e efeitos" sub="Música e som na revelação">
                <Toggle checked={options.sound} onChange={(v) => setOptions({ sound: v })} label="Sons" />
              </OptionRow>
              <OptionRow title="Confete dourado" sub="Chuva de confete quando o nome aparece">
                <Toggle checked={options.confetti} onChange={(v) => setOptions({ confetti: v })} label="Confete" />
              </OptionRow>
              <OptionRow title="Duração do suspense" sub="Tempo da animação antes de revelar">
                <div className="slider-wrap">
                  <input
                    type="range"
                    min="2"
                    max="20"
                    value={options.suspense}
                    onChange={(e) => setOptions({ suspense: num(e.target.value, 8) })}
                    aria-label="Duração do suspense em segundos"
                  />
                  <span className="slider-value">{options.suspense} s</span>
                </div>
              </OptionRow>
            </div>
          </div>

          <Notice kind={message?.kind}>{message?.text}</Notice>

          <button className="btn solid big" onClick={run} disabled={busy || locked}>
            {busy ? 'SORTEANDO...' : locked ? 'TELÃO OCUPADO...' : draw.test ? 'SORTEAR (TESTE)' : 'SORTEAR'}
          </button>
        </Card>

        <div className="side-col">
          <Card title="Último resultado">
            {last ? (
              <div className="result">
                <div className="result-meta">
                  {last.prize || 'Sem prêmio definido'}
                  {last.test && <span className="tag">teste</span>}
                </div>
                <ul>
                  {last.lines.map((l, i) => (
                    <li key={i}>{l}</li>
                  ))}
                </ul>
              </div>
            ) : (
              <p className="muted">Nenhum sorteio feito nesta sessão.</p>
            )}
          </Card>
          <Card title="Próximo prêmio">
            {nextPrize ? (
              <p className="big-text">{nextPrize.name}</p>
            ) : prizes.length ? (
              <p className="muted">Escolha um prêmio na lista ao lado.</p>
            ) : (
              <p className="muted">
                Nenhum prêmio cadastrado.{' '}
                <button className="link" onClick={() => goTo('prizes')}>
                  Cadastrar prêmios
                </button>
              </p>
            )}
          </Card>
        </div>
      </div>
    </>
  )
}
