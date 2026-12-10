import { chromium } from 'playwright';
import { pathToFileURL } from 'node:url';
const [,, file, out] = process.argv;
const b = await chromium.launch();
for (const [nome, vp, dpr] of [['pc', { width: 1440, height: 900 }, 1], ['cel', { width: 390, height: 844 }, 1], ['tab', { width: 720, height: 1000 }, 1]]) {
  const p = await b.newPage({ viewport: vp, deviceScaleFactor: dpr });
  const erros = [];
  p.on('pageerror', (e) => erros.push(e.message)); p.on('console', (m) => m.type() === 'error' && erros.push(m.text()));
  await p.goto(file.startsWith('http') ? file : pathToFileURL(file).href, { waitUntil: 'networkidle' });
  await p.evaluate(() => document.querySelectorAll('img[loading=lazy]').forEach((i) => { i.loading = 'eager'; }));
  await p.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 600) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 120)); } scrollTo(0, 0); });
  await p.waitForTimeout(1200);
  const larg = await p.evaluate(() => document.documentElement.scrollWidth);
  await p.screenshot({ path: `${out}-${nome}.png`, fullPage: true });
  console.log(nome, 'scrollWidth', larg, 'erros', erros);
  await p.close();
}
await b.close();
