"use client";

import { useEffect, useRef, useState } from "react";
import { MODELO_PADRAO } from "@/lib/script";

type Estado = { etapa: number; total: number; texto: string; login: { url: string; codigo: string } | null; fim: boolean; erro: string };
type Props = { nome: string; regras: string; ids: string | null; token: string | null; pronto: boolean };

export default function Instalador({ nome, regras, ids, token, pronto }: Props) {
  const [ip, setIp] = useState("");
  const [senha, setSenha] = useState("");
  const [chave, setChave] = useState("");
  const [modelo, setModelo] = useState("");
  const [impressao, setImpressao] = useState("");
  const [vista, setVista] = useState("");
  const [aceito, setAceito] = useState(false);
  const [fase, setFase] = useState<"form" | "rodando" | "fim" | "erro">("form");
  const [erro, setErro] = useState("");
  const [est, setEst] = useState<Estado | null>(null);
  const vivo = useRef(false);

  useEffect(() => () => { vivo.current = false; }, []);

  async function acompanhar(ipv: string, sv: string, fp: string) {
    let falhas = 0;
    while (vivo.current) {
      await new Promise((r) => setTimeout(r, 4000));
      if (!vivo.current) return;
      try {
        const r = await fetch("/api/estado", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ip: ipv, senha: sv, impressao: fp }) });
        const d = await r.json();
        if (!d.ok) throw new Error("offline");
        falhas = 0;
        setEst(d);
        if (d.fim) { setFase("fim"); return; }
        if (d.erro) { setErro(d.erro); setFase("erro"); return; }
      } catch {
        // a VPS pode reiniciar conexões durante a instalação: tenta de novo
        if (++falhas >= 45) { setErro("Perdi a conexão com a VPS. Confira se ela está ligada e tente de novo."); setFase("erro"); return; }
      }
    }
  }

  async function instalar() {
    setErro("");
    try {
      const r = await fetch("/api/instalar", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ip, senha, nome, regras, ids, token, chave, modelo, impressao }) });
      const d = await r.json();
      if (!d.ok) return setErro(d.erro || "Não foi possível iniciar a instalação.");
      vivo.current = true;
      const sv = senha;
      setVista(d.impressao);
      // tira a senha e a chave dos campos agora; a senha segue só na memória do acompanhamento
      setSenha("");
      setChave("");
      setEst({ etapa: 0, total: 6, texto: "Iniciando", login: null, fim: false, erro: "" });
      setFase("rodando");
      acompanhar(ip.trim(), sv, d.impressao);
    } catch {
      setErro("Falha de rede. Tente de novo.");
    }
  }

  const pct = est ? Math.round((Math.max(est.etapa - (est.fim ? 0 : 1), 0) / est.total) * 100) : 0;

  return (
    <section className="card">
      <h2>
        <span className="n">3</span> Instalar sem terminal
      </h2>

      {fase === "form" && (
        <>
          <div className="aviso" role="note">
            <b>Antes de usar:</b> para instalar sem terminal, o servidor deste site recebe a senha do root, o token do bot e a chave
            (se informar), só durante a instalação, e não os guarda. Mesmo assim, quem opera o site tecnicamente conseguiria
            vê-los. Use uma <b>VPS nova</b> e <b>troque a senha</b> depois. Se preferir não confiar, use o modo por terminal abaixo.
          </div>
          <label>
            IP da VPS
            <input id="ip" inputMode="decimal" placeholder="203.0.113.10" value={ip} onChange={(e) => setIp(e.target.value)} />
          </label>
          <label>
            Senha do root
            <input id="senha" type="password" autoComplete="off" value={senha} onChange={(e) => setSenha(e.target.value)} />
            <small>Usada só durante a instalação, sem ser salva. Troque a senha da VPS depois.</small>
          </label>
          <label>
            Impressão digital do servidor — opcional, recomendado
            <input id="impressao" placeholder="SHA256:..." value={impressao} onChange={(e) => setImpressao(e.target.value.trim())} />
            <small>Copie do painel da sua VPS (ou rode ssh-keygen -lf /etc/ssh/ssh_host_ed25519_key.pub no console). Se não conferir, a instalação é cancelada, o que protege contra interceptação da senha.</small>
          </label>
          <label>
            Chave da API da OpenAI — opcional
            <input id="chave" type="password" autoComplete="off" placeholder="sk-..." value={chave} onChange={(e) => setChave(e.target.value)} />
            <small>Se deixar em branco, você entra com a conta ChatGPT por um código no navegador.</small>
          </label>
          <label>
            Modelo — opcional
            <input id="modelo" placeholder={`deixe em branco para usar ${MODELO_PADRAO}`} value={modelo} onChange={(e) => setModelo(e.target.value)} />
            <small>Padrão: {MODELO_PADRAO} (exige um plano ChatGPT com acesso ao Codex). O raciocínio fica em nível médio (medium).</small>
          </label>
          <label className="aceite">
            <input type="checkbox" checked={aceito} onChange={(e) => setAceito(e.target.checked)} /> Entendo que o servidor do site recebe estes dados durante a instalação.
          </label>
          {erro && <small className="erro" role="alert">{erro}</small>}
          <button type="button" className="main" id="instalar" disabled={!pronto || !ip.trim() || !senha || !aceito} onClick={instalar}>
            Instalar na VPS
          </button>
          {!pronto && <small>Antes, aplique no site o nome e a função, o ID e o token do Telegram.</small>}
        </>
      )}

      {fase !== "form" && est && (
        <>
          <progress value={fase === "fim" ? 100 : pct} max={100} aria-label="Andamento da instalação" />
          <p id="status" role="status" aria-live="polite">
            {fase === "fim" ? "Pronto!" : fase === "erro" ? "Algo deu errado." : `Etapa ${Math.max(est.etapa, 1)} de ${est.total}: ${est.texto}…`}
          </p>
          {vista && <small>Servidor identificado como <code>{vista}</code>. Se quiser, confira no painel da VPS.</small>}
          {est.login && fase === "rodando" && (
            <div className="login">
              <b>Entre na OpenAI para liberar a IA</b>
              <ol>
                <li>Abra <a href={est.login.url} target="_blank" rel="noreferrer">{est.login.url}</a></li>
                <li>Digite o código: <code className="codigo">{est.login.codigo}</code></li>
                <li>Confirme no navegador. A instalação continua sozinha.</li>
              </ol>
            </div>
          )}
          {fase === "fim" && <p className="ok-grande">Mande um “oi” para o seu bot no Telegram.</p>}
          {fase === "erro" && (
            <>
              <small className="erro" role="alert">{erro}</small>
              <button type="button" className="main" onClick={() => { setFase("form"); setEst(null); setVista(""); }}>Tentar de novo</button>
            </>
          )}
        </>
      )}
    </section>
  );
}
