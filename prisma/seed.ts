// Cria o primeiro administrador. Rode com: npm run db:seed
// Lê ADMIN_EMAIL, ADMIN_PASSWORD (e, opcional, ADMIN_NAME) do .env.local / .env
import { PrismaPg } from "@prisma/adapter-pg";
import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { admin } from "better-auth/plugins";
import { config } from "dotenv";
import { PrismaClient } from "../generated/prisma/client";

config({ path: ".env.local" });
config({ path: ".env" });

async function main() {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const senha = process.env.ADMIN_PASSWORD ?? "";
  const nome = process.env.ADMIN_NAME?.trim() || "Administrador";
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error("Defina ADMIN_EMAIL com um e-mail válido.");
  if (senha.length < 10) throw new Error("Defina ADMIN_PASSWORD com pelo menos 10 caracteres.");
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL ausente.");

  const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });
  try {
    if (await prisma.user.findUnique({ where: { email } })) {
      console.log(`Já existe um usuário com o e-mail ${email}. Nada foi alterado.`);
      return;
    }
    // Mesma configuração de senha do app, para o hash ser compatível.
    const auth = betterAuth({
      database: prismaAdapter(prisma, { provider: "postgresql" }),
      emailAndPassword: { enabled: true, disableSignUp: true, minPasswordLength: 10 },
      plugins: [admin()],
    });
    await auth.api.createUser({ body: { email, password: senha, name: nome, role: "admin" } });
    console.log(`Administrador criado: ${email}`);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
