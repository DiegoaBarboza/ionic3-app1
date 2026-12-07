import { supabase } from '../lib/supabaseClient.js';

/**
 * Fluxo de Construção de Máquinas / Células Robotizadas, validado pelo
 * Diego em 05/11/2026 (adaptado do PMBOK). Toda máquina nova é semeada
 * com essas 12 etapas fixas, na ordem. Cada etapa também é a "área"
 * usada para responsáveis e horas orçadas/apontadas.
 *
 * As cores seguem o mesmo matiz dos grupos de processo do PMBOK:
 * iniciação/planejamento em azul-ciano, execução em laranja/verde,
 * monitoramento em roxo, encerramento em cinza-escuro — só para dar
 * identidade visual a cada etapa no cronograma e nos cards.
 */
export const MACHINE_STAGES = [
  { key: 'levantamento_escopo', label: 'Levantamento & Escopo', color: '#38bdf8' },
  { key: 'projeto_mecanico', label: 'Projeto Mecânico', color: '#22d3ee' },
  { key: 'projeto_eletrico', label: 'Projeto Elétrico/Automação', color: '#a78bfa' },
  { key: 'compras_usinagem', label: 'Compras & Usinagem Externa', color: '#fbbf24' },
  { key: 'montagem_mecanica', label: 'Montagem Mecânica', color: '#fb923c' },
  { key: 'montagem_eletrica', label: 'Montagem Elétrica', color: '#f472b6' },
  { key: 'programacao', label: 'Programação (CLP, robô, IHM, visão)', color: '#34d399' },
  { key: 'testes_fat', label: 'Testes Internos / FAT', color: '#4ade80' },
  { key: 'expedicao_instalacao', label: 'Expedição & Instalação em Campo', color: '#60a5fa' },
  { key: 'comissionamento_sat', label: 'Comissionamento / SAT', color: '#818cf8' },
  { key: 'treinamento_documentacao', label: 'Treinamento & Documentação', color: '#67e8f9' },
  { key: 'encerramento', label: 'Encerramento', color: '#94a3b8' }
];

export function stageColor(stageKey) {
  return MACHINE_STAGES.find((s) => s.key === stageKey)?.color || '#94a3b8';
}

/**
 * Status de cada etapa segue o ciclo PDCA (a pedido do Diego), com dois
 * estados de borda (não iniciada / concluída) e um para bloqueio.
 */
export const STAGE_STATUS = [
  { value: 'nao_iniciada', label: 'Não iniciada', color: '#94a3b8' },
  { value: 'plan', label: 'Plan — Planejar', color: '#38bdf8' },
  { value: 'do', label: 'Do — Executar', color: '#fb923c' },
  { value: 'check', label: 'Check — Verificar', color: '#a78bfa' },
  { value: 'act', label: 'Act — Ajustar', color: '#f472b6' },
  { value: 'concluida', label: 'Concluída', color: '#4ade80' },
  { value: 'bloqueada', label: 'Bloqueada', color: '#f87171' }
];

export function stageStatusInfo(status) {
  return STAGE_STATUS.find((s) => s.value === status) || STAGE_STATUS[0];
}

export async function listStages(projectId) {
  const { data, error } = await supabase
    .from('project_stages')
    .select('*')
    .eq('project_id', projectId)
    .order('stage_order', { ascending: true });
  if (error) throw error;
  return data;
}

/**
 * Cria as 12 etapas fixas para um projeto de máquina, caso ainda não
 * existam (idempotente — seguro chamar sempre que a tela abrir).
 */
export async function ensureStagesSeeded(projectId) {
  const existing = await listStages(projectId);
  if (existing.length > 0) return existing;

  const rows = MACHINE_STAGES.map((s, i) => ({
    project_id: projectId,
    stage_key: s.key,
    stage_order: i,
    stage_label: s.label,
    status: 'nao_iniciada'
  }));
  const { data, error } = await supabase.from('project_stages').insert(rows).select();
  if (error) throw error;
  return data.sort((a, b) => a.stage_order - b.stage_order);
}

export async function updateStage(id, fields) {
  const { data, error } = await supabase.from('project_stages').update(fields).eq('id', id).select().single();
  if (error) throw error;
  return data;
}

function addDays(dateStr, days) {
  const d = new Date(dateStr + 'T00:00:00');
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

/**
 * Recalcula o cronograma em cadeia: a etapa 0 usa seu planned_start como
 * âncora (digitado pelo Diego); cada etapa seguinte começa no dia seguinte
 * ao fim da etapa anterior — usando o fim REAL (actual_end) quando a etapa
 * anterior já terminou (o que empurra tudo pra frente automaticamente se
 * atrasou), ou o fim previsto quando ainda não terminou. O fim previsto de
 * cada etapa é início + duracao_dias - 1. Função pura: só calcula, quem
 * chama decide o que persistir.
 */
export function recalcSchedule(stagesSorted) {
  let cursor = null;
  return stagesSorted.map((s, i) => {
    const duracao = Number(s.duracao_dias) || 0;
    let plannedStart = i === 0 ? s.planned_start || null : cursor;
    let plannedEnd = s.planned_end || null;
    if (plannedStart && duracao > 0) {
      plannedEnd = addDays(plannedStart, duracao - 1);
    }
    const effectiveEnd = s.actual_end || plannedEnd;
    // Se esta etapa não tem fim calculável (sem duração e sem fim real),
    // as etapas seguintes também ficam sem data prevista — não dá pra
    // "pular" uma etapa desconhecida e ainda assim confiar na data.
    cursor = effectiveEnd ? addDays(effectiveEnd, 1) : null;
    return { ...s, planned_start: plannedStart, planned_end: plannedEnd };
  });
}

/** Recalcula e grava no banco só as etapas cuja data prevista mudou. */
export async function recalcAndSaveSchedule(stagesSorted) {
  const recalculated = recalcSchedule(stagesSorted);
  const changed = recalculated.filter((s, i) => {
    const orig = stagesSorted[i];
    return s.planned_start !== orig.planned_start || s.planned_end !== orig.planned_end;
  });
  for (const s of changed) {
    await updateStage(s.id, { planned_start: s.planned_start, planned_end: s.planned_end });
  }
  return recalculated;
}

/** Soma de horas já apontadas (tabela hours.stage_id) para uma etapa. */
export async function sumHoursByStage(projectId) {
  const { data, error } = await supabase.from('hours').select('stage_id, hours').eq('project_id', projectId);
  if (error) throw error;
  const totals = {};
  for (const h of data) {
    if (!h.stage_id) continue;
    totals[h.stage_id] = (totals[h.stage_id] || 0) + (Number(h.hours) || 0);
  }
  return totals;
}
