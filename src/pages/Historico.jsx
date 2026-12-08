import { useMemo, useState } from 'react';
import { History, PencilLine, Plus, RefreshCw, Trash2 } from 'lucide-react';
import { useProject } from '../context/ProjectContext.jsx';
import { ListaMudancas, verbo } from '../components/Historico.jsx';
import { NOME_TABELA, mudancas, rotuloRegistro } from '../lib/historico.js';
import { estaOffline } from '../lib/offline.js';

const FILTROS = [
  { value: 'todos', label: 'Tudo' },
  { value: 'hours', label: 'Jornadas' },
  { value: 'entries', label: 'Lançamentos' },
  { value: 'faturas', label: 'Faturas' }
];

const ICONE = { insert: Plus, update: PencilLine, delete: Trash2 };

function dia(iso) {
  return new Date(iso).toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: 'long' });
}

/**
 * Linha do tempo de tudo que foi criado, editado ou excluído no projeto.
 * Serve para responder "quem mexeu nisso e quando?" numa cobrança.
 */
export default function Historico() {
  const { historico, recarregarHistorico } = useProject();
  const [filtro, setFiltro] = useState('todos');
  const [soEdicoes, setSoEdicoes] = useState(true);
  const [atualizando, setAtualizando] = useState(false);

  const linhas = useMemo(
    () =>
      historico.filter(
        (l) =>
          (filtro === 'todos' || l.tabela === filtro) &&
          (!soEdicoes || l.acao === 'delete' || (l.acao === 'update' && mudancas(l).length > 0))
      ),
    [historico, filtro, soEdicoes]
  );

  const grupos = useMemo(() => {
    const out = [];
    for (const l of linhas) {
      const d = dia(l.em);
      if (!out.length || out[out.length - 1].dia !== d) out.push({ dia: d, itens: [] });
      out[out.length - 1].itens.push(l);
    }
    return out;
  }, [linhas]);

  async function atualizar() {
    setAtualizando(true);
    await recarregarHistorico();
    setAtualizando(false);
  }

  return (
    <div>
      <div className="callout brand">
        <History size={18} style={{ flexShrink: 0, marginTop: 1 }} />
        <span>
          Tudo o que muda em jornadas, lançamentos e faturas fica registrado aqui, com o valor de antes e o de depois.
          O registro é feito pelo servidor e não pode ser apagado pelo app.
        </span>
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center', marginBottom: 14 }}>
        <div className="segmented" role="tablist" aria-label="Tipo">
          {FILTROS.map((f) => (
            <button key={f.value} type="button" className={filtro === f.value ? 'on' : ''} onClick={() => setFiltro(f.value)}>
              {f.label}
            </button>
          ))}
        </div>
        <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, color: 'var(--text-dim)', margin: 0 }}>
          <input type="checkbox" checked={soEdicoes} onChange={(e) => setSoEdicoes(e.target.checked)} style={{ width: 'auto' }} />
          Só edições e exclusões
        </label>
        <button className="ghost" onClick={atualizar} disabled={atualizando} style={{ marginLeft: 'auto' }}>
          <RefreshCw size={15} /> {atualizando ? 'Atualizando…' : 'Atualizar'}
        </button>
      </div>

      {estaOffline() && <p className="muted">Sem internet: o histórico aparece quando a conexão voltar.</p>}

      {grupos.length === 0 && (
        <div className="panel empty-state">
          <p style={{ margin: 0 }}>
            {soEdicoes ? 'Nenhuma edição ou exclusão registrada.' : 'Nada registrado ainda.'}
          </p>
        </div>
      )}

      {grupos.map((g) => (
        <section key={g.dia} style={{ marginBottom: 18 }}>
          <div className="label" style={{ margin: '0 0 8px 2px' }}>{g.dia}</div>
          <div className="panel" style={{ padding: '6px 16px' }}>
            {g.itens.map((l) => {
              const Icone = ICONE[l.acao];
              return (
                <div key={l.id} className={'hist-linha ' + l.acao}>
                  <span className="hist-ico"><Icone size={15} /></span>
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div>
                      <strong>{NOME_TABELA[l.tabela]}</strong> {verbo(l)}
                      <span className="muted"> · {new Date(l.em).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}</span>
                    </div>
                    <div className="muted" style={{ fontSize: 13 }}>{rotuloRegistro(l)}</div>
                    <ListaMudancas linha={l} />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}
