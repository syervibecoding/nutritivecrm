import { LayoutDashboard, Users, MessageSquare, UserPlus, Calendar, Package, Leaf, LogOut, Settings, Shield } from "lucide-react";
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
    <aside className="fixed inset-y-0 left-0 z-30 flex w-64 flex-col bg-sidebar text-sidebar-foreground">
      <div className="flex h-16 items-center gap-3 px-6">
        <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-sidebar-primary/20">
          <Leaf className="h-5 w-5 text-sidebar-primary" />
        </div>
        <span className="font-serif text-xl font-bold text-sidebar-primary">Nutritive</span>
      </div>

      <nav className="mt-6 flex flex-1 flex-col gap-1 px-4">
        {isMaster && !impersonatedUserId && (
          <NavLink
            to="/master"
            className={cn(
              "flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition-all duration-200",
              location.pathname === "/master"
                ? "bg-sidebar-primary/15 text-sidebar-primary shadow-[0_1px_8px_-2px_hsl(90_35%_55%/0.2)]"
                : "text-sidebar-foreground/60 hover:bg-sidebar-accent hover:text-sidebar-foreground"
            )}
          >
            <Shield className="h-[18px] w-[18px]" />
            Painel Master
          </NavLink>
        )}
        {(!isMaster || impersonatedUserId) && links.map(({ to, label, icon: Icon }) => (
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

      <div className="border-t border-sidebar-border p-4 space-y-3">
        <div className="px-1">
          <p className="text-xs font-medium text-sidebar-foreground/70 truncate">{user?.email}</p>
          {isMaster && (
            <MasterBadge className="mt-1" />
          )}
        </div>
        <Button
          variant="ghost"
          size="sm"
          className="w-full justify-start gap-2 text-sidebar-foreground/60 hover:text-sidebar-foreground hover:bg-sidebar-accent rounded-xl"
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
