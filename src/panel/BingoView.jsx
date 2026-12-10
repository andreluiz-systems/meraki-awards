import { useEffect, useState } from 'react'
import { create } from 'zustand'
import { BINGO_SIZES, bingoLetter, bingoScreenState, pickBall } from '../core/bingo.js'
import { getLastScreenState, rememberScreenState, showOnScreen } from '../core/channel.js'
import { isScreenLocked, useScreenLock } from '../core/screenLock.js'
import { useStore } from '../core/store.js'
import { detachTimer } from '../core/timerSync.js'
import BingoBoard from '../shared/BingoBoard.jsx'
import { Card, Notice, OptionRow, Toggle } from './ui.jsx'

// Estado da animação fica fora do componente: trocar de aba durante o sorteio não libera o botão.
const useRuntime = create((set) => ({
  busy: false,
  pending: null, // bola que está saindo no telão (o painel só mostra depois da revelação)
  begin: (pending) => set({ busy: true, pending }),
  end: () => set({ busy: false, pending: null }),
}))

const REVEAL_MS = 2200 // a bola sair no telão leva cerca de 1,3 s, o resto é folga

const num = (v, fallback) => {
  const n = parseInt(v, 10)
  return Number.isFinite(n) ? n : fallback
}

/** Se o telão já está mostrando o bingo, atualiza ele (sem animação). */
function refreshScreenIfBingo() {
  if (isScreenLocked()) return // nunca interrompe uma bola saindo
  if (getLastScreenState().view === 'bingo') showOnScreen(bingoScreenState(useStore.getState()))
}

/** Sorteia a próxima bola. Devolve um texto de erro ou null. */
function drawBall() {
  const rt = useRuntime.getState()
  if (rt.busy || isScreenLocked()) return null
  const st = useStore.getState()
  const { max, called, seconds } = st.bingo
  const n = pickBall(max, called)
  if (n == null) return 'Todas as bolas já saíram. Comece uma nova rodada.'

  // A bola é gravada na hora. Se alguém interromper o telão, nada se perde.
  st.callBall(n)
  rt.begin(n)
  useScreenLock.getState().lock() // ninguém troca o telão até a bola terminar de sair
  detachTimer()
  const payload = bingoScreenState(useStore.getState(), { animate: true, number: n })
  showOnScreen(payload)

  setTimeout(() => {
    try {
      // Se o telão for recarregado depois, ele recebe o estado parado, sem repetir a animação.
      if (getLastScreenState() === payload) rememberScreenState({ ...payload, animate: false })
    } finally {
      useRuntime.getState().end()
      useScreenLock.getState().unlock()
    }
  }, seconds * 1000 + REVEAL_MS)
  return null
}

