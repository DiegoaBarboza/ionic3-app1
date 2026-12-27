// Gera o material impresso e digital do Zentro Projects, no visual claro do site:
//   marketing/saida/Folder-Zentro-Projects.pdf     folder A4 com 3 dobras (2 páginas, com sangria de 3 mm)
//   marketing/saida/Catalogo-Zentro-Projects.pdf   catálogo rápido "como funciona" (A4, 8 páginas)
//   site/assets/og.png                             imagem de compartilhamento do site (1200x630)
//
//   TEMA=claro node manual/capturar.js     (telas no tema claro)
//   node marketing/impressos.js
//
// Contatos: preencha CONTATO abaixo e rode de novo.
import { chromium } from 'playwright';
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const CONTATO = {
  whatsapp: '',        // como deve aparecer impresso, ex.: (19) 99999-0000
  email: '',           // ex.: contato@zentroprojects.com.br
  site: '',            // ex.: zentroprojects.com.br
  // Para onde o QR Code aponta. Troque pelo site quando ele estiver no ar.
  qr: 'https://ionic3-app1.vercel.app/manual/Manual-Zentro-Projects.pdf',
  qrTexto: 'Aponte a câmera e veja o manual completo'
};

const AQUI = dirname(fileURLToPath(import.meta.url));
const RAIZ = join(AQUI, '..');
const BUILD = join(AQUI, '.build');
const SAIDA = join(AQUI, 'saida');
const PRINTS = join(RAIZ, 'manual', 'prints-claro');
mkdirSync(BUILD, { recursive: true });
mkdirSync(SAIDA, { recursive: true });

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
const ZENITE = rel(join(RAIZ, 'public', 'logo-zenite.png'));
const ICONES = JSON.parse(execFileSync('node', [join(AQUI, 'ferramentas', 'icones.cjs')], { cwd: RAIZ, encoding: 'utf8' }));
const ico = (n) => `<svg class="ico" viewBox="0 0 24 24">${ICONES[n]}</svg>`;
const qr = execFileSync('python3', ['-c', `
import qrcode, qrcode.image.svg, sys, io
q = qrcode.QRCode(border=0, error_correction=qrcode.constants.ERROR_CORRECT_M)
q.add_data(sys.argv[1]); q.make(fit=True)
b = io.BytesIO(); q.make_image(image_factory=qrcode.image.svg.SvgPathImage).save(b)
sys.stdout.write(b.getvalue().decode())`, CONTATO.qr], { encoding: 'utf8' }).replace(/<\?xml[^>]*>/, '');

const cel = (nome, w, extra = '') => `<div class="cel" style="width:${w}mm;${extra}"><img src="${img(nome)}"></div>`;
const pc = (nome, w, extra = '', titulo = 'zentro projects') => `<div class="pc" style="width:${w}mm;${extra}"><div class="barra"><i></i><i></i><i></i><b>${titulo}</b></div><img src="${img(nome)}"></div>`;
const logo = (tam = 9) => `<div class="logo" style="font-size:${tam * 1.45}pt">${marca().replace('<svg', `<svg style="width:${tam}mm;height:${tam}mm"`)}<div>Zentro <span>Projects</span></div></div>`;
const contatoLinhas = () => [
  CONTATO.whatsapp && `<div class="ct">${ico('message-circle')}<span>${CONTATO.whatsapp}</span></div>`,
  CONTATO.email && `<div class="ct">${ico('file-text')}<span>${CONTATO.email}</span></div>`,
  CONTATO.site && `<div class="ct">${ico('route')}<span>${CONTATO.site}</span></div>`
].filter(Boolean).join('');

