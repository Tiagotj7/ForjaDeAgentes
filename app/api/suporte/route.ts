import { usuarioAtual } from "@/lib/sessao";
import { usarSuporte } from "@/lib/acesso";
import { ocultarSegredos } from "@/lib/segredos";
import { protegerRota } from "@/lib/seguranca";

// Qualquer provedor com API no formato OpenAI. Padrão: Google Gemini (plano gratuito).
const URL_API = process.env.LLM_BASE_URL || "https://generativelanguage.googleapis.com/v1beta/openai";
const MODELO = process.env.LLM_MODEL || "gemini-3.5-flash-lite";

const INSTRUCOES = `Você é o suporte do site Forja de Agentes, um guia não oficial para instalar o Hermes Agent (da Nous Research) com Telegram em uma VPS.
Responda em português do Brasil, em texto simples, curto e direto. Não use tabelas nem títulos.

Como o site funciona:
1. A pessoa escolhe nome, perfil (Coordenadora, Assistente pessoal, Programador, Servidor, Pesquisador) e regras do agente.
2. Cria um bot no @BotFather (/newbot) e pega o ID numérico no @userinfobot.
3. Escolhe o nome e a função e clica em "Aplicar nome e função no script"; digita o ID no site e clica em "Aplicar ID no script" (isso libera o botão de copiar), opcionalmente cola o token do bot e clica em "Aplicar token no script" (se não fizer, o script pede o token na VPS), copia o script, entra na VPS Ubuntu ou Debian com ssh root@IP e cola.
4. Informa o token do bot no terminal (não aparece na tela) e escolhe o provedor no menu de modelos. Para conta ChatGPT: "ChatGPT or Codex Subscription", com o modelo gpt-6.2-sol (o padrão do site; exige plano ChatGPT pago com acesso ao Codex). Se aparecer erro de modelo não suportado, rode hermes config set model.default gpt-6.2-sol e depois systemctl restart hermes-gateway.

O que o script faz: em VPS Ubuntu nova (sem Docker, Node, Codex e Claude Code), antes de tudo instala ferramentas base (Docker, Node 22, Python, ffmpeg, Inkscape, Playwright, Codex, Claude Code, GitHub CLI), ativa o firewall ufw mantendo a porta do SSH e o fail2ban; isso leva vários minutos e usa alguns GB de disco, e é pulado se já foi feito ou se houver menos de 10 GB livres. Depois instala tudo direto no root (não cria outro usuário); roda o instalador oficial; grava a personalidade em /root/.hermes/SOUL.md; grava TELEGRAM_BOT_TOKEN e TELEGRAM_ALLOWED_USERS em /root/.hermes/.env; roda hermes model; instala o serviço de sistema hermes-gateway (rodando como root).
Diagnóstico, como root: systemctl status hermes-gateway e journalctl -u hermes-gateway -n 50. Para ver o erro ao vivo: systemctl stop hermes-gateway e depois hermes gateway run.
Depois de editar SOUL.md ou .env: systemctl restart hermes-gateway.
Se o script parar, não mande rodar de novo em uma VPS onde o agente já foi usado.

Regras: nunca peça senha, token ou chave. Se não souber, diga e indique https://hermes-agent.nousresearch.com/docs/. Recuse assuntos sem relação com o site, o Hermes, a VPS ou o Telegram.`;

const erro = (mensagem: string, status: number) => Response.json({ erro: mensagem }, { status });

export async function POST(req: Request) {
  // remove espaços, quebras de linha e aspas coladas junto com a chave
  const chave = process.env.LLM_API_KEY?.trim().replace(/^["']+|["']+$/g, "").trim();
  if (!chave) return erro("O suporte ainda não foi configurado.", 503);

  const bloqueio = await protegerRota(req, "suporte", 6, 60);
  if (bloqueio) return bloqueio;
  const eu = await usuarioAtual();
  if (!eu) return erro("Faça login para continuar.", 401);

  const corpo = await req.json().catch(() => null);
  const lista: unknown[] = Array.isArray(corpo?.mensagens) ? corpo.mensagens.slice(-8) : [];
  const mensagens = lista.flatMap((m) => {
    const { role, content } = (m ?? {}) as { role?: unknown; content?: unknown };
    if ((role !== "user" && role !== "assistant") || typeof content !== "string") return [];
    return [{ role, content: ocultarSegredos(content).slice(0, 1500) }];
  });
  if (mensagens.at(-1)?.role !== "user") return erro("Escreva uma pergunta.", 400);

  if (!eu.admin && !(await usarSuporte(eu.id))) return erro("Limite de hoje atingido ou plano vencido.", 429);

  try {
    const r = await fetch(`${URL_API.replace(/\/$/, "")}/chat/completions`, {
      method: "POST",
      headers: { Authorization: `Bearer ${chave}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: MODELO,
        messages: [{ role: "system", content: INSTRUCOES }, ...mensagens],
        max_tokens: 1500,
      }),
      signal: AbortSignal.timeout(20_000),
    });
    if (r.status === 429) return erro("O limite gratuito foi atingido. Tente mais tarde.", 429);
    if (!r.ok) {
      console.error("LLM", r.status, (await r.text()).slice(0, 200)); // nunca registra a chave nem as mensagens
      return erro("O suporte está indisponível agora.", 502);
    }
    const resposta: string | undefined = (await r.json()).choices?.[0]?.message?.content?.trim();
    return resposta ? Response.json({ resposta }) : erro("Não consegui responder. Tente reformular.", 502);
  } catch (e) {
    console.error("LLM falhou", e instanceof Error ? e.name : "erro");
    return erro("O suporte está indisponível agora.", 502);
  }
}