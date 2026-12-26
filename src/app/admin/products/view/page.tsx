"use client";

import Link from "next/link";
import { Fragment, useCallback, useEffect, useState } from "react";
import { doc, getDoc } from "firebase/firestore";
import { getCategory } from "@/config/categories";
import { getDb } from "@/lib/firebase";
import {
  deleteProductPermanently, fetchHistory, fetchPrivateInfo, fetchProduct, setAvailability, setFeatured, setStatus,
  type PrivateInfo,
} from "@/lib/admin";
import type { HistoryAction, HistoryEntry, Product } from "@/lib/types";
import { IconChevronLeft, IconEdit, IconExternal } from "@/components/Icons";
import { Lightbox } from "@/components/Lightbox";
import { fmtDate, nf, timeAgo } from "@/components/admin/util";

const ACTION: Record<HistoryAction, { label: string; color: string }> = {
  created: { label: "Added", color: "var(--accent)" },
  updated: { label: "Updated", color: "var(--text-3)" },
  published: { label: "Published", color: "var(--success)" },
  unpublished: { label: "Moved to drafts", color: "var(--warning)" },
  sold: { label: "Marked sold", color: "var(--error)" },
  available: { label: "Marked available", color: "var(--success)" },
  removed: { label: "Removed / archived", color: "var(--error)" },
  restored: { label: "Restored", color: "var(--success)" },
  featured: { label: "Featured on home page", color: "var(--accent)" },
  unfeatured: { label: "Removed from featured", color: "var(--text-3)" },
};

