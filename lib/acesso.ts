import type { Prisma } from "@/generated/prisma/client";
import { ehPlano, PLANOS, type PlanoId } from "@/lib/planos";
import { prisma } from "@/lib/prisma";

export async function situacao(userId: string) {
  const u = await prisma.user.findUnique({
    where: { id: userId },
    select: { plano: true, acessoAte: true, instalacoesRestantes: true },
  });
  return {
    plano: ehPlano(u?.plano) ? PLANOS[u.plano].nome : null,
    ativo: !!u?.acessoAte && u.acessoAte > new Date(),
    acessoAte: u?.acessoAte ?? null,
    instalacoes: u?.instalacoesRestantes ?? 0,
  };
}

/** Soma o plano ao usuário. Se o acesso ainda vale, acumula dias e instalações. */
export async function aplicarPlano(db: Prisma.TransactionClient, userId: string, plano: PlanoId) {
  const p = PLANOS[plano];
  const u = await db.user.findUniqueOrThrow({ where: { id: userId }, select: { acessoAte: true } });
  const agora = new Date();
  const ativo = !!u.acessoAte && u.acessoAte > agora;
  const base = ativo ? u.acessoAte! : agora;
  await db.user.update({
    where: { id: userId },
    data: {
      plano,
      acessoAte: new Date(base.getTime() + p.dias * 86_400_000),
      instalacoesRestantes: ativo ? { increment: p.instalacoes } : p.instalacoes,
    },
  });
}

/**
 * Reserva uma instalação. Repetir na mesma VPS em até 24h não desconta de novo.
 * Devolve null se não pode; senão, uma função que desfaz o desconto.
 */
export async function reservarInstalacao(userId: string, ip: string): Promise<null | (() => Promise<void>)> {
  const agora = new Date();
  const repetida = await prisma.user.count({
    where: { id: userId, acessoAte: { gt: agora }, ultimoIp: ip, ultimaInstalacao: { gt: new Date(agora.getTime() - 86_400_000) } },
  });
  if (repetida) return async () => {};
  // confere e desconta numa só operação: dois cliques não usam o mesmo saldo
  const r = await prisma.user.updateMany({
    where: { id: userId, acessoAte: { gt: agora }, instalacoesRestantes: { gt: 0 } },
    data: { instalacoesRestantes: { decrement: 1 } },
  });
  if (!r.count) return null;
  return async () => {
    await prisma.user.update({ where: { id: userId }, data: { instalacoesRestantes: { increment: 1 } } });
  };
}

export async function marcarInstalacao(userId: string, ip: string) {
  await prisma.user.update({ where: { id: userId }, data: { ultimoIp: ip, ultimaInstalacao: new Date() } });
}

/** Conta uma pergunta ao suporte, no banco. Devolve false se o plano venceu ou o limite do dia acabou. */
export async function usarSuporte(userId: string): Promise<boolean> {
  const u = await prisma.user.findUnique({ where: { id: userId }, select: { plano: true, acessoAte: true } });
  if (!u?.acessoAte || u.acessoAte <= new Date() || !ehPlano(u.plano)) return false;
  const hoje = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(new Date());
  await prisma.user.updateMany({
    where: { id: userId, OR: [{ suporteDia: null }, { suporteDia: { not: hoje } }] },
    data: { suporteDia: hoje, suporteUsadas: 0 },
  });
  const r = await prisma.user.updateMany({
    where: { id: userId, suporteUsadas: { lt: PLANOS[u.plano].suporteDia } },
    data: { suporteUsadas: { increment: 1 } },
  });
  return r.count > 0;
}
