-- Aplicada no projeto em 08/12/2026 (ver MCP apply_migration "historico_alteracoes").
-- Histórico de alterações: cada criação, edição e exclusão de jornada,
-- lançamento e fatura fica registrada com o valor antes e depois.
-- Só triggers escrevem aqui; ninguém (nem o app) consegue editar ou apagar.
create table if not exists public.historico (
  id bigserial primary key,
  tabela text not null,
  registro_id uuid not null,
  project_id uuid,
  acao text not null check (acao in ('insert', 'update', 'delete')),
  campos text[],
  antes jsonb,
  depois jsonb,
  usuario uuid,
  em timestamptz not null default now()
);

create index if not exists historico_registro_idx on public.historico (tabela, registro_id, em desc);
create index if not exists historico_projeto_idx on public.historico (project_id, em desc);

alter table public.historico enable row level security;
create policy "Ler historico" on public.historico
  for select using ((select auth.role()) = 'authenticated');

create or replace function public.registrar_historico()
returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
declare a jsonb; d jsonb; alterados text[];
begin
  if tg_op = 'UPDATE' then
    a := to_jsonb(old); d := to_jsonb(new);
    select array_agg(k order by k) into alterados from jsonb_object_keys(d) as k where a -> k is distinct from d -> k;
    if alterados is null then return new; end if;
    insert into public.historico (tabela, registro_id, project_id, acao, campos, antes, depois, usuario)
    values (tg_table_name, new.id, new.project_id, 'update', alterados,
      (select jsonb_object_agg(k, a -> k) from unnest(alterados) as k),
      (select jsonb_object_agg(k, d -> k) from unnest(alterados) as k), auth.uid());
    return new;
  elsif tg_op = 'INSERT' then
    insert into public.historico (tabela, registro_id, project_id, acao, depois, usuario)
    values (tg_table_name, new.id, new.project_id, 'insert', to_jsonb(new), auth.uid());
    return new;
  else
    insert into public.historico (tabela, registro_id, project_id, acao, antes, usuario)
    values (tg_table_name, old.id, old.project_id, 'delete', to_jsonb(old), auth.uid());
    return old;
  end if;
end; $$;

revoke all on function public.registrar_historico() from public, anon, authenticated;

create trigger historico_hours after insert or update or delete on public.hours for each row execute function public.registrar_historico();
create trigger historico_entries after insert or update or delete on public.entries for each row execute function public.registrar_historico();
create trigger historico_faturas after insert or update or delete on public.faturas for each row execute function public.registrar_historico();
