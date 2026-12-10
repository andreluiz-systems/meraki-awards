-- Meraki Awards: banco da votação.
-- Como usar: Supabase > SQL Editor > New query > cole este arquivo inteiro > Run.
--
-- ANTES DE RODAR: troque a senha de exemplo (procure por "SENHA DO OPERADOR" mais abaixo).
-- É a senha que o painel pede para abrir, encerrar e ver os resultados da votação.
-- Pode rodar de novo sem medo: nada é apagado, só recriado quando falta.

-- ---------------------------------------------------------------- tabelas
-- Uma única linha: o estado da votação e a configuração (quesitos e candidatos).
create table if not exists public.votacao (
  id          int primary key default 1 check (id = 1),
  estado      text not null default 'rascunho' check (estado in ('rascunho', 'aberta', 'encerrada')),
  config      jsonb not null default '{"quesitos": [], "candidatos": []}'::jsonb,
  senha_hash  text not null,
  atualizado  timestamptz not null default now()
);

-- Um voto por aparelho (eleitor) em cada quesito.
create table if not exists public.votos (
  id        bigserial primary key,
  quesito   text not null,
  candidato text not null,
  eleitor   text not null,
  criado    timestamptz not null default now(),
  unique (eleitor, quesito)
);

-- Ninguém lê nem escreve nas tabelas diretamente. Tudo passa pelas funções abaixo.
alter table public.votacao enable row level security;
alter table public.votos enable row level security;
revoke all on public.votacao from anon, authenticated;
revoke all on public.votos from anon, authenticated;

-- SENHA DO OPERADOR: troque o texto entre aspas simples.
insert into public.votacao (id, senha_hash)
values (1, encode(sha256(convert_to('TROQUE-ESTA-SENHA', 'UTF8')), 'hex'))
on conflict (id) do nothing;

-- ---------------------------------------------------------------- apoio
-- Confere a senha. Erra? Espera meio segundo, para atrapalhar tentativas em sequência.
create or replace function public.checar_senha(p_senha text)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  ok boolean;
begin
  select senha_hash = encode(sha256(convert_to(coalesce(p_senha, ''), 'UTF8')), 'hex')
    into ok from public.votacao where id = 1;
  if ok is distinct from true then
    perform pg_sleep(0.5);
    return false;
  end if;
  return true;
end;
$$;

-- ---------------------------------------------------------------- convidados
-- Qualquer celular pode ler o estado e a configuração (nunca os votos).
create or replace function public.get_votacao()
returns jsonb
language sql
security definer
set search_path = public
stable
as $$
  select jsonb_build_object('estado', estado, 'config', config) from public.votacao where id = 1;
$$;

-- Registra um voto. Respostas: ok, ja_votou, encerrada, quesito_fechado, invalido.
create or replace function public.registrar_voto(p_eleitor text, p_quesito text, p_candidato text)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_estado text;
  v_config jsonb;
  v_q      jsonb;
  v_linhas int;
begin
  if p_eleitor is null or length(p_eleitor) < 8 or length(p_eleitor) > 64
     or p_quesito is null or p_candidato is null then
    return 'invalido';
  end if;

  select estado, config into v_estado, v_config from public.votacao where id = 1;
  if v_estado is distinct from 'aberta' then
    return 'encerrada';
  end if;

  select e into v_q from jsonb_array_elements(v_config -> 'quesitos') as e where e ->> 'id' = p_quesito limit 1;
  if v_q is null then
    return 'invalido';
  end if;
  if coalesce((v_q ->> 'fechado')::boolean, false) then
    return 'quesito_fechado';
  end if;

  -- O candidato precisa existir na lista geral e, se o quesito tiver lista própria, estar nela.
  if not exists (select 1 from jsonb_array_elements(v_config -> 'candidatos') as c where c ->> 'id' = p_candidato) then
    return 'invalido';
  end if;
  if jsonb_typeof(v_q -> 'candidatos') = 'array' and jsonb_array_length(v_q -> 'candidatos') > 0
     and not (v_q -> 'candidatos') ? p_candidato then
    return 'invalido';
  end if;

  insert into public.votos (quesito, candidato, eleitor)
  values (p_quesito, p_candidato, p_eleitor)
  on conflict (eleitor, quesito) do nothing;
  get diagnostics v_linhas = row_count;

  if v_linhas = 0 then
    return 'ja_votou';
  end if;
  return 'ok';
end;
$$;

-- ---------------------------------------------------------------- operador
-- Todas pedem a senha. Respondem 'senha_incorreta' quando ela não confere.

-- Testa a conexão e a senha.
create or replace function public.admin_testar(p_senha text)
returns text
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.checar_senha(p_senha) then return 'senha_incorreta'; end if;
  return 'ok';
