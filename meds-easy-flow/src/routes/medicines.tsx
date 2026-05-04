import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Layout } from "@/components/Layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { cart } from "@/lib/cart";
import { toast } from "sonner";
import { Search, Plus, Pill } from "lucide-react";

export const Route = createFileRoute("/medicines")({
  head: () => ({ meta: [{ title: "Medicines — MediShop" }] }),
  component: Medicines,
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

function Medicines() {
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [items, setItems] = useState<Medicine[]>([]);
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!authLoading && !user) navigate({ to: "/login" });
  }, [authLoading, user, navigate]);

  useEffect(() => {
    if (!user) return;
    supabase
      .from("medicines")
      .select("*")
      .order("name")
      .then(({ data, error }) => {
        if (error) toast.error(error.message);
        else setItems((data as Medicine[]) || []);
        setLoading(false);
      });
  }, [user]);

  const filtered = items.filter(
    (m) =>
      m.name.toLowerCase().includes(q.toLowerCase()) ||
      (m.category || "").toLowerCase().includes(q.toLowerCase()) ||
      (m.manufacturer || "").toLowerCase().includes(q.toLowerCase())
  );

  return (
    <Layout>
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold">Medicines</h1>
          <p className="text-muted-foreground">Browse our catalog of genuine medicines</p>
        </div>
        <div className="relative max-w-sm flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input placeholder="Search by name, category..." value={q} onChange={(e) => setQ(e.target.value)} className="pl-9" />
        </div>
      </div>

      {loading ? (
        <div className="py-20 text-center text-muted-foreground">Loading...</div>
      ) : filtered.length === 0 ? (
        <div className="py-20 text-center text-muted-foreground">No medicines found.</div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filtered.map((m) => (
            <Card key={m.id} className="flex flex-col p-5 transition hover:shadow-[var(--shadow-elegant)]">
              <div className="mb-3 flex h-32 items-center justify-center rounded-lg bg-[image:var(--gradient-soft)]">
                <Pill className="h-12 w-12 text-primary" />
              </div>
              <div className="flex-1">
                <div className="mb-1 flex items-start justify-between gap-2">
                  <h3 className="font-semibold leading-tight">{m.name}</h3>
                  {m.category && <Badge variant="secondary" className="shrink-0 text-xs">{m.category}</Badge>}
                </div>
                {m.manufacturer && <p className="text-xs text-muted-foreground">{m.manufacturer}</p>}
                {m.description && <p className="mt-2 line-clamp-2 text-sm text-muted-foreground">{m.description}</p>}
              </div>
              <div className="mt-4 flex items-center justify-between">
                <div>
                  <p className="text-xl font-bold text-primary">₹{Number(m.price).toFixed(2)}</p>
                  <p className="text-xs text-muted-foreground">{m.stock > 0 ? `${m.stock} in stock` : "Out of stock"}</p>
                </div>
                <Button
                  size="sm"
                  disabled={m.stock <= 0}
                  onClick={() => {
                    cart.add({ id: m.id, name: m.name, price: Number(m.price), stock: m.stock });
                    toast.success(`Added ${m.name}`);
                  }}
                >
                  <Plus className="h-4 w-4" /> Add
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}
    </Layout>
  );
}
