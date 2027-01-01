-- Carreira Contábil RPG (v2) — Permissões, RLS e Auditoria da Camada Gold
-- Pré-requisito: schemas lake_raw, lake_trusted, lake_refined e lake_audit já criados
-- e 50 questões carregadas (PILOT-001 + LOTE-002 + LOTE-003 + LOTE-004 + LOTE-005).

begin;

-- 1) Acesso mínimo para o cliente web (chave anon)
grant usage on schema lake_refined, lake_trusted, rpg_v2 to anon;
grant select on lake_refined.question_bank_snapshot to anon;
grant select, insert, update on rpg_v2.user_progress to anon;
grant insert on lake_trusted.attempt_events_fact to anon;

-- Ajuste os tipos da assinatura caso o seu evaluate_cycle use outro tipo (ex.: bigint/smallint)
grant execute on function lake_refined.evaluate_cycle(text, integer) to anon;

-- 2) RLS de leitura apenas para questões ativas na Gold
alter table lake_refined.question_bank_snapshot enable row level security;

drop policy if exists "anon_read_active_snapshot" on lake_refined.question_bank_snapshot;
create policy "anon_read_active_snapshot"
  on lake_refined.question_bank_snapshot
  for select
  to anon
  using (is_active is true);

commit;

-- 3) Conferência de integridade (rode separadamente no SQL Editor se quiser auditar)
select count(*) as total_gold from lake_refined.question_bank_snapshot;

select subject_code, count(*) as qtd
from lake_refined.question_bank_snapshot
group by subject_code
order by subject_code;

select batch_id, count(*) as qtd
from lake_refined.question_bank_snapshot
group by batch_id
order by batch_id;

select count(*) as logs_nao_reconciliados
from lake_audit.ingest_run_logs
where rows_read <> rows_accepted + rows_rejected;