"use client";

import { collection, getDocs, query, where, doc, getDoc } from "firebase/firestore";
import { getDb } from "./firebase";
import type { Product } from "./types";

export function toProduct(id: string, data: Record<string, unknown>): Product {
  return {
    id,
    category: String(data.category ?? ""),
    brand: String(data.brand ?? ""),
    model: String(data.model ?? ""),
    specs: (data.specs as Product["specs"]) ?? {},
    condition: (data.condition as string) || undefined,
    warranty: (data.warranty as string) || undefined,
    showWarranty: Boolean(data.showWarranty),
    description: (data.description as string) || undefined,
    images: Array.isArray(data.images) ? (data.images as Product["images"]) : [],
    status: (data.status as Product["status"]) ?? "draft",
    availability: (data.availability as Product["availability"]) ?? "available",
    featured: Boolean(data.featured),
    createdAt: data.createdAt as Product["createdAt"],
    updatedAt: data.updatedAt as Product["updatedAt"],
    publishedAt: (data.publishedAt as Product["publishedAt"]) ?? null,
    soldAt: (data.soldAt as Product["soldAt"]) ?? null,
    removedAt: (data.removedAt as Product["removedAt"]) ?? null,
    sortOrder: typeof data.sortOrder === "number" ? data.sortOrder : undefined,
    featuredOrder: typeof data.featuredOrder === "number" ? data.featuredOrder : undefined,
  };
}

const ms = (t?: { toMillis?: () => number } | null) => (t && t.toMillis ? t.toMillis() : 0);

/**
 * Display order set by the admin (drag-and-drop). Products never arranged fall back to
 * "newest first": new products get sortOrder = -Date.now(), which places them at the top.
 */
export const orderValue = (p: Product) => p.sortOrder ?? -ms(p.createdAt);
export const featuredOrderValue = (p: Product) => p.featuredOrder ?? -ms(p.createdAt);

/** Featured laptops that are still available are pinned to the top of the catalogue. */
export const isPinnedFeatured = (p: Product) => Boolean(p.featured) && p.availability === "available";

/**
 * Public catalogue order:
 * 1. featured + available laptops, in the admin's Featured order;
 * 2. every other laptop (including sold and unfeatured ones), in the admin's drag-and-drop Display order.
 * Ties (e.g. a product just unfeatured) fall back to newest first.
 */
export function sortForCatalogue(a: Product, b: Product) {
  const pa = isPinnedFeatured(a), pb = isPinnedFeatured(b);
  if (pa !== pb) return pa ? -1 : 1;
  const byOrder = pa ? featuredOrderValue(a) - featuredOrderValue(b) : orderValue(a) - orderValue(b);
  return byOrder || ms(b.publishedAt ?? b.createdAt) - ms(a.publishedAt ?? a.createdAt);
}

/**
 * Loads every published product of a category. The catalogue is small (tens to a few hundred
 * items), so one query + in-browser search/filtering is the fastest, cheapest approach.
 */
export async function fetchPublishedProducts(category?: string): Promise<Product[]> {
  const constraints = [where("status", "==", "published")];
  if (category) constraints.push(where("category", "==", category));
  const snap = await getDocs(query(collection(getDb(), "products"), ...constraints));
  return snap.docs.map((d) => toProduct(d.id, d.data())).sort(sortForCatalogue);
}

/**
 * Products the admin marked as Featured (in their chosen order, any availability).
 * If none are featured yet, falls back to the newest available listings.
 */
let publishedOnce: Promise<Product[]> | null = null;
/** All published products, fetched once per page load (shared by the homepage hero and showcase). */
export function fetchPublishedProductsOnce(): Promise<Product[]> {
  publishedOnce ??= fetchPublishedProducts().catch((e) => {
    publishedOnce = null;
    throw e;
  });
  return publishedOnce;
}

export async function fetchFeaturedProducts(max = 8): Promise<{ items: Product[]; curated: boolean }> {
  const all = await fetchPublishedProductsOnce();
  const featured = all.filter((p) => p.featured).sort((a, b) => featuredOrderValue(a) - featuredOrderValue(b));
  if (featured.length) return { items: featured.slice(0, max), curated: true };
  return { items: all.filter((p) => p.availability === "available").slice(0, max), curated: false };
}

export async function fetchPublishedProduct(id: string): Promise<Product | null> {
  try {
    const snap = await getDoc(doc(getDb(), "products", id));
    if (!snap.exists()) return null;
    const p = toProduct(snap.id, snap.data());
    return p.status === "published" ? p : null;
  } catch {
    return null; // not published / not permitted
  }
}
