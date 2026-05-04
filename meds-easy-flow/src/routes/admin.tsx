import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, useCallback } from "react";
import { Layout } from "@/components/Layout";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Pencil, Trash2, Plus, Package, Users, Pill, ClipboardList } from "lucide-react";

export const Route = createFileRoute("/admin")({
  head: () => ({ meta: [{ title: "Admin Dashboard — MediShop" }] }),
  component: AdminPage,
});

type Medicine = {
  id: string;
  name: string;
  description: string | null;
  price: number;
  stock: number;
  category: string | null;
  manufacturer: string | null;
};

type AdminOrder = {
  id: string;
  user_id: string;
  total_amount: number;
  payment_method: string;
  payment_status: string;
  status: "pending" | "approved" | "rejected" | "delivered";
  delivery_address: string;
  phone: string | null;
  created_at: string;
  prescription_url: string | null;
  order_items: { id: string; medicine_name: string; quantity: number; price: number }[];
  profiles?: { name: string; email: string | null } | null;
};

async function openPrescription(path: string) {
  const { data, error } = await supabase.storage.from("prescriptions").createSignedUrl(path, 60);
  if (error || !data) return toast.error("Could not open prescription");
  window.open(data.signedUrl, "_blank");
}

type Profile = { id: string; name: string; email: string | null; phone: string | null; created_at: string };

const statusColor: Record<string, string> = {
  pending: "bg-warning text-warning-foreground",
  approved: "bg-primary text-primary-foreground",
  rejected: "bg-destructive text-destructive-foreground",
  delivered: "bg-success text-success-foreground",
};

function AdminPage() {
  const { user, isAdmin, loading } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!loading && (!user || !isAdmin)) navigate({ to: "/login" });
  }, [user, isAdmin, loading, navigate]);

  if (loading || !isAdmin) return <Layout><div className="py-20 text-center text-muted-foreground">Loading...</div></Layout>;

  return (
    <Layout>
      <h1 className="mb-6 text-3xl font-bold">Admin Dashboard</h1>
      <Tabs defaultValue="orders">
        <TabsList>
          <TabsTrigger value="orders"><ClipboardList className="mr-2 h-4 w-4" />Orders</TabsTrigger>
          <TabsTrigger value="medicines"><Pill className="mr-2 h-4 w-4" />Medicines</TabsTrigger>
          <TabsTrigger value="users"><Users className="mr-2 h-4 w-4" />Users</TabsTrigger>
        </TabsList>
        <TabsContent value="orders" className="mt-6"><OrdersTab /></TabsContent>
        <TabsContent value="medicines" className="mt-6"><MedicinesTab /></TabsContent>
        <TabsContent value="users" className="mt-6"><UsersTab /></TabsContent>
      </Tabs>
    </Layout>
  );
}

function OrdersTab() {
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    const { data: ords, error } = await supabase
      .from("orders")
      .select("*, order_items(*)")
      .order("created_at", { ascending: false });
    if (error) { toast.error(error.message); setLoading(false); return; }

    const userIds = [...new Set((ords || []).map((o: any) => o.user_id))];
    const { data: profs } = await supabase.from("profiles").select("id, name, email").in("id", userIds);
    const map = new Map((profs || []).map((p: any) => [p.id, p]));
    const enriched = (ords || []).map((o: any) => ({ ...o, profiles: map.get(o.user_id) || null }));
    setOrders(enriched as AdminOrder[]);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  const updateStatus = async (id: string, status: AdminOrder["status"]) => {
    const updates: any = { status };
    if (status === "delivered") updates.payment_status = "completed";
    const { error } = await supabase.from("orders").update(updates).eq("id", id);
    if (error) return toast.error(error.message);
    toast.success(`Order ${status}`);
    load();
  };

  if (loading) return <div className="py-12 text-center text-muted-foreground">Loading orders...</div>;
  if (orders.length === 0) return <Card className="p-12 text-center text-muted-foreground"><Package className="mx-auto mb-3 h-10 w-10" />No orders yet.</Card>;

  return (
    <div className="space-y-4">
      {orders.map((o) => (
        <Card key={o.id} className="p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-xs text-muted-foreground">Order #{o.id.slice(0, 8)} • {new Date(o.created_at).toLocaleString()}</p>
              <p className="font-medium">{o.profiles?.name || "Unknown"} <span className="text-sm text-muted-foreground">({o.profiles?.email})</span></p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Badge className={statusColor[o.status]}>{o.status}</Badge>
              <Badge variant="outline">{o.payment_method.toUpperCase()} • {o.payment_status}</Badge>
            </div>
          </div>
          <div className="mt-3 space-y-1 text-sm">
            {o.order_items?.map((it) => (
              <div key={it.id} className="flex justify-between">
                <span>{it.medicine_name} × {it.quantity}</span>
                <span>₹{(Number(it.price) * it.quantity).toFixed(2)}</span>
              </div>
            ))}
          </div>
          <div className="mt-3 flex justify-between border-t pt-3 font-semibold">
            <span>Total</span><span className="text-primary">₹{Number(o.total_amount).toFixed(2)}</span>
          </div>
          <p className="mt-2 text-xs text-muted-foreground">📍 {o.delivery_address} {o.phone && `• 📞 ${o.phone}`}</p>
          <div className="mt-4 flex flex-wrap gap-2">
            {o.prescription_url && (
              <Button size="sm" variant="outline" onClick={() => openPrescription(o.prescription_url!)}>
                View Prescription
              </Button>
            )}
            {o.status === "pending" && (
              <>
                <Button size="sm" onClick={() => updateStatus(o.id, "approved")}>Approve</Button>
                <Button size="sm" variant="destructive" onClick={() => updateStatus(o.id, "rejected")}>Reject</Button>
              </>
            )}
            {o.status === "approved" && (
              <Button size="sm" onClick={() => updateStatus(o.id, "delivered")}>Mark Delivered</Button>
            )}
          </div>
        </Card>
      ))}
    </div>
  );
}

