"use client";

import { useState, useEffect, useTransition } from "react";
import { getCustomers, createCustomer, updateCustomer, deleteCustomer } from "@/app/actions/customers";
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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  User,
  Users,
  MapPin,
  Phone,
  CreditCard,
  Loader2,
  Eye,
} from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";

type Customer = Awaited<ReturnType<typeof getCustomers>>[0];

const searchOptions = [
  { value: "all", label: "All Fields", icon: Search },
  { value: "name", label: "Customer Name", icon: User },
  { value: "telephone", label: "Telephone", icon: Phone },
  { value: "agreementNumber", label: "Agreement Number", icon: CreditCard },
  { value: "houseNumber", label: "House Number", icon: MapPin },
  { value: "cardNumber", label: "Card Number", icon: CreditCard },
];

const emptyForm = {
  name: "",
  address: "",
  telephone: "",
  houseNumber: "",
  cardNumber: "",
  agreementNumber: "",
  area: "",
};

export default function CustomersPage() {
  const { toast } = useToast();
  const searchParams = useSearchParams();
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [search, setSearch] = useState("");
  const [searchBy, setSearchBy] = useState("all");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [isPending, startTransition] = useTransition();
  const [loading, setLoading] = useState(true);

  const loadCustomers = () => {
    startTransition(async () => {
      setLoading(true);
      const data = await getCustomers(search || undefined, searchBy === "all" ? undefined : searchBy);
      setCustomers(data);
      setLoading(false);
    });
  };

  useEffect(() => {
    loadCustomers();
  }, []);

  useEffect(() => {
    if (searchParams.get("action") === "new") {
      setSelectedCustomer(null);
      setForm(emptyForm);
      setDialogOpen(true);
    }
  }, [searchParams]);

  const handleSearch = () => loadCustomers();

  const handleCreate = () => {
    setSelectedCustomer(null);
    setForm(emptyForm);
    setDialogOpen(true);
  };

  const handleEdit = (customer: Customer) => {
    setSelectedCustomer(customer);
    setForm({
      name: customer.name,
      address: customer.address,
      telephone: customer.telephone,
      houseNumber: customer.houseNumber,
      cardNumber: customer.cardNumber,
      agreementNumber: customer.agreementNumber,
      area: customer.area,
    });
    setDialogOpen(true);
  };

  const handleSave = () => {
    if (!form.name.trim()) {
      toast({ title: "Name is required", variant: "destructive" });
      return;
    }
    startTransition(async () => {
      try {
        if (selectedCustomer) {
          await updateCustomer(selectedCustomer.id, { ...form, isActive: selectedCustomer.isActive });
          toast({ title: "Customer updated successfully", variant: "success" as any });
        } else {
          await createCustomer(form);
          toast({ title: "Customer created successfully", variant: "success" as any });
        }
        setDialogOpen(false);
        loadCustomers();
      } catch (e: any) {
        toast({ title: "Error", description: e.message, variant: "destructive" });
      }
    });
  };

  const handleDelete = (customer: Customer) => {
    setSelectedCustomer(customer);
    setDeleteDialogOpen(true);
  };

  const confirmDelete = () => {
    if (!selectedCustomer) return;
    startTransition(async () => {
      try {
        await deleteCustomer(selectedCustomer.id);
        toast({ title: "Customer deleted", variant: "success" as any });
        setDeleteDialogOpen(false);
        loadCustomers();
      } catch (e: any) {
        toast({ title: "Error", description: e.message, variant: "destructive" });
      }
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Customers</h1>
          <p className="text-muted-foreground mt-1">Manage your cable TV customers</p>
        </div>
        <Button onClick={handleCreate} className="gap-2">
          <Plus className="w-4 h-4" /> Add Customer
        </Button>
      </div>

      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="flex gap-2 flex-1">
              <Select value={searchBy} onValueChange={setSearchBy}>
                <SelectTrigger className="w-[180px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {searchOptions.map((opt) => (
                    <SelectItem key={opt.value} value={opt.value}>
                      {opt.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Input
                placeholder={`Search by ${searchOptions.find((o) => o.value === searchBy)?.label ?? "all"}...`}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleSearch()}
                className="flex-1"
              />
            </div>
            <Button onClick={handleSearch} variant="secondary" className="gap-2">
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
          ) : customers.length === 0 ? (
            <div className="text-center py-12">
              <Users className="w-12 h-12 text-muted-foreground mx-auto mb-3" />
              <p className="text-muted-foreground">No customers found</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead className="hidden md:table-cell">Agreement #</TableHead>
                  <TableHead className="hidden md:table-cell">Telephone</TableHead>
                  <TableHead className="hidden lg:table-cell">Area</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="hidden sm:table-cell">Subscriptions</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {customers.map((customer) => (
                  <TableRow key={customer.id}>
                    <TableCell>
                      <div>
                        <p className="font-medium">{customer.name}</p>
                        <p className="text-xs text-muted-foreground md:hidden">{customer.telephone}</p>
                      </div>
                    </TableCell>
                    <TableCell className="hidden md:table-cell font-mono text-sm">
                      {customer.agreementNumber || "-"}
                    </TableCell>
                    <TableCell className="hidden md:table-cell">{customer.telephone || "-"}</TableCell>
                    <TableCell className="hidden lg:table-cell">{customer.area || "-"}</TableCell>
                    <TableCell>
                      <Badge variant={customer.isActive ? "success" : "destructive"}>
                        {customer.isActive ? "Active" : "Inactive"}
                      </Badge>
                    </TableCell>
                    <TableCell className="hidden sm:table-cell">
                      {customer.subscriptions.length}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1">
                        <Link href={`/dashboard/customers/${customer.id}`}>
                          <Button variant="ghost" size="icon" className="h-8 w-8">
                            <Eye className="w-4 h-4" />
                          </Button>
                        </Link>
                        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => handleEdit(customer)}>
                          <Pencil className="w-4 h-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-red-500 hover:text-red-700"
                          onClick={() => handleDelete(customer)}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Create/Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{selectedCustomer ? "Edit Customer" : "Add New Customer"}</DialogTitle>
            <DialogDescription>
              {selectedCustomer ? "Update customer details" : "Enter the customer information below"}
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2 col-span-2">
                <Label>Name *</Label>
                <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Customer name" />
              </div>
              <div className="space-y-2 col-span-2">
                <Label>Address</Label>
                <Input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} placeholder="Full address" />
              </div>
              <div className="space-y-2">
                <Label>Telephone</Label>
                <Input value={form.telephone} onChange={(e) => setForm({ ...form, telephone: e.target.value })} placeholder="Phone number" />
              </div>
              <div className="space-y-2">
                <Label>House Number</Label>
                <Input value={form.houseNumber} onChange={(e) => setForm({ ...form, houseNumber: e.target.value })} placeholder="House #" />
              </div>
              <div className="space-y-2">
                <Label>Card Number</Label>
                <Input value={form.cardNumber} onChange={(e) => setForm({ ...form, cardNumber: e.target.value })} placeholder="Card #" />
              </div>
              <div className="space-y-2">
                <Label>Agreement Number</Label>
                <Input value={form.agreementNumber} onChange={(e) => setForm({ ...form, agreementNumber: e.target.value })} placeholder="Agreement #" />
              </div>
              <div className="space-y-2 col-span-2">
                <Label>Area</Label>
                <Input value={form.area} onChange={(e) => setForm({ ...form, area: e.target.value })} placeholder="Area/Region" />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
            <Button onClick={handleSave} disabled={isPending}>
              {isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              {selectedCustomer ? "Update" : "Create"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Customer</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete &quot;{selectedCustomer?.name}&quot;? This will also delete all their subscriptions and payment records. This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteDialogOpen(false)}>Cancel</Button>
            <Button variant="destructive" onClick={confirmDelete} disabled={isPending}>
              {isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
