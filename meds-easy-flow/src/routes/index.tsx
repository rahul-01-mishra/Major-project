import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { Layout } from "@/components/Layout";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useAuth } from "@/hooks/useAuth";
import { Pill, ShieldCheck, Truck, Clock } from "lucide-react";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "MediShop — Your Online Medical Store" },
      { name: "description", content: "Order genuine medicines online with fast delivery. Cash on delivery available." },
    ],
  }),
  component: Home,
});

function Home() {
  const { user, isAdmin, loading } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!loading && user && isAdmin) navigate({ to: "/admin" });
  }, [loading, user, isAdmin, navigate]);

  return (
    <Layout>
      <section className="relative overflow-hidden rounded-2xl border bg-[image:var(--gradient-hero)] px-6 py-16 text-primary-foreground sm:px-12 sm:py-24">
        <div className="relative z-10 max-w-2xl">
          <div className="mb-4 inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-medium backdrop-blur">
            <Pill className="h-3.5 w-3.5" /> Trusted Online Pharmacy
          </div>
          <h1 className="text-4xl font-bold tracking-tight sm:text-6xl">
            Medicines delivered to your doorstep
          </h1>
          <p className="mt-4 text-lg opacity-90">
            Browse genuine medicines, place your order, and pay online or on delivery. Simple, safe and quick.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button asChild size="lg" variant="secondary">
              <Link to="/medicines">Shop Medicines</Link>
            </Button>
            {!user && (
              <Button asChild size="lg" variant="outline" className="border-white/40 bg-white/10 text-white hover:bg-white/20">
                <Link to="/register">Create Account</Link>
              </Button>
            )}
          </div>
        </div>
      </section>

      <section className="mt-12 grid gap-4 sm:grid-cols-3">
        {[
          { icon: ShieldCheck, title: "100% Genuine", desc: "Only authentic medicines from verified manufacturers." },
          { icon: Truck, title: "Fast Delivery", desc: "COD or online payment. Quick dispatch to your address." },
          { icon: Clock, title: "Easy Tracking", desc: "Track your orders in real time, from pending to delivered." },
        ].map((f) => (
          <Card key={f.title} className="p-6">
            <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-lg bg-accent text-accent-foreground">
              <f.icon className="h-5 w-5" />
            </div>
            <h3 className="font-semibold">{f.title}</h3>
            <p className="mt-1 text-sm text-muted-foreground">{f.desc}</p>
          </Card>
        ))}
      </section>
    </Layout>
  );
}
