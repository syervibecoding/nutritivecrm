import { useParams, useNavigate } from "react-router-dom";
import { ArrowLeft, MessageCircle, Check, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { usePatient, useFollowUpSteps, useMarkStepSent, useMessageTemplates } from "@/hooks/usePatients";
import { FOLLOW_UP_STEPS, buildWhatsAppUrl, fillTemplate } from "@/lib/follow-up";
import { format } from "date-fns";
import { toast } from "sonner";

export default function PatientDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { data: patient, isLoading: loadingPatient } = usePatient(id);
  const { data: steps = [], isLoading: loadingSteps } = useFollowUpSteps(id);
  const { data: templates = [] } = useMessageTemplates();
  const markSent = useMarkStepSent();

  if (loadingPatient || loadingSteps) {
    return <p className="text-muted-foreground">Carregando...</p>;
  }

  if (!patient) {
    return <p className="text-muted-foreground">Paciente não encontrado.</p>;
  }

  const stepLabel = (name: string) =>
    FOLLOW_UP_STEPS.find((s) => s.name === name)?.label ?? name;

  const today = new Date().toISOString().split("T")[0];

  const getStatusVariant = (step: typeof steps[0]) => {
    if (step.status === "enviado") return "default" as const;
    if (step.due_date < today) return "destructive" as const;
    return "secondary" as const;
  };

  const getStatusLabel = (step: typeof steps[0]) => {
    if (step.status === "enviado") return "Enviado";
    if (step.due_date < today) return "Atrasado";
    return "Pendente";
  };

  const handleWhatsApp = (step: typeof steps[0]) => {
    const template = templates.find((t) => t.step_name === step.step_name);
    if (!template) {
      toast.error("Template não encontrado");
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
      <Button variant="ghost" onClick={() => navigate(-1)} className="gap-2">
        <ArrowLeft className="h-4 w-4" /> Voltar
      </Button>

      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-3xl font-bold">{patient.name}</h1>
          <p className="mt-1 text-muted-foreground">
            {patient.phone} · {patient.email || "Sem email"} ·{" "}
            {patient.birth_date ? format(new Date(patient.birth_date), "dd/MM/yyyy") : "Sem data de nascimento"}
          </p>
        </div>
        <div className="flex gap-2">
          <Badge variant={patient.package_type === "pacote" ? "default" : "secondary"}>
            {patient.package_type === "pacote" ? "Pacote" : "Avulsa"}
          </Badge>
          <Badge variant={patient.status === "ativo" ? "default" : "secondary"}>
            {patient.status}
          </Badge>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Timeline de Acompanhamento</CardTitle>
          <p className="text-sm text-muted-foreground">
            Consulta em {format(new Date(patient.first_consultation_date), "dd/MM/yyyy")}
          </p>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {steps.map((step, i) => (
              <div key={step.id} className="flex items-center gap-4">
                {/* Timeline line */}
                <div className="flex flex-col items-center">
                  <div className={`flex h-8 w-8 items-center justify-center rounded-full border-2 ${
                    step.status === "enviado"
                      ? "border-primary bg-primary text-primary-foreground"
                      : step.due_date < today
                        ? "border-destructive bg-destructive/10 text-destructive"
                        : "border-muted-foreground/30 text-muted-foreground"
                  }`}>
                    {step.status === "enviado" ? <Check className="h-4 w-4" /> : <span className="text-xs font-bold">{step.step_order}</span>}
                  </div>
                  {i < steps.length - 1 && (
                    <div className={`h-8 w-0.5 ${step.status === "enviado" ? "bg-primary" : "bg-border"}`} />
                  )}
                </div>

                {/* Content */}
                <div className="flex flex-1 items-center justify-between rounded-lg border p-3">
                  <div>
                    <p className="text-sm font-medium">{stepLabel(step.step_name)}</p>
                    <p className="text-xs text-muted-foreground">
                      {format(new Date(step.due_date), "dd/MM/yyyy")}
                      {step.sent_at && ` · Enviado em ${format(new Date(step.sent_at), "dd/MM HH:mm")}`}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant={getStatusVariant(step)}>{getStatusLabel(step)}</Badge>
                    {step.status !== "enviado" && (
                      <>
                        <Button size="sm" variant="outline" onClick={() => handleWhatsApp(step)}>
                          <MessageCircle className="mr-1 h-3 w-3" /> WhatsApp
                        </Button>
                        <Button size="sm" onClick={() => handleMarkSent(step.id)}>
                          <Check className="mr-1 h-3 w-3" /> Enviado
                        </Button>
                      </>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
