import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions, hasPrivilege } from "@/lib/auth";
import { redirect } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatCurrency, formatDate } from "@/lib/utils";
import {
  Users,
  Package,
  CreditCard,
  TrendingUp,
  AlertTriangle,
  CheckCircle,
} from "lucide-react";

async function getReportData() {
  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

  const [
    totalCustomers,
    activeCustomers,
    inactiveCustomers,
    totalSubscriptions,
    activeSubscriptions,
    suspendedSubscriptions,
    cancelledSubscriptions,
    paymentsThisMonth,
    allPayments,
    areaBreakdown,
    packageBreakdown,
    unpaidCustomers,
  ] = await Promise.all([
    prisma.customer.count(),
    prisma.customer.count({ where: { isActive: true } }),
    prisma.customer.count({ where: { isActive: false } }),
    prisma.subscription.count(),
    prisma.subscription.count({ where: { status: "active" } }),
    prisma.subscription.count({ where: { status: "suspended" } }),
    prisma.subscription.count({ where: { status: "cancelled" } }),
    prisma.payment.aggregate({
      _sum: { amount: true },
      _count: true,
      where: { paidAt: { gte: startOfMonth } },
    }),
    prisma.payment.aggregate({ _sum: { amount: true }, _count: true }),
    prisma.customer.groupBy({
      by: ["area"],
      _count: true,
      where: { area: { not: "" } },
      orderBy: { _count: { area: "desc" } },
    }),
    prisma.package.findMany({
      include: {
        _count: { select: { subscriptions: true } },
        subscriptions: {
          where: { status: "active" },
          select: { id: true },
        },
      },
      where: { isActive: true },
      orderBy: { name: "asc" },
    }),
    prisma.subscription.findMany({
      where: {
        status: "active",
        payments: { none: { paidAt: { gte: startOfMonth } } },
      },
      include: {
        customer: true,
        package: true,
        payments: { orderBy: { paidAt: "desc" }, take: 1 },
      },
      orderBy: { customer: { name: "asc" } },
    }),
  ]);

  return {
    totalCustomers,
    activeCustomers,
    inactiveCustomers,
    totalSubscriptions,
    activeSubscriptions,
    suspendedSubscriptions,
    cancelledSubscriptions,
    collectedThisMonth: paymentsThisMonth._sum.amount || 0,
    paymentsThisMonthCount: paymentsThisMonth._count,
    totalCollected: allPayments._sum.amount || 0,
    totalPaymentsCount: allPayments._count,
    areaBreakdown,
    packageBreakdown: packageBreakdown.map((p) => ({
      name: p.name,
      monthlyRental: p.monthlyRental,
      totalSubscribers: p._count.subscriptions,
      activeSubscribers: p.subscriptions.length,
    })),
    unpaidCustomers,
  };
}

