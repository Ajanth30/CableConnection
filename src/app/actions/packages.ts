"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";

export async function getPackages() {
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
  const pkg = await prisma.package.update({ where: { id }, data });
  revalidatePath("/dashboard/packages");
  revalidatePath("/dashboard");
  return pkg;
}

export async function deletePackage(id: string) {
  await prisma.package.delete({ where: { id } });
  revalidatePath("/dashboard/packages");
  revalidatePath("/dashboard");
}
