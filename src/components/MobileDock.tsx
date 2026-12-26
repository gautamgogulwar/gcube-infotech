"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { enabledCategories } from "@/config/categories";
import { useSiteSettings } from "@/lib/settings";
import { site } from "@/config/site";
import { trackWhatsappClick } from "@/lib/tracking";
import { whatsappLink } from "@/lib/whatsapp";
import { IconHome, IconInfo, IconLaptop, IconMail, IconWhatsApp } from "./Icons";

/** Phone/tablet navigation: a thumb-reachable bottom bar with WhatsApp in the middle. Hidden on desktop. */
export function MobileDock() {
  const pathname = usePathname() ?? "/";
  const { whatsappNumber } = useSiteSettings();
  const laptops = `/products/${enabledCategories[0].id}`;
  const is = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href)) ? "page" : undefined;
  return (
    <nav className="dock" aria-label="Quick navigation">
      <Link href="/" aria-current={is("/")}><IconHome />Home</Link>
      <Link href={laptops} aria-current={is("/products")}><IconLaptop />Laptops</Link>
      <a
        className="dock__wa"
        href={whatsappLink(whatsappNumber, site.generalWhatsappMessage)}
        target="_blank"
        rel="noopener noreferrer"
        onClick={() => trackWhatsappClick("general")}
      >
        <span className="dock__bubble"><IconWhatsApp /></span>WhatsApp
      </a>
      <Link href="/about" aria-current={is("/about")}><IconInfo />About</Link>
      <Link href="/contact" aria-current={is("/contact")}><IconMail />Contact</Link>
    </nav>
  );
}
