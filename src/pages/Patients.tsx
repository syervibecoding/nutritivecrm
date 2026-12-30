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
import { useDeletePatients, usePatients } from "@/hooks/usePatients";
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
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [toDelete, setToDelete] = useState<{ id: string; name: string }[] | null>(null);
  const remove = useDeletePatients();

  const now = new Date();

  const filtered = patients.filter((p) => {
    const matchSearch = p.name.toLowerCase().includes(search.toLowerCase()) || p.phone.includes(search);
    const matchStatus = statusFilter === "todos" || p.status === statusFilter;
    const matchType = typeFilter === "todos" || p.package_id === typeFilter;
    return matchSearch && matchStatus && matchType;
  });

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
          <p className="mt-1 text-sm text-muted-foreground">{patients.length} pacientes cadastrados</p>
        </div>
        <Button onClick={() => navigate("/novo-paciente")} className="rounded-xl">
          <UserPlus className="mr-2 h-4 w-4" /> Novo Paciente
        </Button>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input placeholder="Buscar por nome ou telefone..." className="rounded-xl pl-9" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-[150px] rounded-xl"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="todos">Todos Status</SelectItem>
            <SelectItem value="ativo">Ativo</SelectItem>
            <SelectItem value="finalizado">Finalizado</SelectItem>
            <SelectItem value="reagendado">Reagendado</SelectItem>
          </SelectContent>
        </Select>
        <Select value={typeFilter} onValueChange={setTypeFilter}>
          <SelectTrigger className="w-[180px] rounded-xl"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="todos">Todos Pacotes</SelectItem>
            {packages.map((pkg) => (
              <SelectItem key={pkg.id} value={pkg.id}>{pkg.name}</SelectItem>
            ))}
          </SelectContent>
        </Select>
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
          {filtered.map((p) => {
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
                        {isBirthday(p.birth_date) && <Cake className="h-3.5 w-3.5 text-accent" />}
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
                        {days}d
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
