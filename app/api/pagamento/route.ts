import { criarCheckout, vendaAtiva } from "@/lib/pagamento";
import { ehPlano } from "@/lib/planos";
import { protegerRota } from "@/lib/seguranca";
import { usuarioAtual } from "@/lib/sessao";

export const runtime = "nodejs";
const erro = (mensagem: string, status = 400) => Response.json({ erro: mensagem }, { status });

export async function POST(req: Request) {
  if (!vendaAtiva()) return erro("As vendas estão desligadas no momento.", 503);
  const bloqueio = await protegerRota(req, "pagamento", 6, 600);
  if (bloqueio) return bloqueio;
  const eu = await usuarioAtual();
  if (!eu) return erro("Faça login para continuar.", 401);

  const { plano } = await req.json().catch(() => ({}));
  if (!ehPlano(plano)) return erro("Plano inválido."); // o preço vem sempre do servidor
  try {
    return Response.json({ url: await criarCheckout(eu.id, eu.email, plano) });
  } catch (e) {
    console.error("checkout", e instanceof Error ? e.message : "erro");
    return erro("Não consegui abrir o pagamento. Tente de novo.", 502);
  }
}
