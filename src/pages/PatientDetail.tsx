import { useState } from "react";
import { todayIso } from "@/lib/dates";
import { DateInput } from "@/components/ui/date-input";
import { useParams, useNavigate, useSearchParams } from "react-router-dom";
import { Tabs, TabsContent } from "@/components/ui/tabs";
import { PatientMenu } from "@/components/patient/PatientMenu";
import { ClinicalProfileTab } from "@/components/patient/ClinicalProfileTab";
import { ConsultationsTab } from "@/components/patient/ConsultationsTab";
import { AnthropometryTab } from "@/components/patient/AnthropometryTab";
import { EnergyTab } from "@/components/patient/EnergyTab";
import { MealPlanTab } from "@/components/patient/MealPlanTab";
import { GoalsTab } from "@/components/patient/GoalsTab";
import { LabResultsTab } from "@/components/patient/LabResultsTab";
import { DocumentsSection } from "@/components/documents/DocumentsSection";
import { QuestionnairesTab } from "@/components/patient/QuestionnairesTab";
import { PregnancyTab } from "@/components/patient/PregnancyTab";
import { PortalTab } from "@/components/patient/PortalTab";
import { ArrowLeft, MessageCircle, Check, Pencil, Trash2, Undo2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogDescription } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { usePatient, useFollowUpSteps, useMarkStepSent, useUnmarkStepSent, useMessageTemplates, useUpdatePatient, useDeletePatient, shiftPendingSteps } from "@/hooks/usePatients";
import { useQueryClient } from "@tanstack/react-query";
import { usePackages } from "@/hooks/usePackages";
import { useFollowUpConfigs } from "@/hooks/useFollowUpConfig";
import { STATUS_LABELS, buildWhatsAppUrl, fillTemplate } from "@/lib/follow-up";
import { format, parseISO } from "date-fns";
import { toast } from "sonner";

const PAYMENT_LABELS: Record<string, string> = {
  pix: "PIX",
  cartao: "Cartão",
  dinheiro: "Dinheiro",
  transferencia: "Transferência",
};

const PAYMENT_STATUS_LABELS: Record<string, { label: string; variant: "default" | "secondary" | "destructive" }> = {
  pago: { label: "Pago", variant: "default" },
  pendente: { label: "Pendente", variant: "secondary" },
  atrasado: { label: "Atrasado", variant: "destructive" },
};

