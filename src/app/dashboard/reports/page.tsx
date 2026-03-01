import { prisma } from "@/lib/prisma";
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
  XCircle,
  Pause,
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
  const data = await getReportData();

  const monthlyExpectedRevenue = data.packageBreakdown.reduce(
    (sum, p) => sum + p.monthlyRental * p.activeSubscribers,
    0
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Reports</h1>
        <p className="text-muted-foreground mt-1">Overview and analytics</p>
      </div>

      {/* Summary Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="bg-blue-50 p-2.5 rounded-xl">
                <Users className="w-5 h-5 text-blue-600" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Customers</p>
                <p className="text-xl font-bold">{data.totalCustomers}</p>
                <p className="text-xs text-muted-foreground">
                  {data.activeCustomers} active, {data.inactiveCustomers} inactive
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="bg-green-50 p-2.5 rounded-xl">
                <CheckCircle className="w-5 h-5 text-green-600" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Subscriptions</p>
                <p className="text-xl font-bold">{data.activeSubscriptions}</p>
                <p className="text-xs text-muted-foreground">
                  {data.suspendedSubscriptions} suspended, {data.cancelledSubscriptions} cancelled
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="bg-purple-50 p-2.5 rounded-xl">
                <CreditCard className="w-5 h-5 text-purple-600" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Collected This Month</p>
                <p className="text-xl font-bold">{formatCurrency(data.collectedThisMonth)}</p>
                <p className="text-xs text-muted-foreground">{data.paymentsThisMonthCount} payments</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="bg-orange-50 p-2.5 rounded-xl">
                <TrendingUp className="w-5 h-5 text-orange-600" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Monthly Expected</p>
                <p className="text-xl font-bold">{formatCurrency(monthlyExpectedRevenue)}</p>
                <p className="text-xs text-muted-foreground">From active subscriptions</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Package Breakdown */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <Package className="w-5 h-5" /> Package Breakdown
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Package</TableHead>
                  <TableHead className="text-right">Monthly</TableHead>
                  <TableHead className="text-right">Active</TableHead>
                  <TableHead className="text-right">Revenue</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.packageBreakdown.map((pkg) => (
                  <TableRow key={pkg.name}>
                    <TableCell className="font-medium">{pkg.name}</TableCell>
                    <TableCell className="text-right">{formatCurrency(pkg.monthlyRental)}</TableCell>
                    <TableCell className="text-right">{pkg.activeSubscribers}</TableCell>
                    <TableCell className="text-right font-semibold">
                      {formatCurrency(pkg.monthlyRental * pkg.activeSubscribers)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        {/* Area Breakdown */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <Users className="w-5 h-5" /> Customers by Area
            </CardTitle>
          </CardHeader>
          <CardContent>
            {data.areaBreakdown.length === 0 ? (
              <p className="text-muted-foreground text-center py-4 text-sm">No area data available</p>
            ) : (
              <div className="space-y-3">
                {data.areaBreakdown.map((area) => (
                  <div key={area.area} className="flex items-center justify-between">
                    <span className="text-sm font-medium">{area.area}</span>
                    <div className="flex items-center gap-2">
                      <div
                        className="h-2 bg-blue-500 rounded-full"
                        style={{
                          width: `${Math.max(20, (area._count / data.totalCustomers) * 200)}px`,
                        }}
                      />
                      <span className="text-sm font-semibold w-8 text-right">{area._count}</span>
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
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-yellow-600" />
            Unpaid This Month ({data.unpaidCustomers.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          {data.unpaidCustomers.length === 0 ? (
            <p className="text-muted-foreground text-center py-4 text-sm">
              All active subscribers have paid this month
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Customer</TableHead>
                  <TableHead>Package</TableHead>
                  <TableHead className="hidden md:table-cell">Agreement #</TableHead>
                  <TableHead>Monthly Due</TableHead>
                  <TableHead className="hidden md:table-cell">Last Payment</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.unpaidCustomers.map((sub) => (
                  <TableRow key={sub.id}>
                    <TableCell className="font-medium">{sub.customer.name}</TableCell>
                    <TableCell>{sub.package.name}</TableCell>
                    <TableCell className="hidden md:table-cell font-mono text-sm">
                      {sub.customer.agreementNumber || "-"}
                    </TableCell>
                    <TableCell className="font-semibold text-red-600">
                      {formatCurrency(sub.package.monthlyRental)}
                    </TableCell>
                    <TableCell className="hidden md:table-cell text-sm">
                      {sub.payments[0]
                        ? `${formatDate(sub.payments[0].paidAt)}`
                        : "Never"}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
