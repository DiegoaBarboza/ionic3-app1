# Site do Zentro Projects

Site estático, sem programação no servidor: `index.html` mais a pasta `assets/`, com imagens, fontes e logo.
Funciona em qualquer hospedagem de site estático, como Vercel, Netlify ou Hostinger.

## 1. Colocar os contatos

Abra `index.html` e procure por `const ZENTRO`, perto do fim do arquivo:

```js
const ZENTRO = {
  whatsapp: '5519999990000',               // só números: 55 + DDD + número
  email: 'contato@zentroprojects.com.br',
  ...
```

Com o WhatsApp preenchido, todos os botões "Agendar demonstração" abrem uma conversa
com a mensagem pronta. O telefone e o e-mail também aparecem no rodapé.

## 2. Publicar na Vercel (como foi feito com o Trilho)

1. Na Vercel: **Add New → Project** → escolha o repositório `ionic3-app1`.
2. Em **Root Directory**, escolha a pasta `site`.
3. Em **Framework Preset**, deixe **Other**. Não precisa de comando de build.
4. Clique em **Deploy**.
5. Para usar um domínio próprio, como zentroprojects.com.br: **Settings → Domains**.

O sistema (`ionic3-app1.vercel.app`) continua separado, no projeto que já existe.

## 3. Depois do domínio

- Na linha `og:image` do `index.html`, troque `assets/og.png` pelo endereço completo,
  por exemplo `https://zentroprojects.com.br/assets/og.png`. É a imagem que aparece
  quando o link é colado no WhatsApp ou no LinkedIn.
- No folder e no catálogo, troque o endereço do QR Code em `marketing/impressos.js`
  (campo `qr`) e gere de novo com `node marketing/impressos.js`.

## Como atualizar as telas

As imagens saem do sistema com dados fictícios, nunca do banco real:

```
TEMA=claro node manual/capturar.js
python3 marketing/preparar_site.py
node marketing/impressos.js
```