function MedicinesTab() {
  const [items, setItems] = useState<Medicine[]>([]);
  const [editing, setEditing] = useState<Medicine | null>(null);
  const [open, setOpen] = useState(false);

  const load = useCallback(async () => {
    const { data } = await supabase.from("medicines").select("*").order("name");
    setItems((data as Medicine[]) || []);
  }, []);
  useEffect(() => { load(); }, [load]);

  const remove = async (id: string) => {
    if (!confirm("Delete this medicine?")) return;
    const { error } = await supabase.from("medicines").delete().eq("id", id);
    if (error) return toast.error(error.message);
    toast.success("Deleted");
    load();
  };

  return (
    <div>
      <div className="mb-4 flex justify-end">
        <Button onClick={() => { setEditing(null); setOpen(true); }}>
          <Plus className="mr-1 h-4 w-4" /> Add Medicine
        </Button>
      </div>
      <Card className="overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-muted">
            <tr><th className="p-3 text-left">Name</th><th className="p-3 text-left">Category</th><th className="p-3 text-right">Price</th><th className="p-3 text-right">Stock</th><th className="p-3"></th></tr>
          </thead>
          <tbody>
            {items.map((m) => (
              <tr key={m.id} className="border-t">
                <td className="p-3"><div className="font-medium">{m.name}</div><div className="text-xs text-muted-foreground">{m.manufacturer}</div></td>
                <td className="p-3 text-muted-foreground">{m.category}</td>
                <td className="p-3 text-right">₹{Number(m.price).toFixed(2)}</td>
                <td className="p-3 text-right">{m.stock}</td>
                <td className="p-3 text-right">
                  <Button size="icon" variant="ghost" onClick={() => { setEditing(m); setOpen(true); }}><Pencil className="h-4 w-4" /></Button>
                  <Button size="icon" variant="ghost" onClick={() => remove(m.id)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
      <MedicineDialog open={open} onOpenChange={setOpen} medicine={editing} onSaved={load} />
    </div>
  );
}

function MedicineDialog({ open, onOpenChange, medicine, onSaved }: { open: boolean; onOpenChange: (v: boolean) => void; medicine: Medicine | null; onSaved: () => void }) {
  const [form, setForm] = useState({ name: "", description: "", price: "", stock: "", category: "", manufacturer: "" });

  useEffect(() => {
    if (medicine) setForm({
      name: medicine.name, description: medicine.description || "", price: String(medicine.price),
      stock: String(medicine.stock), category: medicine.category || "", manufacturer: medicine.manufacturer || "",
    });
    else setForm({ name: "", description: "", price: "", stock: "", category: "", manufacturer: "" });
  }, [medicine, open]);

  const save = async () => {
    const payload = {
      name: form.name.trim(),
      description: form.description.trim() || null,
      price: Number(form.price),
      stock: Number(form.stock),
      category: form.category.trim() || null,
      manufacturer: form.manufacturer.trim() || null,
    };
    if (!payload.name || isNaN(payload.price) || isNaN(payload.stock)) return toast.error("Fill required fields");
    const { error } = medicine
      ? await supabase.from("medicines").update(payload).eq("id", medicine.id)
      : await supabase.from("medicines").insert(payload);
    if (error) return toast.error(error.message);
    toast.success(medicine ? "Updated" : "Added");
    onOpenChange(false);
    onSaved();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader><DialogTitle>{medicine ? "Edit" : "Add"} Medicine</DialogTitle></DialogHeader>
        <div className="space-y-3">
          <div><Label>Name *</Label><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
          <div className="grid grid-cols-2 gap-3">
            <div><Label>Price (₹) *</Label><Input type="number" step="0.01" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} /></div>
            <div><Label>Stock *</Label><Input type="number" value={form.stock} onChange={(e) => setForm({ ...form, stock: e.target.value })} /></div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div><Label>Category</Label><Input value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} /></div>
            <div><Label>Manufacturer</Label><Input value={form.manufacturer} onChange={(e) => setForm({ ...form, manufacturer: e.target.value })} /></div>
          </div>
          <div><Label>Description</Label><Textarea rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={save}>Save</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function UsersTab() {
  const [users, setUsers] = useState<Profile[]>([]);
  useEffect(() => {
    supabase.from("profiles").select("*").order("created_at", { ascending: false }).then(({ data }) => setUsers((data as Profile[]) || []));
  }, []);
  return (
    <Card className="overflow-hidden">
      <table className="w-full text-sm">
        <thead className="bg-muted">
          <tr><th className="p-3 text-left">Name</th><th className="p-3 text-left">Email</th><th className="p-3 text-left">Phone</th><th className="p-3 text-left">Joined</th></tr>
        </thead>
        <tbody>
          {users.map((u) => (
            <tr key={u.id} className="border-t">
              <td className="p-3 font-medium">{u.name || "—"}</td>
              <td className="p-3 text-muted-foreground">{u.email}</td>
              <td className="p-3 text-muted-foreground">{u.phone || "—"}</td>
              <td className="p-3 text-muted-foreground">{new Date(u.created_at).toLocaleDateString()}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </Card>
  );
}
