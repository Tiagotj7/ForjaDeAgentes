"use client";
import { type FormEvent, useState } from "react";
import { authClient } from "@/lib/auth-client";
import { PLANOS, reais, type PlanoId } from "@/lib/planos";

export default function Comprar({ plano, email: logado, ativa }: { plano: PlanoId; email: string | null; ativa: boolean }) {
  const p = PLANOS[plano];
  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [temConta, setTemConta] = useState(!!logado);
  const [erro, setErro] = useState("");
  const [indo, setIndo] = useState(false);

  async function enviar(url: string, corpo: object) {
    const r = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(corpo) });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(d.erro || "Algo deu errado.");
    return d;
  }

  async function pagar(e: FormEvent) {
    e.preventDefault();
    setErro("");
    setIndo(true);
    try {
      if (!temConta) {
        await enviar("/api/conta", { nome, email, senha });
        const { error } = await authClient.signIn.email({ email: email.trim().toLowerCase(), password: senha });
        if (error) throw new Error("Conta criada, mas não consegui entrar. Use a tela de login.");
        setTemConta(true);
      }
      const { url } = await enviar("/api/pagamento", { plano });
      window.location.assign(url);
    } catch (err) {
      setErro(err instanceof Error ? err.message : "Falha de rede.");
      setIndo(false);
    }
  }

  return (
    <main className="entrar">
      <div className="caixa">
        <section className="card">
          <h1>Plano {p.nome}: {reais(p.centavos)}</h1>
          <p>Pagamento único. {p.instalacoes} instalação(ões), {p.dias} dias de acesso.</p>
          {!ativa ? (
            <p>As vendas estão desligadas no momento.</p>
          ) : (
            <form onSubmit={pagar} className="col">
              {!temConta && (
                <>
                  <label>Nome<input value={nome} onChange={(e) => setNome(e.target.value)} maxLength={60} required /></label>
                  <label>E-mail<input type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required /></label>
                  <label>Crie uma senha <small>de 10 a 72 caracteres</small>
                    <input type="password" autoComplete="new-password" value={senha} onChange={(e) => setSenha(e.target.value)} minLength={10} maxLength={72} required />
                  </label>
                </>
              )}
              {erro && <small className="erro" role="alert">{erro}</small>}
              <button className="main" disabled={indo}>{indo ? "Abrindo pagamento…" : "Pagar com Mercado Pago"}</button>
            </form>
          )}
          <small>{temConta ? "" : <>Já tem conta? <a href="/login">Entre</a> e escolha o plano.</>}</small>
          <a href="/">Voltar</a>
        </section>
      </div>
    </main>
  );
}
