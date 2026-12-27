// Tira os prints das telas para o manual, com a base de demonstração
// (manual/demo.js) e o Supabase simulado dos testes. Nada toca o banco real.
//
//   node manual/capturar.js            todos os prints
//   node manual/capturar.js horas      só os que têm "horas" no nome
import { createServer } from 'vite';
import { chromium, devices } from 'playwright';
import { mkdirSync, unlinkSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { instalar } from '../e2e/mock-supabase.js';

const AQUI = dirname(fileURLToPath(import.meta.url));
// TEMA=claro node manual/capturar.js  → prints no tema claro em manual/prints-claro (usados no marketing).
const TEMA = process.env.TEMA === 'claro' ? 'light' : 'dark';
const SAIDA = join(AQUI, TEMA === 'light' ? 'prints-claro' : 'prints');
const PORTA = 5197;
const AGORA = new Date('2026-12-09T09:30:00-03:00');
process.env.VITE_SUPABASE_URL = 'https://mockref.supabase.co';
process.env.VITE_SUPABASE_ANON_KEY = 'anon-teste';

const CEL = { ...devices['Pixel 7'], deviceScaleFactor: 2 };
const PC = { viewport: { width: 1360, height: 860 }, deviceScaleFactor: 1.5 };

/** Rola até o elemento, deixando espaço para o cabeçalho fixo. */
async function focar(page, alvo, folga = 74) {
  const loc = typeof alvo === 'string' ? page.locator(alvo).first() : alvo.first();
  await loc.waitFor();
  await loc.evaluate((el, f) => window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - f), folga);
  await page.waitForTimeout(250);
}

const P1 = '11111111-1111-1111-1111-111111111111';
const P2 = '22222222-2222-2222-2222-222222222222';
const P3 = '33333333-3333-3333-3333-333333333333';