export default async function ReportsPage() {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login");
  if (!hasPrivilege(session.user.privileges, "reports")) redirect("/dashboard");

  const data = await getReportData();

  const monthlyExpectedRevenue = data.packageBreakdown.reduce(
    (sum, p) => sum + p.monthlyRental * p.activeSubscribers,
    0
  );

  return (
    <div className="space-y-4 sm:space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">Reports</h1>
        <p className="text-muted-foreground mt-1 text-sm">Overview and analytics</p>
      </div>

      {/* Summary Cards */}
      <div className="grid gap-3 sm:gap-4 grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="p-3 sm:p-4">
            <div className="flex items-center gap-2 sm:gap-3">
              <div className="bg-blue-50 p-2 sm:p-2.5 rounded-xl flex-shrink-0">
                <Users className="w-4 h-4 sm:w-5 sm:h-5 text-blue-600" />
              </div>
              <div className="min-w-0">
                <p className="text-xs sm:text-sm text-muted-foreground">Customers</p>
                <p className="text-lg sm:text-xl font-bold">{data.totalCustomers}</p>
                <p className="text-xs text-muted-foreground truncate">
                  {data.activeCustomers} active
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-3 sm:p-4">
            <div className="flex items-center gap-2 sm:gap-3">
              <div className="bg-green-50 p-2 sm:p-2.5 rounded-xl flex-shrink-0">
                <CheckCircle className="w-4 h-4 sm:w-5 sm:h-5 text-green-600" />
              </div>
              <div className="min-w-0">
                <p className="text-xs sm:text-sm text-muted-foreground">Subscriptions</p>
                <p className="text-lg sm:text-xl font-bold">{data.activeSubscriptions}</p>
                <p className="text-xs text-muted-foreground truncate">
                  {data.suspendedSubscriptions} susp.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-3 sm:p-4">
            <div className="flex items-center gap-2 sm:gap-3">
              <div className="bg-purple-50 p-2 sm:p-2.5 rounded-xl flex-shrink-0">
                <CreditCard className="w-4 h-4 sm:w-5 sm:h-5 text-purple-600" />
              </div>
              <div className="min-w-0">
                <p className="text-xs sm:text-sm text-muted-foreground">This Month</p>
                <p className="text-lg sm:text-xl font-bold">{formatCurrency(data.collectedThisMonth)}</p>
                <p className="text-xs text-muted-foreground">{data.paymentsThisMonthCount} pmts</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-3 sm:p-4">
            <div className="flex items-center gap-2 sm:gap-3">
              <div className="bg-orange-50 p-2 sm:p-2.5 rounded-xl flex-shrink-0">
                <TrendingUp className="w-4 h-4 sm:w-5 sm:h-5 text-orange-600" />
              </div>
              <div className="min-w-0">
                <p className="text-xs sm:text-sm text-muted-foreground">Expected</p>
                <p className="text-lg sm:text-xl font-bold">{formatCurrency(monthlyExpectedRevenue)}</p>
                <p className="text-xs text-muted-foreground">Monthly</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 sm:gap-6 lg:grid-cols-2">
        {/* Package Breakdown */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base sm:text-lg flex items-center gap-2">
              <Package className="w-5 h-5" /> Package Breakdown
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0 sm:px-6 sm:pb-6">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Package</TableHead>
                    <TableHead className="text-right">Monthly</TableHead>
                    <TableHead className="text-right">Active</TableHead>
                    <TableHead className="text-right hidden sm:table-cell">Revenue</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.packageBreakdown.map((pkg) => (
                    <TableRow key={pkg.name}>
                      <TableCell className="font-medium text-sm">{pkg.name}</TableCell>
                      <TableCell className="text-right text-sm">{formatCurrency(pkg.monthlyRental)}</TableCell>
                      <TableCell className="text-right text-sm">{pkg.activeSubscribers}</TableCell>
                      <TableCell className="text-right font-semibold text-sm hidden sm:table-cell">
                        {formatCurrency(pkg.monthlyRental * pkg.activeSubscribers)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>

        {/* Area Breakdown */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base sm:text-lg flex items-center gap-2">
              <Users className="w-5 h-5" /> Customers by Area
            </CardTitle>
          </CardHeader>
          <CardContent>
            {data.areaBreakdown.length === 0 ? (
              <p className="text-muted-foreground text-center py-4 text-sm">No area data available</p>
            ) : (
              <div className="space-y-3">
                {data.areaBreakdown.map((area) => (
                  <div key={area.area} className="flex items-center justify-between gap-2">
                    <span className="text-xs sm:text-sm font-medium truncate">{area.area}</span>
                    <div className="flex items-center gap-2 flex-shrink-0">
                      <div
                        className="h-2 bg-blue-500 rounded-full"
                        style={{
                          width: `${Math.max(20, (area._count / data.totalCustomers) * 150)}px`,
                        }}
                      />
                      <span className="text-xs sm:text-sm font-semibold w-6 text-right">{area._count}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Unpaid This Month */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base sm:text-lg flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-yellow-600" />
            Unpaid This Month ({data.unpaidCustomers.length})
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0 sm:px-6 sm:pb-6">
          {data.unpaidCustomers.length === 0 ? (
            <p className="text-muted-foreground text-center py-4 text-sm px-4">
              All active subscribers have paid this month
            </p>
          ) : (
            <>
              {/* Desktop table */}
              <div className="hidden md:block overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Customer</TableHead>
                      <TableHead>Package</TableHead>
                      <TableHead className="hidden lg:table-cell">Agreement #</TableHead>
                      <TableHead>Monthly Due</TableHead>
                      <TableHead className="hidden lg:table-cell">Last Payment</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {data.unpaidCustomers.map((sub) => (
                      <TableRow key={sub.id}>
                        <TableCell className="font-medium">{sub.customer.name}</TableCell>
                        <TableCell>{sub.package.name}</TableCell>
                        <TableCell className="hidden lg:table-cell font-mono text-sm">
                          {sub.customer.agreementNumber || "-"}
                        </TableCell>
                        <TableCell className="font-semibold text-red-600">
                          {formatCurrency(sub.package.monthlyRental)}
                        </TableCell>
                        <TableCell className="hidden lg:table-cell text-sm">
                          {sub.payments[0] ? formatDate(sub.payments[0].paidAt) : "Never"}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              {/* Mobile card list */}
              <div className="md:hidden divide-y">
                {data.unpaidCustomers.map((sub) => (
                  <div key={sub.id} className="p-3 sm:p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <p className="font-medium text-sm">{sub.customer.name}</p>
                        <p className="text-xs text-muted-foreground">{sub.package.name}</p>
                        {sub.customer.agreementNumber && (
                          <p className="text-xs text-muted-foreground font-mono">
                            {sub.customer.agreementNumber}
                          </p>
                        )}
                        <p className="text-xs text-muted-foreground mt-0.5">
                          Last: {sub.payments[0] ? formatDate(sub.payments[0].paidAt) : "Never"}
                        </p>
                      </div>
                      <span className="font-semibold text-red-600 text-sm flex-shrink-0">
                        {formatCurrency(sub.package.monthlyRental)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
