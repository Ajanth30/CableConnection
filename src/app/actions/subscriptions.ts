"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";

export async function getSubscriptions(search?: string) {
  const where: any = {};
  if (search) {
    where.OR = [
      { customer: { name: { contains: search, mode: "insensitive" } } },
      { customer: { agreementNumber: { contains: search } } },
      { package: { name: { contains: search, mode: "insensitive" } } },
    ];
  }

  return prisma.subscription.findMany({
    where,
    include: {
      customer: true,
      package: true,
      payments: { orderBy: { paidAt: "desc" }, take: 1 },
    },
    orderBy: { createdAt: "desc" },
  });
}

export async function createSubscription(data: {
  customerId: string;
  packageId: string;
  startDate: string;
}) {
  const sub = await prisma.subscription.create({
    data: {
      customerId: data.customerId,
      packageId: data.packageId,
      startDate: new Date(data.startDate),
    },
  });
  revalidatePath("/dashboard/subscriptions");
  revalidatePath("/dashboard");
  return sub;
}

export async function updateSubscriptionStatus(id: string, status: string) {
  const sub = await prisma.subscription.update({
    where: { id },
    data: {
      status,
      ...(status === "cancelled" ? { endDate: new Date() } : {}),
    },
  });
  revalidatePath("/dashboard/subscriptions");
  revalidatePath("/dashboard");
  return sub;
}

export async function getCustomersForSelect() {
  return prisma.customer.findMany({
    where: { isActive: true },
    select: { id: true, name: true, agreementNumber: true },
    orderBy: { name: "asc" },
  });
}

export async function getPackagesForSelect() {
  return prisma.package.findMany({
    where: { isActive: true },
    select: { id: true, name: true, monthlyRental: true },
    orderBy: { name: "asc" },
  });
}
