// Aprovação do relatório de horas pelo cliente: regras "puras" (sem rede).
import { formatDate, formatHoras } from './calc.js';

/** Campos da jornada que o cliente vê e que contam como "mudou depois do envio". */
const CAMPOS = ['id', 'date', 'start_time', 'end_time', 'lunch', 'almoco_minutos', 'hours', 'description', 'km_ida', 'km_volta', 'pedagio'];
const NUMERICOS = new Set(['hours', 'km_ida', 'km_volta', 'pedagio', 'almoco_minutos']);

export const STATUS_APROVACAO = {
  pendente: { label: 'Aguardando o cliente', tone: 'signal' },
  aprovado: { label: 'Aprovado', tone: 'positive' },
  contestado: { label: 'Pediu correção', tone: 'negative' },
  cancelado: { label: 'Cancelado', tone: '' }
};

function noPeriodo(h, inicio, fim) {
  return (!inicio || h.date >= inicio) && (!fim || h.date <= fim);
}

/** "Foto" das jornadas do período, como o cliente vai ver. Ignora o que ainda não subiu para o servidor. */
export function montarSnapshot(hours, inicio, fim) {
  return (hours || [])
    .filter((h) => !h._pendente && noPeriodo(h, inicio, fim))
    .sort((a, b) => a.date.localeCompare(b.date) || String(a.start_time).localeCompare(String(b.start_time)))
    .map((h) => Object.fromEntries(CAMPOS.map((c) => [c, h[c] ?? null])));
}

export function somarHoras(jornadas) {
  return Math.round((jornadas || []).reduce((acc, h) => acc + (Number(h.hours) || 0), 0) * 100) / 100;
}

function igual(c, a, b) {
  if (NUMERICOS.has(c)) return (Number(a) || 0) === (Number(b) || 0);
  return String(a ?? '') === String(b ?? '');
}

/**
 * O que mudou nas jornadas do período depois que o link foi enviado.
 * Se algo mudou, a aprovação do cliente não vale mais para o relatório atual.
 */
export function divergencias(aprovacao, hoursAtuais) {
  const antes = new Map((aprovacao.snapshot || []).map((h) => [h.id, h]));
  const agora = new Map(montarSnapshot(hoursAtuais, aprovacao.periodo_inicio, aprovacao.periodo_fim).map((h) => [h.id, h]));
  const alteradas = [];
  const removidas = [];
  const novas = [];
  for (const [id, h] of antes) {
    const atual = agora.get(id);
    if (!atual) removidas.push(h);
    else if (CAMPOS.some((c) => !igual(c, h[c], atual[c]))) alteradas.push(atual);
  }
  for (const [id, h] of agora) if (!antes.has(id)) novas.push(h);
  return { alteradas, removidas, novas, total: alteradas.length + removidas.length + novas.length };
}

export function descreverPeriodo(inicio, fim) {
  if (inicio && fim) return `${formatDate(inicio)} a ${formatDate(fim)}`;
  if (inicio) return `a partir de ${formatDate(inicio)}`;
  if (fim) return `até ${formatDate(fim)}`;
  return 'todas as jornadas';
}

export function linkAprovacao(token, origem = globalThis.location?.origin || '') {
  return `${origem}/aprovar/${token}`;
}

export function textoConvite(project, aprovacao, link) {
  return (
    `Olá! Segue o relatório de horas do projeto ${project.name} ` +
    `(${descreverPeriodo(aprovacao.periodo_inicio, aprovacao.periodo_fim)}, ${formatHoras(aprovacao.total_horas)}) ` +
    `para sua conferência e aprovação:\n${link}`
  );
}

/** Aprovação válida para imprimir junto do relatório: aprovada, mesmo período e nada mudou depois. */
export function aprovacaoValida(aprovacoes, hours, inicio, fim) {
  return (aprovacoes || []).find(
    (a) =>
      a.status === 'aprovado' &&
      (a.periodo_inicio || null) === (inicio || null) &&
      (a.periodo_fim || null) === (fim || null) &&
      divergencias(a, hours).total === 0
  );
}
