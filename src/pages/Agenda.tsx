import { useState, useMemo } from "react";
import { todayIso } from "@/lib/dates";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { useFollowUpAll, useMessageTemplates, useMarkStepSent, useUnmarkStepSent } from "@/hooks/usePatients";
import { useFollowUpConfigs } from "@/hooks/useFollowUpConfig";
import { buildWhatsAppUrl, fillTemplate, stepLabel } from "@/lib/follow-up";
import { addDays, format, parseISO } from "date-fns";
import { ptBR } from "date-fns/locale";
import { MessageCircle, Check, Undo2 } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";

export default function Agenda() {
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const { data: allSteps = [] } = useFollowUpAll();
  const { data: templates = [] } = useMessageTemplates();
  const { data: followUpConfigs = [] } = useFollowUpConfigs();
  const markSent = useMarkStepSent();
  const unmarkSent = useUnmarkStepSent();
  const handleUndoSent = async (stepId: string) => {
    try { await unmarkSent.mutateAsync(stepId); toast.success("Envio desfeito"); } catch { toast.error("Não foi possível desfazer o envio. Tente de novo."); }
  };
  const navigate = useNavigate();

  const labelOf = (name: string) => stepLabel(name, followUpConfigs);

  const today = todayIso();
  const [view, setView] = useState<"dia" | "atrasados" | "semana">("dia");

  // Dias no calendário: vermelho = pendência vencida; destaque = pendente; apagado = tudo enviado
  const { overdueDays, pendingDays, doneDays } = useMemo(() => {
    const byDay = new Map<string, { pending: boolean }>();
    allSteps.forEach((step: any) => {
      const cur = byDay.get(step.due_date) ?? { pending: false };
      if (step.status !== "enviado") cur.pending = true;
      byDay.set(step.due_date, cur);
    });
    const overdue: Date[] = [], pending: Date[] = [], done: Date[] = [];
    byDay.forEach((v, iso) => {
      const d = parseISO(iso);
      if (!v.pending) done.push(d);
      else if (iso < today) overdue.push(d);
      else pending.push(d);
    });
    return { overdueDays: overdue, pendingDays: pending, doneDays: done };
  }, [allSteps, today]);

  const tasksForDay = useMemo(() => {
    if (view === "atrasados") return allSteps.filter((step: any) => step.status !== "enviado" && step.due_date < today);
    if (view === "semana") {
      const end = format(addDays(parseISO(today), 6), "yyyy-MM-dd");
      return allSteps.filter((step: any) => step.due_date >= today && step.due_date <= end);
    }
    if (!selectedDate) return [];
    const dateStr = format(selectedDate, "yyyy-MM-dd");
    return allSteps.filter((step: any) => step.due_date === dateStr);
  }, [allSteps, selectedDate, view, today]);
  const overdueCount = useMemo(() => allSteps.filter((s: any) => s.status !== "enviado" && s.due_date < today).length, [allSteps, today]);

  const getStatusVariant = (step: any) => {
    if (step.status === "enviado") return "default" as const;
    if (step.due_date < today) return "destructive" as const;
    return "secondary" as const;
  };
  const getStatusLabel = (step: any) => {
    if (step.status === "enviado") return "Enviado";
    if (step.due_date < today) return "Atrasado";
    return "Pendente";
  };

  const handleWhatsApp = (step: any) => {
    const patient = step.patients;
    if (!patient) return;
    const template = templates.find((t) => t.step_name === step.step_name);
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
    <div className="space-y-6 page-enter">
      <div>
        <h1 className="type-page-title">Agenda</h1>
        <p className="mt-1 text-sm text-muted-foreground">Visualize todos os acompanhamentos por dia</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[auto_1fr]">
        <Card className="card-soft interactive-card h-fit">
          <CardContent className="p-4">
            <Calendar
              mode="single"
              selected={selectedDate}
              onSelect={(date) => { if (date) { setSelectedDate(date); setView("dia"); } }}
              locale={ptBR}
              modifiers={{ overdue: overdueDays, pending: pendingDays, done: doneDays }}
              modifiersClassNames={{
                overdue: "bg-destructive/15 font-bold text-destructive",
                pending: "bg-primary/20 font-bold text-primary",
                done: "text-muted-foreground line-through decoration-primary/40",
              }}
            />
            <div className="mt-2 flex flex-wrap gap-3 px-1 text-[11px] text-muted-foreground">
              <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded bg-destructive/40" /> Atrasado</span>
              <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded bg-primary/40" /> Pendente</span>
              <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded bg-muted-foreground/30" /> Tudo enviado</span>
            </div>
          </CardContent>
        </Card>

        <Card className="card-soft interactive-card">
          <CardContent className="p-4 sm:p-6">
            <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="type-section-title">
                  {view === "atrasados" ? "Mensagens atrasadas" : view === "semana" ? "Próximos 7 dias" : selectedDate ? format(selectedDate, "dd 'de' MMMM 'de' yyyy", { locale: ptBR }) : "Selecione um dia"}
                </h2>
                <p className="text-xs text-muted-foreground">{tasksForDay.length} acompanhamento{tasksForDay.length !== 1 ? "s" : ""}</p>
              </div>
              <div className="flex flex-wrap gap-1">
                <Button size="sm" variant={view === "dia" ? "default" : "outline"} className="rounded-xl" onClick={() => setView("dia")}>Dia</Button>
                <Button size="sm" variant={view === "semana" ? "default" : "outline"} className="rounded-xl" onClick={() => setView("semana")}>Próximos 7 dias</Button>
                <Button size="sm" variant={view === "atrasados" ? "destructive" : "outline"} className="rounded-xl" onClick={() => setView("atrasados")}>Atrasados{overdueCount ? ` (${overdueCount})` : ""}</Button>
              </div>
            </div>
            {tasksForDay.length === 0 ? (
              <p className="text-sm text-muted-foreground">{view === "atrasados" ? "Nenhuma mensagem atrasada. Tudo em dia!" : view === "semana" ? "Nenhum acompanhamento nos próximos 7 dias." : "Nenhum acompanhamento neste dia."}</p>
            ) : (
              <div className="space-y-2">
                {tasksForDay.map((step: any) => (
                  <div key={step.id} className="flex items-center justify-between rounded-xl bg-muted/50 p-3">
                    <div className="flex-1 cursor-pointer" onClick={() => navigate(`/pacientes/${step.patient_id}`)}>
                      <p className="text-sm font-medium">{step.patients?.name ?? "Paciente"}</p>
                      <p className="text-xs text-muted-foreground">
                        {view !== "dia" && `${format(parseISO(step.due_date), "dd/MM")} · `}{labelOf(step.step_name)}
                        {step.sent_at && ` · Enviado em ${format(new Date(step.sent_at), "dd/MM HH:mm")}`}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant={getStatusVariant(step)} className="rounded-full text-[11px]">{getStatusLabel(step)}</Badge>
                      {step.status === "enviado" && (
                        <Button size="sm" variant="ghost" className="rounded-xl text-xs" disabled={unmarkSent.isPending} onClick={() => handleUndoSent(step.id)}>
                          <Undo2 className="mr-1 h-3 w-3" /> Desfazer envio
                        </Button>
                      )}
                      {step.status !== "enviado" && (
                        <>
                          <Button size="sm" variant="outline" className="rounded-xl" onClick={() => handleWhatsApp(step)}>
                            <MessageCircle className="mr-1 h-3 w-3" /> WhatsApp
                          </Button>
                          <Button size="sm" className="rounded-xl" onClick={() => handleMarkSent(step.id)}>
                            <Check className="mr-1 h-3 w-3" /> Enviar
                          </Button>
                        </>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
