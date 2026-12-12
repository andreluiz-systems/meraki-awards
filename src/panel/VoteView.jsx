import { useEffect, useState } from 'react'
import QRCode from 'qrcode'
import { useStore } from '../core/store.js'
import { useScreenLock } from '../core/screenLock.js'
import { isVoteConfigured } from '../core/voteApi.js'
import { nameMap, revealQuesitos, voteLink } from '../core/vote.js'
import { useVote, useVoteLive } from '../core/voteStore.js'
import {
  closeVote,
  openProblems,
  openVote,
  quesitoInfo,
  resetVote,
  revealQuesito,
  showQr,
  showRevealed,
  showSummary,
  skipQuesito,
  startTieBreak,
  testConnection,
} from '../core/voteActions.js'
import { Card, Notice, OptionRow, ScreenLockNotice, Toggle } from './ui.jsx'

/** Roda uma ação assíncrona com "ocupado" e mensagem de erro. */
function useAction() {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  async function run(fn) {
    if (busy) return
    setBusy(true)
    setError('')
    try {
      await fn()
    } catch (e) {
      setError(e?.message || 'Algo deu errado.')
    } finally {
      setBusy(false)
    }
  }
  return { busy, error, run, setError }
}

export default function VoteView() {
  const phase = useVote((s) => s.phase)
  const sub = {
    config: 'Todos os convidados votam pelo celular. Cada quesito tem a sua lista de candidatos.',
    aberta: 'Acompanhe quantos votos já chegaram. Os nomes só aparecem na revelação.',
    encerrada: 'Votação encerrada. Conduza a revelação quesito por quesito.',
  }[phase]
  const chip = { config: 'Rascunho · ainda não aberta', aberta: 'VOTAÇÃO ABERTA', encerrada: 'VOTAÇÃO ENCERRADA' }[phase]

  return (
    <>
      <header className="view-head">
        <div>
          <h1>Votação</h1>
          <p>{sub}</p>
        </div>
        <span className={`vv-chip ${phase}`}>{chip}</span>
      </header>
      <ScreenLockNotice />
      {phase === 'config' && <ConfigPhase />}
      {phase === 'aberta' && <LivePhase />}
      {phase === 'encerrada' && <RevealPhase />}
    </>
  )
}

