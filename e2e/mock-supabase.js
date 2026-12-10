// Supabase simulado em memória para os testes de tela (e2e).
// Responde à API REST (PostgREST) e às funções que o app usa, e imita os
// gatilhos do banco que gravam o histórico de alterações.

export const P1 = '11111111-1111-1111-1111-111111111111';
export const P2 = '22222222-2222-2222-2222-222222222222';
export const P3 = '33333333-3333-3333-3333-333333333333';

export function db() {
  const projects = [
    { id: P1, name: 'Linha robótica de montagem de rodas', client_name: 'Cliente Automotivo', location: 'Itirapina - SP', client_contact: 'Fulano', hourly_rate: 110, total_hours_sold: 320, tipo_projeto: 'servico', status: 'andamento', tipo_controle_horas: 'contratado', almoco_padrao_minutos: 60, created_at: '2026-11-01T10:00:00Z', escopo_solicitado: 'Integração da célula de montagem de rodas, testes e ramp-up.', data_inicio_agendada: '2026-11-04', data_termino_prevista: '2026-12-15' },
    { id: P2, name: 'Célula de solda MIG – Linha 3', client_name: 'Metalúrgica Exemplo', location: 'Sorocaba - SP', hourly_rate: 0, total_hours_sold: 0, valor_fixo_projeto: 480000, tipo_projeto: 'maquina', status: 'andamento', created_at: '2026-10-01T10:00:00Z' },
    { id: P3, name: 'Retrofit CLP prensa 400t', client_name: 'Forjaria Modelo', location: 'Jundiaí - SP', hourly_rate: 140, total_hours_sold: 60, tipo_projeto: 'servico', status: 'concluido', created_at: '2026-08-01T10:00:00Z' }
  ];
  const desc = [
    'Continuação do ramp up, ajustes de câmera na OP10 e OP15 e montagem da estrutura de monitoramento a pedido do cliente.',
    'Testes em automático nas estações e no transfer de entrada. Dois ciclos completos com peças para validar movimentos.',
    'Início do ramp up: a OP10 apresentou problema na câmera de inspeção, foi feito bypass para rodar a célula; OP30 com falha na inserção de pneus devido à aplicação de sabão.',
    'Ajuste mecânico das OP20, OP30, OP40A e OP40B; alinhamento da OP50 dos servos inferior e superior.'
  ];
  const hours = [];
  const dias = ['2026-12-05', '2026-12-04', '2026-12-03', '2026-12-02', '2026-12-01', '2026-11-30', '2026-11-29', '2026-11-28'];
  dias.forEach((d, i) => {
    hours.push({ id: 'h' + i, project_id: P1, date: d, start_time: '07:00', end_time: i % 3 ? '19:00' : '17:30', lunch: true, almoco_minutos: 60, hours: i % 3 ? 11 : 9.5, description: desc[i % desc.length], km_ida: i === 5 ? 0 : 30, km_volta: i === 5 ? 0 : 30, valor_km: i === 5 ? 0 : 1.6, pedagio: i % 2 ? 14 : 0, stage_id: null });
  });
  hours.push({ id: 'hm1', project_id: P2, date: '2026-12-03', start_time: '08:00', end_time: '17:00', almoco_minutos: 60, hours: 8, description: 'Montagem do quadro elétrico', km_ida: 0, km_volta: 0, valor_km: 0, pedagio: 0, stage_id: 's1' });
  const entries = [
    { id: 'e1', project_id: P1, type: 'receita', category: 'pagamento', amount: 12000, date: '2026-11-20', description: 'Medição 1' },
    { id: 'e2', project_id: P1, type: 'gasto', category: 'combustivel', amount: 320.5, date: '2026-12-02', description: 'Abastecimento', city: 'Itirapina', state: 'SP' },
    { id: 'e3', project_id: P1, type: 'gasto', category: 'alimentacao', amount: 58.9, date: '2026-12-03', description: 'Almoço', city: 'Itirapina', state: 'SP' },
    { id: 'e4', project_id: P1, type: 'gasto', category: 'hospedagem', amount: 890, date: '2026-12-01', description: 'Hotel semana', city: 'Rio Claro', state: 'SP' },
    { id: 'e5', project_id: P2, type: 'receita', category: 'pagamento', amount: 144000, date: '2026-10-10', description: 'Sinal 30%' },
    { id: 'e6', project_id: P2, type: 'gasto', category: 'diversos', amount: 87000, date: '2026-11-10', description: 'Robô e controlador' }
  ];
  const faturas = [
    { id: 'f1', project_id: P1, descricao: 'Medição 2 – novembro', numero_nf: '1234', valor: 18000, data_emissao: '2026-11-30', vencimento: '2026-12-01', data_pagamento: null },
    { id: 'f2', project_id: P1, descricao: 'Medição 1', numero_nf: '1201', valor: 12000, data_emissao: '2026-11-05', vencimento: '2026-11-20', data_pagamento: '2026-11-20', entry_id: 'e1' }
  ];
  const project_stages = [
    { id: 's1', project_id: P2, stage_key: 'eletrica', stage_label: 'Elétrica', ordem: 1, horas_orcadas: 120, status: 'andamento' },
    { id: 's2', project_id: P2, stage_key: 'mecanica', stage_label: 'Mecânica', ordem: 2, horas_orcadas: 200, status: 'andamento' }
  ];
  return { projects, hours, entries, faturas, project_stages, project_stage_team: [], encomendas: [], pecas: [], pessoas: [], fornecedores: [], anexos: [], checklist_itens: [], checklist_atas: [], push_subscriptions: [], historico: [], aprovacoes: [] };
}

