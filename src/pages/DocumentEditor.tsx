import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useUnsavedGuard } from "@/hooks/useUnsavedGuard";
import { DateInput } from "@/components/ui/date-input";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, FileText, Printer, Save, Trash2 } from "lucide-react";
import { format, parseISO } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { NumberField } from "@/components/patient/NumberField";
import { RichTextEditor, type RichTextEditorHandle } from "@/components/documents/RichTextEditor";
import { AiPanel } from "@/components/ai/AiPanel";
import { usePatient } from "@/hooks/usePatients";
import { useClinicalRecord, useUpdateClinical } from "@/hooks/useClinical";
import { useDeleteDocumentTemplate, useDocumentTemplates, useProfessionalProfile, useSaveDocumentTemplate } from "@/hooks/useDocuments";
import {
  DOCUMENT_KINDS, visibleBuiltins, TAGS, entryHeader, examRequestHtml, resolveTags, type DocumentKind, type TagContext,
} from "@/lib/documents/templates";
import { sanitizeHtml } from "@/lib/documents/sanitize";
import { ANALYTES } from "@/lib/nutrition/labs";
import type { Json } from "@/integrations/supabase/types";
import { toast } from "sonner";

interface DocData { amount?: number; service?: string; payerName?: string; payerDocument?: string }

/** Aba da ficha do paciente onde cada tipo de documento aparece. */
const TAB_OF: Record<DocumentKind, string> = {
  anamnese: "anamnese", prontuario: "prontuario", orientacao: "prescricoes", manipulado: "prescricoes",
  pedido_exame: "exames", atestado: "documentos", recibo: "documentos",
};

