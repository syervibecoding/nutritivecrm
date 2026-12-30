import { MacroChip } from "@/components/foods/MacroChip";
import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Copy, Printer, Save, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { NumberField } from "@/components/patient/NumberField";
import { FoodSearch } from "@/components/foods/FoodSearch";
import { RichTextEditor } from "@/components/documents/RichTextEditor";
import { useAllFoods, useFoodMeasures } from "@/hooks/useFoods";
import { useRecipe, useSaveRecipe } from "@/hooks/useRecipes";
import { NUTRIENTS, citationsFor, sourceOfKey, type Food } from "@/lib/nutrition/foods";
import { itemGrams, itemNutrients, newId } from "@/lib/nutrition/mealPlan";
import { ingredientsHtml, portionMeasure, recipePer100, recipePerServing, recipeTotals, type Ingredient, type Measure } from "@/lib/nutrition/recipes";
import { sanitizeHtml } from "@/lib/documents/sanitize";
import { toast } from "sonner";

const n1 = (v: number | undefined) => (v === undefined ? "—" : v.toLocaleString("pt-BR", { maximumFractionDigits: 1 }));

export default function RecipeEditor() {
  const { recipeId } = useParams();
  const navigate = useNavigate();
  const { data: recipe, isLoading } = useRecipe(recipeId);
  const save = useSaveRecipe();
  const { foods } = useAllFoods();
  const { data: savedMeasures = [] } = useFoodMeasures();

  const [name, setName] = useState("");
  const [kind, setKind] = useState<"calculada" | "comum">("calculada");
  const [unit, setUnit] = useState<"g" | "ml">("g");
  const [servings, setServings] = useState<number | undefined>(1);
  const [finalWeight, setFinalWeight] = useState<number | undefined>();
  const [category, setCategory] = useState("");
  const [ingredients, setIngredients] = useState<Ingredient[]>([]);
  const [measures, setMeasures] = useState<Measure[]>([]);
  const [instructions, setInstructions] = useState("");
  const [dirty, setDirty] = useState(false);
  const loaded = useRef(false);

  useEffect(() => {
    if (!recipe || loaded.current) return;
    loaded.current = true;
    setName(recipe.name); setKind(recipe.kind); setUnit(recipe.unit); setServings(recipe.servings);
    setFinalWeight(recipe.final_weight ?? undefined); setCategory(recipe.category ?? "");
    setIngredients(recipe.ingredients); setMeasures(recipe.measures); setInstructions(recipe.instructions);
  }, [recipe]);

  const draft = useMemo(() => ({ ingredients, final_weight: finalWeight ?? null, servings: servings ?? 1 }), [ingredients, finalWeight, servings]);
  const totals = recipeTotals(ingredients);
  const per100 = recipePer100(draft);
  const perServing = recipePerServing(draft);
  const portion = portionMeasure(draft);
  const touch = () => setDirty(true);

  const addFood = (f: Food) => {
    if (f.key === `recipe:${recipeId}`) return toast.error("Uma receita não pode conter ela mesma.");
    const m = savedMeasures.find((x) => x.food_key === f.key);
    const measure = m ? { name: m.name, grams: Number(m.grams) } : f.measures?.[0];
    setIngredients((l) => [...l, { id: newId(), foodKey: f.key, name: f.name, unit: f.unit, measureName: measure?.name ?? f.unit, measureGrams: measure?.grams ?? 1, quantity: measure ? 1 : 100, per100: f.nutrients }]);
    touch();
  };
  const setIng = (id: string, patch: Partial<Ingredient>) => { setIngredients((l) => l.map((i) => (i.id === id ? { ...i, ...patch } : i))); touch(); };

  const submit = async () => {
    if (!recipe) return;
    if (!name.trim()) return toast.error("Dê um nome à receita.");
    if (!servings || servings < 1) return toast.error("Informe o rendimento em porções.");
    if (kind === "calculada" && ingredients.length === 0) return toast.error("Adicione os ingredientes para calcular, ou mude para receita comum.");
    if (!instructions.replace(/<[^>]+>/g, "").trim()) return toast.error("Escreva o modo de preparo.");
    try {
      await save.mutateAsync({
        id: recipe.id, name: name.trim(), kind, unit, servings: Math.round(servings), final_weight: finalWeight ?? null,
        category: category.trim() || null, ingredients: kind === "calculada" ? ingredients : [], measures, instructions: sanitizeHtml(instructions),
      });
      setDirty(false);
      toast.success("Receita salva");
    } catch {
      toast.error("Não foi possível salvar");
    }
  };

  if (isLoading || !recipe) return <p className="text-muted-foreground">Carregando...</p>;

  return (
    <div className="space-y-6 page-enter">
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Button variant="ghost" className="gap-2 rounded-xl" onClick={() => { if (dirty && !confirm("Há alterações não salvas. Sair mesmo assim?")) return; navigate("/receitas"); }}><ArrowLeft className="h-4 w-4" /> Receitas</Button>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="ghost" className="rounded-xl text-xs" onClick={() => { navigator.clipboard.writeText(recipe.share_code); toast.success("Código copiado"); }}><Copy className="mr-1 h-3.5 w-3.5" /> Código {recipe.share_code}</Button>
          <Button variant="outline" className="rounded-xl" onClick={() => window.print()}><Printer className="mr-1 h-4 w-4" /> Imprimir / PDF</Button>
          <Button className="rounded-xl" onClick={submit} disabled={save.isPending}><Save className="mr-1 h-4 w-4" /> {dirty ? "Salvar alterações" : "Salvo"}</Button>
        </div>
      </div>

      <Card className="card-soft print:border-0 print:shadow-none"><CardContent className="grid gap-3 p-4 sm:p-6 sm:grid-cols-[1fr_160px_110px]">
        <div className="space-y-1"><Label className="text-xs print:hidden">Nome (o paciente vê)</Label><Input className="h-10 rounded-xl text-lg font-semibold" value={name} onChange={(e) => { setName(e.target.value); touch(); }} /></div>
        <div className="space-y-1 print:hidden">
          <Label className="text-xs">Tipo</Label>
          <Select value={kind} onValueChange={(v) => { if (v === "comum" && ingredients.length && !confirm("A receita comum não guarda os ingredientes calculados. Continuar?")) return; setKind(v as typeof kind); touch(); }}>
            <SelectTrigger className="h-10 rounded-xl"><SelectValue /></SelectTrigger>
            <SelectContent><SelectItem value="calculada">Calculada</SelectItem><SelectItem value="comum">Comum (sem cálculo)</SelectItem></SelectContent>
          </Select>
        </div>
        <NumberField label="Rendimento" unit="porções" value={servings} onChange={(v) => { setServings(v); touch(); }} />
        <div className="space-y-1 print:hidden"><Label className="text-xs">Categoria</Label><Input className="h-9 rounded-xl" placeholder="Ex.: lanches, sem glúten" value={category} onChange={(e) => { setCategory(e.target.value); touch(); }} /></div>
        {kind === "calculada" && (
          <>
            <div className="space-y-1 print:hidden">
              <Label className="text-xs">Textura</Label>
              <Select value={unit} onValueChange={(v) => { setUnit(v as "g" | "ml"); touch(); }}>
                <SelectTrigger className="h-9 rounded-xl"><SelectValue /></SelectTrigger>
                <SelectContent><SelectItem value="g">Sólida (g)</SelectItem><SelectItem value="ml">Líquida (ml)</SelectItem></SelectContent>
              </Select>
            </div>
            <div className="print:hidden"><NumberField label="Peso pronto" unit={unit} value={finalWeight} onChange={(v) => { setFinalWeight(v); touch(); }} /></div>
          </>
        )}
      </CardContent></Card>

      {kind === "calculada" && (
        <div className="grid gap-6 lg:grid-cols-[1fr_300px]">
          <Card className="card-soft"><CardContent className="space-y-3 p-4 sm:p-5">
            <h2 className="type-section-title">Ingredientes</h2>
            {ingredients.length > 0 && (
              <div className="-mx-1 overflow-x-auto px-1">
              <table className="w-full text-sm">
                <thead className="text-left text-xs text-muted-foreground"><tr><th className="py-1">Alimento</th><th>Qtd.</th><th>Medida</th><th className="text-right">{unit}</th><th className="text-right">kcal</th><th className="print:hidden" /></tr></thead>
                <tbody>
                  {ingredients.map((i) => {
                    const opts = [
                      ...savedMeasures.filter((m) => m.food_key === i.foodKey).map((m) => ({ name: m.name, grams: Number(m.grams) })),
                      ...(foods.find((f) => f.key === i.foodKey)?.measures ?? []),
                    ];
                    return (
                      <tr key={i.id} className="border-t border-border/40">
                        <td className="py-1.5 pr-2">{i.name}</td>
                        <td className="w-20 pr-2"><NumberField label="" value={i.quantity} onChange={(v) => setIng(i.id, { quantity: v ?? 0 })} /></td>
                        <td className="w-40 pr-2">
                          <Select value={i.measureName} onValueChange={(v) => {
                            if (v === i.unit) return setIng(i.id, { measureName: i.unit, measureGrams: 1, quantity: itemGrams(i) });
                            const m = opts.find((o) => o.name === v);
                            if (m) setIng(i.id, { measureName: m.name, measureGrams: m.grams, quantity: 1 });
                          }}>
                            <SelectTrigger className="h-9 rounded-xl"><SelectValue /></SelectTrigger>
                            <SelectContent>
                              <SelectItem value={i.unit}>{i.unit === "g" ? "gramas" : "mililitros"}</SelectItem>
                              {opts.map((o) => <SelectItem key={o.name} value={o.name}>{o.name} ({n1(o.grams)} {i.unit})</SelectItem>)}
                              {!opts.some((o) => o.name === i.measureName) && i.measureName !== i.unit && <SelectItem value={i.measureName}>{i.measureName}</SelectItem>}
                            </SelectContent>
                          </Select>
                        </td>
                        <td className="text-right">{n1(itemGrams(i))}</td>
                        <td className="text-right">{n1(itemNutrients(i).kcal)}</td>
                        <td className="text-right print:hidden"><Button size="icon" variant="ghost" className="h-8 w-8" aria-label="Remover" onClick={() => { setIngredients((l) => l.filter((x) => x.id !== i.id)); touch(); }}><Trash2 className="h-4 w-4" /></Button></td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              </div>
            )}
            <div className="print:hidden"><FoodSearch foods={foods} onSelect={addFood} /></div>
            <p className="text-xs text-muted-foreground print:hidden">Soma crua: {n1(totals.rawWeight)} {unit}. Se a receita perde ou ganha água no preparo, informe o "peso pronto" acima: os valores por 100 {unit} e a porção usam esse peso.</p>
          </CardContent></Card>

          <Card className="card-soft"><CardContent className="space-y-2 p-4 sm:p-5">
            <h2 className="type-section-title">Por porção</h2>
            {portion && <p className="text-xs text-muted-foreground">1 porção = {n1(portion.grams)} {unit}</p>}
            {[["kcal", "Energia", "kcal"], ["ptn", "Proteína", "g"], ["cho", "Carboidrato", "g"], ["lip", "Lipídio", "g"], ["fib", "Fibra", "g"], ["na", "Sódio", "mg"]].map(([k, l, u]) => (
              <div key={k} className="flex items-center justify-between text-sm"><span className="text-muted-foreground">{l}</span>
                {k === "kcal" || k === "ptn" || k === "cho" || k === "lip"
                  ? <MacroChip kind={k}>{n1(perServing[k as keyof typeof perServing])} {u}</MacroChip>
                  : <span>{n1(perServing[k as keyof typeof perServing])} {u}</span>}</div>
            ))}
            <details className="pt-2 text-xs print:hidden">
              <summary className="cursor-pointer text-muted-foreground">Por 100 {unit} (todos os nutrientes)</summary>
              {NUTRIENTS.map((nu) => <div key={nu.key} className="flex justify-between py-0.5"><span className="text-muted-foreground">{nu.label}</span><span>{n1(per100[nu.key])} {nu.unit}</span></div>)}
            </details>
            <div className="space-y-1 border-t pt-2 print:hidden">
              <p className="text-xs font-medium">Outras medidas caseiras</p>
              {measures.map((m, k) => (
                <div key={k} className="flex items-center justify-between text-xs"><span>{m.name} = {n1(m.grams)} {unit}</span><Button size="icon" variant="ghost" className="h-6 w-6" aria-label="Remover medida" onClick={() => { setMeasures((l) => l.filter((_, j) => j !== k)); touch(); }}><Trash2 className="h-3 w-3" /></Button></div>
              ))}
              <MeasureAdder unit={unit} onAdd={(m) => { setMeasures((l) => [...l, m]); touch(); }} />
            </div>
          </CardContent></Card>
        </div>
      )}

      <Card className="card-soft print:border-0 print:shadow-none"><CardContent className="space-y-2 p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 print:hidden">
          <h2 className="type-section-title">Ingredientes e modo de preparo</h2>
          {kind === "calculada" && ingredients.length > 0 && (
            <Button size="sm" variant="outline" className="rounded-xl" onClick={() => {
              if (instructions.replace(/<[^>]+>/g, "").trim() && !confirm("Substituir o texto atual pela lista de ingredientes?")) return;
              setInstructions(ingredientsHtml(ingredients)); touch();
            }}>Gerar a partir dos ingredientes</Button>
          )}
        </div>
        <RichTextEditor value={instructions} onChange={(h) => { setInstructions(h); touch(); }} placeholder="Ingredientes, modo de preparo e dicas" className="print:border-0" />
        {kind === "calculada" && <p className="text-xs text-muted-foreground">Rende {servings} {servings === 1 ? "porção" : "porções"}{portion ? ` de ${n1(portion.grams)} ${unit}` : ""} · {n1(perServing.kcal)} kcal por porção. Composição: {citationsFor(ingredients.map((i) => sourceOfKey(i.foodKey) ?? ""))}</p>}
      </CardContent></Card>
    </div>
  );
}

function MeasureAdder({ unit, onAdd }: { unit: string; onAdd: (m: Measure) => void }) {
  const [name, setName] = useState("");
  const [grams, setGrams] = useState<number | undefined>();
  return (
    <div className="flex items-end gap-1">
      <Input className="h-8 rounded-xl text-xs" placeholder="Ex.: fatia" value={name} onChange={(e) => setName(e.target.value)} />
      <div className="w-20"><NumberField label="" unit={unit} value={grams} onChange={setGrams} /></div>
      <Button size="sm" variant="outline" className="h-8 rounded-xl" disabled={!name.trim() || !grams} onClick={() => { onAdd({ name: name.trim(), grams: grams! }); setName(""); setGrams(undefined); }}>+</Button>
    </div>
  );
}
