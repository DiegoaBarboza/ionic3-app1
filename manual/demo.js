// Base de demonstração usada só para tirar os prints do manual.
// Parte da base dos testes de tela (e2e/mock-supabase.js) e completa com
// fornecedores, equipe, etapas, peças, encomendas, checklist, anexos,
// aprovações e histórico — tudo fictício.
import { P1, P2, P3, db } from '../e2e/mock-supabase.js';
import { MACHINE_STAGES } from '../src/data/stages.js';
import { montarSnapshot, somarHoras } from '../src/lib/aprovacao.js';

export { P1, P2, P3 };

export function demo() {
  const s = db();
  const p1 = s.projects.find((p) => p.id === P1);
  const p2 = s.projects.find((p) => p.id === P2);
  const p3 = s.projects.find((p) => p.id === P3);

  Object.assign(p1, {
    client_name: 'Rodas Brasil Autopeças',
    hourly_rate: 180,
    client_contact: 'Eng. Marcos Lima · (19) 9 0000-0000',
    data_pedido: '2026-10-28',
    cronometro_inicio: '2026-12-09T10:05:00Z'
  });
  Object.assign(p2, { client_contact: 'Ana Souza · Engenharia de Processos' });
  Object.assign(p3, {
    escopo_solicitado: 'Substituir o CLP obsoleto da prensa 400t, migrar o programa e treinar a manutenção.',
    data_pedido: '2026-08-05',
    data_inicio_agendada: '2026-08-18',
    data_termino_prevista: '2026-09-05',
    data_finalizacao: '2026-09-10',
    relatorio_pendencias: 'Cliente ainda precisa trocar o sensor de segurança da porta traseira (peça comprada por ele, prevista para outubro).',
    relatorio_sugestoes: 'Instalar nobreak no painel do CLP e incluir a prensa no plano de manutenção preventiva trimestral.',
    relatorio_dificuldades: 'Diagramas elétricos desatualizados: 2 dias a mais para levantar o painel antes da migração.',
    teve_atraso: true,
    motivo_atraso: 'Levantamento do painel elétrico sem documentação atualizada.'
  });

  // Mais jornadas e lançamentos do projeto concluído, para os totais fazerem sentido.
  ['2026-08-18', '2026-08-19', '2026-08-20', '2026-08-25', '2026-08-26'].forEach((d, i) =>
    s.hours.push({ id: 'h3-' + i, project_id: P3, date: d, start_time: '08:00', end_time: '18:00', almoco_minutos: 60, hours: 9, description: 'Migração do programa do CLP e testes de segurança.', km_ida: 45, km_volta: 45, valor_km: 1.6, pedagio: 9.8 })
  );
  s.entries.push(
    { id: 'e7', project_id: P1, type: 'gasto', category: 'pedagio', amount: 28, date: '2026-12-04', description: 'Pedágios da semana', city: 'Limeira', state: 'SP' },
    { id: 'e8', project_id: P1, type: 'receita', category: 'adiantamento', amount: 3000, date: '2026-11-05', description: 'Adiantamento para despesas' },
    { id: 'e9', project_id: P3, type: 'receita', category: 'pagamento', amount: 6300, date: '2026-09-20', description: 'Pagamento final' },
    { id: 'e10', project_id: P2, type: 'gasto', category: 'diversos', amount: 23500, date: '2026-11-25', description: 'Usinagem da base e gabaritos' }
  );
  s.faturas.push({ id: 'f3', project_id: P1, descricao: 'Medição 3 – dezembro', numero_nf: '1251', valor: 15400, data_emissao: '2026-12-08', vencimento: '2026-12-14', data_pagamento: null });

  // Cadastros
  s.fornecedores = [
    { id: 'fo1', nome: 'Usinagem Precisa Ltda', especialidade: 'Usinagem CNC e caldeiraria', contato: '(15) 3000-0000', observacoes: 'Prazo médio de 15 dias.' },
    { id: 'fo2', nome: 'EletroParts Distribuidora', especialidade: 'Componentes elétricos', contato: 'vendas@eletroparts.exemplo', observacoes: '' },
    { id: 'fo3', nome: 'RoboTech Integração', especialidade: 'Robôs e controladores', contato: '(11) 4000-0000', observacoes: 'Garantia de 12 meses.' }
  ];
  s.pessoas = [
    { id: 'pe1', nome: 'Carlos Mendes', especialidade: 'Projetista mecânico', contato: '(19) 9 1111-1111', observacoes: '' },
    { id: 'pe2', nome: 'Juliana Rocha', especialidade: 'Programadora CLP e robô', contato: '(19) 9 2222-2222', observacoes: '' },
    { id: 'pe3', nome: 'Pedro Alves', especialidade: 'Montador eletricista', contato: '(19) 9 3333-3333', observacoes: '' }
  ];

  // 12 etapas da máquina, com cronograma
  const dur = [7, 15, 12, 20, 15, 12, 10, 5, 4, 5, 3, 2];
  const status = ['concluida', 'concluida', 'concluida', 'do', 'do', 'plan', 'nao_iniciada', 'nao_iniciada', 'nao_iniciada', 'nao_iniciada', 'nao_iniciada', 'nao_iniciada'];
  const orcadas = [16, 120, 90, 24, 160, 140, 120, 40, 32, 48, 16, 8];
  const real = [['2026-10-06', '2026-10-13'], ['2026-10-14', '2026-10-30'], ['2026-10-20', '2026-11-04'], ['2026-11-05', null], ['2026-11-18', null]];
  s.project_stages = MACHINE_STAGES.map((m, i) => ({
    id: 'st' + i, project_id: P2, stage_key: m.key, stage_label: m.label, stage_order: i, status: status[i],
    duracao_dias: dur[i], horas_orcadas: orcadas[i],
    planned_start: i === 0 ? '2026-10-06' : null, planned_end: null,
    actual_start: real[i]?.[0] || null, actual_end: real[i]?.[1] || null
  }));
  s.hours = s.hours.filter((h) => h.project_id !== P2);
  [['st1', 46], ['st2', 38], ['st4', 52], ['st5', 21]].forEach(([st, total], k) => {
    const n = Math.ceil(total / 8);
    for (let i = 0; i < n; i++) {
      s.hours.push({ id: `hm${k}-${i}`, project_id: P2, stage_id: st, date: `2026-1${k < 2 ? 0 : 1}-${String(10 + i).padStart(2, '0')}`, start_time: '08:00', end_time: '17:00', almoco_minutos: 60, hours: Math.min(8, total - i * 8), description: 'Trabalho na etapa', km_ida: 0, km_volta: 0, valor_km: 0, pedagio: 0 });
    }
  });
  const pessoa = (id) => s.pessoas.find((p) => p.id === id);
  s.project_stage_team = [
    ['st1', 'pe1'], ['st2', 'pe2'], ['st4', 'pe1'], ['st4', 'pe3'], ['st5', 'pe3'], ['st6', 'pe2']
  ].map(([st, pe], i) => ({ id: 'tm' + i, project_id: P2, stage_id: st, pessoa_id: pe, papel: null, pessoas: pessoa(pe) }));

  // Encomendas e peças
  const forn = (id) => s.fornecedores.find((f) => f.id === id);
  s.encomendas = [
    { id: 'en1', project_id: P2, descricao: 'Robô de solda 6 eixos + controlador', fornecedor_id: 'fo3', tipo: 'peca_comprada', data_pedido: '2026-10-20', prazo_combinado: '2026-11-20', data_entrega: '2026-11-18', observacoes: '' },
    { id: 'en2', project_id: P2, descricao: 'Base usinada e gabaritos de fixação', fornecedor_id: 'fo1', tipo: 'usinagem_externa', data_pedido: '2026-11-03', prazo_combinado: '2026-12-02', data_entrega: null, observacoes: 'Cobrar posição semanal.' },
    { id: 'en3', project_id: P2, descricao: 'Componentes do painel elétrico', fornecedor_id: 'fo2', tipo: 'peca_comprada', data_pedido: '2026-11-25', prazo_combinado: '2026-12-16', data_entrega: null, observacoes: '' }
  ].map((e) => ({ ...e, fornecedores: forn(e.fornecedor_id) }));
  const enc = (id) => (id ? { id, descricao: s.encomendas.find((e) => e.id === id).descricao } : null);
  s.pecas = [
    ['Robô de solda 6 eixos + controlador', 1, 'un', 'comprado', 'en1', 186000, 'fo3'],
    ['Fonte de solda MIG 500A', 1, 'un', 'comprado', 'en1', 38500, 'fo3'],
    ['Base usinada em aço SAE 1020', 1, 'un', 'a_comprar', 'en2', 21800, 'fo1'],
    ['Gabarito de fixação pneumático', 2, 'un', 'a_comprar', 'en2', 6400, 'fo1'],
    ['CLP com 32 E/S digitais', 1, 'un', 'a_comprar', 'en3', 9800, 'fo2'],
    ['Cabo PP 4x2,5 mm²', 120, 'm', 'em_estoque', null, 14.9, 'fo2'],
    ['Cortina de luz de segurança', 2, 'un', 'a_comprar', 'en3', 4350, 'fo2']
  ].map(([item, quantidade, unidade, st, en, preco, fo], i) => ({
    id: 'pc' + i, project_id: P2, item, quantidade, unidade, status: st, encomenda_id: en, preco_unitario: preco, fornecedor_id: fo, observacoes: '',
    created_at: `2026-10-2${i}T10:00:00Z`, encomendas: enc(en), fornecedores: { id: fo, nome: forn(fo).nome }
  }));

  // Checklist FAT
  const itens = [
    ['Documentação', 'Diagramas elétricos atualizados (as built)', 'ok', ''],
    ['Documentação', 'Manual de operação e manutenção', 'ok', ''],
    ['Segurança (NR-12)', 'Cortinas de luz e intertravamentos testados', 'ok', ''],
    ['Segurança (NR-12)', 'Botões de emergência em todas as estações', 'nok', 'Falta botão na estação de descarga. Instalar antes da expedição.'],
    ['Mecânica', 'Pneumática: vazamentos e regulagens', 'ok', ''],
    ['Elétrica', 'Painel: identificação de cabos e bornes', 'na', 'Painel do cliente.'],
    ['Automação', 'Ciclo automático completo sem falhas (10 ciclos)', null, ''],
    ['Desempenho', 'Tempo de ciclo dentro do contratado (≤ 45 s)', null, '']
  ];
  s.checklist_itens = itens.map(([grupo, item, resultado, observacao], i) => ({ id: 'ck' + i, project_id: P2, tipo: 'fat', grupo, item, resultado, observacao, ordem: (i + 1) * 10 }));
  s.checklist_atas = [{ id: 'at1', project_id: P2, tipo: 'fat', data_teste: '2026-12-08', local_teste: 'Fábrica — Sorocaba/SP', parecer: '', participantes_cliente: 'Ana Souza, Ricardo Prado', participantes_zenite: 'Juliana Rocha, Pedro Alves', observacoes: '' }];

  // Anexos
  s.anexos = [
    ['Layout geral rev B.pdf', 'desenho', 'Layout geral rev. B', 2.4],
    ['Diagrama painel principal.pdf', 'eletrico', 'Painel principal — folhas 1 a 18', 5.1],
    ['Foto base montada.jpg', 'foto', 'Base montada na fábrica', 3.2],
    ['Proposta comercial 0457.pdf', 'proposta', 'Proposta aprovada', 0.8]
  ].map(([nome, categoria, descricao, mb], i) => ({ id: 'an' + i, project_id: P2, nome, categoria, descricao, tamanho: Math.round(mb * 1048576), mime: nome.endsWith('.jpg') ? 'image/jpeg' : 'application/pdf', path: 'demo/' + nome, created_at: `2026-11-${10 + i}T12:00:00Z` }));

  // Aprovações do cliente (uma aprovada, uma aguardando)
  const horasP1 = s.hours.filter((h) => h.project_id === P1);
  const snapNov = montarSnapshot(horasP1, '2026-11-28', '2026-11-30');
  const snapDez = montarSnapshot(horasP1, '2026-12-01', '2026-12-05');
  s.aprovacoes = [
    { id: 'ap2', project_id: P1, token: 'demo-dezembro', periodo_inicio: '2026-12-01', periodo_fim: '2026-12-05', snapshot: snapDez, total_horas: somarHoras(snapDez), status: 'pendente', criado_em: '2026-12-08T18:20:00Z' },
    { id: 'ap1', project_id: P1, token: 'demo-novembro', periodo_inicio: '2026-11-28', periodo_fim: '2026-11-30', snapshot: snapNov, total_horas: somarHoras(snapNov), status: 'aprovado', respondido_por: 'Marcos Lima', respondido_em: '2026-12-01T14:10:00Z', criado_em: '2026-12-01T11:00:00Z' }
  ];

  // Histórico (o que os gatilhos do banco teriam gravado)
  const h2 = s.hours.find((h) => h.id === 'h2');
  s.historico = [
    { id: 1, tabela: 'hours', acao: 'insert', em: '2026-12-03T22:10:00Z', registro_id: 'h2', project_id: P1, antes: null, depois: { ...h2 } },
    { id: 2, tabela: 'hours', acao: 'update', em: '2026-12-04T11:32:00Z', registro_id: 'h2', project_id: P1, campos: ['end_time', 'hours'], antes: { end_time: '18:00', hours: 10 }, depois: { end_time: '19:00', hours: 11 } },
    { id: 3, tabela: 'entries', acao: 'update', em: '2026-12-05T09:15:00Z', registro_id: 'e2', project_id: P1, campos: ['amount'], antes: { amount: 302.5 }, depois: { amount: 320.5 } },
    { id: 4, tabela: 'entries', acao: 'delete', em: '2026-12-06T16:40:00Z', registro_id: 'e-x', project_id: P1, antes: { type: 'gasto', category: 'alimentacao', amount: 42, date: '2026-12-05', description: 'Lanche (lançado em duplicidade)' }, depois: null },
    { id: 5, tabela: 'faturas', acao: 'insert', em: '2026-12-08T17:00:00Z', registro_id: 'f3', project_id: P1, antes: null, depois: s.faturas.find((f) => f.id === 'f3') }
  ];
  return s;
}
