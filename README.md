# Controle Financeiro Zênite

Sistema de gestão financeira e de horas para projetos de automação/robótica industrial (Zênite Automação/Robótica). Multi-projeto, PWA (funciona no navegador e instalado no celular), dados sincronizados via Supabase.

Stack: Vite + React + React Router + Supabase (Postgres + Auth) + Recharts + vite-plugin-pwa.

## 1. Criar o projeto no Supabase

1. Crie um projeto em https://supabase.com.
2. No **SQL Editor**, rode o conteúdo de `supabase/schema.sql` (cria as tabelas `projects`, `entries`, `hours` com Row Level Security).
3. Em **Authentication > Users**, crie o seu único usuário (e-mail/senha) manualmente.
4. Em **Settings > API**, copie a `Project URL` e a chave `anon public`.

## 2. Configurar variáveis de ambiente

Copie `.env.example` para `.env` e preencha:

```
VITE_SUPABASE_URL=https://SEU-PROJETO.supabase.co
VITE_SUPABASE_ANON_KEY=SUA_CHAVE_ANON_PUBLICA
```

## 3. Rodar localmente

```bash
npm install
npm run dev
```

Abra http://localhost:5173 e entre com o e-mail/senha criados no passo 1.3.

## 4. Análise automática de nota fiscal (opcional)

A tela de Lançamentos permite enviar/fotografar uma nota fiscal e preencher categoria, valor, data, cidade e estado automaticamente. Isso depende de uma Supabase Edge Function:

```bash
supabase functions deploy parse-receipt
supabase secrets set ANTHROPIC_API_KEY=sk-ant-...
```

Sem essa configuração, o botão de análise automática simplesmente falha com um aviso e os campos continuam preenchíveis manualmente — o resto do app funciona normalmente.

## 5. Importar os dados do backup existente

Depois de logar, na tela inicial use **"Restaurar projeto de backup (JSON)"** e selecione o arquivo em `seed/backup-f2u-aplicacao-de-adesivo.json` (projeto "F2U - Aplicação de Adesivo", com o histórico de horas já lançado). O mesmo botão aceita qualquer backup exportado pelo próprio app depois.

## 6. Logo

O logo em `public/logo-zenite.svg` é um placeholder. Substitua pelo arquivo oficial da Zênite Robótica (mesmo nome de arquivo, ou ajuste a referência em `src/components/Logo.jsx` e `index.html`) — inclua também um `.png` em alta resolução para os ícones do PWA.

## 7. Deploy (Vercel ou Netlify)

- Configure as mesmas variáveis de ambiente (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`) no painel do provedor.
- Build command: `npm run build` — output: `dist/`.
- O app é instalável como PWA a partir do navegador (desktop ou celular), com os dados sempre no Supabase, então funciona igual nos dois.

## Backup manual

Em qualquer tela dentro de um projeto (topo direito), os botões **Backup** (baixa um `.json` com tudo do projeto) e **Restaurar** (substitui os dados do projeto atual por um arquivo) servem de rede de segurança independente do Supabase.

## Testes

- `npm test` — testes de cálculo, fila offline, histórico e aprovação (Vitest). Rodam também no `npm run build`.
- `npm run test:e2e` — testes de tela: sobe o app com um Supabase **simulado** (`e2e/mock-supabase.js`)
  e percorre os fluxos principais no celular e no computador emulados (Playwright). Não toca no banco real.
  - `npm run test:e2e -- horas` roda só os testes cujo nome contém "horas".
  - `PRINTS=pasta npm run test:e2e` salva um print de cada teste.
  - Precisa do Chromium do Playwright (`npx playwright install chromium` numa máquina nova).

## Banco de dados

O banco de produção já tem as tabelas; `supabase/schema.sql` é só o esqueleto original.
As mudanças mais recentes estão em `supabase/migrations/` (histórico de alterações e aprovação pelo cliente).
