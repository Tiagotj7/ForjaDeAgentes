"use client";
import { type FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";

export default function LoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState("");
  const [enviando, setEnviando] = useState(false);

  async function entrar(e: FormEvent) {
    e.preventDefault();
    setErro("");
    setEnviando(true);
    try {
      const { error } = await authClient.signIn.email({ email: email.trim().toLowerCase(), password: senha });
      if (error) {
        setErro(error.status === 429 ? "Muitas tentativas. Espere um pouco e tente de novo." : "E-mail ou senha incorretos.");
        return;
      }
      router.replace("/");
      router.refresh();
    } catch {
      setErro("Falha de rede. Tente de novo.");
    } finally {
      setEnviando(false);
    }
  }

  return (
    <form onSubmit={entrar} className="col" noValidate>
      <label>
        E-mail
        <input type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} required autoFocus />
      </label>
      <label>
        Senha
        <input type="password" autoComplete="current-password" value={senha} onChange={(e) => setSenha(e.target.value)} required />
      </label>
      {erro && <small className="erro" role="alert">{erro}</small>}
      <button className="main" disabled={enviando || !email || !senha}>{enviando ? "Entrando…" : "Entrar"}</button>
    </form>
  );
}
