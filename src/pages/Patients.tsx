import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Search, UserPlus, Cake } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { usePatients } from "@/hooks/usePatients";
import { usePackages } from "@/hooks/usePackages";
import { format, addDays, isSameMonth } from "date-fns";

export default function Patients() {
  const navigate = useNavigate();
  const { data: patients = [], isLoading } = usePatients();
  const { data: packages = [] } = usePackages();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("todos");
  const [typeFilter, setTypeFilter] = useState<string>("todos");

  const now = new Date();

  const filtered = patients.filter((p) => {
    const matchSearch = p.name.toLowerCase().includes(search.toLowerCase()) || p.phone.includes(search);
    const matchStatus = statusFilter === "todos" || p.status === statusFilter;
    const matchType = typeFilter === "todos" || p.package_id === typeFilter;
    return matchSearch && matchStatus && matchType;
  });

  const isBirthday = (birthDate: string | null) => {
    if (!birthDate) return false;
    return isSameMonth(new Date(birthDate), now);
  };

  const daysUntilEnd = (consultDate: string) => {
    const end = addDays(new Date(consultDate), 60);
    return Math.ceil((end.getTime() - now.getTime()) / 86400000);
  };

  return (
    <div className="space-y-6 page-enter">
      <div className="flex items-center justify-between">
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
                <CardContent className="flex items-center justify-between p-4">
                  <div className="flex items-center gap-4">
                    <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-primary/10 font-display text-sm font-bold text-primary">
                      {p.name.charAt(0)}
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-semibold">{p.name}</p>
                        {isBirthday(p.birth_date) && <Cake className="h-3.5 w-3.5 text-accent" />}
                      </div>
                      <p className="text-xs text-muted-foreground">{p.phone} · {format(new Date(p.first_consultation_date), "dd/MM/yyyy")}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <Badge variant="secondary" className="rounded-full text-[11px]">
                      {packages.find((pkg) => pkg.id === p.package_id)?.name ?? "—"}
                    </Badge>
                    <Badge variant={p.status === "ativo" ? "default" : "secondary"} className="rounded-full text-[11px]">
                      {p.status}
                    </Badge>
                    {p.status === "ativo" && days >= 0 && (
                      <span className={`text-xs font-medium ${days <= 10 ? "text-accent" : "text-muted-foreground"}`}>
                        {days}d
                      </span>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
