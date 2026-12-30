import * as React from "react";
import { Clock } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Entende o que foi digitado e devolve "HH:mm" (24 h) ou null.
 * Ex.: "9" → 09:00, "930" → 09:30, "9:5" → 09:05, "21h" → 21:00, "7h30" → 07:30.
 */
export function normalizeTime(raw: string): string | null {
  const t = raw.trim().toLowerCase().replace(/\s+/g, "");
  if (!t) return null;
  let h: number, m: number;
  const sep = t.match(/^(\d{1,2})[:h.](\d{0,2})(min)?$/);
  if (sep) { h = Number(sep[1]); m = sep[2] ? Number(sep[2]) : 0; }
  else if (/^\d{1,4}$/.test(t)) {
    if (t.length <= 2) { h = Number(t); m = 0; }
    else { h = Number(t.slice(0, t.length - 2)); m = Number(t.slice(-2)); }
  } else return null;
  if (!(h >= 0 && h <= 23 && m >= 0 && m <= 59)) return null;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

/** Campo de horário em 24 h: digite "9", "930" ou "21h" e ao sair vira 09:00, 09:30, 21:00. */
export function TimeInput({ value, onChange, className, "aria-label": ariaLabel }: {
  value: string;
  onChange: (v: string) => void;
  className?: string;
  "aria-label"?: string;
}) {
  const [text, setText] = React.useState(value ?? "");
  React.useEffect(() => setText(value ?? ""), [value]);
  const commit = () => {
    if (!text.trim()) { onChange(""); return; }
    const v = normalizeTime(text);
    if (v) { setText(v); onChange(v); } else setText(value ?? "");
  };
  return (
    <div className={cn("relative flex h-9 w-24 items-center rounded-md border border-input bg-background text-sm focus-within:ring-2 focus-within:ring-ring", className)}>
      <Clock className="pointer-events-none ml-2.5 h-3.5 w-3.5 shrink-0 text-muted-foreground" />
      <input
        aria-label={ariaLabel ?? "Horário"} inputMode="numeric" placeholder="hh:mm" maxLength={5} autoComplete="off"
        className="h-full w-full min-w-0 bg-transparent px-2 tabular-nums outline-none placeholder:text-muted-foreground"
        value={text}
        onChange={(e) => setText(e.target.value.replace(/[^\d:hH.]/g, ""))}
        onBlur={commit}
        onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); (e.target as HTMLInputElement).blur(); } }}
      />
    </div>
  );
}
