/**
 * Preparo de uma VPS Ubuntu nova (Docker, Node 22, Python, ferramentas de arte e mídia, Playwright,
 * Codex, Claude Code, GitHub CLI, ufw e fail2ban). Roda ANTES do script oficial, só se a VPS ainda
 * não foi preparada. O texto abaixo é o script bash, uma linha por item (assim nenhum "${...}" é interpretado).
 */
const PREPARO = [
  "#!/usr/bin/env bash",
  "# ===== PREPARO: VPS Ubuntu nova com Codex, Claude Code e ferramentas de arte e mídia =====",
  "# (o Hermes é instalado depois, pelo script oficial)",
  "set -euo pipefail",
  "export DEBIAN_FRONTEND=noninteractive NEEDRESTART_MODE=a",
  "[ \"$(id -u)\" -eq 0 ] || { echo \"Rode como root\"; exit 1; }",
  "U=\"${SUDO_USER:-root}\"; H=\"$(getent passwd \"$U\" | cut -d: -f6)\"",
  "log(){ echo -e \"\\n\\033[1;32m==> $*\\033[0m\"; }",
  "",
  "LIVRE=\"$(df --output=avail -BG / | tail -1 | tr -dc 0-9)\"",
  "if [ \"${LIVRE:-0}\" -lt 10 ]; then",
  "  echo \"Só ${LIVRE:-0} GB livres (mínimo 10 GB): pulando o preparo das ferramentas extras.\"",
  "  exit 0",
  "fi",
  "",
  "# --- 1. Atualiza o sistema e instala ferramentas base ---",
  "log \"Sistema base\"",
  "apt-get update -y && apt-get upgrade -y",
  "apt-get install -y ca-certificates curl wget gnupg lsb-release software-properties-common \\",
  "  apt-transport-https git git-lfs unzip zip tar xz-utils jq ripgrep fd-find build-essential \\",
  "  pkg-config make cmake tmux htop ncdu tree nano vim ufw fail2ban rsync sqlite3 locales cron",
  "locale-gen en_US.UTF-8 pt_BR.UTF-8 || true",
  "git lfs install --system || true",
  "",
  "# --- 2. Cria swap de 4G se a VPS não tiver (evita travar com pouca RAM) ---",
  "if ! swapon --show | grep -q .; then",
  "  { fallocate -l 4G /swapfile && chmod 600 /swapfile && mkswap /swapfile && swapon /swapfile \\",
  "    && echo '/swapfile none swap sw 0 0' >> /etc/fstab; } || echo \"AVISO: não consegui criar o swap\"",
  "fi",
  "",
  "# --- 3. Docker oficial + Compose + Buildx ---",
  "if ! command -v docker >/dev/null; then",
  "  log \"Docker\"",
  "  install -m 0755 -d /etc/apt/keyrings",
  "  curl -fsSL https://download.docker.com/linux/ubuntu/gpg -o /etc/apt/keyrings/docker.asc",
  "  chmod a+r /etc/apt/keyrings/docker.asc",
  "  echo \"deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.asc] https://download.docker.com/linux/ubuntu $(. /etc/os-release && echo $VERSION_CODENAME) stable\" > /etc/apt/sources.list.d/docker.list",
  "  apt-get update -y",
  "  apt-get install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin",
  "fi",
  "systemctl enable --now docker",
  "[ \"$U\" != \"root\" ] && usermod -aG docker \"$U\" || true",
  "",
  "# --- 4. Node.js 22 LTS + gerenciadores de pacote ---",
  "if ! command -v node >/dev/null || [ \"$(node -v | cut -d. -f1 | tr -d v)\" -lt 20 ]; then",
  "  log \"Node 22\"",
  "  curl -fsSL https://deb.nodesource.com/setup_22.x | bash -",
  "  apt-get install -y nodejs",
  "fi",
  "npm install -g npm@latest pnpm yarn",
  "",
  "# --- 5. Python, pipx e uv ---",
  "log \"Python\"",
  "apt-get install -y python3 python3-pip python3-venv python3-dev pipx",
  "curl -LsSf https://astral.sh/uv/install.sh | env UV_INSTALL_DIR=/usr/local/bin UV_NO_MODIFY_PATH=1 sh || true",
  "",
  "# --- 6. Ferramentas de arte, imagem, vídeo, áudio, PDF, OCR e fontes ---",
  "log \"Ferramentas de arte e mídia\"",
  "apt-get install -y ffmpeg imagemagick graphicsmagick libvips-tools librsvg2-bin inkscape \\",
  "  potrace optipng pngquant jpegoptim webp gifsicle libimage-exiftool-perl \\",
  "  ghostscript poppler-utils tesseract-ocr tesseract-ocr-por tesseract-ocr-eng sox libsndfile1 \\",
  "  libcairo2-dev libpango1.0-dev libgdk-pixbuf2.0-dev libffi-dev libjpeg-dev libpng-dev \\",
  "  libtiff-dev libwebp-dev libfreetype6-dev libgl1 libglib2.0-0 \\",
  "  fonts-liberation fonts-dejavu fonts-noto fonts-noto-color-emoji fonts-roboto fonts-open-sans fontconfig",
  "fc-cache -f",
  "# libera PDF no ImageMagick",
  "for p in /etc/ImageMagick-6/policy.xml /etc/ImageMagick-7/policy.xml; do",
  "  [ -f \"$p\" ] && sed -i 's/rights=\"none\" pattern=\"PDF\"/rights=\"read|write\" pattern=\"PDF\"/' \"$p\" || true",
  "done",
  "",
  "# --- 7. Ambiente Python global (/opt/agents-venv) com libs de imagem e SDKs de IA ---",
  "log \"Venv Python\"",
  "python3 -m venv /opt/agents-venv",
  "/opt/agents-venv/bin/pip install --upgrade pip wheel setuptools",
  "/opt/agents-venv/bin/pip install pillow numpy scipy scikit-image opencv-python-headless matplotlib \\",
  "  cairosvg svgwrite svgpathtools fonttools reportlab pypdf pdf2image requests httpx aiohttp \\",
  "  python-dotenv pydantic pyyaml rich tqdm click beautifulsoup4 lxml pandas openpyxl pytesseract \\",
  "  imageio imageio-ffmpeg moviepy pydub colorthief webcolors \\",
  "  openai anthropic google-genai replicate fal-client",
  "chmod -R a+rX /opt/agents-venv",
  "ln -sf /opt/agents-venv/bin/python /usr/local/bin/agents-python",
  "ln -sf /opt/agents-venv/bin/pip /usr/local/bin/agents-pip",
  "",
  "# --- 8. Node: Playwright (Chromium), sharp, svgo, mermaid ---",
  "log \"Playwright e libs Node\"",
  "npm install -g playwright sharp-cli svgo @mermaid-js/mermaid-cli",
  "npx --yes playwright install --with-deps chromium",
  "",
  "# --- 9. CLIs dos agentes: Codex e Claude Code ---",
  "log \"Codex\"",
  "npm install -g @openai/codex",
  "log \"Claude Code\"",
  "npm install -g @anthropic-ai/claude-code",
  "",
  "# --- 10. GitHub CLI ---",
  "if ! command -v gh >/dev/null; then",
  "  log \"GitHub CLI\"",
  "  install -m 0755 -d /etc/apt/keyrings",
  "  curl -fsSL https://cli.github.com/packages/githubcli-archive-keyring.gpg -o /etc/apt/keyrings/githubcli.gpg",
  "  chmod go+r /etc/apt/keyrings/githubcli.gpg",
  "  echo \"deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/githubcli.gpg] https://cli.github.com/packages stable main\" > /etc/apt/sources.list.d/github-cli.list",
  "  apt-get update -y && apt-get install -y gh",
  "fi",
  "",
  "# --- 11. Segurança básica: firewall (mantém a porta do SSH aberta) e fail2ban ---",
  "SSHP=\"$(sshd -T 2>/dev/null | awk '/^port /{print $2; exit}')\"",
  "ufw allow \"${SSHP:-22}/tcp\" && ufw --force enable",
  "systemctl enable --now fail2ban",
  "",
  "# --- 12. Pastas de trabalho ---",
  "mkdir -p \"$H\"/{projetos,assets,outputs} && chown -R \"$U\":\"$U\" \"$H\"/{projetos,assets,outputs}",
  "",
  "# --- 13. Verificação final e marca de preparo concluído ---",
  "log \"Versões instaladas\"",
  "for c in \"docker --version\" \"docker compose version\" \"node -v\" \"python3 --version\" \"uv --version\" \\",
  "  \"ffmpeg -version\" \"inkscape --version\" \"codex --version\" \"claude --version\" \"gh --version\"; do",
  "  printf \"%-24s\" \"$c\"; ($c 2>&1 | head -n1) || echo \"FALHOU\"",
  "done",
  "mkdir -p /var/lib/forja && touch /var/lib/forja/preparado",
  "echo -e \"\\nPreparo concluído. Depois, para usar as ferramentas: codex | claude | gh auth login\"",
].join("\n");

