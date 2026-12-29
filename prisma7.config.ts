import { config } from "dotenv";
import { defineConfig } from "prisma/config";

// O Next lê .env.local; o Prisma CLI não. Carregamos os dois (o .env.local tem prioridade).
config({ path: ".env.local" });
config({ path: ".env" });

// Migrações precisam da conexão DIRETA (sem "-pooler"). Se só DATABASE_URL existir,
// tiramos o "-pooler" do host automaticamente.
const url = (process.env.DIRECT_URL || process.env.DATABASE_URL || "").replace("-pooler", "");

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  datasource: { url },
});
