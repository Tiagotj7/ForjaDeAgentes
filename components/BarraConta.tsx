"use client";
import Link from "next/link";
import { type FormEvent, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";

type Props = { nome: string; email: string; admin: boolean; pagina: "inicio" | "admin" };

export default function BarraConta({ nome, email, admin, pagina }: Props) {
  const router = useRouter();
  const [aberto, setAberto] = useState(false);
  const [novoNome, setNovoNome] = useState(nome);
  const [erroNome, setErroNome] = useState("");
  const [okNome, setOkNome] = useState("");
  const [salvandoNome, setSalvandoNome] = useState(false);
  const [atual, setAtual] = useState("");
  const [nova, setNova] = useState("");
  const [conf, setConf] = useState("");
  const [ver, setVer] = useState(false);
  const [erro, setErro] = useState("");
  const [ok, setOk] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const raiz = useRef<HTMLDivElement>(null);
  const botao = useRef<HTMLButtonElement>(null);
  const painel = useRef<HTMLDivElement>(null);
  const inicial = (nome.trim()[0] || "?").toUpperCase();

  function limpar() {
    setAtual("");
    setNova("");
    setConf("");
    setVer(false);
    setErro("");
    setOk("");
  }

  function fechar(devolverFoco = false) {
    setAberto(false);
    limpar();
    if (devolverFoco) botao.current?.focus();
  }

  useEffect(() => {
    if (!aberto) return;
    painel.current?.focus();
    const fora = (e: MouseEvent) => {
      if (!raiz.current?.contains(e.target as Node)) fechar();
    };
    const tecla = (e: KeyboardEvent) => {
      if (e.key === "Escape") fechar(true);
    };
    document.addEventListener("mousedown", fora);
    document.addEventListener("keydown", tecla);
    return () => {
      document.removeEventListener("mousedown", fora);
      document.removeEventListener("keydown", tecla);
    };
  }, [aberto]);

  async function alterarNome(e: FormEvent) {
    e.preventDefault();
    setErroNome("");
    setOkNome("");
    const limpo = novoNome.trim();
    if (!limpo || limpo.length > 60) return setErroNome("O nome deve ter de 1 a 60 caracteres.");
    setSalvandoNome(true);
    try {
      const { error } = await authClient.updateUser({ name: limpo });
      if (error) {
        setErroNome(error.status === 429 ? "Muitas tentativas. Espere um pouco e tente de novo." : error.message || "Não foi possível alterar o nome.");
        return;
      }
      setNovoNome(limpo);
      setOkNome("Nome alterado.");
      router.refresh(); // atualiza o nome no topo
    } catch {
      setErroNome("Falha de rede. Tente de novo.");
    } finally {
      setSalvandoNome(false);
    }
  }

  async function alterar(e: FormEvent) {
    e.preventDefault();
    setErro("");
    setOk("");
    if (nova.length < 10 || nova.length > 72) return setErro("A nova senha deve ter de 10 a 72 caracteres.");
    if (nova !== conf) return setErro("A confirmação não confere com a nova senha.");
    if (nova === atual) return setErro("A nova senha precisa ser diferente da atual.");
    setOcupado(true);
    try {
      const { error } = await authClient.changePassword({
        currentPassword: atual,
        newPassword: nova,
        revokeOtherSessions: true, // desconecta os outros dispositivos
      });
      if (error) {
        setErro(
          error.code === "INVALID_PASSWORD"
            ? "Senha atual incorreta."
            : error.status === 429
              ? "Muitas tentativas. Espere um pouco e tente de novo."
              : error.message || "Não foi possível alterar a senha.",
        );
        return;
      }
      limpar();
      setOk("Senha alterada. Seus outros dispositivos foram desconectados.");
    } catch {
      setErro("Falha de rede. Tente de novo.");
    } finally {
      setOcupado(false);
    }
  }

  async function sair() {
    await authClient.signOut().catch(() => {});
    router.replace("/login");
    router.refresh();
  }

  const tipo = ver ? "text" : "password";

  return (
    <div className="conta" ref={raiz}>
      {pagina === "inicio" && admin && (
        <Link href="/admin" className="nav-btn" aria-label="Gerenciar usuários" title="Gerenciar usuários">
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
            <circle cx="9" cy="7" r="4" />
            <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
            <path d="M16 3.13a4 4 0 0 1 0 7.75" />
          </svg>
          <span>Usuários</span>
        </Link>
      )}
      {pagina === "admin" && (
        <Link href="/" className="nav-btn" aria-label="Voltar ao gerador" title="Voltar ao gerador">
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="m12 19-7-7 7-7" />
            <path d="M19 12H5" />
          </svg>
          <span>Gerador</span>
        </Link>
      )}
      <button
        ref={botao}
        type="button"
        className="perfil-btn"
        aria-haspopup="dialog"
        aria-expanded={aberto}
        aria-controls="painel-perfil"
        onClick={() => {
          if (aberto) return fechar();
          setNovoNome(nome);
          setErroNome("");
          setOkNome("");
          setAberto(true);
        }}
      >
        <span className="avatar-mini" aria-hidden="true">{inicial}</span>
        <span className="conta-nome">{nome}</span>
        <span className="seta" aria-hidden="true">▾</span>
      </button>

      {aberto && (
        <div id="painel-perfil" className="perfil" role="dialog" aria-label="Meu perfil" tabIndex={-1} ref={painel}>
          <div className="perfil-id">
            <span className="avatar-mini grande" aria-hidden="true">{inicial}</span>
            <div>
              <b>{nome}</b>
              <small>{email}</small>
              <small>{admin ? "Administrador" : "Usuário"}</small>
            </div>
          </div>

          <form onSubmit={alterarNome} className="col" noValidate>
            <h3>Alterar nome de usuário</h3>
            <label>
              Nome
              <input type="text" autoComplete="name" value={novoNome} onChange={(e) => setNovoNome(e.target.value)} maxLength={60} required />
            </label>
            {erroNome && <small className="erro" role="alert">{erroNome}</small>}
            {okNome && <small className="ok" role="status">{okNome}</small>}
            <button className="main" disabled={salvandoNome || !novoNome.trim() || novoNome.trim() === nome}>{salvandoNome ? "Salvando…" : "Salvar nome"}</button>
          </form>

          <form onSubmit={alterar} className="col" noValidate>
            <h3>Alterar senha</h3>
            <label>
              Senha atual
              <input type={tipo} autoComplete="current-password" value={atual} onChange={(e) => setAtual(e.target.value)} required />
            </label>
            <label>
              Nova senha <small>de 10 a 72 caracteres</small>
              <input type={tipo} autoComplete="new-password" value={nova} onChange={(e) => setNova(e.target.value)} minLength={10} maxLength={72} required />
            </label>
            <label>
              Confirmar nova senha
              <input type={tipo} autoComplete="new-password" value={conf} onChange={(e) => setConf(e.target.value)} maxLength={72} required />
            </label>
            <label className="aceite">
              <input type="checkbox" checked={ver} onChange={(e) => setVer(e.target.checked)} /> Mostrar senhas
            </label>
            {erro && <small className="erro" role="alert">{erro}</small>}
            {ok && <small className="ok" role="status">{ok}</small>}
            <button className="main" disabled={ocupado || !atual || !nova || !conf}>{ocupado ? "Salvando…" : "Salvar nova senha"}</button>
          </form>

          <button type="button" className="sair" onClick={sair}>Sair da conta</button>
        </div>
      )}
    </div>
  );
}
