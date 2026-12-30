/**
 * Sanitização de HTML por lista de permissões. Usada ao salvar, colar e exibir documentos:
 * mantém só formatação básica e descarta scripts, estilos, eventos e links perigosos.
 */
const ALLOWED = new Set([
  "P", "BR", "B", "STRONG", "I", "EM", "U", "S", "UL", "OL", "LI", "H2", "H3", "H4", "BLOCKQUOTE", "HR",
  "TABLE", "THEAD", "TBODY", "TR", "TH", "TD", "A", "DIV", "SPAN",
]);
const DROP_WITH_CONTENT = new Set(["SCRIPT", "STYLE", "IFRAME", "OBJECT", "EMBED", "NOSCRIPT", "TEMPLATE", "SVG", "MATH", "HEAD", "TITLE", "META", "LINK"]);

function clean(node: Node, doc: Document): Node[] {
  if (node.nodeType === Node.TEXT_NODE) return [doc.createTextNode(node.textContent ?? "")];
  if (node.nodeType !== Node.ELEMENT_NODE) return [];
  const el = node as Element;
  const tag = el.tagName.toUpperCase();
  if (DROP_WITH_CONTENT.has(tag)) return [];
  const children = Array.from(el.childNodes).flatMap((c) => clean(c, doc));
  if (!ALLOWED.has(tag)) return children;
  const out = doc.createElement(tag === "DIV" ? "p" : tag.toLowerCase());
  if (tag === "A") {
    const href = el.getAttribute("href") ?? "";
    if (/^(https?:|mailto:|tel:)/i.test(href.trim())) {
      out.setAttribute("href", href.trim());
      out.setAttribute("target", "_blank");
      out.setAttribute("rel", "noopener noreferrer");
    }
  }
  if ((tag === "TD" || tag === "TH") && el.getAttribute("colspan")) out.setAttribute("colspan", String(Number(el.getAttribute("colspan")) || 1));
  children.forEach((c) => out.appendChild(c));
  return [out];
}

export function sanitizeHtml(html: string): string {
  if (!html) return "";
  const doc = new DOMParser().parseFromString(`<body>${html}</body>`, "text/html");
  const container = doc.createElement("div");
  Array.from(doc.body.childNodes).flatMap((c) => clean(c, doc)).forEach((c) => container.appendChild(c));
  return container.innerHTML;
}

/** Texto puro, para prévias em listas. */
export function htmlToText(html: string): string {
  if (!html) return "";
  const doc = new DOMParser().parseFromString(sanitizeHtml(html.replace(/<\/(p|li|h\d|tr)>/gi, "$& ").replace(/<br\s*\/?>/gi, " ")), "text/html");
  return (doc.body.textContent ?? "").replace(/\s+/g, " ").trim();
}

export const escapeHtml = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

/** Texto puro mantendo quebras de linha e marcadores de lista (para campos de texto simples). */
export function htmlToLines(html: string): string {
  const prepared = sanitizeHtml(html).replace(/<li>/gi, "<li>• ").replace(/<\/(p|li|h\d)>/gi, "$&\n").replace(/<br\s*\/?>/gi, "\n");
  const doc = new DOMParser().parseFromString(prepared, "text/html");
  return (doc.body.textContent ?? "").replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
}
