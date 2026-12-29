import { aplicarPlano } from "@/lib/acesso";
import { ehPlano } from "@/lib/planos";
import { prisma } from "@/lib/prisma";
import { protegerRota } from "@/lib/seguranca";
import { usuarioAtual } from "@/lib/sessao";

export const runtime = "nodejs";

/** Liberação manual (ou bloqueio) pelo administrador. */
export async function POST(req: Request) {
  const bloqueio = await protegerRota(req, "admin-plano", 30, 60);
  if (bloqueio) return bloqueio;
  if (!(await usuarioAtual())?.admin) return Response.json({ erro: "Sem permissão." }, { status: 403 });

  const { userId, plano } = await req.json().catch(() => ({}));
  if (typeof userId !== "string") return Response.json({ erro: "Usuário inválido." }, { status: 400 });
  try {
    if (plano === "bloquear") await prisma.user.update({ where: { id: userId }, data: { acessoAte: new Date(), instalacoesRestantes: 0 } });
    else if (ehPlano(plano)) await aplicarPlano(prisma, userId, plano);
    else return Response.json({ erro: "Plano inválido." }, { status: 400 });
  } catch {
    return Response.json({ erro: "Não foi possível alterar." }, { status: 400 });
  }
  return Response.json({ ok: true });
}
