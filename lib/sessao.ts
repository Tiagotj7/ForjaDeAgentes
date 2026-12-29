import { headers } from "next/headers";
import { auth } from "@/lib/auth";

export type Usuario = { id: string; email: string; nome: string; admin: boolean };

/** Usuário logado (sessão conferida no banco pelo Better Auth) ou null. */
export async function usuarioAtual(): Promise<Usuario | null> {
  try {
    const s = await auth.api.getSession({ headers: await headers() });
    if (!s) return null;
    return { id: s.user.id, email: s.user.email, nome: s.user.name, admin: s.user.role === "admin" };
  } catch {
    return null;
  }
}
