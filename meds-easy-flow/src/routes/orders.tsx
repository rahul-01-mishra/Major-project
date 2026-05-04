import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Layout } from "@/components/Layout";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { Package } from "lucide-react";

export const Route = createFileRoute("/orders")({
  head: () => ({ meta: [{ title: "My Orders — MediShop" }] }),
  component: Orders,
});

type OrderItem = { id: string; medicine_name: string; quantity: number; price: number };
type Order = {
  id: string;
  total_amount: number;
  payment_method: "online" | "cod";
  payment_status: "pending" | "completed" | "failed";
  status: "pending" | "approved" | "rejected" | "delivered";
  created_at: string;
  delivery_address: string;
  prescription_url: string | null;
  order_items: OrderItem[];
};

async function openPrescription(path: string) {
  const { data, error } = await supabase.storage.from("prescriptions").createSignedUrl(path, 60);
  if (error || !data) return;
  window.open(data.signedUrl, "_blank");
}

const statusColor = {
  pending: "bg-warning text-warning-foreground",
  approved: "bg-primary text-primary-foreground",
  rejected: "bg-destructive text-destructive-foreground",
  delivered: "bg-success text-success-foreground",
} as const;

function Orders() {
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!authLoading && !user) navigate({ to: "/login" });
  }, [authLoading, user, navigate]);

  useEffect(() => {
    if (!user) return;
    supabase
      .from("orders")
      .select("*, order_items(*)")
      .order("created_at", { ascending: false })
      .then(({ data }) => {
        setOrders((data as unknown as Order[]) || []);
        setLoading(false);
      });
  }, [user]);

  return (
    <Layout>
      <h1 className="mb-6 text-3xl font-bold">My Orders</h1>
      {loading ? (
        <div className="py-12 text-center text-muted-foreground">Loading...</div>
      ) : orders.length === 0 ? (
        <Card className="p-12 text-center">
          <Package className="mx-auto mb-4 h-12 w-12 text-muted-foreground" />
          <p className="text-muted-foreground">No orders yet.</p>
          <Button asChild className="mt-4"><Link to="/medicines">Start Shopping</Link></Button>
        </Card>
      ) : (
        <div className="space-y-4">
          {orders.map((o) => (
            <Card key={o.id} className="p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-xs text-muted-foreground">Order #{o.id.slice(0, 8)}</p>
                  <p className="text-sm">{new Date(o.created_at).toLocaleString()}</p>
                </div>
                <div className="flex gap-2">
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
                <span>Total</span>
                <span className="text-primary">₹{Number(o.total_amount).toFixed(2)}</span>
              </div>
              <p className="mt-2 text-xs text-muted-foreground">Deliver to: {o.delivery_address}</p>
              {o.prescription_url && (
                <Button size="sm" variant="outline" className="mt-3" onClick={() => openPrescription(o.prescription_url!)}>
                  View Prescription
                </Button>
              )}
            </Card>
          ))}
        </div>
      )}
    </Layout>
  );
}
