const b64 = (s: string) => btoa(String.fromCharCode(...new TextEncoder().encode(s)));

/** IDs do Telegram sem espaços, ou null se o formato for inválido. */
export function lerIds(valor: string): string | null {
  const ids = valor.replace(/\s/g, "");
  return /^\d{5,15}(,\d{5,15})*$/.test(ids) ? ids : null;
}

export function gerarScript(nome: string, regras: string, ids: string | null): string {
  const nm = nome.trim() || "Agente";
  const alma = `# ${nm}\n\nSeu nome é ${nm}. Responda em português do Brasil.\n\n${regras.trim()}\n`;
  return `cat > criar-agente.sh <<'FIM'
#!/usr/bin/env bash
set -euo pipefail
[ "$(id -u)" -eq 0 ] || { echo "Entre como root."; exit 1; }

echo ">> Preparando o servidor"
apt-get update && apt-get install -y git curl ca-certificates xz-utils
id hermes >/dev/null 2>&1 || useradd -m -s /bin/bash hermes

echo ">> Instalando o Hermes (usuário sem poderes de root)"
su - hermes -c 'set -o pipefail; curl -fsSL https://hermes-agent.nousresearch.com/install.sh | bash -s -- --skip-setup'
H=/home/hermes/.local/bin/hermes

echo ">> Gravando a personalidade"
echo '${b64(alma)}' | base64 -d | su - hermes -c 'mkdir -p ~/.hermes && cat > ~/.hermes/SOUL.md'

echo ">> Ligando o Telegram"
read -rsp "Cole o token do bot e aperte Enter: " TOKEN </dev/tty; echo
[ -n "$TOKEN" ] || { echo "Token vazio. Rode: bash criar-agente.sh"; exit 1; }
printf 'TELEGRAM_BOT_TOKEN=%s\\nTELEGRAM_ALLOWED_USERS=%s\\n' "$TOKEN" '${ids ?? "SEU_ID"}' |
  su - hermes -c 'umask 077; cd ~/.hermes; touch .env; sed -i "/^TELEGRAM_BOT_TOKEN=/d;/^TELEGRAM_ALLOWED_USERS=/d" .env; sed -i -e "\\$a\\\\" .env; cat >> .env; chmod 600 .env'

echo ">> Escolha o provedor de IA"
su - hermes -c "$H model" </dev/tty

echo ">> Deixando o agente ligado 24h"
"$H" gateway install --system --run-as-user hermes --start-now --start-on-login </dev/tty
systemctl status hermes-gateway --no-pager
FIM
bash criar-agente.sh
`;
}
