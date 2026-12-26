import { getCategory, formatGb } from "@/config/categories";
import type { Product } from "./types";

const norm = (s: string) =>
  s
    .toLowerCase()
    .replace(/(\d)\s+(gb|tb|th|gen)\b/g, "$1$2") // "8 gb" → "8gb"
    .replace(/[^\p{L}\p{N}.+"]+/gu, " ")
    .trim();

/** Text a product can be found by: brand, model and every spec, in several spellings. */
export function searchText(p: Product) {
  const cat = getCategory(p.category);
  const parts: string[] = [p.brand, p.model, p.condition ?? "", cat.name];
  for (const f of cat.fields) {
    const v = p.specs[f.key];
    if (v === undefined || v === "") continue;
    parts.push(String(v));
    if (f.format) parts.push(f.format(v));
  }
  if (p.specs.ramGb) parts.push(`${p.specs.ramGb}gb ram`);
  if (p.specs.storageGb) parts.push(formatGb(p.specs.storageGb).replace(" ", ""));
  if (p.specs.processorFamily) {
    // "Intel Core i5" → also match "i5", "core i5"
    parts.push(String(p.specs.processorFamily).replace(/^(Intel|AMD|Apple)\s+/i, ""));
  }
  return norm(parts.join(" "));
}

export function matches(p: Product & { _search?: string }, q: string) {
  const tokens = norm(q).split(" ").filter(Boolean);
  if (!tokens.length) return true;
  const hay = p._search ?? searchText(p);
  return tokens.every((t) => hay.includes(t));
}
