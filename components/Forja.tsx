"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { info, textos, type Perfil } from "@/lib/perfis";
import { gerarScript, ID_MODELO, lerIds } from "@/lib/script";

const perfis = Object.keys(textos) as Perfil[];

export default function Forja() {
  const [nome, setNome] = useState("Nova");
  const [perfil, setPerfil] = useState<Perfil>("Assistente pessoal");
  const [regras, setRegras] = useState<Record<Perfil, string>>({ ...textos });
  const [uid, setUid] = useState("");
  const [aplicado, setAplicado] = useState<string | null>(null);
  const [erroId, setErroId] = useState("");
  const [aviso, setAviso] = useState("");
  const [script, setScript] = useState("");
  const area = useRef<HTMLTextAreaElement>(null);
  const bloco = useRef<HTMLPreElement>(null);

  const nm = nome.trim() || "Agente";
  const ids = lerIds(uid);
  const pendente = !!aplicado && ids !== aplicado; // ID mudou depois de aplicar

  // gerado no navegador (usa btoa); só usa o ID depois de clicar em "Aplicar ID"
  useEffect(() => {
    setScript(gerarScript(nome, regras[perfil], aplicado));
    setAviso("");
  }, [nome, regras, perfil, aplicado]);

  function aplicarId() {
    if (!ids) {
      setAplicado(null);
      setErroId("ID inválido. Use só números (de 5 a 15 dígitos). Para mais de um, separe com vírgula.");
      return;
    }
    setErroId("");
    setAplicado(ids);
  }

  // destaca o ID dentro da linha ID_TELEGRAM do script
  const linhas = script.split("\n");
  const alvo = `ID_TELEGRAM='${aplicado ?? ID_MODELO}'`;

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
            <li>Sem senha do servidor no site</li>
            <li>Token digitado só na VPS</li>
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
          </section>

          <section className="card">
            <h2>
              <span className="n">2</span> Telegram
            </h2>
            <ol>
              <li>
                Abra o <a href="https://t.me/BotFather">@BotFather</a>, envie <code>/newbot</code> e guarde o token. O
                script vai pedir esse token no servidor.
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
          </section>
        </div>

        <div className="col">
          <section className="card">
            <h2>
              <span className="n">3</span> Instale na VPS
            </h2>
            <p id="status" role="status" aria-live="polite">
              {aviso ||
                (aplicado && !pendente
                  ? "Script pronto, com o seu ID."
                  : "Digite seu ID do Telegram no passo 2 e clique em “Aplicar ID no script”.")}
            </p>
            <button type="button" className="main" id="copiar" disabled={!aplicado || pendente} onClick={copiar}>
              Copiar script de instalação
            </button>
            <ol>
              <li>
                Use uma VPS nova com Ubuntu ou Debian. No seu terminal: <code>ssh root@IP_DA_VPS</code>
              </li>
              <li>Cole o script copiado e aperte Enter. Ele instala tudo no root, sem criar outro usuário.</li>
              <li>Cole o token do bot quando for pedido (ele não aparece na tela).</li>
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
                    {l === alvo && aplicado ? <mark>{l}</mark> : l}
                    {i < linhas.length - 1 ? "\n" : ""}
                  </span>
                ))}
              </pre>
            </div>
          </section>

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
