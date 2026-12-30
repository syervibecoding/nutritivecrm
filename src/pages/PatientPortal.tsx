import { useRef, useState } from "react";
import { useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Camera, Check, Leaf, Send, Trash2 } from "lucide-react";
import { addDays, format, parseISO } from "date-fns";
import { ptBR } from "date-fns/locale";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { DIARY_MEALS, compressImage, portalCall, type PortalData } from "@/lib/portal/client";
import { sanitizeHtml } from "@/lib/documents/sanitize";
import { DOCUMENT_KINDS, type DocumentKind } from "@/lib/documents/templates";
import { WEEKDAYS, goalProgress, isDueOn } from "@/lib/nutrition/goals";
import { dueDate, gestationalAge } from "@/lib/nutrition/pregnancy";
import { toast } from "sonner";

const n = (v: number) => v.toLocaleString("pt-BR", { maximumFractionDigits: 1 });

export default function PatientPortal() {
  const { token } = useParams();
  const valid = z.string().uuid().safeParse(token).success;
  const qc = useQueryClient();
  const q = useQuery({
    queryKey: ["portal", token], enabled: valid, retry: false,
    queryFn: () => portalCall<PortalData>({ action: "get", token }),
  });
  const refresh = () => qc.invalidateQueries({ queryKey: ["portal", token] });

  if (!valid) return <Shell><p className="text-center text-muted-foreground">Link inválido.</p></Shell>;
  if (q.isLoading) return <Shell><p className="text-center text-muted-foreground">Carregando...</p></Shell>;
  if (q.error || !q.data) return <Shell><p className="text-center text-muted-foreground">{(q.error as Error)?.message ?? "Não foi possível abrir."}</p></Shell>;
  const d = q.data;
  const materials = d.documents;

  return (
    <Shell>
      <div className="mb-5">
        <h1 className="text-2xl font-semibold">Olá, {d.patient.firstName}!</h1>
        {d.professional.name && <p className="text-sm text-muted-foreground">Seu acompanhamento com {d.professional.name}{d.professional.council ? ` · ${d.professional.council}` : ""}</p>}
      </div>
      <Tabs defaultValue={d.plans.length ? "plano" : d.goals.length ? "metas" : d.diaryEnabled ? "diario" : "materiais"}>
        <TabsList className="mb-4 grid h-auto w-full grid-cols-4 rounded-xl">
          <TabsTrigger value="plano" className="rounded-lg text-xs">Plano</TabsTrigger>
          <TabsTrigger value="metas" className="rounded-lg text-xs">Metas</TabsTrigger>
          <TabsTrigger value="diario" className="rounded-lg text-xs">Diário</TabsTrigger>
          <TabsTrigger value="materiais" className="rounded-lg text-xs">Materiais</TabsTrigger>
        </TabsList>
        <TabsContent value="plano"><Plans data={d} /></TabsContent>
        <TabsContent value="metas"><Goals data={d} token={token!} onChange={refresh} /></TabsContent>
        <TabsContent value="diario">{d.diaryEnabled ? <Diary data={d} token={token!} onChange={refresh} /> : <Empty text="O diário alimentar não está ativo." />}</TabsContent>
        <TabsContent value="materiais" className="space-y-3">
          {d.pregnancy && <PregnancyCard p={d.pregnancy} />}
          {materials.length === 0 && !d.pregnancy ? <Empty text="Nenhum material disponível ainda." /> : materials.map((m) => (
            <details key={m.id} className="rounded-2xl border bg-card p-4">
              <summary className="cursor-pointer list-none">
                <p className="font-medium">{m.title}</p>
                <p className="text-xs text-muted-foreground">{DOCUMENT_KINDS[m.kind as DocumentKind]?.label} · {format(parseISO(m.document_date), "dd/MM/yyyy")}</p>
              </summary>
              <div className="doc-content mt-3 text-sm" dangerouslySetInnerHTML={{ __html: sanitizeHtml(m.content) }} />
            </details>
          ))}
        </TabsContent>
      </Tabs>
    </Shell>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <main className="min-h-screen bg-background px-4 py-6">
      <div className="mx-auto max-w-xl">
        <div className="mb-6 flex items-center gap-2 text-primary"><Leaf className="h-5 w-5" /><span className="text-sm font-semibold">Nutritive</span></div>
        {children}
      </div>
    </main>
  );
}

