"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";

export default function BarraConta({ nome, admin, pagina }: { nome: string; admin: boolean; pagina: "inicio" | "admin" }) {
  const router = useRouter();

  async function sair() {
    await authClient.signOut().catch(() => {});
    router.replace("/login");
    router.refresh();
  }

  return (
    <div className="conta">
      <small className="conta-nome">{nome}</small>
      {pagina === "inicio" && admin && <Link href="/admin">Usuários</Link>}
      {pagina === "admin" && <Link href="/">Gerador</Link>}
      <button type="button" className="sair" onClick={sair}>Sair</button>
    </div>
  );
}
