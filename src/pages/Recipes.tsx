import { MacroChip } from "@/components/foods/MacroChip";
import { safely } from "@/lib/safely";
import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Copy, Download, Plus, Trash2 } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useDeleteRecipe, useImportRecipe, useRecipes, useSaveRecipe } from "@/hooks/useRecipes";
import { normalizeText } from "@/lib/nutrition/foods";
import { recipePerServing } from "@/lib/nutrition/recipes";
import { toast } from "sonner";

const n0 = (v?: number) => (v === undefined ? "—" : Math.round(v).toLocaleString("pt-BR"));
const n1 = (v?: number) => (v === undefined ? "—" : v.toLocaleString("pt-BR", { maximumFractionDigits: 1 }));

export default function Recipes() {
  const navigate = useNavigate();
  const { data: recipes = [], isLoading } = useRecipes();
  const save = useSaveRecipe();
  const remove = useDeleteRecipe();
  const importRecipe = useImportRecipe();
  const [term, setTerm] = useState("");
  const [category, setCategory] = useState("todas");
  const [importing, setImporting] = useState(false);
  const [code, setCode] = useState("");

  const categories = useMemo(() => [...new Set(recipes.map((r) => r.category).filter(Boolean) as string[])].sort(), [recipes]);
  const [sort, setSort] = useState("recentes");
  const filteredRecipes = recipes.filter((r) => (category === "todas" || r.category === category) && normalizeText(r.name).includes(normalizeText(term)));
  const perServingOf = (r: (typeof recipes)[number]) => (r.kind === "calculada" ? recipePerServing(r) : null);
  const byNutrient = (k: "kcal" | "ptn", dir: 1 | -1) => (a: (typeof recipes)[number], b: (typeof recipes)[number]) =>
    dir * ((perServingOf(a)?.[k] ?? (dir === 1 ? Infinity : -1)) - (perServingOf(b)?.[k] ?? (dir === 1 ? Infinity : -1)));
  const list = sort === "nome" ? [...filteredRecipes].sort((a, b) => a.name.localeCompare(b.name, "pt-BR"))
    : sort === "kcal_menor" ? [...filteredRecipes].sort(byNutrient("kcal", 1))
    : sort === "kcal_maior" ? [...filteredRecipes].sort(byNutrient("kcal", -1))
    : sort === "ptn" ? [...filteredRecipes].sort(byNutrient("ptn", -1))
    : filteredRecipes;

  const create = async () => {
    try {
      const r = await save.mutateAsync({ name: "Nova receita", kind: "calculada", unit: "g", servings: 1, ingredients: [], measures: [], instructions: "" });
      navigate(`/receitas/${r.id}`);
    } catch {
      toast.error("Não foi possível criar a receita");
    }
  };

  return (
    <div className="space-y-6 page-enter">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="type-page-title">Receitas</h1>
          <p className="text-sm text-muted-foreground">Receitas calculadas entram na busca do plano alimentar com a medida "Porção". O paciente vê o modo de preparo no portal.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" className="rounded-xl" onClick={() => setImporting(true)}><Download className="mr-1 h-4 w-4" /> Importar por código</Button>
          <Button className="rounded-xl" onClick={create} disabled={save.isPending}><Plus className="mr-1 h-4 w-4" /> Nova receita</Button>
        </div>
      </div>

      <Card className="card-soft"><CardContent className="space-y-4 p-4 sm:p-6">
        <div className="flex flex-wrap gap-3">
          <Input className="max-w-md rounded-xl" placeholder="Buscar receita" value={term} onChange={(e) => setTerm(e.target.value)} />
          {categories.length > 0 && (
            <Select value={category} onValueChange={setCategory}>
              <SelectTrigger className="w-full rounded-xl sm:w-56"><SelectValue /></SelectTrigger>
              <SelectContent><SelectItem value="todas">Todas as categorias</SelectItem>{categories.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
            </Select>
          )}
          <Select value={sort} onValueChange={setSort}>
            <SelectTrigger className="w-full rounded-xl sm:w-56" aria-label="Ordenar"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="recentes">Mais recentes</SelectItem>
              <SelectItem value="nome">Nome (A a Z)</SelectItem>
              <SelectItem value="kcal_menor">Menos calorias por porção</SelectItem>
              <SelectItem value="kcal_maior">Mais calorias por porção</SelectItem>
              <SelectItem value="ptn">Mais proteína por porção</SelectItem>
            </SelectContent>
          </Select>
        </div>
        {isLoading ? <p className="text-sm text-muted-foreground">Carregando...</p> : list.length === 0 ? <p className="text-sm text-muted-foreground">{recipes.length ? "Nenhuma receita encontrada com esse filtro." : "Nenhuma receita ainda."}</p> : (
          <div className="space-y-2">
            {list.map((r) => {
              const ps = r.kind === "calculada" ? recipePerServing(r) : null;
              return (
                <div key={r.id} className="flex items-center gap-3 rounded-xl bg-muted/50 p-4">
                  <button className="min-w-0 flex-1 text-left" onClick={() => navigate(`/receitas/${r.id}`)}>
                    <p className="flex flex-wrap items-center gap-2 text-sm font-medium">{r.name}
                      <Badge variant="secondary" className="rounded-full text-[10px]">{r.kind === "calculada" ? "Calculada" : "Comum"}</Badge>
                      {r.category && <Badge variant="outline" className="rounded-full text-[10px]">{r.category}</Badge>}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {r.servings} {r.servings === 1 ? "porção" : "porções"}{` · código ${r.share_code}`}
                    </p>
                    {ps && (
                      <p className="mt-1 flex flex-wrap items-center gap-1">
                        <span className="text-[11px] text-muted-foreground">por porção:</span>
                        <MacroChip kind="kcal">{n0(ps.kcal)} kcal</MacroChip>
                        <MacroChip kind="ptn">P {n1(ps.ptn)}</MacroChip>
                        <MacroChip kind="cho">C {n1(ps.cho)}</MacroChip>
                        <MacroChip kind="lip">L {n1(ps.lip)}</MacroChip>
                      </p>
                    )}
                  </button>
                  <Button size="icon" variant="ghost" className="h-8 w-8" aria-label="Duplicar" onClick={() => safely(async () => {
                    const { id: _id, share_code: _c, created_at: _ca, updated_at: _u, user_id: _uid, ...rest } = r;
                    await save.mutateAsync({ ...rest, name: `${r.name} (cópia)` });
                    toast.success("Receita duplicada");
                  }, "Não foi possível duplicar a receita.")}><Copy className="h-4 w-4" /></Button>
                  <Button size="icon" variant="ghost" className="h-8 w-8" aria-label="Excluir" onClick={() => safely(async () => { if (confirm(`Excluir "${r.name}"? Planos já salvos mantêm os valores copiados.`)) await remove.mutateAsync(r.id); }, "Não foi possível excluir a receita.")}><Trash2 className="h-4 w-4" /></Button>
                </div>
              );
            })}
          </div>
        )}
      </CardContent></Card>

      <Dialog open={importing} onOpenChange={setImporting}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Importar receita</DialogTitle>
            <DialogDescription>Digite o código que outro nutricionista compartilhou. Uma cópia entra nas suas receitas.</DialogDescription>
          </DialogHeader>
          <Input className="rounded-xl font-mono uppercase" maxLength={8} placeholder="Ex.: 3FA9C21B" value={code} onChange={(e) => setCode(e.target.value)} autoFocus />
          <Button className="rounded-xl" disabled={code.trim().length !== 8 || importRecipe.isPending} onClick={async () => {
            try {
              const id = await importRecipe.mutateAsync(code);
              setImporting(false);
              setCode("");
              navigate(`/receitas/${id}`);
            } catch (e) {
              toast.error((e as Error).message);
            }
          }}>Importar</Button>
        </DialogContent>
      </Dialog>
    </div>
  );
}