const BASE = `
@font-face { font-family: Inter; src: url('${fonte('inter')}') format('woff2-variations'); font-weight: 100 900; }
@font-face { font-family: Sora; src: url('${fonte('sora')}') format('woff2-variations'); font-weight: 100 800; }
:root { --ink: #14162b; --muted: #555b75; --line: #e5e6f2; --soft: #f6f6fe; --tint: #eeedfe; --indigo: #5b54f0; --indigo-2: #4338ca; --deep: #1d1856; --deep-2: #2a2280; --amber: #f5a524; --amber-ink: #8a5300; --green: #0f9d63; --red: #d93f45; }
* { box-sizing: border-box; }
html, body { margin: 0; padding: 0; }
body { font: 400 9pt/1.5 Inter, sans-serif; color: var(--ink); -webkit-print-color-adjust: exact; print-color-adjust: exact; }
h1, h2, h3 { font-family: Sora, sans-serif; margin: 0; letter-spacing: -.02em; line-height: 1.08; }
p { margin: 0; }
img { display: block; width: 100%; }
.ico { width: 4.4mm; height: 4.4mm; fill: none; stroke: currentColor; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; flex: none; }
.logo { display: flex; align-items: center; gap: 2.6mm; font-family: Sora; font-weight: 700; letter-spacing: -.01em; white-space: nowrap; }
.logo span { color: var(--indigo); font-weight: 500; }
.tag { display: inline-flex; align-items: center; gap: 1.6mm; font: 600 7.4pt Inter; color: var(--indigo-2); background: var(--tint); border-radius: 10mm; padding: 1.2mm 3mm 1.2mm 2.2mm; }
.tag i { width: 1.6mm; height: 1.6mm; border-radius: 50%; background: var(--amber); box-shadow: 0 0 0 .8mm #f5a52433; }
.tag.escuro { background: #ffffff1a; color: #fff; }
.grade { position: absolute; inset: 0; background-image: linear-gradient(#5b54f010 .2mm, transparent .2mm), linear-gradient(90deg, #5b54f010 .2mm, transparent .2mm); background-size: 8mm 8mm; pointer-events: none; }
.cel { background: #11132a; border-radius: 6mm; padding: 1.3mm; box-shadow: 0 3mm 8mm #1d185633, 0 0 0 .25mm #2c2f52; }
.cel img { border-radius: 4.9mm; }
.pc { border-radius: 2.4mm; overflow: hidden; background: #fff; box-shadow: 0 3mm 9mm #2a228024, 0 0 0 .25mm #dcdcf0; }
.pc .barra { height: 4.6mm; display: flex; align-items: center; gap: 1.1mm; padding: 0 2.4mm; background: #f1f1f8; border-bottom: .25mm solid #e3e3ef; }
.pc .barra i { width: 1.5mm; height: 1.5mm; border-radius: 50%; background: #ff6b6b; }
.pc .barra i:nth-child(2) { background: #ffc145; } .pc .barra i:nth-child(3) { background: #3ecf8e; }
.pc .barra b { margin: 0 auto; width: 40%; height: 2.6mm; border-radius: 1mm; background: #fff; border: .2mm solid #e3e3ef; font: 500 5pt/2.3mm Inter; color: #8a8fa8; text-align: center; overflow: hidden; }
.nota { position: absolute; display: flex; align-items: center; gap: 2mm; background: #fff; border-radius: 3mm; padding: 1.8mm 3mm 1.8mm 1.8mm; box-shadow: 0 2.5mm 6mm #1d18562e, 0 0 0 .25mm #e8e8f4; font: 500 6.6pt/1.3 Inter; color: var(--muted); white-space: nowrap; }
.nota b { display: block; color: var(--ink); font-weight: 650; font-size: 7.4pt; }
.nota .bola { width: 6.4mm; height: 6.4mm; border-radius: 2mm; display: grid; place-items: center; flex: none; }
.nota .bola .ico { width: 3.6mm; height: 3.6mm; }
.verde { background: #e3f7ee; color: var(--green); } .ambar { background: #fff3dc; color: var(--amber-ink); } .indigo { background: var(--tint); color: var(--indigo); }
.ct { display: flex; align-items: center; gap: 2mm; font: 600 9pt Inter; }
.ct .ico { color: var(--indigo); }
.passos { list-style: none; margin: 0; padding: 0; }
.passos li { display: grid; grid-template-columns: 8mm 1fr; gap: .6mm 3mm; position: relative; }
.passos .n { grid-row: span 2; width: 8mm; height: 8mm; border-radius: 2.4mm; background: var(--indigo); color: #fff; display: grid; place-items: center; }
.passos .n .ico { width: 4mm; height: 4mm; }
.passos h3 { font-size: 9pt; letter-spacing: -.01em; align-self: end; }
.passos p { color: var(--muted); font-size: 7.6pt; line-height: 1.45; }
.ok { list-style: none; margin: 0; padding: 0; display: grid; gap: 2.2mm; }
.ok li { display: flex; gap: 2.2mm; align-items: flex-start; font-size: 8pt; color: var(--muted); line-height: 1.45; }
.ok li b { color: var(--ink); font-weight: 600; }
.ok li .ico { width: 3.8mm; height: 3.8mm; color: var(--green); stroke-width: 2.6; margin-top: .3mm; }
.cartao { background: #fff; border: .25mm solid var(--line); border-radius: 3.4mm; padding: 3.6mm; }
.cartao .bola { width: 8mm; height: 8mm; border-radius: 2.4mm; display: grid; place-items: center; background: var(--tint); color: var(--indigo); margin-bottom: 2mm; }
.cartao h3 { font-size: 9pt; letter-spacing: -.01em; margin-bottom: 1mm; }
.cartao p { font-size: 7.6pt; color: var(--muted); line-height: 1.45; }
.fundador { border-radius: 4mm; padding: 4.4mm; background: linear-gradient(150deg, #fff4dc, #fff 60%); border: .3mm solid #f2d390; }
.fundador .selo { display: inline-block; font: 700 6.8pt Inter; color: #3b2500; background: var(--amber); border-radius: 10mm; padding: 1mm 2.6mm; margin-bottom: 2mm; }
.fundador h3 { font-size: 11pt; line-height: 1.15; margin-bottom: 1.4mm; }
.fundador p { font-size: 7.6pt; color: var(--muted); }
.vagas { display: flex; gap: 1.2mm; margin-top: 2.6mm; }
.vagas span { flex: 1; height: 1.6mm; border-radius: 1mm; background: var(--amber); }
.qr { background: #fff; border-radius: 3mm; padding: 2.4mm; box-shadow: 0 0 0 .25mm var(--line); }
.qr svg { display: block; width: 100%; height: auto; }
.qr svg path { fill: var(--deep); }
.escuro { color: #e9e8ff; }
`;

// ─────────────────────────── FOLDER (A4 com 3 dobras) ───────────────────────────
// Página com sangria: 303 x 216 mm. Painéis (de fora): aba 97 | verso 100 | capa 100.
const S = 3;
const FOLDER_CSS = `
@page { size: 303mm 216mm; margin: 0; }
.fl { width: 303mm; height: 216mm; position: relative; overflow: hidden; break-after: page; background: #fff; }
.pn { position: absolute; top: 0; height: 216mm; overflow: hidden; }
.pn .in { position: absolute; top: ${S + 9}mm; bottom: ${S + 9}mm; left: 8mm; right: 8mm; }
.pn.primeiro .in { left: ${S + 8}mm; } .pn.ultimo .in { right: ${S + 8}mm; }
.claro { background: radial-gradient(120mm 90mm at 100% 0%, #e2dfff 0%, transparent 65%), radial-gradient(90mm 70mm at 0% 100%, #fff0d2 0%, transparent 60%), #fff; }
.lavanda { background: var(--soft); }
.noite { background: radial-gradient(90mm 70mm at 100% 0%, #3c32b0 0%, transparent 60%), linear-gradient(170deg, #241d6e 0%, var(--deep) 75%); }
.pn h2 { font-size: 17pt; margin: 3mm 0 3mm; }
.pn .lead { color: var(--muted); font-size: 8.2pt; line-height: 1.5; }
.capa h1 { font-size: 27pt; line-height: 1.02; letter-spacing: -.03em; margin-top: 12mm; }
.capa h1 b { color: var(--indigo); font-weight: 700; }
.capa .lead { margin-top: 4mm; font-size: 9pt; }
.compara { display: grid; gap: 0; margin-top: 4mm; border: .25mm solid var(--line); border-radius: 3.4mm; overflow: hidden; background: #fff; }
.compara div { padding: 2.6mm 3mm; display: grid; grid-template-columns: 4mm 1fr; gap: 1.6mm; font-size: 7.6pt; line-height: 1.4; }
.compara div + div { border-top: .25mm solid var(--line); }
.compara .de { color: var(--muted); background: #fffafa; }
.compara .de .ico { color: #d9777b; width: 3.6mm; height: 3.6mm; }
.compara .para .ico { color: var(--green); width: 3.6mm; height: 3.6mm; stroke-width: 2.6; }
.compara .para b { font-weight: 600; }
.dobra-guia { position: absolute; top: 0; bottom: 0; width: 0; border-left: .2mm dashed #00000000; }
`;

