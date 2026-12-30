import * as React from "react";
import { CalendarDays } from "lucide-react";
import { format, isValid, parse } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";

/** "2026-12-30" → "30/12/2026" */
export function isoToBr(iso: string | null | undefined): string {
  const m = iso?.match(/^(\d{4})-(\d{2})-(\d{2})/);
  return m ? `${m[3]}/${m[2]}/${m[1]}` : "";
}

/** "30/12/2026" → "2026-12-30" (ou null se não for uma data real) */
export function brToIso(br: string): string | null {
  if (!/^\d{2}\/\d{2}\/\d{4}$/.test(br)) return null;
  const d = parse(br, "dd/MM/yyyy", new Date());
  return isValid(d) && d.getFullYear() >= 1900 && d.getFullYear() <= 2100 ? format(d, "yyyy-MM-dd") : null;
}

/** Máscara: só dígitos, com barras em dd/mm/aaaa. */
export function maskBr(raw: string): string {
  const d = raw.replace(/\D/g, "").slice(0, 8);
  return [d.slice(0, 2), d.slice(2, 4), d.slice(4, 8)].filter(Boolean).join("/");
}

type ChangeEvent = { target: { value: string; name?: string } };

export interface DateInputProps {
  /** Data no formato do banco (aaaa-mm-dd) ou "" */
  value?: string | null;
  /** Recebe um objeto parecido com o evento do input: e.target.value em aaaa-mm-dd ("" quando apagado) */
  onChange?: (e: ChangeEvent) => void;
  onBlur?: () => void;
  name?: string;
  id?: string;
  className?: string;
  disabled?: boolean;
  required?: boolean;
}

/** Campo de data sempre em dd/mm/aaaa (o campo nativo segue o idioma do navegador), com calendário. */
export const DateInput = React.forwardRef<HTMLInputElement, DateInputProps>(function DateInput(
  { value, onChange, onBlur, name, id, className, disabled, required }, ref,
) {
  const [text, setText] = React.useState(isoToBr(value));
  const [open, setOpen] = React.useState(false);

  // Acompanha mudanças vindas de fora (ex.: carregar o registro)
  React.useEffect(() => {
    if ((brToIso(text) ?? "") !== (value ?? "")) setText(isoToBr(value));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  const emit = (iso: string) => onChange?.({ target: { value: iso, name } });
  const selected = value ? parse(value, "yyyy-MM-dd", new Date()) : undefined;
  const invalid = text.length === 10 && !brToIso(text);

  return (
    <div className={cn("relative flex h-10 w-full items-center rounded-md border border-input bg-background text-sm ring-offset-background focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2", invalid && "border-destructive", disabled && "opacity-50", className)}>
      <input
        ref={ref} id={id} name={name} disabled={disabled} required={required}
        inputMode="numeric" placeholder="dd/mm/aaaa" autoComplete="off" aria-invalid={invalid || undefined}
        className="h-full min-w-0 flex-1 bg-transparent px-3 outline-none placeholder:text-muted-foreground"
        value={text}
        onChange={(e) => {
          const t = maskBr(e.target.value);
          setText(t);
          if (t === "") emit("");
          else { const iso = brToIso(t); if (iso) emit(iso); }
        }}
        onBlur={() => { if (text && !brToIso(text)) setText(isoToBr(value)); onBlur?.(); }}
      />
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <button type="button" disabled={disabled} aria-label="Abrir calendário" className="mr-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground">
            <CalendarDays className="h-4 w-4" />
          </button>
        </PopoverTrigger>
        <PopoverContent className="w-auto p-0" align="end">
          <Calendar
            mode="single" locale={ptBR} selected={selected && isValid(selected) ? selected : undefined}
            defaultMonth={selected && isValid(selected) ? selected : undefined}
            onSelect={(d) => { if (d) { const iso = format(d, "yyyy-MM-dd"); setText(isoToBr(iso)); emit(iso); } setOpen(false); }}
            initialFocus
          />
        </PopoverContent>
      </Popover>
    </div>
  );
});
