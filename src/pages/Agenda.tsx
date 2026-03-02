import { useState, useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { useFollowUpAll, useMessageTemplates, useMarkStepSent } from "@/hooks/usePatients";
import { FOLLOW_UP_STEPS, buildWhatsAppUrl, fillTemplate } from "@/lib/follow-up";
import { format, isSameDay } from "date-fns";
import { ptBR } from "date-fns/locale";
import { MessageCircle, Check } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";

export default function Agenda() {
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const { data: allSteps = [] } = useFollowUpAll();
  const { data: templates = [] } = useMessageTemplates();
  const markSent = useMarkStepSent();
  const navigate = useNavigate();

  const stepLabel = (name: string) =>
    FOLLOW_UP_STEPS.find((s) => s.name === name)?.label ?? name;

  // Days that have tasks
  const daysWithTasks = useMemo(() => {
    const days: Date[] = [];
    allSteps.forEach((step: any) => {
      const d = new Date(step.due_date + "T12:00:00");
      if (!days.some((existing) => isSameDay(existing, d))) {
        days.push(d);
      }
    });
    return days;
  }, [allSteps]);

  // Tasks for selected date
  const tasksForDay = useMemo(() => {
    if (!selectedDate) return [];
    const dateStr = format(selectedDate, "yyyy-MM-dd");
    return allSteps.filter((step: any) => step.due_date === dateStr);
  }, [allSteps, selectedDate]);

  const today = new Date().toISOString().split("T")[0];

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
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Agenda</h1>
        <p className="mt-1 text-muted-foreground">
          Visualize todos os acompanhamentos por dia
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[auto_1fr]">
        {/* Calendar */}
        <Card className="h-fit">
          <CardContent className="p-3">
            <Calendar
              mode="single"
              selected={selectedDate}
              onSelect={(date) => date && setSelectedDate(date)}
              locale={ptBR}
              modifiers={{ hasTasks: daysWithTasks }}
              modifiersClassNames={{
                hasTasks: "bg-primary/20 font-bold text-primary",
              }}
            />
          </CardContent>
        </Card>

        {/* Tasks for selected day */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">
              {selectedDate
                ? format(selectedDate, "dd 'de' MMMM 'de' yyyy", { locale: ptBR })
                : "Selecione um dia"}
            </CardTitle>
            <p className="text-sm text-muted-foreground">
              {tasksForDay.length} acompanhamento{tasksForDay.length !== 1 ? "s" : ""}
            </p>
          </CardHeader>
          <CardContent>
            {tasksForDay.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                Nenhum acompanhamento neste dia.
              </p>
            ) : (
              <div className="space-y-3">
                {tasksForDay.map((step: any) => (
                  <div
                    key={step.id}
                    className="flex items-center justify-between rounded-lg border p-3"
                  >
                    <div
                      className="flex-1 cursor-pointer"
                      onClick={() => navigate(`/pacientes/${step.patient_id}`)}
                    >
                      <p className="text-sm font-medium">
                        {step.patients?.name ?? "Paciente"}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {stepLabel(step.step_name)}
                        {step.sent_at &&
                          ` · Enviado em ${format(new Date(step.sent_at), "dd/MM HH:mm")}`}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant={getStatusVariant(step)}>
                        {getStatusLabel(step)}
                      </Badge>
                      {step.status !== "enviado" && (
                        <>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleWhatsApp(step)}
                          >
                            <MessageCircle className="mr-1 h-3 w-3" /> WhatsApp
                          </Button>
                          <Button
                            size="sm"
                            onClick={() => handleMarkSent(step.id)}
                          >
                            <Check className="mr-1 h-3 w-3" /> Enviado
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