const painel = (x, w, cls, corpo) => `<section class="pn ${cls}" style="left:${x}mm;width:${w}mm">${corpo}</section>`;
// Coordenadas com sangria: o 1º painel começa em 0 e tem largura 97+3.
const X1 = 0, W1 = S + 97, X2 = S + 97, W2 = 100, X3 = S + 197, W3 = 100 + S;
const XI1 = 0, WI1 = S + 100, XI2 = S + 100, WI2 = 100, XI3 = S + 200, WI3 = 97 + S;

const FORA = `<div class="fl">
  ${painel(X1, W1, 'lavanda primeiro', `<div class="grade"></div><div class="in">
    <span class="tag"><i></i>O problema</span>
    <h2>O dinheiro se perde entre o campo e a cobrança</h2>
    <p class="lead">Ninguém esquece de trabalhar. Esquece de anotar, de cobrar o deslocamento, de mandar o relatório e de olhar o vencimento.</p>
    <div class="compara">
      ${[
        ['Horas anotadas no papel ou no WhatsApp', '<b>Jornada lançada no celular</b>, com cronômetro'],
        ['KM e pedágio esquecidos', '<b>KM ida, volta e pedágio</b> direto no relatório'],
        ['Relatório montado em planilha', '<b>PDF pronto</b> em um toque'],
        ['Cliente contesta depois da fatura', '<b>Cliente aprova pelo link</b> antes de faturar'],
        ['Fatura vencida sem ninguém ver', '<b>Alerta às 7h</b> no celular']
      ].map(([a, b]) => `<div class="de">${ico('x')}<span>${a}</span></div><div class="para">${ico('check')}<span>${b}</span></div>`).join('')}
    </div>
    <div style="margin-top:5mm;border-radius:3.4mm;padding:4mm;background:linear-gradient(160deg,var(--deep-2),var(--deep));color:#e9e8ff">
      <div style="font:600 7.2pt Inter;color:#c9c6ff">Exemplo: 4 técnicos, R$ 160 a hora, 1,5 h esquecida por semana</div>
      <div style="font:700 19pt/1.1 Sora;color:#fff;margin-top:1.6mm;letter-spacing:-.02em">R$ 4.157 <span style="font:600 8pt Inter;color:var(--amber)">por mês sem cobrar</span></div>
      <div style="font-size:6.6pt;color:#c9c6ff;margin-top:1.4mm">4 × 1,5 h × R$ 160 × 4,33 semanas. Faça a conta com os seus números.</div>
    </div>
  </div>`)}
  ${painel(X2, W2, '', `<div class="in" style="display:flex;flex-direction:column">
    ${logo(8)}
    <h2 style="margin-top:10mm">Veja funcionando com um projeto seu</h2>
    <p class="lead">Uma conversa de 30 minutos para entender sua operação e mostrar o sistema na prática.</p>
    <div style="display:grid;grid-template-columns:30mm 1fr;gap:4mm;align-items:center;margin-top:7mm">
      <div class="qr">${qr}</div>
      <p style="font:600 8.4pt/1.4 Inter;color:var(--ink)">${CONTATO.qrTexto}</p>
    </div>
    <div style="display:grid;gap:2.6mm;margin-top:6mm">${contatoLinhas()}</div>
    <h3 style="font-size:9.4pt;margin:7mm 0 3mm">Na implantação você recebe</h3>
    <ul class="ok">
      <li>${ico('check')}<span><b>Configuração e cadastros</b> feitos junto com você</span></li>
      <li>${ico('check')}<span><b>Treinamento</b> da equipe de campo e do escritório</span></li>
      <li>${ico('check')}<span><b>Manual de operações</b> com 56 páginas, passo a passo</span></li>
      <li>${ico('check')}<span><b>Acompanhamento</b> até o primeiro relatório aprovado</span></li>
    </ul>
    <div class="fundador" style="margin-top:auto">
      <span class="selo">Clientes fundadores</span>
      <h3>5 vagas com condição especial</h3>
      <p>Implantação acompanhada, condição de fundador e participação nas próximas funções.</p>
      <div class="vagas"><span></span><span></span><span></span><span></span><span></span></div>
    </div>
    <div style="display:flex;align-items:center;justify-content:space-between;margin-top:6mm;font-size:6.8pt;color:var(--muted)">
      <span>Criado pela Zênite Robótica</span><img src="${ZENITE}" style="width:9mm">
    </div>
  </div>`)}
  ${painel(X3, W3, 'claro ultimo capa', `<div class="grade"></div><div class="in">
    ${logo(9)}
    <h1>Hora trabalhada em campo é <b>hora cobrada.</b></h1>
    <p class="lead">Horas, deslocamento, gastos, aprovação do cliente e faturas de cada projeto, do celular do técnico ao relatório do cliente.</p>
    <span class="tag" style="margin-top:5mm"><i></i>Para integradoras, automação e serviço técnico</span>
  </div>
  ${cel('jornada-rapida', 60, `position:absolute;left:${S + 22}mm;bottom:-34mm`)}
  <div class="nota" style="left:${S + 6}mm;bottom:78mm"><span class="bola verde">${ico('badge-check')}</span><span><b>Cliente aprovou as horas</b>pelo link, sem senha</span></div>
  <div class="nota" style="right:${S + 4}mm;bottom:36mm"><span class="bola indigo">${ico('route')}</span><span><b>KM ida 30 · volta 30</b>Pedágio R$ 14,00</span></div>`)}
</div>`;

