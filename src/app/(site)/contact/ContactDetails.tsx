"use client";

import { useState } from "react";
import { site } from "@/config/site";
import { useSiteSettings } from "@/lib/settings";
import { WhatsAppButton } from "@/components/WhatsAppButton";
import { IconBuilding, IconCheck, IconClock, IconCopy, IconMail, IconPhone, IconPin, IconWhatsApp } from "@/components/Icons";

function formatNumber(n: string) {
  const d = n.replace(/\D/g, "");
  if (d.length === 12 && d.startsWith("91")) return `+91 ${d.slice(2, 7)} ${d.slice(7)}`;
  return d ? `+${d}` : "";
}

function CopyButton({ text }: { text: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      className="copy-btn"
      onClick={() => {
        navigator.clipboard?.writeText(text).then(() => {
          setDone(true);
          setTimeout(() => setDone(false), 1800);
        });
      }}
      aria-label={done ? "Email address copied" : `Copy ${text}`}
      aria-live="polite"
    >
      {done ? <><IconCheck style={{ width: 14, height: 14 }} /> Copied</> : <><IconCopy style={{ width: 14, height: 14 }} /> Copy</>}
    </button>
  );
}

export function ContactDetails() {
  const s = useSiteSettings();
  return (
    <div className="contact-grid">
      <div className="contact-card" data-reveal>
        <div>
          <ul className="contact-list">
            <li>
              <span className="icon"><IconWhatsApp /></span>
              <div>
                <strong>WhatsApp Business</strong>
                {s.whatsappNumber ? <span>{formatNumber(s.whatsappNumber)}</span> : <span>Tap the button to chat</span>}
              </div>
            </li>
            {s.phone && (
              <li>
                <span className="icon"><IconPhone /></span>
                <div><strong>Phone</strong><a href={`tel:${s.phone.replace(/[^\d+]/g, "")}`}>{s.phone}</a></div>
              </li>
            )}
            {s.email && (
              <li className="has-action">
                <span className="icon"><IconMail /></span>
                <div>
                  <strong>Email</strong>
                  <a href={`mailto:${s.email}?subject=${encodeURIComponent("Enquiry — G-Cube Infotech")}`}>{s.email}</a>
                </div>
                <CopyButton text={s.email} />
              </li>
            )}
            <li>
              <span className="icon"><IconPin /></span>
              <div><strong>Location</strong><span>{s.address || site.location}</span></div>
            </li>
            {s.businessHours && (
              <li>
                <span className="icon"><IconClock /></span>
                <div><strong>Hours</strong><span>{s.businessHours}</span></div>
              </li>
            )}
            <li>
              <span className="icon"><IconBuilding /></span>
              <div><strong>Backed by</strong><span>{site.association.name}, {site.association.location}</span></div>
            </li>
          </ul>
        </div>
      </div>
      <div className="promo" data-reveal style={{ gridTemplateColumns: "1fr", "--i": 1 } as React.CSSProperties}>
        <div>
          <h2>General enquiries</h2>
          <p>
            Message us on WhatsApp with whatever you&apos;d like to know. To ask about a specific laptop, open it in the
            catalogue and tap <em>Enquire on WhatsApp</em>. Its details are added to your message automatically.
          </p>
        </div>
        <div className="actions">
          <WhatsAppButton className="btn btn--signal">Chat on WhatsApp</WhatsAppButton>
          {s.email && <a className="btn btn--ghost-light" href={`mailto:${s.email}`}><IconMail /> Email us</a>}
        </div>
      </div>
    </div>
  );
}