export default function DocumentEditor() {
  const { id: patientId, docId } = useParams();
  const navigate = useNavigate();
  const { data: patient } = usePatient(patientId);
  const { data: record, isLoading } = useClinicalRecord("clinical_documents", docId);
  const { data: profile } = useProfessionalProfile();
  const update = useUpdateClinical("clinical_documents");
  const kind = (record?.kind ?? "prontuario") as DocumentKind;
  const meta = DOCUMENT_KINDS[kind];
  const { data: myTemplates = [] } = useDocumentTemplates(record ? kind : undefined);
  const saveTemplate = useSaveDocumentTemplate();
  const deleteTemplate = useDeleteDocumentTemplate();
  const editor = useRef<RichTextEditorHandle>(null);

  const [title, setTitle] = useState("");
  const [date, setDate] = useState("");
  const [content, setContent] = useState("");
  const [data, setData] = useState<DocData>({});
  const [released, setReleased] = useState(false);
  const [status, setStatus] = useState<"idle" | "dirty" | "saving" | "saved" | "error">("idle");
  const [savedAt, setSavedAt] = useState<Date | null>(null);
  const [exams, setExams] = useState<string[]>([]);
  const [indication, setIndication] = useState("");
  const loaded = useRef(false);

  useEffect(() => {
    if (!record || loaded.current) return;
    loaded.current = true;
    setTitle(record.title);
    setDate(record.document_date);
    setContent(record.content);
    setData((record.data as DocData) ?? {});
    setReleased(record.released_to_patient);
  }, [record]);

  const ctx: TagContext = useMemo(() => ({
    patientName: data.payerName || patient?.name || "",
    patientDocument: data.payerDocument || patient?.document_number,
    professionalName: profile?.full_name,
    professionalCouncil: profile?.professional_council,
    professionalDocument: profile?.professional_document,
    documentDate: date ? parseISO(date) : new Date(),
    amount: data.amount,
    service: data.service || "consulta nutricional",
  }), [patient, profile, data, date]);

  // Fotografia do que está na tela: se mudar durante o salvamento, salva de novo (antes o texto novo se perdia)
  const latest = useRef("");
  latest.current = JSON.stringify([title, date, content, data, released]);
  const inFlight = useRef(false);
  const save = useCallback(async () => {
    if (!record || inFlight.current) return;
    if (!date) { setStatus("error"); toast.error("Informe a data do documento para salvar."); return; }
    const snap = latest.current;
    inFlight.current = true;
    setStatus("saving");
    try {
      await update.mutateAsync({
        id: record.id, title: title.trim() || meta.defaultTitle, document_date: date,
        content: sanitizeHtml(content), data: data as unknown as Json, released_to_patient: released,
      });
      inFlight.current = false;
      if (latest.current !== snap) { setStatus("dirty"); setTimeout(() => saveRef.current(), 300); return; }
      setStatus("saved");
      setSavedAt(new Date());
    } catch (e) {
      inFlight.current = false;
      setStatus("error");
      throw e;
    }
  }, [record, update, title, meta, date, content, data, released]);

  // Salvamento automático 1,5 s depois da última alteração.
  const saveRef = useRef(save);
  saveRef.current = save;
  useEffect(() => {
    if (status !== "dirty") return;
    const t = setTimeout(() => saveRef.current().catch(() => {}), 1500);
    return () => clearTimeout(t);
  }, [status, title, date, content, data, released]);
  useUnsavedGuard(status === "dirty" || status === "saving", () => { saveRef.current().catch(() => {}); });

  const touch = () => setStatus("dirty");

  const applyTemplate = (raw: string, name?: string) => {
    const resolved = resolveTags(raw, ctx);
    const hasContent = content.replace(/<[^>]+>/g, "").trim().length > 0;
    if (meta.appendTemplates && hasContent) {
      const header = kind === "prontuario" ? entryHeader(new Date()) : "";
      setContent(`${content}<hr>${header}${resolved}`);
    } else {
      if (hasContent && !confirm("Substituir o texto atual pelo modelo?")) return;
      setContent(kind === "prontuario" ? `${entryHeader(new Date())}${resolved}` : resolved);
    }
    if (name && (!title || title === meta.defaultTitle)) setTitle(name);
    touch();
  };

  if (isLoading || !record) return <p className="text-muted-foreground">Carregando...</p>;

  const builtins = visibleBuiltins(myTemplates, kind);
  const tags = TAGS.filter((t) => !t.kinds || t.kinds.includes(kind));
  const statusText = status === "saving" ? "Salvando..." : status === "dirty" ? "Alterações não salvas" : status === "error" ? "Erro ao salvar" : savedAt ? `Salvo às ${format(savedAt, "HH:mm:ss")}` : "";
  const missingProfile = !profile?.full_name || !profile?.professional_council;
  const signed = kind === "atestado" || kind === "recibo" || kind === "pedido_exame" || kind === "manipulado" || kind === "orientacao";

  return (
    <div className="space-y-6 page-enter">
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Button variant="ghost" className="gap-2 rounded-xl" onClick={async () => {
          if (status === "dirty") await save();
          navigate(`/pacientes/${patientId}?aba=${TAB_OF[kind]}`);
        }}><ArrowLeft className="h-4 w-4" /> Voltar</Button>
        <div className="flex flex-wrap items-center gap-3">
          <span className={status === "error" ? "text-xs text-destructive" : "text-xs text-muted-foreground"}>{statusText}</span>
          {meta.releasable && (
            <label className="flex items-center gap-2 text-sm">
              <Switch checked={released} onCheckedChange={(v) => { setReleased(v); touch(); }} /> Disponível para o paciente
            </label>
          )}
          <Button variant="outline" className="rounded-xl" onClick={async () => { await save(); window.print(); }}><Printer className="mr-1 h-4 w-4" /> Imprimir / PDF</Button>
          <Button className="rounded-xl" onClick={save} disabled={status === "saving"}><Save className="mr-1 h-4 w-4" /> Salvar</Button>
        </div>
      </div>

      {missingProfile && signed && (
        <p className="rounded-xl bg-amber-50 px-4 py-2 text-sm text-amber-800 print:hidden dark:bg-amber-950/40 dark:text-amber-200">
          Seu nome e CRN aparecem no cabeçalho e na assinatura. <Link to="/consultorio" className="font-medium underline">Preencha seus dados profissionais</Link>.
        </p>
      )}

      <div className="grid gap-6 lg:grid-cols-[1fr_280px]">
        <div className="space-y-4">
          <div className="flex flex-wrap items-end gap-3 print:hidden">
            <div className="min-w-0 flex-1 basis-64 space-y-1">
              <Label className="text-xs">{meta.label}</Label>
              <Input className="h-10 rounded-xl text-lg font-semibold" value={title} onChange={(e) => { setTitle(e.target.value); touch(); }} />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Data</Label>
              <DateInput className="h-10 rounded-xl" value={date} onChange={(e) => { setDate(e.target.value); touch(); }} />
            </div>
          </div>

          {kind === "recibo" && (
            <Card className="card-soft print:hidden"><CardContent className="grid gap-3 p-4 sm:p-5 sm:grid-cols-2">
              <NumberField label="Valor" unit="R$" value={data.amount} onChange={(v) => { setData((d) => ({ ...d, amount: v })); touch(); }} />
              <div className="space-y-1"><Label className="text-xs">Serviço</Label><Input className="h-9 rounded-xl" placeholder="consulta nutricional" value={data.service ?? ""} onChange={(e) => { setData((d) => ({ ...d, service: e.target.value })); touch(); }} /></div>
              <div className="space-y-1"><Label className="text-xs">Pagador (se não for o paciente)</Label><Input className="h-9 rounded-xl" placeholder={patient?.name} value={data.payerName ?? ""} onChange={(e) => { setData((d) => ({ ...d, payerName: e.target.value })); touch(); }} /></div>
              <div className="space-y-1"><Label className="text-xs">CPF/CNPJ do pagador</Label><Input className="h-9 rounded-xl" placeholder={patient?.document_number ?? "CPF"} value={data.payerDocument ?? ""} onChange={(e) => { setData((d) => ({ ...d, payerDocument: e.target.value })); touch(); }} /></div>
              <p className="text-xs text-muted-foreground sm:col-span-2">Preencha os campos e aplique o "Recibo padrão" ao lado para gerar o texto com o valor por extenso.</p>
            </CardContent></Card>
          )}

          {/* Cabeçalho e assinatura só aparecem na impressão */}
          <div className="hidden print:block">
            <div className="mb-6 border-b pb-3">
              <p className="text-lg font-semibold">{profile?.full_name}</p>
              <p className="text-sm">{[profile?.professional_council && `Nutricionista · ${profile.professional_council}`, profile?.clinic_phone].filter(Boolean).join(" · ")}</p>
              {profile?.clinic_address && <p className="text-sm">{profile.clinic_address}</p>}
            </div>
            <h1 className="mb-1 text-xl font-semibold">{title}</h1>
            {kind !== "recibo" && kind !== "atestado" && <p className="mb-4 text-sm">Paciente: {patient?.name}</p>}
          </div>

          <RichTextEditor ref={editor} value={content} onChange={(h) => { setContent(h); touch(); }} placeholder="Escreva aqui ou aplique um modelo ao lado" className="print:border-0" />

          <div className="hidden print:block">
            <p className="mt-8 text-sm">{profile?.clinic_address ? `${profile.clinic_address.split(",").pop()?.trim()}, ` : ""}{date ? format(parseISO(date), "d 'de' MMMM 'de' yyyy", { locale: ptBR }) : ""}</p>
            {signed && (
              <div className="mt-16 w-72 border-t pt-1 text-center text-sm">
                <p>{profile?.full_name}</p>
                <p>{profile?.professional_council}</p>
              </div>
            )}
          </div>
        </div>

        <div className="space-y-4 print:hidden lg:sticky lg:top-6 lg:self-start">
          {kind === "pedido_exame" && (
            <Card className="card-soft"><CardContent className="space-y-3 p-4 sm:p-5">
              <h2 className="type-section-title">Montar pedido</h2>
              <div className="max-h-64 space-y-2 overflow-y-auto pr-1">
                {[...new Set(ANALYTES.map((a) => a.group))].map((g) => (
                  <div key={g}>
                    <p className="text-xs font-medium text-muted-foreground">{g}</p>
                    {ANALYTES.filter((a) => a.group === g).map((a) => (
                      <label key={a.name} className="flex items-center gap-2 py-0.5 text-sm">
                        <Checkbox checked={exams.includes(a.name)} onCheckedChange={(v) => setExams((e) => (v ? [...e, a.name] : e.filter((x) => x !== a.name)))} />
                        {a.name}
                      </label>
                    ))}
                  </div>
                ))}
              </div>
              <Input className="h-9 rounded-xl" placeholder="Indicação clínica (opcional)" value={indication} onChange={(e) => setIndication(e.target.value)} />
              <Button size="sm" className="w-full rounded-xl" disabled={exams.length === 0} onClick={() => { applyTemplate(examRequestHtml(exams, indication || undefined)); setExams([]); }}>Inserir {exams.length || ""} exames</Button>
            </CardContent></Card>
          )}

          <Card className="card-soft"><CardContent className="space-y-2 p-4 sm:p-5">
            <h2 className="type-section-title">Modelos</h2>
            {meta.appendTemplates && <p className="text-xs text-muted-foreground">{kind === "prontuario" ? "Cada modelo entra como um novo registro datado, abaixo do anterior." : "Com texto já escrito, o modelo é acrescentado ao fim."}</p>}
            {builtins.map((t) => (
              <button key={t.id} type="button" onClick={() => applyTemplate(t.content, kind === "prontuario" ? undefined : t.name)} className="flex w-full items-center justify-between rounded-lg px-2 py-1.5 text-left text-sm hover:bg-muted">
                <span className="flex flex-wrap items-center gap-2"><FileText className="h-3.5 w-3.5 text-muted-foreground" />{t.name}</span>
                <Badge variant="secondary" className="rounded-full text-[10px]">Sistema</Badge>
              </button>
            ))}
            {myTemplates.map((t) => (
              <div key={t.id} className="flex items-center justify-between rounded-lg hover:bg-muted">
                <button type="button" onClick={() => applyTemplate(t.content, t.name)} className="flex flex-1 items-center gap-2 px-2 py-1.5 text-left text-sm"><FileText className="h-3.5 w-3.5 text-primary" />{t.name}</button>
                <Button size="icon" variant="ghost" className="h-7 w-7" aria-label="Excluir modelo" onClick={async () => { if (confirm(`Excluir o modelo "${t.name}"?`)) await deleteTemplate.mutateAsync(t.id); }}><Trash2 className="h-3.5 w-3.5" /></Button>
              </div>
            ))}
            <Button size="sm" variant="outline" className="w-full rounded-xl" disabled={!content.trim()} onClick={async () => {
              const name = prompt("Nome do modelo", title || meta.defaultTitle);
              if (!name?.trim()) return;
              await saveTemplate.mutateAsync({ kind, name: name.trim(), content: sanitizeHtml(content) });
              toast.success("Modelo salvo");
            }}>Salvar texto como modelo</Button>
            {(kind === "atestado" || kind === "recibo") && <p className="text-[11px] text-muted-foreground">Aqui o texto já leva os dados deste paciente. Para um modelo reutilizável com tags, crie em <Link to="/consultorio" className="underline">Meu consultório</Link>.</p>}
          </CardContent></Card>

          <AiPanel
            kind={kind} documentId={record.id} patientId={record.patient_id} content={content} beforeRun={save}
            onInsert={(h) => { setContent((c) => `${c}${h}`); touch(); }}
            onReplace={(h) => { setContent(h); touch(); }}
          />

          <Card className="card-soft"><CardContent className="space-y-2 p-4 sm:p-5">
            <h2 className="type-section-title">Inserir dado</h2>
            <div className="flex flex-wrap gap-1.5">
              {tags.map((t) => (
                <Button key={t.tag} size="sm" variant="secondary" className="h-7 rounded-full text-xs" onMouseDown={(e) => { e.preventDefault(); editor.current?.insertHtml(resolveTags(t.tag, ctx)); }}>{t.label}</Button>
              ))}
            </div>
          </CardContent></Card>
        </div>
      </div>
    </div>
  );
}
