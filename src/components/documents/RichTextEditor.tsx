import { forwardRef, useEffect, useImperativeHandle, useRef } from "react";
import { Bold, Heading3, Italic, List, ListOrdered, Minus, RemoveFormatting, Underline } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { sanitizeHtml } from "@/lib/documents/sanitize";

export interface RichTextEditorHandle {
  /** Insere HTML na posição do cursor; sem cursor no editor, acrescenta ao fim. */
  insertHtml: (html: string) => void;
  focus: () => void;
}

const TOOLS = [
  { cmd: "bold", icon: Bold, label: "Negrito" },
  { cmd: "italic", icon: Italic, label: "Itálico" },
  { cmd: "underline", icon: Underline, label: "Sublinhado" },
  { cmd: "formatBlock", arg: "h3", icon: Heading3, label: "Título" },
  { cmd: "insertUnorderedList", icon: List, label: "Lista" },
  { cmd: "insertOrderedList", icon: ListOrdered, label: "Lista numerada" },
  { cmd: "insertHorizontalRule", icon: Minus, label: "Linha" },
  { cmd: "removeFormat", icon: RemoveFormatting, label: "Limpar formatação" },
] as const;

/** Editor de texto simples (negrito, títulos, listas). O HTML é sanitizado ao colar e ao emitir. */
export const RichTextEditor = forwardRef<RichTextEditorHandle, {
  value: string;
  onChange: (html: string) => void;
  placeholder?: string;
  className?: string;
}>(function RichTextEditor({ value, onChange, placeholder, className }, ref) {
  const el = useRef<HTMLDivElement>(null);
  const last = useRef<string>("");

  // Só reescreve o conteúdo quando o valor muda por fora (ex.: modelo aplicado), para não perder o cursor.
  useEffect(() => {
    if (el.current && value !== last.current) {
      // Sanitiza sempre: o conteúdo vem do banco e pode ter sido gravado por fora do app
      el.current.innerHTML = sanitizeHtml(value);
      last.current = value;
    }
  }, [value]);

  const emit = () => {
    if (!el.current) return;
    const html = el.current.innerHTML === "<br>" ? "" : el.current.innerHTML;
    last.current = html;
    onChange(html);
  };

  const exec = (cmd: string, arg?: string) => {
    el.current?.focus();
    document.execCommand(cmd, false, arg);
    emit();
  };

  useImperativeHandle(ref, () => ({
    focus: () => el.current?.focus(),
    insertHtml: (html: string) => {
      const node = el.current;
      if (!node) return;
      const sel = window.getSelection();
      const inside = sel && sel.rangeCount > 0 && node.contains(sel.getRangeAt(0).commonAncestorContainer);
      if (inside) {
        document.execCommand("insertHTML", false, sanitizeHtml(html));
      } else {
        node.innerHTML += sanitizeHtml(html);
      }
      emit();
    },
  }));

  return (
    <div className={cn("rounded-xl border bg-background", className)}>
      <div className="flex flex-wrap gap-0.5 border-b p-1 print:hidden">
        {TOOLS.map((t) => (
          <Button
            key={t.label}
            type="button"
            size="icon"
            variant="ghost"
            className="h-8 w-8"
            title={t.label}
            aria-label={t.label}
            onMouseDown={(e) => { e.preventDefault(); exec(t.cmd, "arg" in t ? t.arg : undefined); }}
          >
            <t.icon className="h-4 w-4" />
          </Button>
        ))}
      </div>
      <div
        ref={el}
        role="textbox"
        aria-multiline="true"
        contentEditable
        suppressContentEditableWarning
        data-placeholder={placeholder}
        className="doc-content min-h-[320px] px-4 py-3 text-sm outline-none empty:before:text-muted-foreground empty:before:content-[attr(data-placeholder)]"
        onInput={emit}
        onBlur={emit}
        onPaste={(e) => {
          e.preventDefault();
          const html = e.clipboardData.getData("text/html");
          const text = e.clipboardData.getData("text/plain");
          const safe = html ? sanitizeHtml(html) : text.split(/\r?\n/).map((l) => l.replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c]!)).join("<br>");
          document.execCommand("insertHTML", false, safe);
          emit();
        }}
      />
    </div>
  );
});
