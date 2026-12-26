import { getCategory } from "@/config/categories";
import { site } from "@/config/site";
import type { Product } from "./types";

export function whatsappLink(number: string, message: string) {
  const digits = (number || "").replace(/\D/g, "");
  const text = encodeURIComponent(message);
  return digits ? `https://wa.me/${digits}?text=${text}` : `https://wa.me/?text=${text}`;
}

export function productName(p: Pick<Product, "brand" | "model">) {
  return `${p.brand} ${p.model}`.trim();
}

/** Prefilled message for a product-specific enquiry. */
export function productEnquiryMessage(p: Product) {
  const cat = getCategory(p.category);
  const lines = cat.whatsappFields
    .map((f) => [f.label, f.value(p)] as const)
    .filter(([, v]) => v)
    .map(([l, v]) => `• ${l}: ${v}`);
  return [
    `Hi ${site.name}! I'm interested in the following ${cat.singular.toLowerCase()}:`,
    ...lines,
    `• Ref: ${p.id.slice(0, 8).toUpperCase()}`,
    "Please share its price, availability and further details.",
  ].join("\n");
}

/** Message for a sold product — asks for similar stock instead of a purchase enquiry. */
export function similarEnquiryMessage(p: Product) {
  return `Hi ${site.name}! I saw the ${productName(p)} on your website is sold. Do you have any similar laptops available?`;
}
