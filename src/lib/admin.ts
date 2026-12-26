"use client";

import {
  collection, deleteDoc, doc, getCountFromServer, getDoc, getDocs, limit, orderBy,
  deleteField, query, serverTimestamp, setDoc, where, writeBatch, Timestamp, type WriteBatch,
} from "firebase/firestore";
import { deleteObject, getDownloadURL, ref, uploadBytesResumable } from "firebase/storage";
import { signInWithEmailAndPassword, signOut } from "firebase/auth";
import { getAuthClient, getDb, getStorageClient } from "./firebase";
import { resizeImage } from "./images";
import { toProduct } from "./products";
import type {
  ActivityEvent, Availability, HistoryAction, HistoryEntry, Product, ProductImage, ProductStats, PublicationStatus, SiteSettings,
} from "./types";

// ---------- auth ----------

export async function adminSignIn(email: string, password: string) {
  const cred = await signInWithEmailAndPassword(getAuthClient(), email, password);
  const ok = await isAdmin(cred.user.uid);
  if (!ok) {
    await signOut(getAuthClient());
    throw new Error("This account is not authorised to access the admin panel.");
  }
  markAdminDevice();
  return cred.user;
}

export async function isAdmin(uid: string) {
  try {
    const snap = await getDoc(doc(getDb(), "admins", uid));
    return snap.exists();
  } catch {
    return false;
  }
}

export function adminSignOut() {
  return signOut(getAuthClient());
}

/** Excludes this browser from visitor statistics. */
export function markAdminDevice() {
  try {
    localStorage.setItem("gc-admin-device", "1");
  } catch {
    /* ignore */
  }
}

// ---------- products ----------

export function newProductId() {
  return doc(collection(getDb(), "products")).id;
}

export async function fetchAllProducts(): Promise<Product[]> {
  const snap = await getDocs(collection(getDb(), "products"));
  return snap.docs.map((d) => toProduct(d.id, d.data()));
}

export async function fetchProduct(id: string): Promise<Product | null> {
  const snap = await getDoc(doc(getDb(), "products", id));
  return snap.exists() ? toProduct(snap.id, snap.data()) : null;
}

export interface PrivateInfo {
  purchasePrice?: string;
  targetPrice?: string;
  notes?: string;
}

export async function fetchPrivateInfo(id: string): Promise<PrivateInfo> {
  const snap = await getDoc(doc(getDb(), "products", id, "private", "internal"));
  if (!snap.exists()) return {};
  const { purchasePrice, targetPrice, notes } = snap.data() as PrivateInfo;
  // drop missing fields: Firestore rejects `undefined` values when this object is saved back
  return Object.fromEntries(
    Object.entries({ purchasePrice, targetPrice, notes }).filter(([, v]) => v !== undefined && v !== null),
  ) as PrivateInfo;
}

// ---------- activity history (admin-only) ----------

function actor() {
  return getAuthClient().currentUser?.email ?? null;
}

function addHistory(batch: WriteBatch, productId: string, action: HistoryAction, details?: string) {
  batch.set(doc(collection(getDb(), "products", productId, "history")), {
    action,
    at: serverTimestamp(),
    by: actor(),
    details: details ?? null,
  });
}

export async function fetchHistory(productId: string, max = 100): Promise<HistoryEntry[]> {
  const snap = await getDocs(
    query(collection(getDb(), "products", productId, "history"), orderBy("at", "desc"), limit(max)),
  );
  return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<HistoryEntry, "id">) }));
}

// ---------- featured limit ----------

/** The most laptops that can be Featured at once. Also enforced by the Firestore rules. */
export const MAX_FEATURED = 15;
export const FEATURED_LIMIT_MESSAGE = `You can feature up to ${MAX_FEATURED} laptops at a time. Unfeature one first, then try again.`;

const featuredIndexRef = () => doc(getDb(), "meta", "featured");

/** Product IDs currently in the featured index (the list the 15-limit is enforced on). */
export async function fetchFeaturedIndex(): Promise<string[]> {
  const snap = await getDoc(featuredIndexRef());
  return snap.exists() ? Object.keys((snap.data().ids as Record<string, boolean>) ?? {}) : [];
}

/** Adds the index change to a batch. Must accompany every change of a product's `featured` flag. */
function indexFeatured(batch: WriteBatch, id: string, on: boolean) {
  batch.set(featuredIndexRef(), { ids: { [id]: on ? true : deleteField() }, changed: id, updatedAt: serverTimestamp() }, { merge: true });
}

async function assertRoomToFeature(id: string) {
  const ids = await fetchFeaturedIndex();
  if (!ids.includes(id) && ids.length >= MAX_FEATURED) throw new Error(FEATURED_LIMIT_MESSAGE);
}

