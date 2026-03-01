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
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Payments</h1>
          <p className="text-muted-foreground mt-1">Record and track customer payments</p>
        </div>
        <Button onClick={openCreate} className="gap-2">
          <Plus className="w-4 h-4" /> Record Payment
        </Button>
      </div>

      {summary && (
        <div className="grid gap-4 sm:grid-cols-3">
          <Card>
            <CardContent className="p-4 flex items-center gap-4">
              <div className="bg-green-50 p-3 rounded-xl">
                <DollarSign className="w-6 h-6 text-green-600" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">This Month</p>
                <p className="text-xl font-bold">{formatCurrency(summary.thisMonth.amount)}</p>
                <p className="text-xs text-muted-foreground">{summary.thisMonth.count} payments</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 flex items-center gap-4">
              <div className="bg-blue-50 p-3 rounded-xl">
                <Calendar className="w-6 h-6 text-blue-600" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Last Month</p>
                <p className="text-xl font-bold">{formatCurrency(summary.lastMonth.amount)}</p>
                <p className="text-xs text-muted-foreground">{summary.lastMonth.count} payments</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 flex items-center gap-4">
              <div className="bg-purple-50 p-3 rounded-xl">
                <TrendingUp className="w-6 h-6 text-purple-600" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">All Time</p>
                <p className="text-xl font-bold">{formatCurrency(summary.total.amount)}</p>
                <p className="text-xs text-muted-foreground">{summary.total.count} payments</p>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      <Card>
        <CardContent className="p-4">
          <div className="flex gap-3">
            <Input
              placeholder="Search by customer name, agreement # or reference..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && load()}
              className="flex-1"
            />
            <Button onClick={load} variant="secondary" className="gap-2">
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
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Customer</TableHead>
                  <TableHead>Package</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead className="hidden md:table-cell">Method</TableHead>
                  <TableHead className="hidden md:table-cell">Reference</TableHead>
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
                    <TableCell className="hidden md:table-cell">
                      <Badge variant="outline">{p.paymentMethod}</Badge>
                    </TableCell>
                    <TableCell className="hidden md:table-cell font-mono text-sm">
                      {p.referenceNo || "-"}
                    </TableCell>
                    <TableCell className="text-sm">{formatDate(p.paidAt)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Record Payment Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Record Payment</DialogTitle>
            <DialogDescription>Search for a customer and record their payment</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            {!selectedSub ? (
              <>
                <div className="flex gap-2">
                  <Input
                    placeholder="Search customer by name, phone or agreement #..."
                    value={subSearch}
                    onChange={(e) => setSubSearch(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && searchSubs()}
                  />
                  <Button variant="secondary" onClick={searchSubs}>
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
                        <div className="flex justify-between items-start">
                          <div>
                            <p className="font-medium">{sub.customer.name}</p>
                            <p className="text-xs text-muted-foreground">
                              {sub.package.name} &middot; {sub.customer.agreementNumber}
                            </p>
                          </div>
                          <p className="font-semibold text-sm">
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
                <div className="bg-blue-50 p-4 rounded-lg">
                  <div className="flex justify-between items-start">
                    <div>
                      <p className="font-bold">{selectedSub.customer.name}</p>
                      <p className="text-sm text-muted-foreground">{selectedSub.package.name}</p>
                      <p className="text-xs text-muted-foreground font-mono">
                        Agr: {selectedSub.customer.agreementNumber}
                      </p>
                    </div>
                    <Button variant="ghost" size="sm" onClick={() => setSelectedSub(null)}>
                      Change
                    </Button>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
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
                <div className="grid grid-cols-2 gap-4">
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
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
            {selectedSub && (
              <Button onClick={handleSave} disabled={isPending}>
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
