import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertTriangle, Bell, BellOff, CalendarClock, CircleHelp, Clock, Factory, FolderOpen, LogOut, MoreVertical, Plus, Search, Upload, Users, Wallet, Wrench, X } from 'lucide-react';
import StatCard from '../components/StatCard.jsx';
import BotaoTema from '../components/BotaoTema.jsx';
import IndicadorConexao from '../components/IndicadorConexao.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import Logo from '../components/Logo.jsx';
import { createProject, listProjects, restoreProjectFromBackup } from '../data/projects.js';
import { listAllEntriesFinanceiro } from '../data/entries.js';
import { listAllHoursFinanceiro } from '../data/hours.js';
import { listFaturasEmAberto } from '../data/faturas.js';
import { readBackupFile } from '../lib/backup.js';
import { preCarregarProjetos } from '../lib/precarga.js';
import { formatDateShort, formatHoras, formatMoney, todayLocal } from '../lib/calc.js';
import { atividadePorProjeto, financeiroPorProjeto, resumoNegocio } from '../lib/aggregate.js';
import { getPushStatus, pushSupported, subscribeToPush, unsubscribeFromPush } from '../lib/push.js';
import MoneyInput from '../components/MoneyInput.jsx';
import { EVENTO_SINCRONIZADO, comPrazo, ehErroDeRede, estaOffline, guardarCache, lerCache, marcarComRede, marcarSemRede } from '../lib/offline.js';

const emptyForm = {
  name: '',
  client_name: '',
  location: '',
  client_contact: '',
  hourly_rate: '',
  total_hours_sold: '',
  valor_fixo_projeto: '',
  tipo_projeto: 'servico',
  tipo_controle_horas: 'estimativa'
};

export const STATUS_PROJETO = [
  { value: 'andamento', label: 'Em andamento' },
  { value: 'concluido', label: 'Concluídos' },
  { value: 'arquivado', label: 'Arquivados' },
  { value: 'todos', label: 'Todos' }
];

function semAcento(t) {
  return (t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}

const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];

/** Visão geral do negócio: soma de todos os projetos (a receber, atrasos, mês atual x anterior). */
function VisaoGeral({ resumo: r }) {
  const mes = MESES[new Date().getMonth()];
  return (
    <div className="grid cols-4" style={{ marginBottom: 8 }}>
      <StatCard
        label="A receber"
        icon={Wallet}
        color="#8b87ff"
        value={formatMoney(r.aReceber)}
        hint={r.projetosComSaldo ? `em ${r.projetosComSaldo} projeto${r.projetosComSaldo > 1 ? 's' : ''}` : 'tudo recebido'}
      />
      <StatCard
        label="Faturas atrasadas"
        icon={AlertTriangle}
        color="#f87171"
        value={formatMoney(r.faturasAtrasadas)}
        tone={r.qtdFaturasAtrasadas ? 'negative' : undefined}
        hint={
          r.qtdFaturasAtrasadas
            ? `${r.qtdFaturasAtrasadas} vencida${r.qtdFaturasAtrasadas > 1 ? 's' : ''}`
            : 'nenhuma em atraso'
        }
      />
      <StatCard
        label={`Recebido em ${mes}`}
        icon={CalendarClock}
        color="#34d399"
        value={formatMoney(r.recebidoMes)}
        tone="positive"
        hint={`mês passado ${formatMoney(r.recebidoMesAnterior)}`}
      />
      <StatCard
        label={`Horas em ${mes}`}
        icon={Clock}
        color="#22d3ee"
        value={formatHoras(r.horasMes)}
        hint={`mês passado ${formatHoras(r.horasMesAnterior)}`}
      />
    </div>
  );
}

const CORES_AVATAR = ['#4f46e5', '#0f7b53', '#b54708', '#7c3aed', '#0e7490', '#be185d', '#475467'];

