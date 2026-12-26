"use client";

import { useEffect, useState } from "react";
import { doc, getDoc } from "firebase/firestore";
import { getDb, firebaseConfigured } from "./firebase";
import { site } from "@/config/site";
import type { SiteSettings } from "./types";

const defaults: SiteSettings = { whatsappNumber: site.defaultWhatsappNumber, email: site.defaultEmail || undefined };

let cache: SiteSettings | null = null;
let inflight: Promise<SiteSettings> | null = null;

export function loadSettings(): Promise<SiteSettings> {
  if (cache) return Promise.resolve(cache);
  if (!firebaseConfigured) return Promise.resolve(defaults);
  if (!inflight) {
    inflight = getDoc(doc(getDb(), "settings", "public"))
      .then((snap) => {
        const d = snap.exists() ? (snap.data() as Partial<SiteSettings>) : {};
        cache = {
          ...defaults,
          ...Object.fromEntries(Object.entries(d).filter(([, v]) => v !== "" && v != null)),
        } as SiteSettings;
        return cache;
      })
      .catch(() => defaults);
  }
  return inflight;
}

export function clearSettingsCache() {
  cache = null;
  inflight = null;
}

/** Public contact settings (WhatsApp number etc.), editable by the admin without a redeploy. */
export function useSiteSettings(): SiteSettings {
  const [settings, setSettings] = useState<SiteSettings>(cache ?? defaults);
  useEffect(() => {
    let alive = true;
    loadSettings().then((s) => alive && setSettings(s));
    return () => {
      alive = false;
    };
  }, []);
  return settings;
}
