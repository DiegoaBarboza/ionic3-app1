// Peças de redes sociais do Zentro Projects, no visual claro do site.
//   TEMA=claro node manual/capturar.js   (se ainda não houver manual/prints-claro)
//   node marketing/redes.js
//
// Saída em marketing/saida/redes/:
//   carrossel/          8 imagens 1080x1350 + carrossel.pdf (LinkedIn: post de documento; Instagram: carrossel)
//   posts/              imagens 1080x1350 (LinkedIn e feed do Instagram)
//   stories/            imagens 1080x1920 (status do WhatsApp e stories do Instagram)
// As legendas estão em marketing/LEGENDAS.md.
import { chromium } from 'playwright';
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync, existsSync, rmSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const AQUI = dirname(fileURLToPath(import.meta.url));
const RAIZ = join(AQUI, '..');
const BUILD = join(AQUI, '.build');
const SAIDA = join(AQUI, 'saida', 'redes');
const PRINTS = join(RAIZ, 'manual', 'prints-claro');
rmSync(SAIDA, { recursive: true, force: true });
for (const d of ['carrossel', 'posts', 'stories']) mkdirSync(join(SAIDA, d), { recursive: true });
mkdirSync(BUILD, { recursive: true });

const rel = (p) => relative(BUILD, p).split('\\').join('/');
const fonte = (pkg) => rel(join(RAIZ, 'node_modules', '@fontsource-variable', pkg, 'files', `${pkg}-latin-wght-normal.woff2`));
const MARCA = readFileSync(join(RAIZ, 'public', 'brand', 'zentro-mark.svg'), 'utf8');
let nm = 0;
const marca = () => { const id = 'zm' + ++nm; return MARCA.replace(/id="zbg"/g, `id="${id}"`).replace(/url\(#zbg\)/g, `url(#${id})`); };
const img = (nome) => {
  const p = join(PRINTS, nome + '.jpg');
  if (!existsSync(p)) throw new Error(`Falta o print "${nome}". Rode: TEMA=claro node manual/capturar.js`);
  return rel(p);
};
const ICONES = JSON.parse(execFileSync('node', [join(AQUI, 'ferramentas', 'icones.cjs')], { cwd: RAIZ, encoding: 'utf8' }));
const ico = (n) => `<svg class="ico" viewBox="0 0 24 24">${ICONES[n]}</svg>`;
const cel = (nome, w, pos = '') => `<div class="cel" style="width:${w}px;${pos}"><img src="${img(nome)}"></div>`;
const pc = (nome, w, pos = '', t = 'zentro projects') => `<div class="pc" style="width:${w}px;${pos}"><div class="barra"><i></i><i></i><i></i><b>${t}</b></div><img src="${img(nome)}"></div>`;
const nota = (cor, i, t, s, pos) => `<div class="nota" style="${pos}"><span class="bola ${cor}">${ico(i)}</span><span><b>${t}</b>${s}</span></div>`;

const CSS = (w, h) => `
@font-face { font-family: Inter; src: url('${fonte('inter')}') format('woff2-variations'); font-weight: 100 900; }
@font-face { font-family: Sora; src: url('${fonte('sora')}') format('woff2-variations'); font-weight: 100 800; }
@page { size: ${w}px ${h}px; margin: 0; }
:root { --ink: #14162b; --muted: #555b75; --line: #e5e6f2; --soft: #f6f6fe; --tint: #eeedfe; --indigo: #5b54f0; --indigo-2: #4338ca; --deep: #1d1856; --deep-2: #2a2280; --amber: #f5a524; --amber-ink: #8a5300; --green: #0f9d63; }
* { box-sizing: border-box; }
html, body { margin: 0; }
body { font-family: Inter, sans-serif; color: var(--ink); -webkit-print-color-adjust: exact; print-color-adjust: exact; }
img { display: block; width: 100%; }
.s { width: ${w}px; height: ${h}px; position: relative; overflow: hidden; break-after: page; background: radial-gradient(760px 560px at 100% 0%, #e2dfff 0%, transparent 65%), radial-gradient(620px 460px at 0% 100%, #fff0d2 0%, transparent 60%), #fff; }
.s.lav { background: radial-gradient(700px 520px at 100% 0%, #dcd8ff 0%, transparent 65%), #f6f6fe; }
.s.noite { background: radial-gradient(760px 560px at 100% 0%, #3c32b0 0%, transparent 60%), linear-gradient(170deg, #241d6e 0%, var(--deep) 75%); color: #e9e8ff; }
.s::before { content: ''; position: absolute; inset: 0; background-image: linear-gradient(#5b54f010 1.5px, transparent 1.5px), linear-gradient(90deg, #5b54f010 1.5px, transparent 1.5px); background-size: 54px 54px; }
.s.noite::before { background-image: linear-gradient(#ffffff0c 1.5px, transparent 1.5px), linear-gradient(90deg, #ffffff0c 1.5px, transparent 1.5px); }
.s > * { position: absolute; }
.ico { width: 30px; height: 30px; fill: none; stroke: currentColor; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; flex: none; }
.topo { top: 64px; left: 76px; right: 76px; display: flex; justify-content: space-between; align-items: center; }
.logo { display: flex; align-items: center; gap: 16px; font: 700 32px Sora; letter-spacing: -.01em; }
.logo svg { width: 56px; height: 56px; }
.logo span { color: var(--indigo); font-weight: 500; }
.noite .logo { color: #fff; } .noite .logo span { color: #a9a6ff; }
.pag { font: 600 24px Inter; color: #8a8fa8; letter-spacing: .06em; }
.txt { left: 76px; right: 76px; }
.tag { display: inline-flex; align-items: center; gap: 12px; font: 600 25px Inter; color: var(--indigo-2); background: var(--tint); border-radius: 99px; padding: 10px 24px 10px 18px; margin-bottom: 30px; }
.tag i { width: 13px; height: 13px; border-radius: 50%; background: var(--amber); box-shadow: 0 0 0 6px #f5a52433; }
.noite .tag { background: #ffffff1a; color: #fff; }
h1, h2 { font-family: Sora; margin: 0; letter-spacing: -.03em; color: var(--ink); }
h1 { font-size: 80px; line-height: 1.02; font-weight: 700; }
h2 { font-size: 62px; line-height: 1.06; font-weight: 700; }
h1 b, h2 b { color: var(--indigo); font-weight: 700; }
.noite h1, .noite h2 { color: #fff; } .noite h1 b, .noite h2 b { color: var(--amber); }
.sub { font: 400 32px/1.45 Inter; color: var(--muted); margin: 26px 0 0; }
.noite .sub { color: #c9c6ff; }
.sub b { color: var(--ink); font-weight: 600; }
.cel { background: #11132a; border-radius: 50px; padding: 12px; box-shadow: 0 34px 80px #1d185640, 0 0 0 2px #2c2f52; }
.cel img { border-radius: 39px; }
.pc { border-radius: 18px; overflow: hidden; background: #fff; box-shadow: 0 34px 80px #2a22802a, 0 0 0 2px #dcdcf0; }
.pc .barra { height: 36px; display: flex; align-items: center; gap: 9px; padding: 0 18px; background: #f1f1f8; border-bottom: 2px solid #e3e3ef; }
.pc .barra i { width: 12px; height: 12px; border-radius: 50%; background: #ff6b6b; }
.pc .barra i:nth-child(2) { background: #ffc145; } .pc .barra i:nth-child(3) { background: #3ecf8e; }
.pc .barra b { margin: 0 auto; width: 40%; height: 20px; border-radius: 8px; background: #fff; border: 2px solid #e3e3ef; font: 500 12px/17px Inter; color: #8a8fa8; text-align: center; overflow: hidden; }
.papel { background: #fff; border-radius: 10px; padding: 12px; box-shadow: 0 34px 80px #2a228030, 0 0 0 2px #e3e3ef; }
.nota { display: flex; align-items: center; gap: 16px; background: #fff; border-radius: 22px; padding: 16px 24px 16px 16px; box-shadow: 0 22px 50px #1d185630, 0 0 0 2px #e8e8f4; font: 500 22px/1.3 Inter; color: var(--muted); white-space: nowrap; }
.nota b { display: block; color: var(--ink); font-weight: 650; font-size: 25px; }
.nota .bola { width: 54px; height: 54px; border-radius: 16px; display: grid; place-items: center; }
.verde { background: #e3f7ee; color: var(--green); } .ambar { background: #fff3dc; color: var(--amber-ink); } .indigo { background: var(--tint); color: var(--indigo); }
.lista { list-style: none; margin: 34px 0 0; padding: 0; display: grid; gap: 16px; }
.lista li { display: flex; gap: 18px; align-items: center; font: 500 31px/1.35 Inter; color: var(--ink); background: #fff; border: 2px solid var(--line); border-radius: 22px; padding: 20px 26px; }
.lista li .ico { color: #d9777b; width: 32px; height: 32px; }
.lista.ok li .ico { color: var(--green); stroke-width: 2.6; }
.noite .lista li { background: #ffffff0d; border-color: #ffffff1f; color: #fff; }
.noite .lista li .ico { color: var(--amber); }
.pino { display: flex; align-items: center; gap: 12px; font: 600 24px Inter; background: #fff; border-radius: 99px; padding: 10px 22px 10px 10px; box-shadow: 0 16px 36px #1d185630, 0 0 0 2px #e8e8f4; white-space: nowrap; color: var(--ink); }
.pino i { width: 38px; height: 38px; border-radius: 50%; background: var(--amber); color: #3b2500; display: grid; place-items: center; font: 700 20px Sora; font-style: normal; }
.cta { left: 76px; right: 76px; border-radius: 34px; padding: 40px 46px; background: linear-gradient(140deg, var(--indigo), var(--deep-2)); color: #fff; box-shadow: 0 30px 70px #2a228040; }
.cta b { display: block; font: 700 40px/1.2 Sora; letter-spacing: -.02em; margin-bottom: 12px; }
.cta span { font: 400 28px/1.45 Inter; color: #dedcff; }
.cta strong { color: var(--amber); }
.rod { left: 76px; right: 76px; bottom: 56px; display: flex; justify-content: space-between; align-items: center; font: 500 24px Inter; color: #8a8fa8; }
.seta { font: 700 26px Inter; color: var(--indigo); }
.numero { font: 700 150px/1 Sora; letter-spacing: -.04em; color: #fff; }
.conta { font: 500 27px/1.5 Inter; color: #c9c6ff; }
.selo { display: inline-block; font: 700 25px Inter; color: #3b2500; background: var(--amber); border-radius: 99px; padding: 10px 24px; }
.vagas { display: flex; gap: 14px; }
.vagas span { flex: 1; height: 18px; border-radius: 10px; background: var(--amber); }
`;

const topo = (pag) => `<div class="topo"><div class="logo">${marca()}<div>Zentro <span>Projects</span></div></div>${pag ? `<div class="pag">${pag}</div>` : ''}</div>`;
const rod = (esq, dir = '') => `<div class="rod"><span>${esq}</span><span class="seta">${dir}</span></div>`;

// ───────────── Carrossel de lançamento (8 slides 1080x1350) ─────────────
const T = 8;
const CARROSSEL = [
  `<section class="s">${topo(`1/${T}`)}
    <div class="txt" style="top:196px"><div class="tag"><i></i>Para integradoras e serviço técnico</div>
      <h1>Sua equipe trabalhou o mês inteiro em campo. <b>Quantas horas viraram fatura?</b></h1></div>
    ${cel('inicio', 400, 'left:600px;top:790px')}
    ${nota('verde', 'badge-check', 'Cliente aprovou as horas', 'pelo link, sem senha', 'left:76px;top:900px')}
    ${nota('ambar', 'bell-ring', 'Fatura vence em 5 dias', 'alerta às 7h', 'left:76px;top:1040px')}
    ${rod('', 'Arraste para ver →').replace('class="rod"', 'class="rod" style="right:auto;bottom:70px"')}</section>`,

  `<section class="s lav">${topo(`2/${T}`)}
    <div class="txt" style="top:200px"><div class="tag"><i></i>O problema</div>
      <h2>O dinheiro se perde entre <b>o campo</b> e <b>a cobrança</b></h2>
      <ul class="lista">
        <li>${ico('x')}Horas anotadas no papel ou de cabeça</li>
        <li>${ico('x')}KM e pedágio esquecidos no reembolso</li>
        <li>${ico('x')}Relatório montado em planilha no fim do mês</li>
        <li>${ico('x')}Cliente contestando horas depois da fatura</li>
        <li>${ico('x')}Fatura vencida sem ninguém perceber</li>
      </ul></div>
    ${rod('Feito por quem trabalha em campo', 'Arraste →')}</section>`,

  `<section class="s">${topo(`3/${T}`)}
    <div class="txt" style="top:196px"><div class="tag"><i></i>No campo</div>
      <h2>Lance a jornada <b>na hora</b>, mesmo sem internet</h2>
      <p class="sub">Chegada, almoço, fim, KM e pedágio em poucos toques. Sem sinal, o lançamento fica guardado e sobe sozinho depois.</p></div>
    ${cel('jornada-rapida', 400, 'left:96px;top:720px')}
    ${cel('horas-deslocamento', 400, 'left:584px;top:680px')}
  </section>`,

  `<section class="s lav">${topo(`4/${T}`)}
    <div class="txt" style="top:196px"><div class="tag"><i></i>Para o cliente</div>
      <h2>Relatório de horas <b>pronto</b> em PDF</h2>
      <p class="sub">Data, horários, almoço, KM ida, KM volta e pedágio por dia. Um toque e está pronto para mandar.</p></div>
    <div class="papel" style="left:76px;right:76px;top:640px;transform:rotate(-1.2deg)"><img src="${img('relatorio-pdf')}"></div>
    <div class="pino" style="right:96px;top:700px"><i>1</i>Jornadas do período</div>
    <div class="pino" style="left:60px;top:1000px"><i>2</i>KM e pedágio</div>
    ${rod('', 'Arraste →')}</section>`,

  `<section class="s">${topo(`5/${T}`)}
    <div class="txt" style="top:196px;right:540px"><div class="tag"><i></i>Sem discussão</div>
      <h2>O cliente <b>aprova</b> as horas pelo link</h2>
      <p class="sub">Sem senha, sem cadastro. Ele confere no celular e aprova. Fica registrado quem e quando.</p></div>
    ${cel('aprovar-cliente', 420, 'left:600px;top:230px')}
    ${nota('verde', 'badge-check', 'Aprovado', 'Marcos Lima · 10/12, 14:32', 'left:76px;top:1040px')}
  </section>`,

  `<section class="s noite">${topo(`6/${T}`)}
    <div class="txt" style="top:196px"><div class="tag"><i></i>Construção de máquinas</div>
      <h2>Etapas, peças, encomendas e <b>FAT/SAT</b> no mesmo lugar</h2>
      <p class="sub">Cronograma por etapa, custo previsto contra realizado e checklist de testes de aceite.</p></div>
    ${pc('construcao', 928, 'left:76px;top:650px;box-shadow:0 34px 90px #0b082e99', 'construção · célula de solda')}
  </section>`,

  `<section class="s lav">${topo(`7/${T}`)}
    <div class="txt" style="top:196px"><div class="tag"><i></i>Gestão</div>
      <h2>Saiba quanto <b>cada projeto</b> deu de lucro</h2>
      <p class="sub">Receita, gastos, lucro e horas usadas contra vendidas. Aviso quando o contrato passa de 80%.</p></div>
    ${pc('resumo-servico', 928, 'left:76px;top:640px')}
  </section>`,

  `<section class="s">${topo(`${T}/${T}`)}
    <div class="txt" style="top:196px"><div class="tag"><i></i>Feito por um integrador, para integradores</div>
      <h1 style="font-size:70px">Criei o Zentro para a minha empresa. <b>Agora vou abrir para outras.</b></h1>
      <ul class="lista ok" style="margin-top:40px">
        <li>${ico('check')}Uso diário na Zênite Robótica</li>
        <li>${ico('check')}Implantação e treinamento comigo</li>
      </ul></div>
    <div class="cta" style="bottom:120px"><b>5 vagas com condição de cliente fundador</b><span>Comente <strong>ZENTRO</strong> que eu te mando o manual completo.</span></div>
  </section>`
];

// ───────────── Posts avulsos (1080x1350) ─────────────
const POSTS = {
  '02-deslocamento': `<section class="s">${topo()}
    <div class="txt" style="top:196px"><div class="tag"><i></i>Relatório de horas</div>
      <h2>KM ida, KM volta e pedágio. <b>Nada fica para trás.</b></h2></div>
    <div class="papel" style="left:76px;right:76px;top:560px;transform:rotate(-1.2deg)"><img src="${img('relatorio-pdf')}"></div>
    ${nota('indigo', 'route', 'KM ida 30 · volta 30', 'Pedágio R$ 14,00', 'right:60px;top:1060px')}
    ${rod('Do campo para o PDF em um toque')}</section>`,

  '03-aprovacao': `<section class="s lav">${topo()}
    <div class="txt" style="top:196px;right:540px"><div class="tag"><i></i>Aprovação do cliente</div>
      <h2>"Essas horas não foram feitas." <b>Nunca mais.</b></h2>
      <p class="sub">O cliente aprova o relatório pelo link, antes da fatura.</p></div>
    ${cel('aprovar-cliente', 420, 'left:600px;top:230px')}
    ${nota('verde', 'badge-check', 'Cliente aprovou', 'com nome, data e hora', 'left:76px;top:1060px')}
  </section>`,

  '04-calculadora': `<section class="s noite">${topo()}
    <div class="txt" style="top:196px"><div class="tag"><i></i>Faça a conta</div>
      <h2>Quanto custa esquecer <b>1 hora e meia</b> por semana?</h2></div>
    <div class="txt" style="top:640px">
      <div class="conta">4 técnicos × 1,5 h × R$ 160 × 4,33 semanas</div>
      <div class="numero" style="margin-top:22px">R$ 4.157</div>
      <div style="font:700 40px Sora;color:var(--amber);margin-top:18px">por mês sem cobrar</div>
      <div class="conta" style="margin-top:12px">R$ 49.884 por ano. Sem contar KM e pedágio.</div>
    </div>
    ${rod('Exemplo ilustrativo. Faça com os números da sua equipe.')}</section>`,

  '05-ia-nota': `<section class="s">${topo()}
    <div class="txt" style="top:196px;right:520px"><div class="tag"><i></i>Inteligência artificial</div>
      <h2>Fotografe a nota. <b>A IA preenche o gasto.</b></h2>
      <p class="sub">Categoria, valor, data, cidade e UF lidos da nota fiscal. Você só confere e salva.</p></div>
    ${cel('lancamentos', 420, 'left:600px;top:230px')}
    ${nota('ambar', 'camera', 'Nota lida pela IA', 'Combustível · R$ 212,40', 'left:76px;top:1060px')}
  </section>`,

  '06-sem-internet': `<section class="s lav">${topo()}
    <div class="txt" style="top:196px;right:520px"><div class="tag"><i></i>Chão de fábrica</div>
      <h2>Sem sinal? <b>Lance assim mesmo.</b></h2>
      <p class="sub">O lançamento fica guardado no celular e sobe sozinho quando a internet volta.</p></div>
    ${cel('sem-internet', 420, 'left:600px;top:230px')}
    ${nota('indigo', 'wifi-off', 'Guardado no aparelho', 'sobe quando a internet voltar', 'left:76px;top:1060px')}
  </section>`,

  '07-maquinas': `<section class="s noite">${topo()}
    <div class="txt" style="top:196px"><div class="tag"><i></i>Construção de máquinas</div>
      <h2>Da primeira etapa ao <b>FAT/SAT</b>, sem planilha</h2></div>
    ${pc('construcao', 900, 'left:76px;top:520px;box-shadow:0 34px 90px #0b082e99', 'construção')}
    ${cel('fat-sat-itens', 290, 'left:730px;top:820px')}
  </section>`,

  '08-fundador': `<section class="s">${topo()}
    <div class="txt" style="top:196px"><div class="tag"><i></i>Clientes fundadores</div>
      <h1 style="font-size:72px">Nasceu dentro de uma integradora. <b>Agora está aberto para 5 empresas.</b></h1>
      <p class="sub">Implantação, treinamento e acompanhamento comigo, com condição de cliente fundador.</p></div>
    <div class="txt" style="top:880px"><div class="vagas"><span></span><span></span><span></span><span></span><span></span></div></div>
    <div class="cta" style="bottom:120px"><b>Quer uma das vagas?</b><span>Comente <strong>ZENTRO</strong> ou me chame por mensagem.</span></div>
  </section>`
};

// ───────────── Stories e status (1080x1920) ─────────────
const STORIES = {
  '01-novidade': `<section class="s">${topo()}
    <div class="txt" style="top:240px"><div class="tag"><i></i>Novidade</div>
      <h1>Hora trabalhada em campo é <b>hora cobrada.</b></h1>
      <p class="sub">Criei um sistema para controlar horas, gastos, relatórios e faturas dos projetos. Agora vou abrir para outras empresas.</p></div>
    ${cel('inicio', 520, 'left:280px;top:860px')}
  </section>`,
  '02-aprovacao': `<section class="s lav">${topo()}
    <div class="txt" style="top:240px"><div class="tag"><i></i>Aprovação do cliente</div>
      <h1>O cliente <b>aprova as horas</b> pelo link, antes da fatura.</h1></div>
    ${cel('aprovar-cliente', 520, 'left:280px;top:820px')}
    ${nota('verde', 'badge-check', 'Aprovado', 'sem senha, sem cadastro', 'left:76px;top:1240px')}
  </section>`,
  '03-pergunta': `<section class="s noite">${topo()}
    <div class="txt" style="top:300px"><div class="tag"><i></i>Pergunta rápida</div>
      <h1>Quantas horas sua equipe <b>esquece de lançar</b> por semana?</h1>
      <p class="sub">4 técnicos esquecendo 1,5 h por semana, a R$ 160 a hora, são R$ 4.157 por mês sem cobrar.</p></div>
    <div class="txt" style="top:1160px"><div style="font:600 28px Inter;color:#c9c6ff;margin-bottom:22px">Me responde aqui:</div>
      <ul class="lista" style="margin:0">${['Menos de 1 hora', 'De 1 a 3 horas', 'Mais de 3 horas'].map((t) => `<li style="font-weight:600;justify-content:center;padding:30px">${t}</li>`).join('')}</ul></div>
  </section>`,
  '04-ia-nota': `<section class="s">${topo()}
    <div class="txt" style="top:240px"><div class="tag"><i></i>Inteligência artificial</div>
      <h1>Fotografe a nota. <b>A IA preenche o gasto.</b></h1></div>
    ${cel('lancamentos', 520, 'left:280px;top:800px')}
    ${nota('ambar', 'camera', 'Nota lida pela IA', 'valor, data e cidade', 'left:76px;top:1220px')}
  </section>`,
  '05-maquinas': `<section class="s noite">${topo()}
    <div class="txt" style="top:240px"><div class="tag"><i></i>Construção de máquinas</div>
      <h1>Etapas, peças e <b>FAT/SAT</b> num cronograma só.</h1></div>
    ${pc('construcao', 928, 'left:76px;top:820px;box-shadow:0 34px 90px #0b082e99', 'construção')}
    ${cel('fat-sat-itens', 330, 'left:680px;top:1170px')}
  </section>`,
  '06-vagas': `<section class="s">${topo()}
    <div class="txt" style="top:260px"><div class="tag"><i></i>5 vagas</div>
      <h1>Quer ver funcionando na <b>sua empresa?</b></h1>
      <p class="sub">Condição de cliente fundador para as 5 primeiras empresas: implantação e treinamento comigo.</p></div>
    ${cel('jornada-rapida', 400, 'left:120px;top:900px')}
    ${cel('faturas', 400, 'left:560px;top:960px')}
    <div class="cta" style="bottom:110px"><b>Me chama por mensagem</b><span>Respondo com o manual e marco uma demonstração.</span></div>
  </section>`
};

// ───────────── Render ─────────────
const pagina = (w, h, corpo) => `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><style>${CSS(w, h)}</style></head><body>${corpo}</body></html>`;
const browser = await chromium.launch();
const page = await browser.newPage({ deviceScaleFactor: 1 });
const abrir = async (nome, w, h, corpo) => {
  const arq = join(BUILD, 'redes-' + nome + '.html');
  writeFileSync(arq, pagina(w, h, corpo));
  await page.setViewportSize({ width: w, height: h });
  await page.goto(pathToFileURL(arq).href);
  await page.evaluate(() => document.fonts.ready);
  await page.waitForFunction(() => [...document.images].every((i) => i.complete && i.naturalWidth));
};
await abrir('carrossel', 1080, 1350, CARROSSEL.join(''));
await page.pdf({ path: join(SAIDA, 'carrossel', 'carrossel-lancamento.pdf'), width: '1080px', height: '1350px', printBackground: true, preferCSSPageSize: true });
for (let i = 0; i < CARROSSEL.length; i++) {
  await abrir('c' + i, 1080, 1350, CARROSSEL[i]);
  await page.screenshot({ path: join(SAIDA, 'carrossel', `carrossel-${i + 1}.png`) });
}
for (const [nome, html] of Object.entries(POSTS)) {
  await abrir('p' + nome, 1080, 1350, html);
  await page.screenshot({ path: join(SAIDA, 'posts', `post-${nome}.png`) });
}
for (const [nome, html] of Object.entries(STORIES)) {
  await abrir('s' + nome, 1080, 1920, html);
  await page.screenshot({ path: join(SAIDA, 'stories', `story-${nome}.png`) });
}
await browser.close();
console.log('ok:', SAIDA);
