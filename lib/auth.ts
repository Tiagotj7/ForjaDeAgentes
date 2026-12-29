import { betterAuth } from "better-auth";
import { APIError, createAuthMiddleware } from "better-auth/api";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { nextCookies } from "better-auth/next-js";
import { admin } from "better-auth/plugins";
import { prisma } from "@/lib/prisma";

// rota -> campo do corpo que contém a senha nova
const SENHA_NOS_ENDPOINTS: Record<string, string> = {
  "/admin/create-user": "password",
  "/admin/set-user-password": "newPassword",
  "/change-password": "newPassword",
};

export const auth = betterAuth({
  database: prismaAdapter(prisma, { provider: "postgresql" }),
  emailAndPassword: {
    enabled: true,
    disableSignUp: true, // não existe cadastro público: só o admin cria usuários
    minPasswordLength: 10,
  },
  session: { expiresIn: 60 * 60 * 24 * 7 }, // 7 dias
  hooks: {
    // O plugin admin NÃO aplica minPasswordLength: conferimos aqui, no servidor,
    // em todas as rotas que definem uma senha.
    before: createAuthMiddleware(async (ctx) => {
      // nome enviado pelo próprio usuário: confere o tamanho também no servidor
      const nome = (ctx.body as Record<string, unknown> | undefined)?.name;
      if (ctx.path === "/update-user" && nome !== undefined && (typeof nome !== "string" || !nome.trim() || nome.length > 60)) {
        throw new APIError("BAD_REQUEST", { message: "O nome deve ter de 1 a 60 caracteres." });
      }
      const campo = SENHA_NOS_ENDPOINTS[ctx.path];
      if (!campo) return;
      const senha = (ctx.body as Record<string, unknown> | undefined)?.[campo];
      if (typeof senha !== "string" || senha.length < 10 || senha.length > 72) {
        throw new APIError("BAD_REQUEST", { message: "A senha deve ter de 10 a 72 caracteres." });
      }
    }),
  },
  // admin(): cria/remove usuários e papéis ("admin" | "user").
  // nextCookies() precisa ser o ÚLTIMO plugin.
  plugins: [admin(), nextCookies()],
});
