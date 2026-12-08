import { describe, expect, it } from 'vitest';
import { AJUDA_DA_ABA, DUVIDAS, SECOES, buscarAjuda, normalizar } from '../data/manual.js';

describe('manual de operações', () => {
  it('cada seção tem id único, título e resumo', () => {
    const ids = SECOES.map((s) => s.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const s of SECOES) {
      expect(s.titulo).toBeTruthy();
      expect(s.resumo).toBeTruthy();
    }
  });

  it('toda aba do projeto aponta para uma seção que existe', () => {
    const ids = new Set(SECOES.map((s) => s.id));
    for (const secao of Object.values(AJUDA_DA_ABA)) expect(ids.has(secao)).toBe(true);
  });

  it('regras do negócio que já deram problema estão no manual', () => {
    const textos = (x) => (typeof x === 'string' ? [x] : Object.values(x).flatMap(textos));
    const tudo = normalizar(textos([SECOES, DUVIDAS]).join(' '));
    expect(tudo).toContain('nao copia km'); // Repetir última
    expect(tudo).toContain('so "pagamento" diminui'); // tipo de receita
    expect(tudo).toContain('"22,50"'); // MoneyInput
  });

  it('busca ignora acento e maiúscula e exige todas as palavras', () => {
    const r = buscarAjuda('PEDAGIO repetir');
    expect(r.secoes.map((s) => s.id)).toContain('jornada-rapida');
    expect(r.duvidas.flatMap((g) => g.perguntas).some((q) => q.p.includes('Repetir última'))).toBe(true);
    expect(buscarAjuda('palavraquenaoexiste').secoes).toHaveLength(0);
  });

  it('busca vazia devolve tudo', () => {
    const r = buscarAjuda('  ');
    expect(r.secoes).toHaveLength(SECOES.length);
    expect(r.duvidas).toHaveLength(DUVIDAS.length);
  });
});