export default function BingoView() {
  const state = useStore()
  const { bingo, options, setBingo, setOptions, undoBall, newBingoRound } = state
  const { max, called, letters, seconds } = bingo
  const { busy, pending } = useRuntime()
  const locked = useScreenLock((s) => s.locked)
  const [message, setMessage] = useState(null)

  const visible = busy ? called.filter((n) => n !== pending) : called
  const last = visible.length ? visible[visible.length - 1] : null
  const finished = called.length >= max
  const withLetters = max === 75 && letters

  // Barra de espaço sorteia a próxima bola (a menos que o foco esteja num campo ou botão).
  useEffect(() => {
    function onKey(e) {
      if (e.code !== 'Space' || e.repeat) return
      if (['INPUT', 'SELECT', 'TEXTAREA', 'BUTTON'].includes(e.target?.tagName)) return
      e.preventDefault()
      const err = drawBall()
      setMessage(err ? { kind: 'error', text: err } : null)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  function onDraw() {
    const err = drawBall()
    setMessage(err ? { kind: 'error', text: err } : null)
  }

  function onUndo() {
    if (isScreenLocked() || !called.length) return
    undoBall()
    setMessage(null)
    refreshScreenIfBingo()
  }

  function onNewRound() {
    if (isScreenLocked()) return
    if (window.confirm(`Começar uma nova rodada? As ${called.length} bolas já sorteadas serão apagadas.`)) {
      newBingoRound()
      setMessage(null)
      refreshScreenIfBingo()
    }
  }

  function onShowOnTv() {
    if (isScreenLocked()) return
    detachTimer()
    showOnScreen(bingoScreenState(useStore.getState()))
  }

  function onChangeMax(value) {
    setBingo({ max: value })
    refreshScreenIfBingo()
  }

  let buttonText = 'SORTEAR BOLA'
  if (busy) buttonText = 'SORTEANDO...'
  else if (locked) buttonText = 'TELÃO OCUPADO...'
  else if (finished) buttonText = 'TODAS AS BOLAS SAÍRAM'

  return (
    <>
      <header className="view-head">
        <div>
          <h1>Bingo</h1>
          <p>Sorteie as bolas e mostre cada uma no telão</p>
        </div>
        <div className="actions">
          <button className="btn outline" onClick={onShowOnTv} disabled={locked}>
            Mostrar no telão
          </button>
          <button className="btn ghost danger" onClick={onNewRound} disabled={locked || !called.length}>
            Nova rodada
          </button>
        </div>
      </header>

      <div className="two-col">
        <Card title="Próxima bola" className="grow">
          <div className="bingo-last">
            <div className={`bingo-last-ball ${last == null ? 'empty' : ''}`}>
              {last == null ? 'Sem bolas' : last}
            </div>
            <div className="bingo-last-info">
              <span className="muted">{busy ? 'Sorteando no telão...' : 'Última bola'}</span>
              <strong>
                {last == null ? 'Nenhuma bola sorteada' : `${withLetters ? bingoLetter(last, max) + ' ' : ''}${last}`}
              </strong>
              <span className="muted">
                {visible.length} de {max} bolas
              </span>
            </div>
          </div>

          <Notice kind={message?.kind}>{message?.text}</Notice>

          <button className="btn solid big" onClick={onDraw} disabled={locked || finished}>
            {buttonText}
          </button>
          <div className="row">
            <button className="btn ghost grow" onClick={onUndo} disabled={locked || !called.length}>
              Desfazer última bola
            </button>
          </div>
          <p className="muted">Atalho: barra de espaço sorteia a próxima bola.</p>

          <div className="options">
            <div className="field-label">Opções do bingo</div>
            <div className="options-box">
              <OptionRow
                title="Quantidade de bolas"
                sub={called.length ? 'Só muda no começo de uma rodada' : 'Bingo de 75 ou de 90 bolas'}
              >
                <select
                  value={max}
                  disabled={called.length > 0}
                  onChange={(e) => onChangeMax(num(e.target.value, 75))}
                  aria-label="Quantidade de bolas"
                >
                  {BINGO_SIZES.map((s) => (
                    <option key={s} value={s}>
                      {s} bolas
                    </option>
                  ))}
                </select>
              </OptionRow>
              {max === 75 && (
                <OptionRow title="Mostrar letra (B I N G O)" sub="B 1 a 15, I 16 a 30, N 31 a 45, G 46 a 60, O 61 a 75">
                  <Toggle
                    checked={letters}
                    onChange={(v) => {
                      if (isScreenLocked()) return // não muda o telão no meio de uma bola
                      setBingo({ letters: v })
                      refreshScreenIfBingo()
                    }}
                    label="Mostrar letra"
                  />
                </OptionRow>
              )}
              <OptionRow title="Sons e efeitos" sub="Bolinhas batendo no globo e sininho na bola">
                <Toggle checked={options.sound} onChange={(v) => setOptions({ sound: v })} label="Sons" />
              </OptionRow>
              <OptionRow title="Duração do globo girando" sub="Tempo antes de a bola sair">
                <div className="slider-wrap">
                  <input
                    type="range"
                    min="2"
                    max="10"
                    value={seconds}
                    onChange={(e) => setBingo({ seconds: num(e.target.value, 4) })}
                    aria-label="Duração do globo girando em segundos"
                  />
                  <span className="slider-value">{seconds} s</span>
                </div>
              </OptionRow>
            </div>
          </div>
        </Card>

        <div className="side-col">
          <Card title="Quadro">
            <BingoBoard max={max} called={visible} letters={withLetters} className="panel-board" />
          </Card>
          <Card title={`Ordem das bolas (${visible.length})`}>
            {visible.length ? (
              <div className="order">
                {[...visible].reverse().map((n, i) => (
                  <span key={n} className={`order-chip ${i === 0 ? 'latest' : ''}`}>
                    {n}
                  </span>
                ))}
              </div>
            ) : (
              <p className="muted">As bolas aparecem aqui, da mais recente para a mais antiga.</p>
            )}
          </Card>
        </div>
      </div>
    </>
  )
}
