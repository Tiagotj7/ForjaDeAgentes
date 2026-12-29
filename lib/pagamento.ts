import { createHmac, timingSafeEqual } from "node:crypto";
import { aplicarPlano } from "@/lib/acesso";
import { ehPlano, PLANOS, type PlanoId } from "@/lib/planos";
import { prisma } from "@/lib/prisma";
import { instaladorAtivo } from "@/lib/seguranca";

const API = "https://api.mercadopago.com";
const base = () => (process.env.BETTER_AUTH_URL ?? "").replace(/\/$/, "");

/** Só vende se o pagamento estiver configurado e o instalador (que entrega o serviço) ligado. */
export const vendaAtiva = () => !!process.env.MP_ACCESS_TOKEN && base().startsWith("https://") && instaladorAtivo();

async function mp(caminho: string, init: Omit<RequestInit, "headers"> & { headers?: Record<string, string> } = {}) {
  const r = await fetch(API + caminho, {
    ...init,
    headers: { Authorization: `Bearer ${process.env.MP_ACCESS_TOKEN}`, "Content-Type": "application/json", ...init.headers },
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
  const valor = (p.centavos / 100).toFixed(2);
  const d = await mp("/v1/orders", {
    method: "POST",
    headers: { "X-Idempotency-Key": pg.id },
    body: JSON.stringify({
      type: "online",
      processing_mode: "manual",
      total_amount: valor,
      external_reference: pg.id,
      payer: { email },
      items: [{ title: `Forja de Agentes - plano ${p.nome}`, quantity: 1, unit_price: valor }],
      config: { online: { success_url: retorno, pending_url: retorno, failure_url: retorno, auto_return: "approved" } },
    }),
  });
  if (!d.id || !d.checkout_url) throw new Error("Mercado Pago sem checkout_url");
  // guarda o ID da order para conferir na volta do comprador, mesmo que o aviso atrase
  await prisma.pagamento.update({ where: { id: pg.id }, data: { mpPagamentoId: String(d.id) } });
  return d.checkout_url as string;
}

/**
 * Consulta a order direto no Mercado Pago e só então libera (ou revoga) o plano.
 * Pode ser chamada várias vezes com a mesma order sem liberar em dobro.
 */
export async function confirmarPagamento(orderId: string): Promise<"aprovado" | "pendente" | "ignorado"> {
  if (!/^[A-Za-z0-9]{1,64}$/.test(orderId)) return "ignorado";
  const d = await mp(`/v1/orders/${orderId}`);
  const pg = await prisma.pagamento.findUnique({ where: { id: String(d.external_reference ?? "") } });
  if (!pg || !ehPlano(pg.plano) || pg.mpPagamentoId !== orderId) return "ignorado";

  if (["refunded", "charged_back"].includes(d.status) || ["refunded", "charged_back"].includes(d.status_detail)) {
    await prisma.$transaction(async (tx) => {
      const r = await tx.pagamento.updateMany({ where: { id: pg.id, status: "aprovado" }, data: { status: "estornado" } });
      if (r.count) await tx.user.update({ where: { id: pg.userId }, data: { acessoAte: new Date(), instalacoesRestantes: 0 } });
    });
    return "ignorado";
  }
  if (d.status !== "processed" || !["accredited", "partially_refunded"].includes(d.status_detail)) return "pendente";
  if ((d.currency_id && d.currency_id !== "BRL") || Math.round(Number(d.total_paid_amount) * 100) < pg.valor) return "ignorado";

  const plano = pg.plano;
  await prisma.$transaction(async (tx) => {
    const r = await tx.pagamento.updateMany({ where: { id: pg.id, status: "pendente" }, data: { status: "aprovado", pagoEm: new Date() } });
    if (r.count) await aplicarPlano(tx, pg.userId, plano);
  });
  return "aprovado";
}

/** Confere o cabeçalho x-signature enviado pelo Mercado Pago. */
export function assinaturaValida(req: Request, dataId: string): boolean {
  const segredo = process.env.MP_WEBHOOK_SECRET;
  const partes = Object.fromEntries((req.headers.get("x-signature") ?? "").split(",").map((x) => x.trim().split("=")));
  if (!segredo || !partes.ts || !partes.v1) return false;
  const recebido = Buffer.from(partes.v1);
  // o ID da order tem letras: aceita como veio ou em minúsculas
  return [dataId, dataId.toLowerCase()].some((id) => {
    const manifesto = `id:${id};request-id:${req.headers.get("x-request-id") ?? ""};ts:${partes.ts};`;
    const esperado = Buffer.from(createHmac("sha256", segredo).update(manifesto).digest("hex"));
    return esperado.length === recebido.length && timingSafeEqual(esperado, recebido);
  });
}