export default function PatientDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { data: patient, isLoading: loadingPatient } = usePatient(id);
  const { data: steps = [], isLoading: loadingSteps } = useFollowUpSteps(id);
  const { data: templates = [] } = useMessageTemplates();
  const markSent = useMarkStepSent();
  const unmarkSent = useUnmarkStepSent();
  const handleUndoSent = async (stepId: string) => {
    try { await unmarkSent.mutateAsync(stepId); toast.success("Envio desfeito"); } catch { toast.error("Não foi possível desfazer o envio. Tente de novo."); }
  };
  const updatePatient = useUpdatePatient();
  const queryClient = useQueryClient();
  const deletePatient = useDeletePatient();
  const { data: packages = [] } = usePackages();
  const [editOpen, setEditOpen] = useState(false);
  const [editForm, setEditForm] = useState({
    name: "", phone: "", email: "", birth_date: "", first_consultation_date: "",
    package_id: "" as string,
    status: "ativo" as "ativo" | "finalizado" | "reagendado",
    payment_method: "",
    installments: 1,
    payment_status: "pendente" as string,
  });

  const { data: followUpConfigs = [] } = useFollowUpConfigs();
  const [searchParams, setSearchParams] = useSearchParams();
  const tab = searchParams.get("aba") ?? "acompanhamento";

  if (loadingPatient || loadingSteps) return <p className="text-muted-foreground">Carregando...</p>;
  if (!patient) return <p className="text-muted-foreground">Paciente não encontrado.</p>;

  const stepLabel = (name: string) => followUpConfigs.find((s) => s.step_name === name)?.label ?? name;
  const today = todayIso();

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
      <Button variant="ghost" onClick={() => navigate(-1)} className="gap-2 rounded-xl">
        <ArrowLeft className="h-4 w-4" /> Voltar
      </Button>

      <Card className="card-soft interactive-card">
        <CardContent className="p-4 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex min-w-0 items-center gap-4">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-primary/10 font-display text-xl font-bold text-primary">
                {patient.name.charAt(0)}
              </div>
              <div>
                <h1 className="type-page-title">{patient.name}</h1>
                <p className="mt-0.5 text-sm text-muted-foreground">
                  {patient.phone} · {patient.email || "Sem email"} · Consulta em {format(parseISO(patient.first_consultation_date), "dd/MM/yyyy")}
                </p>
                {(patient as any).payment_method && (
                  <p className="text-xs text-muted-foreground mt-1">
                    Pagamento: {PAYMENT_LABELS[(patient as any).payment_method] || (patient as any).payment_method}
                    {(patient as any).payment_method === "cartao" && (patient as any).installments > 1 && ` em ${(patient as any).installments}x`}
                    {" · "}
                    <Badge variant={PAYMENT_STATUS_LABELS[(patient as any).payment_status]?.variant || "secondary"} className="rounded-full text-[10px] ml-1">
                      {PAYMENT_STATUS_LABELS[(patient as any).payment_status]?.label || "Pendente"}
                    </Badge>
                  </p>
                )}
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="secondary" className="rounded-full">
                {packages.find((p) => p.id === patient.package_id)?.name ?? "—"}
              </Badge>
              <Badge variant={patient.status === "ativo" ? "default" : "secondary"} className="rounded-full">
                {STATUS_LABELS[patient.status] ?? patient.status}
              </Badge>
              <Dialog open={editOpen} onOpenChange={(open) => {
                setEditOpen(open);
                if (open) setEditForm({
                  name: patient.name, phone: patient.phone, email: patient.email || "", birth_date: patient.birth_date || "",
                  first_consultation_date: patient.first_consultation_date,
                  package_id: patient.package_id || "", status: patient.status,
                  payment_method: (patient as any).payment_method || "",
                  installments: (patient as any).installments || 1,
                  payment_status: (patient as any).payment_status || "pendente",
                });
              }}>
                <DialogTrigger asChild>
                  <Button size="sm" variant="outline" className="rounded-xl"><Pencil className="mr-1 h-3 w-3" /> Editar</Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Editar Paciente</DialogTitle>
                    <DialogDescription>Atualize os dados do paciente.</DialogDescription>
                  </DialogHeader>
                  <form className="space-y-4" onSubmit={async (e) => {
                    e.preventDefault();
                    if (editForm.name.trim().length < 2) return toast.error("Informe o nome do paciente.");
                    if (editForm.phone.replace(/\D/g, "").length < 8) return toast.error("Informe um telefone válido.");
                    if (!editForm.first_consultation_date) return toast.error("Informe a data da primeira consulta.");
                    try {
                      const dateChanged = editForm.first_consultation_date !== patient.first_consultation_date;
                      await updatePatient.mutateAsync({
                        id: patient.id, ...editForm,
                        email: editForm.email || null, birth_date: editForm.birth_date || null,
                        package_id: editForm.package_id || null,
                        payment_method: editForm.payment_method || null,
                        installments: editForm.payment_method === "cartao" ? editForm.installments : 1,
                        payment_status: editForm.payment_status || "pendente",
                      } as any);
                      if (dateChanged) {
                        const moved = await shiftPendingSteps(patient.id, patient.first_consultation_date, editForm.first_consultation_date);
                        queryClient.invalidateQueries({ queryKey: ["follow-up-steps"] });
                        queryClient.invalidateQueries({ queryKey: ["follow-up-all"] });
                        queryClient.invalidateQueries({ queryKey: ["today-tasks"] });
                        toast.success(moved ? `Paciente atualizado. ${moved} etapa(s) pendente(s) remarcada(s).` : "Paciente atualizado");
                      } else toast.success("Paciente atualizado");
                      setEditOpen(false);
                    } catch { toast.error("Não foi possível salvar o paciente. Tente de novo."); }
                  }}>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div className="space-y-1"><Label>Nome</Label><Input className="rounded-xl" value={editForm.name} onChange={(e) => setEditForm((f) => ({ ...f, name: e.target.value }))} /></div>
                      <div className="space-y-1"><Label>Telefone</Label><Input className="rounded-xl" value={editForm.phone} onChange={(e) => setEditForm((f) => ({ ...f, phone: e.target.value }))} /></div>
                      <div className="space-y-1"><Label>Email</Label><Input className="rounded-xl" type="email" value={editForm.email} onChange={(e) => setEditForm((f) => ({ ...f, email: e.target.value }))} /></div>
                      <div className="space-y-1"><Label>Nascimento</Label><DateInput className="rounded-xl" value={editForm.birth_date} onChange={(e) => setEditForm((f) => ({ ...f, birth_date: e.target.value }))} /></div>
                      <div className="space-y-1"><Label>Primeira consulta</Label><DateInput className="rounded-xl" value={editForm.first_consultation_date} onChange={(e) => setEditForm((f) => ({ ...f, first_consultation_date: e.target.value }))} />
                        {editForm.first_consultation_date && editForm.first_consultation_date !== patient.first_consultation_date && <p className="text-xs text-muted-foreground">As etapas pendentes serão remarcadas.</p>}</div>
                      <div className="space-y-1"><Label>Pacote</Label>
                        <Select value={editForm.package_id} onValueChange={(v) => setEditForm((f) => ({ ...f, package_id: v }))}>
                          <SelectTrigger className="rounded-xl"><SelectValue placeholder="Selecione" /></SelectTrigger>
                          <SelectContent>{packages.map((pkg) => (<SelectItem key={pkg.id} value={pkg.id}>{pkg.name}</SelectItem>))}</SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-1"><Label>Status</Label>
                        <Select value={editForm.status} onValueChange={(v) => setEditForm((f) => ({ ...f, status: v as any }))}>
                          <SelectTrigger className="rounded-xl"><SelectValue /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="ativo">Ativo</SelectItem>
                            <SelectItem value="finalizado">Finalizado</SelectItem>
                            <SelectItem value="reagendado">Reagendado</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-1"><Label>Forma de Pagamento</Label>
                        <Select value={editForm.payment_method} onValueChange={(v) => setEditForm((f) => ({ ...f, payment_method: v }))}>
                          <SelectTrigger className="rounded-xl"><SelectValue placeholder="Selecione" /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="pix">PIX</SelectItem>
                            <SelectItem value="cartao">Cartão</SelectItem>
                            <SelectItem value="dinheiro">Dinheiro</SelectItem>
                            <SelectItem value="transferencia">Transferência</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      {editForm.payment_method === "cartao" && (
                        <div className="space-y-1"><Label>Parcelas</Label>
                          <Select value={String(editForm.installments)} onValueChange={(v) => setEditForm((f) => ({ ...f, installments: Number(v) }))}>
                            <SelectTrigger className="rounded-xl"><SelectValue /></SelectTrigger>
                            <SelectContent>
                              {Array.from({ length: 12 }, (_, i) => i + 1).map((n) => (
                                <SelectItem key={n} value={String(n)}>{n}x</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                      )}
                      <div className="space-y-1"><Label>Status do Pagamento</Label>
                        <Select value={editForm.payment_status} onValueChange={(v) => setEditForm((f) => ({ ...f, payment_status: v }))}>
                          <SelectTrigger className="rounded-xl"><SelectValue /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="pendente">Pendente</SelectItem>
                            <SelectItem value="pago">Pago</SelectItem>
                            <SelectItem value="atrasado">Atrasado</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                    <div className="flex gap-3 pt-2">
                      <Button type="submit" className="rounded-xl" disabled={updatePatient.isPending}>{updatePatient.isPending ? "Salvando..." : "Salvar"}</Button>
                      <Button type="button" variant="outline" className="rounded-xl" onClick={() => setEditOpen(false)}>Cancelar</Button>
                    </div>
                  </form>
                </DialogContent>
              </Dialog>
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button size="sm" variant="destructive" className="rounded-xl"><Trash2 className="mr-1 h-3 w-3" /> Excluir</Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Excluir paciente?</AlertDialogTitle>
                    <AlertDialogDescription>Todos os dados de {patient.name} serão removidos permanentemente: acompanhamento, consultas, avaliações, planos, documentos, exames e fotos do diário. Não dá para desfazer.</AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel className="rounded-xl">Cancelar</AlertDialogCancel>
                    <AlertDialogAction className="rounded-xl bg-destructive text-destructive-foreground hover:bg-destructive/90" disabled={deletePatient.isPending} onClick={async (e) => {
                      e.preventDefault();
                      try { await deletePatient.mutateAsync(patient.id); toast.success("Paciente excluído"); navigate("/pacientes"); } catch { toast.error("Não foi possível excluir o paciente. Tente de novo."); }
                    }}>{deletePatient.isPending ? "Excluindo..." : "Excluir"}</AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </div>
          </div>
        </CardContent>
      </Card>

      <Tabs value={tab} onValueChange={(v) => setSearchParams({ aba: v }, { replace: true })} orientation="vertical" className="grid items-start gap-4 lg:grid-cols-[240px_minmax(0,1fr)] lg:gap-6">
        <PatientMenu showPregnancy={patient.sex !== "masculino"} active={tab} />
        <div className="min-w-0 [&>[role=tabpanel]]:mt-0">

        <TabsContent value="perfil"><ClinicalProfileTab patient={patient} /></TabsContent>
        <TabsContent value="consultas"><ConsultationsTab patientId={patient.id} /></TabsContent>
        <TabsContent value="antropometria"><AnthropometryTab patientId={patient.id} /></TabsContent>
        <TabsContent value="calculo"><EnergyTab patientId={patient.id} /></TabsContent>
        <TabsContent value="plano"><MealPlanTab patientId={patient.id} /></TabsContent>
        <TabsContent value="anamnese"><DocumentsSection patientId={patient.id} kinds={["anamnese"]} title="Anamnese" emptyText="Nenhuma anamnese ainda. Comece em branco ou com um dos modelos." /></TabsContent>
        <TabsContent value="prontuario"><DocumentsSection patientId={patient.id} kinds={["prontuario"]} title="Prontuário" emptyText="Nenhum registro de prontuário. Os modelos seguem os itens mínimos da Resolução CFN 594/2017." /></TabsContent>
        <TabsContent value="exames" className="space-y-6">
          <LabResultsTab patientId={patient.id} sex={(patient.sex as "feminino" | "masculino" | null) ?? null} />
          <DocumentsSection patientId={patient.id} kinds={["pedido_exame"]} title="Pedidos de exames" />
        </TabsContent>
        <TabsContent value="questionarios"><QuestionnairesTab patientId={patient.id} /></TabsContent>
        <TabsContent value="gestacao"><PregnancyTab patientId={patient.id} heightCm={patient.height_cm} /></TabsContent>
        <TabsContent value="metas"><GoalsTab patientId={patient.id} /></TabsContent>
        <TabsContent value="prescricoes" className="space-y-6">
          <DocumentsSection patientId={patient.id} kinds={["orientacao"]} title="Orientações nutricionais" />
          <DocumentsSection patientId={patient.id} kinds={["manipulado"]} title="Fórmulas manipuladas" />
        </TabsContent>
        <TabsContent value="portal"><PortalTab patientId={patient.id} patientName={patient.name} phone={patient.phone} /></TabsContent>
        <TabsContent value="documentos"><DocumentsSection patientId={patient.id} kinds={["atestado", "recibo"]} title="Atestados, declarações e recibos" /></TabsContent>

        <TabsContent value="acompanhamento">
      <Card className="card-soft interactive-card">
        <CardContent className="p-4 sm:p-6">
          <h2 className="mb-5 type-section-title">Linha do tempo do acompanhamento</h2>
          <div className="space-y-3">
            {steps.length === 0 && <p className="text-sm text-muted-foreground">Este paciente não tem etapas de acompanhamento. Configure as etapas em "Ciclo" para os próximos cadastros.</p>}
            {steps.map((step, i) => (
              <div key={step.id} className="flex items-center gap-4">
                <div className="flex flex-col items-center">
                  <div className={`flex h-9 w-9 items-center justify-center rounded-xl border-2 transition-colors ${
                    step.status === "enviado"
                      ? "border-primary bg-primary text-primary-foreground"
                      : step.due_date < today
                        ? "border-destructive bg-destructive/10 text-destructive"
                        : "border-muted text-muted-foreground"
                  }`}>
                    {step.status === "enviado" ? <Check className="h-4 w-4" /> : <span className="text-xs font-bold">{step.step_order}</span>}
                  </div>
                  {i < steps.length - 1 && <div className={`h-6 w-0.5 ${step.status === "enviado" ? "bg-primary" : "bg-border"}`} />}
                </div>
                <div className="flex flex-1 items-center justify-between rounded-xl bg-muted/50 p-3">
                  <div>
                    <p className="text-sm font-medium">{stepLabel(step.step_name)}</p>
                    <p className="text-xs text-muted-foreground">
                      {format(parseISO(step.due_date), "dd/MM/yyyy")}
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
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
        </TabsContent>
        </div>
      </Tabs>
    </div>
  );
}
