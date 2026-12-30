import { Check, Palette } from "lucide-react";
import { cn } from "@/lib/utils";
import { useTheme } from "@/contexts/ThemeContext";
import { THEMES } from "@/lib/themes";

export default function Appearance() {
  const { theme, setTheme, saving } = useTheme();

  return (
    <div className="space-y-8 page-enter">
      <header>
        <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-border/60 bg-card px-3 py-1">
          <Palette className="h-3.5 w-3.5 text-primary" />
          <span className="type-label !text-[10px] !text-foreground/70">Aparência</span>
        </div>
        <h1 className="type-page-title">Paleta de cores</h1>
        <p className="type-page-subtitle mt-2 max-w-xl">
          Escolha o tema da plataforma. A mudança é imediata e fica salva na sua conta.
          {saving && <span className="ml-1 text-primary">Salvando…</span>}
        </p>
      </header>

      <div className="grid gap-4 stagger sm:grid-cols-2">
        {THEMES.map((t) => {
          const active = t.id === theme;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTheme(t.id)}
              aria-pressed={active}
              className={cn(
                "card-soft interactive-card press focus-ring group overflow-hidden p-0 text-left",
                active && "border-primary/50 ring-1 ring-primary/30",
              )}
            >
              {/* Mini prévia */}
              <div
                className="relative flex h-28 items-stretch gap-2 p-3"
                style={{ background: t.swatches[0] }}
              >
                <div
                  className="w-10 rounded-lg"
                  style={{ background: t.swatches[2], opacity: 0.9 }}
                />
                <div className="flex flex-1 flex-col gap-2">
                  <div className="flex-1 rounded-lg shadow-sm" style={{ background: t.swatches[1] }} />
                  <div className="flex flex-wrap gap-2">
                    <div className="h-5 flex-1 rounded-md" style={{ background: t.swatches[2] }} />
                    <div className="h-5 w-10 rounded-md" style={{ background: t.swatches[3] }} />
                  </div>
                </div>
                {active && (
                  <span className="absolute right-3 top-3 flex h-6 w-6 items-center justify-center rounded-full bg-primary text-primary-foreground shadow">
                    <Check className="h-3.5 w-3.5" />
                  </span>
                )}
              </div>

              <div className="border-t border-border/40 p-4">
                <div className="flex items-center justify-between gap-3">
                  <h2 className="type-card-title">{t.name}</h2>
                  <div className="flex gap-1">
                    {t.swatches.map((c, i) => (
                      <span
                        key={i}
                        className="h-3.5 w-3.5 rounded-full ring-1 ring-inset ring-foreground/10"
                        style={{ background: c }}
                      />
                    ))}
                  </div>
                </div>
                <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{t.description}</p>
                <p className="mt-3 type-label">{active ? "Tema ativo" : "Aplicar tema"}</p>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
