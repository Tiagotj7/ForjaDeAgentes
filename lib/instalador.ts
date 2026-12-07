import { blocoPreparo } from "@/lib/preparo";
import { gerarAlma, MODELO_PADRAO } from "@/lib/script";

export type Pedido = { nome: string; regras: string; ids: string; token: string; chave: string; modelo: string };

const b64 = (s: string) => Buffer.from(s, "utf-8").toString("base64");

/** Script do servidor: sem perguntas, escreve o andamento em /root/forja/progresso.log. Os valores já vêm validados. */
export function gerarInstalador(p: Pedido): string {
  return `#!/usr/bin/env bash
set -Eeuo pipefail
export DEBIAN_FRONTEND=noninteractive NEEDRESTART_MODE=a
D=/root/forja; L=$D/progresso.log
etapa(){ echo "@@ETAPA|$1|6|$2" >> "$L"; }
trap 'echo "@@ERRO|Falhou na linha $LINENO. Veja /root/forja/saida.log" >> "$L"' ERR
ID='${p.ids}'; TOKEN='${p.token}'; CHAVE='${p.chave}'; MODELO='${p.modelo || MODELO_PADRAO}'
# o script se apaga agora: o bash já o leu, e assim token e chave não ficam em disco se algo falhar
rm -f "$0"
export PATH="$HOME/.local/bin:$PATH"

etapa 1 "Preparando o servidor (em VPS nova pode levar vários minutos)"
${blocoPreparo(true)}
apt-get update -y && apt-get install -y git curl ca-certificates xz-utils

etapa 2 "Instalando o Hermes"
curl -fsSL https://hermes-agent.nousresearch.com/install.sh | bash -s -- --skip-setup
export PATH="$HOME/.local/bin:$PATH"
command -v hermes >/dev/null

etapa 3 "Gravando a personalidade e o Telegram"
mkdir -p "$HOME/.hermes"
echo '${b64(gerarAlma(p.nome, p.regras))}' | base64 -d > "$HOME/.hermes/SOUL.md"
ENV="$HOME/.hermes/.env"; touch "$ENV"; chmod 600 "$ENV"
sed -i '/^TELEGRAM_BOT_TOKEN=/d;/^TELEGRAM_ALLOWED_USERS=/d' "$ENV"
[ -z "$(tail -c1 "$ENV")" ] || echo >> "$ENV"
printf 'TELEGRAM_BOT_TOKEN=%s\\nTELEGRAM_ALLOWED_USERS=%s\\n' "$TOKEN" "$ID" >> "$ENV"

etapa 4 "Conectando a IA da OpenAI"
if [ -n "$CHAVE" ]; then
  hermes config set OPENAI_API_KEY "$CHAVE"
  hermes config set model.provider openai-api
else
  : > "$D/login.log"
  BROWSER=echo timeout 900 hermes auth add openai-codex </dev/null >"$D/login.log" 2>&1 &
  P=$!
  U=""; C=""
  for i in $(seq 1 90); do
    T="$(sed -E 's/\\x1b\\[[0-9;]*[A-Za-z]//g' "$D/login.log")"
    U="$(echo "$T" | grep -aoE 'https://[^ ]+' | head -1 || true)"
    C="$(echo "$T" | grep -aoE '[A-Z0-9]{4}-[A-Z0-9]{4,6}' | head -1 || true)"
    [ -n "$U" ] && [ -n "$C" ] && break
    sleep 2
  done
  if [ -z "$U" ] || [ -z "$C" ]; then echo "@@ERRO|Não consegui obter o código de login da OpenAI. Veja /root/forja/login.log" >> "$L"; exit 1; fi
  echo "@@LOGIN|$U|$C" >> "$L"
  wait "$P" || { echo "@@ERRO|O login da OpenAI não foi concluído a tempo." >> "$L"; exit 1; }
  hermes config set model.provider openai-codex
fi
hermes config set model.default "$MODELO"
hermes config set agent.reasoning_effort medium

etapa 5 "Deixando o agente ligado 24h"
hermes gateway install --system --run-as-user root --force </dev/null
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
sleep 5

etapa 6 "Conferindo se o bot ligou"
if ! systemctl is-active --quiet hermes-gateway; then echo "@@ERRO|O serviço não ficou ativo. Rode: journalctl -u hermes-gateway -n 50" >> "$L"; exit 1; fi
rm -f "$D/login.log"
echo "@@FIM" >> "$L"
`;
}
