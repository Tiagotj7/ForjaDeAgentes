import Link from "next/link";
import { confirmarPagamento } from "@/lib/pagamento";
import { excedeu } from "@/lib/seguranca";
import { usuarioAtual } from "@/lib/sessao";

export const dynamic = "force-dynamic";
export const metadata = { title: "Pagamento · Forja de Agentes" };

export default async function Retorno({ searchParams }: { searchParams: Promise<{ payment_id?: string }> }) {
  const { payment_id } = await searchParams;
  const eu = await usuarioAtual();
  let estado = "pendente";
  if (eu && payment_id && !(await excedeu(`retorno:${eu.id}`, 20, 600))) {
    // o parâmetro da URL não vale como prova: o status é consultado no Mercado Pago
    estado = await confirmarPagamento(payment_id).catch(() => "pendente");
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
          <Link href="/">Ir para a plataforma</Link>
        </section>
      </div>
    </main>
  );
}
