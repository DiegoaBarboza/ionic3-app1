// Gera as peças de divulgação do Zentro Projects (LinkedIn e WhatsApp)
// usando os prints do manual (dados fictícios).
//
//   node manual/capturar.js   (se os prints ainda não existirem)
//   node marketing/gerar.js
//
// Saída em marketing/saida/:
//   linkedin-carrossel.pdf        carrossel (post de documento), 1080x1350
//   linkedin-post-2/3/4.png       imagens dos posts seguintes, 1080x1350
//   whatsapp-status-1/2/3.png     status do WhatsApp, 1080x1920
import { chromium } from 'playwright';
import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const AQUI = dirname(fileURLToPath(import.meta.url));
const RAIZ = join(AQUI, '..');
const BUILD = join(AQUI, '.build');
const SAIDA = join(AQUI, 'saida');
const PRINTS = join(RAIZ, 'manual', 'prints');
mkdirSync(BUILD, { recursive: true });
mkdirSync(SAIDA, { recursive: true });

const rel = (p) => relative(BUILD, p).split('\\').join('/');
const fonte = (pkg) => rel(join(RAIZ, 'node_modules', '@fontsource-variable', pkg, 'files', `${pkg}-latin-wght-normal.woff2`));
const MARCA = readFileSync(join(RAIZ, 'public', 'brand', 'zentro-mark.svg'), 'utf8');
let n = 0;
const marca = () => { const id = 'm' + ++n; return MARCA.replace(/id="zbg"/g, `id="${id}"`).replace(/url\(#zbg\)/g, `url(#${id})`); };
const img = (nome) => {
  const p = join(PRINTS, nome + '.jpg');
  if (!existsSync(p)) throw new Error(`Falta o print "${nome}". Rode: node manual/capturar.js`);
  return rel(p);
};
const cel = (nome, w) => `<div class="cel" style="width:${w}px"><img src="${img(nome)}"></div>`;
const pc = (nome, w) => `<div class="pc" style="width:${w}px"><div class="barra"><i></i><i></i><i></i><b></b></div><img src="${img(nome)}"></div>`;
const papel = (nome, w) => `<div class="papel" style="width:${w}px"><img src="${img(nome)}"></div>`;

const CSS = (w, h) => `
@font-face { font-family: Inter; src: url('${fonte('inter')}') format('woff2-variations'); font-weight: 100 900; }
@font-face { font-family: Sora; src: url('${fonte('sora')}') format('woff2-variations'); font-weight: 100 800; }
@page { size: ${w}px ${h}px; margin: 0; }
* { box-sizing: border-box; }
html, body { margin: 0; padding: 0; }
body { font-family: Inter, sans-serif; color: #eef0ff; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
.s { width: ${w}px; height: ${h}px; position: relative; overflow: hidden; break-after: page;
  background:
    radial-gradient(620px 480px at 88% 6%, rgba(109,104,255,.55), transparent 70%),
    radial-gradient(560px 420px at 0% 100%, rgba(245,165,36,.17), transparent 70%),
    linear-gradient(160deg, #141737 0%, #0a0c1c 62%); }
.s::before { content: ''; position: absolute; inset: 0; background-image: linear-gradient(rgba(255,255,255,.04) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.04) 1px, transparent 1px); background-size: 54px 54px; }
.s > * { position: absolute; }
.topo { top: 64px; left: 80px; right: 80px; display: flex; justify-content: space-between; align-items: center; }
.logo { display: flex; align-items: center; gap: 18px; font: 700 34px Sora; letter-spacing: -.01em; }
.logo svg { width: 58px; height: 58px; }
.logo span { color: #a9a6ff; font-weight: 500; }
.pag { font: 600 24px Inter; color: #8f94b8; letter-spacing: .1em; }
.txt { left: 80px; right: 80px; }
.kicker { font: 700 24px Inter; letter-spacing: .26em; text-transform: uppercase; color: #f5a524; margin-bottom: 26px; }
h1 { font: 700 74px/1.05 Sora; letter-spacing: -.025em; margin: 0; color: #fff; }
h1 em { font-style: normal; color: #a9a6ff; }
h2 { font: 700 60px/1.08 Sora; letter-spacing: -.02em; margin: 0; color: #fff; }
h2 em { font-style: normal; color: #f5a524; }
p.sub { font: 400 32px/1.45 Inter; color: #c3c6e6; margin: 26px 0 0; }
p.sub b { color: #fff; font-weight: 600; }
.faixa { width: 120px; height: 8px; border-radius: 6px; background: linear-gradient(90deg, #f5a524, #6d68ff); margin-top: 36px; }
ul.lista { list-style: none; margin: 34px 0 0; padding: 0; }
ul.lista li { font: 500 33px/1.35 Inter; color: #dfe1f6; padding: 22px 0 22px 64px; border-bottom: 1px solid rgba(255,255,255,.1); position: relative; }
ul.lista li::before { content: '✕'; position: absolute; left: 0; top: 22px; width: 42px; height: 42px; border-radius: 50%; background: rgba(248,113,113,.16); color: #f87171; font: 700 22px/42px Inter; text-align: center; }
ul.lista.ok li::before { content: '✓'; background: rgba(52,211,153,.16); color: #34d399; }
.chips { display: flex; flex-wrap: wrap; gap: 14px; margin-top: 30px; }
.chips span { font: 600 25px Inter; color: #e7e8ff; background: rgba(109,104,255,.22); border: 1px solid rgba(169,166,255,.35); border-radius: 40px; padding: 12px 24px; }
.rodape { left: 80px; right: 80px; bottom: 56px; display: flex; justify-content: space-between; align-items: center; font: 500 24px Inter; color: #8f94b8; }
.seta { font: 700 26px Inter; color: #f5a524; }
.cel { background: #05060c; border-radius: 46px; padding: 11px; box-shadow: 0 30px 80px rgba(0,0,0,.55), 0 0 0 2px #2a2d45; }
.cel img { display: block; width: 100%; border-radius: 36px; }
.pc { border-radius: 18px; overflow: hidden; background: #0d0f1e; box-shadow: 0 30px 80px rgba(0,0,0,.55), 0 0 0 2px #2a2d45; }
.pc .barra { height: 36px; display: flex; align-items: center; gap: 9px; padding: 0 20px; background: #1a1d33; }
.pc .barra i { width: 12px; height: 12px; border-radius: 50%; background: #f87171; }
.pc .barra i:nth-child(2) { background: #fbbf24; } .pc .barra i:nth-child(3) { background: #34d399; }
.pc .barra b { margin-left: 18px; flex: 1; height: 16px; border-radius: 10px; background: #262a45; }
.pc img, .papel img { display: block; width: 100%; }
.papel { background: #fff; border-radius: 6px; overflow: hidden; box-shadow: 0 30px 80px rgba(0,0,0,.55); }
.selo { font: 700 26px Inter; color: #0a0c1c; background: #f5a524; border-radius: 40px; padding: 14px 30px; display: inline-block; }
.cta { left: 80px; right: 80px; bottom: 150px; background: rgba(255,255,255,.06); border: 1px solid rgba(255,255,255,.14); border-radius: 30px; padding: 40px 44px; }
.cta b { display: block; font: 700 40px/1.2 Sora; color: #fff; margin-bottom: 14px; }
.cta span { font: 400 30px/1.45 Inter; color: #c3c6e6; }
.cta span strong { color: #f5a524; }
`;

const topo = (pag) => `<div class="topo"><div class="logo">${marca()}<div>Zentro <span>Projects</span></div></div>${pag ? `<div class="pag">${pag}</div>` : ''}</div>`;
const rod = (dir, esq = 'Feito por quem trabalha em campo') => `<div class="rodape"><span>${esq}</span><span class="seta">${dir}</span></div>`;

// ───────────── Carrossel do LinkedIn (1080x1350) ─────────────
const T = 8;
const CARROSSEL = [
  `<section class="s">${topo(`1/${T}`)}
    <div class="txt" style="top:200px"><div class="kicker">Para integradores e serviço técnico</div>
      <h1>Sua equipe trabalhou o mês inteiro em campo.<br><em>Quantas horas viraram fatura?</em></h1><div class="faixa"></div></div>
    <div style="left:600px; top:720px">${cel('inicio', 390)}</div>
    <div class="txt" style="top:780px; right:540px"><p class="sub" style="margin:0">O Zentro Projects organiza <b>horas, gastos, relatório e cobrança</b> de cada projeto, do celular.</p><p class="seta" style="margin-top:40px">Arraste para ver →</p></div>
    </section>`,

  `<section class="s">${topo(`2/${T}`)}
    <div class="txt" style="top:210px"><div class="kicker">O problema</div>
      <h2>O dinheiro se perde entre <em>o campo</em> e <em>a cobrança</em></h2>
      <ul class="lista">
        <li>Horas anotadas no papel ou de cabeça</li>
        <li>KM e pedágio esquecidos no reembolso</li>
        <li>Relatório montado em planilha no fim do mês</li>
        <li>Cliente contestando horas depois da fatura</li>
        <li>Fatura vencida sem ninguém perceber</li>
      </ul></div>
    ${rod('Arraste →')}</section>`,

  `<section class="s">${topo(`3/${T}`)}
    <div class="txt" style="top:200px"><div class="kicker">No campo</div>
      <h2>Lance a jornada <em>na hora</em>, mesmo sem internet</h2>
      <p class="sub">Início, almoço, fim, KM e pedágio em poucos toques. Sem sinal? O lançamento fica guardado e sobe sozinho quando a internet volta.</p></div>
    <div style="left:110px; top:640px">${cel('jornada-rapida', 400)}</div>
    <div style="left:570px; top:600px">${cel('horas-form', 400)}</div>
    </section>`,

  `<section class="s">${topo(`4/${T}`)}
    <div class="txt" style="top:200px"><div class="kicker">Para o cliente</div>
      <h2>Relatório de horas <em>pronto</em> em PDF</h2>
      <p class="sub">Data, horários, almoço, KM ida, KM volta e pedágio por dia. Um toque e está pronto para mandar.</p></div>
    <div style="left:80px; top:560px">${papel('relatorio-pdf', 920)}</div>
    ${rod('Arraste →')}</section>`,

  `<section class="s">${topo(`5/${T}`)}
    <div class="txt" style="top:200px; right:520px"><div class="kicker">Sem discussão</div>
      <h2>O cliente <em>aprova</em> as horas pelo link</h2>
      <p class="sub">Sem senha, sem cadastro. Ele abre no celular, confere e aprova. Fica registrado quem aprovou e quando.</p>
      <div class="chips"><span>Aprovado</span><span>Data e nome</span><span>Histórico</span></div></div>
    <div style="left:600px; top:250px">${cel('aprovar-cliente', 400)}</div>
    </section>`,

  `<section class="s">${topo(`6/${T}`)}
    <div class="txt" style="top:200px"><div class="kicker">Construção de máquinas</div>
      <h2>Etapas, peças, encomendas e <em>FAT/SAT</em> no mesmo lugar</h2>
      <p class="sub">Cronograma por etapa, lista de peças com custo previsto × realizado e checklist de testes de aceite.</p></div>
    <div style="left:80px; top:580px">${pc('construcao', 920)}</div>
    </section>`,

  `<section class="s">${topo(`7/${T}`)}
    <div class="txt" style="top:200px"><div class="kicker">Gestão</div>
      <h2>Saiba quanto <em>cada projeto</em> deu de lucro</h2>
      <p class="sub">Receita, gastos, lucro e horas usadas × vendidas. Alerta no celular quando o contrato passa de 80%.</p></div>
    <div style="left:80px; top:580px">${pc('resumo-servico', 920)}</div>
    </section>`,

  `<section class="s">${topo(`${T}/${T}`)}
    <div class="txt" style="top:220px"><div class="kicker">Feito por um integrador, para integradores</div>
      <h1>Criei o Zentro para a minha empresa. <em>Agora vou abrir para outras.</em></h1>
      <ul class="lista ok" style="margin-top:40px">
        <li>Uso diário na Zênite Robótica</li>
        <li>Funciona no celular e no computador</li>
        <li>Implantação e treinamento comigo</li>
      </ul></div>
    <div class="cta"><b>5 vagas com condição de cliente fundador</b><span>Comente <strong>ZENTRO</strong> que eu te mando o manual completo, ou me chame no WhatsApp para uma demonstração.</span></div>
    ${rod('', 'Zentro Projects')}</section>`
];

// ───────────── Imagens avulsas dos posts (1080x1350) ─────────────
const POSTS = {
  'linkedin-post-2': `<section class="s">${topo()}
    <div class="txt" style="top:200px"><div class="kicker">Relatório de horas</div>
      <h2>KM ida, KM volta e pedágio. <em>Nada fica para trás.</em></h2></div>
    <div style="left:80px; top:560px">${papel('relatorio-pdf', 920)}</div>
    ${rod('zentro projects', 'Do campo para o PDF em um toque')}</section>`,
  'linkedin-post-3': `<section class="s">${topo()}
    <div class="txt" style="top:200px; right:520px"><div class="kicker">Aprovação do cliente</div>
      <h2>"Essas horas não foram feitas." <em>Nunca mais.</em></h2>
      <p class="sub">O cliente aprova o relatório pelo link, antes da fatura.</p></div>
    <div style="left:600px; top:250px">${cel('aprovar-cliente', 400)}</div>
    ${rod('', 'Zentro Projects')}</section>`,
  'linkedin-post-4': `<section class="s">${topo()}
    <div class="txt" style="top:200px"><div class="kicker">Construção de máquinas</div>
      <h2>Da etapa de projeto ao <em>FAT/SAT</em>, sem planilha</h2></div>
    <div style="left:80px; top:520px">${pc('construcao', 920)}</div>
    <div style="left:740px; top:850px">${cel('fat-sat-itens', 280)}</div>
    ${rod('', 'Zentro Projects')}</section>`
};

// ───────────── Status do WhatsApp (1080x1920) ─────────────
const STATUS = {
  'whatsapp-status-1': `<section class="s">${topo()}
    <div class="txt" style="top:230px"><div class="kicker">Novidade</div>
      <h1>Hora trabalhada em campo <em>é hora cobrada.</em></h1>
      <p class="sub">Criei um sistema para controlar horas, gastos, relatórios e faturas dos projetos da Zênite. Agora vou abrir para outras empresas.</p></div>
    <div style="left:310px; top:900px">${cel('inicio', 460)}</div>
    </section>`,
  'whatsapp-status-2': `<section class="s">${topo()}
    <div class="txt" style="top:230px"><div class="kicker">Zentro Projects</div>
      <h1>O cliente <em>aprova as horas</em> pelo link, antes da fatura.</h1></div>
    <div style="left:290px; top:760px">${cel('aprovar-cliente', 500)}</div>
    </section>`,
  'whatsapp-status-3': `<section class="s">${topo()}
    <div class="txt" style="top:260px"><div class="kicker">5 vagas</div>
      <h1>Quer ver funcionando na <em>sua empresa?</em></h1>
      <p class="sub">Condição de cliente fundador para as 5 primeiras empresas: implantação e treinamento comigo.</p></div>
    <div style="left:120px; top:680px">${cel('jornada-rapida', 400)}</div>
    <div style="left:560px; top:730px">${cel('aprovacao', 400)}</div>
    <div class="cta" style="bottom:110px"><b>Me chama aqui no WhatsApp</b><span>Respondo com o manual e marco uma demonstração.</span></div>
    </section>`
};

const pagina = (w, h, corpo) => `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><style>${CSS(w, h)}</style></head><body>${corpo}</body></html>`;

const browser = await chromium.launch();
const ctx = await browser.newContext({ deviceScaleFactor: 1 });
const page = await ctx.newPage();
const abrir = async (nome, w, h, corpo) => {
  const arq = join(BUILD, nome + '.html');
  writeFileSync(arq, pagina(w, h, corpo));
  await page.setViewportSize({ width: w, height: h });
  await page.goto(pathToFileURL(arq).href);
  await page.evaluate(() => document.fonts.ready);
  await page.waitForFunction(() => [...document.images].every((i) => i.complete && i.naturalWidth));
  // Nada pode vazar da arte: confere se algum bloco passa da borda.
  const fora = await page.evaluate(({ w, h }) => [...document.querySelectorAll('.s > *')].filter((el) => {
    const r = el.getBoundingClientRect();
    const s = el.closest('.s').getBoundingClientRect();
    return r.bottom - s.top > h + 1 || r.right - s.left > w + 1;
  }).map((el) => el.className || el.tagName), { w, h });
  if (fora.length) console.warn(`  aviso em ${nome}: passa da borda →`, fora.join(', '));
};

await abrir('linkedin-carrossel', 1080, 1350, CARROSSEL.join(''));
await page.pdf({ path: join(SAIDA, 'linkedin-carrossel.pdf'), width: '1080px', height: '1350px', printBackground: true, preferCSSPageSize: true });
for (let i = 0; i < CARROSSEL.length; i++) {
  await abrir(`carrossel-${i + 1}`, 1080, 1350, CARROSSEL[i]);
  await page.screenshot({ path: join(SAIDA, `linkedin-carrossel-${i + 1}.png`) });
}
for (const [nome, html] of Object.entries(POSTS)) {
  await abrir(nome, 1080, 1350, html);
  await page.screenshot({ path: join(SAIDA, nome + '.png') });
}
for (const [nome, html] of Object.entries(STATUS)) {
  await abrir(nome, 1080, 1920, html);
  await page.screenshot({ path: join(SAIDA, nome + '.png') });
}
await browser.close();
console.log('Peças em', SAIDA);
