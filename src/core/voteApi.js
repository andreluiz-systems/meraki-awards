// Conversa com o banco da votação (Supabase), só por fetch: sem biblioteca, sem login.
// Os dois valores vêm do arquivo .env na hora do build (veja o README).
const BASE = String(import.meta.env.VITE_SUPABASE_URL ?? '').replace(/\/+$/, '')
const KEY = String(import.meta.env.VITE_SUPABASE_KEY ?? '')

export const isVoteConfigured = () => Boolean(BASE && KEY)

export class VoteApiError extends Error {
  constructor(message, code) {
    super(message)
    this.code = code
  }
}

async function rpc(fn, args = {}, timeout = 8000) {
  if (!isVoteConfigured()) {
    throw new VoteApiError('A conexão com o Supabase não foi configurada (arquivo .env). Veja o README.', 'config')
  }
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), timeout)
  try {
    const headers = { 'Content-Type': 'application/json', apikey: KEY }
    // As chaves novas (sb_publishable_...) não são JWT e não vão no Authorization. As antigas (anon) vão.
    if (KEY.startsWith('eyJ')) headers.Authorization = `Bearer ${KEY}`
    const res = await fetch(`${BASE}/rest/v1/rpc/${fn}`, {
      method: 'POST',
      headers,
      body: JSON.stringify(args),
      signal: ctrl.signal,
    })
    if (res.status === 404) {
      throw new VoteApiError('O banco ainda não foi preparado. Rode o arquivo supabase/schema.sql no Supabase.', 'schema')
    }
    if (res.status === 401 || res.status === 403) {
      throw new VoteApiError('O Supabase recusou a chave. Confira VITE_SUPABASE_KEY no arquivo .env.', 'chave')
    }
    if (!res.ok) throw new VoteApiError(`O servidor respondeu com erro ${res.status}.`, 'http')
    return await res.json()
  } catch (e) {
    if (e instanceof VoteApiError) throw e
    if (e?.name === 'AbortError') throw new VoteApiError('O servidor demorou demais para responder.', 'timeout')
    throw new VoteApiError('Sem conexão com a internet.', 'rede')
  } finally {
    clearTimeout(timer)
  }
}

// ---- convidados (celular)
export const fetchVotacao = () => rpc('get_votacao')
export const sendVote = (eleitor, quesito, candidato) =>
  rpc('registrar_voto', { p_eleitor: eleitor, p_quesito: quesito, p_candidato: candidato })

// ---- operador (pedem a senha)
export const adminTestar = (senha) => rpc('admin_testar', { p_senha: senha })
export const adminAbrir = (senha, config) => rpc('admin_abrir', { p_senha: senha, p_config: config })
export const adminAtualizarConfig = (senha, config) => rpc('admin_atualizar_config', { p_senha: senha, p_config: config })
export const adminEstado = (senha, estado) => rpc('admin_estado', { p_senha: senha, p_estado: estado })
export const adminContagem = (senha) => rpc('admin_contagem', { p_senha: senha })
export const adminResultado = (senha) => rpc('admin_resultado', { p_senha: senha })
export const adminReiniciar = (senha) => rpc('admin_reiniciar', { p_senha: senha })
