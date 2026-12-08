import { useCallback, useEffect, useState } from 'react';
import { BadgeCheck, Copy, Link2, MessageCircle, Send, X } from 'lucide-react';
import { cancelarAprovacao, criarAprovacao, listAprovacoes } from '../data/aprovacoes.js';
import {
  STATUS_APROVACAO,
  descreverPeriodo,
  divergencias,
  linkAprovacao,
  montarSnapshot,
  somarHoras,
  textoConvite
} from '../lib/aprovacao.js';
import { formatHoras } from '../lib/calc.js';
import { formatarQuando } from '../lib/historico.js';
import { confirmar } from '../lib/dialogo.js';
import { estaOffline } from '../lib/offline.js';

/** Lista de aprovações do projeto, recarregável. */
export function useAprovacoes(projectId) {
  const [aprovacoes, setAprovacoes] = useState([]);
  const recarregar = useCallback(async () => {
    if (estaOffline()) return;
    try {
      setAprovacoes(await listAprovacoes(projectId));
    } catch {
      /* sem a tabela ou sem sinal: a seção só fica vazia */
    }
  }, [projectId]);
  useEffect(() => {
    recarregar();
  }, [recarregar]);
  return { aprovacoes, recarregar };
}

async function copiar(texto) {
  try {
    await navigator.clipboard.writeText(texto);
    return true;
  } catch {
    return false;
  }
}

function AcoesLink({ project, aprovacao, onAviso, children }) {
  const link = linkAprovacao(aprovacao.token);
  const convite = textoConvite(project, aprovacao, link);
  return (
    <div className="btn-row" style={{ marginTop: 8 }}>
      <a className="btn-link" href={`https://wa.me/?text=${encodeURIComponent(convite)}`} target="_blank" rel="noreferrer">
        <MessageCircle size={15} /> WhatsApp
      </a>
      <button
        type="button"
        className="ghost"
        onClick={async () => onAviso((await copiar(convite)) ? 'Mensagem com o link copiada.' : link)}
      >
        <Copy size={15} /> Copiar
      </button>
      {navigator.share && (
        <button type="button" className="ghost" onClick={() => navigator.share({ title: 'Relatório de horas', text: convite }).catch(() => {})}>
          <Send size={15} /> Compartilhar
        </button>
      )}
      {children}
    </div>
  );
}

/**
 * Pedir ao cliente que confira e aprove as jornadas de um período por um
 * link (sem login). A "foto" das jornadas fica guardada: se algo mudar
 * depois do envio, o app avisa que a aprovação não vale mais.
 */
