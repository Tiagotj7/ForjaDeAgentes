import { redirect } from "next/navigation";
import Comprar from "@/components/Comprar";
import { vendaAtiva } from "@/lib/pagamento";
import { ehPlano } from "@/lib/planos";
import { usuarioAtual } from "@/lib/sessao";

export const dynamic = "force-dynamic";
export const metadata = { title: "Comprar acesso · Forja de Agentes" };

export default async function PaginaComprar({ searchParams }: { searchParams: Promise<{ plano?: string }> }) {
  const { plano } = await searchParams;
  if (!ehPlano(plano)) redirect("/");
  const eu = await usuarioAtual();
  return <Comprar plano={plano} email={eu?.email ?? null} ativa={vendaAtiva()} />;
}
