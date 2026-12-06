"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { info, textos, type Perfil } from "@/lib/perfis";
import { gerarScript, lerIds } from "@/lib/script";

const perfis = Object.keys(textos) as Perfil[];

export default function Forja() {
  const [nome, setNome] = useState("Nova");
  const [perfil, setPerfil] = useState<Perfil>("Assistente pessoal");
  const [regras, setRegras] = useState<Record<Perfil, string>>({ ...textos });
  const [uid, setUid] = useState("");
  const [aviso, setAviso] = useState("");
  const [script, setScript] = useState("");
  const area = useRef<HTMLTextAreaElement>(null);
  const bloco = useRef<HTMLPreElement>(null);

  const nm = nome.trim() || "Agente";
  const ids = lerIds(uid);

  // gerado no navegador (usa btoa); também limpa o aviso de "copiado"
  useEffect(() => {
    setScript(gerarScript(nome, regras[perfil], ids));
    setAviso("");
  }, [nome, regras, perfil, ids]);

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
            <li>Roda sem root</li>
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
            <label>
              Seu ID do Telegram
              <input id="uid" inputMode="numeric" placeholder="123456789" value={uid} onChange={(e) => setUid(e.target.value)} />
              <small>Só os IDs listados falam com o bot. Para mais de um, separe com vírgula.</small>
            </label>
          </section>
        </div>

        <div className="col">
          <section className="card">
            <h2>
              <span className="n">3</span> Instale na VPS
            </h2>
            <p id="status" role="status" aria-live="polite">
              {aviso || (ids ? "Script pronto." : "Preencha seu ID do Telegram (só números) para liberar o script.")}
            </p>
            <button type="button" className="main" id="copiar" disabled={!ids} onClick={copiar}>
              Copiar script de instalação
            </button>
            <ol>
              <li>
                Use uma VPS nova com Ubuntu ou Debian. No seu terminal: <code>ssh root@IP_DA_VPS</code>
              </li>
              <li>Cole o script copiado e aperte Enter.</li>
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
                {script}
              </pre>
            </div>
          </section>

          <section className="card">
            <h2>Se o bot não responder</h2>
            <p>Na VPS, como root:</p>
            <div className="term">
              <pre>{"journalctl -u hermes-gateway -n 50\nsystemctl status hermes-gateway"}</pre>
            </div>
          </section>
        </div>
      </div>
    </>
  );
}
