import { assinaturaValida, confirmarPagamento } from "@/lib/pagamento";
import { excedeu, ipDe } from "@/lib/seguranca";

export const runtime = "nodejs";

/** Aviso do Mercado Pago. Nada é liberado pelo conteúdo do aviso: o pagamento é sempre consultado na API. */
export async function POST(req: Request) {
  const q = new URL(req.url).searchParams;
  const corpo = await req.json().catch(() => ({}));
  const tipo = q.get("type") ?? q.get("topic") ?? corpo?.type;
  const id = String(q.get("data.id") ?? q.get("id") ?? corpo?.data?.id ?? "");
  if (tipo !== "payment" || !id) return new Response(null, { status: 200 });

  // assinatura presente e errada é recusada; aviso sem assinatura só dispara a consulta, com limite
  if (req.headers.get("x-signature") && process.env.MP_WEBHOOK_SECRET) {
    if (!assinaturaValida(req, id)) return new Response(null, { status: 401 });
  } else if (await excedeu(`webhook:${ipDe(req)}`, 60, 60)) {
    return new Response(null, { status: 429 });
  }
  try {
    await confirmarPagamento(id);
    return new Response(null, { status: 200 });
  } catch (e) {
    console.error("webhook", e instanceof Error ? e.message : "erro");
    return new Response(null, { status: 500 }); // o Mercado Pago tenta de novo
  }
}
