"use client";

import { useState, useEffect, useTransition } from "react";
import { getUsers, createUser, updateUser, deleteUser } from "@/app/actions/users";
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
  Pencil,
  Trash2,
  Users,
  Shield,
  ShieldCheck,
  Loader2,
  Eye,
  EyeOff,
} from "lucide-react";
import { formatDate } from "@/lib/utils";

type User = Awaited<ReturnType<typeof getUsers>>[0];

const ALL_PRIVILEGES = [
  { key: "dashboard", label: "Dashboard", desc: "View dashboard overview" },
  { key: "customers", label: "Customers", desc: "Manage customers" },
  { key: "packages", label: "Packages", desc: "Manage packages" },
  { key: "subscriptions", label: "Subscriptions", desc: "Manage subscriptions" },
  { key: "payments", label: "Payments", desc: "Record & view payments" },
  { key: "reports", label: "Reports", desc: "View reports & analytics" },
];

const emptyForm = {
  name: "",
  email: "",
  password: "",
  role: "collector",
  privileges: "payments",
  isActive: true,
};

export default function UsersPage() {
  const { toast } = useToast();
  const [users, setUsers] = useState<User[]>([]);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [selectedPrivileges, setSelectedPrivileges] = useState<string[]>(["payments"]);
  const [isPending, startTransition] = useTransition();
  const [loading, setLoading] = useState(true);
  const [showPassword, setShowPassword] = useState(false);

  const load = () => {
    startTransition(async () => {
      setLoading(true);
      try {
        const data = await getUsers();
        setUsers(data);
      } catch {
        toast({ title: "Access denied", variant: "destructive" });
      }
      setLoading(false);
    });
  };

  useEffect(() => {
    load();
  }, []);

  const handleCreate = () => {
    setSelectedUser(null);
    setForm(emptyForm);
    setSelectedPrivileges(["payments"]);
    setShowPassword(false);
    setDialogOpen(true);
  };

  const handleEdit = (user: User) => {
    setSelectedUser(user);
    const privs =
      user.privileges === "all"
        ? ALL_PRIVILEGES.map((p) => p.key)
        : user.privileges.split(",").map((p) => p.trim()).filter(Boolean);
    setSelectedPrivileges(privs);
    setForm({
      name: user.name,
      email: user.email,
      password: "",
      role: user.role,
      privileges: user.privileges,
      isActive: user.isActive,
    });
    setShowPassword(false);
    setDialogOpen(true);
  };

  const handleDelete = (user: User) => {
    setSelectedUser(user);
    setDeleteDialogOpen(true);
  };

  const togglePrivilege = (key: string) => {
    setSelectedPrivileges((prev) =>
      prev.includes(key) ? prev.filter((p) => p !== key) : [...prev, key]
    );
  };

  const handleSave = () => {
    if (!form.name.trim() || !form.email.trim()) {
      toast({ title: "Name and email are required", variant: "destructive" });
      return;
    }
    if (!selectedUser && !form.password) {
      toast({ title: "Password is required for new users", variant: "destructive" });
      return;
    }
    if (form.role === "collector" && selectedPrivileges.length === 0) {
      toast({ title: "Select at least one privilege", variant: "destructive" });
      return;
    }

    const privileges =
      form.role === "admin" ? "all" : selectedPrivileges.join(",");

    startTransition(async () => {
      try {
        if (selectedUser) {
          await updateUser(selectedUser.id, {
            name: form.name,
            email: form.email,
            role: form.role,
            privileges,
            isActive: form.isActive,
            password: form.password || undefined,
          });
          toast({ title: "User updated successfully", variant: "success" as any });
        } else {
          await createUser({
            name: form.name,
            email: form.email,
            password: form.password,
            role: form.role,
            privileges,
          });
          toast({ title: "User created successfully", variant: "success" as any });
        }
        setDialogOpen(false);
        load();
      } catch (e: any) {
        toast({ title: "Error", description: e.message, variant: "destructive" });
      }
    });
  };

  const confirmDelete = () => {
    if (!selectedUser) return;
    startTransition(async () => {
      try {
        await deleteUser(selectedUser.id);
        toast({ title: "User deleted", variant: "success" as any });
        setDeleteDialogOpen(false);
        load();
      } catch (e: any) {
        toast({ title: "Error", description: e.message, variant: "destructive" });
      }
    });
  };

  const getPrivilegeBadges = (user: User) => {
    if (user.role === "admin" || user.privileges === "all") {
      return <Badge variant="success">All Access</Badge>;
    }
    const privs = user.privileges.split(",").map((p) => p.trim()).filter(Boolean);
    return (
      <div className="flex flex-wrap gap-1">
        {privs.map((p) => (
          <Badge key={p} variant="outline" className="text-xs capitalize">
            {p}
          </Badge>
        ))}
      </div>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">User Management</h1>
          <p className="text-muted-foreground mt-1">
            Create and manage users, assign roles and privileges
          </p>
        </div>
        <Button onClick={handleCreate} className="gap-2">
          <Plus className="w-4 h-4" /> Add User
        </Button>
      </div>

      <Card>
        <CardContent className="p-0">
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
            </div>
          ) : users.length === 0 ? (
            <div className="text-center py-12">
              <Users className="w-12 h-12 text-muted-foreground mx-auto mb-3" />
              <p className="text-muted-foreground">No users found</p>
            </div>
          ) : (
            <>
              {/* Desktop table */}
              <div className="hidden md:block">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>User</TableHead>
                      <TableHead>Role</TableHead>
                      <TableHead>Privileges</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="hidden lg:table-cell">Payments</TableHead>
                      <TableHead className="hidden lg:table-cell">Joined</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {users.map((user) => (
                      <TableRow key={user.id}>
                        <TableCell>
                          <div>
                            <p className="font-medium">{user.name}</p>
                            <p className="text-xs text-muted-foreground">{user.email}</p>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge variant={user.role === "admin" ? "default" : "secondary"}>
                            <span className="flex items-center gap-1">
                              {user.role === "admin" ? (
                                <ShieldCheck className="w-3 h-3" />
                              ) : (
                                <Shield className="w-3 h-3" />
                              )}
                              {user.role}
                            </span>
                          </Badge>
                        </TableCell>
                        <TableCell>{getPrivilegeBadges(user)}</TableCell>
                        <TableCell>
                          <Badge variant={user.isActive ? "success" : "destructive"}>
                            {user.isActive ? "Active" : "Inactive"}
                          </Badge>
                        </TableCell>
                        <TableCell className="hidden lg:table-cell">
                          {user._count.payments}
                        </TableCell>
                        <TableCell className="hidden lg:table-cell text-sm">
                          {formatDate(user.createdAt)}
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end gap-1">
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8"
                              onClick={() => handleEdit(user)}
                            >
                              <Pencil className="w-4 h-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8 text-red-500 hover:text-red-700"
                              onClick={() => handleDelete(user)}
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              {/* Mobile card list */}
              <div className="md:hidden divide-y">
                {users.map((user) => (
                  <div key={user.id} className="p-4 space-y-3">
                    <div className="flex items-start justify-between">
                      <div>
                        <p className="font-medium">{user.name}</p>
                        <p className="text-xs text-muted-foreground">{user.email}</p>
                      </div>
                      <div className="flex gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8"
                          onClick={() => handleEdit(user)}
                        >
                          <Pencil className="w-4 h-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-red-500"
                          onClick={() => handleDelete(user)}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Badge variant={user.role === "admin" ? "default" : "secondary"}>
                        <span className="flex items-center gap-1">
                          {user.role === "admin" ? (
                            <ShieldCheck className="w-3 h-3" />
                          ) : (
                            <Shield className="w-3 h-3" />
                          )}
                          {user.role}
                        </span>
                      </Badge>
                      <Badge variant={user.isActive ? "success" : "destructive"}>
                        {user.isActive ? "Active" : "Inactive"}
                      </Badge>
                    </div>
                    <div>{getPrivilegeBadges(user)}</div>
                    <p className="text-xs text-muted-foreground">
                      {user._count.payments} payments collected
                    </p>
                  </div>
                ))}
              </div>
            </>
          )}
        </CardContent>
      </Card>

      {/* Create/Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{selectedUser ? "Edit User" : "Create New User"}</DialogTitle>
            <DialogDescription>
              {selectedUser
                ? "Update user details and privileges"
                : "Add a new user to the system"}
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Name *</Label>
                <Input
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="Full name"
                />
              </div>
              <div className="space-y-2">
                <Label>Email *</Label>
                <Input
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="user@cablevision.com"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>{selectedUser ? "New Password (leave blank to keep)" : "Password *"}</Label>
                <div className="relative">
                  <Input
                    type={showPassword ? "text" : "password"}
                    value={form.password}
                    onChange={(e) => setForm({ ...form, password: e.target.value })}
                    placeholder={selectedUser ? "Leave blank to keep" : "Min 6 characters"}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
              <div className="space-y-2">
                <Label>Role</Label>
                <Select
                  value={form.role}
                  onValueChange={(v) => {
                    setForm({ ...form, role: v });
                    if (v === "admin") {
                      setSelectedPrivileges(ALL_PRIVILEGES.map((p) => p.key));
                    }
                  }}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="admin">Admin</SelectItem>
                    <SelectItem value="collector">Collector</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {selectedUser && (
              <div className="space-y-2">
                <Label>Status</Label>
                <Select
                  value={form.isActive ? "active" : "inactive"}
                  onValueChange={(v) => setForm({ ...form, isActive: v === "active" })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="active">Active</SelectItem>
                    <SelectItem value="inactive">Inactive</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            )}

            {form.role === "collector" && (
              <div className="space-y-3">
                <Label>Privileges</Label>
                <p className="text-xs text-muted-foreground">
                  Select which sections this user can access
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {ALL_PRIVILEGES.map((priv) => (
                    <button
                      key={priv.key}
                      type="button"
                      onClick={() => togglePrivilege(priv.key)}
                      className={`flex items-start gap-3 p-3 rounded-lg border text-left transition-colors ${
                        selectedPrivileges.includes(priv.key)
                          ? "border-blue-300 bg-blue-50"
                          : "border-gray-200 hover:border-gray-300"
                      }`}
                    >
                      <div
                        className={`mt-0.5 w-4 h-4 rounded border flex items-center justify-center flex-shrink-0 ${
                          selectedPrivileges.includes(priv.key)
                            ? "bg-blue-600 border-blue-600"
                            : "border-gray-300"
                        }`}
                      >
                        {selectedPrivileges.includes(priv.key) && (
                          <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                          </svg>
                        )}
                      </div>
                      <div>
                        <p className="font-medium text-sm">{priv.label}</p>
                        <p className="text-xs text-muted-foreground">{priv.desc}</p>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {form.role === "admin" && (
              <div className="bg-blue-50 border border-blue-200 p-3 rounded-lg">
                <p className="text-sm text-blue-700 font-medium flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4" />
                  Admins have full access to all features
                </p>
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleSave} disabled={isPending}>
              {isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              {selectedUser ? "Update" : "Create"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Dialog */}
      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete User</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete &quot;{selectedUser?.name}&quot;? This action cannot
              be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteDialogOpen(false)}>
              Cancel
            </Button>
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