end;
$$;

-- Abre uma votação nova: apaga os votos antigos, grava os quesitos e candidatos e deixa aberta.
create or replace function public.admin_abrir(p_senha text, p_config jsonb)
returns text
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.checar_senha(p_senha) then return 'senha_incorreta'; end if;
  if p_config is null or jsonb_typeof(p_config -> 'quesitos') is distinct from 'array'
     or jsonb_typeof(p_config -> 'candidatos') is distinct from 'array' then
    return 'config_invalida';
  end if;
  delete from public.votos where true;
  update public.votacao set config = p_config, estado = 'aberta', atualizado = now() where id = 1;
  return 'ok';
end;
$$;

-- Troca a configuração sem apagar os votos (usada no desempate e para fechar quesitos).
create or replace function public.admin_atualizar_config(p_senha text, p_config jsonb)
returns text
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.checar_senha(p_senha) then return 'senha_incorreta'; end if;
  if p_config is null or jsonb_typeof(p_config -> 'quesitos') is distinct from 'array'
     or jsonb_typeof(p_config -> 'candidatos') is distinct from 'array' then
    return 'config_invalida';
  end if;
  update public.votacao set config = p_config, atualizado = now() where id = 1;
  return 'ok';
end;
$$;

-- Abre ou encerra a votação.
create or replace function public.admin_estado(p_senha text, p_estado text)
returns text
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.checar_senha(p_senha) then return 'senha_incorreta'; end if;
  if p_estado not in ('aberta', 'encerrada') then return 'estado_invalido'; end if;
  update public.votacao set estado = p_estado, atualizado = now() where id = 1;
  return 'ok';
end;
$$;

-- Quantos votos já chegaram, no total e por quesito (sem nomes).
create or replace function public.admin_contagem(p_senha text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_estado text;
  v_por    jsonb;
  v_total  bigint;
begin
  if not public.checar_senha(p_senha) then return jsonb_build_object('erro', 'senha_incorreta'); end if;
  select estado into v_estado from public.votacao where id = 1;
  select coalesce(jsonb_object_agg(quesito, n), '{}'::jsonb), coalesce(sum(n), 0)
    into v_por, v_total
    from (select quesito, count(*) as n from public.votos group by quesito) t;
  return jsonb_build_object('estado', v_estado, 'total', v_total, 'por_quesito', v_por);
end;
$$;

-- Votos de cada candidato em cada quesito.
create or replace function public.admin_resultado(p_senha text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_res jsonb;
begin
  if not public.checar_senha(p_senha) then return jsonb_build_object('erro', 'senha_incorreta'); end if;
  select coalesce(jsonb_object_agg(quesito, cands), '{}'::jsonb) into v_res
    from (
      select quesito, jsonb_object_agg(candidato, n) as cands
        from (select quesito, candidato, count(*) as n from public.votos group by quesito, candidato) a
       group by quesito
    ) b;
  return jsonb_build_object('por_quesito', v_res);
end;
$$;

-- Volta ao zero: apaga votos e configuração.
create or replace function public.admin_reiniciar(p_senha text)
returns text
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.checar_senha(p_senha) then return 'senha_incorreta'; end if;
  delete from public.votos where true;
  update public.votacao
     set estado = 'rascunho', config = '{"quesitos": [], "candidatos": []}'::jsonb, atualizado = now()
   where id = 1;
  return 'ok';
end;
$$;

-- ---------------------------------------------------------------- permissões
-- Só as funções públicas ficam abertas ao celular. checar_senha fica fechada.
revoke all on function public.checar_senha(text) from public, anon, authenticated;

revoke all on function public.get_votacao() from public;
revoke all on function public.registrar_voto(text, text, text) from public;
revoke all on function public.admin_testar(text) from public;
revoke all on function public.admin_abrir(text, jsonb) from public;
revoke all on function public.admin_atualizar_config(text, jsonb) from public;
revoke all on function public.admin_estado(text, text) from public;
revoke all on function public.admin_contagem(text) from public;
revoke all on function public.admin_resultado(text) from public;
revoke all on function public.admin_reiniciar(text) from public;

grant execute on function public.get_votacao() to anon, authenticated;
grant execute on function public.registrar_voto(text, text, text) to anon, authenticated;
grant execute on function public.admin_testar(text) to anon, authenticated;
grant execute on function public.admin_abrir(text, jsonb) to anon, authenticated;
grant execute on function public.admin_atualizar_config(text, jsonb) to anon, authenticated;
grant execute on function public.admin_estado(text, text) to anon, authenticated;
grant execute on function public.admin_contagem(text) to anon, authenticated;
grant execute on function public.admin_resultado(text) to anon, authenticated;
grant execute on function public.admin_reiniciar(text) to anon, authenticated;