// ------------------------------------------------------------------ 1. montar a votação
function ConfigPhase() {
  const v = useVote()
  const guests = useStore((s) => s.guests)
  const [novo, setNovo] = useState('')
  const [query, setQuery] = useState('')
  const [test, setTest] = useState(null)
  const open = useAction()
  const testing = useAction()

  const valid = new Set(guests.map((g) => g.id))
  const [selId, setSelId] = useState(null)
  const sel = v.quesitos.find((q) => q.id === selId) ?? v.quesitos[0] ?? null
  const countOf = (q) => (q.candidatos ?? []).filter((id) => valid.has(id)).length
  const picked = sel ? (sel.candidatos ?? []).filter((id) => valid.has(id)) : []
  const visible = guests.filter((g) => g.name.toLowerCase().includes(query.trim().toLowerCase()))
  const problems = openProblems()
  const link = voteLink(v.publicUrl)

  function addQuesito(e) {
    e.preventDefault()
    // O quesito novo começa com uma cópia da lista do quesito aberto.
    v.addQuesito(novo, sel ? picked : [])
    setNovo('')
  }

  return (
    <div className="vv-cols">
      <Card title={`Quesitos (${v.quesitos.length})`}>
        {v.quesitos.length === 0 && <p className="muted">Nenhum quesito ainda. Adicione abaixo, por exemplo "Melhor look da noite".</p>}
        <ol className="vv-quesitos">
          {v.quesitos.map((q, i) => (
            <li key={q.id} className={q.id === sel?.id ? 'sel' : ''}>
              <button className="num vv-num" onClick={() => setSelId(q.id)} aria-label={`Editar candidatos do quesito ${i + 1}`} aria-pressed={q.id === sel?.id}>
                {i + 1}
              </button>
              <input
                type="text"
                value={q.nome}
                onChange={(e) => v.renameQuesito(q.id, e.target.value)}
                onFocus={() => setSelId(q.id)}
                aria-label={`Nome do quesito ${i + 1}`}
              />
              <button className={`vv-pill ${countOf(q) < 2 ? 'warn' : ''}`} onClick={() => setSelId(q.id)} title="Candidatos deste quesito">
                {countOf(q)} {countOf(q) === 1 ? 'candidato' : 'candidatos'}
              </button>
              <button className="icon-btn" onClick={() => v.moveQuesito(q.id, -1)} disabled={i === 0} aria-label="Subir">
                ↑
              </button>
              <button
                className="icon-btn"
                onClick={() => v.moveQuesito(q.id, 1)}
                disabled={i === v.quesitos.length - 1}
                aria-label="Descer"
              >
                ↓
              </button>
              <button className="icon-btn" onClick={() => v.removeQuesito(q.id)} aria-label={`Excluir ${q.nome}`}>
                ×
              </button>
            </li>
          ))}
        </ol>
        <form onSubmit={addQuesito} className="vv-add">
          <input type="text" value={novo} onChange={(e) => setNovo(e.target.value)} placeholder="Novo quesito" aria-label="Novo quesito" />
          <button className="btn outline" disabled={!novo.trim()}>
            + Adicionar
          </button>
        </form>
        <p className="muted">A ordem da lista é a ordem da revelação no telão. Clique em um quesito para escolher quem pode ser votado nele.</p>
      </Card>

      <Card title={sel ? `Candidatos: ${sel.nome || 'quesito sem nome'}` : 'Candidatos do quesito'}>
        {!sel ? (
          <p className="muted">Crie um quesito para escolher os candidatos dele.</p>
        ) : (
        <>
        <div className="vv-cand-head">
          <strong className="vv-gold">
            {picked.length} de {guests.length} selecionados
          </strong>
          <span className="vv-cand-btns">
            <button className="btn ghost" onClick={() => v.setCandidates(sel.id, guests.map((g) => g.id))} disabled={!guests.length}>
              Todos
            </button>
            <button className="btn ghost" onClick={() => v.setCandidates(sel.id, [])} disabled={!picked.length}>
              Limpar
            </button>
          </span>
        </div>
        {guests.length === 0 ? (
          <p className="muted">Nenhum convidado cadastrado. Importe a lista na aba Convidados.</p>
        ) : (
          <>
            <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Buscar participante" aria-label="Buscar participante" />
            <ul className="vv-cands">
              {visible.map((g) => {
                const on = sel.candidatos.includes(g.id)
                return (
                  <li key={g.id}>
                    <label className={`vv-cand ${on ? 'on' : ''}`}>
                      <input type="checkbox" checked={on} onChange={() => v.toggleCandidate(sel.id, g.id)} />
                      <span>{g.name}</span>
                    </label>
                  </li>
                )
              })}
            </ul>
          </>
        )}
        <button className="btn ghost" onClick={() => v.copyCandidatesToAll(sel.id)} disabled={v.quesitos.length < 2}>
          Copiar esta lista para todos os quesitos
        </button>
        <p className="muted">Todos os convidados podem votar. Estes são os que podem ser votados neste quesito.</p>
        </>
        )}
      </Card>

      <div className="vv-side">
        <Card title="Opções">
          <div className="options-box">
            <OptionRow title="Sons" sub="Fanfarra e rufar na revelação">
              <Toggle checked={v.options.sound} onChange={(x) => v.setVoteOptions({ sound: x })} label="Sons" />
            </OptionRow>
            <OptionRow title="Mostrar pódio" sub="2º e 3º lugar junto do vencedor">
              <Toggle checked={v.options.podium} onChange={(x) => v.setVoteOptions({ podium: x })} label="Mostrar pódio" />
            </OptionRow>
            <OptionRow title="Nº de votos no telão" sub="Ao lado de cada nome">
              <Toggle checked={v.options.showVotes} onChange={(x) => v.setVoteOptions({ showVotes: x })} label="Mostrar número de votos" />
            </OptionRow>
            <OptionRow title="Duração do suspense" sub="Antes de revelar cada vencedor">
              <div className="slider-wrap">
                <input
                  type="range"
                  min="2"
                  max="12"
                  value={v.options.seconds}
                  onChange={(e) => v.setVoteOptions({ seconds: parseInt(e.target.value, 10) })}
                  aria-label="Duração do suspense em segundos"
                />
                <span className="slider-value">{v.options.seconds} s</span>
              </div>
            </OptionRow>
          </div>
        </Card>

        <Card title="Conexão">
          {!isVoteConfigured() && (
            <Notice kind="error">O banco ainda não foi ligado: falta o arquivo .env com a chave do Supabase. Veja o README.</Notice>
          )}
          <label className="field">
            <span className="field-label">Endereço do site hospedado</span>
            <input
              type="text"
              value={v.publicUrl}
              onChange={(e) => v.setConn({ publicUrl: e.target.value })}
              placeholder="https://meusite.exemplo.com/"
            />
            <span className="field-hint">{link ? `O QR Code vai abrir: ${link}` : 'É o endereço que os celulares vão abrir.'}</span>
          </label>
          <label className="field">
            <span className="field-label">Senha do operador</span>
            <input type="password" value={v.senha} onChange={(e) => v.setConn({ senha: e.target.value })} autoComplete="off" />
            <span className="field-hint">A mesma que você escolheu no arquivo schema.sql.</span>
          </label>
          <button
            className="btn outline"
            disabled={testing.busy || !v.senha || !isVoteConfigured()}
            onClick={() =>
              testing.run(async () => {
                setTest(null)
                await testConnection()
                setTest('Conexão e senha funcionando.')
              })
            }
          >
            {testing.busy ? 'Testando...' : 'Testar conexão'}
          </button>
          {test && <Notice>{test}</Notice>}
          {testing.error && <Notice kind="error">{testing.error}</Notice>}
        </Card>

        {problems.length > 0 && (
          <Notice kind="info">
            Para abrir a votação: {problems.join(' ')}
          </Notice>
        )}
        {open.error && <Notice kind="error">{open.error}</Notice>}
        <button className="btn solid big" disabled={problems.length > 0 || open.busy || !isVoteConfigured()} onClick={() => open.run(openVote)}>
          {open.busy ? 'Abrindo...' : 'Gerar QR Code e abrir votação'}
        </button>
      </div>
    </div>
  )
}

