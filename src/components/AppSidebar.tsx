import { LayoutDashboard, Users, MessageSquare, UserPlus, Calendar, Package, Leaf } from "lucide-react";
import { NavLink, useLocation } from "react-router-dom";
import { cn } from "@/lib/utils";

const links = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/agenda", label: "Agenda", icon: Calendar },
  { to: "/pacientes", label: "Pacientes", icon: Users },
  { to: "/novo-paciente", label: "Novo Paciente", icon: UserPlus },
  { to: "/pacotes", label: "Pacotes", icon: Package },
  { to: "/mensagens", label: "Mensagens", icon: MessageSquare },
];

export function AppSidebar() {
  const location = useLocation();

  return (
    <aside className="fixed inset-y-0 left-0 z-30 flex w-64 flex-col bg-sidebar text-sidebar-foreground">
      <div className="flex h-16 items-center gap-3 px-6">
        <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-sidebar-primary/20">
          <Leaf className="h-5 w-5 text-sidebar-primary" />
        </div>
        <span className="font-serif text-xl font-bold text-sidebar-primary">Nutritive</span>
      </div>

      <nav className="mt-6 flex flex-1 flex-col gap-1 px-4">
        {links.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            className={cn(
              "flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition-all duration-200",
              location.pathname === to
                ? "bg-sidebar-primary/15 text-sidebar-primary shadow-[0_1px_8px_-2px_hsl(90_35%_55%/0.2)]"
                : "text-sidebar-foreground/60 hover:bg-sidebar-accent hover:text-sidebar-foreground"
            )}
          >
            <Icon className="h-[18px] w-[18px]" />
            {label}
          </NavLink>
        ))}
      </nav>

      <div className="border-t border-sidebar-border p-5">
        <p className="text-xs text-sidebar-foreground/40">Nutritive CRM v1.0</p>
      </div>
    </aside>
  );
}