const Empty = ({ text }: { text: string }) => <p className="py-8 text-center text-sm text-muted-foreground">{text}</p>;

function Plans({ data }: { data: PortalData }) {
  const [idx, setIdx] = useState(0);
  const [recipe, setRecipe] = useState<NonNullable<PortalData["recipes"]>[number] | null>(null);
  if (data.plans.length === 0) return <Empty text="Seu plano alimentar aparece aqui quando for liberado." />;
  const plan = data.plans[idx];
  return (
    <div className="space-y-3">
      {data.plans.length > 1 && (
        <Select value={String(idx)} onValueChange={(v) => setIdx(Number(v))}>
          <SelectTrigger className="rounded-xl"><SelectValue /></SelectTrigger>
          <SelectContent>{data.plans.map((p, i) => <SelectItem key={p.id} value={String(i)}>{p.name} · {format(parseISO(p.planned_at), "dd/MM/yy")}</SelectItem>)}</SelectContent>
        </Select>
      )}
      <p className="text-lg font-semibold">{plan.name}</p>
      {plan.meals.map((m) => (
        <Card key={m.id} className="rounded-2xl"><CardContent className="space-y-2 p-4">
          <p className="font-medium">{m.time ? <span className="mr-2 text-sm text-muted-foreground">{m.time}</span> : null}{m.name}</p>
          {plan.method === "qualitativo" ? <p className="whitespace-pre-line text-sm">{m.text}</p> : (
            <ul className="space-y-1 text-sm">
              {m.items.map((i) => (
                <li key={i.id} className="flex justify-between gap-3">
                  <span>{i.name}{i.recipeId && data.recipes?.some((r) => r.id === i.recipeId) && <button className="ml-2 text-xs text-primary underline" onClick={() => setRecipe(data.recipes!.find((r) => r.id === i.recipeId)!)}>ver receita</button>}</span>
                  <span className="shrink-0 text-muted-foreground">{i.measureName === i.unit ? `${n(i.quantity)} ${i.unit}` : `${n(i.quantity)} ${i.measureName} (${i.grams} ${i.unit})`}</span>
                </li>
              ))}
            </ul>
          )}
          {m.note && <p className="text-xs text-muted-foreground">{m.note}</p>}
        </CardContent></Card>
      ))}
      <Dialog open={!!recipe} onOpenChange={(o) => !o && setRecipe(null)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle>{recipe?.name}</DialogTitle></DialogHeader>
          {recipe && <p className="text-xs text-muted-foreground">Rende {recipe.servings} {recipe.servings === 1 ? "porção" : "porções"}</p>}
          {recipe && <div className="doc-content text-sm" dangerouslySetInnerHTML={{ __html: sanitizeHtml(recipe.instructions) }} />}
        </DialogContent>
      </Dialog>
      {plan.guidance && <Card className="rounded-2xl"><CardContent className="p-4"><p className="mb-1 font-medium">Orientações</p><p className="whitespace-pre-line text-sm">{plan.guidance}</p></CardContent></Card>}
    </div>
  );
}

function Goals({ data, token, onChange }: { data: PortalData; token: string; onChange: () => void }) {
  const today = new Date();
  const todayStr = format(today, "yyyy-MM-dd");
  const toggle = useMutation({
    mutationFn: (v: { goal_id: string; date: string; done: boolean }) => portalCall({ action: "checkin", token, ...v }),
    onSuccess: onChange, onError: (e: Error) => toast.error(e.message),
  });
  if (data.goals.length === 0) return <Empty text="Suas metas aparecem aqui quando forem liberadas." />;
  const lastDays = Array.from({ length: 7 }, (_, i) => addDays(today, i - 6));
  return (
    <div className="space-y-3">
      {data.goals.map((g) => {
        const p = goalProgress(g, g.checkins.length, today);
        const dueToday = isDueOn(g, today);
        const doneToday = g.checkins.includes(todayStr);
        return (
          <Card key={g.id} className="rounded-2xl"><CardContent className="space-y-3 p-4">
            <div>
              <p className="font-medium">{g.name}</p>
              <p className="text-xs text-muted-foreground">{g.frequency}x por semana{g.weekdays.length ? ` · ${WEEKDAYS.filter((w) => g.weekdays.includes(w.value)).map((w) => w.short).join(", ")}` : ""} · até {format(parseISO(g.end_date), "dd/MM")}</p>
            </div>
            {g.description && <p className="whitespace-pre-line text-sm">{g.description}</p>}
            {dueToday && (
              <Button className="w-full rounded-xl" variant={doneToday ? "default" : "outline"} disabled={toggle.isPending} onClick={() => toggle.mutate({ goal_id: g.id, date: todayStr, done: !doneToday })}>
                <Check className="mr-1 h-4 w-4" /> {doneToday ? "Feito hoje!" : "Marcar como feito hoje"}
              </Button>
            )}
            <div className="flex justify-between">
              {lastDays.map((dt) => {
                const s = format(dt, "yyyy-MM-dd");
                const due = isDueOn(g, dt);
                const done = g.checkins.includes(s);
                return (
                  <button key={s} disabled={!due || toggle.isPending} onClick={() => toggle.mutate({ goal_id: g.id, date: s, done: !done })}
                    className={cn("flex h-11 w-10 flex-col items-center justify-center rounded-xl text-[10px]", done ? "bg-emerald-500 text-white" : due ? "border" : "opacity-30")}>
                    <span>{format(dt, "EEEEEE", { locale: ptBR })}</span><span className="font-semibold">{format(dt, "dd")}</span>
                  </button>
                );
              })}
            </div>
            <p className="text-xs text-muted-foreground">{g.checkins.length} de {p.expected} check-ins esperados até agora</p>
          </CardContent></Card>
        );
      })}
    </div>
  );
}

function Diary({ data, token, onChange }: { data: PortalData; token: string; onChange: () => void }) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [meal, setMeal] = useState(DIARY_MEALS[0]);
  const [comment, setComment] = useState("");
  const [photo, setPhoto] = useState<string | null>(null);
  const [reply, setReply] = useState<Record<string, string>>({});
  const add = useMutation({
    mutationFn: () => portalCall({ action: "diary_add", token, meal, comment, eaten_at: new Date().toISOString(), ...(photo ? { photo } : {}) }),
    onSuccess: () => { setComment(""); setPhoto(null); toast.success("Registro enviado"); onChange(); },
    onError: (e: Error) => toast.error(e.message),
  });
  const del = useMutation({ mutationFn: (entry_id: string) => portalCall({ action: "diary_delete", token, entry_id }), onSuccess: onChange });
  const send = useMutation({
    mutationFn: (v: { entry_id: string; body: string }) => portalCall({ action: "diary_message", token, ...v }),
    onSuccess: (_, v) => { setReply((r) => ({ ...r, [v.entry_id]: "" })); onChange(); },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <div className="space-y-4">
      <Card className="rounded-2xl"><CardContent className="space-y-3 p-4">
        <p className="font-medium">Registrar refeição</p>
        <Select value={meal} onValueChange={setMeal}>
          <SelectTrigger className="rounded-xl"><SelectValue /></SelectTrigger>
          <SelectContent>{DIARY_MEALS.map((m) => <SelectItem key={m} value={m}>{m}</SelectItem>)}</SelectContent>
        </Select>
        <input ref={fileRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={async (e) => {
          const f = e.target.files?.[0];
          if (!f) return;
          try { setPhoto(await compressImage(f)); } catch (err) { toast.error((err as Error).message); }
          e.target.value = "";
        }} />
        {photo ? (
          <div className="relative"><img src={photo} alt="Foto da refeição" className="max-h-64 w-full rounded-xl object-cover" /><Button size="sm" variant="secondary" className="absolute right-2 top-2 rounded-xl" onClick={() => setPhoto(null)}>Trocar</Button></div>
        ) : (
          <Button variant="outline" className="w-full rounded-xl" onClick={() => fileRef.current?.click()}><Camera className="mr-1 h-4 w-4" /> Foto da refeição</Button>
        )}
        <Textarea className="rounded-xl" rows={2} maxLength={500} placeholder="Comentário (opcional): o que comeu, como se sentiu..." value={comment} onChange={(e) => setComment(e.target.value)} />
        <Button className="w-full rounded-xl" disabled={add.isPending || (!photo && !comment.trim())} onClick={() => add.mutate()}>{add.isPending ? "Enviando..." : "Enviar"}</Button>
      </CardContent></Card>

      {data.diary.length === 0 ? <Empty text="Seus registros dos últimos 30 dias aparecem aqui." /> : data.diary.map((e) => (
        <Card key={e.id} className="rounded-2xl"><CardContent className="space-y-2 p-4">
          <div className="flex items-start justify-between">
            <div><p className="font-medium">{e.meal}</p><p className="text-xs text-muted-foreground">{format(parseISO(e.eaten_at), "EEE, dd/MM 'às' HH:mm", { locale: ptBR })}</p></div>
            <div className="flex items-center gap-1">
              {e.reaction && <span className="text-2xl" title="Reação do seu nutricionista">{e.reaction}</span>}
              <Button size="icon" variant="ghost" className="h-8 w-8" aria-label="Apagar registro" onClick={() => { if (confirm("Apagar este registro?")) del.mutate(e.id); }}><Trash2 className="h-4 w-4" /></Button>
            </div>
          </div>
          {e.photo_url && <img src={e.photo_url} alt={e.meal} loading="lazy" className="max-h-72 w-full rounded-xl object-cover" />}
          {e.comment && <p className="text-sm">{e.comment}</p>}
          {e.diary_messages.sort((a, b) => a.created_at.localeCompare(b.created_at)).map((m) => (
            <p key={m.id} className={cn("rounded-xl px-3 py-2 text-sm", m.author === "nutri" ? "bg-primary/10" : "ml-6 bg-muted")}>{m.author === "nutri" ? <strong className="mr-1">Nutri:</strong> : null}{m.body}</p>
          ))}
          {e.diary_messages.some((m) => m.author === "nutri") && (
            <div className="flex flex-wrap gap-2">
              <Input className="h-9 rounded-xl" maxLength={200} placeholder="Responder" value={reply[e.id] ?? ""} onChange={(ev) => setReply((r) => ({ ...r, [e.id]: ev.target.value }))} />
              <Button size="icon" className="h-9 w-9 shrink-0 rounded-xl" aria-label="Enviar" disabled={!reply[e.id]?.trim() || send.isPending} onClick={() => send.mutate({ entry_id: e.id, body: reply[e.id] })}><Send className="h-4 w-4" /></Button>
            </div>
          )}
        </CardContent></Card>
      ))}
    </div>
  );
}

function PregnancyCard({ p }: { p: NonNullable<PortalData["pregnancy"]> }) {
  const ga = gestationalAge(p.lmp);
  const last = [...p.pregnancy_weeks].sort((a, b) => b.week - a.week).find((w) => w.weight_kg);
  return (
    <Card className="rounded-2xl"><CardContent className="space-y-1 p-4">
      <p className="font-medium">Sua gestação</p>
      {ga && <p className="text-sm">{Math.min(ga.weeks, 42)} semanas e {ga.days} dias · data provável do parto: {format(dueDate(p.lmp), "dd/MM/yyyy")}</p>}
      {last?.weight_kg && <p className="text-sm text-muted-foreground">Último peso: {n(Number(last.weight_kg))} kg ({last.week}ª semana) · ganho de {n(Number(last.weight_kg) - Number(p.pre_weight_kg))} kg</p>}
    </CardContent></Card>
  );
}
