// Fluxos testados. Cada teste recebe { page, store, base } — `store` é o
// "banco" simulado, para conferir o que o app gravou de verdade.
import { execFileSync } from 'node:child_process';
import { P1, P2, instalar } from './mock-supabase.js';

function confere(cond, msg) {
  if (!cond) throw new Error(msg);
}

async function digitarValor(locator, texto) {
  await locator.click();
  await locator.press('Control+A');
  await locator.pressSequentially(texto);
}

export const testes = [
  {
    nome: 'início: mostra projetos e saudação',
    async rodar({ page, base }) {
      await page.goto(base + '/', { waitUntil: 'networkidle' });
      await page.getByText('Linha robótica de montagem de rodas').first().waitFor();
      confere(await page.locator('.hero-card h1').isVisible(), 'cartão de boas-vindas não apareceu');
    }
  },
  {
    nome: 'horas: editar jornada leva ao formulário e grava só o que mudou',
    async rodar({ page, store, base }) {
      await page.goto(`${base}/project/${P1}/horas`, { waitUntil: 'networkidle' });
      await page.locator('.hour-card').nth(3).getByRole('button', { name: 'Editar' }).click();
      const banner = page.locator('.callout.brand', { hasText: 'Editando a jornada' });
      await banner.waitFor();
      await page.waitForTimeout(700);
      const box = await banner.boundingBox();
      confere(box && box.y >= 0 && box.y < 900, 'formulário de edição não ficou visível na tela');
      const antes = { ...store.hours.find((h) => h.id === 'h3') };
      await digitarValor(page.locator('label:has-text("Pedágio do dia") + input'), '22,50');
      await page.getByRole('button', { name: 'Salvar alterações' }).click();
      await page.waitForTimeout(600);
      const depois = store.hours.find((h) => h.id === 'h3');
      confere(depois.pedagio === 22.5, `pedágio gravado errado: ${depois.pedagio}`);
      confere(depois.date === antes.date && depois.km_ida === antes.km_ida, 'data ou KM mudaram sem o usuário mexer');
    }
  },
  {
    nome: 'horas: "repetir última" não copia KM nem pedágio',
    async rodar({ page, base }) {
      await page.goto(`${base}/project/${P1}/horas`, { waitUntil: 'networkidle' });
      await page.getByRole('button', { name: /Repetir última/ }).click();
      await page.waitForTimeout(300);
      const kmAberto = await page.locator('#h-kmi').isVisible().catch(() => false);
      confere(!kmAberto || (await page.locator('#h-kmi').inputValue()) === '', 'KM foi copiado da última jornada');
    }
  },
  {
    nome: 'histórico: edição aparece com selo e mostra antes → depois',
    async rodar({ page, base }) {
      await page.goto(`${base}/project/${P1}/horas`, { waitUntil: 'networkidle' });
      await page.locator('.hour-card').nth(0).getByRole('button', { name: 'Editar' }).click();
      await page.locator('label:has-text("Pedágio do dia") + input').waitFor().catch(async () => {
        await page.getByRole('button', { name: /Deslocamento e pedágio/ }).click();
      });
      await digitarValor(page.locator('label:has-text("Pedágio do dia") + input'), '9,90');
      await page.getByRole('button', { name: 'Salvar alterações' }).click();
      const selo = page.locator('.hour-card').nth(0).locator('.selo-editado');
      await selo.waitFor();
      await selo.click();
      const janela = page.locator('.hist-dialogo');
      await janela.waitFor();
      const texto = await janela.innerText();
      confere(/Pedágio/.test(texto) && /9,90/.test(texto), 'janela do histórico não mostra a mudança do pedágio: ' + texto);
    }
  },
  {
    nome: 'histórico: tela do projeto lista exclusões',
    async rodar({ page, base }) {
      page.on('dialog', (d) => d.accept());
      await page.goto(`${base}/project/${P1}/horas`, { waitUntil: 'networkidle' });
      await page.locator('.hour-card').nth(1).getByRole('button', { name: 'Excluir jornada' }).click();
      const confirmar = page.locator('.dialogo-botoes button', { hasText: /Excluir/ });
      if (await confirmar.isVisible().catch(() => false)) await confirmar.click();
      await page.waitForTimeout(500);
      await page.goto(`${base}/project/${P1}/historico`, { waitUntil: 'networkidle' });
      await page.locator('.hist-linha.delete').first().waitFor();
      confere((await page.locator('.hist-linha.delete').first().innerText()).includes('Jornada'), 'exclusão não aparece no histórico');
    }
  },
  {
    nome: 'lançamentos: gasto novo é gravado com valor certo',
    async rodar({ page, store, base }) {
      await page.goto(`${base}/project/${P1}/lancamentos`, { waitUntil: 'networkidle' });
      await digitarValor(page.locator('label:has-text("Valor") + input').first(), '45,80');
      await page.locator('label:has-text("Descrição") + input').first().fill('Estacionamento');
      await page.getByRole('button', { name: /Adicionar gasto/ }).click();
      await page.waitForTimeout(600);
      const novo = store.entries.find((e) => e.description === 'Estacionamento');
      confere(novo && novo.amount === 45.8 && novo.type === 'gasto', 'gasto não gravado corretamente: ' + JSON.stringify(novo));
    }
  },
  {
    nome: 'resumo no computador: cards e gráficos aparecem',
    computador: true,
    async rodar({ page, base }) {
      await page.goto(`${base}/project/${P1}/dashboard`, { waitUntil: 'networkidle' });
      await page.getByText('Receita total').waitFor();
      confere((await page.locator('.recharts-surface').count()) >= 2, 'gráficos não renderizaram');
    }
  },
  {
    nome: 'sem internet: jornada fica guardada e sobe quando o sinal volta',
    async rodar({ page, store, base, ctx }) {
      await page.goto(`${base}/project/${P1}/horas`, { waitUntil: 'networkidle' });
      const antes = store.hours.length;
      await ctx.setOffline(true);
      await page.locator('#h-desc, textarea').first().fill('Jornada lançada sem sinal');
      await page.getByRole('button', { name: 'Registrar jornada' }).click();
      const faixa = page.locator('.status-conexao');
      await faixa.filter({ hasText: 'Sem internet' }).waitFor();
      confere(/1 lançamento guardado/.test(await faixa.innerText()), 'faixa não mostra o lançamento guardado: ' + (await faixa.innerText()));
      confere(store.hours.length === antes, 'gravou no servidor mesmo sem internet');
      await ctx.setOffline(false);
      await page.evaluate(() => window.dispatchEvent(new Event('online')));
      await faixa.filter({ hasText: 'enviado' }).waitFor({ timeout: 8000 });
      confere(store.hours.some((h) => h.description === 'Jornada lançada sem sinal'), 'jornada não chegou ao servidor depois que o sinal voltou');
    }
  },
  {
    nome: 'sem internet e login vencido: app abre na hora e lança jornada em projeto nunca aberto',
    async rodar({ page, store, base }) {
      // 1) com sinal: abre só o Início; o app guarda por trás os projetos em andamento
      await page.goto(base + '/', { waitUntil: 'networkidle' });
      await page.locator('.conexao-pill', { hasText: 'Online' }).waitFor();
      await page.waitForFunction((pid) => !!localStorage.getItem('zentro-cache-v1:projeto:' + pid), P1, { timeout: 8000 });
      // 2) o login vence enquanto o celular está sem internet (Wi-Fi/4G "conectado", mas nada passa)
      await page.addInitScript(() => {
        const k = 'sb-mockref-auth-token';
        const s = JSON.parse(localStorage.getItem(k));
        s.expires_at = Math.floor(Date.now() / 1000) - 3600;
        localStorage.setItem(k, JSON.stringify(s));
      });
      store.__offline = true;
      const t0 = Date.now();
      await page.reload({ waitUntil: 'domcontentloaded' });
      await page.getByText('Linha robótica de montagem de rodas').first().waitFor({ timeout: 5000 });
      confere(Date.now() - t0 < 5000, 'demorou para abrir sem internet');
      confere(!(await page.getByText('Carregando…', { exact: true }).isVisible().catch(() => false)), 'ficou em Carregando…');
      await page.locator('.conexao-pill', { hasText: 'Offline' }).waitFor({ timeout: 12000 });
      // 3) abre um projeto que nunca foi aberto neste aparelho e lança a jornada
      await page.goto(`${base}/project/${P1}/horas`, { waitUntil: 'domcontentloaded' });
      await page.locator('#h-desc, textarea').first().fill('Jornada sem sinal e login vencido');
      await page.getByRole('button', { name: 'Registrar jornada' }).click();
      await page.locator('.conexao-pill', { hasText: 'Offline · 1' }).waitFor({ timeout: 8000 });
      confere(!store.hours.some((h) => h.description === 'Jornada sem sinal e login vencido'), 'gravou no servidor sem internet');
      // 4) o sinal volta: pelo ícone, envia e atualiza
      store.__offline = false;
      await page.locator('.conexao-pill').click();
      await page.getByRole('button', { name: /Enviar e atualizar agora/ }).click();
      await page.locator('.conexao-aviso', { hasText: '1 lançamento enviado' }).waitFor({ timeout: 10000 });
      confere(store.hours.some((h) => h.description === 'Jornada sem sinal e login vencido'), 'jornada não chegou ao servidor');
      confere(store.__renovacoes >= 1, 'não renovou o login quando o sinal voltou');
      await page.locator('.conexao-pill', { hasText: 'Online' }).waitFor();
    }
  },
  {
    nome: 'sem internet: projeto de máquina lança jornada com a área guardada no aparelho',
    async rodar({ page, store, base }) {
      await page.goto(base + '/', { waitUntil: 'networkidle' });
      await page.waitForFunction((pid) => !!localStorage.getItem('zentro-cache-v1:etapas:' + pid), P2, { timeout: 8000 });
      store.__offline = true;
      await page.reload({ waitUntil: 'domcontentloaded' });
      await page.locator('.conexao-pill', { hasText: 'Offline' }).waitFor({ timeout: 12000 });
      await page.goto(`${base}/project/${P2}/horas`, { waitUntil: 'domcontentloaded' });
      const area = page.locator('#h-area');
      await area.waitFor();
      await page.waitForFunction(() => document.querySelectorAll('#h-area option').length > 1, null, { timeout: 5000 });
      await area.selectOption({ label: 'Elétrica' });
      await page.locator('#h-desc, textarea').first().fill('Painel elétrico sem sinal');
      await page.getByRole('button', { name: 'Registrar jornada' }).click();
      await page.locator('.conexao-pill', { hasText: 'Offline · 1' }).waitFor({ timeout: 8000 });
      const fila = await page.evaluate(() => JSON.parse(localStorage.getItem('zentro-fila-offline-v1')));
      confere(fila.length === 1 && fila[0].payload.stage_id === 's1', 'jornada da máquina não foi guardada com a área: ' + JSON.stringify(fila));
    }
  },
  {
    nome: 'sem internet: lançamento guardado há dias deixa a faixa vermelha',
    async rodar({ page, store, base }) {
      await page.addInitScript((pid) => {
        const tresDias = new Date(Date.now() - 3 * 86400000).toISOString();
        localStorage.setItem('zentro-fila-offline-v1', JSON.stringify([
          { localId: 'local-velho', tabela: 'entries', projectId: pid, criadoEm: tresDias, erro: null,
            payload: { type: 'gasto', category: 'diversos', amount: 10, date: '2026-12-05', description: 'velho' } }
        ]));
      }, P1);
      store.__offline = true; // servidor inalcançável: o envio falha e o item continua na fila
      await page.goto(base + '/', { waitUntil: 'domcontentloaded' });
      const faixa = page.locator('.status-conexao');
      await faixa.filter({ hasText: 'só neste aparelho' }).waitFor({ timeout: 8000 });
      confere(/3 dias/.test(await faixa.innerText()), 'faixa não diz há quanto tempo: ' + (await faixa.innerText()));
    }
  },
  {
    nome: 'sair da conta com lançamento pendente pede confirmação',
    async rodar({ page, store, base }) {
      await page.addInitScript((pid) => {
        localStorage.setItem('zentro-fila-offline-v1', JSON.stringify([
          { localId: 'local-1', tabela: 'hours', projectId: pid, criadoEm: new Date().toISOString(), erro: null,
            payload: { date: '2026-12-08', start_time: '08:00', end_time: '17:00', hours: 8 } }
        ]));
      }, P1);
      store.__offline = true;
      await page.goto(base + '/', { waitUntil: 'domcontentloaded' });
      await page.getByRole('button', { name: 'Mais opções' }).click();
      await page.getByRole('button', { name: /^Sair/ }).click();
      const dialogo = page.locator('.dialogo');
      await dialogo.waitFor();
      confere(/ainda não foi enviado/.test(await dialogo.innerText()), 'não avisou do pendente');
      await page.getByRole('button', { name: 'Ficar' }).click();
      confere(page.url().endsWith('/'), 'saiu da conta mesmo cancelando');
    }
  },
  {
    nome: 'contrato: perto do limite avisa na tela inicial e no resumo',
    async rodar({ page, store, base }) {
      store.projects.find((p) => p.id === P1).total_hours_sold = 90; // 83,5h usadas = 93%
      await page.goto(base + '/', { waitUntil: 'networkidle' });
      store.faturas.forEach((f) => (f.data_pagamento = f.data_pagamento || '2026-12-01')); // sem fatura atrasada na frente
      await page.reload({ waitUntil: 'networkidle' });
      const frase = await page.locator('.hero-card p').innerText();
      confere(/93% das horas vendidas/.test(frase), 'tela inicial não avisou do contrato: ' + frase);
      await page.goto(`${base}/project/${P1}/dashboard`, { waitUntil: 'networkidle' });
      confere(await page.locator('.callout.warning', { hasText: 'aditivo' }).isVisible(), 'resumo não avisou do contrato');
    }
  },
  {
    nome: 'aprovação: cliente aprova pelo link e edição depois invalida',
    async rodar({ page, store, base, ctx }) {
      page.on('dialog', (d) => d.accept());
      await page.goto(`${base}/project/${P1}/horas`, { waitUntil: 'networkidle' });
      await page.locator('#h-pi').fill('2026-12-01');
      await page.locator('#h-pf').fill('2026-12-05');
      await page.getByRole('button', { name: 'Pedir aprovação' }).click();
      await page.getByRole('button', { name: 'Gerar link' }).click();
      await page.locator('.aprovacao-item').first().waitFor();
      const a = store.aprovacoes[0];
      confere(a && a.snapshot.length === 5, 'foto das jornadas errada: ' + (a && a.snapshot.length));
      confere(a.periodo_inicio === '2026-12-01' && a.periodo_fim === '2026-12-05', 'período gravado errado');

      // cliente abre o link sem login, num aparelho dele
      const ctxCliente = await ctx.browser().newContext({ locale: 'pt-BR', viewport: { width: 400, height: 800 } });
      const cliente = await ctxCliente.newPage();
      await instalar(cliente, store, { logado: false });
      await cliente.goto(`${base}/aprovar/${a.token}`, { waitUntil: 'networkidle' });
      confere((await cliente.locator('.aprovar-jornada').count()) === 5, 'cliente não vê as 5 jornadas');
      await cliente.getByRole('button', { name: 'Aprovar horas' }).click();
      confere(/Informe seu nome/.test(await cliente.locator('.callout.danger').innerText()), 'aprovou sem nome');
      await cliente.locator('#ap-nome').fill('Maria Compras');
      await cliente.getByRole('button', { name: 'Aprovar horas' }).click();
      await cliente.locator('.aprovar-resultado.ok').waitFor();
      await ctxCliente.close();
      confere(a.status === 'aprovado' && a.respondido_por === 'Maria Compras', 'resposta não gravada');

      // de volta no app: aparece aprovado; editar uma jornada do período invalida
      await page.reload({ waitUntil: 'networkidle' });
      await page.locator('.aprovacao-item .badge.positive').waitFor();
      store.hours.find((h) => h.id === 'h2').hours = 12; // simula edição feita depois do aceite
      await page.reload({ waitUntil: 'networkidle' });
      const alerta = page.locator('.aprovacao-item .callout.warning');
      await alerta.waitFor();
      confere(/mudou depois do envio/.test(await alerta.innerText()), 'não avisou que a jornada mudou depois da aprovação');
    }
  },
  {
    nome: 'aprovação: link inválido mostra aviso claro',
    logado: false,
    async rodar({ page, base }) {
      await page.goto(`${base}/aprovar/nao-existe`, { waitUntil: 'networkidle' });
      confere(/link não é válido/.test(await page.locator('.callout.danger').innerText()), 'link inválido sem aviso');
    }
  },
  {
    nome: 'relatório de horas: KM ida, KM volta, pedágio e selo de aprovação',
    async rodar({ page, store, base, ctx }) {
      const snap = store.hours
        .filter((h) => h.project_id === P1 && h.date >= '2026-12-01' && h.date <= '2026-12-05')
        .map(({ id, date, start_time, end_time, lunch, almoco_minutos, hours, description, km_ida, km_volta, pedagio }) => ({
          id, date, start_time, end_time, lunch: lunch ?? null, almoco_minutos, hours, description, km_ida, km_volta, pedagio
        }));
      store.aprovacoes.push({ id: 'ap1', project_id: P1, token: 'tok-ok', periodo_inicio: '2026-12-01', periodo_fim: '2026-12-05', snapshot: snap, total_horas: 52, status: 'aprovado', respondido_por: 'Maria Compras', respondido_em: '2026-12-06T13:00:00Z', criado_em: '2026-12-06T12:00:00Z' });
      await page.goto(`${base}/project/${P1}/horas`, { waitUntil: 'networkidle' });
      await page.locator('#h-pi').fill('2026-12-01');
      await page.locator('#h-pf').fill('2026-12-05');
      // o app gera o arquivo PDF (antes abria a impressão do navegador, que no Android saía em pé)
      const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: /Relatório de horas/ }).click()]);
      confere(/\.pdf$/.test(download.suggestedFilename()), 'não baixou um PDF: ' + download.suggestedFilename());
      const arq = await download.path();
      const info = execFileSync('pdfinfo', [arq]).toString();
      confere(/Page size:\s+841\.89 x 595\.28/.test(info), 'PDF não está em A4 deitado:\n' + info);
      const texto = execFileSync('pdftotext', ['-layout', arq, '-']).toString();
      confere(/KM IDA/i.test(texto) && /KM VOLTA/i.test(texto) && /PEDÁGIO/i.test(texto), 'colunas de KM/pedágio faltando');
      confere((texto.match(/\d{2}\/12\/2026\s+\d{2}:\d{2}/g) || []).length === 5, 'relatório não tem as 5 jornadas do período:\n' + texto);
      confere(/Aprovado pelo cliente por Maria Compras/.test(texto), 'selo de aprovação não saiu no relatório');
      confere(!/reembolso|composição/i.test(texto), 'voltou a caixa de total de reembolso');
    }
  },
  {
    nome: 'construção de máquina: tela abre sem erro',
    computador: true,
    async rodar({ page, base }) {
      await page.goto(`${base}/project/22222222-2222-2222-2222-222222222222/construcao`, { waitUntil: 'networkidle' });
      await page.getByText('Elétrica').first().waitFor();
    }
  },
  {
    nome: 'tema: troca entre automático, claro e escuro',
    async rodar({ page, base }) {
      await page.goto(base + '/', { waitUntil: 'networkidle' });
      await page.getByRole('button', { name: 'Mais opções' }).click();
      const temas = [];
      for (let i = 0; i < 3; i++) {
        await page.getByRole('button', { name: /Tema:/ }).click();
        temas.push(await page.evaluate(() => document.documentElement.dataset.theme));
      }
      confere(temas.includes('light') && temas.includes('dark'), 'tema não alternou: ' + temas.join(','));
    }
  },
  {
    nome: 'ajuda: abre na seção da aba atual, busca e dúvidas',
    async rodar({ page, base }) {
      await page.goto(`${base}/project/${P1}/horas`, { waitUntil: 'networkidle' });
      await page.locator('.bottomnav').getByRole('button', { name: 'Mais' }).click();
      await page.getByRole('button', { name: 'Ajuda desta tela' }).click();
      await page.waitForURL(/\/ajuda#horas$/);
      const secao = page.locator('#horas');
      await secao.waitFor();
      await page.waitForTimeout(400);
      const box = await secao.boundingBox();
      confere(box && box.y >= -5 && box.y < 300, 'não rolou até a seção de Horas: y=' + box?.y);
      await page.getByRole('searchbox', { name: 'Buscar na ajuda' }).fill('pedagio repetir');
      await page.locator('#jornada-rapida').waitFor();
      confere((await page.locator('.ajuda-secao').count()) < 6, 'busca não filtrou o manual');
      confere(await page.getByText('Por que "Repetir última" não trouxe o KM e o pedágio?').isVisible(), 'dúvida não apareceu na busca');
      await page.getByRole('button', { name: 'Limpar busca' }).click();
      await page.getByRole('tab', { name: 'Dúvidas' }).click();
      const pergunta = page.getByText('Recebi um adiantamento, mas o "A receber" não baixou. Por quê?');
      await pergunta.click();
      confere(await page.getByText('Só receitas do tipo "Pagamento" abatem').isVisible(), 'resposta não abriu');
      await page.getByRole('tab', { name: 'Glossário' }).click();
      confere(await page.getByText('Factory Acceptance Test').isVisible(), 'glossário não apareceu');
      const pdf = await page.getByRole('link', { name: /Manual em PDF/ }).getAttribute('href');
      confere(pdf === '/manual/Manual-Zentro-Projects.pdf', 'link do PDF errado: ' + pdf);
      await page.getByRole('button', { name: 'Voltar' }).click();
      await page.waitForURL(/\/horas$/);
    }
  },
  {
    nome: 'ajuda: abre pelo login sem estar logado',
    logado: false,
    async rodar({ page, base }) {
      await page.goto(base + '/login', { waitUntil: 'networkidle' });
      await page.getByRole('link', { name: 'Manual e dúvidas' }).click();
      await page.getByText('Ajuda do Zentro').waitFor();
      await page.locator('#primeiros-passos').waitFor();
    }
  }
];
