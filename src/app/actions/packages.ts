"use server";

import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions, hasPrivilege } from "@/lib/auth";
import { revalidatePath } from "next/cache";

async function requirePrivilege() {
  const session = await getServerSession(authOptions);
  if (!session) throw new Error("Unauthorized");
  if (!hasPrivilege(session.user.privileges, "packages")) {
    throw new Error("Access denied: insufficient privileges");
  }
  return session;
}

export async function getPackages() {
  await requirePrivilege();
  return prisma.package.findMany({
    orderBy: { createdAt: "desc" },
    include: { _count: { select: { subscriptions: true } } },
  });
}

export async function createPackage(data: {
  name: string;
  description: string;
  monthlyRental: number;
  channels: number;
}) {
  await requirePrivilege();
  const pkg = await prisma.package.create({ data });
  revalidatePath("/dashboard/packages");
  revalidatePath("/dashboard");
  return pkg;
}

export async function updatePackage(
  id: string,
  data: {
    name: string;
    description: string;
    monthlyRental: number;
    channels: number;
    isActive: boolean;
  }
) {
  await requirePrivilege();
  const pkg = await prisma.package.update({ where: { id }, data });
  revalidatePath("/dashboard/packages");
  revalidatePath("/dashboard");
  return pkg;
}

export async function deletePackage(id: string) {
  await requirePrivilege();
  await prisma.package.delete({ where: { id } });
  revalidatePath("/dashboard/packages");
  revalidatePath("/dashboard");
}