function corDoProjeto(id) {
  let h = 0;
  for (const c of String(id)) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return CORES_AVATAR[h % CORES_AVATAR.length];
}

function iniciais(nome) {
  const partes = (nome || '?').split(/\s+/).filter((p) => p.length > 2 || /^[A-Z0-9]/.test(p));
  return ((partes[0]?.[0] || '?') + (partes[1]?.[0] || '')).toUpperCase();
}

/** Frase do cartão de boas-vindas: o que pede atenção hoje. */
function fraseDoDia(r, emAndamento, contratos = []) {
  if (!r) return 'Carregando seus projetos…';
  if (r.qtdFaturasAtrasadas) {
    return `${r.qtdFaturasAtrasadas} fatura${r.qtdFaturasAtrasadas > 1 ? 's' : ''} em atraso: ${formatMoney(r.faturasAtrasadas)} para cobrar.`;
  }
  const estourado = contratos.find((c) => c.pct >= 100);
  if (estourado) return `${estourado.nome}: horas do contrato estouradas (${estourado.pct}%). Combine um aditivo com o cliente.`;
  if (contratos.length) return `${contratos[0].nome}: ${contratos[0].pct}% das horas vendidas usadas. Hora de falar de aditivo.`;
  if (r.aReceber > 0) return `${formatMoney(r.aReceber)} a receber em ${r.projetosComSaldo} projeto${r.projetosComSaldo > 1 ? 's' : ''}. Tudo em dia.`;
  return emAndamento ? `${emAndamento} projeto${emAndamento > 1 ? 's' : ''} em andamento. Tudo em dia por aqui.` : 'Tudo em dia por aqui.';
}

function saudacao() {
  const h = new Date().getHours();
  return h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite';
}