/** Turns the rules' refusal into the friendly limit message when that is the likely cause. */
async function commitFeatured(batch: WriteBatch, turningOn: boolean) {
  try {
    await batch.commit();
  } catch (e) {
    if (turningOn && (e as { code?: string }).code === "permission-denied") throw new Error(FEATURED_LIMIT_MESSAGE);
    throw e;
  }
}

/**
 * Brings the featured index in line with the products (for laptops featured before the limit existed).
 * Returns the IDs that could not be added because the limit was already reached.
 */
export async function syncFeaturedIndex(products: Product[]): Promise<string[]> {
  const indexed = new Set(await fetchFeaturedIndex());
  const featured = products.filter((p) => p.featured);
  const overflow: string[] = [];
  for (const p of featured) {
    if (indexed.has(p.id)) continue;
    if (indexed.size >= MAX_FEATURED) { overflow.push(p.id); continue; }
    const b = writeBatch(getDb());
    indexFeatured(b, p.id, true);
    await b.commit();
    indexed.add(p.id);
  }
  const featuredIds = new Set(featured.map((p) => p.id));
  for (const id of indexed) {
    if (featuredIds.has(id)) continue;
    const b = writeBatch(getDb());
    indexFeatured(b, id, false);
    await b.commit().catch(() => {});
  }
  return overflow;
}

// ---------- saving ----------

export type ProductInput = Omit<
  Product,
  "id" | "createdAt" | "updatedAt" | "publishedAt" | "soldAt" | "removedAt" | "sortOrder" | "featuredOrder"
>;

const LABELS: Record<string, string> = {
  brand: "Brand", model: "Model", condition: "Condition", warranty: "Warranty", showWarranty: "Warranty visibility",
  description: "Description", images: "Images", category: "Category",
};

function changedFields(before: Product, after: ProductInput, specLabels: Record<string, string>) {
  const out: string[] = [];
  for (const k of Object.keys(LABELS)) {
    const a = JSON.stringify((before as unknown as Record<string, unknown>)[k] ?? "");
    const b = JSON.stringify((after as unknown as Record<string, unknown>)[k] ?? "");
    if (a !== b) out.push(LABELS[k]);
  }
  const keys = new Set([...Object.keys(before.specs), ...Object.keys(after.specs)]);
  for (const k of keys) if (String(before.specs[k] ?? "") !== String(after.specs[k] ?? "")) out.push(specLabels[k] ?? k);
  return out;
}

export async function saveProduct(
  id: string,
  input: ProductInput,
  privateInfo: PrivateInfo,
  existing: Product | null,
  specLabels: Record<string, string> = {},
) {
  const db = getDb();
  const now = serverTimestamp();
  const data: Record<string, unknown> = {
    ...input,
    updatedAt: now,
    createdAt: existing?.createdAt ?? now,
    publishedAt: input.status === "published" ? existing?.publishedAt ?? now : existing?.publishedAt ?? null,
    soldAt: input.availability === "sold" ? existing?.soldAt ?? now : null,
    removedAt: input.status === "removed" ? existing?.removedAt ?? now : null,
    // New listings go to the top of the catalogue / featured list until rearranged.
    sortOrder: existing?.sortOrder ?? -Date.now(),
    featuredOrder: input.featured ? existing?.featuredOrder ?? -Date.now() : existing?.featuredOrder ?? null,
  };
  Object.keys(data).forEach((k) => (data[k] === undefined || data[k] === null) && k.endsWith("Order") && delete data[k]);
  Object.keys(data).forEach((k) => data[k] === undefined && delete data[k]);

  const turningOn = input.featured && !existing?.featured;
  if (turningOn) await assertRoomToFeature(id);

  const batch = writeBatch(db);
  batch.set(doc(db, "products", id), data);
  if (Boolean(existing?.featured) !== Boolean(input.featured)) indexFeatured(batch, id, Boolean(input.featured));
  batch.set(doc(db, "products", id, "private", "internal"), { ...Object.fromEntries(Object.entries(privateInfo).filter(([, v]) => v !== undefined)), updatedAt: now });
  batch.set(
    doc(db, "productStats", id),
    existing
      ? { brand: input.brand, model: input.model }
      : { brand: input.brand, model: input.model, views: 0, enquiryClicks: 0 },
    { merge: true },
  );

  if (!existing) {
    addHistory(batch, id, "created", input.status === "published" ? "Added and published" : `Added as ${input.status}`);
    if (input.availability === "sold") addHistory(batch, id, "sold");
    if (input.featured) addHistory(batch, id, "featured");
  } else {
    const changed = changedFields(existing, input, specLabels);
    if (changed.length) addHistory(batch, id, "updated", `Changed: ${changed.join(", ")}`);
    if (existing.status !== input.status) {
      addHistory(batch, id, statusAction(existing.status, input.status));
    }
    if (existing.availability !== input.availability) addHistory(batch, id, input.availability === "sold" ? "sold" : "available");
    if (Boolean(existing.featured) !== input.featured) addHistory(batch, id, input.featured ? "featured" : "unfeatured");
  }
  await commitFeatured(batch, Boolean(turningOn));
}

