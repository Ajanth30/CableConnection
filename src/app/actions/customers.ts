"use server";

import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions, hasPrivilege } from "@/lib/auth";
import { revalidatePath } from "next/cache";

async function requirePrivilege(privilege: "customers" | "payments") {
  const session = await getServerSession(authOptions);
  if (!session) throw new Error("Unauthorized");
  if (!hasPrivilege(session.user.privileges, privilege)) {
    throw new Error("Access denied: insufficient privileges");
  }
  return session;
}

export async function getCustomers(search?: string, searchBy?: string) {
  await requirePrivilege("customers");

  const where: any = {};

  if (search && searchBy) {
    switch (searchBy) {
      case "name":
        where.name = { contains: search, mode: "insensitive" };
        break;
      case "telephone":
        where.telephone = { contains: search };
        break;
      case "agreementNumber":
        where.agreementNumber = { contains: search };
        break;
      case "houseNumber":
        where.houseNumber = { contains: search, mode: "insensitive" };
        break;
      case "cardNumber":
        where.cardNumber = { contains: search };
        break;
      default:
        where.OR = [
          { name: { contains: search, mode: "insensitive" } },
          { telephone: { contains: search } },
          { agreementNumber: { contains: search } },
          { cardNumber: { contains: search } },
        ];
    }
  }

  return prisma.customer.findMany({
    where,
    include: {
      subscriptions: {
        include: { package: true, payments: { orderBy: { paidAt: "desc" }, take: 1 } },
        where: { status: "active" },
      },
    },
    orderBy: { createdAt: "desc" },
  });
}

export async function createCustomer(data: {
  name: string;
  address: string;
  telephone: string;
  houseNumber: string;
  cardNumber: string;
  agreementNumber: string;
  area: string;
}) {
  await requirePrivilege("customers");
  const customer = await prisma.customer.create({ data });
  revalidatePath("/dashboard/customers");
  revalidatePath("/dashboard");
  return customer;
}

export async function updateCustomer(
  id: string,
  data: {
    name: string;
    address: string;
    telephone: string;
    houseNumber: string;
    cardNumber: string;
    agreementNumber: string;
    area: string;
    isActive: boolean;
  }
) {
  await requirePrivilege("customers");
  const customer = await prisma.customer.update({ where: { id }, data });
  revalidatePath("/dashboard/customers");
  revalidatePath("/dashboard");
  return customer;
}

export async function deleteCustomer(id: string) {
  await requirePrivilege("customers");
  await prisma.customer.delete({ where: { id } });
  revalidatePath("/dashboard/customers");
  revalidatePath("/dashboard");
}

export async function getCustomerById(id: string) {
  await requirePrivilege("customers");
  return prisma.customer.findUnique({
    where: { id },
    include: {
      subscriptions: {
        include: {
          package: true,
          payments: { orderBy: { paidAt: "desc" } },
        },
      },
    },
  });
}