export default function ViewProduct() {
  const [p, setP] = useState<Product | null | undefined>(undefined);
  const [priv, setPriv] = useState<PrivateInfo>({});
  const [history, setHistory] = useState<HistoryEntry[] | null>(null);
  const [stats, setStats] = useState<{ views: number; enquiryClicks: number; lastActivityAt?: { toMillis: () => number } } | null>(null);
  const [viewer, setViewer] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [id, setId] = useState<string | null>(null);

  const load = useCallback(async (pid: string) => {
    const [prod, pi, h, st] = await Promise.all([
      fetchProduct(pid),
      fetchPrivateInfo(pid).catch(() => ({})),
      fetchHistory(pid).catch(() => []),
      getDoc(doc(getDb(), "productStats", pid)).then((s) => (s.exists() ? s.data() : null)).catch(() => null),
    ]);
    setP(prod);
    setPriv(pi);
    setHistory(h);
    setStats((st as typeof stats) ?? { views: 0, enquiryClicks: 0 });
  }, []);

  useEffect(() => {
    const qid = new URLSearchParams(window.location.search).get("id");
    if (!qid) return setP(null);
    setId(qid);
    const saved = sessionStorage.getItem("gc-flash");
    if (saved) {
      sessionStorage.removeItem("gc-flash");
      setMsg({ type: "success", text: saved });
    }
    load(qid).catch((e) => setMsg({ type: "error", text: e.message }));
  }, [load]);

  async function act(label: string, fn: () => Promise<unknown>, confirmText?: string) {
    if (!p || !id) return;
    if (confirmText && !window.confirm(confirmText)) return;
    setBusy(true);
    setMsg(null);
    try {
      await fn();
      await load(id);
      setMsg({ type: "success", text: `${label}.` });
    } catch (e) {
      setMsg({ type: "error", text: (e as Error).message });
    } finally {
      setBusy(false);
    }
  }

  if (p === undefined) return <div className="center-screen"><div className="spinner" aria-label="Loading" /></div>;
  if (p === null)
    return (
      <div className="panel"><div className="panel__body">
        Product not found. <Link href="/admin/products">Back to inventory</Link>
      </div></div>
    );

  const cat = getCategory(p.category);
  const title = `${p.brand} ${p.model}`;
  const specRows = cat.fields
    .map((f) => {
      const v = p.specs[f.key];
      if (v === undefined || v === null || v === "") return null;
      return [f.label, f.format ? f.format(v) : String(v)] as const;
    })
    .filter(Boolean) as [string, string][];
  const statusLabel = p.status === "removed" ? "Removed / archived" : p.status === "draft" ? "Draft" : "Published";
  const hasPrivate = priv.purchasePrice || priv.targetPrice || priv.notes;

  return (
    <>
      <Link href="/admin/products" className="small" style={{ display: "inline-flex", alignItems: "center", gap: 4, marginBottom: 10 }}>
        <IconChevronLeft style={{ width: 16, height: 16 }} /> Inventory
      </Link>
      <div className="admin-head">
        <div style={{ minWidth: 0 }}>
          <h1 style={{ marginBottom: 6 }}>{title}</h1>
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
            <span className={`badge badge--${p.status}`}>{statusLabel}</span>
            <span className={`badge badge--${p.availability === "sold" ? "sold" : "available"}`}>{p.availability === "sold" ? "Sold" : "Available"}</span>
            {p.featured && <span className="badge badge--featured">Featured</span>}
            <span className="badge">{cat.name}</span>
          </div>
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          {p.status === "published" && (
            <a className="btn btn--secondary" href={`/products/${p.category}?product=${p.id}`} target="_blank" rel="noopener">
              View on site <IconExternal style={{ width: 14, height: 14 }} />
            </a>
          )}
          <Link className="btn btn--primary" href={`/admin/products/edit?id=${p.id}`}><IconEdit /> Edit</Link>
        </div>
      </div>

      {msg && <div className={`alert alert--${msg.type}`} role="status" style={{ marginBottom: 16 }}>{msg.text}</div>}

      <div className="detail-grid">
        <div>
          <section className="panel">
            <div className="panel__head"><h2>Images</h2><span className="small muted">{p.images.length} image{p.images.length === 1 ? "" : "s"}</span></div>
            <div className="panel__body">
              {p.images.length ? (
                <div className="detail-gallery">
                  {p.images.map((im, i) => (
                    <button key={im.id} onClick={() => setViewer(i)} aria-label={`Enlarge image ${i + 1}`}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={im.thumbUrl || im.url} alt="" loading="lazy" />
                      {i === 0 && <span className="badge badge--featured tag">Primary</span>}
                    </button>
                  ))}
                </div>
              ) : (
                <p className="muted" style={{ margin: 0 }}>No images.</p>
              )}
            </div>
          </section>

          <section className="panel">
            <div className="panel__head"><h2>Details</h2></div>
            <div className="panel__body">
              <dl className="kv">
                <dt>Brand</dt><dd>{p.brand}</dd>
                <dt>Model</dt><dd>{p.model}</dd>
                {specRows.map(([k, v]) => (<Fragment key={k}><dt>{k}</dt><dd>{v}</dd></Fragment>))}
                <dt>Condition</dt><dd>{p.condition || "—"}</dd>
                <dt>Warranty</dt><dd>{p.warranty ? `${p.warranty}${p.showWarranty ? " (shown publicly)" : " (hidden from public)"}` : "—"}</dd>
                <dt>Description</dt><dd>{p.description || "—"}</dd>
                <dt>Reference</dt><dd><code>{p.id}</code></dd>
              </dl>
            </div>
          </section>

          <section className="panel">
            <div className="panel__head"><h2>Internal (admin only)</h2></div>
            <div className="panel__body">
              {hasPrivate ? (
                <dl className="kv">
                  <dt>Purchase price</dt><dd>{priv.purchasePrice || "—"}</dd>
                  <dt>Selling price</dt><dd>{priv.targetPrice || "—"}</dd>
                  <dt>Notes</dt><dd>{priv.notes || "—"}</dd>
                </dl>
              ) : (
                <p className="muted small" style={{ margin: 0 }}>No internal notes or prices recorded.</p>
              )}
            </div>
          </section>
        </div>

        <div>
          <section className="panel">
            <div className="panel__head"><h2>Timeline</h2></div>
            <div className="panel__body">
              <div className="lifecycle">
                <div><strong>Added</strong><span>{fmtDate(p.createdAt, true)}</span></div>
                <div><strong>Last updated</strong><span>{fmtDate(p.updatedAt, true)}</span></div>
                <div><strong>Published</strong><span>{fmtDate(p.publishedAt, true)}</span></div>
                <div><strong>Marked sold</strong><span>{p.availability === "sold" ? fmtDate(p.soldAt, true) : "—"}</span></div>
                <div><strong>Removed / archived</strong><span>{p.status === "removed" ? fmtDate(p.removedAt, true) : "—"}</span></div>
                <div><strong>Last customer activity</strong><span>{stats?.lastActivityAt ? timeAgo(stats.lastActivityAt as never) : "—"}</span></div>
              </div>
            </div>
          </section>

          <section className="panel">
            <div className="panel__head"><h2>Performance</h2></div>
            <div className="panel__body">
              <div className="lifecycle">
                <div><strong>Detail views</strong><span>{nf(stats?.views ?? 0)}</span></div>
                <div><strong>WhatsApp enquiry clicks</strong><span>{nf(stats?.enquiryClicks ?? 0)}</span></div>
              </div>
              <p className="small muted" style={{ margin: "10px 0 0" }}>Enquiry clicks count taps on the WhatsApp button, not confirmed enquiries.</p>
            </div>
          </section>

          <section className="panel">
            <div className="panel__head"><h2>Quick actions</h2></div>
            <div className="panel__body" style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              {p.status === "published" && p.availability === "available" && (
                <button className="btn btn--secondary btn--sm" disabled={busy} onClick={() => act("Marked as sold", () => setAvailability(p.id, "sold"))}>Mark sold</button>
              )}
              {p.availability === "sold" && p.status !== "removed" && (
                <button className="btn btn--secondary btn--sm" disabled={busy} onClick={() => act("Marked available", () => setAvailability(p.id, "available"))}>Mark available</button>
              )}
              {p.status === "published" && (
                <button className="btn btn--secondary btn--sm" disabled={busy} onClick={() => act(p.featured ? "Removed from featured" : "Featured on the home page", () => setFeatured(p.id, !p.featured))}>
                  {p.featured ? "Unfeature" : "Feature"}
                </button>
              )}
              {p.status !== "published" && (
                <button className="btn btn--primary btn--sm" disabled={busy} onClick={() => act(p.status === "removed" ? "Restored" : "Published", () => setStatus(p.id, "published", p))}>
                  {p.status === "removed" ? "Restore" : "Publish"}
                </button>
              )}
              {p.status === "published" && (
                <button className="btn btn--danger btn--sm" disabled={busy} onClick={() => act("Removed from the public catalogue", () => setStatus(p.id, "removed", p), `Remove "${title}" from the public catalogue?\n\nIt stays in Removed / archived with its history, and can be restored later.`)}>
                  Remove
                </button>
              )}
              {p.status !== "published" && (
                <button
                  className="btn btn--danger btn--sm"
                  disabled={busy}
                  onClick={async () => {
                    if (!window.confirm(`Permanently delete "${title}" and its images?\n\nThis cannot be undone.`)) return;
                    setBusy(true);
                    try {
                      await deleteProductPermanently(p);
                      window.location.href = "/admin/products";
                    } catch (e) {
                      setMsg({ type: "error", text: (e as Error).message });
                      setBusy(false);
                    }
                  }}
                >
                  Delete
                </button>
              )}
            </div>
          </section>

          <section className="panel">
            <div className="panel__head"><h2>Activity history</h2></div>
            {history === null ? (
              <div className="panel__body"><div className="spinner" /></div>
            ) : history.length === 0 ? (
              <div className="panel__body muted small">No recorded activity yet. Changes made from now on will appear here.</div>
            ) : (
              <ol className="history">
                {history.map((h) => {
                  const a = ACTION[h.action] ?? { label: h.action, color: "var(--text-3)" };
                  return (
                    <li key={h.id} style={{ "--h": a.color } as React.CSSProperties}>
                      <span className="act">{a.label}</span>
                      {h.details && <span className="det"> — {h.details}</span>}
                      <time>{fmtDate(h.at, true)}{h.by ? ` · ${h.by}` : ""}</time>
                    </li>
                  );
                })}
              </ol>
            )}
          </section>
        </div>
      </div>

      {viewer !== null && <Lightbox images={p.images} start={viewer} title={title} onClose={() => setViewer(null)} />}
    </>
  );
}
