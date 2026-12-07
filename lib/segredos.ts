/** Remove tokens do Telegram e chaves de API antes de o texto sair do site. */
export const ocultarSegredos = (t: string) =>
  t.replace(/\d{6,}:[A-Za-z0-9_-]{30,}|\b(?:sk|gsk)[-_][A-Za-z0-9_-]{16,}/g, "[segredo removido]");
