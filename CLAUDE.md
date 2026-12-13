# Zentro Projects — contexto para o Claude

App de gestão de projetos de automação/robótica (horas, gastos, faturas, construção de máquinas)
usado em campo pelo dono da Zênite Robótica. Interface e textos em **português do Brasil**.

## Stack
- React 18 + Vite 5 + react-router 6, PWA (vite-plugin-pwa, `src/sw.js` com injectManifest).
- Supabase (projeto **"Controle Financeiro"**, id `xziykbjtsctmxgjhnozd`). Há outro projeto "Zênite CRM" na mesma conta — não confundir.
- Deploy: Vercel publica a branch `master` em https://ionic3-app1.vercel.app. `vercel.json` manda toda rota para `index.html`.
- Ícones lucide-react, gráficos recharts, fontes Inter + Sora (@fontsource).

## Comandos
- `npm test` (Vitest) · `npm run test:e2e` (Playwright + Supabase simulado) · `npm run build` (roda os testes antes).
- Sempre rodar os dois antes de subir. Ao mudar uma tela, conferir com print no celular e no computador.

## Regras do negócio que já deram problema
- Relatório de horas (`src/lib/reportPdf.js`, arquivo PDF gerado no app com jsPDF — **não** usar a impressão do navegador:
  o Android ignora o `@page landscape` e sai em pé): A4 **paisagem**, colunas separadas **KM ida / KM volta / Pedágio**, **sem** caixa de total de reembolso. Usa o logo da **Zênite** de propósito (quem emite é a empresa); o app usa o logo próprio do Zentro (`public/brand/`).
- "Repetir última jornada" **não** copia KM nem pedágio.
- Editar um item precisa levar a tela até o formulário (o usuário já achou que a edição não tinha salvado).
- Valores em dinheiro: `MoneyInput` aceita "2250" = R$ 2.250 e "22,50" = R$ 22,50. Horas: `formatHoras` ("83,5h").
- Fila sem internet (`src/lib/offline.js`): lançamentos ficam no localStorage até subir; não quebrar isso.
- Sem internet o app **precisa abrir**: `AuthContext` usa o login guardado no aparelho (o Supabase trava ~30s tentando
  renovar o token), Início/projeto mostram a cópia local na hora, `precarga.js` guarda todos os projetos em andamento,
  e `marcarSemRede` cobre o "conectado mas nada passa". Ícone `IndicadorConexao` no topo. Teste e2e "login vencido" cobre isso.

## Banco (mudanças feitas por migration, ver `supabase/migrations/`)
- `historico`: gravado **só por trigger** em hours/entries/faturas (antes/depois). O app só lê. Tela: aba Histórico.
- `aprovacoes` + RPCs públicas `aprovacao_ver` / `aprovacao_responder` (anon, protegidas por token de 64 chars). Página pública `/aprovar/:token`.
- Edge function `send-alerts` (cron diário 10:00 UTC) manda push-resumo; o código no repo é o que está publicado.
- Mudanças no banco pedem aprovação do usuário na hora (o Supabase pergunta); explique o que muda antes.

## Manual (tela Ajuda, rota pública `/ajuda`)
- Todo o texto do manual e das dúvidas fica em `src/data/manual.js`. **Mudou uma tela ou campo? Atualize o manual no mesmo commit.**
- O botão "Ajuda desta tela" (menu Mais do projeto) abre a seção da aba atual via `AJUDA_DA_ABA`.
- O manual em PDF (capa, sumário, capítulos com prints, glossário, contracapa) fica em `public/manual/Manual-Zentro-Projects.pdf`
  e é gerado por `npm run manual`: `manual/capturar.js` tira os prints com dados fictícios (`manual/demo.js`, banco simulado,
  nunca o banco real) e `manual/gerar.js` monta o PDF a partir do mesmo `src/data/manual.js`. Mudou tela/texto? Rode de novo e
  confira o sumário. Os prints (`manual/prints/`) não vão para o git.

## Como o usuário quer ser tratado
O usuário não é desenvolvedor: explique em linguagem simples, sem jargão, e diga com clareza o que já está no ar e o que não está.
Subir para `master` (produção) só com o "sobe" do usuário.
