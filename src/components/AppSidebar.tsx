import { RefreshCw, LayoutDashboard, Apple, Camera, Stethoscope, Users, MessageSquare, Calendar, Package, Leaf, LogOut, Shield, Palette, ClipboardList, LockKeyhole, ChefHat } from "lucide-react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import { cn } from "@/lib/utils";
import { useAuth } from "@/contexts/AuthContext";
import { useUserRole } from "@/hooks/useUserRole";
import { useMaster } from "@/contexts/MasterContext";
import { useSubscription } from "@/hooks/useSubscription";
import { useMyFreeAccess } from "@/hooks/useFreeAccess";
import { Button } from "@/components/ui/button";

const links = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/agenda", label: "Agenda", icon: Calendar },
  { to: "/pacientes", label: "Pacientes", icon: Users },
  { to: "/reservas", label: "Lista de espera", icon: ClipboardList },
  { to: "/alimentos", label: "Alimentos", icon: Apple },
  { to: "/diario", label: "Diário alimentar", icon: Camera },
  { to: "/receitas", label: "Receitas", icon: ChefHat },
  { to: "/consultorio", label: "Meu consultório", icon: Stethoscope },
  { to: "/pacotes", label: "Pacotes", icon: Package },
  { to: "/mensagens", label: "Mensagens", icon: MessageSquare },
  { to: "/configuracoes/ciclo", label: "Ciclo", icon: RefreshCw },
  { to: "/aparencia", label: "Aparência", icon: Palette },
];

/** Item fica marcado também nas páginas de dentro (ex.: um paciente, novo paciente, uma receita). */
const isLinkActive = (path: string, to: string) =>
  path === to || path.startsWith(`${to}/`) || (to === "/pacientes" && path === "/novo-paciente");

export function AppSidebar() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, signOut } = useAuth();
  const { data: roleData } = useUserRole();
  const { impersonatedUserId } = useMaster();

  const isMaster = roleData?.isMaster ?? false;
  const { isActive } = useSubscription();
  const { hasFreeAccess } = useMyFreeAccess();
  const paidAccess = isMaster || isActive || hasFreeAccess;

  const handleLogout = async () => {
    await signOut();
    navigate("/login");
  };

  return (
    <aside className="print:hidden sticky top-0 z-30 flex w-full shrink-0 flex-col md:h-screen md:overflow-y-auto md:fixed md:inset-y-0 md:left-0 md:w-64 border-r border-sidebar-border/40 bg-sidebar text-sidebar-foreground">
      <div className="flex h-14 items-center gap-3 px-4 md:h-20 md:px-7">
        <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-sidebar-primary/15 ring-1 ring-sidebar-primary/20">
          <Leaf className="h-[18px] w-[18px] text-sidebar-primary" />
        </div>
        <div className="flex flex-col leading-tight">
          <span className="type-section-title tracking-tight text-sidebar-primary">Nutritive</span>
          <span className="text-[10px] uppercase tracking-[0.18em] text-sidebar-foreground/40">CRM</span>
        </div>
      </div>

      <nav className="flex gap-0.5 overflow-x-auto px-2 pb-2 md:mt-4 md:flex-1 md:flex-col md:px-4 md:pb-0">
        <p className="hidden md:block mb-2 px-3 text-[10px] font-medium uppercase tracking-[0.18em] text-sidebar-foreground/40">Menu</p>
        {isMaster && !impersonatedUserId && (
          <NavLink
            to="/master"
            className={cn(
              "group flex shrink-0 items-center whitespace-nowrap gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all duration-200",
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
          .filter(({ to }) => !isMaster || impersonatedUserId || to === "/aparencia" || to === "/reservas")
          .map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to === "/reservas" || paidAccess ? to : "/assinatura"}
            className={cn(
              "group flex shrink-0 items-center whitespace-nowrap gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all duration-200",
              isLinkActive(location.pathname, to)
                ? "bg-sidebar-primary/15 text-sidebar-primary shadow-[inset_0_1px_0_0_hsl(var(--sidebar-primary)/0.2)]"
                : "text-sidebar-foreground/55 hover:bg-sidebar-accent/60 hover:text-sidebar-foreground"
            )}
          >
            <Icon className="h-[17px] w-[17px] transition-transform group-hover:scale-105" />
            {label}
            {to !== "/reservas" && !paidAccess && <LockKeyhole aria-label="Acesso pago" className="ml-auto h-3 w-3 shrink-0" />}
          </NavLink>
        ))}
      <Button variant="ghost" size="sm" className="shrink-0 md:hidden" onClick={handleLogout}>Sair</Button>
      </nav>

      <div className="hidden md:block border-t border-sidebar-border/40 p-4">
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