export const PRINTS = [
  { nome: 'login', tela: CEL, url: '/login', logado: false },
  { nome: 'inicio', tela: CEL, url: '/', espera: 'Linha robótica' },
  {
    nome: 'inicio-lista', tela: CEL, url: '/', espera: 'Linha robótica',
    acao: async (p) => focar(p, p.getByRole('heading', { name: 'Seus projetos' }))
  },
  {
    nome: 'inicio-menu', tela: CEL, url: '/', espera: 'Linha robótica',
    acao: async (p) => p.getByRole('button', { name: 'Mais opções' }).click()
  },
  { nome: 'cadastros', tela: { viewport: { width: 1000, height: 820 }, deviceScaleFactor: 1.6 }, url: '/cadastros', espera: 'Usinagem Precisa' },
  {
    nome: 'novo-servico', tela: CEL, url: '/', espera: 'Linha robótica',
    acao: async (p) => {
      await p.getByRole('button', { name: 'Novo projeto' }).first().click();
      await p.locator('#np-nome, input[placeholder]').first().waitFor();
      const campos = p.locator('.panel', { hasText: 'Novo projeto' }).first();
      const inputs = campos.locator('input');
      await inputs.nth(0).fill('Comissionamento célula de paletização');
      await p.locator('#np-cli').fill('Bebidas Serra Azul');
      await p.locator('#np-local').fill('Campinas - SP');
      await focar(p, campos);
    }
  },
  {
    nome: 'novo-maquina', tela: CEL, url: '/', espera: 'Linha robótica',
    acao: async (p) => {
      await p.getByRole('button', { name: 'Novo projeto' }).first().click();
      const campos = p.locator('.panel', { hasText: 'Novo projeto' }).first();
      await campos.getByRole('button', { name: /Construção de máquina/ }).click();
      await campos.locator('input').nth(0).fill('Dispositivo de teste de estanqueidade');
      await focar(p, campos);
    }
  },
  { nome: 'resumo-servico', tela: PC, url: `/project/${P1}/dashboard`, espera: 'Contrato de horas' },
  { nome: 'resumo-maquina', tela: PC, url: `/project/${P2}/dashboard`, espera: 'Lucro projetado' },
  {
    nome: 'resumo-dados', tela: CEL, url: `/project/${P1}/dashboard`, espera: 'Dados do projeto',
    acao: async (p) => focar(p, p.getByText('Dados do projeto'))
  },
  {
    nome: 'mais-sheet', tela: CEL, url: `/project/${P1}/horas`, espera: 'Registrar jornada',
    acao: async (p) => p.locator('.bottomnav').getByRole('button', { name: 'Mais' }).click()
  },
  { nome: 'projeto-servico', tela: CEL, url: `/project/${P1}/projeto`, espera: 'Fase atual' },
  { nome: 'construcao', tela: PC, url: `/project/${P2}/construcao`, espera: 'Etapas concluídas' },
  {
    nome: 'etapa', tela: CEL, url: `/project/${P2}/construcao`, espera: 'Montagem Mecânica',
    acao: async (p) => focar(p, p.locator('.panel', { hasText: 'Status (PDCA)' }).nth(4))
  },
  {
    nome: 'pecas', tela: PC, url: `/project/${P2}/construcao`, espera: 'Lista de peças',
    acao: async (p) => focar(p, p.locator('.panel', { hasText: 'Custo previsto (BOM)' }).last(), 90)
  },
  {
    nome: 'encomendas', tela: PC, url: `/project/${P2}/construcao`, espera: 'Base usinada',
    acao: async (p) => focar(p, p.locator('.panel', { hasText: 'Prazo combinado' }).last(), 20)
  },
  { nome: 'jornada-rapida', tela: CEL, url: `/project/${P1}/horas`, espera: 'Parar e preencher' },
  {
    nome: 'horas-form', tela: CEL, url: `/project/${P1}/horas`, espera: 'Registrar jornada',
    acao: async (p) => {
      await p.locator('#h-ini').fill('07:00');
      await p.locator('#h-fim').fill('17:30');
      await p.locator('#h-desc').fill('Ajuste fino das trajetórias do robô na troca de formato e treinamento de dois operadores do turno B.');
      await focar(p, '#h-data', 90);
    }
  },
  {
    nome: 'horas-deslocamento', tela: CEL, url: `/project/${P1}/horas`, espera: 'Registrar jornada',
    acao: async (p) => {
      await p.locator('#h-ini').fill('07:00');
      await p.locator('#h-fim').fill('17:30');
      await p.getByRole('button', { name: /Deslocamento e pedágio/ }).click();
      await p.locator('#h-kmi').fill('62');
      await p.locator('#h-kmv').fill('62');
      await focar(p, p.getByRole('button', { name: /Deslocamento e pedágio/ }), 90);
    }
  },
  {
    nome: 'horas-lista', tela: CEL, url: `/project/${P1}/horas`, espera: 'Registrar jornada',
    acao: async (p) => focar(p, '.hour-card', 90)
  },
  {
    nome: 'relatorios-horas', tela: CEL, url: `/project/${P1}/horas`, espera: 'Relatórios e exportação',
    acao: async (p) => focar(p, p.locator('.panel', { hasText: 'Relatórios e exportação' }).last(), 80)
  },
  {
    nome: 'aprovacao', tela: CEL, url: `/project/${P1}/horas`, espera: 'Aprovação do cliente',
    acao: async (p) => focar(p, p.getByText('Aprovação do cliente').first(), 80)
  },
  { nome: 'aprovar-cliente', tela: CEL, url: '/aprovar/demo-dezembro', logado: false, espera: 'Aprovar horas' },
  { nome: 'lancamentos', tela: CEL, url: `/project/${P1}/lancamentos`, espera: 'Fotografar nota' },
  {
    nome: 'lancamentos-lista', tela: CEL, url: `/project/${P1}/lancamentos`, espera: 'Hotel semana',
    acao: async (p) => focar(p, p.locator('.segmented').last(), 90)
  },
  { nome: 'faturas', tela: CEL, url: `/project/${P1}/faturas`, espera: 'Medição 2' },
  {
    nome: 'faturas-lista', tela: CEL, url: `/project/${P1}/faturas`, espera: 'Medição 3',
    acao: async (p) => focar(p, p.getByText('Medição 3 – dezembro'), 140)
  },
  {
    nome: 'sem-internet', tela: CEL, url: `/project/${P1}/horas`, espera: 'Registrar jornada',
    antes: async (p, store) => {
      await p.addInitScript((pid) => {
        const velho = new Date(Date.now() - 2 * 86400000).toISOString();
        localStorage.setItem('zentro-fila-offline-v1', JSON.stringify([
          { localId: 'local-1', tabela: 'hours', projectId: pid, criadoEm: velho, erro: null,
            payload: { date: '2026-12-07', start_time: '07:30', end_time: '16:30', almoco_minutos: 60, hours: 8, description: 'Acompanhamento da produção no turno A, sem sinal de celular na planta.', km_ida: 0, km_volta: 0, valor_km: 0, pedagio: 0 } }
        ]));
      }, P1);
      // O envio da fila falha (como sem sinal); o resto da tela carrega normal.
      await p.route('**/rest/v1/hours*', (r) => (r.request().method() === 'POST' ? r.abort('internetdisconnected') : r.fallback()));
    },
    acao: async (p) => {
      await p.locator('.status-conexao').waitFor({ timeout: 8000 }).catch(() => {});
      await focar(p, p.getByText('aguardando envio').first(), 140);
    }
  },
  { nome: 'anexos', tela: CEL, url: `/project/${P2}/anexos`, espera: 'Layout geral' },
  { nome: 'fat-sat', tela: PC, url: `/project/${P2}/fat-sat`, espera: 'Dados da ata' },
  {
    nome: 'fat-sat-itens', tela: CEL, url: `/project/${P2}/fat-sat`, espera: 'Botões de emergência',
    acao: async (p) => focar(p, p.getByText('Segurança (NR-12)').first(), 90)
  },
  { nome: 'relatorios', tela: PC, url: `/project/${P1}/relatorios`, espera: 'A receber' },
  { nome: 'historico', tela: CEL, url: `/project/${P1}/historico`, espera: 'duplicidade' },
  { nome: 'encerramento', tela: CEL, url: `/project/${P3}/projeto`, espera: 'Finalização',
    acao: async (p) => focar(p, p.getByText('4. Finalização').first(), 90) },
  { nome: 'ajuda', tela: CEL, url: '/ajuda', espera: 'Ajuda do Zentro' },
  {
    // O relatório de horas que vai para o cliente (A4 paisagem), com a aprovação.
    nome: 'relatorio-pdf',
    // gerado pelo mesmo código do app (arquivo PDF de verdade) e convertido em imagem
    pdf: async (carregar, store) => {
      const { montarRelatorioHorasPdf } = await carregar('/src/lib/reportPdf.js');
      const ap = store.aprovacoes.find((a) => a.status === 'aprovado');
      return montarRelatorioHorasPdf({
        project: store.projects.find((p) => p.id === P1),
        hours: store.hours.filter((h) => h.project_id === P1 && h.date >= ap.periodo_inicio && h.date <= ap.periodo_fim),
        periodStart: ap.periodo_inicio,
        periodEnd: ap.periodo_fim,
        aprovacao: ap
      }).output('arraybuffer');
    }
  }
];

