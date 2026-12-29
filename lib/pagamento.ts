import { createHmac, timingSafeEqual } from "node:crypto";
import { aplicarPlano } from "@/lib/acesso";
import { ehPlano, PLANOS, type PlanoId } from "@/lib/planos";
import { prisma } from "@/lib/prisma";
import { instaladorAtivo } from "@/lib/seguranca";

const API = "https://api.mercadopago.com";
const base = () => (process.env.BETTER_AUTH_URL ?? "").replace(/\/$/, "");

/** Só vende se o pagamento estiver configurado e o instalador (que entrega o serviço) ligado. */
export const vendaAtiva = () => !!process.env.MP_ACCESS_TOKEN && base().startsWith("https://") && instaladorAtivo();

async function mp(caminho: string, init: RequestInit = {}) {
  const r = await fetch(API + caminho, {
    ...init,
    headers: { Authorization: `Bearer ${process.env.MP_ACCESS_TOKEN}`, "Content-Type": "application/json" },
    signal: AbortSignal.timeout(10_000),
    cache: "no-store",
  });
  if (!r.ok) throw new Error(`Mercado Pago ${r.status}`);
  return r.json();
}

export async function criarCheckout(userId: string, email: string, plano: PlanoId): Promise<string> {
  const p = PLANOS[plano];
  const pg = await prisma.pagamento.create({ data: { userId, plano, valor: p.centavos } });
  const retorno = `${base()}/pagamento/retorno`;
  const d = await mp("/checkout/preferences", {
    method: "POST",
    body: JSON.stringify({
      items: [{ id: plano, title: `Forja de Agentes - plano ${p.nome}`, quantity: 1, currency_id: "BRL", unit_price: p.centavos / 100 }],
      payer: { email },
      external_reference: pg.id,
      back_urls: { success: retorno, pending: retorno, failure: retorno },
      auto_return: "approved",
      notification_url: `${base()}/api/pagamento/webhook`,
    }),
  });
  return d.init_point as string;
}

/**
 * Consulta o pagamento direto no Mercado Pago e só então libera (ou revoga) o plano.
 * Pode ser chamada várias vezes com o mesmo pagamento sem liberar em dobro.
 */
export async function confirmarPagamento(mpId: string): Promise<"aprovado" | "pendente" | "ignorado"> {
  if (!/^\d{1,30}$/.test(mpId)) return "ignorado";
  const d = await mp(`/v1/payments/${mpId}`);
  const pg = await prisma.pagamento.findUnique({ where: { id: String(d.external_reference ?? "") } });
  if (!pg || !ehPlano(pg.plano)) return "ignorado";

  if (d.status === "refunded" || d.status === "charged_back") {
    await prisma.$transaction(async (tx) => {
      const r = await tx.pagamento.updateMany({ where: { id: pg.id, status: "aprovado", mpPagamentoId: mpId }, data: { status: "estornado" } });
      if (r.count) await tx.user.update({ where: { id: pg.userId }, data: { acessoAte: new Date(), instalacoesRestantes: 0 } });
    });
    return "ignorado";
  }
  if (d.status !== "approved") return "pendente";
  if (d.currency_id !== "BRL" || Math.round(Number(d.transaction_amount) * 100) < pg.valor) return "ignorado";

  const plano = pg.plano;
  await prisma.$transaction(async (tx) => {
    const r = await tx.pagamento.updateMany({ where: { id: pg.id, status: "pendente" }, data: { status: "aprovado", mpPagamentoId: mpId, pagoEm: new Date() } });
    if (r.count) await aplicarPlano(tx, pg.userId, plano);
  });
  return "aprovado";
}

/** Confere o cabeçalho x-signature enviado pelo Mercado Pago. */
export function assinaturaValida(req: Request, dataId: string): boolean {
  const segredo = process.env.MP_WEBHOOK_SECRET;
  const partes = Object.fromEntries((req.headers.get("x-signature") ?? "").split(",").map((x) => x.trim().split("=")));
  if (!segredo || !partes.ts || !partes.v1) return false;
  const manifesto = `id:${dataId.toLowerCase()};request-id:${req.headers.get("x-request-id") ?? ""};ts:${partes.ts};`;
  const esperado = Buffer.from(createHmac("sha256", segredo).update(manifesto).digest("hex"));
  const recebido = Buffer.from(partes.v1);
  return esperado.length === recebido.length && timingSafeEqual(esperado, recebido);
}
