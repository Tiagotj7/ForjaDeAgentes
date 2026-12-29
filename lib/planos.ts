/** Fonte única dos planos: mude preços e limites só aqui. `centavos`: 7900 = R$ 79,00. */
export const PLANOS = {
  avulso: { nome: "Avulso", centavos: 3900, dias: 7, instalacoes: 1, suporteDia: 20 },
  essencial: { nome: "Essencial", centavos: 7900, dias: 30, instalacoes: 2, suporteDia: 30 },
  profissional: { nome: "Profissional", centavos: 14900, dias: 90, instalacoes: 5, suporteDia: 50 },
} as const;

export type PlanoId = keyof typeof PLANOS;
export const ehPlano = (v: unknown): v is PlanoId => typeof v === "string" && Object.hasOwn(PLANOS, v);
export const reais = (centavos: number) => (centavos / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
