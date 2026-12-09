// Monta o Manual de Operações em PDF a partir de src/data/manual.js e dos
// prints de manual/prints (gerados por manual/capturar.js).
//
//   npm run manual          prints + PDF
//   node manual/gerar.js    só o PDF (usa os prints que já existem)
//
// Cada bloco (capa, sumário, abertura de parte, capítulo, apêndice,
// contracapa) começa numa página nova. Para o sumário sair com o número de
// página certo, o script imprime cada bloco sozinho, conta as páginas e só
// então gera o PDF final.
import { chromium } from 'playwright';
import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { DUVIDAS, GLOSSARIO, PARTES, PRODUTO, ROTINA, SECOES } from '../src/data/manual.js';

const AQUI = dirname(fileURLToPath(import.meta.url));
const RAIZ = join(AQUI, '..');
const BUILD = join(AQUI, '.build');
const PRINTS = join(AQUI, 'prints');
const SAIDA = join(RAIZ, 'public', 'manual', 'Manual-Zentro-Projects.pdf');
mkdirSync(BUILD, { recursive: true });
mkdirSync(dirname(SAIDA), { recursive: true });

const rel = (p) => relative(BUILD, p).split('\\').join('/');
const fonte = (pkg, arq) => rel(join(RAIZ, 'node_modules', '@fontsource-variable', pkg, 'files', arq));
const MARCA = readFileSync(join(RAIZ, 'public', 'brand', 'zentro-mark.svg'), 'utf8').replace(/id="zbg"/g, 'id="zbg-ID"').replace(/url\(#zbg\)/g, 'url(#zbg-ID)');
let marcas = 0;
const marca = () => MARCA.replace(/ID/g, String(++marcas));
const img = (nome) => {
  if (!existsSync(join(PRINTS, nome + '.jpg'))) throw new Error(`Falta o print "${nome}". Rode: node manual/capturar.js`);
  return rel(join(PRINTS, nome + '.jpg'));
};
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const dois = (n) => String(n).padStart(2, '0');
const PARA = { servico: 'Projetos de serviço', maquina: 'Projetos de máquina', todos: 'Todos os projetos' };
const LARGOS = new Set(['cadastros', 'resumo-servico', 'resumo-maquina', 'construcao', 'pecas', 'encomendas', 'fat-sat', 'relatorios', 'relatorio-pdf']);

// ───────────────────────── Estilo ─────────────────────────
const CSS = `
@font-face { font-family: 'Inter'; src: url('${fonte('inter', 'inter-latin-wght-normal.woff2')}') format('woff2-variations'); font-weight: 100 900; }
@font-face { font-family: 'Sora'; src: url('${fonte('sora', 'sora-latin-wght-normal.woff2')}') format('woff2-variations'); font-weight: 100 800; }
:root { --indigo: #5b54f0; --indigo-esc: #2e1f9e; --ambar: #f5a524; --tinta: #1b1f33; --cinza: #5d6378; --linha: #e4e6ef; --fundo: #f6f7fb; --noite: #0a0c1c; }
@page {
  size: A4; margin: 17mm 17mm 19mm;
  @bottom-left { content: "${PRODUTO.nome} · ${PRODUTO.documento}"; font: 500 7.5pt Inter; color: #8b90a5; }
  @bottom-right { content: counter(page); font: 700 8pt Sora; color: #5b54f0; }
}
@page cheia { margin: 0; @bottom-left { content: none; } @bottom-right { content: none; } }
* { box-sizing: border-box; }
html { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
body { margin: 0; font: 400 9.4pt/1.55 Inter, sans-serif; color: var(--tinta); }
h1, h2, h3, h4 { font-family: Sora, sans-serif; margin: 0; }
.bloco { break-before: page; }
.cheia { page: cheia; height: 297mm; width: 210mm; position: relative; overflow: hidden; color: #eef0ff;
  background:
    radial-gradient(120mm 90mm at 85% 8%, rgba(109,104,255,.55), transparent 70%),
    radial-gradient(110mm 80mm at 0% 100%, rgba(245,165,36,.16), transparent 70%),
    linear-gradient(160deg, #141737 0%, #0a0c1c 60%);
}
.grade { position: absolute; inset: 0; background-image: linear-gradient(rgba(255,255,255,.045) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.045) 1px, transparent 1px); background-size: 10mm 10mm; }
.marca-texto { display: flex; align-items: center; gap: 4mm; font: 700 15pt Sora; letter-spacing: -.01em; }
.marca-texto svg { width: 13mm; height: 13mm; }
.marca-texto span { color: #a9a6ff; font-weight: 500; }

/* Capa */
.capa .topo { position: absolute; top: 20mm; left: 20mm; right: 20mm; display: flex; justify-content: space-between; align-items: center; }
.capa .versao { font: 600 8pt Inter; letter-spacing: .14em; text-transform: uppercase; color: #a3a8c7; border: .3mm solid rgba(255,255,255,.18); border-radius: 10mm; padding: 1.6mm 4mm; }
.capa .titulo { position: absolute; top: 62mm; left: 20mm; width: 120mm; }
.capa .kicker { font: 700 9pt Inter; letter-spacing: .3em; color: var(--ambar); text-transform: uppercase; margin-bottom: 6mm; }
.capa h1 { font-size: 40pt; line-height: 1.02; letter-spacing: -.02em; font-weight: 700; color: #fff; }
.capa .sub { margin-top: 7mm; font-size: 12pt; line-height: 1.45; color: #c3c6e6; width: 105mm; }
.capa .faixa { margin-top: 9mm; width: 26mm; height: 1.4mm; border-radius: 1mm; background: linear-gradient(90deg, var(--ambar), #6d68ff); }
.capa .vitrine { position: absolute; left: 20mm; right: 0; bottom: 24mm; height: 135mm; }
.capa .vitrine .pc { position: absolute; right: -18mm; bottom: 22mm; width: 160mm; border-radius: 3mm 0 0 3mm; }
.capa .vitrine .cel { position: absolute; left: 0; bottom: 0; width: 56mm; }
.capa .rodape { position: absolute; bottom: 12mm; left: 20mm; right: 20mm; display: flex; justify-content: space-between; font: 500 8pt Inter; color: #8f94b8; }

/* Molduras */
.cel { background: #05060c; border-radius: 6.5mm; padding: 1.5mm; box-shadow: 0 2.5mm 7mm rgba(18,18,60,.28), 0 0 0 .3mm #2a2d45; }
.cel img { display: block; width: 100%; border-radius: 5.2mm; }
.pc { border-radius: 2.6mm; overflow: hidden; background: #0d0f1e; box-shadow: 0 2.5mm 8mm rgba(18,18,60,.25), 0 0 0 .3mm #2a2d45; }
.pc .barra { height: 5.2mm; display: flex; align-items: center; gap: 1.3mm; padding: 0 3mm; background: #1a1d33; }
.pc .barra i { width: 1.7mm; height: 1.7mm; border-radius: 50%; background: #3b3f5c; }
.pc .barra i:first-child { background: #f87171; } .pc .barra i:nth-child(2) { background: #fbbf24; } .pc .barra i:nth-child(3) { background: #34d399; }
.pc .barra b { margin-left: 3mm; flex: 1; height: 2.6mm; border-radius: 2mm; background: #262a45; }
.pc img { display: block; width: 100%; }
.papel { background: #fff; box-shadow: 0 2mm 7mm rgba(18,18,60,.18), 0 0 0 .3mm #dfe2ec; }
.papel img { display: block; width: 100%; }

/* Páginas internas */
.pagina-titulo { font-size: 24pt; letter-spacing: -.015em; margin-bottom: 2mm; }
.olho { font: 700 7.6pt Inter; letter-spacing: .22em; text-transform: uppercase; color: var(--indigo); }
.lead { font-size: 11pt; line-height: 1.55; color: #3a3f57; margin: 4mm 0 6mm; }
.apresentacao p { margin: 0 0 3.2mm; }
.convencoes { display: grid; grid-template-columns: 1fr 1fr; gap: 3mm; margin: 5mm 0 7mm; }
.convencoes div { background: var(--fundo); border: .25mm solid var(--linha); border-radius: 2.4mm; padding: 3mm 3.6mm; font-size: 8.8pt; color: var(--cinza); }
.convencoes strong { display: block; color: var(--tinta); font: 600 9.4pt Sora; margin-bottom: 1mm; }
.fluxo { display: grid; grid-template-columns: repeat(4, 1fr); gap: 2.6mm; margin-top: 3mm; }
.fluxo div { position: relative; border-radius: 2.4mm; padding: 3.2mm 3mm 3mm; background: linear-gradient(160deg, #f1f0ff, #fff); border: .25mm solid #dcdaff; min-height: 25mm; }
.fluxo b { display: block; font: 700 15pt Sora; color: var(--indigo); line-height: 1; margin-bottom: 1.6mm; }
.fluxo strong { display: block; font: 600 9pt Sora; margin-bottom: .8mm; }
.fluxo span { font-size: 7.8pt; color: var(--cinza); line-height: 1.4; display: block; }

.sumario h2 { margin-bottom: 3mm; }
.sum-parte { margin-top: 1.2mm; break-inside: avoid; }
.sum-linha { display: flex; align-items: baseline; gap: 2mm; padding: .35mm 0; font-size: 9pt; line-height: 1.3; }
.sum-linha .t { white-space: nowrap; }
.sum-linha .p { flex: 1; border-bottom: .35mm dotted #c3c6d6; transform: translateY(-1mm); }
.sum-linha .n { width: 8mm; text-align: right; font: 600 9.4pt Sora; color: var(--tinta); }
.sum-linha.parte { font: 700 10pt Sora; color: var(--tinta); border-top: .3mm solid var(--linha); padding-top: 1.2mm; }
.sum-linha.parte .num { color: var(--indigo); margin-right: 3mm; }
.sum-linha.cap { padding-left: 7mm; color: #3a3f57; }
.sum-linha.cap .c { color: #9a9fb5; width: 6mm; display: inline-block; font-variant-numeric: tabular-nums; }

/* Abertura de parte */
.abre .num { position: absolute; top: 34mm; left: 20mm; font: 800 110pt/0.85 Sora; color: transparent; -webkit-text-stroke: .5mm rgba(169,166,255,.55); letter-spacing: -.04em; }
.abre .txt { position: absolute; top: 112mm; left: 20mm; right: 26mm; }
.abre .txt .olho { color: var(--ambar); }
.abre h2 { font-size: 34pt; line-height: 1.05; color: #fff; margin: 3mm 0 5mm; letter-spacing: -.02em; }
.abre p { font-size: 12pt; color: #c3c6e6; max-width: 135mm; line-height: 1.5; }
.abre ol { list-style: none; padding: 0; margin: 12mm 0 0; border-top: .3mm solid rgba(255,255,255,.14); }
.abre li { display: flex; gap: 5mm; padding: 3.2mm 0; border-bottom: .3mm solid rgba(255,255,255,.1); font: 500 11pt Inter; color: #e3e5fb; }
.abre li b { font: 700 11pt Sora; color: #a9a6ff; width: 9mm; }
.abre .marca-texto { position: absolute; bottom: 16mm; left: 20mm; font-size: 11pt; }
.abre .marca-texto svg { width: 9mm; height: 9mm; }

/* Capítulo */
.cap-cabeca { border-bottom: .35mm solid var(--linha); padding-bottom: 4mm; margin-bottom: 1mm; position: relative; }
.cap-cabeca .grande { position: absolute; right: 0; top: -3mm; font: 800 40pt/1 Sora; color: #eeedff; letter-spacing: -.03em; }
.cap-cabeca h2 { font-size: 21pt; letter-spacing: -.015em; line-height: 1.15; margin: 2mm 0 2.6mm; max-width: 140mm; position: relative; }
.selo { display: inline-flex; align-items: center; gap: 1.4mm; font: 600 7.6pt Inter; letter-spacing: .04em; padding: 1mm 3mm; border-radius: 10mm; background: #efeeff; color: #4b44d6; position: relative; }
.selo.maquina { background: #fff3dc; color: #a15c00; }
.selo.servico { background: #e3f6ff; color: #0b6b93; }
h3.secao { font: 700 8pt Inter; letter-spacing: .18em; text-transform: uppercase; color: var(--indigo); margin: 6mm 0 3mm; display: flex; align-items: center; gap: 3mm; break-after: avoid; }
h3.secao::after { content: ''; flex: 1; height: .3mm; background: var(--linha); }
.galeria { display: flex; justify-content: center; gap: 7mm; margin: 5mm 0 2mm; break-inside: avoid; }
.galeria figure, .largo { margin: 0; }
.galeria.n3 figure { width: 50mm; } .galeria.n2 figure { width: 56mm; } .galeria.n1 figure { width: 60mm; }
.largo { width: 158mm; margin: 5mm auto 2mm; break-inside: avoid; }
figcaption { font-size: 7.8pt; color: var(--cinza); text-align: center; margin-top: 2.6mm; line-height: 1.35; }
figcaption b { color: var(--tinta); font-weight: 600; }
.lado { float: right; width: 58mm; margin: 2mm 0 4mm 8mm; }
ol.passos { counter-reset: p; list-style: none; padding: 0; margin: 0; }
ol.passos li { position: relative; padding-left: 9mm; margin: 0 0 2.4mm; break-inside: avoid; }
ol.passos li::before { counter-increment: p; content: counter(p); position: absolute; left: 0; top: .1mm; width: 5.6mm; height: 5.6mm; border-radius: 50%; background: var(--indigo); color: #fff; font: 700 7.8pt/5.6mm Sora; text-align: center; }
table.campos { width: 100%; border-collapse: collapse; font-size: 8.9pt; }
table.campos td { padding: 2.1mm 3mm; border-bottom: .25mm solid var(--linha); vertical-align: top; }
table.campos tr { break-inside: avoid; }
table.campos td:first-child { width: 33%; font-weight: 600; color: #22264a; }
table.campos tr:nth-child(odd) td { background: #f7f8fc; }
.nota { clear: both; margin: 5mm 0 0; border-left: 1.2mm solid var(--ambar); background: #fff8ea; padding: 3mm 4.4mm; border-radius: 0 2.2mm 2.2mm 0; break-inside: avoid; }
.nota strong { display: block; font: 700 8pt Inter; letter-spacing: .16em; text-transform: uppercase; color: #a15c00; margin-bottom: 1.2mm; }
.nota ul { margin: 0; padding-left: 4.4mm; } .nota li { margin: .8mm 0; }
.limpa { clear: both; }

/* Notificação (capítulo de alertas) */
.notificacao { width: 108mm; margin: 6mm auto 2mm; border-radius: 5mm; padding: 4mm 4.6mm; background: linear-gradient(160deg, #23264a, #14162c); color: #eef0ff; box-shadow: 0 3mm 9mm rgba(18,18,60,.3); break-inside: avoid; }
.notificacao .app { display: flex; align-items: center; gap: 2mm; font: 600 7.8pt Inter; color: #a3a8c7; margin-bottom: 2mm; }
.notificacao .app svg { width: 5mm; height: 5mm; }
.notificacao .app em { margin-left: auto; font-style: normal; }
.notificacao strong { font: 600 9.6pt Sora; display: block; margin-bottom: 1.4mm; }
.notificacao p { margin: 0; font-size: 8.6pt; line-height: 1.5; color: #d6d8f2; }

/* Apêndices */
.rotina { display: grid; grid-template-columns: 1fr 1fr; gap: 5mm; margin-top: 6mm; }
.rotina div { border: .3mm solid var(--linha); border-radius: 3mm; padding: 4mm 4.6mm; break-inside: avoid; }
.rotina h4 { font-size: 11pt; color: var(--indigo); margin-bottom: 3mm; }
.rotina ul { list-style: none; padding: 0; margin: 0; }
.rotina li { position: relative; padding-left: 6.4mm; margin: 0 0 2.4mm; font-size: 9pt; }
.rotina li::before { content: ''; position: absolute; left: 0; top: .6mm; width: 3.4mm; height: 3.4mm; border: .35mm solid #9a97f5; border-radius: .8mm; }
.duvida-grupo { font: 700 11pt Sora; color: var(--indigo); margin: 6mm 0 2mm; break-after: avoid; }
.duvida { display: grid; grid-template-columns: 7mm 1fr; gap: 0 2mm; padding: 2.6mm 0; border-bottom: .25mm solid var(--linha); break-inside: avoid; }
.duvida i { font: 700 8pt/5.4mm Sora; font-style: normal; width: 5.4mm; height: 5.4mm; border-radius: 50%; background: #efeeff; color: var(--indigo); text-align: center; }
.duvida b { display: block; font-weight: 600; margin-bottom: .8mm; }
.duvida span { color: #4a4f66; }
.glossario { columns: 2; column-gap: 9mm; margin-top: 3mm; }
.glossario div { break-inside: avoid; margin: 0 0 2.5mm; }
.glossario dt { font: 600 9.6pt Sora; color: var(--indigo-esc); }
.glossario dd { margin: .4mm 0 0; color: #4a4f66; font-size: 8.6pt; line-height: 1.4; }

/* Contracapa */
.contracapa .centro { position: absolute; top: 88mm; left: 0; right: 0; text-align: center; }
.contracapa .centro svg { width: 34mm; height: 34mm; }
.contracapa h2 { font-size: 26pt; color: #fff; margin: 7mm 0 3mm; letter-spacing: -.01em; }
.contracapa h2 span { color: #a9a6ff; font-weight: 500; }
.contracapa .centro p { color: #c3c6e6; font-size: 11.5pt; max-width: 120mm; margin: 0 auto; line-height: 1.5; }
.contracapa .autor { position: absolute; bottom: 26mm; left: 0; right: 0; text-align: center; color: #a3a8c7; font-size: 8.6pt; }
.contracapa .autor img { height: 15mm; display: block; margin: 0 auto 3mm; }
.contracapa .autor strong { display: block; color: #eef0ff; font: 600 10.4pt Sora; margin-bottom: 1.2mm; }
`;

// ───────────────────────── Peças ─────────────────────────
let figura = 0;
function moldura(nome) {
  if (nome === 'relatorio-pdf') return `<div class="papel"><img src="${img(nome)}"></div>`;
  if (LARGOS.has(nome)) return `<div class="pc"><div class="barra"><i></i><i></i><i></i><b></b></div><img src="${img(nome)}"></div>`;
  return `<div class="cel"><img src="${img(nome)}"></div>`;
}
function legenda(p) {
  figura++;
  return `<figcaption><b>Figura ${figura}</b> — ${esc(p.legenda)}</figcaption>`;
}
function galeria(prints) {
  let out = '';
  let celulares = [];
  const despeja = () => {
    if (!celulares.length) return;
    out += `<div class="galeria n${celulares.length}">${celulares.map((p) => `<figure>${moldura(p.img)}${legenda(p)}</figure>`).join('')}</div>`;
    celulares = [];
  };
  for (const p of prints) {
    if (LARGOS.has(p.img)) {
      despeja();
      out += `<figure class="largo">${moldura(p.img)}${legenda(p)}</figure>`;
    } else celulares.push(p);
  }
  despeja();
  return out;
}

const parteDe = (id) => PARTES.findIndex((p) => p.id === id);

function capitulo(s, n) {
  const ip = parteDe(s.parte);
  const prints = s.prints || [];
  const celulares = prints.filter((p) => !LARGOS.has(p.img));
  const largos = prints.filter((p) => LARGOS.has(p.img));
  // Um celular só: fica ao lado do texto. Se houver também print de
  // computador, ele vai para o fim do capítulo (evita meia página em branco).
  const lado = celulares.length === 1;
  let corpo = '';
  if (lado) corpo += `<figure class="lado">${moldura(celulares[0].img)}${legenda(celulares[0])}</figure>`;
  else if (prints.length) corpo += galeria(prints);
  const fim = lado && largos.length ? `<div class="limpa"></div>${galeria(largos)}` : '';
  if (s.id === 'alertas') {
    corpo += `<div class="notificacao"><div class="app">${marca()} Zentro Projects <em>07:00</em></div>
      <strong>Zentro Projects — 3 pendência(s)</strong>
      <p>❗ Linha robótica de montagem de rodas: Marcos Lima pediu correção nas horas (2026-12-01 a 2026-12-05) — "Dia 04 foram 10h, não 11h."<br>
      💸 Linha robótica de montagem de rodas: fatura "Medição 2 – novembro" (NF 1234) de R$ 18.000,00 vencida em 2026-12-01<br>
      📦 Célula de solda MIG – Linha 3: encomenda "Base usinada e gabaritos de fixação" atrasada (prazo 2026-12-02)</p></div>
      <figcaption style="margin-bottom:4mm"><b>Figura ${++figura}</b> — Exemplo de alerta diário (texto real enviado pelo Zentro).</figcaption>`;
  }
  if (s.passos) corpo += `<h3 class="secao">Passo a passo</h3><ol class="passos">${s.passos.map((p) => `<li>${esc(p)}</li>`).join('')}</ol>`;
  if (s.campos) corpo += `<h3 class="secao">${s.passos ? 'Campos e opções' : 'O que tem na tela'}</h3><table class="campos">${s.campos.map(([a, b]) => `<tr><td>${esc(a)}</td><td>${esc(b)}</td></tr>`).join('')}</table>`;
  if (s.dicas) corpo += `<div class="nota"><strong>Importante</strong><ul>${s.dicas.map((d) => `<li>${esc(d)}</li>`).join('')}</ul></div>`;
  corpo += fim;
  return `<section class="bloco cap" id="cap-${s.id}">
    <div class="cap-cabeca">
      <div class="grande">${dois(n)}</div>
      <div class="olho">Capítulo ${n} · Parte ${ip + 1} — ${esc(PARTES[ip].titulo)}</div>
      <h2>${esc(s.titulo)}</h2>
      <span class="selo ${s.para}">${PARA[s.para]}</span>
    </div>
    <p class="lead">${esc(s.resumo)}</p>
    ${corpo}<div class="limpa"></div>
  </section>`;
}

function capa() {
  return `<section class="bloco cheia capa"><div class="grade"></div>
    <div class="topo"><div class="marca-texto">${marca()}<div>Zentro <span>Projects</span></div></div><div class="versao">Versão ${PRODUTO.versao}</div></div>
    <div class="titulo"><div class="kicker">${PRODUTO.documento}</div><h1>Guia completo de uso</h1><div class="faixa"></div><p class="sub">${esc(PRODUTO.subtitulo)}.</p></div>
    <div class="vitrine">
      <div class="pc"><div class="barra"><i></i><i></i><i></i><b></b></div><img src="${img('construcao')}"></div>
      <div class="cel"><img src="${img('inicio')}"></div>
    </div>
    <div class="rodape"><span>${PRODUTO.data}</span><span>Horas · Gastos · Faturas · Construção de máquinas</span></div>
  </section>`;
}

function apresentacao() {
  return `<section class="bloco apresentacao" id="apresentacao">
    <div class="olho">Apresentação</div>
    <h2 class="pagina-titulo">Bem-vindo ao Zentro Projects</h2>
    <p class="lead">Este manual acompanha a vida de um projeto do começo ao fim: da instalação do aplicativo ao último recebimento. Siga as partes na ordem na primeira vez; depois, use o sumário para ir direto ao assunto.</p>
    <p>Cada capítulo explica uma tela: para que ela serve, o passo a passo da tarefa principal e o significado de cada campo. As imagens mostram o aplicativo real, preenchido com <strong>dados fictícios de demonstração</strong>.</p>
    <div class="convencoes">
      <div><strong>Selos de tipo de projeto</strong>"Projetos de serviço", "Projetos de máquina" ou "Todos os projetos": indicam a quem o capítulo se aplica.</div>
      <div><strong>Passo a passo</strong>Sequência numerada para executar a tarefa principal da tela.</div>
      <div><strong>Campos e opções</strong>Tabela com cada campo da tela e o que preencher nele.</div>
      <div><strong>Importante</strong>Quadro com cuidados e regras que evitam retrabalho.</div>
    </div>
    <h3 class="secao">O caminho de um projeto no Zentro</h3>
    <div class="fluxo">${PARTES.map((p, i) => `<div><b>${dois(i + 1)}</b><strong>${esc(p.titulo)}</strong><span>${esc(p.descricao)}</span></div>`).join('')}</div>
    <div class="nota" style="margin-top:7mm"><strong>Ajuda dentro do aplicativo</strong>Todo este conteúdo também está no app, com busca: menu ⋮ da tela inicial → "Ajuda e manual", ou "Ajuda desta tela" dentro de cada projeto. Funciona mesmo sem internet.</div>
  </section>`;
}

const APENDICES = [
  { id: 'ap-rotina', letra: 'A', titulo: 'Rotina recomendada' },
  { id: 'ap-duvidas', letra: 'B', titulo: 'Dúvidas frequentes' },
  { id: 'ap-glossario', letra: 'C', titulo: 'Glossário' }
];

function sumario(pag) {
  const n = (id) => `<span class="n">${pag[id] ?? '00'}</span>`;
  let h = `<section class="bloco sumario" id="sumario"><div class="olho">Conteúdo</div><h2 class="pagina-titulo">Sumário</h2>
    <div class="sum-linha parte"><span class="t">Apresentação</span><span class="p"></span>${n('apresentacao')}</div>`;
  PARTES.forEach((p, i) => {
    h += `<div class="sum-parte"><div class="sum-linha parte"><span class="t"><span class="num">Parte ${i + 1}</span>${esc(p.titulo)}</span><span class="p"></span>${n('parte-' + p.id)}</div>`;
    SECOES.forEach((s, k) => {
      if (s.parte === p.id) h += `<div class="sum-linha cap"><span class="t"><span class="c">${k + 1}</span>${esc(s.titulo)}</span><span class="p"></span>${n('cap-' + s.id)}</div>`;
    });
    h += '</div>';
  });
  h += `<div class="sum-parte"><div class="sum-linha parte"><span class="t">Apêndices</span></div>${APENDICES.map((a) => `<div class="sum-linha cap"><span class="t"><span class="c">${a.letra}</span>${a.titulo}</span><span class="p"></span>${n(a.id)}</div>`).join('')}</div></section>`;
  return h;
}

function abertura(p, i) {
  const caps = SECOES.map((s, k) => [s, k + 1]).filter(([s]) => s.parte === p.id);
  return `<section class="bloco cheia abre" id="parte-${p.id}"><div class="grade"></div>
    <div class="num">${dois(i + 1)}</div>
    <div class="txt"><div class="olho">Parte ${i + 1}</div><h2>${esc(p.titulo)}</h2><p>${esc(p.descricao)}</p>
      <ol>${caps.map(([s, k]) => `<li><b>${dois(k)}</b>${esc(s.titulo)}</li>`).join('')}</ol></div>
    <div class="marca-texto">${marca()}<div>Zentro <span>Projects</span></div></div>
  </section>`;
}

function apendices() {
  const cab = (a, lead) => `<div class="olho">Apêndice ${a.letra}</div><h2 class="pagina-titulo">${a.titulo}</h2>${lead ? `<p class="lead">${lead}</p>` : ''}`;
  const rotina = `<section class="bloco" id="ap-rotina">${cab(APENDICES[0], 'Um roteiro simples para manter os projetos em dia. Imprima esta página e use como checklist.')}
    <div class="rotina">${ROTINA.map((r) => `<div><h4>${esc(r.quando)}</h4><ul>${r.itens.map((i) => `<li>${esc(i)}</li>`).join('')}</ul></div>`).join('')}</div></section>`;
  let q = 0;
  const duvidas = `<section class="bloco" id="ap-duvidas">${cab(APENDICES[1], 'As perguntas mais comuns no uso diário, com a resposta direta.')}
    ${DUVIDAS.map((g) => `<div class="duvida-grupo">${esc(g.grupo)}</div>${g.perguntas.map((d) => `<div class="duvida"><i>${++q}</i><div><b>${esc(d.p)}</b><span>${esc(d.r)}</span></div></div>`).join('')}`).join('')}</section>`;
  const termos = [...GLOSSARIO].sort((a, b) => a[0].localeCompare(b[0], 'pt-BR'));
  const glossario = `<section class="bloco" id="ap-glossario">${cab(APENDICES[2], 'Os termos usados no aplicativo e neste manual.')}
    <dl class="glossario">${termos.map(([t, d]) => `<div><dt>${esc(t)}</dt><dd>${esc(d)}</dd></div>`).join('')}</dl></section>`;
  return rotina + duvidas + glossario;
}

function contracapa() {
  return `<section class="bloco cheia contracapa"><div class="grade"></div>
    <div class="centro">${marca()}<h2>Zentro <span>Projects</span></h2><p>Horas, gastos e faturas dos seus projetos, do escritório ao chão de fábrica.</p></div>
    <div class="autor"><img src="${rel(join(RAIZ, 'public', 'logo-zenite.png'))}"><strong>Desenvolvido pela Zênite Robótica</strong>${PRODUTO.documento} · Versão ${PRODUTO.versao} · ${PRODUTO.data}</div>
  </section>`;
}

function documento(pag = {}) {
  figura = 0;
  marcas = 0;
  const partes = PARTES.map((p, i) => abertura(p, i) + SECOES.map((s, k) => [s, k + 1]).filter(([s]) => s.parte === p.id).map(([s, k]) => capitulo(s, k)).join('')).join('');
  return `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><title>${PRODUTO.nome} — ${PRODUTO.documento}</title><style>${CSS}</style></head>
    <body>${capa()}${apresentacao()}${sumario(pag)}${partes}${apendices()}${contracapa()}</body></html>`;
}

// ───────────────────────── Impressão ─────────────────────────
const contarPaginas = (buf) => (buf.toString('latin1').match(/\/Type\s*\/Page[^s]/g) || []).length;
const PDF = { format: 'A4', printBackground: true, preferCSSPageSize: true };

const arquivo = join(BUILD, 'manual.html');
writeFileSync(arquivo, documento());
const browser = await chromium.launch();
const page = await browser.newPage();
await page.goto(pathToFileURL(arquivo).href, { waitUntil: 'networkidle' });
await page.evaluate(() => document.fonts.ready);

// 1ª passada: páginas de cada bloco, imprimindo um de cada vez.
const blocos = await page.$$eval('.bloco', (els) => els.map((e, i) => e.id || 'bloco-' + i));
const paginas = {};
let atual = 1;
for (let i = 0; i < blocos.length; i++) {
  await page.evaluate((k) => document.querySelectorAll('.bloco').forEach((e, j) => (e.style.display = j === k ? '' : 'none')), i);
  const n = contarPaginas(await page.pdf(PDF));
  paginas[blocos[i]] = atual;
  atual += n;
}
const total = atual - 1;

// 2ª passada: sumário com os números certos, documento inteiro.
writeFileSync(arquivo, documento(paginas));
await page.goto(pathToFileURL(arquivo).href, { waitUntil: 'networkidle' });
await page.evaluate(() => document.fonts.ready);
const final = await page.pdf({ ...PDF, path: SAIDA, tagged: true, outline: true });
await browser.close();
const n = contarPaginas(final);
if (n !== total) throw new Error(`Paginação mudou entre as passadas (${n} ≠ ${total}); o sumário ficaria errado.`);
console.log(`Manual gerado: ${relative(RAIZ, SAIDA)} — ${n} páginas, ${(final.length / 1048576).toFixed(1)} MB`);
