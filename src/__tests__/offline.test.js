import { beforeEach, describe, expect, it, vi } from 'vitest';

// localStorage e navigator.onLine de mentira (os testes rodam em Node)
const mem = new Map();
let limiteBytes = Infinity; // simula aparelho sem espaço
globalThis.localStorage = {
  getItem: (k) => (mem.has(k) ? mem.get(k) : null),
  setItem: (k, v) => {
    const total = [...mem].reduce((n, [kk, vv]) => n + (kk === k ? 0 : vv.length), 0) + String(v).length;
    if (total > limiteBytes) throw new Error('QuotaExceededError');
    mem.set(k, String(v));
  },
  removeItem: (k) => mem.delete(k),
  key: (i) => [...mem.keys()][i] ?? null,
  get length() {
    return mem.size;
  }
};
const nav = { onLine: true };
Object.defineProperty(globalThis, 'navigator', { value: nav, configurable: true });

// o que o "servidor" responde a cada insert
const inserts = [];
let responder = () => ({ error: null });
let sessao = { user: { id: 'u1' } };
vi.mock('../lib/supabaseClient.js', () => ({
  supabase: {
    auth: { getSession: async () => ({ data: { session: sessao } }) },
    from: (tabela) => ({
      insert: async (row) => {
        const r = responder(tabela, row);
        if (!r.error) inserts.push({ tabela, row });
        return r;
      }
    })
  }
}));

import {
  comPrazo,
  criarOuEnfileirar,
  descartar,
  ehErroDeRede,
  estaOffline,
  guardarCache,
  lerCache,
  lerFila,
  marcarComRede,
  marcarSemRede,
  pendentes,
  resumoFila,
  sincronizar,
  ultimaCopiaLocal
} from '../lib/offline.js';

beforeEach(() => {
  mem.clear();
  inserts.length = 0;
  nav.onLine = true;
  responder = () => ({ error: null });
  sessao = { user: { id: 'u1' } };
  limiteBytes = Infinity;
  marcarComRede();
});

const jornada = { date: '2026-11-16', start_time: '08:00', end_time: '17:00', hours: 8 };

describe('fila offline', () => {
  it('online: grava direto, sem fila', async () => {
    const online = vi.fn(async () => ({ id: 'srv-1', ...jornada }));
    const r = await criarOuEnfileirar('hours', 'p1', jornada, online);
    expect(online).toHaveBeenCalled();
    expect(r.id).toBe('srv-1');
    expect(lerFila()).toHaveLength(0);
  });

  it('sem sinal: guarda no aparelho e aparece como pendente', async () => {
    nav.onLine = false;
    const online = vi.fn();
    const r = await criarOuEnfileirar('hours', 'p1', jornada, online);
    expect(online).not.toHaveBeenCalled();
    expect(r).toMatchObject({ _pendente: true, project_id: 'p1', hours: 8 });
    expect(pendentes('p1', 'hours')).toHaveLength(1);
    expect(pendentes('p1', 'entries')).toHaveLength(0);
    expect(pendentes('outro', 'hours')).toHaveLength(0);
  });

  it('rede cai no meio do envio: vai pra fila em vez de dar erro', async () => {
    const r = await criarOuEnfileirar('entries', 'p1', { amount: 50 }, async () => {
      throw new TypeError('Failed to fetch');
    });
    expect(r._pendente).toBe(true);
    expect(lerFila()).toHaveLength(1);
  });

  it('erro de dado (não de rede) continua sendo erro na tela', async () => {
    await expect(
      criarOuEnfileirar('entries', 'p1', { amount: -1 }, async () => {
        throw new Error('new row violates check constraint');
      })
    ).rejects.toThrow('check constraint');
    expect(lerFila()).toHaveLength(0);
  });

  it('volta o sinal: envia tudo na ordem e limpa a fila', async () => {
    nav.onLine = false;
    await criarOuEnfileirar('hours', 'p1', { ...jornada, date: '2026-11-14' }, vi.fn());
    await criarOuEnfileirar('entries', 'p1', { amount: 80 }, vi.fn());
    nav.onLine = true;
    const r = await sincronizar();
    expect(r).toEqual({ enviados: 2, comErro: 0, restantes: 0, semSessao: false });
    expect(inserts.map((i) => [i.tabela, i.row.project_id])).toEqual([
      ['hours', 'p1'],
      ['entries', 'p1']
    ]);
    expect(inserts[0].row).not.toHaveProperty('_pendente');
  });

  it('ainda sem sinal: não tenta enviar', async () => {
    nav.onLine = false;
    await criarOuEnfileirar('hours', 'p1', jornada, vi.fn());
    const r = await sincronizar();
    expect(r.restantes).toBe(1);
    expect(inserts).toHaveLength(0);
  });

  it('rede falha no envio: para e mantém tudo pra tentar depois', async () => {
    nav.onLine = false;
    await criarOuEnfileirar('hours', 'p1', jornada, vi.fn());
    await criarOuEnfileirar('hours', 'p1', jornada, vi.fn());
    nav.onLine = true;
    responder = () => ({ error: { message: 'TypeError: Failed to fetch' } });
    const r = await sincronizar();
    expect(r).toMatchObject({ enviados: 0, restantes: 2 });
    expect(lerFila().every((i) => !i.erro)).toBe(true);
  });

  it('login expirado: não marca erro, tenta de novo depois', async () => {
    nav.onLine = false;
    await criarOuEnfileirar('hours', 'p1', jornada, vi.fn());
    nav.onLine = true;
    responder = () => ({ error: { message: 'JWT expired', status: 401 } });
    await sincronizar();
    expect(lerFila()[0].erro).toBeNull();
    sessao = null;
    responder = () => ({ error: null });
    const semLogin = await sincronizar();
    expect(semLogin.restantes).toBe(1);
  });

  it('item com dado inválido fica marcado e não trava os outros', async () => {
    nav.onLine = false;
    await criarOuEnfileirar('hours', 'apagado', jornada, vi.fn());
    await criarOuEnfileirar('hours', 'p1', jornada, vi.fn());
    nav.onLine = true;
    responder = (t, row) =>
      row.project_id === 'apagado' ? { error: { message: 'violates foreign key constraint' } } : { error: null };
    const r = await sincronizar();
    expect(r).toEqual({ enviados: 1, comErro: 1, restantes: 1, semSessao: false });
    const [ruim] = lerFila();
    expect(ruim.erro).toMatch(/foreign key/);
    expect(pendentes('apagado', 'hours')[0]._erro).toMatch(/foreign key/);
    descartar(ruim.localId);
    expect(lerFila()).toHaveLength(0);
  });

  it('reconhece mensagens de erro de rede dos navegadores', () => {
    expect(ehErroDeRede(new TypeError('Failed to fetch'))).toBe(true); // Chrome
    expect(ehErroDeRede(new TypeError('Load failed'))).toBe(true); // Safari / iPhone
    expect(ehErroDeRede(new TypeError('NetworkError when attempting to fetch resource.'))).toBe(true); // Firefox
    expect(ehErroDeRede(new Error('duplicate key value'))).toBe(false);
  });
});

