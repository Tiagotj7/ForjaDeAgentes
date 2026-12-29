-- AlterTable
ALTER TABLE "user" ADD COLUMN     "plano" TEXT,
ADD COLUMN     "acessoAte" TIMESTAMP(3),
ADD COLUMN     "instalacoesRestantes" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "ultimoIp" TEXT,
ADD COLUMN     "ultimaInstalacao" TIMESTAMP(3),
ADD COLUMN     "suporteDia" TEXT,
ADD COLUMN     "suporteUsadas" INTEGER NOT NULL DEFAULT 0;

-- CreateTable
CREATE TABLE "pagamento" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "plano" TEXT NOT NULL,
    "valor" INTEGER NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'pendente',
    "mpPagamentoId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "pagoEm" TIMESTAMP(3),

    CONSTRAINT "pagamento_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "pagamento_mpPagamentoId_key" ON "pagamento"("mpPagamentoId");

-- CreateIndex
CREATE INDEX "pagamento_userId_idx" ON "pagamento"("userId");

-- AddForeignKey
ALTER TABLE "pagamento" ADD CONSTRAINT "pagamento_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;