const filtro = process.argv[2] || '';
mkdirSync(SAIDA, { recursive: true });
const server = await createServer({ server: { port: PORTA, strictPort: true }, logLevel: 'error' });
await server.listen();
const { demo } = await server.ssrLoadModule('/manual/demo.js');
// Datas e horas dos campos no formato brasileiro (dd/mm/aaaa, 24h).
const browser = await chromium.launch({ args: ['--lang=pt-BR'], env: { ...process.env, LANG: 'pt_BR.UTF-8', LANGUAGE: 'pt_BR' } });
let falhas = 0;
for (const t of PRINTS) {
  if (filtro && !t.nome.includes(filtro)) continue;
  if (t.pdf) {
    // PDF: só a 1ª página, em imagem (precisa do pdftoppm, do pacote poppler-utils)
    try {
      const arq = join(SAIDA, t.nome + '.pdf');
      writeFileSync(arq, Buffer.from(await t.pdf((m) => server.ssrLoadModule(m), demo())));
      execFileSync('pdftoppm', ['-f', '1', '-l', '1', '-r', '130', '-jpeg', '-jpegopt', 'quality=88', '-singlefile', arq, join(SAIDA, t.nome)]);
      unlinkSync(arq);
      console.log('  ✓', t.nome);
    } catch (err) {
      falhas++;
      console.log('  ✗', t.nome, '—', String(err.message).split('\n')[0]);
    }
    continue;
  }
  const ctx = await browser.newContext({ ...t.tela, locale: 'pt-BR', timezoneId: 'America/Sao_Paulo', colorScheme: TEMA });
  const page = await ctx.newPage();
  await page.clock.setFixedTime(AGORA);
  await page.addInitScript((t) => localStorage.setItem('zentro-tema', t), TEMA);
  const store = demo();
  await instalar(page, store, { logado: t.logado !== false });
  try {
    if (t.antes) await t.antes(page, store);
    if (t.html) await page.setContent(await t.html((m) => server.ssrLoadModule(m), store), { waitUntil: 'networkidle' });
    else await page.goto(`http://localhost:${PORTA}${t.url}`, { waitUntil: 'networkidle' });
    if (t.espera) await page.getByText(t.espera).first().waitFor({ timeout: 8000 });
    if (t.acao) await t.acao(page, store);
    await page.waitForTimeout(500);
    await page.screenshot({ path: join(SAIDA, t.nome + '.jpg'), type: 'jpeg', quality: 86 });
    console.log('  ✓', t.nome);
  } catch (err) {
    falhas++;
    console.log('  ✗', t.nome, '—', String(err.message).split('\n')[0]);
  }
  await ctx.close();
}
await browser.close();
await server.close();
if (falhas) process.exitCode = 1;
