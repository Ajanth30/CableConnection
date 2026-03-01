"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";

export async function getCustomers(search?: string, searchBy?: string) {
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
  const customer = await prisma.customer.update({ where: { id }, data });
  revalidatePath("/dashboard/customers");
  revalidatePath("/dashboard");
  return customer;
}

export async function deleteCustomer(id: string) {
  await prisma.customer.delete({ where: { id } });
  revalidatePath("/dashboard/customers");
  revalidatePath("/dashboard");
}

export async function getCustomerById(id: string) {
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
