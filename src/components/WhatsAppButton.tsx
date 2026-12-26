"use client";

import type { ReactNode } from "react";
import { site } from "@/config/site";
import { useSiteSettings } from "@/lib/settings";
import { trackWhatsappClick } from "@/lib/tracking";
import { productEnquiryMessage, similarEnquiryMessage, whatsappLink } from "@/lib/whatsapp";
import type { Product } from "@/lib/types";
import { IconWhatsApp } from "./Icons";

interface Props {
  product?: Product;
  /** "product" (default when product given), "similar" for sold items, "general" otherwise. */
  kind?: "product" | "similar" | "general";
  className?: string;
  children?: ReactNode;
  ariaLabel?: string;
}

/** A link that opens WhatsApp with a prefilled message and records the click first. */
export function WhatsAppButton({ product, kind, className = "btn btn--whatsapp", children, ariaLabel }: Props) {
  const { whatsappNumber } = useSiteSettings();
  const type = kind ?? (product ? "product" : "general");
  const message =
    type === "product" && product
      ? productEnquiryMessage(product)
      : type === "similar" && product
        ? similarEnquiryMessage(product)
        : site.generalWhatsappMessage;

  return (
    <a
      href={whatsappLink(whatsappNumber, message)}
      target="_blank"
      rel="noopener noreferrer"
      className={className}
      aria-label={ariaLabel}
      onClick={() => trackWhatsappClick(type, product)}
    >
      <IconWhatsApp />
      {children ?? "Chat on WhatsApp"}
    </a>
  );
}
