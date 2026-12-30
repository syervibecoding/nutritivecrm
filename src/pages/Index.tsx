import { Users, Cake, ClipboardList, MessageCircle, Check, ArrowRight, DollarSign, CreditCard, Wallet, Banknote, Building, AlertTriangle } from "lucide-react";
import { todayIso } from "@/lib/dates";
import { DashboardCharts } from "@/components/DashboardCharts";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { usePatients, useTodayTasks, useMessageTemplates, useMarkStepSent } from "@/hooks/usePatients";
import { usePackages } from "@/hooks/usePackages";
import { useUserRole } from "@/hooks/useUserRole";
import { useMaster } from "@/contexts/MasterContext";
import { useNavigate, Navigate } from "react-router-dom";
import { format, addDays, parseISO } from "date-fns";
import { stepLabel, buildWhatsAppUrl, cycleLengthDays, daysUntilCycleEnd, fillTemplate } from "@/lib/follow-up";
import { useFollowUpConfigs } from "@/hooks/useFollowUpConfig";
import { toast } from "sonner";

const PAYMENT_LABELS: Record<string, { label: string; icon: any; color: string }> = {
  pix: { label: "PIX", icon: Wallet, color: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400" },
  cartao: { label: "Cartão", icon: CreditCard, color: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400" },
  dinheiro: { label: "Dinheiro", icon: Banknote, color: "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400" },
  transferencia: { label: "Transferência", icon: Building, color: "bg-violet-100 text-violet-700 dark:bg-violet-900/30 dark:text-violet-400" },
};

const Index = () => {
  const navigate = useNavigate();
  const { data: patients = [] } = usePatients();
  const { data: packages = [] } = usePackages();
  const { data: todayTasks = [] } = useTodayTasks();
  const { data: templates = [] } = useMessageTemplates();
  const { data: followUpConfigs = [] } = useFollowUpConfigs();
  const markSent = useMarkStepSent();
  const { data: roleData } = useUserRole();
  const { impersonatedUserId } = useMaster();

  const isMaster = roleData?.isMaster ?? false;

  // If master and not impersonating, redirect to master dashboard
  if (isMaster && !impersonatedUserId) {
    return <Navigate to="/master" replace />;
  }

  const activePatients = patients.filter((p) => p.status === "ativo");
  const now = new Date();
  const currentMonth = now.getMonth();

  const birthdays = patients.filter((p) => {
    if (!p.birth_date) return false;
    return parseISO(p.birth_date).getMonth() === currentMonth;
  });

  const cycleDays = cycleLengthDays(followUpConfigs);
  const endOfCyclePatients = activePatients.filter((p) => {
    const daysLeft = daysUntilCycleEnd(p.first_consultation_date, cycleDays, now);
    return daysLeft >= 0 && daysLeft <= 10;
  });

  const totalRevenue = activePatients.reduce((sum, p) => {
    const pkg = packages.find((pk) => pk.id === p.package_id);
    return sum + (pkg ? Number(pkg.price || 0) : 0);
  }, 0);

  const paymentBreakdown = activePatients.reduce((acc, p) => {
    const method = (p as any).payment_method || "sem_info";
    const pkg = packages.find((pk) => pk.id === p.package_id);
    const value = pkg ? Number(pkg.price || 0) : 0;
    acc[method] = (acc[method] || 0) + value;
    return acc;
  }, {} as Record<string, number>);

  const installmentRevenue = activePatients
    .filter((p) => (p as any).payment_method === "cartao" && (p as any).installments > 1)
    .reduce((sum, p) => {
      const pkg = packages.find((pk) => pk.id === p.package_id);
      return sum + (pkg ? Number(pkg.price || 0) : 0);
    }, 0);

  const overduePayments = activePatients.filter((p) => (p as any).payment_status === "atrasado");
  const pendingPayments = activePatients.filter((p) => (p as any).payment_status === "pendente");

  const labelOf = (name: string) => stepLabel(name, followUpConfigs);

  const handleWhatsApp = (task: any) => {
    const patient = task.patients;
    if (!patient) return;
    const template = templates.find((t) => t.step_name === task.step_name);
    if (!template) { toast.error("Template não encontrado"); return; }
    const message = fillTemplate(template.template_text, {
      nome: patient.name,
      data_consulta: format(parseISO(patient.first_consultation_date), "dd/MM/yyyy"),
    });
    window.open(buildWhatsAppUrl(patient.phone, message), "_blank");
  };

  const handleMarkSent = async (stepId: string) => {
    try { await markSent.mutateAsync(stepId); toast.success("Marcado como enviado"); } catch { toast.error("Não foi possível marcar como enviado. Tente de novo."); }
  };

  return (
    <div className="space-y-10 page-enter">
      <div className="flex items-end justify-between">
        <div>
          <p className="type-label !text-primary/70">Visão geral</p>
          <h1 className="type-page-title mt-2 !text-[2.25rem]">Dashboard</h1>
        </div>
      </div>

      {/* Stat Cards */}
      <div className="grid gap-4 stagger sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: "Pacientes Ativos", value: activePatients.length, icon: Users, color: "bg-primary/10 text-primary" },
          { label: "Receita Ativa", value: `R$ ${totalRevenue.toFixed(2).replace('.', ',')}`, icon: DollarSign, color: "bg-green-100 text-green-600 dark:bg-green-900/30 dark:text-green-400" },
          { label: "Aniversariantes", value: birthdays.length, icon: Cake, color: "bg-accent/10 text-accent", sub: "este mês" },
          { label: "Mensagens a enviar", value: todayTasks.length, icon: ClipboardList, color: "bg-primary/10 text-primary", sub: "hoje e atrasadas" },
        ].map((item) => (
          <Card key={item.label} className="card-soft interactive-card overflow-hidden">
            <CardContent className="p-4 sm:p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="type-label !text-[10px]">{item.label}</p>
                  <p className="type-metric mt-1.5">{item.value}</p>
                  {item.sub && <p className="text-[11px] text-muted-foreground">{item.sub}</p>}
                </div>
                <div className={`flex h-11 w-11 items-center justify-center rounded-2xl ${item.color}`}>
                  <item.icon className="h-5 w-5" />
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Payment Breakdown */}
      <div className="grid gap-4 stagger sm:grid-cols-2 lg:grid-cols-4">
        {Object.entries(PAYMENT_LABELS).map(([key, { label, icon: Icon, color }]) => (
          <Card key={key} className="card-soft interactive-card">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className={`flex h-9 w-9 items-center justify-center rounded-xl ${color}`}>
                  <Icon className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">{label}</p>
                  <p className="text-lg font-semibold font-display tabular-nums">
                    R$ {(paymentBreakdown[key] || 0).toFixed(2).replace('.', ',')}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {installmentRevenue > 0 && (
        <Card className="card-soft interactive-card">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400">
                  <CreditCard className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Receita Parcelada (Cartão)</p>
                  <p className="text-lg font-semibold font-display tabular-nums">R$ {installmentRevenue.toFixed(2).replace('.', ',')}</p>
                </div>
              </div>
              <p className="text-xs text-muted-foreground">
                {activePatients.filter((p) => (p as any).payment_method === "cartao" && (p as any).installments > 1).length} paciente(s)
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Inadimplência Alert */}
      {(overduePayments.length > 0 || pendingPayments.length > 0) && (
        <Card className="card-soft interactive-card border-destructive/30">
          <CardContent className="p-4 sm:p-6">
            <div className="mb-4 flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-destructive" />
              <h2 className="type-section-title">Controle de Inadimplência</h2>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {overduePayments.length > 0 && (
                <div className="rounded-xl bg-destructive/10 p-4">
                  <p className="text-sm font-semibold text-destructive">{overduePayments.length} pagamento(s) atrasado(s)</p>
                  <div className="mt-2 space-y-1">
                    {overduePayments.slice(0, 5).map((p) => {
                      const pkg = packages.find((pk) => pk.id === p.package_id);
                      return (
                        <div key={p.id} className="flex items-center justify-between cursor-pointer hover:bg-destructive/5 rounded-lg px-2 py-1" onClick={() => navigate(`/pacientes/${p.id}`)}>
                          <span className="text-xs font-medium">{p.name}</span>
                          <span className="text-xs text-muted-foreground">R$ {(pkg?.price || 0).toFixed(2).replace('.', ',')}</span>
                        </div>
                      );
                    })}
                    {overduePayments.length > 5 && <p className="text-xs text-muted-foreground mt-1">+{overduePayments.length - 5} mais...</p>}
                  </div>
                </div>
              )}
              {pendingPayments.length > 0 && (
                <div className="rounded-xl bg-muted p-4">
                  <p className="text-sm font-semibold text-foreground">{pendingPayments.length} pagamento(s) pendente(s)</p>
                  <div className="mt-2 space-y-1">
                    {pendingPayments.slice(0, 5).map((p) => {
                      const pkg = packages.find((pk) => pk.id === p.package_id);
                      return (
                        <div key={p.id} className="flex items-center justify-between cursor-pointer hover:bg-muted/80 rounded-lg px-2 py-1" onClick={() => navigate(`/pacientes/${p.id}`)}>
                          <span className="text-xs font-medium">{p.name}</span>
                          <span className="text-xs text-muted-foreground">R$ {(pkg?.price || 0).toFixed(2).replace('.', ',')}</span>
                        </div>
                      );
                    })}
                    {pendingPayments.length > 5 && <p className="text-xs text-muted-foreground mt-1">+{pendingPayments.length - 5} mais...</p>}
                  </div>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Charts */}
      <DashboardCharts patients={patients} packages={packages} />

      {/* Today's Tasks */}
      <Card className="card-soft interactive-card">
        <CardContent className="p-4 sm:p-6">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="type-section-title">Tarefas Pendentes</h2>
            <Badge variant="secondary" className="rounded-full">{todayTasks.length}</Badge>
          </div>
          {todayTasks.length === 0 ? (
            <p className="text-sm text-muted-foreground">Nenhuma mensagem pendente. Tudo em dia! 🎉</p>
          ) : (
            <div className="space-y-2">
              {todayTasks.slice(0, 10).map((task: any) => (
                <div key={task.id} className="flex items-center justify-between rounded-xl bg-muted/50 p-3 transition-colors hover:bg-muted">
                  <div className="flex flex-1 items-center gap-3 cursor-pointer" onClick={() => navigate(`/pacientes/${task.patient_id}`)}>
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10">
                      <ClipboardList className="h-4 w-4 text-primary" />
                    </div>
                    <div>
                      <p className="text-sm font-medium">{task.patients?.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {labelOf(task.step_name)} · {format(parseISO(task.due_date), "dd/MM")}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant={task.due_date < todayIso() ? "destructive" : "secondary"} className="rounded-full text-[11px]">
                      {task.due_date < todayIso() ? "Atrasado" : "Pendente"}
                    </Badge>
                    <Button size="sm" variant="outline" className="rounded-xl" onClick={(e) => { e.stopPropagation(); handleWhatsApp(task); }}>
                      <MessageCircle className="mr-1 h-3 w-3" /> WhatsApp
                    </Button>
                    <Button size="sm" className="rounded-xl" onClick={(e) => { e.stopPropagation(); handleMarkSent(task.id); }}>
                      <Check className="mr-1 h-3 w-3" /> Enviar
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
          {todayTasks.length > 10 && (
            <Button variant="link" className="mt-2 h-auto p-0 text-sm" onClick={() => navigate("/agenda")}>Ver todas as {todayTasks.length} na Agenda <ArrowRight className="ml-1 h-3 w-3" /></Button>
          )}
        </CardContent>
      </Card>

      {/* End of cycle */}
      {endOfCyclePatients.length > 0 && (
        <Card className="card-soft interactive-card">
          <CardContent className="p-4 sm:p-6">
            <h2 className="mb-4 type-section-title">Próximos do Fim do Ciclo</h2>
            <div className="space-y-2">
              {endOfCyclePatients.map((p) => {
                const daysLeft = daysUntilCycleEnd(p.first_consultation_date, cycleDays, now);
                return (
                  <div key={p.id} className="flex items-center justify-between rounded-xl bg-muted/50 p-3 cursor-pointer hover:bg-muted" onClick={() => navigate(`/pacientes/${p.id}`)}>
                    <div>
                      <p className="text-sm font-medium">{p.name}</p>
                      <p className="text-xs text-muted-foreground">Termina em {daysLeft} dias</p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="outline" className="rounded-full border-accent text-accent">Recompra</Badge>
                      <ArrowRight className="h-4 w-4 text-muted-foreground" />
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}

      <Button onClick={() => navigate("/novo-paciente")} size="lg" className="rounded-xl">
        + Cadastrar Novo Paciente
      </Button>
    </div>
  );
};

export default Index;
