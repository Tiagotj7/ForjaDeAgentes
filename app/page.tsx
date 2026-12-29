import Image from "next/image";
import BarraConta from "@/components/BarraConta";
import Forja from "@/components/Forja";
import Landing from "@/components/Landing";
import Suporte from "@/components/Suporte";
import { instaladorAtivo } from "@/lib/seguranca";
import { usuarioAtual } from "@/lib/sessao";

export const dynamic = "force-dynamic"; // lê INSTALADOR_ATIVO a cada requisição

export default async function Pagina() {
  const eu = await usuarioAtual();
  if (!eu) return <Landing />; // visitante vê a apresentação; logado vê o gerador
  return (
    <main className="wrap">
      <header>
        <a className="marca" href="#inicio" aria-label="Forja de Agentes, início">
          <Image src="/logo.png" alt="Forja de Agentes" width={600} height={200} priority />
        </a>
        <BarraConta nome={eu.nome} email={eu.email} admin={eu.admin} pagina="inicio" />
      </header>
      <Forja instalador={instaladorAtivo()} />
      <footer>
        <span>
          Hermes Agent é um projeto da Nous Research.{" "}
          <a href="https://hermes-agent.nousresearch.com/docs/">Documentação oficial</a>
        </span>
        <span>
          Desenvolvido por{" "}
          <a href="https://github.com/Tiagotj7" target="_blank" rel="noopener noreferrer">Tiagotj7</a>
        </span>
      </footer>
      <Suporte />
    </main>
  );
}