const DENTRO = `<div class="fl">
  ${painel(XI1, WI1, 'primeiro', `<div class="in">
    <span class="tag"><i></i>Como funciona</span>
    <h2>Do apontamento à fatura, em cinco passos</h2>
    <ol class="passos" style="display:grid;gap:7.4mm;margin-top:7mm">
      ${[
        ['plus', 'Cadastre o projeto', 'Cliente, valor da hora, horas vendidas e contato. Serviço por hora ou máquina por valor fechado.'],
        ['timer', 'Lance a jornada no campo', 'Marque a chegada no cliente. No fim do dia, almoço, KM, pedágio e o que foi feito.'],
        ['camera', 'Fotografe as notas', 'A IA lê a nota fiscal e preenche categoria, valor, data e cidade do gasto.'],
        ['badge-check', 'O cliente aprova pelo link', 'Sem senha, sem cadastro. Ele confere as jornadas e aprova. Fica registrado quem e quando.'],
        ['receipt', 'Fature e acompanhe', 'Fatura com vencimento, valor a receber e lucro do projeto em tempo real.']
      ].map(([i, t, d]) => `<li><span class="n">${ico(i)}</span><h3>${t}</h3><p>${d}</p></li>`).join('')}
    </ol>
    <div class="cartao" style="position:absolute;left:0;right:0;bottom:0;display:flex;gap:3mm;align-items:center;background:var(--soft)">
      <span class="bola" style="margin:0;background:var(--indigo);color:#fff">${ico('wifi-off')}</span>
      <p><b style="color:var(--ink)">Funciona sem internet.</b> O lançamento fica guardado no celular e sobe sozinho quando o sinal volta.</p>
    </div>
  </div>`)}
  ${painel(XI2, WI2, 'lavanda', `<div class="grade"></div><div class="in">
    <span class="tag"><i></i>No campo e no escritório</span>
    <h2>Tudo de cada projeto no mesmo lugar</h2>
    ${pc('resumo-servico', 84, 'margin-top:4mm')}
    <div style="display:grid;grid-template-columns:30mm 1fr;gap:4mm;margin-top:5mm;align-items:start">
      ${cel('aprovar-cliente', 30)}
      <ul class="ok">
        <li>${ico('check')}<span><b>Relatório de horas em PDF</b> com KM ida, volta e pedágio separados.</span></li>
        <li>${ico('check')}<span><b>Aprovação do cliente</b> pelo link, impressa no relatório.</span></li>
        <li>${ico('check')}<span><b>Receita, gastos e lucro</b> atualizados a cada lançamento.</span></li>
        <li>${ico('check')}<span><b>Contrato de horas</b> com aviso em 80% e 100%.</span></li>
        <li>${ico('check')}<span><b>Alertas às 7h</b> com faturas e etapas atrasadas.</span></li>
        <li>${ico('check')}<span><b>Histórico</b> de cada alteração, que ninguém apaga.</span></li>
      </ul>
    </div>
  </div>`)}
  ${painel(XI3, WI3, 'noite ultimo escuro', `<div class="grade" style="background-image:linear-gradient(#ffffff0c .2mm,transparent .2mm),linear-gradient(90deg,#ffffff0c .2mm,transparent .2mm)"></div><div class="in">
    <span class="tag escuro"><i></i>Construção de máquinas</span>
    <h2 style="color:#fff">Da primeira etapa ao FAT/SAT</h2>
    ${pc('construcao', 81, 'margin-top:3mm;box-shadow:0 3mm 9mm #0b082e88', 'construção')}
    <ul class="ok" style="margin-top:4.4mm">
      ${[
        ['Etapas com previsto e real', 'cronograma visual e equipe por etapa.'],
        ['Peças com custo', 'previsto contra realizado e margem.'],
        ['Encomendas', 'por fornecedor, com aviso de atraso.'],
        ['Checklist FAT e SAT', 'com ata pronta para assinar.']
      ].map(([b, t]) => `<li style="color:#c9c6ff">${ico('check').replace('class="ico"', 'class="ico" style="color:var(--amber)"')}<span><b style="color:#fff">${b}</b>: ${t}</span></li>`).join('')}
    </ul>
    <div style="margin-top:6mm;padding-top:4mm;border-top:.25mm solid #ffffff26">
      <h3 style="color:#fff;font-size:10pt;margin-bottom:2.6mm">Você não começa sozinho</h3>
      <ol class="passos" style="display:grid;gap:2.4mm">
        ${['Conversa e demonstração', 'Configuração e cadastros com você', 'Treinamento da equipe', 'Acompanhamento até a 1ª fatura'].map((t, i) => `<li style="grid-template-columns:6mm 1fr;align-items:center"><span class="n" style="width:6mm;height:6mm;border-radius:50%;background:#fff;color:var(--deep);font:700 7pt Sora;grid-row:auto">${i + 1}</span><h3 style="color:#e9e8ff;font-size:8pt;font-weight:600;align-self:center">${t}</h3></li>`).join('')}
      </ol>
    </div>
  </div>`)}
</div>`;

