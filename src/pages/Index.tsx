import { Users, AlertTriangle, Cake, ClipboardList, MessageCircle, Check } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { usePatients, useTodayTasks, useMessageTemplates, useMarkStepSent } from "@/hooks/usePatients";
import { useNavigate } from "react-router-dom";
import { format, isAfter, addDays, isSameMonth } from "date-fns";
import { ptBR } from "date-fns/locale";
import { FOLLOW_UP_STEPS, buildWhatsAppUrl, fillTemplate } from "@/lib/follow-up";
import { toast } from "sonner";


const Index = () => {
  const navigate = useNavigate();
  const { data: patients = [] } = usePatients();
  const { data: todayTasks = [] } = useTodayTasks();
  const { data: templates = [] } = useMessageTemplates();
  const markSent = useMarkStepSent();

  const activePatients = patients.filter((p) => p.status === "ativo");
  const now = new Date();
  const currentMonth = now.getMonth();
  const currentYear = now.getFullYear();

  const birthdays = patients.filter((p) => {
    if (!p.birth_date) return false;
    const bd = new Date(p.birth_date);
    return bd.getMonth() === currentMonth;
  });

  const endOfCyclePatients = activePatients.filter((p) => {
    const endDate = addDays(new Date(p.first_consultation_date), 60);
    const daysUntilEnd = Math.ceil((endDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
    return daysUntilEnd >= 0 && daysUntilEnd <= 10;
  });

  const stepLabel = (name: string) =>
    FOLLOW_UP_STEPS.find((s) => s.name === name)?.label ?? name;

  const handleWhatsApp = (task: any) => {
    const patient = task.patients;
    if (!patient) return;
    const template = templates.find((t) => t.step_name === task.step_name);
    if (!template) {
      toast.error("Template não encontrado para esta etapa");
      return;
    }
    const message = fillTemplate(template.template_text, {
      nome: patient.name,
      data_consulta: format(new Date(patient.first_consultation_date), "dd/MM/yyyy"),
    });
    window.open(buildWhatsAppUrl(patient.phone, message), "_blank");
  };

  const handleMarkSent = async (stepId: string) => {
    try {
      await markSent.mutateAsync(stepId);
      toast.success("Etapa marcada como enviada!");
    } catch {
      toast.error("Erro ao atualizar etapa");
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold">Dashboard</h1>
        <p className="mt-1 text-muted-foreground">Visão geral dos seus pacientes</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Pacientes Ativos</CardTitle>
            <Users className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold font-serif">{activePatients.length}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Fim do Ciclo</CardTitle>
            <AlertTriangle className="h-4 w-4 text-accent" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold font-serif">{endOfCyclePatients.length}</div>
            <p className="text-xs text-muted-foreground">próximos 10 dias</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Aniversariantes</CardTitle>
            <Cake className="h-4 w-4 text-accent" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold font-serif">{birthdays.length}</div>
            <p className="text-xs text-muted-foreground">neste mês</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Tarefas de Hoje</CardTitle>
            <ClipboardList className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold font-serif">{todayTasks.length}</div>
            <p className="text-xs text-muted-foreground">mensagens pendentes</p>
          </CardContent>
        </Card>
      </div>

      {/* Today's Tasks */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Tarefas Pendentes</CardTitle>
        </CardHeader>
        <CardContent>
          {todayTasks.length === 0 ? (
            <p className="text-sm text-muted-foreground">Nenhuma mensagem pendente. Tudo em dia! 🎉</p>
          ) : (
            <div className="space-y-3">
              {todayTasks.slice(0, 10).map((task: any) => (
                <div
                  key={task.id}
                  className="flex items-center justify-between rounded-lg border p-3 transition-colors hover:bg-muted/50"
                >
                  <div
                    className="flex flex-1 items-center gap-3 cursor-pointer"
                    onClick={() => navigate(`/pacientes/${task.patient_id}`)}
                  >
                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10">
                      <ClipboardList className="h-4 w-4 text-primary" />
                    </div>
                    <div>
                      <p className="text-sm font-medium">{task.patients?.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {stepLabel(task.step_name)} · {format(new Date(task.due_date), "dd/MM")}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant={task.due_date < new Date().toISOString().split("T")[0] ? "destructive" : "secondary"}>
                      {task.due_date < new Date().toISOString().split("T")[0] ? "Atrasado" : "Pendente"}
                    </Badge>
                    <Button size="sm" variant="outline" onClick={(e) => { e.stopPropagation(); handleWhatsApp(task); }}>
                      <MessageCircle className="mr-1 h-3 w-3" /> WhatsApp
                    </Button>
                    <Button size="sm" onClick={(e) => { e.stopPropagation(); handleMarkSent(task.id); }}>
                      <Check className="mr-1 h-3 w-3" /> Enviado
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* End of cycle patients */}
      {endOfCyclePatients.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Pacientes Próximos do Fim do Ciclo</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {endOfCyclePatients.map((p) => {
                const endDate = addDays(new Date(p.first_consultation_date), 60);
                const daysLeft = Math.ceil((endDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
                return (
                  <div
                    key={p.id}
                    className="flex items-center justify-between rounded-lg border p-3 cursor-pointer hover:bg-muted/50"
                    onClick={() => navigate(`/pacientes/${p.id}`)}
                  >
                    <div>
                      <p className="text-sm font-medium">{p.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {p.package_type === "pacote" ? "Pacote" : "Avulsa"} · Termina em {daysLeft} dias
                      </p>
                    </div>
                    <Badge variant="outline" className="border-accent text-accent">Recompra</Badge>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}

      <Button onClick={() => navigate("/novo-paciente")} size="lg" className="w-full sm:w-auto">
        + Cadastrar Novo Paciente
      </Button>
    </div>
  );
};

export default Index;
