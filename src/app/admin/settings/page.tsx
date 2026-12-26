"use client";

import { useEffect, useState } from "react";
import { clearSettingsCache, loadSettings } from "@/lib/settings";
import { saveSettings } from "@/lib/admin";
import { whatsappLink } from "@/lib/whatsapp";
import { site } from "@/config/site";
import type { SiteSettings } from "@/lib/types";

export default function Settings() {
  const [s, setS] = useState<SiteSettings | null>(null);
  const [msg, setMsg] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    clearSettingsCache();
    loadSettings().then(setS);
  }, []);

  if (!s) return <div className="center-screen"><div className="spinner" /></div>;

  const digits = s.whatsappNumber.replace(/\D/g, "");
  const valid = /^[0-9]{8,15}$/.test(digits);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!s) return;
    if (!valid) return setMsg({ type: "error", text: "Enter the WhatsApp number with country code, digits only (e.g. 919876543210)." });
    if (s.email && !/^\S+@\S+\.\S+$/.test(s.email)) return setMsg({ type: "error", text: "Email address looks invalid." });
    setSaving(true);
    try {
      await saveSettings({ ...s, whatsappNumber: digits });
      clearSettingsCache();
      setMsg({ type: "success", text: "Saved. The website uses the new details immediately." });
    } catch (err) {
      setMsg({ type: "error", text: (err as Error).message });
    } finally {
      setSaving(false);
    }
  }

  const f = (k: keyof SiteSettings) => ({
    value: (s[k] as string) ?? "",
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => setS({ ...s, [k]: e.target.value }),
  });

  return (
    <>
      <div className="admin-head"><h1>Settings</h1></div>
      <form className="panel" onSubmit={submit} style={{ maxWidth: 720 }}>
        <div className="panel__head"><h2>Contact details shown on the website</h2></div>
        <div className="panel__body form-grid">
          {msg && <div className={`alert alert--${msg.type} span-2`} role="status">{msg.text}</div>}
          <div className={`field span-2${s.whatsappNumber && !valid ? " has-error" : ""}`}>
            <label htmlFor="wa">WhatsApp Business number<span className="req">*</span></label>
            <input id="wa" type="tel" inputMode="numeric" placeholder="919876543210" {...f("whatsappNumber")} />
            <span className="help">
              Country code + number, no spaces or “+”. All WhatsApp buttons on the site use this number.{" "}
              {valid && <a href={whatsappLink(digits, site.generalWhatsappMessage)} target="_blank" rel="noopener noreferrer">Test link</a>}
            </span>
          </div>
          <div className="field">
            <label htmlFor="phone">Phone (optional)</label>
            <input id="phone" type="tel" placeholder="+91 98765 43210" {...f("phone")} maxLength={40} />
          </div>
          <div className="field">
            <label htmlFor="email">Email (optional)</label>
            <input id="email" type="email" {...f("email")} maxLength={120} />
          </div>
          <div className="field span-2">
            <label htmlFor="hours">Business hours (optional)</label>
            <input id="hours" type="text" placeholder="Mon–Sat, 10:00 am – 7:00 pm" {...f("businessHours")} maxLength={200} />
          </div>
          <div className="field span-2">
            <label htmlFor="address">Address / location (optional)</label>
            <input id="address" type="text" placeholder={site.location} {...f("address")} maxLength={300} />
            <span className="help">Leave blank to show “{site.location}”.</span>
          </div>
        </div>
        <div className="sticky-actions">
          <button className="btn btn--primary" disabled={saving}>{saving ? "Saving…" : "Save settings"}</button>
        </div>
      </form>
    </>
  );
}
