import { describe, expect, it } from 'vitest';
import { linhasRelatorioHoras, montarRelatorioHorasPdf } from '../lib/reportPdf.js';

const project = { name: 'Linha de encaixotamento', client_name: 'Cliente X', location: 'Campinas - SP', client_contact: 'Fulano', hourly_rate: 110 };
const jornada = (d, extra = {}) => ({ date: d, start_time: '07:00', end_time: '17:00', almoco_minutos: 60, hours: 9, description: 'Ajustes', ...extra });

describe('relatório de horas em PDF', () => {
  it('sai em A4 deitado (paisagem), em qualquer aparelho', () => {
    const doc = montarRelatorioHorasPdf({ project, hours: [jornada('2026-12-01')], compactar: false });
    const { width, height } = doc.internal.pageSize;
    expect(Math.round(width)).toBe(297);
    expect(Math.round(height)).toBe(210);
  });

  it('KM ida, KM volta e Pedágio em colunas separadas, por data', () => {
    const { colunas, linhas } = linhasRelatorioHoras([
      jornada('2026-12-02', { km_ida: 30, km_volta: 110, valor_km: 1.6, pedagio: 0 }),
      jornada('2026-12-01', { km_ida: 30, km_volta: 30, valor_km: 1.6, pedagio: 14 })
    ]);
    expect(colunas.slice(-3)).toEqual(['KM ida', 'KM volta', 'Pedágio']);
    expect(linhas[0][0]).toBe('01/12/2026');
    expect(linhas[0].slice(-3).map((t) => t.replace(/\s/g, ' '))).toEqual(['30 km', '30 km', 'R$ 14,00']);
    expect(linhas[1].slice(-3)).toEqual(['30 km', '110 km', '—']);
  });

  it('sem deslocamento no período, não mostra as colunas de KM', () => {
    expect(linhasRelatorioHoras([jornada('2026-12-01')]).colunas).not.toContain('KM ida');
  });

  it('mostra a aprovação do cliente e não tem caixa de total de reembolso', () => {
    const raw = montarRelatorioHorasPdf({
      project,
      hours: [jornada('2026-12-01', { km_ida: 30, km_volta: 30, valor_km: 1.6, pedagio: 14 })],
      periodStart: '2026-12-01',
      periodEnd: '2026-12-05',
      aprovacao: { respondido_por: 'Maria Compras', respondido_em: '2026-12-06T13:00:00Z' },
      compactar: false
    }).output();
    expect(raw).toContain('Maria Compras');
    expect(raw).toMatch(/Total de horas: 9h/);
    expect(raw).not.toMatch(/reembolso/i);
  });
});