export default function AprovacoesCliente({ project, hours, inicio, fim, aprovacoes, recarregar }) {
  const [enviando, setEnviando] = useState(false);
  const [aviso, setAviso] = useState('');
  const [erro, setErro] = useState('');

  async function pedir() {
    setErro('');
    setAviso('');
    const snapshot = montarSnapshot(hours, inicio || null, fim || null);
    if (snapshot.length === 0) {
      setErro('Não há jornadas enviadas neste período.');
      return;
    }
    const pendentesNoPeriodo = hours.filter((h) => h._pendente && (!inicio || h.date >= inicio) && (!fim || h.date <= fim)).length;
    const total = somarHoras(snapshot);
    const ok = await confirmar({
      titulo: 'Pedir aprovação do cliente?',
      mensagem:
        `${snapshot.length} jornada${snapshot.length > 1 ? 's' : ''}, ${formatHoras(total)} — ${descreverPeriodo(inicio, fim)}.` +
        (pendentesNoPeriodo ? ` ${pendentesNoPeriodo} jornada(s) ainda não enviada(s) ficam de fora.` : '') +
        ' O cliente vê exatamente estas jornadas; se você editar alguma depois, o app avisa.',
      confirmar: 'Gerar link'
    });
    if (!ok) return;
    setEnviando(true);
    try {
      await criarAprovacao(project.id, { periodo_inicio: inicio || null, periodo_fim: fim || null, snapshot, total_horas: total });
      await recarregar();
      setAviso('Link criado. Envie ao cliente pelo WhatsApp ou copie a mensagem.');
    } catch (err) {
      setErro('Não foi possível criar o link: ' + err.message);
    } finally {
      setEnviando(false);
    }
  }

  async function cancelar(a) {
    const ok = await confirmar({
      titulo: 'Cancelar este pedido de aprovação?',
      mensagem: 'O link deixa de aceitar resposta. O cliente ainda consegue abrir e ver que foi cancelado.',
      confirmar: 'Cancelar pedido',
      cancelar: 'Voltar',
      perigo: true
    });
    if (!ok) return;
    try {
      await cancelarAprovacao(a.id);
      await recarregar();
    } catch (err) {
      setErro('Não foi possível cancelar: ' + err.message);
    }
  }

  return (
    <div className="aprovacoes">
      <div className="aprovacoes-topo">
        <div>
          <strong>Aprovação do cliente</strong>
          <div className="muted" style={{ fontSize: 12.5 }}>
            O cliente abre um link, confere as jornadas ({descreverPeriodo(inicio, fim)}) e aprova ou pede correção.
          </div>
        </div>
        <button type="button" onClick={pedir} disabled={enviando || estaOffline()}>
          <Link2 size={16} /> {enviando ? 'Gerando…' : 'Pedir aprovação'}
        </button>
      </div>
      {estaOffline() && <p className="muted" style={{ margin: '8px 0 0' }}>Sem internet: o link só pode ser gerado com sinal.</p>}
      {erro && <div className="callout danger" style={{ marginTop: 10, marginBottom: 0 }}><span className="callout-body">{erro}</span></div>}
      {aviso && <div className="callout brand" role="status" style={{ marginTop: 10, marginBottom: 0 }}><span className="callout-body" style={{ overflowWrap: 'anywhere' }}>{aviso}</span></div>}

      {aprovacoes.length > 0 && (
        <div className="aprovacoes-lista">
          {aprovacoes.map((a) => {
            const st = STATUS_APROVACAO[a.status] || STATUS_APROVACAO.pendente;
            const div = a.status !== 'cancelado' ? divergencias(a, hours) : { total: 0 };
            return (
              <div key={a.id} className="aprovacao-item">
                <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
                  <span className={'badge ' + st.tone}>
                    {a.status === 'aprovado' && <BadgeCheck size={13} />} {st.label}
                  </span>
                  <strong>{descreverPeriodo(a.periodo_inicio, a.periodo_fim)}</strong>
                  <span className="muted mono">{formatHoras(a.total_horas)}</span>
                </div>
                <div className="muted" style={{ fontSize: 12.5, marginTop: 4 }}>
                  Enviado {formatarQuando(a.criado_em)}
                  {a.respondido_em && ` · ${a.status === 'aprovado' ? 'aprovado' : 'respondido'} por ${a.respondido_por} ${formatarQuando(a.respondido_em)}`}
                </div>
                {a.comentario && <div className="aprovacao-comentario">“{a.comentario}”</div>}
                {div.total > 0 && (
                  <div className="callout warning" style={{ marginTop: 8, marginBottom: 0 }}>
                    <span className="callout-body">
                      {div.total} jornada{div.total > 1 ? 's' : ''} deste período mudou depois do envio
                      {div.alteradas.length ? ` (${div.alteradas.length} editada${div.alteradas.length > 1 ? 's' : ''})` : ''}
                      {div.removidas.length ? ` (${div.removidas.length} excluída${div.removidas.length > 1 ? 's' : ''})` : ''}
                      {div.novas.length ? ` (${div.novas.length} nova${div.novas.length > 1 ? 's' : ''})` : ''}.
                      {a.status === 'aprovado' ? ' A aprovação vale para a versão antiga: peça de novo.' : ' Cancele e gere um link novo.'}
                    </span>
                  </div>
                )}
                {a.status === 'pendente' && (
                  <AcoesLink project={project} aprovacao={a} onAviso={setAviso}>
                    <button type="button" className="ghost danger" onClick={() => cancelar(a)}>
                      <X size={15} /> Cancelar
                    </button>
                  </AcoesLink>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
