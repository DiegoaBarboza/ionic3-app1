import { describe, expect, it } from 'vitest';
import { aprovacaoValida, divergencias, montarSnapshot, somarHoras } from '../lib/aprovacao.js';

const hours = [
  { id: 'a', date: '2026-12-01', start_time: '07:00', end_time: '17:00', hours: 9, km_ida: 30, km_volta: 30, pedagio: 14, description: 'x' },
  { id: 'b', date: '2026-12-02', start_time: '07:00', end_time: '19:00', hours: 11, km_ida: 0, km_volta: 0, pedagio: 0, description: 'y' },
  { id: 'c', date: '2026-12-09', start_time: '07:00', end_time: '17:00', hours: 9, description: 'fora do período' },
  { id: 'local-1', date: '2026-12-03', hours: 8, _pendente: true }
];

describe('aprovação do cliente', () => {
  it('a foto pega só o período e ignora o que ainda não subiu', () => {
    const snap = montarSnapshot(hours, '2026-12-01', '2026-12-07');
    expect(snap.map((h) => h.id)).toEqual(['a', 'b']);
    expect(somarHoras(snap)).toBe(20);
  });

  it('sem mudança depois do envio, não há divergência', () => {
    const a = { periodo_inicio: '2026-12-01', periodo_fim: '2026-12-07', snapshot: montarSnapshot(hours, '2026-12-01', '2026-12-07') };
    expect(divergencias(a, hours).total).toBe(0);
  });

  it('detecta jornada editada, excluída e nova no período', () => {
    const a = { periodo_inicio: '2026-12-01', periodo_fim: '2026-12-07', snapshot: montarSnapshot(hours, '2026-12-01', '2026-12-07') };
    const depois = [
      { ...hours[0], pedagio: 20 },
      { id: 'd', date: '2026-12-05', hours: 4 }
    ];
    const d = divergencias(a, depois);
    expect(d.alteradas.map((h) => h.id)).toEqual(['a']);
    expect(d.removidas.map((h) => h.id)).toEqual(['b']);
    expect(d.novas.map((h) => h.id)).toEqual(['d']);
  });

  it('número vindo como texto do banco não conta como mudança', () => {
    const a = { periodo_inicio: null, periodo_fim: '2026-12-01', snapshot: montarSnapshot(hours, null, '2026-12-01') };
    expect(divergencias(a, [{ ...hours[0], hours: '9', pedagio: '14.00' }]).total).toBe(0);
  });

  it('só vale para o relatório se aprovada, no mesmo período e sem mudança', () => {
    const snap = montarSnapshot(hours, '2026-12-01', '2026-12-07');
    const aprov = { status: 'aprovado', periodo_inicio: '2026-12-01', periodo_fim: '2026-12-07', snapshot: snap };
    expect(aprovacaoValida([aprov], hours, '2026-12-01', '2026-12-07')).toBe(aprov);
    expect(aprovacaoValida([aprov], hours, '2026-12-01', '2026-12-08')).toBeUndefined();
    expect(aprovacaoValida([{ ...aprov, status: 'pendente' }], hours, '2026-12-01', '2026-12-07')).toBeUndefined();
    expect(aprovacaoValida([aprov], [{ ...hours[0], hours: 10 }, hours[1]], '2026-12-01', '2026-12-07')).toBeUndefined();
  });
});
