const UNITS = ["zero", "um", "dois", "três", "quatro", "cinco", "seis", "sete", "oito", "nove", "dez", "onze", "doze", "treze", "quatorze", "quinze", "dezesseis", "dezessete", "dezoito", "dezenove"];
const TENS = ["", "", "vinte", "trinta", "quarenta", "cinquenta", "sessenta", "setenta", "oitenta", "noventa"];
const HUNDREDS = ["", "cento", "duzentos", "trezentos", "quatrocentos", "quinhentos", "seiscentos", "setecentos", "oitocentos", "novecentos"];
const SCALE_ONE = ["", "mil", "milhão", "bilhão", "trilhão"];
const SCALE_MANY = ["", "mil", "milhões", "bilhões", "trilhões"];

/** 0 a 999 por extenso. */
function belowThousand(n: number): string {
  if (n === 100) return "cem";
  const parts: string[] = [];
  const h = Math.floor(n / 100);
  const rest = n % 100;
  if (h) parts.push(HUNDREDS[h]);
  if (rest) {
    if (rest < 20) parts.push(UNITS[rest]);
    else parts.push(TENS[Math.floor(rest / 10)] + (rest % 10 ? ` e ${UNITS[rest % 10]}` : ""));
  }
  return parts.join(" e ");
}

/** Inteiro não negativo por extenso, em português do Brasil. */
export function integerToWords(n: number): string {
  if (n === 0) return "zero";
  const groups: number[] = [];
  for (let v = n; v > 0; v = Math.floor(v / 1000)) groups.push(v % 1000);
  const parts: { text: string; value: number }[] = [];
  for (let i = groups.length - 1; i >= 0; i--) {
    const g = groups[i];
    if (!g) continue;
    let text: string;
    if (i === 0) text = belowThousand(g);
    else if (i === 1) text = g === 1 ? "mil" : `${belowThousand(g)} mil`;
    else text = `${belowThousand(g)} ${g === 1 ? SCALE_ONE[i] : SCALE_MANY[i]}`;
    parts.push({ text, value: g });
  }
  // "mil e duzentos", "mil duzentos e trinta": o "e" só entra antes de um grupo redondo ou menor que cem.
  return parts.reduce((acc, p, k) => {
    if (k === 0) return p.text;
    const round = p.value < 100 || p.value % 100 === 0;
    return `${acc}${round ? " e " : " "}${p.text}`;
  }, "");
}

/** Valor em reais por extenso: 1234,56 → "mil duzentos e trinta e quatro reais e cinquenta e seis centavos". */
export function currencyToWords(value: number): string {
  const totalCents = Math.round(Math.abs(value) * 100);
  const reais = Math.floor(totalCents / 100);
  const cents = totalCents % 100;
  const parts: string[] = [];
  if (reais > 0 || cents === 0) {
    const exactMillions = reais >= 1_000_000 && reais % 1_000_000 === 0;
    parts.push(`${integerToWords(reais)}${exactMillions ? " de" : ""} ${reais === 1 ? "real" : "reais"}`);
  }
  if (cents > 0) parts.push(`${integerToWords(cents)} ${cents === 1 ? "centavo" : "centavos"}`);
  return parts.join(" e ");
}

export const formatBRL = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
