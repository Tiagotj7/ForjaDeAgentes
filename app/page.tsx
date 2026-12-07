import Image from "next/image";
import Forja from "@/components/Forja";
import Suporte from "@/components/Suporte";
import { instaladorAtivo } from "@/lib/seguranca";

export const dynamic = "force-dynamic"; // lê INSTALADOR_ATIVO a cada requisição

export default function Pagina() {
  return (
    <main className="wrap">
      <header>
        <a className="marca" href="#inicio" aria-label="Forja de Agentes, início">
          <Image src="/logo.png" alt="Forja de Agentes" width={600} height={200} priority />
        </a>
        <small>GUIA NÃO OFICIAL DO HERMES</small>
      </header>
      <Forja instalador={instaladorAtivo()} />
      <footer>
        Hermes Agent é um projeto da Nous Research.{" "}
        <a href="https://hermes-agent.nousresearch.com/docs/">Documentação oficial</a>
      </footer>
      <Suporte />
    </main>
  );
}
