import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Search, UserPlus, Cake, Trash2 } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useDeletePatients, usePatients, useTodayTasks } from "@/hooks/usePatients";
import { todayIso } from "@/lib/dates";
import { normalizeText } from "@/lib/nutrition/foods";
import { useFollowUpConfigs } from "@/hooks/useFollowUpConfig";
import { STATUS_LABELS, cycleLengthDays, daysUntilCycleEnd } from "@/lib/follow-up";
import { usePackages } from "@/hooks/usePackages";
import { format, addDays, isSameMonth, parseISO } from "date-fns";

export default function Patients() {
  const navigate = useNavigate();
  const { data: patients = [], isLoading } = usePatients();
  const { data: packages = [] } = usePackages();
  const { data: followUpConfigs = [] } = useFollowUpConfigs();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("todos");
  const [typeFilter, setTypeFilter] = useState<string>("todos");
  const [situation, setSituation] = useState<string>("todas");
  const [sort, setSort] = useState<string>("recentes");
  const [limit, setLimit] = useState(50);
  const { data: pendingTasks = [] } = useTodayTasks();
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [toDelete, setToDelete] = useState<{ id: string; name: string }[] | null>(null);
  const remove = useDeletePatients();

  const now = new Date();

  const today = todayIso();
  const overdueIds = new Set(pendingTasks.filter((t: { due_date: string }) => t.due_date < today).map((t: { patient_id: string }) => t.patient_id));
  const cycleDaysForFilter = cycleLengthDays(followUpConfigs);

  // Busca por nome sem acento e por telefone só pelos dígitos ("(11) 9..." acha "5511 9...")
  const q = normalizeText(search.trim());
  const qDigits = search.replace(/\D/g, "");
  const filtered = patients.filter((p) => {
    const matchSearch = !q || normalizeText(p.name).includes(q) || (p.email ?? "").toLowerCase().includes(q)
      || (qDigits.length >= 3 && p.phone.replace(/\D/g, "").includes(qDigits));
    const matchStatus = statusFilter === "todos" || p.status === statusFilter;
    const matchType = typeFilter === "todos" || p.package_id === typeFilter;
    const pay = (p as { payment_status?: string }).payment_status;
    const left = daysUntilCycleEnd(p.first_consultation_date, cycleDaysForFilter);
    const matchSituation =
      situation === "todas" ? true
      : situation === "aniversariantes" ? !!p.birth_date && isSameMonth(parseISO(p.birth_date), now)
      : situation === "atrasados" ? overdueIds.has(p.id)
      : situation === "fim_ciclo" ? p.status === "ativo" && left >= 0 && left <= 10
      : situation === "pagamento_pendente" ? pay === "pendente"
      : situation === "pagamento_atrasado" ? pay === "atrasado"
      : true;
    return matchSearch && matchStatus && matchType && matchSituation;
  }).sort((a, b) => {
    if (sort === "nome") return a.name.localeCompare(b.name, "pt-BR");
    if (sort === "consulta") return b.first_consultation_date.localeCompare(a.first_consultation_date);
    if (sort === "fim_ciclo") return daysUntilCycleEnd(a.first_consultation_date, cycleDaysForFilter) - daysUntilCycleEnd(b.first_consultation_date, cycleDaysForFilter);
    if (sort === "aniversario") {
      const md = (d: string | null) => (d ? d.slice(5) : "99");
      return md(a.birth_date).localeCompare(md(b.birth_date));
    }
    return (b.created_at ?? "").localeCompare(a.created_at ?? "");
  });
  const visible = filtered.slice(0, limit);

  const filteredIds = filtered.map((p) => p.id);
  const allChecked = filteredIds.length > 0 && filteredIds.every((id) => selected.has(id));
  const toggle = (id: string, on: boolean) => setSelected((s) => { const n = new Set(s); if (on) n.add(id); else n.delete(id); return n; });
  const toggleAll = (on: boolean) => setSelected((s) => { const n = new Set(s); filteredIds.forEach((id) => (on ? n.add(id) : n.delete(id))); return n; });
  const selectedPatients = patients.filter((p) => selected.has(p.id));

  const confirmDelete = async () => {
    if (!toDelete) return;
    const ids = toDelete.map((p) => p.id);
    try {
      await remove.mutateAsync(ids);
      setSelected((s) => { const n = new Set(s); ids.forEach((id) => n.delete(id)); return n; });
      toast.success(ids.length === 1 ? "Paciente excluído" : `${ids.length} pacientes excluídos`);
    } catch {
      toast.error("Não foi possível excluir. Tente de novo.");
    } finally {
      setToDelete(null);
    }
  };

  const isBirthday = (birthDate: string | null) => {
    if (!birthDate) return false;
    return isSameMonth(parseISO(birthDate), now);
  };

  const cycleDays = cycleLengthDays(followUpConfigs);
  const daysUntilEnd = (consultDate: string) => daysUntilCycleEnd(consultDate, cycleDays);

  return (
    <div className="space-y-6 page-enter">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="type-page-title">Pacientes</h1>
          <p className="mt-1 text-sm text-muted-foreground">{patients.length} pacientes cadastrados{filtered.length !== patients.length ? ` · ${filtered.length} na busca` : ""}</p>
        </div>
        <Button onClick={() => navigate("/novo-paciente")} className="rounded-xl">
          <UserPlus className="mr-2 h-4 w-4" /> Novo Paciente
        </Button>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input placeholder="Buscar por nome, e-mail ou telefone..." className="rounded-xl pl-9" value={search} onChange={(e) => { setSearch(e.target.value); setLimit(50); }} />
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-full rounded-xl sm:w-[150px]"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="todos">Todos Status</SelectItem>
            <SelectItem value="ativo">Ativo</SelectItem>
            <SelectItem value="finalizado">Finalizado</SelectItem>
            <SelectItem value="reagendado">Reagendado</SelectItem>
          </SelectContent>
        </Select>
        <Select value={typeFilter} onValueChange={setTypeFilter}>
          <SelectTrigger className="w-full rounded-xl sm:w-[180px]"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="todos">Todos Pacotes</SelectItem>
            {packages.map((pkg) => (
              <SelectItem key={pkg.id} value={pkg.id}>{pkg.name}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="flex flex-col gap-3 sm:flex-row">
        <Select value={situation} onValueChange={(v) => { setSituation(v); setLimit(50); }}>
          <SelectTrigger className="w-full rounded-xl sm:w-[230px]" aria-label="Situação"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="todas">Todas as situações</SelectItem>
            <SelectItem value="atrasados">Com mensagem atrasada</SelectItem>
            <SelectItem value="fim_ciclo">Perto do fim do ciclo (10 dias)</SelectItem>
            <SelectItem value="aniversariantes">Aniversariantes do mês</SelectItem>
            <SelectItem value="pagamento_pendente">Pagamento pendente</SelectItem>
            <SelectItem value="pagamento_atrasado">Pagamento atrasado</SelectItem>
          </SelectContent>
        </Select>
        <Select value={sort} onValueChange={setSort}>
          <SelectTrigger className="w-full rounded-xl sm:w-[230px]" aria-label="Ordenar"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="recentes">Cadastrados mais recentes</SelectItem>
            <SelectItem value="nome">Nome (A a Z)</SelectItem>
            <SelectItem value="consulta">Consulta mais recente</SelectItem>
            <SelectItem value="fim_ciclo">Menos dias para o fim do ciclo</SelectItem>
            <SelectItem value="aniversario">Data de aniversário</SelectItem>
          </SelectContent>
        </Select>
        {(situation !== "todas" || statusFilter !== "todos" || typeFilter !== "todos" || search) && (
          <Button variant="ghost" className="rounded-xl" onClick={() => { setSituation("todas"); setStatusFilter("todos"); setTypeFilter("todos"); setSearch(""); }}>Limpar filtros</Button>
        )}
      </div>

      {/* Seleção para excluir vários */}
      {filtered.length > 0 && (
        <div className="flex flex-wrap items-center gap-3 rounded-xl px-1 text-sm">
          <label className="flex cursor-pointer items-center gap-2 text-muted-foreground">
            <Checkbox checked={allChecked} onCheckedChange={(v) => toggleAll(v === true)} aria-label="Selecionar todos" />
            Selecionar todos{filtered.length !== patients.length ? " da busca" : ""}
          </label>
          {selected.size > 0 && (
            <>
              <span className="font-medium">{selected.size} selecionado{selected.size > 1 ? "s" : ""}</span>
              <Button size="sm" variant="destructive" className="rounded-xl" onClick={() => setToDelete(selectedPatients.map((p) => ({ id: p.id, name: p.name })))}>
                <Trash2 className="mr-1 h-3.5 w-3.5" /> Excluir selecionados
              </Button>
              <Button size="sm" variant="ghost" className="rounded-xl" onClick={() => setSelected(new Set())}>Limpar seleção</Button>
            </>
          )}
        </div>
      )}

      {/* Patient Cards */}
      {isLoading ? (
        <p className="text-sm text-muted-foreground">Carregando...</p>
      ) : filtered.length === 0 ? (
        <p className="text-sm text-muted-foreground text-center py-12">Nenhum paciente encontrado</p>
      ) : (
        <div className="space-y-2">
          {visible.map((p) => {
            const days = daysUntilEnd(p.first_consultation_date);
            return (
              <Card
                key={p.id}
                className="card-soft interactive-card cursor-pointer transition-all hover:shadow-[0_4px_24px_-6px_hsl(90_15%_15%/0.1)]"
                onClick={() => navigate(`/pacientes/${p.id}`)}
              >
                <CardContent className="flex items-center justify-between gap-3 p-4">
                  <div className="flex min-w-0 items-center gap-3 sm:gap-4">
                    <div onClick={(e) => e.stopPropagation()} className="flex items-center">
                      <Checkbox checked={selected.has(p.id)} onCheckedChange={(v) => toggle(p.id, v === true)} aria-label={`Selecionar ${p.name}`} />
                    </div>
                    <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-primary/10 font-display text-sm font-bold text-primary">
                      {p.name.charAt(0)}
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-semibold">{p.name}</p>
                        {isBirthday(p.birth_date) && <Cake className="h-3.5 w-3.5 text-accent" aria-label="Aniversariante do mês" />}
                        {overdueIds.has(p.id) && <Badge variant="destructive" className="rounded-full text-[10px]">Mensagem atrasada</Badge>}
                      </div>
                      <p className="text-xs text-muted-foreground">{p.phone} · {format(parseISO(p.first_consultation_date), "dd/MM/yyyy")}</p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center justify-end gap-2 sm:gap-3">
                    <Badge variant="secondary" className="rounded-full text-[11px]">
                      {packages.find((pkg) => pkg.id === p.package_id)?.name ?? "—"}
                    </Badge>
                    <Badge variant={p.status === "ativo" ? "default" : "secondary"} className="rounded-full text-[11px]">
                      {STATUS_LABELS[p.status] ?? p.status}
                    </Badge>
                    {p.status === "ativo" && days >= 0 && (
                      <span className={`text-xs font-medium ${days <= 10 ? "text-accent" : "text-muted-foreground"}`}>
                        <span title="Dias para o fim do ciclo">{days}d</span>
                      </span>
                    )}
                    <Button size="icon" variant="ghost" className="h-8 w-8 text-muted-foreground hover:text-destructive" aria-label={`Excluir ${p.name}`}
                      onClick={(e) => { e.stopPropagation(); setToDelete([{ id: p.id, name: p.name }]); }}>
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
          {filtered.length > visible.length && (
            <Button variant="outline" className="w-full rounded-xl" onClick={() => setLimit((l) => l + 50)}>
              Mostrar mais ({filtered.length - visible.length} restantes)
            </Button>
          )}
        </div>
      )}

      <AlertDialog open={!!toDelete} onOpenChange={(o) => !o && !remove.isPending && setToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{toDelete?.length === 1 ? "Excluir paciente?" : `Excluir ${toDelete?.length} pacientes?`}</AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div className="space-y-2">
                <p>Todos os dados {toDelete?.length === 1 ? "deste paciente" : "destes pacientes"} serão removidos permanentemente: acompanhamentos, planos, documentos, exames, diário e fotos. Não dá para desfazer.</p>
                <ul className="max-h-40 list-disc overflow-y-auto pl-5 text-foreground">
                  {toDelete?.map((p) => <li key={p.id}>{p.name}</li>)}
                </ul>
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={remove.isPending}>Cancelar</AlertDialogCancel>
            <AlertDialogAction className="bg-destructive text-destructive-foreground hover:bg-destructive/90" disabled={remove.isPending}
              onClick={(e) => { e.preventDefault(); confirmDelete(); }}>
              {remove.isPending ? "Excluindo..." : "Excluir"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
