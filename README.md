<div align="center">

# ⬢ Forja de Agentes

**Crie seu agente [Hermes](https://github.com/NousResearch/hermes-agent) com Telegram em uma VPS, a partir de um formulário simples.**

![Next.js](https://img.shields.io/badge/Next.js-16-3b8dff)
![TypeScript](https://img.shields.io/badge/TypeScript-5-2fe3a8)
![Status](https://img.shields.io/badge/status-testado_em_VPS_real-2fe3a8)

![Tela do Forja de Agentes](docs/preview.png)

**[Acessar o site](https://forjadeagentes.vercel.app/)** · Desenvolvido por [Tiagotj7](https://github.com/Tiagotj7)

</div>

## Sobre

O Forja de Agentes é uma aplicação Next.js que gera o script de instalação do Hermes Agent. Você define o nome e a personalidade do agente, informa seu ID do Telegram, cola o script na sua VPS e, em poucos minutos, tem um agente de IA respondendo no seu Telegram, ligado 24 horas.

> [!IMPORTANT]
> Projeto não oficial, sem vínculo com a Nous Research.
> A instalação completa foi **testada em uma VPS real e funcionou**. Mesmo assim, use um servidor novo: o agente roda como root e tem acesso total à máquina.

## Recursos

- Cinco perfis prontos (coordenadora, assistente pessoal, programador, servidor e pesquisador), todos editáveis
- Prévia ilustrativa do agente
- Script de instalação gerado na hora, no navegador, com botões **Aplicar nome e função**, **Aplicar ID** e **Aplicar token** que gravam seus dados no código (as linhas aparecem destacadas)
- Preparo automático de uma VPS Ubuntu nova (Docker, Node, Python, ferramentas de mídia, Codex, Claude Code e firewall)
- Modelo padrão `gpt-6.2-sol`, com login pela conta ChatGPT ou por chave de API
- Instalador automático por SSH, opcional e desligado por padrão
- Chat de suporte com IA para tirar dúvidas durante a instalação
- Layout responsivo para computador e celular

## Requisitos

- VPS nova com **Ubuntu** (recomendado) ou Debian e acesso root. O preparo automático das ferramentas extras só roda em Ubuntu
- Bot do Telegram criado no [@BotFather](https://t.me/BotFather)
- Seu ID numérico, obtido no [@userinfobot](https://t.me/userinfobot)
- Uma forma de acessar o modelo de IA: conta **ChatGPT paga com acesso ao Codex** ou uma chave de API compatível com o Hermes

## Como usar

1. Abra o [site](https://forjadeagentes.vercel.app/) (ou rode localmente, veja abaixo).
2. Escolha o nome e o perfil do agente e clique em **Aplicar nome e função no script**.
3. Digite seu ID do Telegram e clique em **Aplicar ID no script**. Opcionalmente, cole o token do bot e clique em **Aplicar token no script**. Depois copie o script.
4. Acesse a VPS com `ssh root@IP_DA_VPS`, cole o script e aperte Enter.
5. Se não aplicou o token no site, informe-o quando o script pedir. Em seguida, escolha o provedor de IA no menu do Hermes. Para conta ChatGPT, escolha **ChatGPT or Codex Subscription** e o modelo **`gpt-6.2-sol`**.
6. Envie uma mensagem para o seu bot.

## Preparo automático da VPS

Em uma VPS **Ubuntu** nova, o script roda antes um preparo, definido em `lib/preparo.ts`: Docker, Node 22, Python (venv em `/opt/agents-venv`), ffmpeg, ImageMagick, Inkscape, OCR, Playwright com Chromium, Codex, Claude Code, GitHub CLI, firewall `ufw` (mantendo a porta do SSH) e `fail2ban`. Leva vários minutos e precisa de pelo menos 10 GB livres.

- É pulado se `/var/lib/forja/preparado` existir, se Docker, Node, Codex e Claude Code já estiverem instalados, se o sistema não for Ubuntu ou se houver pouco disco.
- Se o preparo falhar, a instalação do agente continua mesmo assim.
- O Hermes é instalado só pelo script oficial, não pelo preparo.

## Modelo padrão

O modelo padrão é **`gpt-6.2-sol`** (`MODELO_PADRAO` em `lib/script.ts`).

- **Instalador automático:** o modelo é sempre gravado, a menos que a pessoa informe outro no campo "Modelo".
- **Modo por terminal:** o script lembra de escolher esse modelo no `hermes model`.
- **Conta ChatGPT:** exige um plano com acesso ao Codex. Sem acesso, o provedor recusa o modelo.

## O que o script faz

1. Prepara a VPS, se ela for Ubuntu e ainda não tiver sido preparada
2. Instala os pacotes básicos
3. Executa, como root, o [instalador oficial](https://hermes-agent.nousresearch.com/install.sh)
4. Grava a personalidade em `~/.hermes/SOUL.md`
5. Configura o Telegram em `~/.hermes/.env` (permissão `600`)
6. Abre a escolha do provedor e do modelo (`hermes model`)
7. Instala o gateway como serviço do sistema (`hermes-gateway`, rodando como root)

## Instalador automático (opcional)

O card **Instalar sem terminal** roda a instalação por SSH, a partir do servidor do site, sem a pessoa abrir um terminal. Ele fica **desligado por padrão** e só aparece com `INSTALADOR_ATIVO=true`.

Ao ligar, saiba que a senha de root, o token do bot e a chave (se informada) **passam pelo servidor do site** durante a instalação. O código não os salva nem registra, mas quem opera o site tecnicamente conseguiria vê-los. Use uma VPS nova e troque a senha depois. Se preferir não depender disso, deixe desligado e use o modo por terminal.

## Segurança

- **Modo por terminal (padrão):** o gerador roda inteiro no navegador. Nome, ID e token do bot não são enviados ao servidor do site, nem salvos.
- **Instalador automático:**
  - Impressão digital do servidor (opcional): se informada, a instalação é cancelada caso não confira. A impressão vista na instalação é exigida nas consultas de andamento.
  - O script de instalação se apaga da VPS assim que começa, então token e chave não ficam em disco se algo falhar.
  - Limite de tentativas por IP e por VPS; só aceita requisições vindas do próprio site; só IPv4 público.
- **Chat de suporte:** as mensagens são enviadas ao Google (Gemini) para gerar a resposta. O site apaga tokens, chaves, IPs e senhas do texto antes de enviar, mas não é infalível. Não registra o conteúdo das conversas.
- **Cabeçalhos HTTP:** CSP restritiva, `X-Frame-Options`, `Referrer-Policy: no-referrer`, HSTS e respostas da API sem cache.
- O agente roda como **root** (sem criar outro usuário). Ele tem acesso total ao servidor: use uma VPS só para isso.
- Somente os IDs do Telegram informados podem falar com o bot.

## Variáveis de ambiente

Copie `.env.example` para `.env.local` e preencha. Na Vercel, use **Settings → Environment Variables** e faça um novo deploy depois. Marque as chaves como **Sensitive**.

| Variável | Para quê | Obrigatória |
|---|---|---|
| `LLM_API_KEY` | Chave do chat de suporte (padrão: Google Gemini) | Para o chat funcionar |
| `LLM_MODEL` | Modelo do chat (padrão: `gemini-3.5-flash-lite`) | Não |
| `LLM_BASE_URL` | API do chat, formato OpenAI (padrão: Gemini) | Não |
| `INSTALADOR_ATIVO` | `true` liga o instalador automático | Não (desligado) |
| `UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN` | Limite de tentativas global ([Upstash](https://upstash.com)) | Não (sem elas, o limite vale por instância) |

Nunca use o prefixo `NEXT_PUBLIC_` nessas variáveis e nunca envie o `.env.local` ao GitHub nem dentro de um zip.

## Rodar localmente

Requer Node.js 20.9 ou superior.

```bash
npm install
npm run dev
```

Abra `http://localhost:3000`. Para a versão de produção: `npm run build` e `npm start`.

## Suporte com IA

O chat usa qualquer API no formato OpenAI. O padrão é o plano gratuito do [Google Gemini](https://aistudio.google.com/apikey): crie uma chave em [aistudio.google.com/apikey](https://aistudio.google.com/apikey) e preencha `LLM_API_KEY`. A chave fica só no servidor.

## Publicar com Vercel

Importe o repositório no Vercel. O **Framework Preset** deve ser **Next.js**. Adicione as variáveis de ambiente acima e faça o deploy.

## Solução de problemas

```bash
systemctl status hermes-gateway --no-pager
journalctl -u hermes-gateway -n 50 --no-pager
# erro ao vivo:
systemctl stop hermes-gateway && hermes gateway run
```

**Erro "model is not supported when using Codex with a ChatGPT account":** o modelo escolhido não está liberado para a sua conta. Escolha outro com `hermes model` (ou `/model` no Telegram), ou grave o padrão e reinicie:

```bash
hermes config set model.default gpt-6.2-sol
systemctl restart hermes-gateway
```

Os logs do agente ficam em `~/.hermes/logs/agent.log`. Remova tokens e chaves antes de compartilhar qualquer log.

## Estrutura

```
.
├── app/
│   ├── api/
│   │   ├── suporte/      # chat de suporte com IA
│   │   ├── instalar/     # instalador automático (opcional)
│   │   └── estado/       # andamento do instalador
│   └── layout, página e estilos
├── components/           # Forja (formulário e prévia), Instalador, Suporte
├── lib/                  # perfis, geradores de script, preparo da VPS,
│                         # SSH, filtro de segredos e proteções da API
├── next.config.ts        # cabeçalhos de segurança
├── public/logo.png
└── docs/preview.png
```

As fontes vêm dos pacotes Fontsource e são servidas pelo próprio site.

## Autor

Desenvolvido por **[Tiagotj7](https://github.com/Tiagotj7)**. Sugestões, dúvidas e contribuições são bem-vindas pelas [issues](https://github.com/Tiagotj7/ForjaDeAgentes/issues) do repositório.

## Créditos

[Hermes Agent](https://github.com/NousResearch/hermes-agent) é um projeto da [Nous Research](https://nousresearch.com). Consulte a [documentação oficial](https://hermes-agent.nousresearch.com/docs/).

## Login e administração

O site exige login. **Não existe cadastro público**: só administradores criam e removem usuários, em `/admin`.

- Autenticação: [Better Auth](https://better-auth.com) (e-mail e senha, `disableSignUp`, plugin `admin`), com Prisma 7 e PostgreSQL no Neon.
- As rotas `/api/instalar`, `/api/estado` e `/api/suporte` também exigem login.
- Variáveis: `DATABASE_URL`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL` (veja `.env.example`).
- Primeiro admin: preencha `ADMIN_EMAIL` e `ADMIN_PASSWORD` e rode `npm run db:seed`.
- Tabelas: `npx prisma migrate dev --name init`. Ver os dados: `npm run db:studio`.