// ─────────────────────────── CATÁLOGO (A4, 8 páginas) ───────────────────────────
const CAT_CSS = `
@page { size: A4; margin: 0; }
.pg { width: 210mm; height: 297mm; position: relative; overflow: hidden; break-after: page; background: #fff; }
.pg .in { position: absolute; inset: 18mm 18mm 20mm; }
.pg h2 { font-size: 24pt; margin: 3.4mm 0 3mm; }
.pg .lead { color: var(--muted); font-size: 10pt; line-height: 1.55; max-width: 140mm; }
.rod { position: absolute; left: 18mm; right: 18mm; bottom: 9mm; display: flex; justify-content: space-between; align-items: center; font: 500 7pt Inter; color: #8a8fa8; }
.rod .logo { font-size: 8pt; gap: 1.6mm; color: var(--ink); }
.rod .logo svg { width: 4.6mm; height: 4.6mm; }
.claro { background: radial-gradient(160mm 120mm at 100% 0%, #e2dfff 0%, transparent 65%), radial-gradient(130mm 100mm at 0% 100%, #fff0d2 0%, transparent 60%), #fff; }
.lavanda { background: var(--soft); }
.noite { background: radial-gradient(140mm 100mm at 100% 0%, #3c32b0 0%, transparent 60%), linear-gradient(170deg, #241d6e 0%, var(--deep) 75%); }
.capa h1 { font-size: 44pt; line-height: 1; letter-spacing: -.03em; margin-top: 22mm; max-width: 165mm; }
.capa h1 b { color: var(--indigo); font-weight: 700; }
.capa .lead { margin-top: 6mm; font-size: 11.5pt; max-width: 125mm; }
.cols { display: grid; gap: 6mm; }
.estacao { display: grid; grid-template-rows: auto auto 1fr; gap: 2mm; }
.estacao .num { display: flex; align-items: center; gap: 2mm; font: 700 8.6pt Sora; color: var(--ink); }
.estacao .num i { width: 6.4mm; height: 6.4mm; border-radius: 50%; background: var(--indigo); color: #fff; display: grid; place-items: center; font: 700 7.4pt Sora; font-style: normal; flex: none; }
.estacao p { font-size: 7.4pt; color: var(--muted); line-height: 1.45; }
.trilho { position: absolute; height: .5mm; background: repeating-linear-gradient(90deg, var(--indigo) 0 2mm, transparent 2mm 3.6mm); }
.pino { position: absolute; display: flex; align-items: center; gap: 1.6mm; font: 600 7.2pt Inter; background: #fff; border-radius: 10mm; padding: 1.2mm 2.6mm 1.2mm 1.2mm; box-shadow: 0 2mm 5mm #1d185626, 0 0 0 .25mm #e8e8f4; white-space: nowrap; }
.pino i { width: 4.6mm; height: 4.6mm; border-radius: 50%; background: var(--amber); color: #3b2500; display: grid; place-items: center; font: 700 6.6pt Sora; font-style: normal; }
.papel { background: #fff; border-radius: 1.6mm; padding: 1.6mm; box-shadow: 0 3mm 9mm #2a22801f, 0 0 0 .25mm #e3e3ef; }
.ia { border-radius: 4mm; padding: 5mm; background: linear-gradient(135deg, #efedff, #fff 70%); border: .25mm solid #dcd9fb; }
.ia .bola { background: var(--indigo); color: #fff; }
.trilha { list-style: none; margin: 0; padding: 0; display: grid; gap: 4mm; }
.trilha li { display: grid; grid-template-columns: 9mm 1fr; gap: .6mm 3.4mm; }
.trilha .n { grid-row: span 2; width: 9mm; height: 9mm; border-radius: 50%; border: .5mm solid var(--indigo); color: var(--indigo); display: grid; place-items: center; font: 700 10pt Sora; background: #fff; }
.trilha h3 { font-size: 10pt; align-self: end; }
.trilha p { color: var(--muted); font-size: 8.2pt; }
`;

const rodape = (n, escuro = false) => `<div class="rod"${escuro ? ' style="color:#a9a6ff"' : ''}>${logo(4.6).replace('class="logo"', `class="logo"${escuro ? ' style="color:#fff"' : ''}`)}<span>Catálogo · ${n} / 8</span></div>`;