function filtra(rows, params) {
  let out = rows;
  for (const [k, v] of params) {
    if (['select', 'order', 'limit', 'offset', 'columns'].includes(k)) continue;
    const m = /^(eq|neq|gte|lte|lt|gt|is|in|not)\.(.*)$/.exec(v);
    if (!m) continue;
    const [, op, val] = m;
    out = out.filter((r) => {
      const x = r[k] == null ? null : String(r[k]);
      if (op === 'eq') return x === val;
      if (op === 'neq') return x !== val;
      if (op === 'gte') return x != null && x >= val;
      if (op === 'lte') return x != null && x <= val;
      if (op === 'lt') return x != null && x < val;
      if (op === 'gt') return x != null && x > val;
      if (op === 'is') return val === 'null' ? x == null : true;
      if (op === 'in') return val.replace(/[()]/g, '').split(',').includes(x);
      if (op === 'not') return val.startsWith('is.null') ? x != null : true;
      return true;
    });
  }
  const order = params.get('order');
  if (order) {
    const [col, dir] = order.split(',')[0].split('.');
    const cmp = (x, y) => (typeof x === 'number' && typeof y === 'number' ? x - y : String(x ?? '').localeCompare(String(y ?? '')));
    out = [...out].sort((a, b) => cmp(a[col], b[col]) * (dir === 'desc' ? -1 : 1));
  }
  return out;
}


const AUDITADAS = new Set(['hours', 'entries', 'faturas']);

/** Imita public.registrar_historico(): grava antes/depois dos campos alterados. */
function auditar(store, tabela, acao, antes, depois) {
  if (!AUDITADAS.has(tabela)) return;
  const base = { id: store.historico.length + 1, tabela, acao, em: new Date().toISOString() };
  if (acao === 'update') {
    const campos = Object.keys(depois).filter((k) => JSON.stringify(antes[k]) !== JSON.stringify(depois[k])).sort();
    if (!campos.length) return;
    store.historico.push({
      ...base,
      registro_id: depois.id,
      project_id: depois.project_id,
      campos,
      antes: Object.fromEntries(campos.map((k) => [k, antes[k] ?? null])),
      depois: Object.fromEntries(campos.map((k) => [k, depois[k] ?? null]))
    });
  } else {
    const r = depois || antes;
    store.historico.push({ ...base, registro_id: r.id, project_id: r.project_id, antes: acao === 'delete' ? antes : null, depois: acao === 'insert' ? depois : null });
  }
}

/** Funções RPC usadas pela página pública de aprovação. */
const RPC = {
  aprovacao_ver(store, { p_token }) {
    const a = store.aprovacoes.find((x) => x.token === p_token);
    if (!a) return null;
    const p = store.projects.find((x) => x.id === a.project_id) || {};
    return {
      projeto: p.name, cliente: p.client_name, local: p.location,
      periodo_inicio: a.periodo_inicio, periodo_fim: a.periodo_fim,
      jornadas: a.snapshot, total_horas: a.total_horas, status: a.status,
      respondido_por: a.respondido_por, respondido_em: a.respondido_em, comentario: a.comentario, criado_em: a.criado_em
    };
  },
  aprovacao_responder(store, { p_token, p_nome, p_decisao, p_comentario }) {
    const a = store.aprovacoes.find((x) => x.token === p_token);
    if (!a) throw new Error('Link inválido');
    if (a.status !== 'pendente') throw new Error('Este relatório já foi respondido');
    Object.assign(a, { status: p_decisao, respondido_por: p_nome, comentario: p_comentario || null, respondido_em: new Date().toISOString() });
    return RPC.aprovacao_ver(store, { p_token });
  }
};

