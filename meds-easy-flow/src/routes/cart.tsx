import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Layout } from "@/components/Layout";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Separator } from "@/components/ui/separator";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { useAuth } from "@/hooks/useAuth";
import { cart, useCart } from "@/lib/cart";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Trash2, Minus, Plus, ShoppingBag, Upload, FileCheck, CreditCard } from "lucide-react";

export const Route = createFileRoute("/cart")({
  head: () => ({ meta: [{ title: "Cart — MediShop" }] }),
  component: CartPage,
});

function CartPage() {
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const { items, total } = useCart();
  const [address, setAddress] = useState("");
  const [phone, setPhone] = useState("");
  const [notes, setNotes] = useState("");
  const [payment, setPayment] = useState<"cod" | "online">("cod");
  const [placing, setPlacing] = useState(false);
  const [prescription, setPrescription] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);

  // Demo payment dialog state
  const [payOpen, setPayOpen] = useState(false);
  const [cardNum, setCardNum] = useState("4242 4242 4242 4242");
  const [cardExp, setCardExp] = useState("12/29");
  const [cardCvv, setCardCvv] = useState("123");
  const [processing, setProcessing] = useState(false);

  useEffect(() => {
    if (!authLoading && !user) navigate({ to: "/login" });
  }, [authLoading, user, navigate]);

  useEffect(() => {
    if (!user) return;
    supabase.from("profiles").select("address, phone").eq("id", user.id).single().then(({ data }) => {
      if (data?.address) setAddress(data.address);
      if (data?.phone) setPhone(data.phone);
    });
  }, [user]);

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    if (f.size > 5 * 1024 * 1024) return toast.error("File must be under 5MB");
    if (!/^(image\/|application\/pdf)/.test(f.type)) return toast.error("Image or PDF only");
    setPrescription(f);
  };

  const validate = () => {
    if (items.length === 0) { toast.error("Cart is empty"); return false; }
    if (!address.trim()) { toast.error("Delivery address required"); return false; }
    if (!phone.trim()) { toast.error("Phone required"); return false; }
    return true;
  };

  const finalizeOrder = async () => {
    if (!user) return;
    setPlacing(true);

    // Upload prescription if provided
    let prescriptionUrl: string | null = null;
    if (prescription) {
      setUploading(true);
      const ext = prescription.name.split(".").pop();
      const path = `${user.id}/${Date.now()}.${ext}`;
      const { error: upErr } = await supabase.storage.from("prescriptions").upload(path, prescription);
      setUploading(false);
      if (upErr) {
        setPlacing(false);
        return toast.error("Prescription upload failed: " + upErr.message);
      }
      prescriptionUrl = path;
    }

    const { data: order, error } = await supabase
      .from("orders")
      .insert({
        user_id: user.id,
        total_amount: total,
        payment_method: payment,
        payment_status: payment === "online" ? "completed" : "pending",
        delivery_address: address,
        phone,
        notes: notes || null,
        prescription_url: prescriptionUrl,
      })
      .select()
      .single();

    if (error || !order) {
      setPlacing(false);
      return toast.error(error?.message || "Failed to place order");
    }

    const { error: itemsErr } = await supabase.from("order_items").insert(
      items.map((i) => ({
        order_id: order.id,
        medicine_id: i.id,
        medicine_name: i.name,
        quantity: i.quantity,
        price: i.price,
      }))
    );

    setPlacing(false);
    if (itemsErr) return toast.error(itemsErr.message);

    cart.clear();
    await supabase.from("profiles").update({ address, phone }).eq("id", user.id);
    toast.success("Order placed successfully!");
    navigate({ to: "/orders" });
  };

  const handlePlaceOrder = () => {
    if (!validate()) return;
    if (payment === "online") {
      setPayOpen(true);
    } else {
      finalizeOrder();
    }
  };

  const handleDemoPay = async () => {
    if (cardNum.replace(/\s/g, "").length < 12) return toast.error("Invalid card number");
    if (!/^\d{2}\/\d{2}$/.test(cardExp)) return toast.error("Invalid expiry (MM/YY)");
    if (cardCvv.length < 3) return toast.error("Invalid CVV");
    setProcessing(true);
    await new Promise((r) => setTimeout(r, 1500));
    setProcessing(false);
    setPayOpen(false);
    toast.success("Payment successful (demo)");
    finalizeOrder();
  };

  return (
    <Layout>
      <h1 className="mb-6 text-3xl font-bold">Your Cart</h1>
      {items.length === 0 ? (
        <Card className="p-12 text-center">
          <ShoppingBag className="mx-auto mb-4 h-12 w-12 text-muted-foreground" />
          <p className="text-muted-foreground">Your cart is empty.</p>
          <Button asChild className="mt-4"><Link to="/medicines">Browse Medicines</Link></Button>
        </Card>
      ) : (
        <div className="grid gap-6 lg:grid-cols-[1fr_400px]">
          <div className="space-y-3">
            {items.map((i) => (
              <Card key={i.id} className="flex items-center gap-4 p-4">
                <div className="flex-1">
                  <h3 className="font-medium">{i.name}</h3>
                  <p className="text-sm text-muted-foreground">₹{i.price.toFixed(2)} each</p>
                </div>
                <div className="flex items-center gap-2">
                  <Button size="icon" variant="outline" className="h-8 w-8" onClick={() => cart.setQty(i.id, i.quantity - 1)}>
                    <Minus className="h-3 w-3" />
                  </Button>
                  <span className="w-8 text-center font-medium">{i.quantity}</span>
                  <Button size="icon" variant="outline" className="h-8 w-8" onClick={() => cart.setQty(i.id, i.quantity + 1)}>
                    <Plus className="h-3 w-3" />
                  </Button>
                </div>
                <div className="w-20 text-right font-semibold">₹{(i.price * i.quantity).toFixed(2)}</div>
                <Button size="icon" variant="ghost" onClick={() => cart.remove(i.id)}>
                  <Trash2 className="h-4 w-4 text-destructive" />
                </Button>
              </Card>
            ))}

            <Card className="p-4">
              <Label className="flex items-center gap-2 font-medium">
                <Upload className="h-4 w-4" /> Upload Prescription (optional)
              </Label>
              <p className="mt-1 text-xs text-muted-foreground">Image or PDF, max 5MB. Required for prescription medicines.</p>
              <div className="mt-3 flex items-center gap-3">
                <Input type="file" accept="image/*,application/pdf" onChange={handleFile} className="cursor-pointer" />
                {prescription && (
                  <span className="flex items-center gap-1 text-sm text-success">
                    <FileCheck className="h-4 w-4" /> {prescription.name}
                  </span>
                )}
              </div>
            </Card>
          </div>

          <Card className="h-fit p-6">
            <h2 className="text-lg font-semibold">Checkout</h2>
            <div className="mt-4 space-y-4">
              <div>
                <Label htmlFor="addr">Delivery Address</Label>
                <Textarea id="addr" rows={3} value={address} onChange={(e) => setAddress(e.target.value)} placeholder="House, Street, City, PIN" />
              </div>
              <div>
                <Label htmlFor="ph">Phone</Label>
                <Input id="ph" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="10-digit number" />
              </div>
              <div>
                <Label htmlFor="notes">Notes (optional)</Label>
                <Input id="notes" value={notes} onChange={(e) => setNotes(e.target.value)} />
              </div>
              <div>
                <Label>Payment Method</Label>
                <RadioGroup value={payment} onValueChange={(v) => setPayment(v as "cod" | "online")} className="mt-2">
                  <label className="flex cursor-pointer items-center gap-3 rounded-lg border p-3 hover:bg-accent">
                    <RadioGroupItem value="cod" id="cod" />
                    <div><div className="font-medium">Cash on Delivery</div><div className="text-xs text-muted-foreground">Pay when you receive</div></div>
                  </label>
                  <label className="flex cursor-pointer items-center gap-3 rounded-lg border p-3 hover:bg-accent">
                    <RadioGroupItem value="online" id="online" />
                    <div><div className="font-medium">Online Payment</div><div className="text-xs text-muted-foreground">Card / UPI (demo)</div></div>
                  </label>
                </RadioGroup>
              </div>
              <Separator />
              <div className="flex justify-between text-lg font-bold">
                <span>Total</span><span className="text-primary">₹{total.toFixed(2)}</span>
              </div>
              <Button className="w-full" size="lg" onClick={handlePlaceOrder} disabled={placing || uploading}>
                {uploading ? "Uploading..." : placing ? "Placing..." : payment === "online" ? "Pay & Place Order" : "Place Order"}
              </Button>
            </div>
          </Card>
        </div>
      )}

      <Dialog open={payOpen} onOpenChange={setPayOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2"><CreditCard className="h-5 w-5" /> Demo Payment</DialogTitle>
            <DialogDescription>This is a simulated payment gateway. No real charge is made.</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div>
              <Label htmlFor="cn">Card Number</Label>
              <Input id="cn" value={cardNum} onChange={(e) => setCardNum(e.target.value)} maxLength={19} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label htmlFor="ce">Expiry (MM/YY)</Label>
                <Input id="ce" value={cardExp} onChange={(e) => setCardExp(e.target.value)} maxLength={5} />
              </div>
              <div>
                <Label htmlFor="cc">CVV</Label>
                <Input id="cc" value={cardCvv} onChange={(e) => setCardCvv(e.target.value)} maxLength={4} type="password" />
              </div>
            </div>
            <div className="rounded-md bg-muted p-3 text-sm">
              Amount: <span className="font-bold text-primary">₹{total.toFixed(2)}</span>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setPayOpen(false)} disabled={processing}>Cancel</Button>
            <Button onClick={handleDemoPay} disabled={processing}>
              {processing ? "Processing..." : `Pay ₹${total.toFixed(2)}`}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Layout>
  );
}
