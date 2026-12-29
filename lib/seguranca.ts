import { createHash } from "node:crypto";

/** O instalador automático só funciona se INSTALADOR_ATIVO=true no ambiente (desligado por padrão). */
export const instaladorAtivo = () => process.env.INSTALADOR_ATIVO === "true";

export function ipDe(req: Request): string {
  return req.headers.get("x-real-ip")?.trim() || req.headers.get("x-forwarded-for")?.split(",")[0].trim() || "local";
}

/** Só aceita requisições feitas pelo próprio site (bloqueia outros sites e chamadas diretas por curl). */
export function mesmaOrigem(req: Request): boolean {
  const origem = req.headers.get("origin");
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
  if (!origem || !host) return false;
  try {
    return new URL(origem).host === host;
  } catch {
    return false;
  }
}

const memoria = new Map<string, number[]>();

/**
 * Conta uma tentativa e diz se passou do limite. O IP nunca é guardado: só um hash dele.
 * Com UPSTASH_REDIS_REST_URL e UPSTASH_REDIS_REST_TOKEN o limite é global; sem eles, vale por instância.
 */
export async function excedeu(chave: string, max: number, janelaS: number): Promise<boolean> {
  const id = "rl:" + createHash("sha256").update(chave).digest("hex").slice(0, 24);
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (url && token) {
    try {
      const r = await fetch(`${url.replace(/\/$/, "")}/pipeline`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify([["INCR", id], ["EXPIRE", id, janelaS, "NX"]]),
        signal: AbortSignal.timeout(3000),
      });
      const d = await r.json();
      const n = Number(d?.[0]?.result);
      if (!r.ok || !Number.isFinite(n)) throw new Error("upstash");
      return n > max;
    } catch {
      // se o armazenamento externo falhar, cai para o limite em memória
    }
  }
  const agora = Date.now();
  if (memoria.size > 5000) memoria.clear();
  const recentes = (memoria.get(id) ?? []).filter((t) => agora - t < janelaS * 1000);
  recentes.push(agora);
  memoria.set(id, recentes);
  return recentes.length > max;
}

const nega = (erro: string, status: number) => Response.json({ ok: false, erro }, { status });

/** Verificações comuns de toda rota da API. Devolve uma resposta de erro, ou null se pode seguir. */
export async function protegerRota(req: Request, rota: string, max: number, janelaS: number): Promise<Response | null> {
  if (!mesmaOrigem(req)) return nega("Origem não permitida.", 403);
  if (Number(req.headers.get("content-length") ?? 0) > 20_000) return nega("Pedido grande demais.", 413);
  if (await excedeu(`${rota}:${ipDe(req)}`, max, janelaS)) return nega("Muitas tentativas. Espere um pouco.", 429);
  return null;
}