function statusAction(from: PublicationStatus, to: PublicationStatus): HistoryAction {
  if (to === "removed") return "removed";
  if (to === "draft") return "unpublished";
  return from === "removed" ? "restored" : "published";
}

export async function setStatus(id: string, status: PublicationStatus, current: Product) {
  if (status === "published" && current.images.length === 0) {
    throw new Error("Add at least one image before publishing.");
  }
  const batch = writeBatch(getDb());
  batch.update(doc(getDb(), "products", id), {
    status,
    updatedAt: serverTimestamp(),
    removedAt: status === "removed" ? serverTimestamp() : null,
    ...(status === "published" && !current.publishedAt ? { publishedAt: serverTimestamp() } : {}),
  });
  addHistory(batch, id, statusAction(current.status, status));
  await batch.commit();
}

export async function setAvailability(id: string, availability: Availability) {
  const batch = writeBatch(getDb());
  batch.update(doc(getDb(), "products", id), {
    availability,
    soldAt: availability === "sold" ? serverTimestamp() : null,
    updatedAt: serverTimestamp(),
  });
  addHistory(batch, id, availability === "sold" ? "sold" : "available");
  await batch.commit();
}

export async function setFeatured(id: string, featured: boolean) {
  if (featured) await assertRoomToFeature(id);
  const batch = writeBatch(getDb());
  indexFeatured(batch, id, featured);
  batch.update(doc(getDb(), "products", id), {
    featured,
    // newly featured products go to the top of the Featured section
    ...(featured ? { featuredOrder: -Date.now() } : {}),
    updatedAt: serverTimestamp(),
  });
  addHistory(batch, id, featured ? "featured" : "unfeatured");
  await commitFeatured(batch, featured);
}

/** Saves a drag-and-drop arrangement. `ids` is the full list in the desired order. */
export async function saveOrder(ids: string[], field: "sortOrder" | "featuredOrder") {
  const db = getDb();
  for (let i = 0; i < ids.length; i += 450) {
    const batch = writeBatch(db);
    ids.slice(i, i + 450).forEach((id, j) => batch.update(doc(db, "products", id), { [field]: i + j }));
    await batch.commit();
  }
}

/** Permanently deletes a listing and its images. View/enquiry statistics are kept. */
export async function deleteProductPermanently(p: Product) {
  await Promise.allSettled(p.images.flatMap((img) => [deleteFile(img.path), deleteFile(img.thumbPath)]));
  const hist = await getDocs(collection(getDb(), "products", p.id, "history")).catch(() => null);
  await Promise.allSettled((hist?.docs ?? []).map((d) => deleteDoc(d.ref)));
  await deleteDoc(doc(getDb(), "products", p.id, "private", "internal")).catch(() => {});
  const batch = writeBatch(getDb());
  batch.delete(doc(getDb(), "products", p.id));
  indexFeatured(batch, p.id, false);
  await batch.commit();
}

// ---------- images ----------

export async function uploadProductImage(
  productId: string,
  file: File | Blob,
  onProgress?: (pct: number) => void,
): Promise<ProductImage> {
  const storage = getStorageClient();
  const id = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
  const [full, thumb] = await Promise.all([resizeImage(file, 1600, 0.82), resizeImage(file, 640, 0.78)]);
  const ext = full.type === "image/webp" ? "webp" : "jpg";
  const path = `products/${productId}/${id}.${ext}`;
  const thumbPath = `products/${productId}/${id}_thumb.${ext}`;
  const meta = { contentType: full.type, cacheControl: "public, max-age=31536000, immutable" };

  let loadedFull = 0;
  let loadedThumb = 0;
  const total = full.size + thumb.size;
  const report = () => onProgress?.(Math.round(((loadedFull + loadedThumb) / total) * 100));

  const upFull = uploadBytesResumable(ref(storage, path), full, meta);
  upFull.on("state_changed", (s) => ((loadedFull = s.bytesTransferred), report()));
  const upThumb = uploadBytesResumable(ref(storage, thumbPath), thumb, meta);
  upThumb.on("state_changed", (s) => ((loadedThumb = s.bytesTransferred), report()));
  await Promise.all([upFull, upThumb]);

  const [url, thumbUrl] = await Promise.all([
    getDownloadURL(ref(storage, path)),
    getDownloadURL(ref(storage, thumbPath)),
  ]);
  return { id, url, thumbUrl, path, thumbPath, isStock: false };
}

