/** Remove tokens, chaves, IPs e senhas digitadas antes de o texto sair do site (chat de suporte). */
const SEGREDO = "[segredo removido]";

export function ocultarSegredos(t: string): string {
  return t
    .replace(/\d{6,}:[A-Za-z0-9_-]{30,}/g, SEGREDO) // token do Telegram
    .replace(/\b(?:sk|gsk)[-_][A-Za-z0-9_-]{16,}/g, SEGREDO) // OpenAI / Groq
    .replace(/\bAIza[0-9A-Za-z_-]{30,}/g, SEGREDO) // Google
    .replace(/\bAQ\.[A-Za-z0-9_-]{20,}/g, SEGREDO) // Google (formato novo)
    .replace(/\b(?:\d{1,3}\.){3}\d{1,3}\b/g, "[ip removido]") // IPv4
    .replace(/\b(senha|password|passwd)(\s+d[oa]\s+\w+)?\s*(?:é|e|is|=|:)\s*\S+/gi, `$1$2: ${SEGREDO}`);
}
