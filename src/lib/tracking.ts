"use client";

import { addDoc, collection, doc, increment, serverTimestamp, updateDoc } from "firebase/firestore";
import { getAnalyticsClient, getDb, firebaseConfigured } from "./firebase";
import type { Device, EnquiryType, Product } from "./types";
import { productName } from "./whatsapp";

export function detectDevice(): Device {
  if (typeof window === "undefined") return "desktop";
  const ua = navigator.userAgent;
  const w = Math.min(window.innerWidth, window.screen?.width || window.innerWidth);
  if (/iPad|Tablet/i.test(ua) || (/Android/i.test(ua) && !/Mobile/i.test(ua)) || (w >= 600 && w < 1024 && "ontouchstart" in window)) return "tablet";
  if (/Mobi|iPhone|Android/i.test(ua) || w < 600) return "mobile";
  return "desktop";
}

function isAdminBrowser() {
  // The admin's own browsing should not inflate customer statistics.
  try {
    return localStorage.getItem("gc-admin-device") === "1";
  } catch {
    return false;
  }
}

async function logEvent(
  type: "product_view" | "whatsapp_click",
  enquiryType: EnquiryType,
  product?: Product,
) {
  if (!firebaseConfigured || isAdminBrowser()) return;
  const db = getDb();
  const event = {
    type,
    enquiryType,
    device: detectDevice(),
    productId: product?.id ?? null,
    productName: product ? productName(product) : null,
    category: product?.category ?? null,
    createdAt: serverTimestamp(),
  };
  const writes: Promise<unknown>[] = [addDoc(collection(db, "events"), event)];
  if (product) {
    writes.push(
      updateDoc(doc(db, "productStats", product.id), {
        [type === "product_view" ? "views" : "enquiryClicks"]: increment(1),
        lastActivityAt: serverTimestamp(),
      }),
    );
  }
  await Promise.allSettled(writes);
}

/** Counts a product view at most once per browser session per product. */
export function trackProductView(product: Product) {
  try {
    const key = `gc-viewed-${product.id}`;
    if (sessionStorage.getItem(key)) return;
    sessionStorage.setItem(key, "1");
  } catch {
    /* private mode — still count */
  }
  void logEvent("product_view", "none", product);
  void getAnalyticsClient().then(async (a) => {
    if (!a) return;
    const { logEvent: ga } = await import("firebase/analytics");
    ga(a, "view_item", { items: [{ item_id: product.id, item_name: productName(product), item_brand: product.brand, item_category: product.category }] });
  });
}

/**
 * Records a WhatsApp enquiry-button CLICK. This cannot confirm a message was actually sent —
 * dashboards label it "enquiry clicks" accordingly.
 */
export function trackWhatsappClick(enquiryType: EnquiryType, product?: Product) {
  void logEvent("whatsapp_click", enquiryType, product);
  void getAnalyticsClient().then(async (a) => {
    if (!a) return;
    const { logEvent: ga } = await import("firebase/analytics");
    ga(a, "whatsapp_click", { enquiry_type: enquiryType, item_id: product?.id, item_name: product ? productName(product) : undefined });
  });
}
