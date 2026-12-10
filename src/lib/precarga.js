import { listEntries } from '../data/entries.js';
import { listHours } from '../data/hours.js';
import { listStages } from '../data/stages.js';
import { comPrazo, estaOffline, guardarCache, lerCache } from './offline.js';

/** Cópia com menos de 10 minutos não precisa baixar de novo. */
const FRESCA_MS = 10 * 60 * 1000;

let rodando = null;

/**
 * Guarda no aparelho os dados de todos os projetos em andamento (não só os
 * que você abriu), pra dar pra abrir qualquer um deles e lançar sem
 * internet. Roda por trás, um projeto de cada vez, quando o Início carrega
 * com sinal. Se a rede cair no meio, para e tenta de novo na próxima vez.
 */
export function preCarregarProjetos(projetos, agora = Date.now()) {
  if (rodando || estaOffline()) return rodando;
  const alvo = (projetos || []).filter((p) => (p.status || 'andamento') === 'andamento');
  rodando = (async () => {
    let guardados = 0;
    for (const p of alvo) {
      if (estaOffline()) break;
      const atual = lerCache(`projeto:${p.id}`);
      if (atual?.em && agora - Date.parse(atual.em) < FRESCA_MS) continue;
      try {
        const [entries, hours] = await comPrazo(Promise.all([listEntries(p.id), listHours(p.id)]), 15000);
        guardarCache(`projeto:${p.id}`, { project: p, entries, hours });
        if (p.tipo_projeto === 'maquina') {
          const etapas = await comPrazo(listStages(p.id), 15000);
          if (etapas.length) guardarCache(`etapas:${p.id}`, etapas);
        }
        guardados++;
      } catch {
        break;
      }
    }
    return guardados;
  })().finally(() => {
    rodando = null;
  });
  return rodando;
}
