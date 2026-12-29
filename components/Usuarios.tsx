"use client";
import { type FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";
import { PLANOS } from "@/lib/planos";

export type UsuarioLinha = { id: string; nome: string; email: string; admin: boolean; criadoEm: string; acesso: string };

export default function Usuarios({ usuarios, meuId }: { usuarios: UsuarioLinha[]; meuId: string }) {
  const router = useRouter();
  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [papel, setPapel] = useState<"user" | "admin">("user");
  const [erro, setErro] = useState("");
  const [ok, setOk] = useState("");
  const [ocupado, setOcupado] = useState(false);

  async function criar(e: FormEvent) {
    e.preventDefault();
    setErro("");
    setOk("");
    setOcupado(true);
    try {
      const { error } = await authClient.admin.createUser({
        email: email.trim().toLowerCase(),
        password: senha,
        name: nome.trim(),
        role: papel,
      });
      if (error) return setErro(error.message || "Não foi possível criar o usuário (e-mail já cadastrado ou dados inválidos).");
      setOk(`Usuário ${email.trim().toLowerCase()} criado. Passe a senha a ele por um canal seguro.`);
      setNome("");
      setEmail("");
      setSenha("");
      setPapel("user");
      router.refresh();
    } catch {
      setErro("Falha de rede. Tente de novo.");
    } finally {
      setOcupado(false);
    }
  }

  async function liberar(u: UsuarioLinha, plano: string) {
    if (!plano || !window.confirm(`${plano === "bloquear" ? "Bloquear" : "Liberar plano " + plano + " para"} ${u.email}?`)) return;
    setErro("");
    setOk("");
    const r = await fetch("/api/admin/plano", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ userId: u.id, plano }) }).catch(() => null);
    if (!r?.ok) return setErro("Não foi possível alterar o plano.");
    setOk(`Acesso de ${u.email} atualizado.`);
    router.refresh();
  }

  async function remover(u: UsuarioLinha) {
    if (!window.confirm(`Remover ${u.nome} (${u.email})? Ele perde o acesso na hora.`)) return;
    setErro("");
    setOk("");
    try {
      const { error } = await authClient.admin.removeUser({ userId: u.id });
      if (error) return setErro(error.message || "Não foi possível remover.");
      setOk(`Usuário ${u.email} removido.`);
      router.refresh();
    } catch {
      setErro("Falha de rede. Tente de novo.");
    }
  }

  return (
    <div className="grid">
      <section className="card">
        <h2>Adicionar usuário</h2>
        <form onSubmit={criar} className="col" noValidate>
          <label>Nome<input value={nome} onChange={(e) => setNome(e.target.value)} maxLength={60} required /></label>
          <label>E-mail<input type="email" autoComplete="off" value={email} onChange={(e) => setEmail(e.target.value)} required /></label>
          <label>
            Senha inicial <small>de 10 a 72 caracteres</small>
            <input type="password" autoComplete="new-password" value={senha} onChange={(e) => setSenha(e.target.value)} minLength={10} maxLength={72} required />
          </label>
          <label>
            Perfil
            <select value={papel} onChange={(e) => setPapel(e.target.value as "user" | "admin")}>
              <option value="user">Usuário</option>
              <option value="admin">Administrador</option>
            </select>
          </label>
          {erro && <small className="erro" role="alert">{erro}</small>}
          {ok && <small className="ok" role="status">{ok}</small>}
          <button className="main" disabled={ocupado || !nome.trim() || !email || senha.length < 10}>{ocupado ? "Criando…" : "Criar usuário"}</button>
        </form>
      </section>

      <section className="card">
        <h2>Usuários <small>{usuarios.length}</small></h2>
        <div className="usuarios">
          {usuarios.map((u) => (
            <div className="usuario" key={u.id}>
              <div>
                <b>{u.nome}</b> {u.id === meuId && <small>(você)</small>}
                <br />
                <small>{u.email} · {u.admin ? "Administrador" : "Usuário"} · desde {u.criadoEm}</small>
                {!u.admin && (
                  <>
                    <br />
                    <small>Acesso: {u.acesso}</small>
                    <select value="" aria-label={`Plano de ${u.email}`} onChange={(e) => liberar(u, e.target.value)}>
                      <option value="">Liberar ou bloquear…</option>
                      {Object.entries(PLANOS).map(([id, p]) => <option key={id} value={id}>Liberar {p.nome}</option>)}
                      <option value="bloquear">Bloquear acesso</option>
                    </select>
                  </>
                )}
              </div>
              {u.id !== meuId && <button type="button" className="perigo" onClick={() => remover(u)}>Remover</button>}
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
