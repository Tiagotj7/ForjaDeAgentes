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

- O site **não pede** a senha do servidor
- O token do bot é **opcional** no site: fica só na memória do navegador e não é enviado a nenhum servidor. Se preferir, deixe em branco e digite o token direto na VPS
- O token é salvo em `.env` com permissão `600`; o script remove o `criar-agente.sh` ao terminar com sucesso
- O agente roda como **root** (sem criar outro usuário). Ele tem acesso total ao servidor: use uma VPS só para isso
- Somente os IDs do Telegram informados podem falar com o bot

## Requisitos

- VPS nova com Ubuntu ou Debian e acesso root
- Bot do Telegram criado no [@BotFather](https://t.me/BotFather)
- Seu ID numérico, obtido no [@userinfobot](https://t.me/userinfobot)
- Conta em um provedor de IA compatível com o Hermes

## Como usar

1. Inicie o projeto (veja abaixo) e abra `http://localhost:3000`.
2. Escolha o nome e o perfil do agente.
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

O chat usa o plano gratuito da [Groq](https://console.groq.com). Os limites dependem da sua conta.

1. Crie uma chave em [console.groq.com/keys](https://console.groq.com/keys).
2. Copie `.env.example` para `.env.local` e preencha `GROQ_API_KEY`.
3. No Vercel, adicione a mesma variável em **Settings → Environment Variables** e faça um novo deploy.

A chave fica só no servidor. Não use o prefixo `NEXT_PUBLIC_` e não envie o `.env.local` ao GitHub. As mensagens do chat são processadas pela Groq.

## Publicar com Vercel

Importe o repositório no Vercel. O **Framework Preset** deve ser **Next.js**.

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
