import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";

// Reaproveita o cliente no modo dev (o hot reload criaria um novo a cada alteração).
const g = globalThis as unknown as { prisma?: PrismaClient };

function criar() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new Error("DATABASE_URL ausente.");
  // DATABASE_URL deve ser a conexão com "-pooler" (a do Neon feita para serverless).
  return new PrismaClient({ adapter: new PrismaPg({ connectionString, max: 5 }) });
}

export const prisma = g.prisma ?? criar();
if (process.env.NODE_ENV !== "production") g.prisma = prisma;
