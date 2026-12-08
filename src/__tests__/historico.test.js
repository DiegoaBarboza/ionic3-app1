import { describe, expect, it } from 'vitest';
import { formatMoney } from '../lib/calc.js';
import { edicoesPorRegistro, formatarValor, mudancas, rotuloRegistro } from '../lib/historico.js';

const edicao = {
  id: 1,
  tabela: 'hours',
  registro_id: 'h1',
  acao: 'update',
  campos: ['km_ida', 'pedagio', 'lunch'],
  antes: { km_ida: 0, pedagio: 0, lunch: true },
  depois: { km_ida: 30, pedagio: 14, lunch: false },
  em: '2026-12-05T21:40:00Z'
};

describe('histórico de alterações', () => {
  it('lista as mudanças com nome e valor legíveis, sem campos técnicos', () => {
    expect(mudancas(edicao)).toEqual([
      { campo: 'km_ida', nome: 'KM ida', antes: '0 km', depois: '30 km' },
      { campo: 'pedagio', nome: 'Pedágio', antes: formatMoney(0), depois: formatMoney(14) }
    ]);
  });

  it('criação e exclusão não têm lista de mudanças', () => {
    expect(mudancas({ ...edicao, acao: 'insert' })).toEqual([]);
    expect(mudancas({ ...edicao, acao: 'delete' })).toEqual([]);
  });

  it('formata datas, horários e vazios', () => {
    expect(formatarValor('date', '2026-11-23')).toBe('23/11/26');
    expect(formatarValor('start_time', '07:00:00')).toBe('07:00');
    expect(formatarValor('description', null)).toBe('—');
    expect(formatarValor('hours', 9.5)).toBe('9,5h');
  });

  it('conta só edições com campo visível e guarda a mais recente', () => {
    const tecnica = { ...edicao, id: 2, campos: ['lunch'], em: '2026-12-06T10:00:00Z' };
    const outra = { ...edicao, id: 3, em: '2026-12-04T10:00:00Z' };
    expect(edicoesPorRegistro([tecnica, edicao, outra])).toEqual({ h1: { qtd: 2, ultima: '2026-12-05T21:40:00Z' } });
  });

  it('identifica um registro excluído pelo que ele era', () => {
    expect(rotuloRegistro({ tabela: 'hours', acao: 'delete', antes: { date: '2026-11-30', hours: 11 } })).toBe('30/11/26 · 11h');
  });
});
