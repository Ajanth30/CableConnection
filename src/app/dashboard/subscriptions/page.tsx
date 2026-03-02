"use client";

import { useState, useEffect, useTransition } from "react";
import {
  getSubscriptions,
  createSubscription,
  updateSubscriptionStatus,
  getCustomersForSelect,
  getPackagesForSelect,
} from "@/app/actions/subscriptions";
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
import { Plus, Search, Loader2, Link as LinkIcon, Play, Pause, XCircle } from "lucide-react";
import { formatCurrency, formatDate } from "@/lib/utils";
import { useSearchParams } from "next/navigation";

type Sub = Awaited<ReturnType<typeof getSubscriptions>>[0];
type CustomerOption = Awaited<ReturnType<typeof getCustomersForSelect>>[0];
type PackageOption = Awaited<ReturnType<typeof getPackagesForSelect>>[0];

export default function SubscriptionsPage() {
  const { toast } = useToast();
  const searchParams = useSearchParams();
  const [subscriptions, setSubs] = useState<Sub[]>([]);
  const [search, setSearch] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [customers, setCustomers] = useState<CustomerOption[]>([]);
  const [packages, setPackages] = useState<PackageOption[]>([]);
  const [form, setForm] = useState({ customerId: "", packageId: "", startDate: new Date().toISOString().split("T")[0] });
  const [isPending, startTransition] = useTransition();
  const [loading, setLoading] = useState(true);

  const load = () => {
    startTransition(async () => {
      setLoading(true);
      const data = await getSubscriptions(search || undefined);
      setSubs(data);
      setLoading(false);
    });
  };

  useEffect(() => { load(); }, []);

  useEffect(() => {
    if (searchParams.get("action") === "new") openCreate();
  }, [searchParams]);

  const openCreate = async () => {
    const [c, p] = await Promise.all([getCustomersForSelect(), getPackagesForSelect()]);
    setCustomers(c);
    setPackages(p);
    setForm({ customerId: "", packageId: "", startDate: new Date().toISOString().split("T")[0] });
    setDialogOpen(true);
  };

  const handleSave = () => {
    if (!form.customerId || !form.packageId) {
      toast({ title: "Select a customer and package", variant: "destructive" });
      return;
    }
    startTransition(async () => {
      try {
        await createSubscription(form);
        toast({ title: "Subscription created", variant: "success" as any });
        setDialogOpen(false);
        load();
      } catch (e: any) {
        toast({ title: "Error", description: e.message, variant: "destructive" });
      }
    });
  };

  const handleStatusChange = (id: string, status: string) => {
    startTransition(async () => {
      try {
        await updateSubscriptionStatus(id, status);
        toast({ title: `Subscription ${status}`, variant: "success" as any });
        load();
      } catch (e: any) {
        toast({ title: "Error", description: e.message, variant: "destructive" });
      }
    });
  };

  const statusColor = (s: string) => {
    switch (s) {
      case "active": return "success" as const;
      case "suspended": return "warning" as const;
      default: return "destructive" as const;
    }
  };

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">Subscriptions</h1>
          <p className="text-muted-foreground mt-1 text-sm">Manage customer subscriptions</p>
        </div>
        <Button onClick={openCreate} className="gap-2 w-full sm:w-auto">
          <Plus className="w-4 h-4" /> New Subscription
        </Button>
      </div>

      <Card>
        <CardContent className="p-3 sm:p-4">
          <div className="flex flex-col sm:flex-row gap-2 sm:gap-3">
            <Input
              placeholder="Search by customer name or agreement #..."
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
          ) : subscriptions.length === 0 ? (
            <div className="text-center py-12">
              <LinkIcon className="w-12 h-12 text-muted-foreground mx-auto mb-3" />
              <p className="text-muted-foreground">No subscriptions found</p>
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
                      <TableHead>Monthly</TableHead>
                      <TableHead className="hidden lg:table-cell">Start Date</TableHead>
                      <TableHead className="hidden lg:table-cell">Last Payment</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {subscriptions.map((sub) => (
                      <TableRow key={sub.id}>
                        <TableCell>
                          <div>
                            <p className="font-medium">{sub.customer.name}</p>
                            <p className="text-xs text-muted-foreground font-mono">{sub.customer.agreementNumber}</p>
                          </div>
                        </TableCell>
                        <TableCell>{sub.package.name}</TableCell>
                        <TableCell>{formatCurrency(sub.package.monthlyRental)}</TableCell>
                        <TableCell className="hidden lg:table-cell">{formatDate(sub.startDate)}</TableCell>
                        <TableCell className="hidden lg:table-cell">
                          {sub.payments[0] ? (
                            <span className="text-sm">
                              {formatCurrency(sub.payments[0].amount)} on {formatDate(sub.payments[0].paidAt)}
                            </span>
                          ) : (
                            <span className="text-sm text-muted-foreground">No payment</span>
                          )}
                        </TableCell>
                        <TableCell>
                          <Badge variant={statusColor(sub.status)}>{sub.status}</Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end gap-1">
                            {sub.status === "active" && (
                              <Button variant="ghost" size="icon" className="h-8 w-8 text-yellow-600"
                                onClick={() => handleStatusChange(sub.id, "suspended")} title="Suspend">
                                <Pause className="w-4 h-4" />
                              </Button>
                            )}
                            {sub.status === "suspended" && (
                              <Button variant="ghost" size="icon" className="h-8 w-8 text-green-600"
                                onClick={() => handleStatusChange(sub.id, "active")} title="Activate">
                                <Play className="w-4 h-4" />
                              </Button>
                            )}
                            {sub.status !== "cancelled" && (
                              <Button variant="ghost" size="icon" className="h-8 w-8 text-red-500"
                                onClick={() => handleStatusChange(sub.id, "cancelled")} title="Cancel">
                                <XCircle className="w-4 h-4" />
                              </Button>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              {/* Mobile card list */}
              <div className="md:hidden divide-y">
                {subscriptions.map((sub) => (
                  <div key={sub.id} className="p-3 sm:p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <p className="font-medium text-sm">{sub.customer.name}</p>
                        <p className="text-xs text-muted-foreground font-mono">
                          {sub.customer.agreementNumber}
                        </p>
                      </div>
                      <Badge variant={statusColor(sub.status)} className="flex-shrink-0">
                        {sub.status}
                      </Badge>
                    </div>
                    <div className="mt-2 flex items-center justify-between">
                      <div>
                        <p className="text-sm">{sub.package.name}</p>
                        <p className="text-xs text-muted-foreground">
                          {formatCurrency(sub.package.monthlyRental)}/mo
                        </p>
                      </div>
                      <div className="flex gap-1">
                        {sub.status === "active" && (
                          <Button variant="ghost" size="icon" className="h-8 w-8 text-yellow-600"
                            onClick={() => handleStatusChange(sub.id, "suspended")}>
                            <Pause className="w-4 h-4" />
                          </Button>
                        )}
                        {sub.status === "suspended" && (
                          <Button variant="ghost" size="icon" className="h-8 w-8 text-green-600"
                            onClick={() => handleStatusChange(sub.id, "active")}>
                            <Play className="w-4 h-4" />
                          </Button>
                        )}
                        {sub.status !== "cancelled" && (
                          <Button variant="ghost" size="icon" className="h-8 w-8 text-red-500"
                            onClick={() => handleStatusChange(sub.id, "cancelled")}>
                            <XCircle className="w-4 h-4" />
                          </Button>
                        )}
                      </div>
                    </div>
                    {sub.payments[0] && (
                      <p className="text-xs text-muted-foreground mt-1">
                        Last paid: {formatCurrency(sub.payments[0].amount)} on {formatDate(sub.payments[0].paidAt)}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </>
          )}
        </CardContent>
      </Card>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>New Subscription</DialogTitle>
            <DialogDescription>Assign a package to a customer</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="space-y-2">
              <Label>Customer *</Label>
              <Select value={form.customerId} onValueChange={(v) => setForm({ ...form, customerId: v })}>
                <SelectTrigger>
                  <SelectValue placeholder="Select customer" />
                </SelectTrigger>
                <SelectContent>
                  {customers.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.name} {c.agreementNumber ? `(${c.agreementNumber})` : ""}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Package *</Label>
              <Select value={form.packageId} onValueChange={(v) => setForm({ ...form, packageId: v })}>
                <SelectTrigger>
                  <SelectValue placeholder="Select package" />
                </SelectTrigger>
                <SelectContent>
                  {packages.map((p) => (
                    <SelectItem key={p.id} value={p.id}>
                      {p.name} - {formatCurrency(p.monthlyRental)}/mo
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Start Date</Label>
              <Input
                type="date"
                value={form.startDate}
                onChange={(e) => setForm({ ...form, startDate: e.target.value })}
              />
            </div>
          </div>
          <DialogFooter className="flex-col sm:flex-row gap-2">
            <Button variant="outline" onClick={() => setDialogOpen(false)} className="w-full sm:w-auto">
              Cancel
            </Button>
            <Button onClick={handleSave} disabled={isPending} className="w-full sm:w-auto">
              {isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              Create Subscription
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
