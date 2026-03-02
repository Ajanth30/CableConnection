import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions, hasPrivilege } from "@/lib/auth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Users, Package, CreditCard, TrendingUp, CheckCircle } from "lucide-react";
import { formatCurrency } from "@/lib/utils";
import Link from "next/link";
import { redirect } from "next/navigation";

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
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login");

  const privileges = session.user.privileges;

  if (!hasPrivilege(privileges, "dashboard")) {
    if (hasPrivilege(privileges, "payments")) redirect("/dashboard/payments");
    redirect("/dashboard/payments");
  }

  const stats = await getStats();

  const allCards = [
    {
      title: "Total Customers",
      value: stats.totalCustomers,
      subtitle: `${stats.activeCustomers} active`,
      icon: Users,
      color: "text-blue-600",
      bg: "bg-blue-50",
      href: "/dashboard/customers",
      privilege: "customers",
    },
    {
      title: "Active Subscriptions",
      value: stats.activeSubscriptions,
      subtitle: `${stats.suspendedSubscriptions} suspended`,
      icon: CheckCircle,
      color: "text-green-600",
      bg: "bg-green-50",
      href: "/dashboard/subscriptions",
      privilege: "subscriptions",
    },
    {
      title: "Collected This Month",
      value: formatCurrency(stats.totalCollectedThisMonth),
      subtitle: `Due: ${formatCurrency(stats.totalMonthlyDue)}`,
      icon: CreditCard,
      color: "text-purple-600",
      bg: "bg-purple-50",
      href: "/dashboard/payments",
      privilege: "payments",
    },
    {
      title: "Packages",
      value: stats.totalPackages,
      subtitle: "Active plans",
      icon: Package,
      color: "text-orange-600",
      bg: "bg-orange-50",
      href: "/dashboard/packages",
      privilege: "packages",
    },
  ];

  const cards = allCards.filter((c) => hasPrivilege(privileges, c.privilege as any));

  const quickActions = [
    {
      href: "/dashboard/customers?action=new",
      icon: Users,
      label: "Add Customer",
      color: "text-blue-600",
      borderColor: "hover:border-blue-300 hover:bg-blue-50",
      privilege: "customers",
    },
    {
      href: "/dashboard/payments?action=new",
      icon: CreditCard,
      label: "Record Payment",
      color: "text-green-600",
      borderColor: "hover:border-green-300 hover:bg-green-50",
      privilege: "payments",
    },
    {
      href: "/dashboard/packages?action=new",
      icon: Package,
      label: "Add Package",
      color: "text-orange-600",
      borderColor: "hover:border-orange-300 hover:bg-orange-50",
      privilege: "packages",
    },
    {
      href: "/dashboard/subscriptions?action=new",
      icon: TrendingUp,
      label: "New Subscription",
      color: "text-purple-600",
      borderColor: "hover:border-purple-300 hover:bg-purple-50",
      privilege: "subscriptions",
    },
  ].filter((a) => hasPrivilege(privileges, a.privilege as any));

  return (
    <div className="space-y-6 sm:space-y-8">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">Dashboard</h1>
        <p className="text-muted-foreground mt-1 text-sm sm:text-base">
          Welcome back, {session.user.name}
        </p>
      </div>

      <div className="grid gap-3 sm:gap-4 grid-cols-2 lg:grid-cols-4">
        {cards.map((card) => (
          <Link key={card.title} href={card.href}>
            <Card className="hover:shadow-md transition-shadow cursor-pointer h-full">
              <CardContent className="p-4 sm:p-6">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <p className="text-xs sm:text-sm font-medium text-muted-foreground truncate">
                      {card.title}
                    </p>
                    <p className="text-lg sm:text-2xl font-bold mt-1">{card.value}</p>
                    <p className="text-xs text-muted-foreground mt-1 truncate">{card.subtitle}</p>
                  </div>
                  <div className={`${card.bg} ${card.color} p-2 sm:p-3 rounded-xl flex-shrink-0`}>
                    <card.icon className="w-4 h-4 sm:w-6 sm:h-6" />
                  </div>
                </div>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>

      <div className="grid gap-4 sm:gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base sm:text-lg">Recent Payments</CardTitle>
          </CardHeader>
          <CardContent>
            {stats.recentPayments.length === 0 ? (
              <p className="text-muted-foreground text-sm text-center py-8">
                No payments recorded yet
              </p>
            ) : (
              <div className="space-y-2 sm:space-y-3">
                {stats.recentPayments.slice(0, 7).map((payment) => (
                  <div
                    key={payment.id}
                    className="flex items-center justify-between py-2 border-b last:border-0 gap-3"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="font-medium text-sm truncate">
                        {payment.subscription.customer.name}
                      </p>
                      <p className="text-xs text-muted-foreground truncate">
                        {payment.subscription.package.name} &middot;{" "}
                        {new Date(payment.paidAt).toLocaleDateString()}
                      </p>
                    </div>
                    <span className="font-semibold text-green-600 text-sm flex-shrink-0">
                      {formatCurrency(payment.amount)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {quickActions.length > 0 && (
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base sm:text-lg">Quick Actions</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 gap-2 sm:gap-3">
                {quickActions.map((action) => (
                  <Link
                    key={action.label}
                    href={action.href}
                    className={`flex flex-col items-center gap-2 p-3 sm:p-4 rounded-xl border-2 border-dashed ${action.borderColor} transition-colors`}
                  >
                    <action.icon className={`w-6 h-6 sm:w-8 sm:h-8 ${action.color}`} />
                    <span className="text-xs sm:text-sm font-medium text-center">
                      {action.label}
                    </span>
                  </Link>
                ))}
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
