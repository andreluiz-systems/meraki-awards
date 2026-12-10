import { useCallback, useEffect, useMemo, useState } from 'react'
import { EVENT_NAME, VOTER_STORAGE_KEY } from '../config.js'
import { fetchVotacao, isVoteConfigured, sendVote } from '../core/voteApi.js'

// Página que o convidado abre pelo QR Code. Sem login: cada celular recebe um código aleatório
// e guarda em quais quesitos já votou. O banco também recusa o segundo voto do mesmo código.

function makeId() {
  if (typeof crypto.randomUUID === 'function') return crypto.randomUUID()
  const b = crypto.getRandomValues(new Uint8Array(16))
  return Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('')
}

function loadVoter() {
  try {
    const v = JSON.parse(localStorage.getItem(VOTER_STORAGE_KEY))
    if (v?.id && typeof v.voted === 'object') return v
  } catch {
    /* sem armazenamento: segue só em memória */
  }
  return { id: makeId(), voted: {} }
}

function saveVoter(v) {
  try {
    localStorage.setItem(VOTER_STORAGE_KEY, JSON.stringify(v))
  } catch {
    /* ignora */
  }
}

const ERRORS = {
  encerrada: 'A votação já foi encerrada.',
  quesito_fechado: 'Esse quesito já foi encerrado.',
  invalido: 'Esse voto não é válido. Atualize a página e tente de novo.',
}

