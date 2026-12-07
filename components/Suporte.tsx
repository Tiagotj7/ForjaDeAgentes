"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import { ocultarSegredos } from "@/lib/segredos";

type Mensagem = { role: "user" | "assistant"; content: string };

export default function Suporte() {
  const [aberto, setAberto] = useState(false);
  const [mensagens, setMensagens] = useState<Mensagem[]>([]);
  const [texto, setTexto] = useState("");
  const [falha, setFalha] = useState("");
  const [enviando, setEnviando] = useState(false);
  const fim = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fim.current?.scrollIntoView({ block: "nearest" });
  }, [mensagens, enviando, falha, aberto]);

  async function enviar(e: FormEvent) {
    e.preventDefault();
    const pergunta = ocultarSegredos(texto.trim());
    if (!pergunta || enviando) return;
    const historico: Mensagem[] = [...mensagens, { role: "user", content: pergunta }];
    setMensagens(historico);
    setTexto("");
    setFalha("");
    setEnviando(true);
    try {
      const r = await fetch("/api/suporte", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mensagens: historico.slice(-8) }),
      });
      const dados = await r.json();
      if (!r.ok) throw new Error(dados.erro);
      setMensagens([...historico, { role: "assistant", content: dados.resposta }]);
    } catch (e) {
      // devolve a pergunta ao campo para a pessoa tentar de novo
      setMensagens(mensagens);
      setTexto(pergunta);
      setFalha(e instanceof Error && e.message ? e.message : "Sem conexão. Tente de novo.");
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div className="suporte" onKeyDown={(e) => e.key === "Escape" && setAberto(false)}>
      {aberto && (
        <div className="painel" role="dialog" aria-label="Suporte com IA">
          <div className="topo">
            <b>Suporte com IA</b>
            <button type="button" onClick={() => setAberto(false)} aria-label="Fechar suporte">
              ✕
            </button>
          </div>
          <div className="conversa" aria-live="polite">
            <p className="msg ele">Oi! Tire dúvidas sobre a instalação do seu agente.</p>
            {mensagens.map((m, i) => (
              <p key={i} className={m.role === "user" ? "msg eu" : "msg ele"}>
                {m.content}
              </p>
            ))}
            {enviando && <p className="msg ele">Pensando…</p>}
            {falha && <p className="falha">{falha}</p>}
            <div ref={fim} />
          </div>
          <form onSubmit={enviar}>
            <input
              autoFocus
              value={texto}
              maxLength={1000}
              onChange={(e) => setTexto(e.target.value)}
              placeholder="Sua dúvida"
              aria-label="Sua dúvida"
            />
            <button type="submit" className="main" disabled={enviando || !texto.trim()}>
              Enviar
            </button>
          </form>
          <small>A IA pode errar. Não envie senhas, tokens nem IPs (o site tenta apagá-los, mas não confie nisso). As mensagens são enviadas ao Google (Gemini) para gerar a resposta.</small>
        </div>
      )}
      <button type="button" className="main abrir" aria-expanded={aberto} onClick={() => setAberto(!aberto)}>
        Suporte com IA
      </button>
    </div>
  );
}
