import { useState } from 'react';
import { History, X } from 'lucide-react';
import { useProject } from '../context/ProjectContext.jsx';
import { NOME_TABELA, formatarQuando, mudancas, rotuloRegistro } from '../lib/historico.js';

const VERBO = { insert: 'criada', update: 'editada', delete: 'excluída' };
const VERBO_M = { insert: 'criado', update: 'editado', delete: 'excluído' };

export function verbo(linha) {
  return (linha.tabela === 'entries' ? VERBO_M : VERBO)[linha.acao];
}

/** Lista "campo: antes → depois" de uma edição. */
export function ListaMudancas({ linha }) {
  const itens = mudancas(linha);
  if (itens.length === 0) return null;
  return (
    <ul className="hist-mudancas">
      {itens.map((m) => (
        <li key={m.campo}>
          <span className="hist-campo">{m.nome}</span>
          {m.campo === 'description' ? (
            <>
              <span className="hist-antes hist-texto">{m.antes}</span>
              <span className="hist-depois hist-texto">{m.depois}</span>
            </>
          ) : (
            <span>
              <span className="hist-antes">{m.antes}</span> → <span className="hist-depois">{m.depois}</span>
            </span>
          )}
        </li>
      ))}
    </ul>
  );
}

/** Janela com a linha do tempo de um registro (criação + cada edição). */
function JanelaRegistro({ registroId, onClose }) {
  const { historico } = useProject();
  const linhas = historico.filter((l) => l.registro_id === registroId).slice().reverse();
  return (
    <div className="dialogo-fundo" onClick={onClose}>
      <div className="dialogo hist-dialogo" role="dialog" aria-modal="true" aria-label="Histórico" onClick={(e) => e.stopPropagation()}>
        <div className="hist-dialogo-topo">
          <h2 className="dialogo-titulo" style={{ margin: 0 }}>
            <History size={18} /> Histórico
          </h2>
          <button className="ghost icon-btn" onClick={onClose} aria-label="Fechar">
            <X size={18} />
          </button>
        </div>
        <ol className="hist-lista">
          {linhas.map((l) => (
            <li key={l.id} className={'hist-item ' + l.acao}>
              <div className="hist-quando">
                {NOME_TABELA[l.tabela]} {verbo(l)} em {formatarQuando(l.em)}
              </div>
              <ListaMudancas linha={l} />
            </li>
          ))}
        </ol>
        <p className="muted" style={{ fontSize: 12, margin: '12px 0 0' }}>
          O histórico é gravado pelo servidor e não pode ser alterado pelo app.
        </p>
      </div>
    </div>
  );
}

/** Selo "editada em 05/12 às 18:40" — toque abre o histórico do registro. */
export function SeloEditado({ registroId, feminino = true }) {
  const { edicoes } = useProject();
  const [aberto, setAberto] = useState(false);
  const info = edicoes[registroId];
  if (!info) return null;
  return (
    <>
      <button
        type="button"
        className="selo-editado"
        onClick={(e) => {
          e.stopPropagation();
          setAberto(true);
        }}
        title="Ver o que mudou"
      >
        <History size={12} /> {feminino ? 'editada' : 'editado'} {formatarQuando(info.ultima)}
        {info.qtd > 1 ? ` (${info.qtd}×)` : ''}
      </button>
      {aberto && <JanelaRegistro registroId={registroId} onClose={() => setAberto(false)} />}
    </>
  );
}

export { rotuloRegistro };
