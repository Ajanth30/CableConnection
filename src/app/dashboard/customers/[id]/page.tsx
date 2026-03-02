import { notFound } from "next/navigation";
import { getCustomerById } from "@/app/actions/customers";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatCurrency, formatDate } from "@/lib/utils";
import { ArrowLeft, User, MapPin, Phone, Hash } from "lucide-react";
import Link from "next/link";

export default async function CustomerDetailPage({ params }: { params: { id: string } }) {
  const customer = await getCustomerById(params.id);
  if (!customer) notFound();

  const totalPaid = customer.subscriptions.reduce(
    (sum, sub) => sum + sub.payments.reduce((s, p) => s + p.amount, 0),
    0
  );

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="flex items-start gap-3 sm:gap-4">
        <Link href="/dashboard/customers">
          <Button variant="ghost" size="icon" className="flex-shrink-0 mt-1">
            <ArrowLeft className="w-5 h-5" />
          </Button>
        </Link>
        <div className="min-w-0 flex-1">
          <div className="flex flex-col sm:flex-row sm:items-center gap-2">
            <h1 className="text-xl sm:text-3xl font-bold text-gray-900 truncate">{customer.name}</h1>
            <Badge variant={customer.isActive ? "success" : "destructive"} className="w-fit">
              {customer.isActive ? "Active" : "Inactive"}
            </Badge>
          </div>
          <p className="text-muted-foreground text-sm">Customer Details</p>
        </div>
      </div>

      <div className="grid gap-4 sm:gap-6 md:grid-cols-2">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base sm:text-lg">Personal Information</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 sm:space-y-4">
            <div className="flex items-center gap-3">
              <User className="w-4 h-4 sm:w-5 sm:h-5 text-muted-foreground flex-shrink-0" />
              <div className="min-w-0">
                <p className="text-xs sm:text-sm text-muted-foreground">Name</p>
                <p className="font-medium text-sm sm:text-base truncate">{customer.name}</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <MapPin className="w-4 h-4 sm:w-5 sm:h-5 text-muted-foreground flex-shrink-0 mt-0.5" />
              <div className="min-w-0">
                <p className="text-xs sm:text-sm text-muted-foreground">Address</p>
                <p className="font-medium text-sm sm:text-base break-words">{customer.address || "N/A"}</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Phone className="w-4 h-4 sm:w-5 sm:h-5 text-muted-foreground flex-shrink-0" />
              <div className="min-w-0">
                <p className="text-xs sm:text-sm text-muted-foreground">Telephone</p>
                <p className="font-medium text-sm sm:text-base">{customer.telephone || "N/A"}</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Hash className="w-4 h-4 sm:w-5 sm:h-5 text-muted-foreground flex-shrink-0 mt-0.5" />
              <div className="min-w-0">
                <p className="text-xs sm:text-sm text-muted-foreground">Agreement / Card / House #</p>
                <p className="font-medium font-mono text-xs sm:text-sm break-all">
                  {customer.agreementNumber || "-"} / {customer.cardNumber || "-"} / {customer.houseNumber || "-"}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base sm:text-lg">Summary</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-3 sm:gap-4">
              <div className="bg-blue-50 p-3 sm:p-4 rounded-lg">
                <p className="text-xs sm:text-sm text-blue-600 font-medium">Subscriptions</p>
                <p className="text-xl sm:text-2xl font-bold text-blue-700">{customer.subscriptions.length}</p>
              </div>
              <div className="bg-green-50 p-3 sm:p-4 rounded-lg">
                <p className="text-xs sm:text-sm text-green-600 font-medium">Total Paid</p>
                <p className="text-xl sm:text-2xl font-bold text-green-700">{formatCurrency(totalPaid)}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {customer.subscriptions.map((sub) => (
        <Card key={sub.id}>
          <CardHeader className="pb-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <CardTitle className="text-base sm:text-lg">
                {sub.package.name}
                <span className="text-xs sm:text-sm font-normal text-muted-foreground ml-2">
                  ({formatCurrency(sub.package.monthlyRental)}/month)
                </span>
              </CardTitle>
              <Badge
                variant={
                  sub.status === "active" ? "success" : sub.status === "suspended" ? "warning" : "destructive"
                }
              >
                {sub.status}
              </Badge>
            </div>
          </CardHeader>
          <CardContent>
            <p className="text-xs sm:text-sm text-muted-foreground mb-3 sm:mb-4">
              Started: {formatDate(sub.startDate)}
              {sub.endDate && ` | Ended: ${formatDate(sub.endDate)}`}
            </p>
            {sub.payments.length > 0 ? (
              <>
                {/* Desktop table */}
                <div className="hidden sm:block overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Date</TableHead>
                        <TableHead>Amount</TableHead>
                        <TableHead>Reference</TableHead>
                        <TableHead>Method</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {sub.payments.map((payment) => (
                        <TableRow key={payment.id}>
                          <TableCell className="text-sm">{formatDate(payment.paidAt)}</TableCell>
                          <TableCell className="font-medium text-sm">{formatCurrency(payment.amount)}</TableCell>
                          <TableCell className="font-mono text-sm">{payment.referenceNo || "-"}</TableCell>
                          <TableCell>
                            <Badge variant="outline">{payment.paymentMethod}</Badge>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>

                {/* Mobile list */}
                <div className="sm:hidden divide-y border rounded-lg">
                  {sub.payments.map((payment) => (
                    <div key={payment.id} className="p-3">
                      <div className="flex items-center justify-between">
                        <span className="text-xs text-muted-foreground">{formatDate(payment.paidAt)}</span>
                        <span className="font-medium text-sm">{formatCurrency(payment.amount)}</span>
                      </div>
                      <div className="flex items-center gap-2 mt-1">
                        <Badge variant="outline" className="text-xs">{payment.paymentMethod}</Badge>
                        {payment.referenceNo && (
                          <span className="text-xs text-muted-foreground font-mono">{payment.referenceNo}</span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <p className="text-sm text-muted-foreground text-center py-4">No payments recorded</p>
            )}
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
