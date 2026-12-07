// Tema claro/escuro. A preferência fica no aparelho: 'auto' segue o sistema.
// O index.html aplica o tema antes do React carregar, para não piscar.
import { useEffect, useState } from 'react';

const CHAVE = 'zentro-tema';
const COR_BARRA = { dark: '#0a0f1c', light: '#eceffa' };
const EVENTO = 'zentro-tema';

export const OPCOES_TEMA = ['auto', 'light', 'dark'];
export const NOME_TEMA = { auto: 'Automático', light: 'Claro', dark: 'Escuro' };

export function lerPreferencia() {
  try {
    const v = localStorage.getItem(CHAVE);
    return OPCOES_TEMA.includes(v) ? v : 'auto';
  } catch {
    return 'auto';
  }
}

function sistemaEscuro() {
  return typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches;
}

export function resolverTema(pref) {
  if (pref === 'light' || pref === 'dark') return pref;
  return sistemaEscuro() ? 'dark' : 'light';
}

export function aplicarTema(pref = lerPreferencia()) {
  const tema = resolverTema(pref);
  document.documentElement.dataset.theme = tema;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', COR_BARRA[tema]);
  return tema;
}

export function salvarPreferencia(pref) {
  try {
    localStorage.setItem(CHAVE, pref);
  } catch {
    /* modo privado: vale só nesta sessão */
  }
  aplicarTema(pref);
  window.dispatchEvent(new Event(EVENTO));
}

/** Preferência atual e o tema efetivamente aplicado, atualizados ao vivo. */
export function useTema() {
  const [pref, setPref] = useState(lerPreferencia);
  const [tema, setTema] = useState(() => resolverTema(lerPreferencia()));
  useEffect(() => {
    const atualizar = () => {
      const p = lerPreferencia();
      setPref(p);
      setTema(aplicarTema(p));
    };
    const mq = window.matchMedia?.('(prefers-color-scheme: dark)');
    mq?.addEventListener?.('change', atualizar);
    window.addEventListener(EVENTO, atualizar);
    return () => {
      mq?.removeEventListener?.('change', atualizar);
      window.removeEventListener(EVENTO, atualizar);
    };
  }, []);
  const proximo = () => salvarPreferencia(OPCOES_TEMA[(OPCOES_TEMA.indexOf(pref) + 1) % OPCOES_TEMA.length]);
  return { pref, tema, proximo };
}
