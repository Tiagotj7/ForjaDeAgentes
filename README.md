<div align="center">

# ⬢ Forja de Agentes

**Crie seu agente [Hermes](https://github.com/NousResearch/hermes-agent) com Telegram em uma VPS, a partir de um formulário simples.**

![HTML](https://img.shields.io/badge/HTML-único_arquivo-3b8dff)
![Dependências](https://img.shields.io/badge/build-não_precisa-2fe3a8)
![Status](https://img.shields.io/badge/status-em_validação-93a2b8)

![Tela do Forja de Agentes](docs/preview.png)

</div>

## Sobre

O Forja de Agentes é uma página estática que gera um script de instalação do Hermes Agent. Você define a personalidade, informa seu ID do Telegram e cola o script na sua VPS.

> [!IMPORTANT]
> Projeto não oficial, sem vínculo com a Nous Research.
> A página e a sintaxe do script foram testadas, mas **a instalação completa em uma VPS ainda não foi validada**. Use um servidor novo.

## Recursos

- Cinco perfis prontos (coordenadora, assistente pessoal, programador, servidor e pesquisador), todos editáveis
- Prévia ilustrativa do agente
- Script de instalação gerado na hora
- Layout responsivo para computador e celular

## Segurança

- O site **não pede** a senha do servidor nem o token do bot
- O token é digitado direto na VPS e salvo em `.env` com permissão `600`
- O agente roda no usuário `hermes`, sem poderes de root
- Somente os IDs do Telegram informados podem falar com o bot
- Não rode o instalador de novo em uma VPS onde o agente já foi usado: o root executa arquivos que o usuário `hermes` pode alterar

## Requisitos

- VPS nova com Ubuntu ou Debian e acesso root
- Bot do Telegram criado no [@BotFather](https://t.me/BotFather)
- Seu ID numérico, obtido no [@userinfobot](https://t.me/userinfobot)
- Conta em um provedor de IA compatível com o Hermes

## Como usar

1. Abra o `index.html` no navegador.
2. Escolha o nome e o perfil do agente.
3. Informe seu ID do Telegram e copie o script.
4. Acesse a VPS com `ssh root@IP_DA_VPS`, cole o script e aperte Enter.
5. Informe o token do bot e escolha o provedor de IA.
6. Envie uma mensagem para o seu bot.

## Publicar com GitHub Pages

Em **Settings → Pages**, selecione **Deploy from a branch**, a branch `main` e a pasta `/ (root)`.

## Publicar com Vercel

Importe o repositório no Vercel com a raiz do projeto como **Root Directory**. O `vercel.json` configura a raiz como diretório de saída; não é necessário comando de build.

## O que o script faz

1. Instala os pacotes básicos e cria o usuário `hermes`
2. Executa o [instalador oficial](https://hermes-agent.nousresearch.com/install.sh)
3. Grava a personalidade em `~/.hermes/SOUL.md`
4. Configura o Telegram em `~/.hermes/.env`
5. Abre a escolha do modelo (`hermes model`)
6. Instala o gateway como serviço do sistema

## Solução de problemas

```bash
journalctl -u hermes-gateway -n 50
systemctl status hermes-gateway
```

Remova tokens e chaves antes de compartilhar os logs.

## Estrutura

```
.
├── index.html        # aplicação completa (HTML, CSS e JavaScript)
├── docs/preview.png  # imagem do README
├── public/favicon.ico
├── src/image/logo.png
├── vercel.json       # publicação no Vercel
└── README.md
```

As fontes são carregadas do Google Fonts. Sem internet, o navegador usa as fontes do sistema.

## Créditos

[Hermes Agent](https://github.com/NousResearch/hermes-agent) é um projeto da [Nous Research](https://nousresearch.com). Consulte a [documentação oficial](https://hermes-agent.nousresearch.com/docs/).
