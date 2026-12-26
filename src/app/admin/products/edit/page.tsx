"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { BRAND_SUGGESTIONS, CONDITIONS, enabledCategories, getCategory, type SpecField } from "@/config/categories";
import {
  MAX_FEATURED, addImageFromUrl, deleteFile, fetchFeaturedIndex, fetchPrivateInfo, fetchProduct, newProductId, probeImageUrl, saveProduct, uploadProductImage,
  type PrivateInfo, type ProductInput,
} from "@/lib/admin";
import type { Availability, Product, ProductImage, PublicationStatus } from "@/lib/types";
import { IconLink, IconUpload } from "@/components/Icons";
import { Combobox } from "@/components/admin/Combobox";

interface FormState {
  category: string;
  brand: string;
  model: string;
  specs: Record<string, string>;
  condition: string;
  warranty: string;
  showWarranty: boolean;
  description: string;
  status: PublicationStatus;
  availability: Availability;
  featured: boolean;
}

const empty = (category: string): FormState => ({
  category, brand: "", model: "", specs: {}, condition: "", warranty: "", showWarranty: false,
  description: "", status: "published", availability: "available", featured: false,
});

type Uploading = { key: string; name: string; pct: number; error?: string };

export default function EditProduct() {
  const router = useRouter();
  const [id, setId] = useState<string | null>(null);
  const [existing, setExisting] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState<FormState>(empty(enabledCategories[0].id));
  const [priv, setPriv] = useState<PrivateInfo>({});
  const [images, setImages] = useState<ProductImage[]>([]);
  const [uploading, setUploading] = useState<Uploading[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<{ type: "error" | "success"; text: string } | null>(null);
  const [dirty, setDirty] = useState(false);
  const [drag, setDrag] = useState(false);
  const [urlInput, setUrlInput] = useState("");
  const [urlPreview, setUrlPreview] = useState<{ url: string; width: number; height: number } | null>(null);
  const [urlBusy, setUrlBusy] = useState<"checking" | "adding" | null>(null);
  const [urlError, setUrlError] = useState("");
  const [featuredIds, setFeaturedIds] = useState<string[] | null>(null);
  const featuredFull = featuredIds !== null && featuredIds.filter((x) => x !== id).length >= MAX_FEATURED;
  const toDelete = useRef<string[]>([]);

  useEffect(() => {
    fetchFeaturedIndex().then(setFeaturedIds).catch(() => setFeaturedIds(null));
  }, []);
  const uploadedThisSession = useRef<string[]>([]);
  const fileInput = useRef<HTMLInputElement>(null);
  const replaceInput = useRef<HTMLInputElement>(null);
  const replaceTarget = useRef<string | null>(null);

  useEffect(() => {
    const qid = new URLSearchParams(window.location.search).get("id");
    if (!qid) {
      setId(newProductId());
      setLoading(false);
      return;
    }
    setId(qid);
    Promise.all([fetchProduct(qid), fetchPrivateInfo(qid).catch(() => ({}))])
      .then(([p, pi]) => {
        if (!p) {
          setNotice({ type: "error", text: "Product not found." });
          return;
        }
        setExisting(p);
        setImages(p.images);
        setPriv(pi);
        setForm({
          category: p.category,
          brand: p.brand,
          model: p.model,
          specs: Object.fromEntries(Object.entries(p.specs).map(([k, v]) => [k, String(v)])),
          condition: p.condition ?? "",
          warranty: p.warranty ?? "",
          showWarranty: Boolean(p.showWarranty),
          description: p.description ?? "",
          status: p.status,
          availability: p.availability,
          featured: Boolean(p.featured),
        });
      })
      .catch((e) => setNotice({ type: "error", text: e.message }))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!dirty) return;
    const h = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", h);
    return () => window.removeEventListener("beforeunload", h);
  }, [dirty]);

  const cat = getCategory(form.category);
  const set = <K extends keyof FormState>(k: K, v: FormState[K]) => {
    setForm((f) => ({ ...f, [k]: v }));
    setDirty(true);
  };
  const setSpec = (k: string, v: string) => {
    setForm((f) => ({ ...f, specs: { ...f.specs, [k]: v } }));
    setDirty(true);
  };

  // ---------- images ----------
  async function addFiles(files: FileList | File[]) {
    if (!id) return;
    const list = Array.from(files).filter((f) => /^image\//.test(f.type));
    const room = 12 - images.length - uploading.length;
    if (list.length > room) setNotice({ type: "error", text: `A product can have up to 12 images. ${room} more allowed.` });
    for (const file of list.slice(0, Math.max(0, room))) {
      const key = `${file.name}-${crypto.randomUUID()}`;
      setUploading((u) => [...u, { key, name: file.name, pct: 0 }]);
      uploadProductImage(id, file, (pct) => setUploading((u) => u.map((x) => (x.key === key ? { ...x, pct } : x))))
        .then((img) => {
          uploadedThisSession.current.push(img.path, img.thumbPath);
          setImages((imgs) => [...imgs, img]);
          setUploading((u) => u.filter((x) => x.key !== key));
          setErrors((e) => { const next = { ...e }; delete next.images; return next; });
          setNotice((n) => (n?.type === "error" ? null : n));
          setDirty(true);
        })
        .catch((e) => setUploading((u) => u.map((x) => (x.key === key ? { ...x, error: e.message || "Upload failed" } : x))));
    }
  }

  async function replaceImage(file: File) {
    const target = replaceTarget.current;
    if (!id || !target) return;
    const key = `replace-${crypto.randomUUID()}`;
    setUploading((u) => [...u, { key, name: file.name, pct: 0 }]);
    try {
      const img = await uploadProductImage(id, file, (pct) => setUploading((u) => u.map((x) => (x.key === key ? { ...x, pct } : x))));
      uploadedThisSession.current.push(img.path, img.thumbPath);
      setImages((imgs) =>
        imgs.map((x) => {
          if (x.id !== target) return x;
          toDelete.current.push(x.path, x.thumbPath);
          return { ...img, isStock: x.isStock };
        }),
      );
      setDirty(true);
    } catch (e) {
      setNotice({ type: "error", text: (e as Error).message });
    } finally {
      setUploading((u) => u.filter((x) => x.key !== key));
    }
  }

  // ---------- add image from a web address ----------
  async function previewUrl() {
    const url = urlInput.trim();
    setUrlError("");
    setUrlPreview(null);
    if (!url) return setUrlError("Paste an image address first.");
    setUrlBusy("checking");
    try {
      const { width, height } = await probeImageUrl(url);
      if (width < 200 || height < 150) throw new Error(`That image is too small (${width}×${height}px). Use one at least 200×150px.`);
      setUrlPreview({ url, width, height });
    } catch (e) {
      setUrlError((e as Error).message);
    } finally {
      setUrlBusy(null);
    }
  }

  async function addFromUrl() {
    if (!id || !urlPreview) return;
    if (images.length + uploading.length >= 12) return setUrlError("A product can have up to 12 images.");
    setUrlBusy("adding");
    setUrlError("");
    try {
      const img = await addImageFromUrl(id, urlPreview.url);
      if (img.path) uploadedThisSession.current.push(img.path, img.thumbPath);
      setImages((imgs) => [...imgs, img]);
      setErrors((e) => { const next = { ...e }; delete next.images; return next; });
      setUrlInput("");
      setUrlPreview(null);
      setDirty(true);
    } catch (e) {
      setUrlError((e as Error).message);
    } finally {
      setUrlBusy(null);
    }
  }

  const removeImage = (imgId: string) => {
    setImages((imgs) => {
      const img = imgs.find((x) => x.id === imgId);
      if (img) toDelete.current.push(img.path, img.thumbPath);
      return imgs.filter((x) => x.id !== imgId);
    });
    setDirty(true);
  };
  const move = (i: number, d: number) => {
    setImages((imgs) => {
      const j = i + d;
      if (j < 0 || j >= imgs.length) return imgs;
      const next = [...imgs];
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });
    setDirty(true);
  };
  const makePrimary = (i: number) => {
    setImages((imgs) => [imgs[i], ...imgs.filter((_, k) => k !== i)]);
    setDirty(true);
  };
  const toggleStock = (imgId: string) => {
    setImages((imgs) => imgs.map((x) => (x.id === imgId ? { ...x, isStock: !x.isStock } : x)));
    setDirty(true);
  };

  // ---------- validation & save ----------
  function validate(status: PublicationStatus) {
    const e: Record<string, string> = {};
    if (!form.brand.trim()) e.brand = "Brand is required.";
    if (!form.model.trim()) e.model = "Model is required.";
    for (const f of cat.fields) {
      const v = (form.specs[f.key] ?? "").trim();
      if (f.required && !v) e[`spec.${f.key}`] = `${f.label} is required.`;
      if (v && f.type === "number" && !(Number(v) > 0)) e[`spec.${f.key}`] = `${f.label} must be a number (GB).`;
    }
    if (!form.condition) e.condition = "Select the condition.";
    if (form.description.length > 2000) e.description = "Keep the description under 2000 characters.";
    if (status === "published" && images.length === 0) e.images = "Add at least one image before publishing.";
    if (uploading.some((u) => !u.error)) e.images = "Wait for image uploads to finish.";
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  async function save(status: PublicationStatus) {
    if (!id) return;
    setNotice(null);
    if (!validate(status)) {
      setNotice({ type: "error", text: "Please fix the highlighted fields." });
      requestAnimationFrame(() => document.querySelector(".has-error, .alert--error")?.scrollIntoView({ block: "center", behavior: "smooth" }));
      return;
    }
    setSaving(true);
    try {
      const specs: Record<string, string | number> = {};
      for (const f of cat.fields) {
        const v = (form.specs[f.key] ?? "").trim();
        if (v) specs[f.key] = f.type === "number" ? Number(v) : v;
      }
      const input: ProductInput = {
        category: form.category,
        brand: form.brand.trim(),
        model: form.model.trim(),
        specs,
        condition: form.condition,
        warranty: form.warranty.trim(),
        showWarranty: form.showWarranty && Boolean(form.warranty.trim()),
        description: form.description.trim(),
        images,
        status,
        availability: form.availability,
        featured: form.featured,
      };
      const specLabels = Object.fromEntries(cat.fields.map((f) => [f.key, f.label]));
      await saveProduct(id, input, priv, existing, specLabels);
      await Promise.allSettled(toDelete.current.map(deleteFile));
      toDelete.current = [];
      uploadedThisSession.current = [];
      setDirty(false);
      sessionStorage.setItem(
        "gc-flash",
        existing ? "Changes saved." : status === "published" ? "Product added and published." : "Product saved as a draft.",
      );
      router.push(`/admin/products/view?id=${id}`);
    } catch (e) {
      setNotice({ type: "error", text: `Could not save: ${(e as Error).message}` });
    } finally {
      setSaving(false);
    }
  }

  async function cancel() {
    if (dirty && !window.confirm("Discard your changes?")) return;
    // remove images uploaded during this edit that were never saved
    await Promise.allSettled(uploadedThisSession.current.map(deleteFile));
    setDirty(false);
    router.push(existing ? `/admin/products/view?id=${existing.id}` : "/admin/products");
  }

  if (loading) return <div className="center-screen"><div className="spinner" /></div>;

  const fieldInput = (f: SpecField) => {
    const err = errors[`spec.${f.key}`];
    const value = form.specs[f.key] ?? "";
    const idAttr = `spec-${f.key}`;
    return (
      <div className={`field${err ? " has-error" : ""}`} key={f.key}>
        <label htmlFor={idAttr}>{f.label}{f.required && <span className="req">*</span>}</label>
        {f.type === "select" ? (
          <select id={idAttr} value={value} onChange={(e) => setSpec(f.key, e.target.value)}>
            <option value="">Select…</option>
            {f.options?.map((o) => <option key={o} value={o}>{o}</option>)}
          </select>
        ) : f.type === "number" ? (
          <select id={idAttr} value={value} onChange={(e) => setSpec(f.key, e.target.value)}>
            <option value="">Select…</option>
            {[...new Set([...(f.options ?? []).map(String), ...(value ? [value] : [])])]
              .sort((a, b) => Number(a) - Number(b))
              .map((o) => <option key={o} value={o}>{f.format ? f.format(Number(o)) : o}</option>)}
          </select>
        ) : (
          <>
            {f.options ? (
              <Combobox id={idAttr} value={value} options={f.options.map(String)} placeholder={f.placeholder} invalid={Boolean(err)} onChange={(v) => setSpec(f.key, v)} />
            ) : (
              <input id={idAttr} type="text" value={value} placeholder={f.placeholder} onChange={(e) => setSpec(f.key, e.target.value)} />
            )}
          </>
        )}
        {f.help && !err && <span className="help">{f.help}</span>}
        {err && <span className="err">{err}</span>}
      </div>
    );
  };

  const fe = (k: string) => (errors[k] ? " has-error" : "");

  return (
    <>
      <div className="admin-head">
        <div>
          {existing ? (
            <Link href={`/admin/products/view?id=${existing.id}`} className="small">← Back to details</Link>
          ) : (
            <Link href="/admin/products" className="small">← Inventory</Link>
          )}
          <h1>{existing ? `Edit: ${existing.brand} ${existing.model}` : "Add new product"}</h1>
        </div>
      </div>

      {notice && <div className={`alert alert--${notice.type}`} role="alert" style={{ marginBottom: 16 }}>{notice.text}</div>}

      <div className="form-layout">
        <div>
          <section className="panel">
            <div className="panel__head"><h2>Product details</h2></div>
            <div className="panel__body form-grid">
              {enabledCategories.length > 1 && (
                <div className="field span-2">
                  <label htmlFor="category">Category</label>
                  <select id="category" value={form.category} onChange={(e) => set("category", e.target.value)}>
                    {enabledCategories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>
              )}
              <div className={`field${fe("brand")}`}>
                <label htmlFor="brand">Brand<span className="req">*</span></label>
                <Combobox id="brand" value={form.brand} options={BRAND_SUGGESTIONS} onChange={(v) => set("brand", v)} placeholder="e.g. Dell" maxLength={60} invalid={Boolean(errors.brand)} />
                {errors.brand && <span className="err">{errors.brand}</span>}
              </div>
              <div className={`field${fe("model")}`}>
                <label htmlFor="model">Model<span className="req">*</span></label>
                <input id="model" type="text" value={form.model} onChange={(e) => set("model", e.target.value)} placeholder="e.g. Latitude 5420" maxLength={120} />
                {errors.model && <span className="err">{errors.model}</span>}
              </div>
              {cat.fields.map(fieldInput)}
              <div className={`field${fe("condition")}`}>
                <label htmlFor="condition">Condition<span className="req">*</span></label>
                <select id="condition" value={form.condition} onChange={(e) => set("condition", e.target.value)}>
                  <option value="">Select…</option>
                  {CONDITIONS.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
                {errors.condition && <span className="err">{errors.condition}</span>}
              </div>
              <div className="field">
                <label htmlFor="warranty">Warranty</label>
                <input id="warranty" type="text" value={form.warranty} onChange={(e) => set("warranty", e.target.value)} placeholder="e.g. Manufacturer warranty until Mar 2027" maxLength={200} />
                <label className="toggle-row" style={{ marginTop: 4 }}>
                  <input type="checkbox" checked={form.showWarranty} onChange={(e) => set("showWarranty", e.target.checked)} disabled={!form.warranty.trim()} />
                  <span>Show warranty on the website <span className="muted">(otherwise kept internal and shared on WhatsApp)</span></span>
                </label>
              </div>
              <div className={`field span-2${fe("description")}`}>
                <label htmlFor="description">Short description</label>
                <textarea id="description" value={form.description} onChange={(e) => set("description", e.target.value)} maxLength={2000} placeholder="Anything a buyer should know: keyboard backlight, battery notes, ports, charger included, minor marks…" />
                <span className="help">{form.description.length}/2000 · Avoid promises about testing or warranty unless they apply to this laptop.</span>
                {errors.description && <span className="err">{errors.description}</span>}
              </div>
            </div>
          </section>

          <section className={`panel${errors.images ? " has-error" : ""}`}>
            <div className="panel__head">
              <h2>Images</h2>
              <span className="small muted">{images.length}/12 · first image is the primary</span>
            </div>
            <div className="panel__body">
              {errors.images && <div className="alert alert--error" style={{ marginBottom: 12 }}>{errors.images}</div>}
              <div className="img-manager">
                {images.map((img, i) => (
                  <div className="img-tile" key={img.id}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={img.thumbUrl || img.url} alt={`Image ${i + 1}`} />
                    {i === 0 && <span className="badge badge--new primary-tag">Primary</span>}
                    {img.external && <span className="badge link-tag" title="Shown from the original web address">Linked</span>}
                    <label className="stock">
                      <input type="checkbox" checked={Boolean(img.isStock)} onChange={() => toggleStock(img.id)} />
                      Standard model image
                    </label>
                    <div className="tools">
                      {i > 0 && <button type="button" onClick={() => makePrimary(i)}>Make primary</button>}
                      <button type="button" onClick={() => move(i, -1)} disabled={i === 0} aria-label="Move left">←</button>
                      <button type="button" onClick={() => move(i, 1)} disabled={i === images.length - 1} aria-label="Move right">→</button>
                      <button type="button" onClick={() => { replaceTarget.current = img.id; replaceInput.current?.click(); }}>Replace</button>
                      <button type="button" onClick={() => removeImage(img.id)} style={{ color: "var(--color-error)" }}>Delete</button>
                    </div>
                  </div>
                ))}
                {uploading.map((u) => (
                  <div className="img-tile uploading" key={u.key}>
                    {u.error ? (
                      <span style={{ color: "var(--color-error)", padding: 8, textAlign: "center" }}>
                        {u.name}: {u.error}{" "}
                        <button type="button" className="link-btn" onClick={() => setUploading((x) => x.filter((y) => y.key !== u.key))}>Dismiss</button>
                      </span>
                    ) : (
                      <span>Uploading… {u.pct}%</span>
                    )}
                  </div>
                ))}
                {images.length + uploading.length < 12 && (
                  <div
                    className={`dropzone${drag ? " drag" : ""}`}
                    role="button"
                    tabIndex={0}
                    onClick={() => fileInput.current?.click()}
                    onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && fileInput.current?.click()}
                    onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
                    onDragLeave={() => setDrag(false)}
                    onDrop={(e) => { e.preventDefault(); setDrag(false); addFiles(e.dataTransfer.files); }}
                  >
                    <div><IconUpload /><strong>Add photos</strong><br />Tap or drop images here</div>
                  </div>
                )}
              </div>
              <input ref={fileInput} type="file" accept="image/*" multiple hidden onChange={(e) => { if (e.target.files) addFiles(e.target.files); e.target.value = ""; }} />
              <input ref={replaceInput} type="file" accept="image/*" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) replaceImage(f); e.target.value = ""; }} />
              <div className="url-adder">
                <div className={`field${urlError ? " has-error" : ""}`}>
                  <label htmlFor="img-url"><IconLink style={{ width: 14, height: 14, verticalAlign: -2 }} /> Or add an image from a web address</label>
                  <input
                    id="img-url"
                    type="url"
                    inputMode="url"
                    placeholder="https://example.com/laptop-photo.jpg"
                    value={urlInput}
                    onChange={(e) => { setUrlInput(e.target.value); setUrlPreview(null); setUrlError(""); }}
                    onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); previewUrl(); } }}
                  />
                  {urlError && <span className="err" role="alert">{urlError}</span>}
                </div>
                <button type="button" className="btn btn--secondary" style={{ marginTop: 24 }} onClick={previewUrl} disabled={urlBusy !== null || !urlInput.trim()}>
                  {urlBusy === "checking" ? "Checking…" : "Preview"}
                </button>
              </div>
              {urlPreview && (
                <div className="url-preview">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={urlPreview.url} alt="Preview of the linked image" />
                  <div>
                    <strong>Image found</strong>
                    <div className="small muted" style={{ margin: "2px 0 10px" }}>{urlPreview.width} × {urlPreview.height}px</div>
                    <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                      <button type="button" className="btn btn--primary btn--sm" onClick={addFromUrl} disabled={urlBusy !== null}>
                        {urlBusy === "adding" ? "Adding…" : "Add this image"}
                      </button>
                      <button type="button" className="btn btn--secondary btn--sm" onClick={() => { setUrlPreview(null); setUrlInput(""); }} disabled={urlBusy !== null}>
                        Discard
                      </button>
                    </div>
                  </div>
                </div>
              )}
              <p className="help small muted" style={{ marginTop: 12, marginBottom: 0 }}>
                Use real photos of this laptop where possible. Photos are automatically resized and compressed. Tick
                “Standard model image” for manufacturer pictures — the website labels them as representative. Images added from a web
                address are copied into your storage when the source site allows it; otherwise they&apos;re shown from the original
                address and marked “Linked” (if that site removes the image, replace it).
              </p>
            </div>
          </section>
        </div>

        <div>
          <section className="panel">
            <div className="panel__head"><h2>Status</h2></div>
            <div className="panel__body" style={{ display: "grid", gap: 16 }}>
              <div className="field">
                <span className="label">Availability</span>
                <label className="toggle-row"><input type="radio" name="avail" checked={form.availability === "available"} onChange={() => set("availability", "available")} /> Available</label>
                <label className="toggle-row"><input type="radio" name="avail" checked={form.availability === "sold"} onChange={() => set("availability", "sold")} /> Sold <span className="muted">(stays visible with a SOLD label)</span></label>
              </div>
              <label className="toggle-row">
                <input
                  type="checkbox"
                  checked={form.featured}
                  disabled={featuredFull && !existing?.featured && !form.featured}
                  onChange={(e) => set("featured", e.target.checked)}
                />
                <span>
                  Feature this laptop <span className="muted">(home page showcase and top of the catalogue)</span>
                  {featuredIds !== null && (
                    <span className={`feat-count${featuredFull ? " full" : ""}`} style={{ marginTop: 4 }}>
                      <b>{featuredIds.length}/{MAX_FEATURED}</b> featured
                      {featuredFull && !existing?.featured && <span> · Limit reached. Unfeature another laptop first.</span>}
                    </span>
                  )}
                </span>
              </label>
              {existing && (
                <div className="small muted">
                  Currently: <span className={`badge badge--${existing.status}`}>{existing.status}</span>
                </div>
              )}
            </div>
          </section>

          <section className="panel">
            <div className="panel__head"><h2>Internal only</h2></div>
            <div className="panel__body" style={{ display: "grid", gap: 14 }}>
              <p className="small muted" style={{ margin: 0 }}>Never shown on the website.</p>
              <div className="field">
                <label htmlFor="pp">Purchase price (₹)</label>
                <input id="pp" type="text" inputMode="numeric" value={priv.purchasePrice ?? ""} onChange={(e) => { setPriv({ ...priv, purchasePrice: e.target.value }); setDirty(true); }} />
              </div>
              <div className="field">
                <label htmlFor="tp">Selling price (₹)</label>
                <input id="tp" type="text" inputMode="numeric" value={priv.targetPrice ?? ""} onChange={(e) => { setPriv({ ...priv, targetPrice: e.target.value }); setDirty(true); }} />
              </div>
              <div className="field">
                <label htmlFor="notes">Notes</label>
                <textarea id="notes" value={priv.notes ?? ""} onChange={(e) => { setPriv({ ...priv, notes: e.target.value }); setDirty(true); }} placeholder="Serial no., supplier, battery health, test notes…" style={{ minHeight: 80 }} />
              </div>
            </div>
          </section>

          <section className="panel">
            <div className="sticky-actions" style={{ position: "static", borderTop: 0, justifyContent: "stretch", flexDirection: "column" }}>
              <button className="btn btn--primary btn--block" disabled={saving} onClick={() => save("published")}>
                {saving ? "Saving…" : existing?.status === "published" ? "Save changes" : "Publish"}
              </button>
              <button className="btn btn--secondary btn--block" disabled={saving} onClick={() => save(existing?.status === "removed" ? "removed" : "draft")}>
                {existing?.status === "removed" ? "Save (keep removed)" : existing?.status === "published" ? "Save & unpublish (draft)" : "Save as draft"}
              </button>
              <button className="btn btn--block" style={{ background: "none" }} disabled={saving} onClick={cancel}>Cancel</button>
            </div>
          </section>
        </div>
      </div>
    </>
  );
}