const CATALOGO = [
  // 1 · Capa
  `<div class="pg claro capa"><div class="grade"></div><div class="in">
    <div style="display:flex;justify-content:space-between;align-items:center">${logo(11)}<span class="tag"><i></i>Catálogo · como funciona</span></div>
    <h1>Hora trabalhada em campo é <b>hora cobrada.</b></h1>
    <p class="lead">Gestão de projetos para integradoras de automação, robótica e serviço técnico: horas, deslocamento, gastos, aprovação do cliente e faturas, do celular do técnico ao relatório do cliente.</p>
  </div>
  ${pc('resumo-servico', 172, 'position:absolute;right:-26mm;bottom:34mm')}
  ${cel('jornada-rapida', 62, 'position:absolute;left:14mm;bottom:-52mm')}
  <div class="nota" style="right:14mm;top:136mm"><span class="bola verde">${ico('badge-check')}</span><span><b>Cliente aprovou as horas</b>Marcos Lima · pelo link</span></div>
  <div class="nota" style="left:62mm;bottom:14mm"><span class="bola ambar">${ico('bell-ring')}</span><span><b>Fatura vence em 5 dias</b>Alerta às 7h no celular</span></div>
  </div>`,

  // 2 · O que é
  `<div class="pg"><div class="in">
    <span class="tag"><i></i>O que é o Zentro</span>
    <h2>Um sistema feito dentro de uma integradora</h2>
    <p class="lead">O Zentro Projects nasceu na Zênite Robótica para resolver o que planilha e WhatsApp não resolvem: saber, a qualquer momento, quanto cada projeto trabalhou, gastou, cobrou e recebeu.</p>
    <div class="cols" style="grid-template-columns:repeat(4,1fr);margin-top:8mm;gap:3.4mm">
      ${[['wrench', 'Integradoras de automação'], ['package', 'Máquinas especiais'], ['gauge', 'Manutenção industrial'], ['route', 'Serviço técnico em campo']].map(([i, t]) => `<div class="cartao" style="text-align:left"><span class="bola">${ico(i)}</span><h3 style="font-size:8.6pt">${t}</h3></div>`).join('')}
    </div>
    <h3 style="font-size:13pt;margin:11mm 0 4mm">Antes e depois</h3>
    <div style="border:.25mm solid var(--line);border-radius:4mm;overflow:hidden">
      <div style="display:grid;grid-template-columns:1fr 1fr;font:700 8.4pt Sora"><div style="padding:3mm 4.4mm;background:#fbf4f4;color:#9b2c31">Sem o Zentro</div><div style="padding:3mm 4.4mm;background:var(--tint);color:var(--indigo-2)">Com o Zentro</div></div>
      ${[
        ['Horas anotadas no papel, no WhatsApp ou de cabeça', '<b>Jornada lançada no celular</b>, com cronômetro desde a chegada ao cliente'],
        ['KM e pedágio esquecidos no fim do mês', '<b>KM ida, KM volta e pedágio</b> no mesmo lançamento, direto no relatório'],
        ['Relatório montado em planilha, um por um', '<b>Relatório em PDF em um toque</b>, pronto para mandar'],
        ['Cliente contesta as horas depois da fatura', '<b>Cliente aprova pelo link</b> antes de faturar, com nome, data e hora'],
        ['Fatura vencida sem ninguém perceber', '<b>Alerta no celular às 7h</b> com o que vence e o que está atrasado'],
        ['Lucro do projeto descoberto só no fechamento', '<b>Receita, gastos e lucro</b> de cada projeto, sempre atualizados']
      ].map(([a, b]) => `<div style="display:grid;grid-template-columns:1fr 1fr;border-top:.25mm solid var(--line);font-size:8.4pt;line-height:1.45">
        <div style="padding:3.2mm 4.4mm;display:flex;gap:2.4mm;color:var(--muted)">${ico('x').replace('class="ico"', 'class="ico" style="color:#d9777b;width:3.8mm;height:3.8mm;margin-top:.3mm"')}<span>${a}</span></div>
        <div style="padding:3.2mm 4.4mm;display:flex;gap:2.4mm;border-left:.25mm solid var(--line)">${ico('check').replace('class="ico"', 'class="ico" style="color:var(--green);width:3.8mm;height:3.8mm;stroke-width:2.6;margin-top:.3mm"')}<span>${b}</span></div></div>`).join('')}
    </div>
    <div style="position:absolute;left:0;right:0;bottom:0;border-radius:5mm;padding:6mm 7mm;background:linear-gradient(160deg,var(--deep-2),var(--deep));color:#e9e8ff;display:grid;grid-template-columns:1fr auto;gap:6mm;align-items:center">
      <div><div style="font:600 8.6pt Inter;color:#c9c6ff">Quanto custa esquecer pouco</div>
      <div style="font-size:8.4pt;margin-top:1.6mm;line-height:1.5">4 técnicos × 1,5 h por semana × R$ 160 × 4,33 semanas.<br>Exemplo ilustrativo: faça a conta com os números da sua equipe.</div></div>
      <div style="text-align:right"><div style="font:700 26pt/1 Sora;color:#fff;letter-spacing:-.02em">R$ 4.157</div><div style="font:600 9pt Inter;color:var(--amber);margin-top:1.4mm">por mês sem cobrar</div></div>
    </div>
  </div>${rodape(2)}</div>`,

  // 3 · Como funciona
  `<div class="pg lavanda"><div class="grade"></div><div class="in">
    <span class="tag"><i></i>Como funciona</span>
    <h2>Do apontamento à fatura, em cinco passos</h2>
    <p class="lead">O técnico usa o celular no campo. O escritório acompanha no computador. O cliente só recebe um link.</p>
    <div class="trilho" style="left:14mm;right:14mm;top:59.2mm"></div>
    <div class="cols" style="grid-template-columns:repeat(5,1fr);gap:4.4mm;margin-top:10mm;position:relative">
      ${[
        ['novo-servico', 'Cadastre', 'Cliente, valor da hora, horas vendidas e contato.'],
        ['jornada-rapida', 'Lance a jornada', 'Chegada, almoço, fim, KM, pedágio e o que foi feito.'],
        ['lancamentos', 'Fotografe a nota', 'A IA lê a nota e preenche o gasto.'],
        ['aprovar-cliente', 'Cliente aprova', 'Pelo link, sem senha. Fica registrado.'],
        ['faturas', 'Fature', 'Vencimento, recebimento e lucro do projeto.']
      ].map(([im, t, d], i) => `<div class="estacao"><div class="num"><i>${i + 1}</i>${t}</div><p style="min-height:9mm">${d}</p>${cel(im, 30.4)}</div>`).join('')}
    </div>
    <div style="display:grid;grid-template-columns:48mm 1fr;gap:6mm;align-items:center;margin-top:9mm">
      <div><h3 style="font-size:12pt;line-height:1.2">Enquanto isso, no escritório</h3><p style="color:var(--muted);font-size:8.4pt;margin-top:2mm">Cada lançamento do campo aparece na hora no computador: horas, gastos, faturas e relatórios do período.</p></div>
      ${pc('relatorios', 106)}
    </div>
    <div class="cols" style="grid-template-columns:repeat(3,1fr);gap:4mm;position:absolute;left:0;right:0;bottom:0">
      <div class="cartao"><span class="bola">${ico('wifi-off')}</span><h3>Sem internet</h3><p>O lançamento fica guardado e sobe sozinho quando o sinal volta.</p></div>
      <div class="cartao"><span class="bola">${ico('smartphone')}</span><h3>Celular e computador</h3><p>Abre no navegador e pode ir para a tela inicial como um aplicativo.</p></div>
      <div class="cartao"><span class="bola">${ico('history')}</span><h3>Nada se perde</h3><p>Toda alteração fica no histórico, com o antes e o depois.</p></div>
    </div>
  </div>${rodape(3)}</div>`,

  // 4 · No campo
  `<div class="pg"><div class="in">
    <span class="tag"><i></i>No campo</span>
    <h2>Lançar a jornada leva menos tempo que anotar no papel</h2>
    <p class="lead">O cronômetro marca a chegada ao cliente. No fim do dia, o técnico confere os horários, informa o deslocamento e descreve o que foi feito.</p>
    <div style="position:relative;height:150mm;margin-top:8mm">
      ${cel('jornada-rapida', 56, 'position:absolute;left:4mm;top:0')}
      ${cel('horas-deslocamento', 56, 'position:absolute;left:66mm;top:14mm')}
      <div class="pino" style="left:112mm;top:28mm"><i>1</i>Cronômetro desde a chegada</div>
      <div class="pino" style="left:122mm;top:72mm"><i>2</i>KM ida, KM volta e pedágio</div>
      <div class="pino" style="left:122mm;top:112mm"><i>3</i>Texto revisado pela IA</div>
    </div>
    <div class="cols" style="grid-template-columns:repeat(3,1fr);gap:4mm;position:absolute;left:0;right:0;bottom:0">
      <div class="cartao"><span class="bola">${ico('timer')}</span><h3>Repetir a última jornada</h3><p>Mesmo horário do dia anterior em um toque. KM e pedágio não são copiados, de propósito.</p></div>
      <div class="cartao"><span class="bola">${ico('camera')}</span><h3>Gastos pela foto</h3><p>Combustível, hospedagem, material: a IA lê a nota e preenche valor, data e cidade.</p></div>
      <div class="cartao"><span class="bola">${ico('paperclip')}</span><h3>Fotos e documentos</h3><p>Pedido de compra, desenhos e fotos do serviço anexados ao projeto.</p></div>
    </div>
  </div>${rodape(4)}</div>`,

  // 5 · Para o cliente
  `<div class="pg lavanda"><div class="grade"></div><div class="in">
    <span class="tag"><i></i>Para o seu cliente</span>
    <h2>Um relatório que o cliente entende e aprova</h2>
    <p class="lead">Em A4 paisagem, com o dia a dia detalhado e o deslocamento em colunas próprias. Antes de faturar, o cliente recebe um link, confere e aprova.</p>
    <div class="papel" style="margin-top:9mm;transform:rotate(-1deg)"><img src="${img('relatorio-pdf')}"></div>
    <div class="pino" style="right:6mm;top:78mm"><i>1</i>Jornadas do período</div>
    <div class="pino" style="left:-2mm;top:112mm"><i>2</i>KM ida, volta e pedágio</div>
    ${cel('aprovar-cliente', 52, 'position:absolute;right:4mm;bottom:-6mm')}
    <ul class="ok" style="position:absolute;left:0;bottom:4mm;width:110mm;gap:3.4mm">
      <li>${ico('check')}<span><b>Sem senha, sem cadastro</b>: o cliente abre o link no celular.</span></li>
      <li>${ico('check')}<span><b>Aprovar ou pedir ajuste</b>, com comentário.</span></li>
      <li>${ico('check')}<span><b>Registro de quem aprovou</b>, com data e hora, impresso no relatório.</span></li>
      <li>${ico('check')}<span><b>Fatura com horas aprovadas</b> não volta para discussão.</span></li>
    </ul>
  </div>${rodape(5)}</div>`,

  // 6 · Cobrança e gestão
  `<div class="pg"><div class="in">
    <span class="tag"><i></i>Cobrança e gestão</span>
    <h2>Quanto cada projeto deu de lucro, em tempo real</h2>
    <p class="lead">Receita, gastos, lucro e horas usadas contra vendidas. Faturas com vencimento e um resumo no celular todo dia às 7h.</p>
    ${pc('resumo-servico', 174, 'margin-top:8mm')}
    <div class="cols" style="grid-template-columns:1fr 1fr;gap:4mm;margin-top:7mm">
      <div class="cartao"><span class="bola">${ico('gauge')}</span><h3>Contrato de horas</h3><p>Aviso em 80% e em 100% das horas vendidas, antes de trabalhar de graça.</p></div>
      <div class="cartao"><span class="bola">${ico('bell-ring')}</span><h3>Alertas às 7h</h3><p>Faturas vencendo, contratos no limite e etapas atrasadas. Sem nada pendente, nada chega.</p></div>
    </div>
    <div class="ia" style="margin-top:4mm;display:grid;grid-template-columns:auto 1fr;gap:4mm;align-items:start">
      <span class="cartao" style="padding:0;border:0;background:none"><span class="bola" style="margin:0">${ico('sparkles')}</span></span>
      <div><h3 style="font-size:10.5pt;margin-bottom:2mm">Inteligência artificial onde ela poupa tempo</h3>
      <ul class="ok"><li>${ico('check')}<span><b>Foto da nota</b> vira lançamento de gasto preenchido.</span></li><li>${ico('check')}<span><b>Descrição da jornada</b> com ortografia corrigida ao salvar.</span></li><li>${ico('check')}<span><b>Relatório de encerramento</b> com pendências e dificuldades lidas de todas as jornadas.</span></li></ul></div>
    </div>
  </div>${rodape(6)}</div>`,

  // 7 · Máquinas
  `<div class="pg noite escuro"><div class="grade" style="background-image:linear-gradient(#ffffff0b .2mm,transparent .2mm),linear-gradient(90deg,#ffffff0b .2mm,transparent .2mm)"></div><div class="in">
    <span class="tag escuro"><i></i>Construção de máquinas</span>
    <h2 style="color:#fff">Da primeira etapa ao FAT/SAT, num cronograma só</h2>
    <p class="lead" style="color:#c9c6ff">Para quem projeta e monta máquinas especiais: planejado contra realizado em prazo, horas e custo.</p>
    ${pc('construcao', 174, 'margin-top:8mm;box-shadow:0 4mm 12mm #0b082e88', 'construção · célula de solda')}
    <div style="display:grid;grid-template-columns:1fr 44mm;gap:6mm;margin-top:7mm">
      <div class="cols" style="grid-template-columns:1fr 1fr;gap:3.4mm;align-content:start">
        ${[
          ['calendar-range', 'Etapas com previsto e real', 'Cronograma visual, horas orçadas e equipe por etapa.'],
          ['package', 'Peças com custo', 'Previsto contra realizado e a margem que sobra.'],
          ['truck', 'Encomendas', 'Pedido, prazo e entrega por fornecedor, com aviso de atraso.'],
          ['clipboard-check', 'Checklist FAT e SAT', 'Itens de teste com resultado e ata pronta para assinar.']
        ].map(([i, t, d]) => `<div class="cartao" style="background:#ffffff0d;border-color:#ffffff1f"><span class="bola" style="background:#f5a5241f;color:var(--amber)">${ico(i)}</span><h3 style="color:#fff">${t}</h3><p style="color:#c9c6ff">${d}</p></div>`).join('')}
      </div>
      ${cel('fat-sat-itens', 44)}
    </div>
  </div>${rodape(7, true)}</div>`,

  // 8 · Implantação, dados e contato
  `<div class="pg claro"><div class="grade"></div><div class="in">
    <span class="tag"><i></i>Implantação</span>
    <h2>Você não começa sozinho</h2>
    <div style="display:grid;grid-template-columns:1fr 70mm;gap:8mm;margin-top:6mm">
      <ol class="trilha">
        <li><span class="n">1</span><h3>Conversa e demonstração</h3><p>Entendemos como sua equipe trabalha hoje e mostramos o sistema funcionando, com dados de exemplo.</p></li>
        <li><span class="n">2</span><h3>Configuração e cadastros</h3><p>Usuários, equipe, fornecedores e projetos em andamento, junto com você.</p></li>
        <li><span class="n">3</span><h3>Treinamento da equipe</h3><p>Técnicos no celular, escritório no computador, com o manual completo.</p></li>
        <li><span class="n">4</span><h3>Acompanhamento</h3><p>Ajustes nas primeiras semanas, até o primeiro relatório aprovado e faturado.</p></li>
      </ol>
      <div class="fundador" style="align-self:start"><span class="selo">Clientes fundadores</span><h3>5 vagas com condição especial</h3><p>Implantação acompanhada, condição de fundador e participação direta nas próximas funções do sistema.</p><div class="vagas"><span></span><span></span><span></span><span></span><span></span></div></div>
    </div>
    <h3 style="font-size:13pt;margin:11mm 0 4mm">Os dados da sua empresa são só da sua empresa</h3>
    <div class="cols" style="grid-template-columns:repeat(4,1fr);gap:3.4mm">
      ${[['lock', 'Base separada', 'Cada empresa com seu próprio banco de dados.'], ['file-text', 'Confidencialidade', 'Termo assinado na implantação.'], ['download', 'Backup na mão', 'Cópia de qualquer projeto quando quiser.'], ['shield-check', 'Acesso protegido', 'E-mail e senha, conexão criptografada.']].map(([i, t, d]) => `<div class="cartao"><span class="bola" style="background:#e3f7ee;color:var(--green)">${ico(i)}</span><h3>${t}</h3><p>${d}</p></div>`).join('')}
    </div>
    <div style="position:absolute;left:0;right:0;bottom:0;border-radius:5mm;padding:7mm;background:linear-gradient(140deg,var(--indigo),var(--deep-2));color:#fff;display:grid;grid-template-columns:1fr 34mm;gap:7mm;align-items:center">
      <div>
        <h3 style="color:#fff;font-size:15pt;line-height:1.15">Veja o Zentro funcionando com um projeto seu</h3>
        <p style="color:#dedcff;font-size:9pt;margin-top:2.4mm">${CONTATO.qrTexto}.</p>
        <div style="display:grid;gap:2mm;margin-top:3.4mm">${contatoLinhas().replace(/class="ct"/g, 'class="ct" style="color:#fff"').replace(/color:var\(--indigo\)/g, '')}</div>
      </div>
      <div class="qr">${qr}</div>
    </div>
  </div>
  <div class="rod"><span style="display:flex;align-items:center;gap:2mm">Criado pela Zênite Robótica <img src="${ZENITE}" style="width:6mm"></span><span>Telas com dados fictícios de demonstração</span></div></div>`
];