// ------------------------------------------------------------------ 2. votação aberta
function LivePhase() {
  const v = useVote()
  const { counts, error } = useVoteLive()
  const locked = useScreenLock((s) => s.locked)
  const act = useAction()
  const [qr, setQr] = useState('')
  const link = voteLink(v.publicUrl)

  useEffect(() => {
    let alive = true
    QRCode.toDataURL(link, { margin: 1, width: 360, errorCorrectionLevel: 'M', color: { dark: '#0d0d0f', light: '#fff4de' } })
      .then((d) => alive && setQr(d))
      .catch(() => {})
    return () => {
      alive = false
    }
  }, [link])

  const por = counts?.por_quesito ?? {}
  const max = Math.max(1, ...Object.values(por).map(Number))
  const tieBreak = v.snapshot.quesitos.some((q) => q.desempateDe && !q.fechado)

  function close() {
    if (window.confirm('Encerrar a votação? Ninguém mais conseguirá votar.')) act.run(closeVote)
  }

  return (
    <div className="two-col">
      <Card title="Votos recebidos" className="grow">
        <div className="vv-total">
          <span className="vv-big">{Number(counts?.total ?? 0)}</span>
          <span className="muted">votos no total</span>
        </div>
        {tieBreak && <Notice>Votação de desempate em andamento: só os quesitos marcados como desempate recebem votos.</Notice>}
        <div className="vv-bars">
          {v.snapshot.quesitos.map((q) => {
            const n = Number(por[q.id] ?? 0)
            return (
              <div key={q.id} className={q.fechado ? 'vv-bar closed' : 'vv-bar'}>
                <div className="vv-bar-top">
                  <span>{q.nome}</span>
                  <strong>{q.fechado ? 'encerrado' : `${n} ${n === 1 ? 'voto' : 'votos'}`}</strong>
                </div>
                <div className="vv-track">
                  <div style={{ width: `${(n / max) * 100}%` }} />
                </div>
              </div>
            )
          })}
        </div>
        {error && <Notice kind="error">Sem resposta do banco agora: {error} Tentando de novo.</Notice>}
        <p className="muted">O placar atualiza sozinho a cada poucos segundos. Cada celular vota uma vez por quesito.</p>
      </Card>

      <div className="side-col">
        <Card title="QR Code da votação">
          <div className="vv-qr">{qr ? <img src={qr} alt="QR Code da votação" /> : null}</div>
          <p className="vv-link">{link}</p>
          <div className="row">
            <button className="btn solid grow" onClick={showQr} disabled={locked}>
              QR no telão
            </button>
          </div>
        </Card>
        {act.error && <Notice kind="error">{act.error}</Notice>}
        <button className="btn ghost danger big" onClick={close} disabled={act.busy}>
          {act.busy ? 'Encerrando...' : 'Encerrar votação'}
        </button>
      </div>
    </div>
  )
}

