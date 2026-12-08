// Testes de tela (e2e): sobe o app com o Supabase simulado e percorre os
// fluxos principais num celular e num computador emulados.
//
//   npm run test:e2e              roda tudo
//   npm run test:e2e -- horas     roda só os testes cujo nome contém "horas"
//   PRINTS=pasta npm run test:e2e salva um print ao fim de cada teste
//
// Não usa o banco de verdade: tudo roda contra e2e/mock-supabase.js.
import { createServer } from 'vite';
import { chromium, devices } from 'playwright';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { db, instalar } from './mock-supabase.js';
import { testes } from './fluxos.js';

const PORTA = 5199;
process.env.VITE_SUPABASE_URL = 'https://mockref.supabase.co';
process.env.VITE_SUPABASE_ANON_KEY = 'anon-teste';

const filtro = process.argv[2] || '';
const prints = process.env.PRINTS;
if (prints) mkdirSync(prints, { recursive: true });

const server = await createServer({ server: { port: PORTA, strictPort: true }, logLevel: 'error' });
await server.listen();
const browser = await chromium.launch();
const base = `http://localhost:${PORTA}`;

let falhas = 0;
let rodados = 0;
for (const t of testes) {
  if (filtro && !t.nome.includes(filtro)) continue;
  rodados++;
  const ctx = await browser.newContext({
    ...(t.computador ? { viewport: { width: 1360, height: 860 } } : devices['Pixel 7']),
    locale: 'pt-BR',
    timezoneId: 'America/Sao_Paulo',
    colorScheme: 'dark'
  });
  const page = await ctx.newPage();
  const erros = [];
  page.on('pageerror', (e) => erros.push(e.message));
  const store = db();
  await instalar(page, store, { logado: t.logado !== false });
  const inicio = Date.now();
  try {
    await t.rodar({ page, store, base, ctx });
    if (erros.length) throw new Error('Erro de JavaScript na página: ' + erros[0]);
    console.log(`  ✓ ${t.nome} (${Date.now() - inicio}ms)`);
  } catch (err) {
    falhas++;
    console.log(`  ✗ ${t.nome}\n      ${String(err.message).split('\n').slice(0, 4).join('\n      ')}`);
  }
  if (prints) await page.screenshot({ path: join(prints, t.nome.replace(/[^\w-]+/g, '_') + '.png'), fullPage: true }).catch(() => {});
  await ctx.close();
}

await browser.close();
await server.close();
console.log(`\n${rodados - falhas} de ${rodados} testes de tela passaram.`);
process.exit(falhas ? 1 : 0);
