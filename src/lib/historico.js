// Histórico de alterações (tabela `historico`, escrita por trigger no banco).
// Aqui só a parte "pura": nomes dos campos, formatação e resumo por registro.
import { formatAlmoco, formatDateShort, formatHoras, formatMoney } from './calc.js';

export const NOME_TABELA = { hours: 'Jornada', entries: 'Lançamento', faturas: 'Fatura' };

const CAMPOS = {
  hours: {
    date: 'Data',
    start_time: 'Início',
    end_time: 'Fim',
    lunch: 'Almoço',
    almoco_minutos: 'Almoço',
    hours: 'Horas',
    description: 'Descrição',
    km_ida: 'KM ida',
    km_volta: 'KM volta',
    valor_km: 'Valor do KM',
    pedagio: 'Pedágio',
    stage_id: 'Área'
  },
  entries: {
    type: 'Tipo',
    category: 'Categoria',
    amount: 'Valor',
    date: 'Data',
    description: 'Descrição',
    city: 'Cidade',
    state: 'UF',
    receipt_url: 'Comprovante'
  },
  faturas: {
    descricao: 'Descrição',
    numero_nf: 'Nº da NF',
    valor: 'Valor',
    data_emissao: 'Emissão',
    vencimento: 'Vencimento',
    data_pagamento: 'Pagamento',
    observacoes: 'Observações'
  }
};

// campos técnicos que não interessam a quem lê o histórico
const IGNORAR = new Set(['id', 'project_id', 'created_at', 'entry_id', 'lunch']);
const DINHEIRO = new Set(['amount', 'valor', 'pedagio', 'valor_km']);
const DATAS = new Set(['date', 'data_emissao', 'vencimento', 'data_pagamento']);
const KM = new Set(['km_ida', 'km_volta']);

export function nomeCampo(tabela, campo) {
  return CAMPOS[tabela]?.[campo] || campo;
}

export function formatarValor(campo, valor) {
  if (valor === null || valor === undefined || valor === '') return '—';
  if (DINHEIRO.has(campo)) return formatMoney(valor);
  if (DATAS.has(campo)) return formatDateShort(String(valor));
  if (KM.has(campo)) return `${Number(valor) || 0} km`;
  if (campo === 'hours') return formatHoras(valor);
  if (campo === 'almoco_minutos') return formatAlmoco(Number(valor));
  if (campo === 'start_time' || campo === 'end_time') return String(valor).slice(0, 5);
  if (campo === 'type') return valor === 'receita' ? 'Receita' : valor === 'gasto' ? 'Gasto' : String(valor);
  if (campo === 'receipt_url') return 'anexado';
  if (typeof valor === 'boolean') return valor ? 'sim' : 'não';
  return String(valor);
}

/** Lista legível das mudanças de uma linha do histórico. */
export function mudancas(linha) {
  if (linha.acao !== 'update') return [];
  return (linha.campos || [])
    .filter((c) => !IGNORAR.has(c))
    .map((c) => ({
      campo: c,
      nome: nomeCampo(linha.tabela, c),
      antes: formatarValor(c, linha.antes?.[c]),
      depois: formatarValor(c, linha.depois?.[c])
    }));
}

/** Uma frase curta para identificar o registro (para exclusões, que não existem mais na tela). */
export function rotuloRegistro(linha) {
  const r = linha.depois || linha.antes || {};
  if (linha.tabela === 'hours') return [r.date && formatDateShort(r.date), r.hours != null && formatHoras(r.hours)].filter(Boolean).join(' · ');
  if (linha.tabela === 'entries') return [r.date && formatDateShort(r.date), r.description || r.category, r.amount != null && formatMoney(r.amount)].filter(Boolean).join(' · ');
  if (linha.tabela === 'faturas') return [r.descricao, r.valor != null && formatMoney(r.valor)].filter(Boolean).join(' · ');
  return '';
}

/**
 * Por registro: quantas edições "de verdade" (com algum campo visível
 * alterado) e quando foi a última. Serve para o selo "editada em …".
 */
export function edicoesPorRegistro(historico) {
  const mapa = {};
  for (const linha of historico || []) {
    if (linha.acao !== 'update' || mudancas(linha).length === 0) continue;
    const atual = mapa[linha.registro_id] || { qtd: 0, ultima: null };
    atual.qtd += 1;
    if (!atual.ultima || linha.em > atual.ultima) atual.ultima = linha.em;
    mapa[linha.registro_id] = atual;
  }
  return mapa;
}

export function formatarQuando(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  return d.toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }).replace(',', ' às');
}