/**
 * Liga o Supabase simulado numa página do Playwright.
 * `opcoes.logado = false` abre sem sessão (ex.: página pública do cliente).
 */
export async function instalar(page, store, opcoes = {}) {
  if (opcoes.logado !== false) {
    await page.addInitScript(() => {
      const exp = Math.floor(Date.now() / 1000) + 3600 * 24;
      localStorage.setItem('sb-mockref-auth-token', JSON.stringify({
        access_token: 'x.eyJzdWIiOiJ1MSJ9.x', refresh_token: 'r', expires_in: 86400, expires_at: exp, token_type: 'bearer',
        user: { id: 'u1', email: 'teste@exemplo.com', aud: 'authenticated', role: 'authenticated' }
      }));
    });
  }
  let n = 0;
  await page.route('**/mockref.supabase.co/**', async (route) => {
    const req = route.request();
    const url = new URL(req.url());
    const json = (status, body, headers = {}) => route.fulfill({ status, contentType: 'application/json', headers, body: JSON.stringify(body) });
    if (store.__offline) return route.abort('internetdisconnected');
    if (url.pathname.includes('/auth/v1/token')) {
      // renovação do login: devolve um login novo, válido por 1 dia
      store.__renovacoes = (store.__renovacoes || 0) + 1;
      return json(200, {
        access_token: 'x.eyJzdWIiOiJ1MSJ9.y', refresh_token: 'r2', expires_in: 86400, expires_at: Math.floor(Date.now() / 1000) + 86400, token_type: 'bearer',
        user: { id: 'u1', email: 'teste@exemplo.com', aud: 'authenticated', role: 'authenticated' }
      });
    }
    if (url.pathname.includes('/functions/v1/correct-text')) {
      const body = JSON.parse(req.postData() || '{}');
      return json(200, { text: body.text });
    }
    if (url.pathname.includes('/functions/v1/')) return json(200, { ok: true });
    const rpc = /\/rest\/v1\/rpc\/([a-z_]+)/.exec(url.pathname);
    if (rpc) {
      try {
        return json(200, RPC[rpc[1]](store, JSON.parse(req.postData() || '{}')));
      } catch (err) {
        return json(400, { message: err.message, code: 'P0001' });
      }
    }
    const m = /\/rest\/v1\/([a-z_]+)/.exec(url.pathname);
    if (!m) return json(200, {});
    const t = m[1];
    store[t] = store[t] || [];
    const single = (req.headers()['accept'] || '').includes('vnd.pgrst.object');
    const method = req.method();
    let rows = filtra(store[t], url.searchParams);
    if (method === 'POST') {
      let body = JSON.parse(req.postData() || '[]');
      body = Array.isArray(body) ? body : [body];
      const novos = body.map((b) => ({ id: `${t}-${++n}`, created_at: new Date().toISOString(), ...(t === 'aprovacoes' ? { token: `tok${n}`, status: 'pendente', criado_em: new Date().toISOString() } : {}), ...b }));
      store[t].push(...novos);
      novos.forEach((r) => auditar(store, t, 'insert', null, r));
      rows = novos;
    } else if (method === 'PATCH') {
      const body = JSON.parse(req.postData() || '{}');
      rows.forEach((r) => {
        const antes = { ...r };
        Object.assign(r, body);
        auditar(store, t, 'update', antes, r);
      });
    } else if (method === 'DELETE') {
      rows.forEach((r) => auditar(store, t, 'delete', r, null));
      store[t] = store[t].filter((r) => !rows.includes(r));
    }
    const limit = Number(url.searchParams.get('limit')) || 0;
    if (limit && method === 'GET') rows = rows.slice(0, limit);
    return json(200, single ? rows[0] || null : rows, { 'content-range': `0-${rows.length}/${rows.length}` });
  });
}