// ------------------------------------------------------------------ 3. revelação
function RevealPhase() {
  const v = useVote()
  const locked = useScreenLock((s) => s.locked)
  const act = useAction()
  const [choice, setChoice] = useState('sorteio')

  const list = revealQuesitos(v.snapshot)
  const names = nameMap(v.snapshot)
  const index = Math.min(v.reveal.index, list.length - 1)
  const q = list[index]
  const info = quesitoInfo(q.id)
  const allDone = list.every((x) => v.reveal.done[x.id])
  const last = index === list.length - 1
  const hasVotes = info.ranked.length > 0

  function go(to) {
    if (locked || to < 0 || to >= list.length) return
    v.setRevealIndex(to)
    showRevealed(list[to].id)
  }

  function revealNow() {
    if (info.tie) {
      if (choice === 'nova') return act.run(() => startTieBreak(q.id))
      revealQuesito(q.id, choice)
    } else {
      revealQuesito(q.id, 'voto')
    }
  }

  function restart() {
    if (window.confirm('Reiniciar a votação? Todos os votos e resultados serão apagados.')) act.run(resetVote)
  }

  return (
    <div className="two-col">
      <Card title="Ordem da revelação" className="side-fixed">
        <ol className="vv-steps">
          {list.map((x, i) => {
            const d = v.reveal.done[x.id]
            return (
              <li key={x.id}>
                <button className={`vv-step ${i === index ? 'now' : ''} ${d ? 'done' : ''}`} disabled={locked} onClick={() => go(i)}>
                  <span className="vv-badge">{d ? '✓' : i + 1}</span>
                  <span className="vv-sname">{x.nome}</span>
                  <span className="muted">{d ? 'Revelado' : i === index ? 'Atual' : 'Aguardando'}</span>
                </button>
              </li>
            )
          })}
        </ol>
        <p className="muted">Dá para voltar a um quesito já revelado e mostrar de novo no telão.</p>
      </Card>

      <Card title={`Quesito ${index + 1} de ${list.length}`} className="grow">
        <div className="vv-qname">{q.nome}</div>

        {!hasVotes && !info.done && <Notice kind="info">Este quesito não recebeu nenhum voto.</Notice>}

        {hasVotes && (
          <table className="table vv-rank">
            <thead>
              <tr>
                <th>Pos.</th>
                <th>Candidato</th>
                <th>Votos</th>
              </tr>
            </thead>
            <tbody>
              {info.ranked.slice(0, 6).map((r) => (
                <tr key={r.id} className={info.done?.winners.includes(r.id) ? 'win' : ''}>
                  <td>{r.pos}º</td>
                  <td>{r.nome}</td>
                  <td>{r.votos}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {info.tie && !info.done && (
          <div className="vv-tie">
            <strong>Empate no 1º lugar: {info.top.map((t) => t.nome).join(' e ')}</strong>
            <span>Escolha como resolver antes de revelar.</span>
            {[
              ['sorteio', 'Sortear entre os empatados'],
              ['nova', 'Nova votação só entre eles'],
              ['dividir', 'Revelar todos como vencedores'],
            ].map(([id, label]) => (
              <label key={id} className={`vv-opt ${choice === id ? 'sel' : ''}`}>
                <input type="radio" name="tie" checked={choice === id} onChange={() => setChoice(id)} />
                {label}
              </label>
            ))}
          </div>
        )}

        {info.done && (
          <Notice>
            {info.done.winners.length
              ? `Revelado: ${info.done.winners.map((id) => names[id]).join(' e ')}${info.done.via === 'sorteio' ? ' (sorteado no empate)' : info.done.via === 'dividir' ? ' (título dividido)' : ''}.`
              : 'Quesito dado como sem votos.'}
          </Notice>
        )}

        {act.error && <Notice kind="error">{act.error}</Notice>}

        <div className="vv-nav">
          <button className="btn ghost" onClick={() => go(index - 1)} disabled={locked || index === 0}>
            ← Voltar
          </button>
          {!info.done && hasVotes && (
            <button className="btn solid grow" onClick={revealNow} disabled={locked || act.busy}>
              {locked ? 'TELÃO OCUPADO...' : info.tie ? (choice === 'nova' ? 'Abrir votação de desempate' : 'Resolver e revelar') : 'Revelar vencedor'}
            </button>
          )}
          {!info.done && !hasVotes && (
            <button className="btn outline grow" onClick={() => skipQuesito(q.id)} disabled={locked}>
              Pular quesito
            </button>
          )}
          {info.done && info.done.winners.length > 0 && (
            <button className="btn outline grow" onClick={() => showRevealed(q.id)} disabled={locked}>
              Mostrar de novo no telão
            </button>
          )}
          <button className="btn ghost" onClick={() => go(index + 1)} disabled={locked || last || !info.done}>
            Avançar →
          </button>
        </div>

        <div className="vv-foot">
          <button className="btn outline" onClick={showSummary} disabled={locked || !allDone}>
            Mostrar resumo no telão
          </button>
          <button className="btn ghost danger" onClick={restart} disabled={locked || act.busy}>
            Reiniciar votação
          </button>
        </div>
      </Card>
    </div>
  )
}