export default function Home() {
  const { signOut } = useAuth();
  const navigate = useNavigate();
  const fileInputRef = useRef(null);

  const [projects, setProjects] = useState([]);
  const [financeiro, setFinanceiro] = useState({});
  const [atrasadas, setAtrasadas] = useState({});
  const [atividade, setAtividade] = useState({});
  const [menuOpen, setMenuOpen] = useState(false);
  const [resumo, setResumo] = useState(null);
  const [offlineDesde, setOfflineDesde] = useState(null);
  const [loading, setLoading] = useState(true);
  const mostrouCopia = useRef(false);
  const [error, setError] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [restoring, setRestoring] = useState(false);
  const [busca, setBusca] = useState('');
  const [filtroStatus, setFiltroStatus] = useState('andamento');
  const [filtroTipo, setFiltroTipo] = useState('todos');

  // contratos de serviço em andamento que passaram de 80% das horas vendidas
  const contratosNoLimite = useMemo(
    () =>
      projects
        .filter((p) => p.tipo_projeto !== 'maquina' && (p.status || 'andamento') === 'andamento' && Number(p.total_hours_sold) > 0)
        .map((p) => ({ nome: p.name, pct: Math.round(((atividade[p.id]?.horas || 0) / Number(p.total_hours_sold)) * 100) }))
        .filter((c) => c.pct >= 80)
        .sort((a, b) => b.pct - a.pct),
    [projects, atividade]
  );

  const contagem = useMemo(() => {
    const c = { andamento: 0, concluido: 0, arquivado: 0, todos: projects.length };
    for (const p of projects) c[p.status || 'andamento']++;
    return c;
  }, [projects]);

  const visiveis = useMemo(() => {
    const q = semAcento(busca.trim());
    return projects.filter(
      (p) =>
        (filtroStatus === 'todos' || (p.status || 'andamento') === filtroStatus) &&
        (filtroTipo === 'todos' || p.tipo_projeto === filtroTipo) &&
        (!q || semAcento(`${p.name} ${p.client_name} ${p.location}`).includes(q))
    );
  }, [projects, busca, filtroStatus, filtroTipo]);
  const [pushStatus, setPushStatus] = useState('unsupported');
  const [pushBusy, setPushBusy] = useState(false);

  useEffect(() => {
    window.addEventListener(EVENTO_SINCRONIZADO, refresh);
    window.addEventListener('online', refresh);
    return () => {
      window.removeEventListener(EVENTO_SINCRONIZADO, refresh);
      window.removeEventListener('online', refresh);
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    refresh();
    if (pushSupported()) getPushStatus().then(setPushStatus);
  }, []);

  async function handleTogglePush() {
    setPushBusy(true);
    setError('');
    try {
      if (pushStatus === 'subscribed') {
        await unsubscribeFromPush();
        setPushStatus('unsubscribed');
      } else {
        await subscribeToPush();
        setPushStatus('subscribed');
      }
    } catch (err) {
      setError(err.message);
      setPushStatus(await getPushStatus());
    } finally {
      setPushBusy(false);
    }
  }

  /** Põe na tela os números do Início (vindos da nuvem ou da cópia do aparelho). */
  function aplicarInicio({ projs, entries, hours, faturasAbertas }) {
    setProjects(projs);
    const fin = financeiroPorProjeto(projs, entries, hours);
    setFinanceiro(fin);
    setAtividade(atividadePorProjeto(hours));
    const hoje = todayLocal();
    setResumo(resumoNegocio({ entries, hours, faturasAbertas, financeiro: fin, mes: hoje.slice(0, 7), hoje }));
    const porProjeto = {};
    for (const f of faturasAbertas) {
      if (f.vencimento >= hoje) continue;
      const atual = porProjeto[f.project_id] || { qtd: 0, total: 0 };
      porProjeto[f.project_id] = { qtd: atual.qtd + 1, total: atual.total + (Number(f.valor) || 0) };
    }
    setAtrasadas(porProjeto);
  }

  async function refresh() {
    setLoading(true);
    setError('');
    const cache = lerCache('inicio');
    // abre na hora com a cópia do aparelho; a nuvem atualiza a tela quando responder
    if (cache && !mostrouCopia.current) {
      mostrouCopia.current = true;
      aplicarInicio(cache.dados);
    }
    if (cache && estaOffline()) {
      setOfflineDesde(cache.em);
      setLoading(false);
      return;
    }
    try {
      const [projs, entries, hours, faturasAbertas] = await comPrazo(
        Promise.all([
          listProjects(),
          listAllEntriesFinanceiro(),
          listAllHoursFinanceiro(),
          // se a consulta de faturas falhar, a tela continua funcionando
          listFaturasEmAberto().catch(() => [])
        ])
      );
      marcarComRede();
      guardarCache('inicio', { projs, entries, hours, faturasAbertas });
      aplicarInicio({ projs, entries, hours, faturasAbertas });
      setOfflineDesde(null);
      // por trás: guarda todos os projetos em andamento pra abrir sem internet
      preCarregarProjetos(projs);
    } catch (err) {
      if (ehErroDeRede(err)) marcarSemRede();
      if (cache && ehErroDeRede(err)) {
        aplicarInicio(cache.dados);
        setOfflineDesde(cache.em);
      } else {
        setError(
          ehErroDeRede(err)
            ? 'Sem internet e nada guardado neste aparelho ainda. Abra o app uma vez com sinal para ele guardar seus projetos.'
            : err.message
        );
      }
    } finally {
      setLoading(false);
    }
  }


  async function handleCreate(e) {
    e.preventDefault();
    if (!form.name.trim()) return;
    setSaving(true);
    setError('');
    try {
      const project = await createProject({
        name: form.name.trim(),
        client_name: form.client_name.trim(),
        location: form.location.trim(),
        client_contact: form.client_contact.trim(),
        hourly_rate: form.hourly_rate === '' ? 0 : Number(form.hourly_rate),
        total_hours_sold: form.total_hours_sold === '' ? 0 : Number(form.total_hours_sold),
        valor_fixo_projeto: form.valor_fixo_projeto === '' ? null : Number(form.valor_fixo_projeto),
        tipo_projeto: form.tipo_projeto,
        tipo_controle_horas: form.tipo_controle_horas
      });
      setForm(emptyForm);
      setShowForm(false);
      navigate(`/project/${project.id}/dashboard`);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleRestoreFile(e) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setRestoring(true);
    setError('');
    try {
      const backup = await readBackupFile(file);
      const project = await restoreProjectFromBackup(backup);
      navigate(`/project/${project.id}/dashboard`);
    } catch (err) {
      setError('Não foi possível restaurar o backup: ' + err.message);
    } finally {
      setRestoring(false);
    }
  }

  return (
    <div className="home">
      <header className="home-header">
        <Logo height={32} />
        <div className="topbar-right">
          <IndicadorConexao />
          {pushSupported() && (
            <button
              className="ghost icon-btn"
              onClick={handleTogglePush}
              disabled={pushBusy}
              title={pushStatus === 'subscribed' ? 'Alertas ativados neste aparelho (tocar para desativar)' : 'Ativar alertas neste aparelho'}
              aria-label={pushStatus === 'subscribed' ? 'Desativar alertas' : 'Ativar alertas'}
              style={pushStatus === 'subscribed' ? { color: 'var(--brand)' } : undefined}
            >
              {pushStatus === 'subscribed' ? <Bell size={20} /> : <BellOff size={20} />}
            </button>
          )}
          <div className="menu-wrap">
            <button className="ghost icon-btn" onClick={() => setMenuOpen((v) => !v)} aria-label="Mais opções">
              <MoreVertical size={20} />
            </button>
            {menuOpen && (
              <>
                <div className="menu-overlay" onClick={() => setMenuOpen(false)} />
                <div className="menu-dropdown">
                  <button className="menu-item" onClick={() => { setMenuOpen(false); navigate('/cadastros'); }}>
                    <Users size={17} /> Fornecedores e equipe
                  </button>
                  <button className="menu-item" onClick={() => { setMenuOpen(false); fileInputRef.current?.click(); }} disabled={restoring}>
                    <Upload size={17} /> {restoring ? 'Restaurando…' : 'Restaurar projeto de backup'}
                  </button>
                  <button className="menu-item" onClick={() => { setMenuOpen(false); navigate('/ajuda'); }}>
                    <CircleHelp size={17} /> Ajuda e manual
                  </button>
                  <BotaoTema />
                  <button className="menu-item danger" onClick={() => { setMenuOpen(false); signOut(); }}>
                    <LogOut size={17} /> Sair
                  </button>
                </div>
              </>
            )}
          </div>
          <input ref={fileInputRef} type="file" accept="application/json" hidden onChange={handleRestoreFile} />
        </div>
      </header>

      <div className="panel hero-card">
        <div className="hero-kicker">{new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: 'long' })}</div>
        <h1>{saudacao()}!</h1>
        <p>{fraseDoDia(resumo, contagem.andamento, contratosNoLimite)}</p>
      </div>

      {error && <div className="callout danger"><span className="callout-body">{error}</span></div>}
      {offlineDesde && (
        <div className="callout warning">
          <span className="callout-body">
            Sem internet. Mostrando os dados salvos neste aparelho em{' '}
            {new Date(offlineDesde).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}.
          </span>
        </div>
      )}

      {resumo && projects.length > 0 && <VisaoGeral resumo={resumo} />}

      {projects.length > 0 && (
        <div className="home-section-title">
          <h2>Seus projetos</h2>
          <button className="primary" onClick={() => setShowForm((v) => !v)}>
            {showForm ? <X size={18} /> : <Plus size={18} />} {showForm ? 'Cancelar' : 'Novo projeto'}
          </button>
        </div>
      )}

      {showForm && (
        <form className="panel" onSubmit={handleCreate} style={{ marginBottom: 20 }}>
          <div className="panel-title">
            <div className="label">Novo projeto</div>
          </div>
          <div className="segmented" style={{ marginBottom: 14 }}>
            <button type="button" className={form.tipo_projeto === 'servico' ? 'on' : ''} onClick={() => setForm({ ...form, tipo_projeto: 'servico' })}>
              <Wrench size={15} /> Serviço em campo
            </button>
            <button type="button" className={form.tipo_projeto === 'maquina' ? 'on' : ''} onClick={() => setForm({ ...form, tipo_projeto: 'maquina' })}>
              <Factory size={15} /> Construção de máquina
            </button>
          </div>
          <div className="form-row">
            <div className="field">
              <label htmlFor="np-nome">Nome do projeto *</label>
              <input id="np-nome" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required autoFocus />
            </div>
            <div className="field">
              <label htmlFor="np-cli">Cliente</label>
              <input id="np-cli" value={form.client_name} onChange={(e) => setForm({ ...form, client_name: e.target.value })} />
            </div>
            <div className="field">
              <label htmlFor="np-local">Local</label>
              <input id="np-local" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} />
            </div>
            <div className="field">
              <label htmlFor="np-cont">Contato do cliente</label>
              <input id="np-cont" value={form.client_contact} onChange={(e) => setForm({ ...form, client_contact: e.target.value })} />
            </div>
            {form.tipo_projeto === 'servico' ? (
              <>
                <div className="field">
                  <label>Valor da hora (R$)</label>
                  <MoneyInput value={form.hourly_rate} onChange={(v) => setForm({ ...form, hourly_rate: v })} />
                </div>
                <div className="field">
                  <label htmlFor="np-hv">Total de horas vendidas</label>
                  <input id="np-hv" type="number" step="0.5" value={form.total_hours_sold} onChange={(e) => setForm({ ...form, total_hours_sold: e.target.value })} />
                </div>
                <div className="field">
                  <label htmlFor="np-ctl">Controle de horas</label>
                  <select id="np-ctl" value={form.tipo_controle_horas} onChange={(e) => setForm({ ...form, tipo_controle_horas: e.target.value })}>
                    <option value="estimativa">Estimativa (orçamento, sem trava)</option>
                    <option value="contratado">Contratado (teto com alerta de estouro)</option>
                  </select>
                </div>
              </>
            ) : (
              <div className="field">
                <label>Valor fixo do projeto (R$)</label>
                <MoneyInput value={form.valor_fixo_projeto} onChange={(v) => setForm({ ...form, valor_fixo_projeto: v })} />
              </div>
            )}
          </div>
          <button type="submit" className="primary" disabled={saving}>
            {saving ? 'Criando…' : 'Criar projeto'}
          </button>
        </form>
      )}


      {loading && projects.length === 0 && <p className="muted">Carregando projetos…</p>}

      {!loading && projects.length === 0 && (
        <div className="panel empty-state">
          <div className="empty-ico"><FolderOpen size={26} /></div>
          <p style={{ margin: '0 0 12px', fontWeight: 600, color: 'var(--text)' }}>Nenhum projeto ainda</p>
          <button className="primary" onClick={() => setShowForm(true)}>
            <Plus size={18} /> Criar o primeiro projeto
          </button>
        </div>
      )}

      {projects.length > 0 && (
        <>
          <div style={{ marginBottom: 12, overflowX: 'auto' }}>
            <div className="segmented" role="tablist" aria-label="Situação">
              {STATUS_PROJETO.map((st) => (
                <button key={st.value} type="button" className={filtroStatus === st.value ? 'on' : ''} onClick={() => setFiltroStatus(st.value)}>
                  {st.label} <span className="muted" style={{ fontSize: 12 }}>{contagem[st.value] || 0}</span>
                </button>
              ))}
            </div>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginBottom: 14 }}>
            <div style={{ position: 'relative', flex: '2 1 240px' }}>
              <Search size={17} style={{ position: 'absolute', left: 12, top: 12, color: 'var(--text-faint)' }} />
              <input
                type="search"
                placeholder="Buscar por nome, cliente ou local"
                value={busca}
                onChange={(e) => setBusca(e.target.value)}
                style={{ paddingLeft: 38 }}
                aria-label="Buscar projetos"
              />
            </div>
            <select value={filtroTipo} onChange={(e) => setFiltroTipo(e.target.value)} style={{ flex: '1 1 160px', width: 'auto' }} aria-label="Tipo de projeto">
              <option value="todos">Todos os tipos</option>
              <option value="servico">Serviço</option>
              <option value="maquina">Construção de máquina</option>
            </select>
          </div>
        </>
      )}

      {!loading && projects.length > 0 && visiveis.length === 0 && (
        <p className="muted">Nenhum projeto encontrado com esses filtros.</p>
      )}

      <div className="grid cols-2">
        {visiveis.map((p) => {
          const fin = financeiro[p.id] || { recebido: 0, aReceber: 0 };
          const atraso = atrasadas[p.id];
          const ativ = atividade[p.id] || { horas: 0, ultima: null };
          const maquina = p.tipo_projeto === 'maquina';
          const vendidas = Number(p.total_hours_sold) || 0;
          const valorFixo = Number(p.valor_fixo_projeto) || 0;
          const pct = maquina
            ? valorFixo > 0 ? (fin.recebido / valorFixo) * 100 : 0
            : vendidas > 0 ? (ativ.horas / vendidas) * 100 : 0;
          return (
            <button key={p.id} className="panel project-card" onClick={() => navigate(`/project/${p.id}/dashboard`)}>
              <div className="project-card-head">
                <span className="project-avatar" style={{ background: corDoProjeto(p.id) }}>{iniciais(p.name)}</span>
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div className="project-card-name">{p.name}</div>
                  <div className="project-card-sub">
                    {p.client_name || 'Sem cliente'}
                    {p.location ? ` · ${p.location}` : ''}
                  </div>
                </div>
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                <span className="badge">{maquina ? 'Construção de máquina' : 'Serviço'}</span>
                {p.status === 'concluido' && <span className="badge positive">Concluído</span>}
                {p.status === 'arquivado' && <span className="badge">Arquivado</span>}
                {ativ.ultima && <span className="badge">Última jornada {formatDateShort(ativ.ultima)}</span>}
              </div>
              {(maquina ? valorFixo > 0 : vendidas > 0) && (
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5, marginBottom: 5 }} className="muted">
                    <span>
                      {maquina
                        ? `${formatMoney(fin.recebido)} de ${formatMoney(valorFixo)} recebidos`
                        : `${formatHoras(ativ.horas)} de ${formatHoras(vendidas)}`}
                    </span>
                    <span className="mono">{Math.round(pct)}%</span>
                  </div>
                  <div className={'progress' + (!maquina && pct >= 100 ? ' danger' : !maquina && pct >= 80 ? ' warn' : '')}>
                    <span style={{ width: `${Math.min(100, pct)}%` }} />
                  </div>
                </div>
              )}
              <div className="project-card-money">
                <div>
                  <div className="kicker">Recebido</div>
                  <div className="money positive" style={{ fontWeight: 650 }}>{formatMoney(fin.recebido)}</div>
                </div>
                <div>
                  <div className="kicker">A receber</div>
                  <div className="money" style={{ fontWeight: 650 }}>{formatMoney(fin.aReceber)}</div>
                </div>
              </div>
              {atraso && (
                <div className="callout danger" style={{ margin: 0, padding: '8px 10px', fontSize: 13, fontWeight: 600 }}>
                  <AlertTriangle size={16} />
                  <span className="callout-body">
                    {atraso.qtd} fatura{atraso.qtd > 1 ? 's' : ''} atrasada{atraso.qtd > 1 ? 's' : ''} · {formatMoney(atraso.total)}
                  </span>
                </div>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