export default function VotePage() {
  const [data, setData] = useState(null)
  const [offline, setOffline] = useState(false)
  const [voter, setVoter] = useState(loadVoter)
  const [openId, setOpenId] = useState(null) // quesito aberto na tela de escolha
  const [choice, setChoice] = useState('')
  const [query, setQuery] = useState('')
  const [sending, setSending] = useState(false)
  const [message, setMessage] = useState('')

  useEffect(() => {
    document.title = `${EVENT_NAME} | Votação`
  }, [])

  const refresh = useCallback(async () => {
    try {
      setData(await fetchVotacao())
      setOffline(false)
    } catch {
      setOffline(true)
    }
  }, [])

  useEffect(() => {
    if (!isVoteConfigured()) return
    let alive = true
    const load = () =>
      fetchVotacao()
        .then((d) => {
          if (!alive) return
          setData(d)
          setOffline(false)
        })
        .catch(() => alive && setOffline(true))
    load()
    const id = setInterval(() => {
      if (!document.hidden) load()
    }, 6000)
    const onVisible = () => !document.hidden && load()
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      alive = false
      clearInterval(id)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [])

  const config = data?.config
  const estado = data?.estado
  const quesitos = useMemo(() => config?.quesitos ?? [], [config])
  const open = quesitos.find((q) => q.id === openId) ?? null

  const candidates = useMemo(() => {
    if (!open || !config) return []
    const only = Array.isArray(open.candidatos) && open.candidatos.length ? new Set(open.candidatos) : null
    return config.candidatos
      .filter((c) => !only || only.has(c.id))
      .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'))
  }, [open, config])

  const filtered = candidates.filter((c) => c.nome.toLowerCase().includes(query.trim().toLowerCase()))
  const votable = quesitos.filter((q) => !q.fechado)
  const pending = votable.filter((q) => !voter.voted[q.id])
  const votedCount = quesitos.filter((q) => voter.voted[q.id]).length

  function remember(qid, cid) {
    const next = { ...voter, voted: { ...voter.voted, [qid]: cid } }
    setVoter(next)
    saveVoter(next)
  }

  async function confirm() {
    if (!open || !choice || sending) return
    setSending(true)
    setMessage('')
    try {
      const res = await sendVote(voter.id, open.id, choice)
      if (res === 'ok' || res === 'ja_votou') {
        remember(open.id, choice)
        setOpenId(null)
        setChoice('')
        setQuery('')
        if (res === 'ja_votou') setMessage('Seu voto nesse quesito já tinha sido registrado.')
      } else {
        setMessage(ERRORS[res] ?? 'Não foi possível registrar o voto.')
        if (res === 'encerrada' || res === 'quesito_fechado') refresh()
      }
    } catch {
      setMessage('Não consegui enviar o voto. Verifique a internet e toque em confirmar de novo.')
    } finally {
      setSending(false)
    }
  }

  function goBack() {
    setOpenId(null)
    setChoice('')
    setQuery('')
    setMessage('')
  }

  // ---- telas
  if (!isVoteConfigured()) {
    return (
      <Shell>
        <Info title="Votação indisponível" text="Esta página ainda não foi ligada ao banco da votação." />
      </Shell>
    )
  }
  if (!data) {
    return (
      <Shell>
        <Info
          title={offline ? 'Sem conexão' : 'Carregando'}
          text={offline ? 'Não consegui falar com o servidor. Verifique a internet.' : 'Só um instante.'}
          action={offline ? <button className="vp-btn" onClick={refresh}>Tentar de novo</button> : null}
        />
      </Shell>
    )
  }
  if (estado === 'rascunho') {
    return (
      <Shell>
        <Info title="A votação ainda não começou" text="Fique com a página aberta. Ela atualiza sozinha quando abrir." />
      </Shell>
    )
  }
  if (estado === 'encerrada' && !open) {
    return (
      <Shell>
        <Info title="Votação encerrada" text="Obrigado por participar. O resultado será revelado no telão." />
      </Shell>
    )
  }

  if (open) {
    return (
      <Shell>
        <button className="vp-back" onClick={goBack}>
          ‹ Quesitos
        </button>
        <div>
          <div className="vp-kick">{open.desempateDe ? 'Desempate' : `Quesito ${quesitos.filter((q) => !q.desempateDe).findIndex((q) => q.id === open.id) + 1}`}</div>
          <h1 className="vp-title">{open.nome}</h1>
          <p className="vp-sub">Escolha uma pessoa. Depois de confirmar, o voto não pode ser alterado.</p>
        </div>
        <label className="vp-search">
          <span>Buscar convidado</span>
          <input type="text" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Digite um nome" />
        </label>
        <div className="vp-list" role="radiogroup" aria-label="Candidatos">
          {filtered.map((c) => (
            <button
              key={c.id}
              role="radio"
              aria-checked={choice === c.id}
              className={`vp-cand ${choice === c.id ? 'sel' : ''}`}
              onClick={() => setChoice(c.id)}
            >
              <span className="vp-ini">{c.nome.split(' ').map((p) => p[0]).slice(0, 2).join('')}</span>
              <span className="vp-name">{c.nome}</span>
              <span className="vp-rad" />
            </button>
          ))}
          {!filtered.length && <p className="vp-empty">Nenhum nome encontrado.</p>}
        </div>
        {message && <p className="vp-msg" role="alert">{message}</p>}
        <button className="vp-btn solid vp-sticky" disabled={!choice || sending} onClick={confirm}>
          {sending ? 'Enviando...' : choice ? `Confirmar voto em ${candidates.find((c) => c.id === choice)?.nome}` : 'Escolha um nome'}
        </button>
      </Shell>
    )
  }

  const allDone = votable.length > 0 && pending.length === 0
  return (
    <Shell>
      {allDone ? (
        <div className="vp-done">
          <div className="vp-seal" aria-hidden="true">
            <svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M5 12.5l4.5 4.5L19 7.5" />
            </svg>
          </div>
          <h1 className="vp-title">Votos registrados</h1>
          <p className="vp-sub">Obrigado por votar. O resultado será revelado no telão.</p>
        </div>
      ) : (
        <div>
          <h1 className="vp-title">Vote nos quesitos da noite</h1>
          <p className="vp-sub">Um voto em cada quesito. Escolha na ordem que quiser.</p>
        </div>
      )}

      {votable.length > 0 && (
        <div className="vp-prog">
          <div className="vp-prog-top">
            <span>Seu progresso</span>
            <b>
              {votable.length - pending.length} de {votable.length} votados
            </b>
          </div>
          <div className="vp-bar">
            <div style={{ width: `${((votable.length - pending.length) / votable.length) * 100}%` }} />
          </div>
        </div>
      )}

      {message && <p className="vp-msg" role="status">{message}</p>}

      <div className="vp-list">
        {quesitos.map((q, i) => {
          const voted = voter.voted[q.id]
          const closed = q.fechado && !voted
          const label = voted ? 'Voto registrado' : closed ? 'Encerrado' : 'Toque para votar'
          const Tag = voted || closed ? 'div' : 'button'
          return (
            <Tag
              key={q.id}
              className={`vp-q ${voted ? 'done' : ''} ${closed ? 'closed' : ''}`}
              onClick={Tag === 'button' ? () => { setOpenId(q.id); setMessage('') } : undefined}
            >
              <span className="vp-qn">{voted ? '✓' : i + 1}</span>
              <span className="vp-qt">
                {q.nome}
                <span className="vp-qs">{label}</span>
              </span>
              {Tag === 'button' && <span className="vp-go" aria-hidden="true">›</span>}
            </Tag>
          )
        })}
      </div>

      {offline && <p className="vp-foot">Sem conexão no momento. Tentando de novo.</p>}
      {!offline && votedCount < quesitos.length && <p className="vp-foot">O resultado será revelado no telão no final da noite.</p>}
    </Shell>
  )
}

function Shell({ children }) {
  return (
    <div className="vp">
      <div className="vp-inner">
        <div className="vp-logo">{EVENT_NAME.toUpperCase()}</div>
        {children}
      </div>
    </div>
  )
}

function Info({ title, text, action }) {
  return (
    <div className="vp-info">
      <h1 className="vp-title">{title}</h1>
      <p className="vp-sub">{text}</p>
      {action}
    </div>
  )
}
