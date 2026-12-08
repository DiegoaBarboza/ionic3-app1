import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { BadgeCheck, CircleAlert, MessageSquareWarning } from 'lucide-react';
import { responderAprovacao, verAprovacao } from '../data/aprovacoes.js';
import { descreverPeriodo, somarHoras } from '../lib/aprovacao.js';
import { almocoMinutos, formatAlmoco, formatDate, formatHoras, formatMoney } from '../lib/calc.js';

function quando(iso) {
  return new Date(iso).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
}

/**
 * Página pública que o cliente abre pelo link (sem login). Mostra as
 * jornadas enviadas para conferência e registra a aprovação ou o pedido de
 * correção, com nome, data e hora.
 */
export default function Aprovar() {
  const { token } = useParams();
  const [dados, setDados] = useState(null);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');
  const [nome, setNome] = useState('');
  const [modo, setModo] = useState(null); // null | 'contestado'
  const [comentario, setComentario] = useState('');
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    document.title = 'Aprovação de horas';
    verAprovacao(token)
      .then((d) => (d ? setDados(d) : setErro('Este link não é válido. Confira se ele foi copiado inteiro.')))
      .catch(() => setErro('Não foi possível abrir o relatório agora. Verifique a internet e tente de novo.'))
      .finally(() => setCarregando(false));
  }, [token]);

  async function responder(decisao) {
    setErro('');
    if (!nome.trim()) {
      setErro('Informe seu nome para registrar a resposta.');
      return;
    }
    if (decisao === 'contestado' && !comentario.trim()) {
      setErro('Explique o que precisa ser corrigido.');
      return;
    }
    setEnviando(true);
    try {
      setDados(await responderAprovacao(token, nome.trim(), decisao, comentario.trim()));
    } catch (err) {
      setErro(err.message);
    } finally {
      setEnviando(false);
    }
  }

  if (carregando) return <div className="aprovar-pagina"><p className="muted">Carregando relatório…</p></div>;

  if (!dados) {
    return (
      <div className="aprovar-pagina">
        <img src="/logo-zenite.png" alt="Zênite Robótica" className="aprovar-logo" />
        <div className="callout danger"><CircleAlert size={18} /><span>{erro}</span></div>
      </div>
    );
  }

  const jornadas = dados.jornadas || [];
  const temDeslocamento = jornadas.some((h) => Number(h.km_ida) > 0 || Number(h.km_volta) > 0 || Number(h.pedagio) > 0);
  const total = dados.total_horas ?? somarHoras(jornadas);

  return (
    <div className="aprovar-pagina">
      <img src="/logo-zenite.png" alt="Zênite Robótica" className="aprovar-logo" />
      <div className="label">Relatório de horas para aprovação</div>
      <h1 className="aprovar-titulo">{dados.projeto}</h1>
      <div className="aprovar-info">
        {dados.cliente && <span><span className="muted">Cliente</span> {dados.cliente}</span>}
        {dados.local && <span><span className="muted">Local</span> {dados.local}</span>}
        <span><span className="muted">Período</span> {descreverPeriodo(dados.periodo_inicio, dados.periodo_fim)}</span>
        <span><span className="muted">Total</span> <strong>{formatHoras(total)}</strong> em {jornadas.length} jornada{jornadas.length === 1 ? '' : 's'}</span>
      </div>

      {dados.status === 'aprovado' && (
        <div className="callout brand aprovar-resultado ok">
          <BadgeCheck size={20} />
          <span>Aprovado por <strong>{dados.respondido_por}</strong> em {quando(dados.respondido_em)}.</span>
        </div>
      )}
      {dados.status === 'contestado' && (
        <div className="callout warning aprovar-resultado">
          <MessageSquareWarning size={20} />
          <span>
            Correção pedida por <strong>{dados.respondido_por}</strong> em {quando(dados.respondido_em)}: “{dados.comentario}”
          </span>
        </div>
      )}
      {dados.status === 'cancelado' && (
        <div className="callout danger"><CircleAlert size={18} /><span>Este pedido foi cancelado por quem enviou. Aguarde um link novo.</span></div>
      )}

      <div className="aprovar-jornadas">
        {jornadas.map((h) => (
          <div key={h.id} className="aprovar-jornada">
            <div className="aprovar-jornada-topo">
              <strong>{formatDate(h.date)}</strong>
              <strong className="mono">{formatHoras(h.hours)}</strong>
            </div>
            <div className="muted" style={{ fontSize: 13 }}>
              {String(h.start_time || '').slice(0, 5)}–{String(h.end_time || '').slice(0, 5)} · almoço {formatAlmoco(almocoMinutos(h)).toLowerCase()}
              {temDeslocamento && (Number(h.km_ida) > 0 || Number(h.km_volta) > 0) && ` · KM ida ${Number(h.km_ida) || 0} / volta ${Number(h.km_volta) || 0}`}
              {Number(h.pedagio) > 0 && ` · pedágio ${formatMoney(h.pedagio)}`}
            </div>
            {h.description && <div className="aprovar-desc">{h.description}</div>}
          </div>
        ))}
      </div>

      {dados.status === 'pendente' && (
        <div className="panel aprovar-form">
          <label htmlFor="ap-nome">Seu nome</label>
          <input id="ap-nome" value={nome} onChange={(e) => setNome(e.target.value)} autoComplete="name" placeholder="Nome de quem está aprovando" />
          {modo === 'contestado' && (
            <>
              <label htmlFor="ap-com" style={{ marginTop: 12 }}>O que precisa ser corrigido?</label>
              <textarea id="ap-com" rows={3} value={comentario} onChange={(e) => setComentario(e.target.value)} placeholder="Ex.: dia 03/12 terminou às 17h, não 19h" />
            </>
          )}
          {erro && <div className="callout danger" style={{ marginTop: 12, marginBottom: 0 }}><span className="callout-body">{erro}</span></div>}
          <div className="btn-row" style={{ marginTop: 14 }}>
            {modo === 'contestado' ? (
              <>
                <button type="button" className="danger" disabled={enviando} onClick={() => responder('contestado')}>
                  {enviando ? 'Enviando…' : 'Enviar pedido de correção'}
                </button>
                <button type="button" className="ghost" onClick={() => setModo(null)}>Voltar</button>
              </>
            ) : (
              <>
                <button type="button" className="primary" disabled={enviando} onClick={() => responder('aprovado')}>
                  <BadgeCheck size={17} /> {enviando ? 'Enviando…' : 'Aprovar horas'}
                </button>
                <button type="button" className="ghost" onClick={() => setModo('contestado')}>Pedir correção</button>
              </>
            )}
          </div>
          <p className="muted" style={{ fontSize: 12, margin: '12px 0 0' }}>
            Sua resposta fica registrada com nome, data e hora e não pode ser alterada depois.
          </p>
        </div>
      )}
      <p className="muted aprovar-rodape">Enviado em {quando(dados.criado_em)} pelo Zentro Projects.</p>
    </div>
  );
}
