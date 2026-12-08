import { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, Printer, Search, X } from 'lucide-react';
import { SECOES, buscarAjuda } from '../data/manual.js';

const PARA = {
  servico: { label: 'Serviço', tone: 'brand' },
  maquina: { label: 'Máquina', tone: 'signal' }
};

function Secao({ s }) {
  const para = PARA[s.para];
  return (
    <section id={s.id} className="panel ajuda-secao">
      <h2>
        {s.titulo} {para && <span className={`badge ${para.tone}`}>{para.label}</span>}
      </h2>
      <p className="ajuda-resumo">{s.resumo}</p>
      {s.passos && (
        <>
          <div className="label">Passo a passo</div>
          <ol className="ajuda-passos">
            {s.passos.map((p, i) => (
              <li key={i}>{p}</li>
            ))}
          </ol>
        </>
      )}
      {s.campos && (
        <>
          <div className="label">{s.passos ? 'Cada campo' : 'O que tem na tela'}</div>
          <dl className="ajuda-campos">
            {s.campos.map(([nome, texto]) => (
              <div key={nome}>
                <dt>{nome}</dt>
                <dd>{texto}</dd>
              </div>
            ))}
          </dl>
        </>
      )}
      {s.dicas && (
        <div className="callout brand ajuda-dicas">
          <span className="callout-body">
            <strong>Importante</strong>
            <ul>
              {s.dicas.map((d, i) => (
                <li key={i}>{d}</li>
              ))}
            </ul>
          </span>
        </div>
      )}
    </section>
  );
}

export default function Ajuda() {
  const navigate = useNavigate();
  const location = useLocation();
  const [aba, setAba] = useState(location.hash === '#duvidas' ? 'duvidas' : 'manual');
  const [busca, setBusca] = useState('');
  const { secoes, duvidas } = useMemo(() => buscarAjuda(busca), [busca]);
  const buscando = busca.trim().length > 0;

  // Link direto para uma seção (/ajuda#horas): rola até ela.
  useEffect(() => {
    const id = location.hash.slice(1);
    if (!id || id === 'duvidas') return;
    requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView({ block: 'start' }));
  }, [location.hash]);

  // Na impressão sai tudo: manual + dúvidas com as respostas abertas, e
  // sempre no tema claro (texto claro do tema escuro some no papel branco).
  useEffect(() => {
    const html = document.documentElement;
    let temaAntes = null;
    const antes = () => {
      document.querySelectorAll('.ajuda details').forEach((d) => (d.open = true));
      temaAntes = html.getAttribute('data-theme');
      html.setAttribute('data-theme', 'light');
    };
    const depois = () => {
      if (temaAntes) html.setAttribute('data-theme', temaAntes);
    };
    window.addEventListener('beforeprint', antes);
    window.addEventListener('afterprint', depois);
    return () => {
      window.removeEventListener('beforeprint', antes);
      window.removeEventListener('afterprint', depois);
    };
  }, []);

  function irPara(id) {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function voltar() {
    if (window.history.state?.idx > 0) navigate(-1);
    else navigate('/');
  }

  const totalDuvidas = duvidas.reduce((n, g) => n + g.perguntas.length, 0);
  const mostrarManual = buscando || aba === 'manual';
  const mostrarDuvidas = buscando || aba === 'duvidas';

  return (
    <div className="home ajuda" style={{ maxWidth: 900 }}>
      <header className="home-header" style={{ justifyContent: 'flex-start' }}>
        <button className="ghost icon-btn no-print" onClick={voltar} aria-label="Voltar">
          <ArrowLeft size={20} />
        </button>
        <div className="topbar-title" style={{ flex: 1 }}>
          <span className="project-name">Ajuda do Zentro</span>
          <span className="project-sub">Manual de operações e dúvidas frequentes</span>
        </div>
        <button className="ghost no-print" onClick={() => window.print()} title="Imprimir ou salvar em PDF">
          <Printer size={18} /> <span className="hide-mobile">Imprimir / PDF</span>
        </button>
      </header>

      <h1 className="ajuda-titulo-impressao">Zentro Projects — Manual de operações e dúvidas</h1>

      <div className="ajuda-busca no-print">
        <Search size={17} aria-hidden="true" />
        <input
          type="search"
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
          placeholder="Buscar: pedágio, fatura, aprovação, sem internet…"
          aria-label="Buscar na ajuda"
        />
        {buscando && (
          <button type="button" className="ghost icon-btn" onClick={() => setBusca('')} aria-label="Limpar busca">
            <X size={16} />
          </button>
        )}
      </div>

      {!buscando && (
        <div className="segmented no-print" role="tablist" aria-label="Parte da ajuda" style={{ marginBottom: 16 }}>
          <button type="button" role="tab" aria-selected={aba === 'manual'} className={aba === 'manual' ? 'on' : ''} onClick={() => setAba('manual')}>
            Manual
          </button>
          <button type="button" role="tab" aria-selected={aba === 'duvidas'} className={aba === 'duvidas' ? 'on' : ''} onClick={() => setAba('duvidas')}>
            Dúvidas
          </button>
        </div>
      )}

      {buscando && secoes.length === 0 && totalDuvidas === 0 && (
        <p className="muted">Nada encontrado para “{busca}”. Tente outra palavra.</p>
      )}

      <div className={mostrarManual ? '' : 'ajuda-oculta'}>
        {buscando && secoes.length > 0 && <h3 className="ajuda-grupo">No manual</h3>}
        {!buscando && (
          <nav className="panel ajuda-indice no-print" aria-label="Índice do manual">
            <div className="label">Índice</div>
            <ol>
              {SECOES.map((s) => (
                <li key={s.id}>
                  <button type="button" className="btn-link" onClick={() => irPara(s.id)}>
                    {s.titulo}
                  </button>
                </li>
              ))}
            </ol>
          </nav>
        )}
        <h2 className="ajuda-titulo-impressao">Manual de operações</h2>
        {secoes.map((s) => (
          <Secao key={s.id} s={s} />
        ))}
      </div>

      <div id="duvidas" className={mostrarDuvidas ? '' : 'ajuda-oculta'}>
        <h2 className="ajuda-titulo-impressao">Dúvidas frequentes</h2>
        {buscando && totalDuvidas > 0 && <h3 className="ajuda-grupo">Nas dúvidas</h3>}
        {duvidas.map((g) => (
          <div key={g.grupo} className="panel ajuda-duvidas">
            <div className="label">{g.grupo}</div>
            {g.perguntas.map((q) => (
              <details key={q.p} open={buscando}>
                <summary>{q.p}</summary>
                <p>{q.r}</p>
              </details>
            ))}
          </div>
        ))}
        {!buscando && (
          <p className="muted no-print" style={{ marginTop: 8 }}>
            Não achou a resposta? Procure pela palavra no campo de busca acima — ela olha o manual inteiro também.
          </p>
        )}
      </div>
    </div>
  );
}

