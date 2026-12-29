import { auth } from "@/lib/auth";
import { vendaAtiva } from "@/lib/pagamento";
import { protegerRota } from "@/lib/seguranca";

export const runtime = "nodejs";
const erro = (mensagem: string, status = 400) => Response.json({ erro: mensagem }, { status });

/** Cria a conta de quem vai comprar. Ela nasce sem acesso: só o pagamento libera. */
export async function POST(req: Request) {
  if (!vendaAtiva()) return erro("As vendas estão desligadas no momento.", 503);
  const bloqueio = await protegerRota(req, "conta", 4, 3600);
  if (bloqueio) return bloqueio;

  const b = await req.json().catch(() => ({}));
  const nome = String(b.nome ?? "").trim().slice(0, 60);
  const email = String(b.email ?? "").trim().toLowerCase();
  const senha = String(b.senha ?? "");
  if (!nome || email.length > 120 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return erro("Informe nome e e-mail válidos.");
  if (senha.length < 10 || senha.length > 72) return erro("A senha deve ter de 10 a 72 caracteres.");
  try {
    // chamada no servidor; o papel é sempre "user", nunca o que o navegador mandar
    await auth.api.createUser({ body: { email, password: senha, name: nome, role: "user" } });
  } catch {
    return erro("Não foi possível criar a conta. Se você já tem uma, entre primeiro.", 409);
  }
  return Response.json({ ok: true });
}
