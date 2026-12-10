import { useEffect, useRef, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowLeftRight,
  BarChart3,
  ChevronLeft,
  ClipboardCheck,
  ClipboardList,
  Clock,
  Download,
  Factory,
  FileText,
  LayoutDashboard,
  History,
  LogOut,
  MoreHorizontal,
  Paperclip,
  Trash2,
  Upload,
  CircleHelp
} from 'lucide-react';
import BotaoTema from './BotaoTema.jsx';
import IndicadorConexao from './IndicadorConexao.jsx';
import { AJUDA_DA_ABA } from '../data/manual.js';
import Logo from './Logo.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { ProjectProvider, useProject } from '../context/ProjectContext.jsx';
import { downloadProjectBackup, readBackupFile } from '../lib/backup.js';
import { deleteProject, overwriteProjectFromBackup } from '../data/projects.js';
import { listStages } from '../data/stages.js';
import { listStageTeam } from '../data/pessoas.js';
import { listEncomendas } from '../data/encomendas.js';
import { listPecas } from '../data/pecas.js';
import { listFaturas } from '../data/faturas.js';
import { supabase } from '../lib/supabaseClient.js';
import { confirmar, pedirTexto } from '../lib/dialogo.js';

const TAB = {
  dashboard: { to: 'dashboard', label: 'Resumo', Icon: LayoutDashboard },
  projeto: { to: 'projeto', label: 'Projeto', Icon: ClipboardList },
  construcao: { to: 'construcao', label: 'Construção', Icon: Factory },
  fatsat: { to: 'fat-sat', label: 'FAT/SAT', Icon: ClipboardCheck },
  horas: { to: 'horas', label: 'Horas', Icon: Clock },
  lancamentos: { to: 'lancamentos', label: 'Lançamentos', Icon: ArrowLeftRight },
  faturas: { to: 'faturas', label: 'Faturas', Icon: FileText },
  relatorios: { to: 'relatorios', label: 'Relatórios', Icon: BarChart3 },
  anexos: { to: 'anexos', label: 'Anexos', Icon: Paperclip },
  historico: { to: 'historico', label: 'Histórico', Icon: History }
};

/**
 * Abas por tipo de projeto. `principais` vão na barra inferior do celular
 * (alcance do polegar: Horas e Lançamentos são o uso diário em campo); o
 * resto fica em "Mais". No computador, tudo aparece na barra lateral.
 */
function abasDoProjeto(tipo) {
  if (tipo === 'maquina') {
    return {
      todas: [TAB.dashboard, TAB.construcao, TAB.fatsat, TAB.horas, TAB.lancamentos, TAB.faturas, TAB.relatorios, TAB.anexos, TAB.historico],
      principais: [TAB.dashboard, TAB.horas, TAB.lancamentos, TAB.construcao]
    };
  }
  if (tipo === 'servico') {
    return {
      todas: [TAB.dashboard, TAB.projeto, TAB.horas, TAB.lancamentos, TAB.faturas, TAB.relatorios, TAB.anexos, TAB.historico],
      principais: [TAB.dashboard, TAB.horas, TAB.lancamentos, TAB.faturas]
    };
  }
  const todas = [TAB.dashboard, TAB.horas, TAB.lancamentos, TAB.faturas, TAB.relatorios, TAB.anexos, TAB.historico];
  return { todas, principais: todas.slice(0, 4) };
}

const STATUS_LABEL = { andamento: 'Em andamento', concluido: 'Concluído', arquivado: 'Arquivado' };

