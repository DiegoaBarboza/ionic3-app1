import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { getProject } from '../data/projects.js';
import { listEntries } from '../data/entries.js';
import { listHours } from '../data/hours.js';
import { listHistorico } from '../data/historico.js';
import { edicoesPorRegistro } from '../lib/historico.js';
import {
  EVENTO_FILA,
  EVENTO_SINCRONIZADO,
  comPrazo,
  ehErroDeRede,
  estaOffline,
  guardarCache,
  lerCache,
  marcarComRede,
  marcarSemRede,
  pendentes
} from '../lib/offline.js';

export const ProjectContext = createContext(null);

/** Junta os lançamentos ainda na fila (sem internet) com os do servidor, mais recentes primeiro. */
function comPendentes(lista, projectId, tabela) {
  const fila = pendentes(projectId, tabela);
  if (fila.length === 0) return lista;
  return [...fila, ...lista].sort((a, b) => (b.date || '').localeCompare(a.date || ''));
}

export function ProjectProvider({ projectId, children }) {
  const [project, setProject] = useState(null);
  const [serverEntries, setServerEntries] = useState([]);
  const [serverHours, setServerHours] = useState([]);
  const [filaVersao, setFilaVersao] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  // data/hora da cópia guardada quando a tela está mostrando dados sem internet
  const [offlineDesde, setOfflineDesde] = useState(null);
  // histórico de alterações: complemento, nunca bloqueia a tela (sem sinal fica vazio)
  const [historico, setHistorico] = useState([]);

  const recarregarHistorico = useCallback(() => {
    if (estaOffline()) return Promise.resolve();
    return listHistorico(projectId)
      .then(setHistorico)
      .catch(() => {});
  }, [projectId]);

  const reload = useCallback(async () => {
    setError('');
    const cache = lerCache(`projeto:${projectId}`);
    const aplicar = (dados) => {
      setProject(dados.project);
      setServerEntries(dados.entries);
      setServerHours(dados.hours);
    };
    // abre na hora com a cópia do aparelho (a nuvem atualiza a tela quando responder);
    // sem sinal, fica só com ela, sem esperar as tentativas de rede
    if (cache) {
      aplicar(cache.dados);
      setLoading(false);
      if (estaOffline()) {
        setOfflineDesde(cache.em);
        return;
      }
    }
    try {
      const [p, e, h] = await comPrazo(Promise.all([getProject(projectId), listEntries(projectId), listHours(projectId)]));
      marcarComRede();
      aplicar({ project: p, entries: e, hours: h });
      setOfflineDesde(null);
      guardarCache(`projeto:${projectId}`, { project: p, entries: e, hours: h });
      recarregarHistorico();
    } catch (err) {
      if (ehErroDeRede(err)) marcarSemRede();
      if (cache && ehErroDeRede(err)) {
        setOfflineDesde(cache.em);
      } else if (!cache) {
        setError(
          ehErroDeRede(err)
            ? 'Sem internet e este projeto ainda não foi guardado neste aparelho. Abra o app uma vez com sinal (o Início guarda os projetos em andamento).'
            : err.message
        );
      } else {
        setError(err.message);
      }
    } finally {
      setLoading(false);
    }
  }, [projectId, recarregarHistorico]);

  useEffect(() => {
    setLoading(true);
    reload();
  }, [reload]);

  // fila mudou (lançou/descartou offline) -> remonta a lista; enviou pro servidor -> recarrega de verdade
  useEffect(() => {
    const onFila = () => setFilaVersao((v) => v + 1);
    const onSync = () => reload();
    window.addEventListener(EVENTO_FILA, onFila);
    window.addEventListener(EVENTO_SINCRONIZADO, onSync);
    window.addEventListener('online', onSync);
    return () => {
      window.removeEventListener(EVENTO_FILA, onFila);
      window.removeEventListener(EVENTO_SINCRONIZADO, onSync);
      window.removeEventListener('online', onSync);
    };
  }, [reload]);

  // filaVersao força recalcular a mistura com a fila
  const entries = React.useMemo(
    () => comPendentes(serverEntries, projectId, 'entries'),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [serverEntries, projectId, filaVersao]
  );
  const hours = React.useMemo(
    () => comPendentes(serverHours, projectId, 'hours'),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [serverHours, projectId, filaVersao]
  );

  const edicoes = React.useMemo(() => edicoesPorRegistro(historico), [historico]);

  const value = {
    project,
    historico,
    edicoes,
    recarregarHistorico,
    entries,
    hours,
    loading,
    error,
    offlineDesde,
    reloadProject: reload,
    setProject
  };

  return <ProjectContext.Provider value={value}>{children}</ProjectContext.Provider>;
}

export function useProject() {
  const ctx = useContext(ProjectContext);
  if (!ctx) throw new Error('useProject deve ser usado dentro de ProjectProvider');
  return ctx;
}
