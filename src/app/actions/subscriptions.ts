"use server";

import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions, hasPrivilege } from "@/lib/auth";
import { revalidatePath } from "next/cache";

async function requirePrivilege() {
  const session = await getServerSession(authOptions);
  if (!session) throw new Error("Unauthorized");
  if (!hasPrivilege(session.user.privileges, "subscriptions")) {
    throw new Error("Access denied: insufficient privileges");
  }
  return session;
}

export async function getSubscriptions(search?: string) {
  await requirePrivilege();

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
  await requirePrivilege();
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
  await requirePrivilege();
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
