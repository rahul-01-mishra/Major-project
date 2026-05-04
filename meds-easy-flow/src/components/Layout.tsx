import { Link, useNavigate } from "@tanstack/react-router";
import { ShoppingCart, LogOut, Pill, LayoutDashboard, User as UserIcon, Package } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import { useCart } from "@/lib/cart";
import { supabase } from "@/integrations/supabase/client";
import { Toaster } from "@/components/ui/sonner";

export function Layout({ children }: { children: React.ReactNode }) {
  const { user, isAdmin, loading } = useAuth();
  const { count } = useCart();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await supabase.auth.signOut();
    navigate({ to: "/login" });
  };

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-40 border-b bg-card/80 backdrop-blur">
        <div className="container mx-auto flex h-16 items-center justify-between px-4">
          <Link to="/" className="flex items-center gap-2 font-bold text-lg">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <Pill className="h-5 w-5" />
            </div>
            <span className="hidden sm:inline">MediShop</span>
          </Link>

          <nav className="flex items-center gap-1 sm:gap-2">
            {!loading && user && !isAdmin && (
              <>
                <Button asChild variant="ghost" size="sm">
                  <Link to="/medicines">Medicines</Link>
                </Button>
                <Button asChild variant="ghost" size="sm">
                  <Link to="/orders"><Package className="h-4 w-4 sm:mr-1" /><span className="hidden sm:inline">My Orders</span></Link>
                </Button>
                <Button asChild variant="ghost" size="sm" className="relative">
                  <Link to="/cart">
                    <ShoppingCart className="h-4 w-4" />
                    {count > 0 && (
                      <span className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-primary text-[10px] font-bold text-primary-foreground">
                        {count}
                      </span>
                    )}
                  </Link>
                </Button>
              </>
            )}
            {!loading && user && isAdmin && (
              <Button asChild variant="ghost" size="sm">
                <Link to="/admin"><LayoutDashboard className="h-4 w-4 sm:mr-1" /><span className="hidden sm:inline">Admin</span></Link>
              </Button>
            )}
            {!loading && user ? (
              <Button variant="outline" size="sm" onClick={handleLogout}>
                <LogOut className="h-4 w-4 sm:mr-1" /><span className="hidden sm:inline">Logout</span>
              </Button>
            ) : !loading ? (
              <>
                <Button asChild variant="ghost" size="sm"><Link to="/login">Login</Link></Button>
                <Button asChild size="sm"><Link to="/register"><UserIcon className="h-4 w-4 mr-1" />Register</Link></Button>
              </>
            ) : null}
          </nav>
        </div>
      </header>
      <main className="container mx-auto px-4 py-8">{children}</main>
      <Toaster richColors position="top-right" />
    </div>
  );
}
