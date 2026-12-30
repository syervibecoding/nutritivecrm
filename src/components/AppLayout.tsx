import { Outlet } from "react-router-dom";
import { AppSidebar } from "./AppSidebar";
import { MasterProvider, useMaster } from "@/contexts/MasterContext";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";

function ImpersonationBanner() {
  const { impersonatedUserId, impersonatedName, clearImpersonation } = useMaster();
  if (!impersonatedUserId) return null;

  return (
    <div className="print:hidden bg-primary/10 border-b border-primary/20 px-6 py-2 flex items-center justify-between">
      <p className="text-sm font-medium text-primary">
        Visualizando como: <strong>{impersonatedName || "Nutricionista"}</strong>
      </p>
      <Button size="sm" variant="outline" className="rounded-xl gap-2" onClick={clearImpersonation}>
        <ArrowLeft className="h-3 w-3" /> Voltar ao Painel Master
      </Button>
    </div>
  );
}

function AppLayoutInner() {
  return (
    <div className="flex min-h-screen flex-col bg-background md:flex-row">
      <AppSidebar />
      <main className="min-w-0 flex-1 overflow-y-auto md:ml-64 print:ml-0 print:overflow-visible">
        <ImpersonationBanner />
        <div className="mx-auto max-w-5xl px-4 py-6 md:px-8 md:py-8">
          <Outlet />
        </div>
      </main>
    </div>
  );
}

export function AppLayout() {
  return (
    <MasterProvider>
      <AppLayoutInner />
    </MasterProvider>
  );
}
