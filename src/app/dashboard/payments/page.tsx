"use client";

import { useState, useEffect, useTransition } from "react";
import {
  getPayments,
  createPayment,
  getSubscriptionsForPayment,
  getPaymentSummary,
} from "@/app/actions/payments";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useToast } from "@/hooks/use-toast";
import {
  Plus,
  Search,
  Loader2,
  CreditCard,
  DollarSign,
  TrendingUp,
  Calendar,
} from "lucide-react";
import { formatCurrency, formatDate } from "@/lib/utils";
import { useSearchParams } from "next/navigation";

type Payment = Awaited<ReturnType<typeof getPayments>>[0];
type SubOption = Awaited<ReturnType<typeof getSubscriptionsForPayment>>[0];
type Summary = Awaited<ReturnType<typeof getPaymentSummary>>;

export default function PaymentsPage() {
  const { toast } = useToast();
  const searchParams = useSearchParams();
  const [payments, setPayments] = useState<Payment[]>([]);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [search, setSearch] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [subscriptions, setSubscriptions] = useState<SubOption[]>([]);
  const [subSearch, setSubSearch] = useState("");
  const [selectedSub, setSelectedSub] = useState<SubOption | null>(null);
  const [form, setForm] = useState({ amount: "", referenceNo: "", chequeNo: "", paymentMethod: "cash" });
  const [isPending, startTransition] = useTransition();
  const [loading, setLoading] = useState(true);

  const load = () => {
    startTransition(async () => {
      setLoading(true);
      const [data, sum] = await Promise.all([getPayments(search || undefined), getPaymentSummary()]);
      setPayments(data);
      setSummary(sum);
      setLoading(false);
    });
  };

  useEffect(() => { load(); }, []);

  useEffect(() => {
    if (searchParams.get("action") === "new") openCreate();
  }, [searchParams]);

  const openCreate = async () => {
    const subs = await getSubscriptionsForPayment();
    setSubscriptions(subs);
    setSelectedSub(null);
    setSubSearch("");
    setForm({ amount: "", referenceNo: "", chequeNo: "", paymentMethod: "cash" });
    setDialogOpen(true);
  };

  const searchSubs = async () => {
    const subs = await getSubscriptionsForPayment(subSearch || undefined);
    setSubscriptions(subs);
  };

  const selectSubscription = (sub: SubOption) => {
    setSelectedSub(sub);
    setForm({ ...form, amount: sub.package.monthlyRental.toString() });
  };

  const handleSave = () => {
    if (!selectedSub || !form.amount) {
      toast({ title: "Select a subscription and enter amount", variant: "destructive" });
      return;
    }
    startTransition(async () => {
      try {
        await createPayment({
          subscriptionId: selectedSub.id,
          amount: parseFloat(form.amount),
          referenceNo: form.referenceNo,
          chequeNo: form.chequeNo,
          paymentMethod: form.paymentMethod,
        });
        toast({ title: "Payment recorded successfully", variant: "success" as any });
        setDialogOpen(false);
        load();
      } catch (e: any) {
        toast({ title: "Error", description: e.message, variant: "destructive" });
      }
    });
  };

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">Payments</h1>
          <p className="text-muted-foreground mt-1 text-sm">Record and track customer payments</p>
        </div>
        <Button onClick={openCreate} className="gap-2 w-full sm:w-auto">
          <Plus className="w-4 h-4" /> Record Payment
        </Button>
      </div>

      {summary && (
        <div className="grid gap-3 sm:gap-4 grid-cols-1 sm:grid-cols-3">
          <Card>
            <CardContent className="p-3 sm:p-4 flex items-center gap-3 sm:gap-4">
              <div className="bg-green-50 p-2.5 sm:p-3 rounded-xl flex-shrink-0">
                <DollarSign className="w-5 h-5 sm:w-6 sm:h-6 text-green-600" />
              </div>
              <div className="min-w-0">
                <p className="text-xs sm:text-sm text-muted-foreground">This Month</p>
                <p className="text-lg sm:text-xl font-bold">{formatCurrency(summary.thisMonth.amount)}</p>
                <p className="text-xs text-muted-foreground">{summary.thisMonth.count} payments</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-3 sm:p-4 flex items-center gap-3 sm:gap-4">
              <div className="bg-blue-50 p-2.5 sm:p-3 rounded-xl flex-shrink-0">
                <Calendar className="w-5 h-5 sm:w-6 sm:h-6 text-blue-600" />
              </div>
              <div className="min-w-0">
                <p className="text-xs sm:text-sm text-muted-foreground">Last Month</p>
                <p className="text-lg sm:text-xl font-bold">{formatCurrency(summary.lastMonth.amount)}</p>
                <p className="text-xs text-muted-foreground">{summary.lastMonth.count} payments</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-3 sm:p-4 flex items-center gap-3 sm:gap-4">
              <div className="bg-purple-50 p-2.5 sm:p-3 rounded-xl flex-shrink-0">
                <TrendingUp className="w-5 h-5 sm:w-6 sm:h-6 text-purple-600" />
              </div>
              <div className="min-w-0">
                <p className="text-xs sm:text-sm text-muted-foreground">All Time</p>
                <p className="text-lg sm:text-xl font-bold">{formatCurrency(summary.total.amount)}</p>
                <p className="text-xs text-muted-foreground">{summary.total.count} payments</p>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      <Card>
        <CardContent className="p-3 sm:p-4">
          <div className="flex flex-col sm:flex-row gap-2 sm:gap-3">
            <Input
              placeholder="Search by customer name, agreement # or reference..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && load()}
              className="flex-1"
            />
            <Button onClick={load} variant="secondary" className="gap-2 w-full sm:w-auto">
              <Search className="w-4 h-4" /> Search
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-0">
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
            </div>
          ) : payments.length === 0 ? (
            <div className="text-center py-12">
              <CreditCard className="w-12 h-12 text-muted-foreground mx-auto mb-3" />
              <p className="text-muted-foreground">No payments found</p>
            </div>
          ) : (
            <>
              {/* Desktop table */}
              <div className="hidden md:block overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Customer</TableHead>
                      <TableHead>Package</TableHead>
                      <TableHead>Amount</TableHead>
                      <TableHead>Method</TableHead>
                      <TableHead className="hidden lg:table-cell">Reference</TableHead>
                      <TableHead>Date</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {payments.map((p) => (
                      <TableRow key={p.id}>
                        <TableCell>
                          <div>
                            <p className="font-medium">{p.subscription.customer.name}</p>
                            <p className="text-xs text-muted-foreground font-mono">
                              {p.subscription.customer.agreementNumber}
                            </p>
                          </div>
                        </TableCell>
                        <TableCell>{p.subscription.package.name}</TableCell>
                        <TableCell className="font-semibold text-green-600">
                          {formatCurrency(p.amount)}
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline">{p.paymentMethod}</Badge>
                        </TableCell>
                        <TableCell className="hidden lg:table-cell font-mono text-sm">
                          {p.referenceNo || "-"}
                        </TableCell>
                        <TableCell className="text-sm">{formatDate(p.paidAt)}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              {/* Mobile card list */}
              <div className="md:hidden divide-y">
                {payments.map((p) => (
                  <div key={p.id} className="p-3 sm:p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <p className="font-medium text-sm">{p.subscription.customer.name}</p>
                        <p className="text-xs text-muted-foreground">
                          {p.subscription.package.name}
                        </p>
                        <div className="flex items-center gap-2 mt-1 flex-wrap">
                          <Badge variant="outline" className="text-xs">{p.paymentMethod}</Badge>
                          <span className="text-xs text-muted-foreground">{formatDate(p.paidAt)}</span>
                        </div>
                        {p.referenceNo && (
                          <p className="text-xs text-muted-foreground font-mono mt-0.5">
                            Ref: {p.referenceNo}
                          </p>
                        )}
                      </div>
                      <span className="font-semibold text-green-600 text-sm flex-shrink-0">
                        {formatCurrency(p.amount)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </CardContent>
      </Card>

      {/* Record Payment Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Record Payment</DialogTitle>
            <DialogDescription>Search for a customer and record their payment</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            {!selectedSub ? (
              <>
                <div className="flex gap-2">
                  <Input
                    placeholder="Search customer..."
                    value={subSearch}
                    onChange={(e) => setSubSearch(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && searchSubs()}
                    className="flex-1"
                  />
                  <Button variant="secondary" onClick={searchSubs} className="flex-shrink-0">
                    <Search className="w-4 h-4" />
                  </Button>
                </div>
                <div className="max-h-60 overflow-auto space-y-2">
                  {subscriptions.length === 0 ? (
                    <p className="text-sm text-muted-foreground text-center py-4">
                      No active subscriptions found
                    </p>
                  ) : (
                    subscriptions.map((sub) => (
                      <button
                        key={sub.id}
                        onClick={() => selectSubscription(sub)}
                        className="w-full text-left p-3 rounded-lg border hover:bg-blue-50 hover:border-blue-200 transition-colors"
                      >
                        <div className="flex justify-between items-start gap-2">
                          <div className="min-w-0 flex-1">
                            <p className="font-medium text-sm">{sub.customer.name}</p>
                            <p className="text-xs text-muted-foreground truncate">
                              {sub.package.name} &middot; {sub.customer.agreementNumber}
                            </p>
                          </div>
                          <p className="font-semibold text-sm flex-shrink-0">
                            {formatCurrency(sub.package.monthlyRental)}/mo
                          </p>
                        </div>
                        {sub.payments[0] && (
                          <p className="text-xs text-muted-foreground mt-1">
                            Last paid: {formatCurrency(sub.payments[0].amount)} on{" "}
                            {formatDate(sub.payments[0].paidAt)}
                          </p>
                        )}
                      </button>
                    ))
                  )}
                </div>
              </>
            ) : (
              <>
                <div className="bg-blue-50 p-3 sm:p-4 rounded-lg">
                  <div className="flex justify-between items-start gap-2">
                    <div className="min-w-0">
                      <p className="font-bold text-sm sm:text-base">{selectedSub.customer.name}</p>
                      <p className="text-sm text-muted-foreground">{selectedSub.package.name}</p>
                      <p className="text-xs text-muted-foreground font-mono">
                        Agr: {selectedSub.customer.agreementNumber}
                      </p>
                    </div>
                    <Button variant="ghost" size="sm" onClick={() => setSelectedSub(null)} className="flex-shrink-0">
                      Change
                    </Button>
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Amount *</Label>
                    <Input
                      type="number"
                      step="0.01"
                      value={form.amount}
                      onChange={(e) => setForm({ ...form, amount: e.target.value })}
                      placeholder="0.00"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Payment Method</Label>
                    <Select value={form.paymentMethod} onValueChange={(v) => setForm({ ...form, paymentMethod: v })}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="cash">Cash</SelectItem>
                        <SelectItem value="cheque">Cheque</SelectItem>
                        <SelectItem value="card">Card</SelectItem>
                        <SelectItem value="transfer">Transfer</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Reference No</Label>
                    <Input
                      value={form.referenceNo}
                      onChange={(e) => setForm({ ...form, referenceNo: e.target.value })}
                      placeholder="Ref #"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Cheque No</Label>
                    <Input
                      value={form.chequeNo}
                      onChange={(e) => setForm({ ...form, chequeNo: e.target.value })}
                      placeholder="Cheque #"
                      disabled={form.paymentMethod !== "cheque"}
                    />
                  </div>
                </div>
              </>
            )}
          </div>
          <DialogFooter className="flex-col sm:flex-row gap-2">
            <Button variant="outline" onClick={() => setDialogOpen(false)} className="w-full sm:w-auto">
              Cancel
            </Button>
            {selectedSub && (
              <Button onClick={handleSave} disabled={isPending} className="w-full sm:w-auto">
                {isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                Pay Now
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
