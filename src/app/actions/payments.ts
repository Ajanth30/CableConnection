"use server";

import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions, hasPrivilege } from "@/lib/auth";
import { revalidatePath } from "next/cache";

async function requirePrivilege() {
  const session = await getServerSession(authOptions);
  if (!session) throw new Error("Unauthorized");
  if (!hasPrivilege(session.user.privileges, "payments")) {
    throw new Error("Access denied: insufficient privileges");
  }
  return session;
}

export async function getPayments(search?: string) {
  const session = await requirePrivilege();

  const where: any = {};
  if (search) {
    where.OR = [
      { subscription: { customer: { name: { contains: search, mode: "insensitive" } } } },
      { subscription: { customer: { agreementNumber: { contains: search } } } },
      { referenceNo: { contains: search } },
    ];
  }

  return prisma.payment.findMany({
    where,
    include: {
      subscription: {
        include: { customer: true, package: true },
      },
      collector: { select: { name: true } },
    },
    orderBy: { paidAt: "desc" },
  });
}

export async function createPayment(data: {
  subscriptionId: string;
  amount: number;
  referenceNo: string;
  chequeNo: string;
  paymentMethod: string;
  collectedBy?: string;
}) {
  const session = await requirePrivilege();

  const payment = await prisma.payment.create({
    data: {
      ...data,
      collectedBy: data.collectedBy || session.user.id,
    },
  });
  revalidatePath("/dashboard/payments");
  revalidatePath("/dashboard");
  return payment;
}

export async function getSubscriptionsForPayment(search?: string) {
  await requirePrivilege();

  const where: any = { status: "active" };
  if (search) {
    where.OR = [
      { customer: { name: { contains: search, mode: "insensitive" } } },
      { customer: { agreementNumber: { contains: search } } },
      { customer: { telephone: { contains: search } } },
    ];
  }

  return prisma.subscription.findMany({
    where,
    include: {
      customer: true,
      package: true,
      payments: {
        orderBy: { paidAt: "desc" },
        take: 1,
      },
    },
    orderBy: { customer: { name: "asc" } },
  });
}

export async function getPaymentSummary() {
  await requirePrivilege();

  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const startOfLastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);

  const [thisMonth, lastMonth, totalAll] = await Promise.all([
    prisma.payment.aggregate({
      _sum: { amount: true },
      _count: true,
      where: { paidAt: { gte: startOfMonth } },
    }),
    prisma.payment.aggregate({
      _sum: { amount: true },
      _count: true,
      where: { paidAt: { gte: startOfLastMonth, lt: startOfMonth } },
    }),
    prisma.payment.aggregate({
      _sum: { amount: true },
      _count: true,
    }),
  ]);

  return {
    thisMonth: { amount: thisMonth._sum.amount || 0, count: thisMonth._count },
    lastMonth: { amount: lastMonth._sum.amount || 0, count: lastMonth._count },
    total: { amount: totalAll._sum.amount || 0, count: totalAll._count },
  };
}
