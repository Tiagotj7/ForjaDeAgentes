"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import Instalador from "@/components/Instalador";
import { info, textos, type Perfil } from "@/lib/perfis";
import { gerarScript, ID_MODELO, lerIds, lerToken, linhaAgente } from "@/lib/script";

const perfis = Object.keys(textos) as Perfil[];

export default function Forja({ instalador = false, terminal = true }: { instalador?: boolean; terminal?: boolean }) {
  const [nome, setNome] = useState("Nova");
  const [perfil, setPerfil] = useState<Perfil>("Assistente pessoal");
  const [regras, setRegras] = useState<Record<Perfil, string>>({ ...textos });
  // nome, função e regras já aplicados no script (o botão do passo 1 atualiza isto)
  const [ap, setAp] = useState({ nome: "Nova", perfil: "Assistente pessoal" as Perfil, regras: textos["Assistente pessoal"] as string });
  const [uid, setUid] = useState("");
  const [aplicado, setAplicado] = useState<string | null>(null);
  const [erroId, setErroId] = useState("");
  const [tk, setTk] = useState("");
  const [tkAplicado, setTkAplicado] = useState<string | null>(null);
  const [erroTk, setErroTk] = useState("");
  const [verTk, setVerTk] = useState(false);
  const [aviso, setAviso] = useState("");
  const [script, setScript] = useState("");
  const area = useRef<HTMLTextAreaElement>(null);
  const bloco = useRef<HTMLPreElement>(null);

  const nm = nome.trim() || "Agente";
  const ids = lerIds(uid);
  const pendente = !!aplicado && ids !== aplicado; // ID mudou depois de aplicar
  const pendenteAlma = nome.trim() !== ap.nome.trim() || perfil !== ap.perfil || regras[perfil] !== ap.regras;
  const tkLido = lerToken(tk);
  // token digitado mas ainda não aplicado (ou alterado depois de aplicar)
  const pendenteTk = tkAplicado ? tkLido !== tkAplicado : tk.trim() !== "";

  // gerado no navegador (usa btoa); só usa o ID depois de clicar em "Aplicar ID"
  useEffect(() => {
    setScript(gerarScript(ap.nome, ap.regras, aplicado, tkAplicado, ap.perfil));
    setAviso("");
  }, [ap, aplicado, tkAplicado]);

  function aplicarAlma() {
    setAp({ nome, perfil, regras: regras[perfil] });
  }

  function aplicarId() {
    if (!ids) {
      setAplicado(null);
      setErroId("ID inválido. Use só números (de 5 a 15 dígitos). Para mais de um, separe com vírgula.");
      return;
    }
    setErroId("");
    setAplicado(ids);
  }

  function aplicarToken() {
    if (!tk.trim()) {
      setTkAplicado(null);
      setErroTk("");
      return;
    }
    if (!tkLido) {
      setTkAplicado(null);
      setErroTk("Token inválido. Copie inteiro do @BotFather, no formato 123456789:AAH...");
      return;
    }
    setErroTk("");
    setTkAplicado(tkLido);
  }

  // destaca o ID e o token dentro da linha ID_TELEGRAM do script
  const linhas = script.split("\n");
  const alvo = `ID_TELEGRAM='${aplicado ?? ID_MODELO}'`;
  const alvoAlma = linhaAgente(ap.nome, ap.perfil);
  const alvoTk = `TOKEN_BOT='${tkAplicado ?? ""}'`;

  const ajustar = useCallback(() => {
    const t = area.current;
    if (!t) return;
    t.style.height = "auto";
    t.style.height = `${t.scrollHeight + 2}px`;
  }, []);

  useLayoutEffect(ajustar, [ajustar, regras, perfil]);

  useEffect(() => {
    window.addEventListener("resize", ajustar);
    document.fonts.ready.then(ajustar);
    return () => window.removeEventListener("resize", ajustar);
  }, [ajustar]);

  async function copiar() {
    try {
      await navigator.clipboard.writeText(script);
      setAviso("Copiado. Agora cole no terminal da VPS.");
    } catch {
      if (bloco.current) getSelection()?.selectAllChildren(bloco.current);
      setAviso("Selecionei o script. Aperte Ctrl+C para copiar.");
    }
  }

  return (
    <>
      <div className="hero" id="inicio">
        <div>
          <h1>
            Seu agente <span>Hermes</span>, pronto para conversar
          </h1>
          <p className="sub">Defina a personalidade, conecte o Telegram e instale na sua VPS com um único script.</p>
          <ul className="selos">
            <li>{instalador ? "Instalador automático: a senha da VPS passa pelo servidor do site, só durante a instalação" : "O gerador roda no seu navegador: o que você digita nele não é enviado ao site"}</li>
            {terminal && <li>{instalador ? "Pelo terminal, o token fica só no seu navegador" : "Token opcional no site (fica só no seu navegador)"}</li>}
            <li>Instala direto no root</li>
          </ul>
        </div>
        <div className="chat" aria-label="Exemplo de conversa">
          <div className="quem">
            <div id="avatar">{[...nm][0].toUpperCase()}</div>
            <div>
              <b>{nm}</b>
              <br />
              <small>{perfil}</small>
            </div>
          </div>
          <p className="msg eu">Oi! O que você faz?</p>
          <p className="msg ele">{`Sou ${nm}. ${info[perfil][1]}`}</p>
          <small>Exemplo ilustrativo. A resposta real depende do modelo.</small>
        </div>
      </div>

      <div className="grid">
        <div className="col">
          <section className="card">
            <h2>
              <span className="n">1</span> Quem é o agente
            </h2>
            <label>
              Nome
              <input id="nome" value={nome} maxLength={40} onChange={(e) => setNome(e.target.value)} />
            </label>
            <div className="rot">
              Perfil
              <div className="chips" role="group" aria-label="Perfil">
                {perfis.map((p) => (
                  <button key={p} type="button" aria-pressed={p === perfil} onClick={() => setPerfil(p)}>
                    {p}
                    <small>{info[p][0]}</small>
                  </button>
                ))}
              </div>
            </div>
            <label>
              Personalidade e regras
              <textarea
                id="alma"
                ref={area}
                value={regras[perfil]}
                onChange={(e) => setRegras({ ...regras, [perfil]: e.target.value })}
              />
            </label>
            <button type="button" className="main" id="aplicar-alma" disabled={!pendenteAlma} onClick={aplicarAlma}>
              {pendenteAlma ? "Aplicar nome e função no script" : "✓ Nome e função aplicados no script"}
            </button>
            <small className={pendenteAlma ? "erro" : "ok"} role="status">
              {pendenteAlma
                ? "Você mudou o nome, a função ou as regras. Clique no botão para atualizar o código."
                : `Aplicado: ${ap.nome.trim() || "Agente"} · ${ap.perfil}. Veja a linha destacada no passo 3.`}
            </small>
          </section>

          <section className="card">
            <h2>
              <span className="n">2</span> Telegram
            </h2>
            <ol>
              <li>
                Abra o <a href="https://t.me/BotFather">@BotFather</a>, envie <code>/newbot</code> e copie o token da
                API HTTP.
              </li>
              <li>
                Abra o <a href="https://t.me/userinfobot">@userinfobot</a> e copie o número do seu ID.
              </li>
            </ol>
            <label htmlFor="uid">Seu ID do Telegram</label>
            <div className="linha-id">
              <input
                id="uid"
                inputMode="numeric"
                placeholder="123456789"
                value={uid}
                aria-invalid={!!erroId}
                onChange={(e) => {
                  setUid(e.target.value);
                  setErroId("");
                }}
                onKeyDown={(e) => e.key === "Enter" && aplicarId()}
              />
              <button type="button" className="main" id="aplicar" onClick={aplicarId}>
                Aplicar ID no script
              </button>
            </div>
            {erroId ? (
              <small className="erro" role="alert">
                {erroId}
              </small>
            ) : aplicado && !pendente ? (
              <small className="ok" role="status">
                ✓ ID {aplicado} aplicado no script. Veja a linha destacada no passo 3.
              </small>
            ) : pendente ? (
              <small className="erro" role="status">
                O ID mudou. Clique em “Aplicar ID no script” para atualizar o código.
              </small>
            ) : (
              <small>Só os IDs listados falam com o bot. Para mais de um, separe com vírgula.</small>
            )}
            <label htmlFor="tk">Token do bot (API HTTP) — opcional</label>
            <div className="linha-id">
              <input
                id="tk"
                type={verTk ? "text" : "password"}
                autoComplete="off"
                spellCheck={false}
                placeholder="123456789:AAH..."
                value={tk}
                aria-invalid={!!erroTk}
                onChange={(e) => {
                  setTk(e.target.value);
                  setErroTk("");
                }}
                onKeyDown={(e) => e.key === "Enter" && aplicarToken()}
              />
              <button type="button" id="ver-token" onClick={() => setVerTk(!verTk)} aria-pressed={verTk}>
                {verTk ? "Ocultar" : "Mostrar"}
              </button>
              <button type="button" className="main" id="aplicar-token" onClick={aplicarToken}>
                Aplicar token no script
              </button>
            </div>
            {erroTk ? (
              <small className="erro" role="alert">
                {erroTk}
              </small>
            ) : tkAplicado && !pendenteTk ? (
              <small className="ok" role="status">
                ✓ Token aplicado no script. O script não vai pedir o token na VPS.
              </small>
            ) : pendenteTk ? (
              <small className="erro" role="status">
                Clique em “Aplicar token no script” para atualizar o código.
              </small>
            ) : (
              <small>
                {instalador
                  ? "No modo por terminal, o token fica só no seu navegador. No instalador automático, ele é enviado ao servidor do site para instalar. "
                  : "O token fica só no seu navegador e não é enviado a nenhum servidor. "}
                Se deixar em branco, o script pede o token na VPS.
              </small>
            )}
          </section>
        </div>

        <div className="col">
          {instalador && (
            <Instalador
              nome={ap.nome}
              regras={ap.regras}
              ids={aplicado}
              token={tkAplicado}
              pronto={!!aplicado && !!tkAplicado && !pendente && !pendenteTk && !pendenteAlma}
            />
          )}
          {terminal && (
          <section className="card">
            <h2>
              <span className="n">↳</span> Ou instale pelo terminal
            </h2>
            <p id="status" role="status" aria-live="polite">
              {aviso ||
                (pendenteAlma
                  ? "Clique em “Aplicar nome e função no script” no passo 1."
                  : aplicado && !pendente && !pendenteTk
                  ? tkAplicado
                    ? "Script pronto, com o seu ID e o token."
                    : "Script pronto, com o seu ID. O token será pedido na VPS."
                  : "Digite seu ID do Telegram no passo 2 e clique em “Aplicar ID no script”.")}
            </p>
            <button type="button" className="main" id="copiar" disabled={!aplicado || pendente || pendenteTk || pendenteAlma} onClick={copiar}>
              Copiar script de instalação
            </button>
            <ol>
              <li>
                Use uma VPS nova com Ubuntu ou Debian. No seu terminal: <code>ssh root@IP_DA_VPS</code>
              </li>
              <li>Cole o script copiado e aperte Enter. Em uma VPS Ubuntu nova, ele antes prepara as ferramentas base (leva vários minutos). Depois instala tudo no root, sem criar outro usuário.</li>
              <li>Se não aplicou o token no site, cole o token do bot quando for pedido (ele não aparece na tela).</li>
              <li>
                No menu de modelos, escolha o provedor. Para usar sua conta ChatGPT, escolha{" "}
                <code>ChatGPT or Codex Subscription</code>, abra o link e digite o código.
              </li>
              <li>Mande um “oi” para o seu bot.</li>
            </ol>
            <div className="term">
              <div className="barra">
                <i />
                <i />
                <i />
                <span>criar-agente.sh</span>
              </div>
              <pre id="script" ref={bloco} tabIndex={0} aria-label="Script gerado">
                {linhas.map((l, i) => (
                  <span key={i}>
                    {l === alvoAlma || (l === alvo && aplicado) || (l === alvoTk && tkAplicado) ? <mark>{l}</mark> : l}
                    {i < linhas.length - 1 ? "\n" : ""}
                  </span>
                ))}
              </pre>
            </div>
          </section>
          )}

          <section className="card">
            <h2>Se o bot não responder</h2>
            <p>Na VPS, como root:</p>
            <div className="term">
              <pre>{"systemctl status hermes-gateway --no-pager\njournalctl -u hermes-gateway -n 50 --no-pager"}</pre>
            </div>
            <p>Para ver o erro ao vivo, pare o serviço e rode em primeiro plano (mande um “oi” ao bot):</p>
            <div className="term">
              <pre>{"systemctl stop hermes-gateway\nhermes gateway run"}</pre>
            </div>
          </section>
        </div>
      </div>
    </>
  );
}
