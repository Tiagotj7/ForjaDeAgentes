import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import BarraConta from "@/components/BarraConta";
import Usuarios from "@/components/Usuarios";
import { prisma } from "@/lib/prisma";
import { usuarioAtual } from "@/lib/sessao";

export const dynamic = "force-dynamic";
export const metadata = { title: "Usuários · Forja de Agentes" };

export default async function PaginaAdmin() {
  const eu = await usuarioAtual();
  if (!eu) redirect("/login");
  if (!eu.admin) redirect("/");

  const lista = await prisma.user.findMany({
    orderBy: { createdAt: "asc" },
    select: { id: true, name: true, email: true, role: true, createdAt: true, plano: true, acessoAte: true, instalacoesRestantes: true },
  });
  const usuarios = lista.map((u) => ({
    id: u.id,
    nome: u.name,
    email: u.email,
    admin: u.role === "admin",
    acesso:
      u.acessoAte && u.acessoAte > new Date()
        ? `${u.plano} até ${u.acessoAte.toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" })} · ${u.instalacoesRestantes} instalação(ões)`
        : "sem acesso",
    criadoEm: u.createdAt.toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" }),
  }));

  return (
    <main className="wrap">
      <header>
        <Link className="marca" href="/" aria-label="Forja de Agentes, início">
          <Image src="/logo.png" alt="Forja de Agentes" width={600} height={200} priority />
        </Link>
        <BarraConta nome={eu.nome} email={eu.email} admin pagina="admin" />
      </header>
      <div style={{ paddingBlock: 32 }}>
        <Usuarios usuarios={usuarios} meuId={eu.id} />
      </div>
    </main>
  );
}
