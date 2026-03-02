"use client";

import { useState, useEffect, useTransition } from "react";
import { getPackages, createPackage, updatePackage, deletePackage } from "@/app/actions/packages";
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
import { useToast } from "@/hooks/use-toast";
import { Plus, Package, Pencil, Trash2, Tv, Loader2, Users } from "lucide-react";
import { formatCurrency } from "@/lib/utils";
import { useSearchParams } from "next/navigation";

type Pkg = Awaited<ReturnType<typeof getPackages>>[0];

const emptyForm = { name: "", description: "", monthlyRental: "", channels: "" };

export default function PackagesPage() {
  const { toast } = useToast();
  const searchParams = useSearchParams();
  const [packages, setPackages] = useState<Pkg[]>([]);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [selectedPkg, setSelectedPkg] = useState<Pkg | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [isPending, startTransition] = useTransition();
  const [loading, setLoading] = useState(true);

  const load = () => {
    startTransition(async () => {
      setLoading(true);
      const data = await getPackages();
      setPackages(data);
      setLoading(false);
    });
  };

  useEffect(() => { load(); }, []);

  useEffect(() => {
    if (searchParams.get("action") === "new") {
      setSelectedPkg(null);
      setForm(emptyForm);
      setDialogOpen(true);
    }
  }, [searchParams]);

  const handleCreate = () => {
    setSelectedPkg(null);
    setForm(emptyForm);
    setDialogOpen(true);
  };

  const handleEdit = (pkg: Pkg) => {
    setSelectedPkg(pkg);
    setForm({
      name: pkg.name,
      description: pkg.description,
      monthlyRental: pkg.monthlyRental.toString(),
      channels: pkg.channels.toString(),
    });
    setDialogOpen(true);
  };

  const handleSave = () => {
    if (!form.name.trim() || !form.monthlyRental) {
      toast({ title: "Name and monthly rental are required", variant: "destructive" });
      return;
    }
    startTransition(async () => {
      try {
        if (selectedPkg) {
          await updatePackage(selectedPkg.id, {
            name: form.name,
            description: form.description,
            monthlyRental: parseFloat(form.monthlyRental),
            channels: parseInt(form.channels) || 0,
            isActive: selectedPkg.isActive,
          });
          toast({ title: "Package updated", variant: "success" as any });
        } else {
          await createPackage({
            name: form.name,
            description: form.description,
            monthlyRental: parseFloat(form.monthlyRental),
            channels: parseInt(form.channels) || 0,
          });
          toast({ title: "Package created", variant: "success" as any });
        }
        setDialogOpen(false);
        load();
      } catch (e: any) {
        toast({ title: "Error", description: e.message, variant: "destructive" });
      }
    });
  };

  const handleDelete = (pkg: Pkg) => {
    setSelectedPkg(pkg);
    setDeleteDialogOpen(true);
  };

  const confirmDelete = () => {
    if (!selectedPkg) return;
    startTransition(async () => {
      try {
        await deletePackage(selectedPkg.id);
        toast({ title: "Package deleted", variant: "success" as any });
        setDeleteDialogOpen(false);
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
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">Packages</h1>
          <p className="text-muted-foreground mt-1 text-sm">Manage cable TV packages and plans</p>
        </div>
        <Button onClick={handleCreate} className="gap-2 w-full sm:w-auto">
          <Plus className="w-4 h-4" /> Add Package
        </Button>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
        </div>
      ) : packages.length === 0 ? (
        <Card>
          <CardContent className="text-center py-12">
            <Package className="w-12 h-12 text-muted-foreground mx-auto mb-3" />
            <p className="text-muted-foreground">No packages yet. Create your first package.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-3 sm:gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
          {packages.map((pkg) => (
            <Card key={pkg.id} className="hover:shadow-md transition-shadow">
              <CardContent className="p-4 sm:p-6">
                <div className="flex items-start justify-between mb-3 sm:mb-4">
                  <div className="w-10 h-10 sm:w-12 sm:h-12 bg-blue-50 rounded-xl flex items-center justify-center flex-shrink-0">
                    <Tv className="w-5 h-5 sm:w-6 sm:h-6 text-blue-600" />
                  </div>
                  <Badge variant={pkg.isActive ? "success" : "destructive"}>
                    {pkg.isActive ? "Active" : "Inactive"}
                  </Badge>
                </div>
                <h3 className="font-bold text-base sm:text-lg mb-1">{pkg.name}</h3>
                <p className="text-xs sm:text-sm text-muted-foreground mb-3 sm:mb-4 line-clamp-2">
                  {pkg.description || "No description"}
                </p>
                <div className="flex items-center justify-between mb-3 sm:mb-4">
                  <div>
                    <p className="text-xl sm:text-2xl font-bold text-blue-600">
                      {formatCurrency(pkg.monthlyRental)}
                    </p>
                    <p className="text-xs text-muted-foreground">per month</p>
                  </div>
                  <div className="text-right">
                    <p className="text-base sm:text-lg font-semibold">{pkg.channels}</p>
                    <p className="text-xs text-muted-foreground">channels</p>
                  </div>
                </div>
                <div className="flex items-center justify-between pt-3 sm:pt-4 border-t">
                  <div className="flex items-center gap-1 text-xs sm:text-sm text-muted-foreground">
                    <Users className="w-4 h-4" />
                    {pkg._count.subscriptions} subscribers
                  </div>
                  <div className="flex gap-1">
                    <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => handleEdit(pkg)}>
                      <Pencil className="w-4 h-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-red-500 hover:text-red-700"
                      onClick={() => handleDelete(pkg)}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{selectedPkg ? "Edit Package" : "Add New Package"}</DialogTitle>
            <DialogDescription>
              {selectedPkg ? "Update package details" : "Create a new cable TV package"}
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="space-y-2">
              <Label>Package Name *</Label>
              <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Premium HD" />
            </div>
            <div className="space-y-2">
              <Label>Description</Label>
              <Input value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Package description" />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Monthly Rental *</Label>
                <Input
                  type="number"
                  step="0.01"
                  value={form.monthlyRental}
                  onChange={(e) => setForm({ ...form, monthlyRental: e.target.value })}
                  placeholder="0.00"
                />
              </div>
              <div className="space-y-2">
                <Label>Channels</Label>
                <Input
                  type="number"
                  value={form.channels}
                  onChange={(e) => setForm({ ...form, channels: e.target.value })}
                  placeholder="0"
                />
              </div>
            </div>
          </div>
          <DialogFooter className="flex-col sm:flex-row gap-2">
            <Button variant="outline" onClick={() => setDialogOpen(false)} className="w-full sm:w-auto">
              Cancel
            </Button>
            <Button onClick={handleSave} disabled={isPending} className="w-full sm:w-auto">
              {isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              {selectedPkg ? "Update" : "Create"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Package</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete &quot;{selectedPkg?.name}&quot;? This cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="flex-col sm:flex-row gap-2">
            <Button variant="outline" onClick={() => setDeleteDialogOpen(false)} className="w-full sm:w-auto">
              Cancel
            </Button>
            <Button variant="destructive" onClick={confirmDelete} disabled={isPending} className="w-full sm:w-auto">
              {isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