function LayoutInner() {
  const { project, entries, hours, loading, error, reloadProject, offlineDesde } = useProject();
  const { signOut } = useAuth();
  const navigate = useNavigate();
  const fileInputRef = useRef(null);
  const [restoring, setRestoring] = useState(false);
  const [restoreError, setRestoreError] = useState('');
  const [backingUp, setBackingUp] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [maisOpen, setMaisOpen] = useState(false);
  const location = useLocation();
  // muda a cada restauração pra remontar a aba aberta com os dados novos
  const [restoreVersion, setRestoreVersion] = useState(0);

  const { todas, principais } = abasDoProjeto(project?.tipo_projeto);
  const secundarias = todas.filter((t) => !principais.includes(t));
  const abaAtual = todas.find((t) => location.pathname.endsWith('/' + t.to));
  const maisAtivo = !!abaAtual && secundarias.includes(abaAtual);

  // a faixa de "sem internet" sobe pra não ficar em cima da barra inferior
  useEffect(() => {
    document.body.classList.add('has-bottomnav');
    return () => document.body.classList.remove('has-bottomnav');
  }, []);

  useEffect(() => {
    setMaisOpen(false);
    window.scrollTo(0, 0);
  }, [location.pathname]);

  useEffect(() => {
    document.title = project ? `${project.name} · Zentro` : 'Zentro Projects';
    return () => {
      document.title = 'Zentro Projects';
    };
  }, [project?.name]); // eslint-disable-line react-hooks/exhaustive-deps

  async function handleBackupDownload() {
    setBackingUp(true);
    setRestoreError('');
    try {
      let extra = { faturas: await listFaturas(project.id) };
      if (project.tipo_projeto === 'maquina') {
        const [stages, stageTeam, encomendas, pecas] = await Promise.all([
          listStages(project.id),
          listStageTeam(project.id),
          listEncomendas(project.id),
          listPecas(project.id)
        ]);
        const [{ data: checklistItens, error: e1 }, { data: checklistAtas, error: e2 }] = await Promise.all([
          supabase.from('checklist_itens').select('*').eq('project_id', project.id).order('ordem'),
          supabase.from('checklist_atas').select('*').eq('project_id', project.id)
        ]);
        if (e1 || e2) throw e1 || e2;
        extra = { ...extra, stages, stageTeam, encomendas, pecas, checklistItens, checklistAtas };
      }
      // lançamentos ainda na fila (sem internet) não vão no backup: ainda não existem no servidor
      downloadProjectBackup(
        project,
        entries.filter((e) => !e._pendente),
        hours.filter((h) => !h._pendente),
        extra
      );
    } catch (err) {
      setRestoreError('Não foi possível gerar o backup: ' + err.message);
    } finally {
      setBackingUp(false);
    }
  }

  async function handleDeleteProject() {
    const typed = await pedirTexto({
      titulo: `Excluir o projeto "${project.name}"?`,
      mensagem:
        'Apaga PARA SEMPRE o projeto e tudo dele: lançamentos, horas, faturas, etapas, equipe, encomendas, peças, checklist e anexos. Não tem como desfazer.\n\nSe quiser uma cópia, cancele e use "Backup do projeto" antes (os arquivos da aba Anexos não vão no backup — baixe os que precisar).\n\nPra confirmar, digite o nome do projeto:',
      esperado: project.name,
      confirmar: 'Excluir projeto',
      perigo: true
    });
    if (typed === null) return;
    setDeleting(true);
    setRestoreError('');
    try {
      await deleteProject(project.id);
      navigate('/');
    } catch (err) {
      setRestoreError('Não foi possível excluir o projeto: ' + err.message);
      setDeleting(false);
    }
  }

  async function handleRestoreFile(e) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const ok = await confirmar({
      titulo: 'Restaurar backup por cima deste projeto?',
      mensagem: 'Os lançamentos, horas, faturas, etapas, encomendas, peças e checklist atuais serão substituídos pelos do arquivo. Os anexos não mudam.',
      confirmar: 'Substituir pelos dados do arquivo',
      cancelar: 'Manter como está',
      perigo: true
    });
    if (!ok) return;
    setRestoring(true);
    setRestoreError('');
    try {
      const backup = await readBackupFile(file);
      await overwriteProjectFromBackup(project.id, backup);
      await reloadProject();
      setRestoreVersion((v) => v + 1);
    } catch (err) {
      setRestoreError('Não foi possível restaurar o backup: ' + err.message);
    } finally {
      setRestoring(false);
    }
  }

  const acoes = project && (
    <>
      <button className="sheet-item" onClick={() => { setMaisOpen(false); handleBackupDownload(); }} disabled={backingUp}>
        <Download size={18} /> {backingUp ? 'Gerando backup…' : 'Backup do projeto'}
      </button>
      <button className="sheet-item" onClick={() => { setMaisOpen(false); fileInputRef.current?.click(); }} disabled={restoring}>
        <Upload size={18} /> {restoring ? 'Restaurando…' : 'Restaurar backup'}
      </button>
      <button className="sheet-item danger" onClick={() => { setMaisOpen(false); handleDeleteProject(); }} disabled={deleting}>
        <Trash2 size={18} /> {deleting ? 'Excluindo…' : 'Excluir projeto'}
      </button>
      <button
        className="sheet-item"
        onClick={() => {
          setMaisOpen(false);
          const secao = AJUDA_DA_ABA[abaAtual?.to];
          navigate('/ajuda' + (secao ? '#' + secao : ''));
        }}
      >
        <CircleHelp size={18} /> Ajuda desta tela
      </button>
      <BotaoTema className="sheet-item" size={18} />
      <button className="sheet-item" onClick={() => { setMaisOpen(false); signOut(); }}>
        <LogOut size={18} /> Sair da conta
      </button>
    </>
  );

  const subtitulo = project ? [project.client_name, project.location].filter(Boolean).join(' · ') : '';

  return (
    <div className="app-shell">
      <aside className="sidebar" aria-label="Navegação do projeto">
        <Logo height={30} />
        <button className="sidebar-back" onClick={() => navigate('/')}>
          <ChevronLeft size={16} /> Todos os projetos
        </button>
        {project && (
          <div className="sidebar-project">
            <strong>{project.name}</strong>
            {subtitulo && <span className="muted">{subtitulo}</span>}
          </div>
        )}
        <nav style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          {todas.map(({ to, label, Icon }) => (
            <NavLink key={to} to={to} className={({ isActive }) => 'sidebar-link' + (isActive ? ' active' : '')}>
              <Icon size={18} strokeWidth={2} /> {label}
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-foot">{acoes}</div>
      </aside>

      <div className="main-area">
        <header className="topbar project-topbar">
          <div className="topbar-left">
            <button className="ghost icon-btn back-btn" onClick={() => navigate('/')} aria-label="Voltar para projetos">
              <ArrowLeft size={20} />
            </button>
            <div className="topbar-title">
              <span className="project-name">{project ? project.name : loading ? 'Carregando…' : ''}</span>
              {subtitulo && <span className="project-sub">{subtitulo}</span>}
            </div>
          </div>
          <div className="topbar-right">
            <IndicadorConexao />
            {project?.status && project.status !== 'andamento' && (
              <span className={'badge' + (project.status === 'concluido' ? ' positive' : '')}>{STATUS_LABEL[project.status]}</span>
            )}
          </div>
        </header>

        <main className="content">
          {offlineDesde && (
            <div className="callout warning">
              <span className="callout-body">
                Sem internet. Mostrando os dados salvos neste aparelho em{' '}
                {new Date(offlineDesde).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}.
              </span>
            </div>
          )}
          {restoreError && <div className="callout danger"><span className="callout-body">{restoreError}</span></div>}
          {error && <div className="callout danger"><span className="callout-body">Erro ao carregar projeto: {error}</span></div>}
          {!error && loading && <p className="muted">Carregando dados do projeto…</p>}
          {!error && !loading && project && <Outlet key={restoreVersion} />}
        </main>
      </div>

      <nav className="bottomnav" aria-label="Navegação do projeto">
        {principais.map(({ to, label, Icon }) => (
          <NavLink key={to} to={to} className={({ isActive }) => (isActive ? 'active' : '')}>
            <span className="nav-ico"><Icon size={20} strokeWidth={2} /></span>
            {label}
          </NavLink>
        ))}
        <button type="button" className={maisAtivo || maisOpen ? 'active' : ''} onClick={() => setMaisOpen(true)}>
          <span className="nav-ico"><MoreHorizontal size={20} strokeWidth={2} /></span>
          {maisAtivo ? abaAtual.label : 'Mais'}
        </button>
      </nav>

      {maisOpen && (
        <>
          <div className="sheet-fundo" onClick={() => setMaisOpen(false)} />
          <div className="sheet" role="dialog" aria-label="Mais opções">
            <div className="sheet-grip" />
            <div className="sheet-title">Telas do projeto</div>
            {secundarias.map(({ to, label, Icon }) => (
              <button
                key={to}
                className={'sheet-item' + (abaAtual === TAB[to] || abaAtual?.to === to ? ' active' : '')}
                onClick={() => navigate(to)}
              >
                <Icon size={18} /> {label}
              </button>
            ))}
            <div className="sheet-sep" />
            <div className="sheet-title">Projeto</div>
            {acoes}
          </div>
        </>
      )}

      <input ref={fileInputRef} type="file" accept="application/json" hidden onChange={handleRestoreFile} />
    </div>
  );
}

export default function Layout() {
  const { projectId } = useParams();
  return (
    <ProjectProvider projectId={projectId}>
      <LayoutInner />
    </ProjectProvider>
  );
}
