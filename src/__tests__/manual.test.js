import { describe, expect, it } from 'vitest';
import { AJUDA_DA_ABA, DUVIDAS, GLOSSARIO, PARTES, SECOES, buscarAjuda, normalizar } from '../data/manual.js';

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
    expect(tudo).toContain('so "pagamento" reduz'); // tipo de receita
    expect(tudo).toContain('"22,50"'); // MoneyInput
  });

  it('busca ignora acento e maiúscula e exige todas as palavras', () => {
    const r = buscarAjuda('PEDAGIO repetir');
    expect(r.secoes.map((s) => s.id)).toContain('jornada-rapida');
    expect(r.duvidas.flatMap((g) => g.perguntas).some((q) => q.p.includes('Repetir última'))).toBe(true);
    expect(buscarAjuda('palavraquenaoexiste').secoes).toHaveLength(0);
  });

  it('toda seção pertence a uma parte, e as partes seguem a ordem cronológica', () => {
    const ordem = PARTES.map((p) => p.id);
    const indices = SECOES.map((s) => ordem.indexOf(s.parte));
    expect(indices.every((i) => i >= 0)).toBe(true);
    expect([...indices].sort((a, b) => a - b)).toEqual(indices);
    for (const p of PARTES) expect(SECOES.some((s) => s.parte === p.id)).toBe(true);
  });

  it('referências a "capítulo N" e "Parte N" apontam para algo que existe', () => {
    const texto = JSON.stringify(SECOES);
    for (const [, n] of texto.matchAll(/capítulo (\d+)/g)) expect(Number(n)).toBeLessThanOrEqual(SECOES.length);
    for (const [, n] of texto.matchAll(/Parte (\d+)/g)) expect(Number(n)).toBeLessThanOrEqual(PARTES.length);
  });

  it('glossário sem termos repetidos e busca também olha nele', () => {
    const termos = GLOSSARIO.map(([t]) => t);
    expect(new Set(termos).size).toBe(termos.length);
    expect(buscarAjuda('factory').glossario.map(([t]) => t)).toEqual(['FAT']);
  });

  it('busca vazia devolve tudo', () => {
    const r = buscarAjuda('  ');
    expect(r.secoes).toHaveLength(SECOES.length);
    expect(r.duvidas).toHaveLength(DUVIDAS.length);
  });
});
