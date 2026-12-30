import { useEffect, useState } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

/** Campo numérico que aceita vírgula ou ponto e devolve undefined quando vazio. */
export function NumberField({
  label, value, onChange, unit, highlight, id,
}: {
  label: string;
  value: number | undefined;
  onChange: (v: number | undefined) => void;
  unit?: string;
  highlight?: boolean;
  id?: string;
}) {
  const [text, setText] = useState(value === undefined ? "" : String(value).replace(".", ","));

  useEffect(() => {
    const parsed = text === "" ? undefined : Number(text.replace(",", "."));
    if (parsed !== value) setText(value === undefined ? "" : String(value).replace(".", ","));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  return (
    <div className="space-y-1">
      <Label htmlFor={id} className={cn("text-xs", highlight && "text-primary font-semibold")}>
        {label}{unit ? ` (${unit})` : ""}{highlight ? " *" : ""}
      </Label>
      <Input
        id={id}
        inputMode="decimal"
        className={cn("h-9 rounded-xl", highlight && "border-primary/60")}
        value={text}
        onChange={(e) => {
          const t = e.target.value.replace(/[^\d.,-]/g, "");
          setText(t);
          if (t === "") return onChange(undefined);
          const n = Number(t.replace(",", "."));
          if (Number.isFinite(n)) onChange(n);
        }}
      />
    </div>
  );
}
