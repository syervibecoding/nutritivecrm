import { useEffect, useMemo, useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { NumberField } from "@/components/patient/NumberField";
import { CustomFoodDialog } from "@/components/foods/CustomFoodDialog";
import { useAllFoods, useCreateFoodMeasure, useCustomFoods, useDeleteCustomFood, useDeleteFoodMeasure, useFoodMeasures } from "@/hooks/useFoods";
import { IBGE_CITATION, NUTRIENTS, TACO_CITATION, USDA_CITATION, normalizeText, type Food } from "@/lib/nutrition/foods";
import { SourceBadge } from "@/components/foods/SourceBadge";
import { toast } from "sonner";

const fmt = (v: number | undefined) => (v === undefined ? "—" : v.toLocaleString("pt-BR", { maximumFractionDigits: 2 }));

export default function Foods() {
  const { foods, isLoading } = useAllFoods();
  const { data: custom = [] } = useCustomFoods();
  const { data: measures = [] } = useFoodMeasures();
  const createMeasure = useCreateFoodMeasure();
  const deleteMeasure = useDeleteFoodMeasure();
  const deleteFood = useDeleteCustomFood();
  const [term, setTerm] = useState("");
  const [category, setCategory] = useState("todas");
  const [source, setSource] = useState<string>("todas");
  const [selected, setSelected] = useState<Food | null>(null);
  const [editing, setEditing] = useState<(Food & { id: string }) | null>(null);
  const [creating, setCreating] = useState(false);
  const [newMeasure, setNewMeasure] = useState<{ name: string; grams?: number }>({ name: "" });

  const categories = useMemo(() => [...new Set(foods.filter((f) => source === "todas" || f.source === source).map((f) => f.category))].sort((a, b) => a.localeCompare(b, "pt-BR")), [foods, source]);
  const [sort, setSort] = useState("relevancia");
  // Espera a pessoa parar de digitar antes de filtrar milhares de alimentos
  const [debounced, setDebounced] = useState("");
  useEffect(() => { const t = setTimeout(() => setDebounced(term), 200); return () => clearTimeout(t); }, [term]);
  const normNames = useMemo(() => new Map(foods.map((f) => [f.key, normalizeText(f.name)])), [foods]);
  const list = useMemo(() => {
    const q = normalizeText(debounced);
    const words = q ? q.split(" ") : [];
    const filtered = foods.filter((f) => (source === "todas" || f.source === source) && (category === "todas" || f.category === category)
      && words.every((w) => (normNames.get(f.key) ?? "").includes(w)));
    const by = (k: "kcal" | "ptn" | "cho" | "lip" | "fib", dir: 1 | -1) => (a: Food, b: Food) => dir * ((a.nutrients[k] ?? -1) - (b.nutrients[k] ?? -1));
    if (sort === "nome") return filtered.sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));
    if (sort === "kcal_menor") return filtered.sort(by("kcal", 1));
    if (sort === "kcal_maior") return filtered.sort(by("kcal", -1));
    if (sort === "ptn") return filtered.sort(by("ptn", -1));
    if (sort === "cho") return filtered.sort(by("cho", -1));
    if (sort === "lip") return filtered.sort(by("lip", -1));
    if (sort === "fib") return filtered.sort(by("fib", -1));
    // Relevância: nomes que começam com o termo primeiro
    if (q) return filtered.sort((a, b) => Number(!(normNames.get(a.key) ?? "").startsWith(q)) - Number(!(normNames.get(b.key) ?? "").startsWith(q)));
    return filtered;
  }, [foods, normNames, debounced, category, source, sort]);

  const selectedMeasures = selected ? measures.filter((m) => m.food_key === selected.key) : [];

  return (
    <div className="space-y-6 page-enter">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="type-page-title">Alimentos</h1>
          <p className="text-sm text-muted-foreground">Tabelas TACO, IBGE e USDA, mais os alimentos e receitas que você cadastrar. Valores por 100 g ou 100 ml.</p>
        </div>
        <Button className="rounded-xl" onClick={() => setCreating(true)}><Plus className="mr-1 h-4 w-4" /> Novo alimento</Button>
      </div>

      <Card className="card-soft">
        <CardContent className="space-y-4 p-4 sm:p-6">
          <div className="flex flex-wrap gap-3">
            <Input className="max-w-md rounded-xl" placeholder="Buscar pelo nome" value={term} onChange={(e) => setTerm(e.target.value)} />
            <Select value={source} onValueChange={(v) => { setSource(v); setCategory("todas"); }}>
              <SelectTrigger className="w-full rounded-xl sm:w-48"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="todas">Todas as tabelas</SelectItem>
                <SelectItem value="TACO">TACO</SelectItem>
                <SelectItem value="IBGE">IBGE</SelectItem>
                <SelectItem value="USDA">USDA (em inglês)</SelectItem>
                <SelectItem value="Meus alimentos">Meus alimentos</SelectItem>
                <SelectItem value="Receita">Receitas</SelectItem>
              </SelectContent>
            </Select>
            <Select value={category} onValueChange={setCategory}>
              <SelectTrigger className="w-full rounded-xl sm:w-64"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="todas">Todas as categorias</SelectItem>
                {categories.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={sort} onValueChange={setSort}>
              <SelectTrigger className="w-full rounded-xl sm:w-56" aria-label="Ordenar"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="relevancia">Mais relevantes</SelectItem>
                <SelectItem value="nome">Nome (A a Z)</SelectItem>
                <SelectItem value="kcal_menor">Menos calorias</SelectItem>
                <SelectItem value="kcal_maior">Mais calorias</SelectItem>
                <SelectItem value="ptn">Mais proteína</SelectItem>
                <SelectItem value="cho">Mais carboidrato</SelectItem>
                <SelectItem value="lip">Mais lipídio</SelectItem>
                <SelectItem value="fib">Mais fibra</SelectItem>
              </SelectContent>
            </Select>
          </div>
          {isLoading ? <p className="text-sm text-muted-foreground">Carregando...</p> : (
            <div className="max-h-[60vh] overflow-auto">
              <div className="-mx-1 overflow-x-auto px-1">
              <table className="w-full text-sm">
                <thead className="sticky top-0 bg-card text-left text-xs text-muted-foreground">
                  <tr><th className="py-2">Alimento</th><th>Fonte</th><th className="text-right">kcal</th><th className="text-right text-red-700">Proteína</th><th className="text-right text-amber-700">Carbo.</th><th className="text-right text-blue-700">Lipídio</th><th className="text-right">Fibra</th></tr>
                </thead>
                <tbody>
                  {list.slice(0, 300).map((f) => (
                    <tr key={f.key} className="cursor-pointer border-t border-border/50 hover:bg-muted/40" onClick={() => setSelected(f)}>
                      <td className="py-2">{f.name}<span className="block text-xs text-muted-foreground">{f.category}</span></td>
                      <td><SourceBadge source={f.source} /></td>
                      <td className="text-right">{fmt(f.nutrients.kcal)}</td>
                      <td className="text-right text-red-800 dark:text-red-300">{fmt(f.nutrients.ptn)}</td>
                      <td className="text-right text-amber-800 dark:text-amber-300">{fmt(f.nutrients.cho)}</td>
                      <td className="text-right text-blue-800 dark:text-blue-300">{fmt(f.nutrients.lip)}</td>
                      <td className="text-right">{fmt(f.nutrients.fib)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              </div>
              {list.length > 300 && <p className="pt-2 text-xs text-muted-foreground">Mostrando 300 de {list.length}. Refine a busca.</p>}
            </div>
          )}
          <p className="text-xs text-muted-foreground">Fontes: {TACO_CITATION} {IBGE_CITATION} {USDA_CITATION} Valores em branco ("—") não foram analisados ou estão abaixo do limite de detecção.</p>
        </CardContent>
      </Card>

      <Dialog open={!!selected} onOpenChange={(o) => !o && setSelected(null)}>
        <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
          {selected && (
            <>
              <DialogHeader>
                <DialogTitle>{selected.name}</DialogTitle>
                <DialogDescription>{selected.source} · {selected.category} · valores por 100 {selected.unit}</DialogDescription>
              </DialogHeader>
              <div className="grid gap-x-6 sm:grid-cols-2">
                {NUTRIENTS.map((n) => (
                  <div key={n.key} className="flex justify-between border-b border-border/40 py-1 text-sm">
                    <span className="text-muted-foreground">{n.label}</span>
                    <span>{selected.nutrients[n.key] === undefined ? "—" : `${fmt(selected.nutrients[n.key])} ${n.unit}`}</span>
                  </div>
                ))}
              </div>
              <div className="space-y-2 pt-2">
                <p className="text-sm font-medium">Minhas medidas caseiras</p>
                {selectedMeasures.length === 0 && <p className="text-xs text-muted-foreground">Nenhuma medida cadastrada. Elas aparecem no plano alimentar ao escolher este alimento.</p>}
                {selectedMeasures.map((m) => (
                  <div key={m.id} className="flex items-center justify-between rounded-lg bg-muted/50 px-3 py-1.5 text-sm">
                    <span>{m.name} = {fmt(Number(m.grams))} {selected.unit}</span>
                    <Button size="icon" variant="ghost" className="h-7 w-7" aria-label="Excluir medida" onClick={() => deleteMeasure.mutate(m.id)}><Trash2 className="h-3.5 w-3.5" /></Button>
                  </div>
                ))}
                <div className="grid items-end gap-2 sm:grid-cols-[1fr_120px_auto]">
                  <div className="space-y-1"><span className="text-xs text-muted-foreground">Nome da medida</span><Input className="h-9 rounded-xl" placeholder="Ex.: colher de sopa cheia" value={newMeasure.name} onChange={(e) => setNewMeasure((p) => ({ ...p, name: e.target.value }))} /></div>
                  <NumberField label="Peso" unit={selected.unit} value={newMeasure.grams} onChange={(v) => setNewMeasure((p) => ({ ...p, grams: v }))} />
                  <Button className="h-9 rounded-xl" disabled={!newMeasure.name.trim() || !newMeasure.grams} onClick={async () => {
                    await createMeasure.mutateAsync({ food_key: selected.key, name: newMeasure.name.trim(), grams: newMeasure.grams! });
                    setNewMeasure({ name: "" });
                    toast.success("Medida salva");
                  }}>Adicionar</Button>
                </div>
              </div>
              {selected.source === "Meus alimentos" && (
                <div className="flex gap-2 pt-2">
                  <Button variant="outline" className="rounded-xl" onClick={() => { setEditing(custom.find((c) => c.key === selected.key) ?? null); setSelected(null); }}><Pencil className="mr-1 h-4 w-4" /> Editar</Button>
                  <Button variant="destructive" className="rounded-xl" onClick={async () => {
                    if (!confirm("Excluir este alimento? Planos já salvos mantêm os valores copiados.")) return;
                    await deleteFood.mutateAsync(selected.key.replace("custom:", ""));
                    setSelected(null);
                  }}><Trash2 className="mr-1 h-4 w-4" /> Excluir</Button>
                </div>
              )}
            </>
          )}
        </DialogContent>
      </Dialog>

      <CustomFoodDialog open={creating || !!editing} onOpenChange={(o) => { if (!o) { setCreating(false); setEditing(null); } }} food={editing} />
    </div>
  );
}
