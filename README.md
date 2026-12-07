<div align="center">

# ⬢ Forja de Agentes

**Crie seu agente [Hermes](https://github.com/NousResearch/hermes-agent) com Telegram em uma VPS, a partir de um formulário simples.**

![Next.js](https://img.shields.io/badge/Next.js-16-3b8dff)
![TypeScript](https://img.shields.io/badge/TypeScript-5-2fe3a8)
![Status](https://img.shields.io/badge/status-em_validação-93a2b8)

![Tela do Forja de Agentes](docs/preview.png)

</div>

## Sobre

O Forja de Agentes é uma aplicação Next.js que gera um script de instalação do Hermes Agent. Você define a personalidade, informa seu ID do Telegram e cola o script na sua VPS.

> [!IMPORTANT]
> Projeto não oficial, sem vínculo com a Nous Research.
> A página e a sintaxe do script foram testadas, mas **a instalação completa em uma VPS ainda não foi validada**. Use um servidor novo.

## Recursos

- Cinco perfis prontos (coordenadora, assistente pessoal, programador, servidor e pesquisador), todos editáveis
- Prévia ilustrativa do agente
- Script de instalação gerado na hora, com o botão **Aplicar ID no script** que grava o seu ID no código (a linha aparece destacada)
- Layout responsivo para computador e celular

## Segurança

- **Modo por terminal (padrão):** o gerador roda inteiro no navegador. Nome, ID e token do bot não são enviados ao servidor do site, nem salvos.
- **Instalador automático (desligado por padrão):** só funciona com `INSTALADOR_ATIVO=true`. Ele pede o IP e a senha de root da VPS e roda a instalação por SSH a partir do servidor do site (função da Vercel). A senha, o token e a chave **passam pelo servidor** durante a instalação. O código não os salva nem registra, mas quem opera o site tecnicamente conseguiria vê-los. Use uma VPS nova e troque a senha depois.
  - Impressão digital do servidor (opcional): se informada, a instalação é cancelada caso não confira. A impressão vista na instalação é exigida nas consultas de andamento.
  - O script de instalação se apaga da VPS assim que começa, então token e chave não ficam em disco se algo falhar.
  - Limite de tentativas por IP e por VPS; só aceita requisições vindas do próprio site; só IPv4 público.
- **Chat de suporte:** as mensagens são enviadas ao Google (Gemini) para gerar a resposta. O site apaga tokens, chaves, IPs e senhas do texto antes de enviar, mas não é infalível. Não registra o conteúdo das conversas.
- **Cabeçalhos HTTP:** CSP restritiva, `X-Frame-Options`, `Referrer-Policy: no-referrer`, HSTS e respostas da API sem cache.
- O token no servidor da VPS é salvo em `.env` com permissão `600`.
- O agente roda como **root** (sem criar outro usuário). Ele tem acesso total ao servidor: use uma VPS só para isso.
- Somente os IDs do Telegram informados podem falar com o bot.

## Requisitos

- VPS nova com Ubuntu ou Debian e acesso root
- Bot do Telegram criado no [@BotFather](https://t.me/BotFather)
- Seu ID numérico, obtido no [@userinfobot](https://t.me/userinfobot)
- Conta em um provedor de IA compatível com o Hermes

## Como usar

1. Inicie o projeto (veja abaixo) e abra `http://localhost:3000`.
2. Escolha o nome e o perfil do agente e clique em **Aplicar nome e função no script**.
3. Digite seu ID do Telegram e clique em **Aplicar ID no script**. Opcionalmente, cole o token do bot e clique em **Aplicar token no script**. Depois copie o script.
4. Acesse a VPS com `ssh root@IP_DA_VPS`, cole o script e aperte Enter.
5. Se não aplicou o token no site, informe-o quando o script pedir. Escolha o provedor de IA.
6. Envie uma mensagem para o seu bot.

## Rodar localmente

Requer Node.js 20.9 ou superior.

```bash
npm install
npm run dev
```

Para a versão de produção: `npm run build` e `npm start`.

## Suporte com IA

O chat usa qualquer API no formato OpenAI. O padrão é o plano gratuito do [Google Gemini](https://aistudio.google.com/apikey).

1. Crie uma chave em [aistudio.google.com/apikey](https://aistudio.google.com/apikey).
2. Copie `.env.example` para `.env.local` e preencha `LLM_API_KEY`.
3. Na Vercel, adicione a mesma variável em **Settings → Environment Variables** e faça um novo deploy.

A chave fica só no servidor. Não use o prefixo `NEXT_PUBLIC_` e nunca envie o `.env.local` ao GitHub nem dentro de um zip.

## Publicar com Vercel

Importe o repositório no Vercel. O **Framework Preset** deve ser **Next.js**.

## Preparo automático da VPS

Em uma VPS **Ubuntu** nova, o script (modo terminal e instalador automático) roda antes um preparo, definido em `lib/preparo.ts`: Docker, Node 22, Python (venv em `/opt/agents-venv`), ffmpeg, ImageMagick, Inkscape, OCR, Playwright com Chromium, Codex, Claude Code, GitHub CLI, firewall `ufw` (mantendo a porta do SSH) e `fail2ban`. Leva vários minutos e precisa de pelo menos 10 GB livres.

- É pulado se `/var/lib/forja/preparado` existir, se Docker, Node, Codex e Claude Code já estiverem instalados, se o sistema não for Ubuntu ou se houver pouco disco.
- Se o preparo falhar, a instalação do agente continua mesmo assim.
- O Hermes continua sendo instalado só pelo script oficial.
- Mais software no servidor significa mais superfície de ataque, e o agente roda como root: use uma VPS só para isso.

## Modelo padrão

O modelo padrão é **`gpt-6.2-sol`** (`MODELO_PADRAO` em `lib/script.ts`). No instalador automático ele é gravado sempre, a menos que a pessoa informe outro no campo "Modelo". No modo por terminal, o script lembra de escolher esse modelo no `hermes model`. Com conta ChatGPT, é preciso um plano com acesso ao Codex; sem acesso, o provedor recusa o modelo.

## O que o script faz

1. Instala os pacotes básicos
2. Executa, como root, o [instalador oficial](https://hermes-agent.nousresearch.com/install.sh)
3. Grava a personalidade em `~/.hermes/SOUL.md`
4. Configura o Telegram em `~/.hermes/.env`
5. Abre a escolha do modelo (`hermes model`)
6. Instala o gateway como serviço do sistema (`hermes-gateway`, rodando como root)

## Solução de problemas

```bash
systemctl status hermes-gateway --no-pager
journalctl -u hermes-gateway -n 50 --no-pager
# erro ao vivo:
systemctl stop hermes-gateway && hermes gateway run
```

Remova tokens e chaves antes de compartilhar os logs.

## Estrutura

```
.
├── app/              # layout, página e estilos
├── components/       # Forja.tsx (formulário e prévia)
├── lib/              # perfis e gerador do script
├── public/logo.png
└── docs/preview.png
```

As fontes vêm dos pacotes Fontsource e são servidas pelo próprio site.

## Créditos

[Hermes Agent](https://github.com/NousResearch/hermes-agent) é um projeto da [Nous Research](https://nousresearch.com). Consulte a [documentação oficial](https://hermes-agent.nousresearch.com/docs/).
