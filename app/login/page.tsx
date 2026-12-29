import Image from "next/image";
import { redirect } from "next/navigation";
import LoginForm from "@/components/LoginForm";
import { usuarioAtual } from "@/lib/sessao";

export const dynamic = "force-dynamic";
export const metadata = { title: "Entrar · Forja de Agentes" };

export default async function PaginaLogin() {
  if (await usuarioAtual()) redirect("/");
  return (
    <main className="entrar">
      <div className="caixa">
        <Image src="/logo.png" alt="Forja de Agentes" width={600} height={200} priority />
        <section className="card">
          <h1>Entrar</h1>
          <LoginForm />
          <small>O acesso é liberado pelo administrador. Não há cadastro público.</small>
        </section>
      </div>
    </main>
  );
}
