import { usuarioAtual } from "@/lib/sessao";
import { executar, formatoImpressao, ipPublico } from "@/lib/remoto";
import { excedeu, instaladorAtivo, protegerRota } from "@/lib/seguranca";

export const runtime = "nodejs";
export const maxDuration = 30;

export async function POST(req: Request) {
  if (!instaladorAtivo()) return Response.json({ ok: false }, { status: 404 });
  const bloqueio = await protegerRota(req, "estado", 40, 60);
  if (bloqueio) return bloqueio;
  if (!(await usuarioAtual())) return Response.json({ ok: false, erro: "Faça login para continuar." }, { status: 401 });

  const b = await req.json().catch(() => ({}));
  const ip = String(b.ip ?? "").trim();
  const senha = String(b.senha ?? "");
  const impressao = String(b.impressao ?? "").trim();
  // exige a impressão digital vista na instalação: se o servidor mudar no meio do caminho, recusa
  if (!ipPublico(ip) || !senha || senha.length > 200 || !formatoImpressao.test(impressao)) return Response.json({ ok: false }, { status: 400 });
  if (await excedeu(`estado-alvo:${ip}`, 1500, 3600)) return Response.json({ ok: false }, { status: 429 });
  try {
    const { saida: out } = await executar(ip, senha, "cat /root/forja/progresso.log 2>/dev/null", undefined, impressao);
    let etapa = 0, total = 6, texto = "", fim = false, erro = "";
    let login: { url: string; codigo: string } | null = null;
    for (const l of out.split("\n").filter((x) => x.startsWith("@@"))) {
      const [t, a, c, d] = l.split("|");
      if (t === "@@ETAPA") { etapa = +a; total = +c; texto = d ?? ""; login = null; }
      else if (t === "@@LOGIN" && /^https:\/\//.test(a ?? "")) login = { url: a, codigo: c };
      else if (t === "@@FIM") fim = true;
      else if (t === "@@ERRO") erro = a ?? "Erro na instalação.";
    }
    return Response.json({ ok: true, etapa, total, texto, login, fim, erro });
  } catch {
    return Response.json({ ok: false, offline: true });
  }
}
