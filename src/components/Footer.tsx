"use client";

import Link from "next/link";
import { enabledCategories } from "@/config/categories";
import { site } from "@/config/site";
import { useSiteSettings } from "@/lib/settings";
import { whatsappLink } from "@/lib/whatsapp";
import { trackWhatsappClick } from "@/lib/tracking";
import { Logo } from "./Logo";

export function Footer() {
  const s = useSiteSettings();
  const year = new Date().getFullYear();
  return (
    <footer className="site-footer">
      <div className="container">
        <div className="footer-grid">
          <div className="footer-brand">
            <Logo variant="reversed" height={46} />
            <p>
              Refurbished laptops and IT hardware from {site.locationShort}. Backed by {site.association.name},{" "}
              {site.association.location.split(",")[0]}.
            </p>
          </div>
          <div>
            <h2>Products</h2>
            <ul>
              {enabledCategories.map((c) => (
                <li key={c.id}><Link href={`/products/${c.id}`}>{c.name}</Link></li>
              ))}
            </ul>
          </div>
          <div>
            <h2>Company</h2>
            <ul>
              <li><Link href="/about">About Us</Link></li>
              <li><Link href="/contact">Contact</Link></li>
            </ul>
          </div>
          <div>
            <h2>Get in touch</h2>
            <ul>
              <li>
                <a href={whatsappLink(s.whatsappNumber, site.generalWhatsappMessage)} target="_blank" rel="noopener noreferrer" onClick={() => trackWhatsappClick("general")}>
                  WhatsApp
                </a>
              </li>
              {s.email && <li><a href={`mailto:${s.email}`}>{s.email}</a></li>}
              <li>{site.locationShort}</li>
            </ul>
          </div>
        </div>
        <svg className="footer-word" viewBox="0 0 1000 118" aria-hidden focusable="false">
          <text x="0" y="104" fontSize="128" textLength="1000" lengthAdjust="spacingAndGlyphs">G-CUBE INFOTECH</text>
        </svg>
        <div className="footer-bottom">
          <span>© {year} {site.name}. All rights reserved.</span>
          <span>Prices, availability and warranty are confirmed on WhatsApp.</span>
        </div>
      </div>
    </footer>
  );
}
