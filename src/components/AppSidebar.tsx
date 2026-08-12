import { LayoutDashboard, Users, MessageSquare, UserPlus, Calendar, Package, Leaf, LogOut, Settings, Shield, Palette } from "lucide-react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import { cn } from "@/lib/utils";
import { useAuth } from "@/contexts/AuthContext";
import { useUserRole } from "@/hooks/useUserRole";
import { useMaster } from "@/contexts/MasterContext";
import { Button } from "@/components/ui/button";

const links = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/agenda", label: "Agenda", icon: Calendar },
  { to: "/pacientes", label: "Pacientes", icon: Users },
  { to: "/novo-paciente", label: "Novo Paciente", icon: UserPlus },
  { to: "/pacotes", label: "Pacotes", icon: Package },
  { to: "/mensagens", label: "Mensagens", icon: MessageSquare },
  { to: "/configuracoes/ciclo", label: "Ciclo", icon: Settings },
  { to: "/aparencia", label: "Aparência", icon: Palette },
];

export function AppSidebar() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, signOut } = useAuth();
  const { data: roleData } = useUserRole();
  const { impersonatedUserId } = useMaster();

  const isMaster = roleData?.isMaster ?? false;

  const handleLogout = async () => {
    await signOut();
    navigate("/login");
  };

  return (
    <aside className="fixed inset-y-0 left-0 z-30 flex w-64 flex-col border-r border-sidebar-border/40 bg-sidebar text-sidebar-foreground">
      <div className="flex h-20 items-center gap-3 px-7">
        <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-sidebar-primary/15 ring-1 ring-sidebar-primary/20">
          <Leaf className="h-[18px] w-[18px] text-sidebar-primary" />
        </div>
        <div className="flex flex-col leading-tight">
          <span className="type-section-title tracking-tight text-sidebar-primary">Nutritive</span>
          <span className="text-[10px] uppercase tracking-[0.18em] text-sidebar-foreground/40">CRM</span>
        </div>
      </div>

      <nav className="mt-4 flex flex-1 flex-col gap-0.5 px-4">
        <p className="mb-2 px-3 text-[10px] font-medium uppercase tracking-[0.18em] text-sidebar-foreground/40">Menu</p>
        {isMaster && !impersonatedUserId && (
          <NavLink
            to="/master"
            className={cn(
              "group flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all duration-200",
              location.pathname === "/master"
                ? "bg-sidebar-primary/15 text-sidebar-primary shadow-[inset_0_1px_0_0_hsl(var(--sidebar-primary)/0.2)]"
                : "text-sidebar-foreground/55 hover:bg-sidebar-accent/60 hover:text-sidebar-foreground"
            )}
          >
            <Shield className="h-[17px] w-[17px]" />
            Painel Master
          </NavLink>
        )}
        {links
          .filter(({ to }) => !isMaster || impersonatedUserId || to === "/aparencia")
          .map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            className={cn(
              "group flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all duration-200",
              location.pathname === to
                ? "bg-sidebar-primary/15 text-sidebar-primary shadow-[inset_0_1px_0_0_hsl(var(--sidebar-primary)/0.2)]"
                : "text-sidebar-foreground/55 hover:bg-sidebar-accent/60 hover:text-sidebar-foreground"
            )}
          >
            <Icon className="h-[17px] w-[17px] transition-transform group-hover:scale-105" />
            {label}
          </NavLink>
        ))}
      </nav>

      <div className="border-t border-sidebar-border/40 p-4">
        <div className="mb-3 flex items-center gap-3 rounded-xl bg-sidebar-accent/40 px-3 py-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-sidebar-primary/20 font-display text-xs font-semibold text-sidebar-primary">
            {(user?.email?.[0] || "?").toUpperCase()}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-medium text-sidebar-foreground/85">{user?.email}</p>
            {isMaster && <MasterBadge className="mt-0.5" />}
          </div>
        </div>
        <Button
          variant="ghost"
          size="sm"
          className="w-full justify-start gap-2 rounded-xl text-sidebar-foreground/55 hover:bg-sidebar-accent/60 hover:text-sidebar-foreground"
          onClick={handleLogout}
        >
          <LogOut className="h-4 w-4" />
          Sair
        </Button>
      </div>
    </aside>
  );
}

function MasterBadge({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-full bg-sidebar-primary/15 px-2 py-0.5 text-[10px] font-semibold text-sidebar-primary", className)}>
      <Shield className="h-3 w-3" /> Master
    </span>
  );
}
