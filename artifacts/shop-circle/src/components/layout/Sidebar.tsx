import { Link, useLocation } from "wouter";
import { cn } from "@/lib/utils";
import { 
  LayoutDashboard, 
  ShoppingBag, 
  Calendar, 
  Users, 
  Settings, 
  CreditCard,
  Building
} from "lucide-react";
import { useAuth } from "@/hooks/use-auth";

interface SidebarProps extends React.HTMLAttributes<HTMLDivElement> {}

export function Sidebar({ className }: SidebarProps) {
  const [location] = useLocation();
  const { user } = useAuth();

  if (!user) return null;

  const links = (() => {
    switch (user.role) {
      case "admin":
        return [
          { href: "/admin", label: "Overview", icon: LayoutDashboard },
          { href: "/admin/users", label: "Users", icon: Users },
          { href: "/admin/services", label: "Services", icon: ShoppingBag },
          { href: "/admin/transactions", label: "Transactions", icon: CreditCard },
        ];
      case "vendor":
        return [
          { href: "/vendor", label: "Overview", icon: LayoutDashboard },
          { href: "/vendor/services", label: "My Services", icon: ShoppingBag },
          { href: "/vendor/bookings", label: "Bookings", icon: Calendar },
        ];
      case "user":
        return [
          { href: "/dashboard", label: "My Bookings", icon: Calendar },
        ];
      default:
        return [];
    }
  })();

  return (
    <div className={cn("pb-12 w-64 hidden md:block border-r min-h-[calc(100vh-4rem)] bg-muted/20", className)}>
      <div className="space-y-4 py-4">
        <div className="px-3 py-2">
          <h2 className="mb-2 px-4 text-lg font-semibold tracking-tight">
            Dashboard
          </h2>
          <div className="space-y-1">
            {links.map((link) => (
              <Link key={link.href} href={link.href}>
                <div
                  className={cn(
                    "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium hover:bg-accent hover:text-accent-foreground cursor-pointer transition-colors",
                    location === link.href ? "bg-accent text-accent-foreground" : "transparent"
                  )}
                >
                  <link.icon className="h-4 w-4" />
                  {link.label}
                </div>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
