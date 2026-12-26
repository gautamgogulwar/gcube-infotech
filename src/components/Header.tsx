"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { enabledCategories } from "@/config/categories";
import { Logo } from "./Logo";
import { ThemeToggle } from "./ThemeToggle";
import { WhatsAppButton } from "./WhatsAppButton";

const links = [
  { href: "/", label: "Home" },
  ...enabledCategories.map((c) => ({ href: `/products/${c.id}`, label: c.name })),
  { href: "/about", label: "About Us" },
  { href: "/contact", label: "Contact" },
];

/** Desktop: logo, navigation, WhatsApp and theme. Phones: logo and theme only (navigation lives in the bottom dock). */
export function Header() {
  const pathname = usePathname();
  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname?.startsWith(href));

  return (
    <>
      <div className="scroll-progress" aria-hidden />
      <header className="site-header">
        <div className="container">
          <Logo height={42} />
          <nav id="main-nav" className="main-nav" aria-label="Main">
            {links.map((l) => (
              <Link key={l.href} href={l.href} aria-current={isActive(l.href) ? "page" : undefined}>
                {l.label}
              </Link>
            ))}
          </nav>
          <div className="header-cta">
            <WhatsAppButton className="btn btn--primary btn--sm">Enquire on WhatsApp</WhatsAppButton>
            <ThemeToggle />
          </div>
        </div>
      </header>
    </>
  );
}
