import { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, FileDown, Search, X } from 'lucide-react';
import { PARTES, SECOES, buscarAjuda, numeroCapitulo } from '../data/manual.js';

export const PDF_MANUAL = '/manual/Manual-Zentro-Projects.pdf';

const PARA = {
  servico: { label: 'Serviço', tone: 'brand' },
  maquina: { label: 'Máquina', tone: 'signal' }
};

function Secao({ s }) {
  const para = PARA[s.para];
  return (
    <section id={s.id} className="panel ajuda-secao">
      <div className="ajuda-kicker">Capítulo {numeroCapitulo(s.id)}</div>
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
  const [aba, setAba] = useState(['#duvidas', '#glossario'].includes(location.hash) ? location.hash.slice(1) : 'manual');
  const [busca, setBusca] = useState('');
  const { secoes, duvidas, glossario } = useMemo(() => buscarAjuda(busca), [busca]);
  const buscando = busca.trim().length > 0;

  // Link direto para uma seção (/ajuda#horas): rola até ela.
  useEffect(() => {
    const id = location.hash.slice(1);
    if (!id || id === 'duvidas' || id === 'glossario') return;
    requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView({ block: 'start' }));
  }, [location.hash]);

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
  const mostrarGlossario = buscando || aba === 'glossario';
  const nadaAchado = buscando && secoes.length === 0 && totalDuvidas === 0 && glossario.length === 0;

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
        <a className="btn-link" href={PDF_MANUAL} target="_blank" rel="noreferrer" aria-label="Manual em PDF" title="Manual completo com imagens das telas (precisa de internet)">
          <FileDown size={17} /> <span className="hide-mobile">Manual em PDF</span>
        </a>
      </header>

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
          <button type="button" role="tab" aria-selected={aba === 'glossario'} className={aba === 'glossario' ? 'on' : ''} onClick={() => setAba('glossario')}>
            Glossário
          </button>
        </div>
      )}

      {nadaAchado && (
        <p className="muted">Nada encontrado para “{busca}”. Tente outra palavra.</p>
      )}

      <div className={mostrarManual ? '' : 'ajuda-oculta'}>
        {buscando && secoes.length > 0 && <h3 className="ajuda-grupo">No manual</h3>}
        {!buscando && (
          <nav className="panel ajuda-indice no-print" aria-label="Índice do manual">
            <div className="label">Índice — na ordem em que o trabalho acontece</div>
            {PARTES.map((p, i) => (
              <div key={p.id} className="ajuda-indice-parte">
                <div className="ajuda-indice-titulo">
                  Parte {i + 1} · {p.titulo}
                </div>
                <ol>
                  {SECOES.filter((s) => s.parte === p.id).map((s) => (
                    <li key={s.id} value={numeroCapitulo(s.id)}>
                      <button type="button" className="btn-link" onClick={() => irPara(s.id)}>
                        {s.titulo}
                      </button>
                    </li>
                  ))}
                </ol>
              </div>
            ))}
          </nav>
        )}
        {secoes.map((s, i) => {
          const novaParte = !buscando && (i === 0 || secoes[i - 1].parte !== s.parte);
          const parte = PARTES.findIndex((p) => p.id === s.parte);
          return (
            <div key={s.id}>
              {novaParte && (
                <h3 className="ajuda-parte">
                  Parte {parte + 1} · {PARTES[parte].titulo}
                </h3>
              )}
              <Secao s={s} />
            </div>
          );
        })}
      </div>

      <div id="duvidas" className={mostrarDuvidas ? '' : 'ajuda-oculta'}>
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
          <p className="muted" style={{ marginTop: 8 }}>
            Não achou a resposta? Procure pela palavra no campo de busca acima — ela olha o manual inteiro também.
          </p>
        )}
      </div>

      <div id="glossario" className={mostrarGlossario ? '' : 'ajuda-oculta'}>
        {buscando && glossario.length > 0 && <h3 className="ajuda-grupo">No glossário</h3>}
        {glossario.length > 0 && (
          <dl className="panel ajuda-campos ajuda-glossario">
            {[...glossario]
              .sort((a, b) => a[0].localeCompare(b[0], 'pt-BR'))
              .map(([termo, def]) => (
                <div key={termo}>
                  <dt>{termo}</dt>
                  <dd>{def}</dd>
                </div>
              ))}
          </dl>
        )}
      </div>
    </div>
  );
}

