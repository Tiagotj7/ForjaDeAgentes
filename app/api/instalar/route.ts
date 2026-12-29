import { usuarioAtual } from "@/lib/sessao";
import { gerarInstalador } from "@/lib/instalador";
import { executar, formatoImpressao, ImpressaoDiferente, ipPublico } from "@/lib/remoto";
import { lerIds, lerToken } from "@/lib/script";
import { excedeu, instaladorAtivo, protegerRota } from "@/lib/seguranca";

export const runtime = "nodejs";
export const maxDuration = 30;

const msg = (erro: string, status = 400) => Response.json({ ok: false, erro }, { status });

export async function POST(req: Request) {
  if (!instaladorAtivo()) return msg("O instalador automático está desligado neste site.", 404);
  const bloqueio = await protegerRota(req, "instalar", 3, 600);
  if (bloqueio) return bloqueio;
  if (!(await usuarioAtual())) return Response.json({ ok: false, erro: "Faça login para continuar." }, { status: 401 });

  const b = await req.json().catch(() => ({}));
  const ip = String(b.ip ?? "").trim();
  const senha = String(b.senha ?? "");
  const ids = lerIds(String(b.ids ?? ""));
  const token = lerToken(String(b.token ?? ""));
  const chave = String(b.chave ?? "").trim();
  const modelo = String(b.modelo ?? "").trim();
  const impressao = String(b.impressao ?? "").trim();
  if (!ipPublico(ip)) return msg("IP inválido. Use o IPv4 público da VPS.");
  if (!senha || senha.length > 200) return msg("Informe a senha do root.");
  if (!ids || !token) return msg("Aplique o ID e o token do Telegram antes de instalar.");
  if (chave && !/^sk-[A-Za-z0-9_-]{20,}$/.test(chave)) return msg("Chave da OpenAI inválida.");
  if (modelo && !/^[A-Za-z0-9._:/-]{1,80}$/.test(modelo)) return msg("Nome de modelo inválido.");
  if (impressao && !formatoImpressao.test(impressao)) return msg("Impressão digital inválida. Use o formato SHA256:...");
  // limita tentativas de senha contra uma mesma VPS, venham de onde vierem
  if (await excedeu(`alvo:${ip}`, 5, 3600)) return msg("Muitas tentativas para esse IP. Tente mais tarde.", 429);

  const script = gerarInstalador({ nome: String(b.nome ?? "").slice(0, 40), regras: String(b.regras ?? "").slice(0, 4000), ids, token, chave, modelo });
  try {
    const cmd = "mkdir -p /root/forja; chmod 700 /root/forja; umask 077; cat > /root/forja/instalar.sh; : > /root/forja/progresso.log; setsid nohup bash /root/forja/instalar.sh >/root/forja/saida.log 2>&1 </dev/null & echo iniciado";
    const r = await executar(ip, senha, cmd, script, impressao || undefined);
    return Response.json({ ok: true, impressao: r.impressao });
  } catch (e) {
    if (e instanceof ImpressaoDiferente) {
      return msg("A impressão digital do servidor não confere com a que você informou. Instalação cancelada: confira o IP e a impressão no painel da VPS.", 409);
    }
    return msg("Não consegui entrar na VPS. Confira o IP e a senha do root, e se o login por senha está liberado no SSH.", 401);
  }
}
