import { useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { ArrowLeft, MessageCircle, Check, Pencil, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogDescription } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { usePatient, useFollowUpSteps, useMarkStepSent, useMessageTemplates, useUpdatePatient, useDeletePatient } from "@/hooks/usePatients";
import { usePackages } from "@/hooks/usePackages";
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
  const updatePatient = useUpdatePatient();
  const deletePatient = useDeletePatient();
  const { data: packages = [] } = usePackages();
  const [editOpen, setEditOpen] = useState(false);
  const [editForm, setEditForm] = useState({
    name: "",
    phone: "",
    email: "",
    birth_date: "",
    package_id: "" as string,
    status: "ativo" as "ativo" | "finalizado" | "reagendado",
  });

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
          <Badge variant="default">
            {packages.find((p) => p.id === patient.package_id)?.name ?? patient.package_type ?? "—"}
          </Badge>
          <Badge variant={patient.status === "ativo" ? "default" : "secondary"}>
            {patient.status}
          </Badge>
          <Dialog open={editOpen} onOpenChange={(open) => {
            setEditOpen(open);
            if (open) {
              setEditForm({
                name: patient.name,
                phone: patient.phone,
                email: patient.email || "",
                birth_date: patient.birth_date || "",
                package_id: patient.package_id || "",
                status: patient.status,
              });
            }
          }}>
            <DialogTrigger asChild>
              <Button size="sm" variant="outline">
                <Pencil className="mr-1 h-3 w-3" /> Editar
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Editar Paciente</DialogTitle>
                <DialogDescription>Atualize os dados do paciente abaixo.</DialogDescription>
              </DialogHeader>
              <form
                className="space-y-4"
                onSubmit={async (e) => {
                  e.preventDefault();
                  try {
                     await updatePatient.mutateAsync({
                      id: patient.id,
                      name: editForm.name,
                      phone: editForm.phone,
                      email: editForm.email || null,
                      birth_date: editForm.birth_date || null,
                      package_id: editForm.package_id || null,
                      status: editForm.status,
                    });
                    toast.success("Paciente atualizado!");
                    setEditOpen(false);
                  } catch {
                    toast.error("Erro ao atualizar paciente");
                  }
                }}
              >
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1">
                    <Label>Nome</Label>
                    <Input value={editForm.name} onChange={(e) => setEditForm((f) => ({ ...f, name: e.target.value }))} />
                  </div>
                  <div className="space-y-1">
                    <Label>Telefone</Label>
                    <Input value={editForm.phone} onChange={(e) => setEditForm((f) => ({ ...f, phone: e.target.value }))} />
                  </div>
                  <div className="space-y-1">
                    <Label>Email</Label>
                    <Input type="email" value={editForm.email} onChange={(e) => setEditForm((f) => ({ ...f, email: e.target.value }))} />
                  </div>
                  <div className="space-y-1">
                    <Label>Data de Nascimento</Label>
                    <Input type="date" value={editForm.birth_date} onChange={(e) => setEditForm((f) => ({ ...f, birth_date: e.target.value }))} />
                  </div>
                  <div className="space-y-1">
                    <Label>Pacote</Label>
                    <Select value={editForm.package_id} onValueChange={(v) => setEditForm((f) => ({ ...f, package_id: v }))}>
                      <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
                      <SelectContent>
                        {packages.map((pkg) => (
                          <SelectItem key={pkg.id} value={pkg.id}>{pkg.name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1">
                    <Label>Status</Label>
                    <Select value={editForm.status} onValueChange={(v) => setEditForm((f) => ({ ...f, status: v as "ativo" | "finalizado" | "reagendado" }))}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="ativo">Ativo</SelectItem>
                        <SelectItem value="finalizado">Finalizado</SelectItem>
                        <SelectItem value="reagendado">Reagendado</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="flex gap-3 pt-2">
                  <Button type="submit" disabled={updatePatient.isPending}>
                    {updatePatient.isPending ? "Salvando..." : "Salvar"}
                  </Button>
                  <Button type="button" variant="outline" onClick={() => setEditOpen(false)}>Cancelar</Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button size="sm" variant="destructive">
                <Trash2 className="mr-1 h-3 w-3" /> Excluir
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Excluir paciente?</AlertDialogTitle>
                <AlertDialogDescription>
                  Essa ação não pode ser desfeita. Todos os dados e etapas de acompanhamento de {patient.name} serão removidos permanentemente.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancelar</AlertDialogCancel>
                <AlertDialogAction
                  onClick={async () => {
                    try {
                      await deletePatient.mutateAsync(patient.id);
                      toast.success("Paciente excluído!");
                      navigate("/pacientes");
                    } catch {
                      toast.error("Erro ao excluir paciente");
                    }
                  }}
                >
                  Excluir
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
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
