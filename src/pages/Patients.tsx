import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Search, UserPlus, Cake } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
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
    const matchSearch = p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.phone.includes(search);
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
    return Math.ceil((end.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Pacientes</h1>
          <p className="mt-1 text-muted-foreground">{patients.length} pacientes cadastrados</p>
        </div>
        <Button onClick={() => navigate("/novo-paciente")}>
          <UserPlus className="mr-2 h-4 w-4" /> Novo Paciente
        </Button>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Buscar por nome ou telefone..."
                className="pl-9"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-[150px]"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="todos">Todos Status</SelectItem>
                <SelectItem value="ativo">Ativo</SelectItem>
                <SelectItem value="finalizado">Finalizado</SelectItem>
                <SelectItem value="reagendado">Reagendado</SelectItem>
              </SelectContent>
            </Select>
            <Select value={typeFilter} onValueChange={setTypeFilter}>
              <SelectTrigger className="w-[180px]"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="todos">Todos Pacotes</SelectItem>
                {packages.map((pkg) => (
                  <SelectItem key={pkg.id} value={pkg.id}>{pkg.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nome</TableHead>
                <TableHead>Telefone</TableHead>
                <TableHead>Pacote</TableHead>
                <TableHead>Consulta</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Ciclo</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">Carregando...</TableCell>
                </TableRow>
              ) : filtered.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">Nenhum paciente encontrado</TableCell>
                </TableRow>
              ) : (
                filtered.map((p) => {
                  const days = daysUntilEnd(p.first_consultation_date);
                  return (
                    <TableRow
                      key={p.id}
                      className="cursor-pointer"
                      onClick={() => navigate(`/pacientes/${p.id}`)}
                    >
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <span className="font-medium">{p.name}</span>
                          {isBirthday(p.birth_date) && <Cake className="h-3.5 w-3.5 text-accent" />}
                        </div>
                      </TableCell>
                      <TableCell>{p.phone}</TableCell>
                      <TableCell>
                        <Badge variant="default">
                          {packages.find((pkg) => pkg.id === p.package_id)?.name ?? "—"}
                        </Badge>
                      </TableCell>
                      <TableCell>{format(new Date(p.first_consultation_date), "dd/MM/yyyy")}</TableCell>
                      <TableCell>
                        <Badge variant={p.status === "ativo" ? "default" : p.status === "finalizado" ? "secondary" : "outline"}>
                          {p.status}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {p.status === "ativo" && days >= 0 ? (
                          <span className={days <= 10 ? "text-accent font-medium" : "text-muted-foreground"}>
                            {days}d restantes
                          </span>
                        ) : (
                          <span className="text-muted-foreground">—</span>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