describe('resumo da fila', () => {
  const agora = Date.parse('2026-12-08T12:00:00Z');
  it('conta aguardando e com erro, e mede o mais antigo', () => {
    const fila = [
      { localId: 'a', criadoEm: '2026-12-08T10:00:00Z', erro: null },
      { localId: 'b', criadoEm: '2026-12-06T12:00:00Z', erro: null },
      { localId: 'c', criadoEm: '2026-12-01T12:00:00Z', erro: 'projeto excluído' }
    ];
    expect(resumoFila(fila, agora)).toEqual({ aguardando: 2, comErro: 1, maisAntigoHoras: 48, atrasado: true });
  });

  it('fila recente não está atrasada; fila vazia também não', () => {
    expect(resumoFila([{ localId: 'a', criadoEm: '2026-12-08T11:00:00Z', erro: null }], agora).atrasado).toBe(false);
    expect(resumoFila([], agora)).toEqual({ aguardando: 0, comErro: 0, maisAntigoHoras: 0, atrasado: false });
  });

  it('sem login, não envia e avisa que é por falta de sessão', async () => {
    nav.onLine = false;
    await criarOuEnfileirar('hours', 'p1', jornada, async () => ({}));
    nav.onLine = true;
    sessao = null;
    const r = await sincronizar();
    expect(r).toMatchObject({ enviados: 0, restantes: 1, semSessao: true });
    expect(inserts).toHaveLength(0);
  });
});

describe('sem internet de verdade (celular diz que está conectado)', () => {
  it('depois de uma falha de rede, o próximo lançamento vai direto pra fila, sem esperar a rede', async () => {
    await criarOuEnfileirar('hours', 'p1', jornada, async () => {
      throw new TypeError('Failed to fetch');
    });
    expect(estaOffline()).toBe(true);
    const online = vi.fn();
    const r = await criarOuEnfileirar('hours', 'p1', jornada, online);
    expect(online).not.toHaveBeenCalled();
    expect(r._pendente).toBe(true);
    expect(lerFila()).toHaveLength(2);
  });

  it('a janela de "sem internet" expira sozinha e some quando uma chamada dá certo', () => {
    const agora = Date.now();
    marcarSemRede(agora);
    expect(estaOffline(agora + 1000)).toBe(true);
    expect(estaOffline(agora + 61000)).toBe(false);
    marcarSemRede();
    marcarComRede();
    expect(estaOffline()).toBe(false);
  });

  it('erro de dado continua sendo erro mesmo dentro da janela sem rede', () => {
    marcarSemRede();
    expect(ehErroDeRede(new Error('duplicate key value'))).toBe(false);
  });

  it('chamada pendurada desiste no prazo e conta como erro de rede', async () => {
    const err = await comPrazo(new Promise(() => {}), 20).catch((e) => e);
    expect(ehErroDeRede(err)).toBe(true);
  });

  it('login que não renovou por falta de rede não é tratado como login expirado', async () => {
    enfileirarDireto();
    const { supabase } = await import('../lib/supabaseClient.js');
    const original = supabase.auth.getSession;
    supabase.auth.getSession = async () => ({ data: { session: null }, error: { name: 'AuthRetryableFetchError', message: 'Failed to fetch' } });
    try {
      const r = await sincronizar();
      expect(r.semSessao).toBe(false);
      expect(r.restantes).toBe(1);
    } finally {
      supabase.auth.getSession = original;
    }
  });
});

function enfileirarDireto() {
  nav.onLine = false;
  criarOuEnfileirar('hours', 'p1', jornada, async () => {});
  nav.onLine = true;
}

describe('cópia local dos dados', () => {
  it('sem espaço no aparelho, apaga as cópias de leitura pra guardar o lançamento', async () => {
    guardarCache('projeto:p1', { hours: 'x'.repeat(500) });
    limiteBytes = 600;
    nav.onLine = false;
    await criarOuEnfileirar('hours', 'p1', jornada, async () => {});
    expect(lerFila()).toHaveLength(1);
    expect(lerCache('projeto:p1')).toBeNull();
  });

  it('informa a data da cópia mais recente', () => {
    expect(ultimaCopiaLocal()).toBeNull();
    guardarCache('inicio', { projs: [] });
    expect(ultimaCopiaLocal()).toBe(lerCache('inicio').em);
  });
});