// ─────────────────────────── Imagem de compartilhamento ───────────────────────────
const OG = `<div style="width:1200px;height:630px;position:relative;overflow:hidden;background:radial-gradient(700px 460px at 100% 0%,#e2dfff 0%,transparent 65%),radial-gradient(520px 360px at 0% 100%,#fff0d2 0%,transparent 60%),#fff">
  <div class="grade" style="background-size:40px 40px;background-image:linear-gradient(#5b54f010 1px,transparent 1px),linear-gradient(90deg,#5b54f010 1px,transparent 1px)"></div>
  <div style="position:absolute;left:64px;top:60px">${logo(14).replace(/font-size:[^"]+"/, 'font-size:30px"').replace(/style="width:14mm;height:14mm"/, 'style="width:52px;height:52px"')}</div>
  <h1 style="position:absolute;left:64px;top:170px;width:560px;font-size:62px;line-height:1.02;letter-spacing:-.03em">Hora trabalhada em campo é <b style="color:#5b54f0">hora cobrada.</b></h1>
  <p style="position:absolute;left:64px;top:430px;width:500px;font-size:22px;line-height:1.45;color:#555b75">Horas, deslocamento, aprovação do cliente e faturas, do celular ao relatório.</p>
  <div class="pc" style="position:absolute;left:650px;top:110px;width:640px;border-radius:14px"><div class="barra" style="height:24px"><i style="width:9px;height:9px"></i><i style="width:9px;height:9px"></i><i style="width:9px;height:9px"></i><b></b></div><img src="${img('resumo-servico')}"></div>
  <div class="cel" style="position:absolute;left:600px;top:250px;width:200px;border-radius:30px;padding:7px"><img src="${img('jornada-rapida')}" style="border-radius:24px"></div>
</div>`;

// ─────────────────────────── Render ───────────────────────────
const html = (css, corpo) => `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><style>${BASE}${css}</style></head><body>${corpo}</body></html>`;
const browser = await chromium.launch();
const page = await browser.newPage();
const render = async (nome, css, corpo) => {
  const arq = join(BUILD, nome + '.html');
  writeFileSync(arq, html(css, corpo));
  await page.goto(pathToFileURL(arq).href, { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForFunction(() => [...document.images].every((i) => i.complete && i.naturalWidth));
};
await render('folder', FOLDER_CSS, FORA + DENTRO);
await page.pdf({ path: join(SAIDA, 'Folder-Zentro-Projects.pdf'), printBackground: true, preferCSSPageSize: true });
await render('catalogo', CAT_CSS, CATALOGO.join(''));
await page.pdf({ path: join(SAIDA, 'Catalogo-Zentro-Projects.pdf'), printBackground: true, preferCSSPageSize: true });
await page.setViewportSize({ width: 1200, height: 630 });
await render('og', '', OG);
await page.screenshot({ path: join(RAIZ, 'site', 'assets', 'og.png'), clip: { x: 0, y: 0, width: 1200, height: 630 } });
await browser.close();
console.log('ok:', SAIDA);