/** Checks that a URL points at a loadable image; resolves with its pixel size. */
export function probeImageUrl(url: string, timeoutMs = 15000): Promise<{ width: number; height: number }> {
  return new Promise((resolve, reject) => {
    let u: URL;
    try {
      u = new URL(url.trim());
    } catch {
      return reject(new Error("That doesn't look like a valid web address."));
    }
    if (u.protocol !== "https:" && u.protocol !== "http:") return reject(new Error("The link must start with https://"));
    const img = new Image();
    const timer = setTimeout(() => reject(new Error("The image took too long to load.")), timeoutMs);
    img.onload = () => {
      clearTimeout(timer);
      if (!img.naturalWidth) return reject(new Error("The link didn't return an image."));
      resolve({ width: img.naturalWidth, height: img.naturalHeight });
    };
    img.onerror = () => {
      clearTimeout(timer);
      reject(new Error("Couldn't load an image from that link. Check it opens an image directly (often ends in .jpg, .png or .webp)."));
    };
    img.referrerPolicy = "no-referrer";
    img.src = u.toString();
  });
}

/**
 * Adds an image from a web address. When the source site allows it, the image is downloaded,
 * optimised and stored in Firebase (safest: it can't disappear later). Otherwise it is linked
 * directly from the source site, and the result says so.
 */
export async function addImageFromUrl(
  productId: string,
  url: string,
  onProgress?: (pct: number) => void,
): Promise<ProductImage> {
  const clean = url.trim();
  try {
    const res = await fetch(clean, { mode: "cors", referrerPolicy: "no-referrer" });
    if (res.ok) {
      const blob = await res.blob();
      if (blob.type.startsWith("image/") && blob.size < 25 * 1024 * 1024) {
        return await uploadProductImage(productId, blob, onProgress);
      }
    }
  } catch {
    /* site blocks downloads from other websites — fall back to linking */
  }
  const id = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
  return { id, url: clean, thumbUrl: clean, path: "", thumbPath: "", isStock: true, external: true };
}

export async function deleteFile(path: string) {
  if (!path) return; // externally linked image — nothing stored
  try {
    await deleteObject(ref(getStorageClient(), path));
  } catch {
    /* already gone */
  }
}

// ---------- analytics ----------

export async function fetchAllStats(): Promise<ProductStats[]> {
  const snap = await getDocs(collection(getDb(), "productStats"));
  return snap.docs.map((d) => {
    const x = d.data();
    return {
      id: d.id,
      views: Number(x.views ?? 0),
      enquiryClicks: Number(x.enquiryClicks ?? 0),
      brand: x.brand,
      model: x.model,
      lastActivityAt: x.lastActivityAt,
    };
  });
}

export async function fetchRecentEvents(max = 50, type?: "product_view" | "whatsapp_click"): Promise<ActivityEvent[]> {
  const base = collection(getDb(), "events");
  const q = type
    ? query(base, where("type", "==", type), orderBy("createdAt", "desc"), limit(max))
    : query(base, orderBy("createdAt", "desc"), limit(max));
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ActivityEvent, "id">) }));
}

async function count(...constraints: ReturnType<typeof where>[]) {
  const snap = await getCountFromServer(query(collection(getDb(), "events"), ...constraints));
  return snap.data().count;
}

export async function fetchEventCounts() {
  const [views, clicks, generalClicks, mobile, tablet, desktop, last7Views, last7Clicks] = await Promise.all([
    count(where("type", "==", "product_view")),
    count(where("type", "==", "whatsapp_click")),
    count(where("type", "==", "whatsapp_click"), where("enquiryType", "==", "general")),
    count(where("device", "==", "mobile")),
    count(where("device", "==", "tablet")),
    count(where("device", "==", "desktop")),
    count(where("type", "==", "product_view"), where("createdAt", ">=", daysAgo(7))),
    count(where("type", "==", "whatsapp_click"), where("createdAt", ">=", daysAgo(7))),
  ]);
  return { views, clicks, generalClicks, devices: { mobile, tablet, desktop }, last7Views, last7Clicks };
}

function daysAgo(n: number) {
  return Timestamp.fromMillis(Date.now() - n * 86400000);
}

// ---------- settings ----------

export async function saveSettings(s: SiteSettings) {
  const clean = Object.fromEntries(
    Object.entries(s).map(([k, v]) => [k, typeof v === "string" ? v.trim() : v]),
  );
  clean.whatsappNumber = String(clean.whatsappNumber ?? "").replace(/\D/g, "");
  await setDoc(doc(getDb(), "settings", "public"), { ...clean, updatedAt: serverTimestamp() });
}
