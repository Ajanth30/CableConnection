"use server";

import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { revalidatePath } from "next/cache";
import bcrypt from "bcryptjs";

async function requireAdmin() {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "admin") {
    throw new Error("Unauthorized: Admin access required");
  }
  return session;
}

export async function getUsers() {
  await requireAdmin();
  return prisma.user.findMany({
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      privileges: true,
      isActive: true,
      createdAt: true,
      _count: { select: { payments: true } },
    },
  });
}

export async function createUser(data: {
  name: string;
  email: string;
  password: string;
  role: string;
  privileges: string;
}) {
  await requireAdmin();

  const existing = await prisma.user.findUnique({ where: { email: data.email } });
  if (existing) throw new Error("A user with this email already exists");

  const hashedPassword = await bcrypt.hash(data.password, 10);
  const user = await prisma.user.create({
    data: {
      name: data.name,
      email: data.email,
      password: hashedPassword,
      role: data.role,
      privileges: data.role === "admin" ? "all" : data.privileges,
    },
  });

  revalidatePath("/dashboard/users");
  return user;
}

export async function updateUser(
  id: string,
  data: {
    name: string;
    email: string;
    role: string;
    privileges: string;
    isActive: boolean;
    password?: string;
  }
) {
  await requireAdmin();

  const existing = await prisma.user.findUnique({ where: { email: data.email } });
  if (existing && existing.id !== id) throw new Error("Another user already has this email");

  const updateData: any = {
    name: data.name,
    email: data.email,
    role: data.role,
    privileges: data.role === "admin" ? "all" : data.privileges,
    isActive: data.isActive,
  };

  if (data.password) {
    updateData.password = await bcrypt.hash(data.password, 10);
  }

  const user = await prisma.user.update({ where: { id }, data: updateData });
  revalidatePath("/dashboard/users");
  return user;
}

export async function deleteUser(id: string) {
  const session = await requireAdmin();

  if (session.user.id === id) throw new Error("You cannot delete your own account");

  await prisma.user.delete({ where: { id } });
  revalidatePath("/dashboard/users");
}
