import { Users, DollarSign, LogIn, Gift } from "lucide-react";
import { toast } from "sonner";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useAllProfiles } from "@/hooks/useUserRole";
import { useAllPatients } from "@/hooks/usePatients";
import { useAllPackages } from "@/hooks/usePackages";
import { useGrantFreeAccess } from "@/hooks/useFreeAccess";
import { useMaster } from "@/contexts/MasterContext";
import { useNavigate } from "react-router-dom";


const MasterDashboard = () => {
  const navigate = useNavigate();
  const { data: allProfiles = [] } = useAllProfiles();
  const { data: patients = [] } = useAllPatients();
  const { data: packages = [] } = useAllPackages();
  const { setImpersonation } = useMaster();
  const grantAccess = useGrantFreeAccess();

  const handleGrant = (profile: any, days: number) => {
    grantAccess.mutate(
      { userId: profile.id, days },
      {
        onSuccess: () =>
          toast.success(
            days > 0
              ? `${days} dias de acesso liberados para ${profile.full_name || profile.email}`
              : "Acesso gratuito removido",
          ),
        onError: (e) => toast.error((e as Error).message),
      },
    );
  };


  const totalActive = patients.filter((p) => p.status === "ativo").length;
  const totalRevenue = patients
    .filter((p) => p.status === "ativo")
    .reduce((sum, p) => {
      const pkg = packages.find((pk) => pk.id === p.package_id);
      return sum + (pkg ? Number(pkg.price || 0) : 0);
    }, 0);

  const handleEnter = (profile: any) => {
    setImpersonation(profile.id, profile.full_name || profile.email);
    navigate("/dashboard");
  };

  return (
    <div className="space-y-8 page-enter">
      <div>
        <p className="text-sm font-medium text-muted-foreground">Painel Master 🛡️</p>
        <h1 className="type-page-title">Nutricionistas</h1>
      </div>

      <div className="grid gap-4 stagger sm:grid-cols-2 lg:grid-cols-3">
        <Card className="card-soft interactive-card">
          <CardContent className="p-4 sm:p-5">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-primary/10">
                <Users className="h-5 w-5 text-primary" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Nutricionistas</p>
                <p className="text-2xl font-semibold font-display tabular-nums">{allProfiles.length}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="card-soft interactive-card">
          <CardContent className="p-4 sm:p-5">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-green-100 text-green-600 dark:bg-green-900/30 dark:text-green-400">
                <Users className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Pacientes Ativos (Total)</p>
                <p className="text-2xl font-semibold font-display tabular-nums">{totalActive}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="card-soft interactive-card">
          <CardContent className="p-4 sm:p-5">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-green-100 text-green-600 dark:bg-green-900/30 dark:text-green-400">
                <DollarSign className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Receita Total</p>
                <p className="text-2xl font-semibold font-display tabular-nums">R$ {totalRevenue.toFixed(2).replace(".", ",")}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="space-y-3">
        {allProfiles.map((profile: any) => {
          const nutPatients = patients.filter((p) => p.user_id === profile.id);
          const nutActive = nutPatients.filter((p) => p.status === "ativo");
          const nutRevenue = nutActive.reduce((sum, p) => {
            const pkg = packages.find((pk) => pk.id === p.package_id);
            return sum + (pkg ? Number(pkg.price || 0) : 0);
          }, 0);

          const freeUntil = profile.free_access_until ? new Date(profile.free_access_until) : null;
          const freeActive = !!freeUntil && freeUntil.getTime() > Date.now();

          return (
            <Card key={profile.id} className="card-soft interactive-card">
              <CardContent className="flex flex-wrap items-center justify-between gap-4 p-4 sm:p-5">
                <div>
                  <p className="text-sm font-semibold">{profile.full_name || profile.email || "Sem nome"}</p>
                  <p className="text-xs text-muted-foreground">{profile.email}</p>
                  <div className="mt-1 flex flex-wrap gap-4 text-xs text-muted-foreground">
                    <span>{nutActive.length} pacientes ativos</span>
                    <span>R$ {nutRevenue.toFixed(2).replace(".", ",")}</span>
                    {freeActive && (
                      <span className="inline-flex items-center gap-1 font-medium text-primary">
                        <Gift className="h-3 w-3" /> Grátis até {freeUntil!.toLocaleDateString("pt-BR")}
                      </span>
                    )}
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    className="rounded-xl gap-2"
                    disabled={grantAccess.isPending}
                    onClick={() => handleGrant(profile, 7)}
                  >
                    <Gift className="h-4 w-4" /> 7 dias grátis
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    className="rounded-xl"
                    disabled={grantAccess.isPending}
                    onClick={() => handleGrant(profile, 30)}
                  >
                    30 dias
                  </Button>
                  {freeActive && (
                    <Button
                      size="sm"
                      variant="ghost"
                      className="rounded-xl text-destructive"
                      disabled={grantAccess.isPending}
                      onClick={() => handleGrant(profile, 0)}
                    >
                      Remover
                    </Button>
                  )}
                  <Button size="sm" className="rounded-xl gap-2" onClick={() => handleEnter(profile)}>
                    <LogIn className="h-4 w-4" /> Entrar
                  </Button>
                </div>
              </CardContent>
            </Card>
          );

        })}
      </div>
    </div>
  );
};

export default MasterDashboard;
