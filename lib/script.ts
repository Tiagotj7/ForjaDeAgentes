import { blocoPreparo } from "@/lib/preparo";
const b64 = (s: string) => btoa(String.fromCharCode(...new TextEncoder().encode(s)));

/** Modelo padrão do agente (ID usado pelo Codex/ChatGPT e pela API da OpenAI). */
export const MODELO_PADRAO = "gpt-6.2-sol";

/** Texto que aparece no script enquanto o ID ainda não foi aplicado. */
export const ID_MODELO = "SEU_ID";

/** IDs do Telegram sem espaços, ou null se o formato for inválido. */
export function lerIds(valor: string): string | null {
  const ids = valor.replace(/\s/g, "");
  return /^\d{5,15}(,\d{5,15})*$/.test(ids) ? ids : null;
}

/** Linha de comentário (visível no script) com o nome e a função aplicados. */
export function linhaAgente(nome: string, funcao: string): string {
  const limpo = (t: string) => t.replace(/[\r\n]+/g, " ").trim();
  return `# Agente: ${limpo(nome) || "Agente"} | Função: ${limpo(funcao) || "-"}`;
}

/** Token do bot (BotFather) sem espaços, ou null se o formato for inválido. */
export function lerToken(valor: string): string | null {
  const t = valor.replace(/\s/g, "");
  return /^\d{6,}:[A-Za-z0-9_-]{30,}$/.test(t) ? t : null;
}

/** Conteúdo do SOUL.md (personalidade do agente). */
export function gerarAlma(nome: string, regras: string): string {
  const nm = nome.trim() || "Agente";
  return `# ${nm}\n\nSeu nome é ${nm}. Responda em português do Brasil.\n\n${regras.trim()}\n`;
}

export function gerarScript(nome: string, regras: string, ids: string | null, token: string | null = null, funcao = ""): string {
  const nm = nome.trim() || "Agente";
  const alma = gerarAlma(nm, regras);
  return `cat > criar-agente.sh <<'FIM'
#!/usr/bin/env bash
set -euo pipefail
[ "$(id -u)" -eq 0 ] || { echo "Entre como root."; exit 1; }

ID_TELEGRAM='${ids ?? ID_MODELO}'
TOKEN_BOT='${token ?? ""}'
export PATH="$HOME/.local/bin:$PATH"

${blocoPreparo()}
echo ">> Preparando o servidor"
apt-get update && apt-get install -y git curl ca-certificates xz-utils

echo ">> Instalando o Hermes (direto no root)"
curl -fsSL https://hermes-agent.nousresearch.com/install.sh | bash -s -- --skip-setup
export PATH="$HOME/.local/bin:$PATH"
command -v hermes >/dev/null || { echo "Hermes não foi encontrado em $HOME/.local/bin."; exit 1; }

echo ">> Gravando a personalidade"
mkdir -p "$HOME/.hermes"
${linhaAgente(nm, funcao)}
echo '${b64(alma)}' | base64 -d > "$HOME/.hermes/SOUL.md"

echo ">> Ligando o Telegram"
TOKEN="$TOKEN_BOT"
if [ -z "$TOKEN" ]; then
  read -rsp "Cole o token do bot e aperte Enter: " TOKEN </dev/tty; echo
fi
[ -n "$TOKEN" ] || { echo "Token vazio. Rode: bash criar-agente.sh"; exit 1; }
ENV="$HOME/.hermes/.env"
touch "$ENV"; chmod 600 "$ENV"
sed -i '/^TELEGRAM_BOT_TOKEN=/d;/^TELEGRAM_ALLOWED_USERS=/d' "$ENV"
[ -z "$(tail -c1 "$ENV")" ] || echo >> "$ENV"
printf 'TELEGRAM_BOT_TOKEN=%s\\nTELEGRAM_ALLOWED_USERS=%s\\n' "$TOKEN" "$ID_TELEGRAM" >> "$ENV"

echo ">> Escolha o provedor de IA"
echo "   Conta ChatGPT: ChatGPT or Codex Subscription, e depois o modelo ${MODELO_PADRAO}."
hermes model </dev/tty

echo ">> Deixando o agente ligado 24h"
hermes gateway install --system --run-as-user root --force </dev/tty

# Correção para uma falha conhecida do instalador: o serviço pode usar o Python
# errado (erro "No module named yaml"). Aponta para o Python do venv do Hermes.
UNIT=/etc/systemd/system/hermes-gateway.service
VPY="$HOME/.hermes/hermes-agent/venv/bin/python3"
if [ -f "$UNIT" ] && [ -x "$VPY" ] && ! grep -q '^ExecStart=.*/venv/' "$UNIT"; then
  ARGS="$(grep -m1 '^ExecStart=' "$UNIT" | sed -E 's/^ExecStart=[^ ]+ //')"
  mkdir -p /etc/systemd/system/hermes-gateway.service.d
  printf '[Service]\\nExecStart=\\nExecStart=%s %s\\n' "$VPY" "$ARGS" > /etc/systemd/system/hermes-gateway.service.d/override.conf
fi

systemctl daemon-reload
systemctl enable hermes-gateway
systemctl restart hermes-gateway
sleep 3
systemctl status hermes-gateway --no-pager || true
echo
echo "Pronto. Mande um oi para o seu bot no Telegram."
FIM
bash criar-agente.sh && rm -f criar-agente.sh
`;
}
