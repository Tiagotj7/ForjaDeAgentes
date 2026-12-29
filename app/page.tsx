import Image from "next/image";
import BarraConta from "@/components/BarraConta";
import Forja from "@/components/Forja";
import Planos from "@/components/Planos";
import Landing from "@/components/Landing";
import Suporte from "@/components/Suporte";
import { situacao } from "@/lib/acesso";
import { instaladorAtivo } from "@/lib/seguranca";
import { usuarioAtual } from "@/lib/sessao";

export const dynamic = "force-dynamic"; // lê INSTALADOR_ATIVO a cada requisição

export default async function Pagina() {
  const eu = await usuarioAtual();
  if (!eu) return <Landing />; // visitante vê a apresentação; logado vê o gerador
  const s = eu.admin ? null : await situacao(eu.id);
  const liberado = !s || s.ativo;
  return (
    <main className="wrap">
      <header>
        <a className="marca" href="#inicio" aria-label="Forja de Agentes, início">
          <Image src="/logo.png" alt="Forja de Agentes" width={600} height={200} priority />
        </a>
        <BarraConta nome={eu.nome} email={eu.email} admin={eu.admin} pagina="inicio" />
      </header>
      {s?.ativo && (
        <p style={{ marginTop: 16 }}>
          <small>
            Plano {s.plano} · válido até {s.acessoAte!.toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" })} ·{" "}
            {s.instalacoes} instalação(ões) disponível(is)
            {" "}· Comprar mais: <a href="/comprar?plano=avulso">Avulso</a>, <a href="/comprar?plano=essencial">Essencial</a> ou{" "}
            <a href="/comprar?plano=profissional">Profissional</a>
          </small>
        </p>
      )}
      {liberado ? (
        // o modo por terminal não dá para contar, então fica só para o administrador
        <Forja instalador={instaladorAtivo()} terminal={eu.admin} />
      ) : (
        <div className="lp">
          <h2>{s?.acessoAte ? "Seu acesso venceu" : "Escolha um plano para liberar o acesso"}</h2>
          <Planos />
        </div>
      )}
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
      {liberado && <Suporte />}
    </main>
  );
}
