import Link from "next/link";
import { confirmarPagamento } from "@/lib/pagamento";
import { prisma } from "@/lib/prisma";
import { excedeu } from "@/lib/seguranca";
import { usuarioAtual } from "@/lib/sessao";

export const dynamic = "force-dynamic";
export const metadata = { title: "Pagamento · Forja de Agentes" };

export default async function Retorno() {
  const eu = await usuarioAtual();
  let estado = "pendente";
  if (eu && !(await excedeu(`retorno:${eu.id}`, 20, 600))) {
    // nada vem da URL: confere no Mercado Pago as compras recentes deste usuário
    const compras = await prisma.pagamento.findMany({
      where: { userId: eu.id, mpPagamentoId: { not: null } },
      orderBy: { createdAt: "desc" },
      take: 3,
    });
    for (const c of compras) {
      if (c.status === "aprovado" && c.pagoEm && Date.now() - c.pagoEm.getTime() < 600_000) estado = "aprovado";
      else if (c.status === "pendente") {
        if ((await confirmarPagamento(c.mpPagamentoId!).catch(() => "pendente")) === "aprovado") estado = "aprovado";
      }
    }
  }
  return (
    <main className="entrar">
      <div className="caixa">
        <section className="card">
          <h1>{estado === "aprovado" ? "Pagamento aprovado" : "Aguardando confirmação"}</h1>
          <p>
            {estado === "aprovado"
              ? "Seu acesso está liberado."
              : "Assim que o Mercado Pago confirmar, o acesso é liberado sozinho. No Pix costuma ser rápido; boleto pode levar alguns dias."}
          </p>
          <Link href="/" className="btn-plataforma">
            Ir para a plataforma
            <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M5 12h14M13 6l6 6-6 6" />
            </svg>
          </Link>
        </section>
      </div>
    </main>
  );
}