/** Trecho bash que roda o preparo quando a VPS é Ubuntu e ainda não foi preparada. `servidor` manda a saída para o log. */
export function blocoPreparo(servidor = false): string {
  const aviso = servidor ? ">> VPS nova: preparando ferramentas base (leva vários minutos)" : ">> VPS nova: instalando as ferramentas base (leva vários minutos)";
  const saida = servidor ? ' >> /root/forja/saida.log 2>&1' : "";
  const falha = servidor
    ? 'echo "AVISO: o preparo falhou; seguindo com a instalação do agente." >> /root/forja/saida.log'
    : 'echo "AVISO: o preparo falhou; seguindo com a instalação do agente."';
  return `precisa_preparo(){
  [ -f /var/lib/forja/preparado ] && return 1
  [ "$(. /etc/os-release; echo "$ID")" = ubuntu ] || return 1
  command -v docker >/dev/null && command -v node >/dev/null && command -v claude >/dev/null && command -v codex >/dev/null && return 1
  return 0
}
if precisa_preparo; then
  echo "${aviso}"
  cat > /root/forja-preparo.sh <<'PREPARO_FIM'
${PREPARO}
PREPARO_FIM
  bash /root/forja-preparo.sh${saida} || ${falha}
  rm -f /root/forja-preparo.sh
fi
`;
}
