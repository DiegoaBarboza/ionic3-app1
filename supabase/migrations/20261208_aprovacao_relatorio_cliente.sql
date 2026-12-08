-- Aplicada no projeto em 08/12/2026 (MCP apply_migration "aprovacao_relatorio_cliente").
-- Aprovação do relatório de horas pelo cliente, por link sem login.
create table if not exists public.aprovacoes (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  token text not null unique default replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''),
  periodo_inicio date,
  periodo_fim date,
  snapshot jsonb not null,
  total_horas numeric not null default 0,
  status text not null default 'pendente' check (status in ('pendente', 'aprovado', 'contestado', 'cancelado')),
  respondido_por text,
  respondido_em timestamptz,
  respondido_agente text,
  comentario text,
  criado_em timestamptz not null default now()
);
create index if not exists aprovacoes_projeto_idx on public.aprovacoes (project_id, criado_em desc);
alter table public.aprovacoes enable row level security;
create policy "Somente usuario logado" on public.aprovacoes
  for all using ((select auth.role()) = 'authenticated') with check ((select auth.role()) = 'authenticated');

create or replace function public.aprovacao_ver(p_token text)
returns jsonb language sql stable security definer set search_path = public, pg_temp as $$
  select jsonb_build_object(
    'projeto', p.name, 'cliente', p.client_name, 'local', p.location,
    'periodo_inicio', a.periodo_inicio, 'periodo_fim', a.periodo_fim,
    'jornadas', a.snapshot, 'total_horas', a.total_horas, 'status', a.status,
    'respondido_por', a.respondido_por, 'respondido_em', a.respondido_em,
    'comentario', a.comentario, 'criado_em', a.criado_em)
  from public.aprovacoes a join public.projects p on p.id = a.project_id
  where length(p_token) >= 40 and a.token = p_token;
$$;

create or replace function public.aprovacao_responder(p_token text, p_nome text, p_decisao text, p_comentario text default null)
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare a public.aprovacoes;
begin
  if p_decisao not in ('aprovado', 'contestado') then raise exception 'Decisão inválida'; end if;
  if coalesce(trim(p_nome), '') = '' then raise exception 'Informe seu nome'; end if;
  if p_decisao = 'contestado' and coalesce(trim(p_comentario), '') = '' then
    raise exception 'Explique o que precisa ser corrigido';
  end if;
  select * into a from public.aprovacoes where length(p_token) >= 40 and token = p_token for update;
  if not found then raise exception 'Link inválido ou expirado'; end if;
  if a.status <> 'pendente' then raise exception 'Este relatório já foi respondido ou foi cancelado'; end if;
  update public.aprovacoes
     set status = p_decisao,
         respondido_por = left(trim(p_nome), 120),
         comentario = left(nullif(trim(coalesce(p_comentario, '')), ''), 2000),
         respondido_em = now(),
         respondido_agente = left(current_setting('request.headers', true)::json ->> 'user-agent', 300)
   where id = a.id;
  return public.aprovacao_ver(p_token);
end; $$;

revoke all on function public.aprovacao_ver(text) from public;
revoke all on function public.aprovacao_responder(text, text, text, text) from public;
grant execute on function public.aprovacao_ver(text) to anon, authenticated;
grant execute on function public.aprovacao_responder(text, text, text, text) to anon, authenticated;
