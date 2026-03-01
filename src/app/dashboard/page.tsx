import { prisma } from "@/lib/prisma";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Users, Package, CreditCard, TrendingUp, AlertCircle, CheckCircle } from "lucide-react";
import { formatCurrency } from "@/lib/utils";
import Link from "next/link";

async function getStats() {
  const [
    totalCustomers,
    activeCustomers,
    totalPackages,
    activeSubscriptions,
    suspendedSubscriptions,
    recentPayments,
    totalCollected,
    monthlyDue,
  ] = await Promise.all([
    prisma.customer.count(),
    prisma.customer.count({ where: { isActive: true } }),
    prisma.package.count({ where: { isActive: true } }),
    prisma.subscription.count({ where: { status: "active" } }),
    prisma.subscription.count({ where: { status: "suspended" } }),
    prisma.payment.findMany({
      take: 10,
      orderBy: { paidAt: "desc" },
      include: {
        subscription: {
          include: { customer: true, package: true },
        },
      },
    }),
    prisma.payment.aggregate({
      _sum: { amount: true },
      where: {
        paidAt: {
          gte: new Date(new Date().getFullYear(), new Date().getMonth(), 1),
        },
      },
    }),
    prisma.subscription.findMany({
      where: { status: "active" },
      include: { package: true },
    }),
  ]);

  const totalMonthlyDue = monthlyDue.reduce((sum, sub) => sum + sub.package.monthlyRental, 0);

  return {
    totalCustomers,
    activeCustomers,
    totalPackages,
    activeSubscriptions,
    suspendedSubscriptions,
    recentPayments,
    totalCollectedThisMonth: totalCollected._sum.amount || 0,
    totalMonthlyDue,
  };
}

export default async function DashboardPage() {
  const stats = await getStats();

  const cards = [
    {
      title: "Total Customers",
      value: stats.totalCustomers,
      subtitle: `${stats.activeCustomers} active`,
      icon: Users,
      color: "text-blue-600",
      bg: "bg-blue-50",
      href: "/dashboard/customers",
    },
    {
      title: "Active Subscriptions",
      value: stats.activeSubscriptions,
      subtitle: `${stats.suspendedSubscriptions} suspended`,
      icon: CheckCircle,
      color: "text-green-600",
      bg: "bg-green-50",
      href: "/dashboard/subscriptions",
    },
    {
      title: "Collected This Month",
      value: formatCurrency(stats.totalCollectedThisMonth),
      subtitle: `Due: ${formatCurrency(stats.totalMonthlyDue)}`,
      icon: CreditCard,
      color: "text-purple-600",
      bg: "bg-purple-50",
      href: "/dashboard/payments",
    },
    {
      title: "Packages",
      value: stats.totalPackages,
      subtitle: "Active plans",
      icon: Package,
      color: "text-orange-600",
      bg: "bg-orange-50",
      href: "/dashboard/packages",
    },
  ];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Dashboard</h1>
        <p className="text-muted-foreground mt-1">Welcome to Cable Vision Management System</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((card) => (
          <Link key={card.title} href={card.href}>
            <Card className="hover:shadow-md transition-shadow cursor-pointer">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">{card.title}</p>
                    <p className="text-2xl font-bold mt-1">{card.value}</p>
                    <p className="text-xs text-muted-foreground mt-1">{card.subtitle}</p>
                  </div>
                  <div className={`${card.bg} ${card.color} p-3 rounded-xl`}>
                    <card.icon className="w-6 h-6" />
                  </div>
                </div>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Recent Payments</CardTitle>
          </CardHeader>
          <CardContent>
            {stats.recentPayments.length === 0 ? (
              <p className="text-muted-foreground text-sm text-center py-8">No payments recorded yet</p>
            ) : (
              <div className="space-y-3">
                {stats.recentPayments.map((payment) => (
                  <div
                    key={payment.id}
                    className="flex items-center justify-between py-2 border-b last:border-0"
                  >
                    <div>
                      <p className="font-medium text-sm">{payment.subscription.customer.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {payment.subscription.package.name} &middot;{" "}
                        {new Date(payment.paidAt).toLocaleDateString()}
                      </p>
                    </div>
                    <span className="font-semibold text-green-600">
                      {formatCurrency(payment.amount)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Quick Actions</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-3">
              <Link
                href="/dashboard/customers?action=new"
                className="flex flex-col items-center gap-2 p-4 rounded-xl border-2 border-dashed hover:border-blue-300 hover:bg-blue-50 transition-colors"
              >
                <Users className="w-8 h-8 text-blue-600" />
                <span className="text-sm font-medium">Add Customer</span>
              </Link>
              <Link
                href="/dashboard/payments?action=new"
                className="flex flex-col items-center gap-2 p-4 rounded-xl border-2 border-dashed hover:border-green-300 hover:bg-green-50 transition-colors"
              >
                <CreditCard className="w-8 h-8 text-green-600" />
                <span className="text-sm font-medium">Record Payment</span>
              </Link>
              <Link
                href="/dashboard/packages?action=new"
                className="flex flex-col items-center gap-2 p-4 rounded-xl border-2 border-dashed hover:border-orange-300 hover:bg-orange-50 transition-colors"
              >
                <Package className="w-8 h-8 text-orange-600" />
                <span className="text-sm font-medium">Add Package</span>
              </Link>
              <Link
                href="/dashboard/subscriptions?action=new"
                className="flex flex-col items-center gap-2 p-4 rounded-xl border-2 border-dashed hover:border-purple-300 hover:bg-purple-50 transition-colors"
              >
                <TrendingUp className="w-8 h-8 text-purple-600" />
                <span className="text-sm font-medium">New Subscription</span>
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
