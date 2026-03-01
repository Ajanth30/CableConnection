import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding database...");

  // Create admin user
  const hashedPassword = await bcrypt.hash("admin123", 10);
  const admin = await prisma.user.upsert({
    where: { email: "admin@cablevision.com" },
    update: {},
    create: {
      name: "Admin",
      email: "admin@cablevision.com",
      password: hashedPassword,
      role: "admin",
    },
  });

  // Create collector user
  const collectorPass = await bcrypt.hash("collector123", 10);
  const collector = await prisma.user.upsert({
    where: { email: "collector@cablevision.com" },
    update: {},
    create: {
      name: "John Collector",
      email: "collector@cablevision.com",
      password: collectorPass,
      role: "collector",
    },
  });

  // Create packages
  const packages = await Promise.all([
    prisma.package.create({
      data: {
        name: "Basic",
        description: "Basic cable TV package with local channels",
        monthlyRental: 500.0,
        channels: 50,
      },
    }),
    prisma.package.create({
      data: {
        name: "Standard",
        description: "Standard package with regional and national channels",
        monthlyRental: 850.0,
        channels: 120,
      },
    }),
    prisma.package.create({
      data: {
        name: "Premium HD",
        description: "Full HD channels including sports and movies",
        monthlyRental: 1065.15,
        channels: 200,
      },
    }),
    prisma.package.create({
      data: {
        name: "Ultra Premium",
        description: "All channels + 4K content + international channels",
        monthlyRental: 1500.0,
        channels: 350,
      },
    }),
  ]);

  // Create customers
  const customers = await Promise.all([
    prisma.customer.create({
      data: {
        name: "T. Selvarany",
        address: ", , KADDAIPULYJADY, KOTTAVATHTHAI, Karaveddiy",
        telephone: "0771234567",
        houseNumber: "H-101",
        cardNumber: "C001",
        agreementNumber: "3640491",
        area: "Karaveddiy",
      },
    }),
    prisma.customer.create({
      data: {
        name: "K. Rajakumar",
        address: "15, Main Street, Jaffna",
        telephone: "0779876543",
        houseNumber: "H-205",
        cardNumber: "C002",
        agreementNumber: "3640492",
        area: "Jaffna",
      },
    }),
    prisma.customer.create({
      data: {
        name: "S. Priya",
        address: "22, Temple Road, Nallur",
        telephone: "0765432109",
        houseNumber: "H-310",
        cardNumber: "C003",
        agreementNumber: "3640493",
        area: "Nallur",
      },
    }),
    prisma.customer.create({
      data: {
        name: "M. Sivakumar",
        address: "8, Beach Road, Point Pedro",
        telephone: "0712345678",
        houseNumber: "H-412",
        cardNumber: "C004",
        agreementNumber: "3640494",
        area: "Point Pedro",
      },
    }),
    prisma.customer.create({
      data: {
        name: "R. Thanarajah",
        address: "45, Market Lane, Chavakachcheri",
        telephone: "0778901234",
        houseNumber: "H-520",
        cardNumber: "C005",
        agreementNumber: "3640495",
        area: "Chavakachcheri",
      },
    }),
    prisma.customer.create({
      data: {
        name: "L. Kamalini",
        address: "3, School Road, Kopay",
        telephone: "0756789012",
        houseNumber: "H-630",
        cardNumber: "C006",
        agreementNumber: "3640496",
        area: "Kopay",
      },
    }),
    prisma.customer.create({
      data: {
        name: "V. Yoganathan",
        address: "17, Hospital Road, Manipay",
        telephone: "0743456789",
        houseNumber: "H-740",
        cardNumber: "C007",
        agreementNumber: "3640497",
        area: "Manipay",
      },
    }),
    prisma.customer.create({
      data: {
        name: "A. Nirmala",
        address: "29, Park Avenue, Jaffna",
        telephone: "0767891234",
        houseNumber: "H-850",
        cardNumber: "C008",
        agreementNumber: "3640498",
        area: "Jaffna",
      },
    }),
    prisma.customer.create({
      data: {
        name: "P. Kumaran",
        address: "51, Circular Road, Karaveddiy",
        telephone: "0734567890",
        houseNumber: "H-960",
        cardNumber: "C009",
        agreementNumber: "3640499",
        area: "Karaveddiy",
      },
    }),
    prisma.customer.create({
      data: {
        name: "D. Saranya",
        address: "7, Lake View, Nallur",
        telephone: "0789012345",
        houseNumber: "H-1070",
        cardNumber: "C010",
        agreementNumber: "3640500",
        area: "Nallur",
      },
    }),
  ]);

  // Create subscriptions
  const subs = await Promise.all([
    prisma.subscription.create({
      data: { customerId: customers[0].id, packageId: packages[2].id, startDate: new Date("2024-01-15") },
    }),
    prisma.subscription.create({
      data: { customerId: customers[1].id, packageId: packages[1].id, startDate: new Date("2024-02-01") },
    }),
    prisma.subscription.create({
      data: { customerId: customers[2].id, packageId: packages[0].id, startDate: new Date("2024-03-10") },
    }),
    prisma.subscription.create({
      data: { customerId: customers[3].id, packageId: packages[3].id, startDate: new Date("2024-01-20") },
    }),
    prisma.subscription.create({
      data: { customerId: customers[4].id, packageId: packages[2].id, startDate: new Date("2024-04-05") },
    }),
    prisma.subscription.create({
      data: { customerId: customers[5].id, packageId: packages[1].id, startDate: new Date("2024-05-15") },
    }),
    prisma.subscription.create({
      data: { customerId: customers[6].id, packageId: packages[0].id, startDate: new Date("2024-06-01") },
    }),
    prisma.subscription.create({
      data: {
        customerId: customers[7].id,
        packageId: packages[2].id,
        startDate: new Date("2024-03-01"),
        status: "suspended",
      },
    }),
    prisma.subscription.create({
      data: { customerId: customers[8].id, packageId: packages[1].id, startDate: new Date("2024-07-10") },
    }),
    prisma.subscription.create({
      data: { customerId: customers[9].id, packageId: packages[3].id, startDate: new Date("2024-08-01") },
    }),
  ]);

  // Create some payments
  const paymentDates = [
    new Date("2026-01-15"),
    new Date("2026-01-20"),
    new Date("2026-02-01"),
    new Date("2026-02-05"),
    new Date("2026-02-10"),
    new Date("2026-02-15"),
    new Date("2026-02-20"),
  ];

  await Promise.all([
    prisma.payment.create({
      data: {
        subscriptionId: subs[0].id,
        amount: 1065.15,
        referenceNo: "REF-001",
        paymentMethod: "cash",
        paidAt: paymentDates[0],
        collectedBy: collector.id,
      },
    }),
    prisma.payment.create({
      data: {
        subscriptionId: subs[1].id,
        amount: 850.0,
        referenceNo: "REF-002",
        paymentMethod: "cash",
        paidAt: paymentDates[1],
        collectedBy: collector.id,
      },
    }),
    prisma.payment.create({
      data: {
        subscriptionId: subs[0].id,
        amount: 1065.15,
        referenceNo: "REF-003",
        paymentMethod: "cash",
        paidAt: paymentDates[2],
        collectedBy: collector.id,
      },
    }),
    prisma.payment.create({
      data: {
        subscriptionId: subs[3].id,
        amount: 1500.0,
        referenceNo: "REF-004",
        paymentMethod: "cheque",
        chequeNo: "CHQ-10045",
        paidAt: paymentDates[3],
        collectedBy: collector.id,
      },
    }),
    prisma.payment.create({
      data: {
        subscriptionId: subs[4].id,
        amount: 1065.15,
        referenceNo: "REF-005",
        paymentMethod: "cash",
        paidAt: paymentDates[4],
        collectedBy: collector.id,
      },
    }),
    prisma.payment.create({
      data: {
        subscriptionId: subs[1].id,
        amount: 850.0,
        referenceNo: "REF-006",
        paymentMethod: "cash",
        paidAt: paymentDates[5],
        collectedBy: collector.id,
      },
    }),
    prisma.payment.create({
      data: {
        subscriptionId: subs[9].id,
        amount: 1500.0,
        referenceNo: "REF-007",
        paymentMethod: "card",
        paidAt: paymentDates[6],
        collectedBy: collector.id,
      },
    }),
  ]);

  console.log("Seed completed!");
  console.log("Admin login: admin@cablevision.com / admin123");
  console.log("Collector login: collector@cablevision.com / collector123");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
