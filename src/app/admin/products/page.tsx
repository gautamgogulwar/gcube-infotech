"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { formatGb, laptopProcessor } from "@/config/categories";
import {
  FEATURED_LIMIT_MESSAGE, MAX_FEATURED, deleteProductPermanently, fetchAllProducts, fetchAllStats, saveOrder, setAvailability,
  setFeatured, setStatus, syncFeaturedIndex,
} from "@/lib/admin";
import { featuredOrderValue, isPinnedFeatured, orderValue } from "@/lib/products";
import { matches, searchText } from "@/lib/search";
import type { Product, ProductStats } from "@/lib/types";
import { IconCheck, IconEdit, IconPlus, IconSearch, IconStar } from "@/components/Icons";
import { SortableList } from "@/components/admin/SortableList";
import { fmtDate, nf } from "@/components/admin/util";

type Tab = "available" | "sold" | "draft" | "removed" | "all" | "featured" | "order";
const LIST_TABS: { id: Tab; label: string; test: (p: Product) => boolean }[] = [
  { id: "available", label: "Active", test: (p) => p.status === "published" && p.availability === "available" },
  { id: "sold", label: "Sold", test: (p) => p.status === "published" && p.availability === "sold" },
  { id: "draft", label: "Drafts", test: (p) => p.status === "draft" },
  { id: "removed", label: "Removed / archived", test: (p) => p.status === "removed" },
  { id: "all", label: "All", test: () => true },
];
const isPublished = (p: Product) => p.status === "published";
const specLine = (p: Product) =>
  [laptopProcessor(p.specs), p.specs.ramGb ? formatGb(p.specs.ramGb) + " RAM" : "", p.specs.storageGb ? formatGb(p.specs.storageGb) : ""]
    .filter(Boolean)
    .join(" · ");

type SaveState = "idle" | "saving" | "saved" | "error";

export default function Inventory() {
  const [products, setProducts] = useState<Product[] | null>(null);
  const [stats, setStats] = useState<Record<string, ProductStats>>({});
  const [tab, setTab] = useState<Tab>("available");
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [order, setOrder] = useState<Product[]>([]);
  const [featuredList, setFeaturedList] = useState<Product[]>([]);
  const [saveState, setSaveState] = useState<SaveState>("idle");
  const saveTimer = useRef<number | undefined>(undefined);
  const pending = useRef<{ ids: string[]; field: "sortOrder" | "featuredOrder" } | null>(null);

  // If the admin leaves the page within the debounce window, still save the last arrangement.
  useEffect(
    () => () => {
      window.clearTimeout(saveTimer.current);
      if (pending.current) saveOrder(pending.current.ids, pending.current.field).catch(() => {});
    },
    [],
  );

  const synced = useRef(false);
  const load = useCallback(async () => {
    const [p, s] = await Promise.all([fetchAllProducts(), fetchAllStats()]);
    p.sort((a, b) => (b.updatedAt?.toMillis?.() ?? 0) - (a.updatedAt?.toMillis?.() ?? 0));
    setProducts(p);
    // Regular sequence (everything that isn't pinned at the top as a featured, available laptop).
    setOrder(p.filter((x) => isPublished(x) && !isPinnedFeatured(x)).sort((a, b) => orderValue(a) - orderValue(b)));
    setFeaturedList(p.filter((x) => isPublished(x) && x.featured).sort((a, b) => featuredOrderValue(a) - featuredOrderValue(b)));
    setStats(Object.fromEntries(s.map((x) => [x.id, x])));
    if (!synced.current) {
      synced.current = true;
      // One-off: register laptops that were featured before the 15-limit existed.
      syncFeaturedIndex(p)
        .then((overflow) => overflow.length && setMsg({ type: "error", text: `${overflow.length} featured laptop(s) are over the limit of ${MAX_FEATURED}. Unfeature some laptops to bring the total down to ${MAX_FEATURED}.` }))
        .catch(() => {});
    }
  }, []);

  useEffect(() => {
    const t = new URLSearchParams(window.location.search).get("tab") as Tab | null;
    if (t && (LIST_TABS.some((x) => x.id === t) || t === "featured" || t === "order")) setTab(t);
    load().catch((e) => setMsg({ type: "error", text: e.message }));
  }, [load]);

  const chooseTab = (t: Tab) => {
    setTab(t);
    const u = new URL(window.location.href);
    u.searchParams.set("tab", t);
    window.history.replaceState(window.history.state, "", u);
  };

  const indexed = useMemo(() => (products ?? []).map((p) => ({ ...p, _search: searchText(p) })), [products]);
  const listTab = LIST_TABS.find((t) => t.id === tab);
  const rows = listTab ? indexed.filter((p) => listTab.test(p) && matches(p, q)) : [];

  async function act(p: Product, label: string, fn: () => Promise<unknown>, confirmText?: string) {
    if (confirmText && !window.confirm(confirmText)) return;
    setBusy(p.id);
    setMsg(null);
    try {
      await fn();
      await load();
      setMsg({ type: "success", text: `${p.brand} ${p.model}: ${label}.` });
    } catch (e) {
      setMsg({ type: "error", text: (e as Error).message });
    } finally {
      setBusy(null);
    }
  }

  /** Optimistic reorder, saved automatically (debounced so quick successive moves become one write). */
  function reorder(next: Product[], field: "sortOrder" | "featuredOrder") {
    (field === "sortOrder" ? setOrder : setFeaturedList)(next);
    setSaveState("saving");
    window.clearTimeout(saveTimer.current);
    pending.current = { ids: next.map((p) => p.id), field };
    saveTimer.current = window.setTimeout(async () => {
      pending.current = null;
      try {
        await saveOrder(next.map((p) => p.id), field);
        setSaveState("saved");
      } catch (e) {
        setSaveState("error");
        setMsg({ type: "error", text: `Couldn't save the order: ${(e as Error).message}` });
      }
    }, 600);
  }

  const counts = (t: (p: Product) => boolean) => (products ? products.filter(t).length : "");
  const pickable = indexed.filter((p) => isPublished(p) && !p.featured && matches(p, q));
  const featuredCount = products ? products.filter((p) => p.featured).length : 0;
  const atLimit = featuredCount >= MAX_FEATURED;
  const pinned = featuredList.filter(isPinnedFeatured);
  const limitNote = (
    <p className={`feat-count${atLimit ? " full" : ""}`} role="status">
      <IconStar style={{ width: 14, height: 14 }} /> <b>{featuredCount}/{MAX_FEATURED}</b> featured
      {atLimit && <span> · Limit reached. Unfeature a laptop before featuring another.</span>}
    </p>
  );

  const saveBadge = (
    <span className={`save-state${saveState === "saved" ? " ok" : ""}`} role="status" aria-live="polite">
      {saveState === "saving" ? "Saving…" : saveState === "saved" ? <><IconCheck style={{ width: 14, height: 14 }} /> Saved — live on the website</> : saveState === "error" ? "Not saved" : "Changes save automatically"}
    </span>
  );

  return (
    <>
      <div className="admin-head">
        <h1>Inventory</h1>
        <Link href="/admin/products/edit" className="btn btn--primary"><IconPlus /> Add product</Link>
      </div>

      {msg && <div className={`alert alert--${msg.type}`} role="status" style={{ marginBottom: 16 }}>{msg.text}</div>}
      {atLimit && tab !== "featured" && (
        <div className="alert alert--warning" style={{ marginBottom: 16 }}>
          Featured limit reached ({featuredCount}/{MAX_FEATURED}). Unfeature a laptop before featuring another.
        </div>
      )}

      <div className="panel">
        <div className="panel__body" style={{ paddingBottom: 0 }}>
          {tab !== "order" && (
            <div className="search" style={{ marginBottom: 12 }}>
              <IconSearch />
              <label htmlFor="inv-search" className="visually-hidden">Search inventory</label>
              <input id="inv-search" type="search" placeholder="Search brand, model, processor, RAM…" value={q} onChange={(e) => setQ(e.target.value)} />
            </div>
          )}
          <div className="tabs" role="tablist">
            {LIST_TABS.map((t) => (
              <button key={t.id} role="tab" aria-selected={tab === t.id} onClick={() => chooseTab(t.id)}>
                {t.label}<span className="n">{counts(t.test)}</span>
              </button>
            ))}
            <button role="tab" aria-selected={tab === "featured"} onClick={() => chooseTab("featured")}>
              <IconStar style={{ width: 14, height: 14, verticalAlign: -2 }} /> Featured<span className="n">{products ? `${featuredCount}/${MAX_FEATURED}` : ""}</span>
            </button>
            <button role="tab" aria-selected={tab === "order"} onClick={() => chooseTab("order")}>
              Catalogue order
            </button>
          </div>
        </div>

        {!products ? (
          <div className="center-screen" style={{ minHeight: 200 }}><div className="spinner" /></div>
        ) : tab === "order" ? (
          <>
            <div className="order-head">
              <p>
                Drag laptops (or use the arrows) to set the order of the public catalogue. Featured laptops that are
                available always come first, in their Featured order. Everything else follows in the order below. New
                listings start at the top, and a laptop you unfeature returns to its place here.
              </p>
              {saveBadge}
            </div>
            {pinned.length > 0 && (
              <div className="pinned">
                <div className="pinned__head">
                  <b>Pinned first: {pinned.length} featured</b>
                  <button type="button" className="link-btn small" onClick={() => chooseTab("featured")}>Reorder in Featured</button>
                </div>
                <ol>
                  {pinned.map((p) => <li key={p.id}><IconStar style={{ width: 14, height: 14 }} /> {p.brand} {p.model}</li>)}
                </ol>
              </div>
            )}
            {order.length ? (
              <SortableList
                items={order}
                label="Catalogue order"
                onReorder={(next) => reorder(next, "sortOrder")}
                describe={(p) => `${specLine(p)}${p.availability === "sold" ? " · SOLD" : ""}`}
              />
            ) : (
              <div className="panel__body muted">No published products yet.</div>
            )}
          </>
        ) : tab === "featured" ? (
          <>
            <div className="order-head">
              <p>
                Featured laptops appear in the home page showcase and at the top of the catalogue, in this order. A
                featured laptop that sells stays featured on the home page (shown as SOLD) but drops out of the pinned
                catalogue spots until you unfeature it or mark it available again.
              </p>
              {saveBadge}
            </div>
            <div className="panel__body" style={{ paddingTop: 0, paddingBottom: 8 }}>{limitNote}</div>
            {featuredList.length ? (
              <SortableList
                items={featuredList}
                label="Featured order"
                onReorder={(next) => reorder(next, "featuredOrder")}
                describe={(p) => `${specLine(p)}${p.availability === "sold" ? " · SOLD" : ""}`}
                extra={(p) => (
                  <button className="btn btn--secondary btn--sm" disabled={busy === p.id} onClick={() => act(p, "removed from featured", () => setFeatured(p.id, false))}>
                    Unfeature
                  </button>
                )}
              />
            ) : (
              <div className="panel__body muted">
                Nothing featured yet — the home page shows your latest arrivals instead. Feature laptops from the list below.
              </div>
            )}
            <div className="panel__body" style={{ paddingBottom: 6 }}>
              <h2 style={{ fontSize: "var(--text-base)", margin: 0 }}>Add to Featured</h2>
              <p className="small muted" style={{ margin: "4px 0 0" }}>Published laptops not yet featured{q ? ` matching “${q}”` : ""}.</p>
            </div>
            {pickable.length ? (
              <ul className="pick-list">
                {pickable.map((p) => (
                  <li key={p.id}>
                    {p.images[0] ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={p.images[0].thumbUrl || p.images[0].url} alt="" loading="lazy" />
                    ) : <span className="thumb" />}
                    <div style={{ minWidth: 0 }}>
                      <Link className="row-link" href={`/admin/products/view?id=${p.id}`}>{p.brand} {p.model}</Link>
                      <div className="small muted">{specLine(p)}{p.availability === "sold" ? " · SOLD" : ""}</div>
                    </div>
                    <button className="btn btn--secondary btn--sm" disabled={busy === p.id || atLimit} title={atLimit ? FEATURED_LIMIT_MESSAGE : undefined} onClick={() => act(p, "featured on the home page", () => setFeatured(p.id, true))}>
                      <IconStar style={{ width: 14, height: 14 }} /> Feature
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="panel__body muted small">No other published laptops to feature.</div>
            )}
          </>
        ) : rows.length === 0 ? (
          <div className="panel__body muted">
            {products.length === 0 ? <>No products yet. <Link href="/admin/products/edit">Add your first product</Link>.</> : "Nothing here."}
          </div>
        ) : (
          <div className="table-wrap">
            <table className="table table--cards">
              <thead>
                <tr>
                  <th></th>
                  <th>Product</th>
                  <th>Status</th>
                  <th className="num">Views</th>
                  <th className="num">Enquiry clicks</th>
                  <th>Added</th>
                  <th>Last updated</th>
                  <th style={{ textAlign: "right" }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((p) => {
                  const st = stats[p.id];
                  const dis = busy === p.id;
                  return (
                    <tr key={p.id}>
                      <td className="cell-img">
                        {p.images[0] ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img className="thumb" src={p.images[0].thumbUrl || p.images[0].url} alt="" loading="lazy" />
                        ) : (
                          <div className="thumb" />
                        )}
                      </td>
                      <td>
                        <Link href={`/admin/products/view?id=${p.id}`} className="row-link" title="View details">
                          {p.brand} {p.model}
                        </Link>
                        <div className="small muted">{specLine(p)}</div>
                      </td>
                      <td>
                        <div style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>
                          <span className={`badge badge--${p.status}`}>{p.status === "removed" ? "Removed" : p.status === "draft" ? "Draft" : "Published"}</span>
                          {p.availability === "sold" && <span className="badge badge--sold">Sold</span>}
                          {p.featured && <span className="badge badge--featured">Featured</span>}
                        </div>
                      </td>
                      <td className="num hide-sm">{nf(st?.views ?? 0)}</td>
                      <td className="num hide-sm">{nf(st?.enquiryClicks ?? 0)}</td>
                      <td className="hide-sm when">{fmtDate(p.createdAt, true)}</td>
                      <td className="hide-sm when">
                        {fmtDate(p.updatedAt, true)}
                        {p.availability === "sold" && p.soldAt && <small>Sold {fmtDate(p.soldAt, true)}</small>}
                        {p.status === "removed" && p.removedAt && <small>Removed {fmtDate(p.removedAt, true)}</small>}
                      </td>
                      <td className="cell-actions">
                        <div className="row-actions">
                          <Link className="btn btn--secondary btn--sm" href={`/admin/products/edit?id=${p.id}`}><IconEdit style={{ width: 14, height: 14 }} /> Edit</Link>
                          {p.status === "published" && p.availability === "available" && (
                            <button className="btn btn--secondary btn--sm" disabled={dis} onClick={() => act(p, "marked as sold", () => setAvailability(p.id, "sold"))}>Mark sold</button>
                          )}
                          {p.availability === "sold" && p.status !== "removed" && (
                            <button className="btn btn--secondary btn--sm" disabled={dis} onClick={() => act(p, "marked available", () => setAvailability(p.id, "available"))}>Mark available</button>
                          )}
                          {p.status === "published" && (
                            <button className="btn btn--secondary btn--sm" disabled={dis || (!p.featured && atLimit)} title={!p.featured && atLimit ? FEATURED_LIMIT_MESSAGE : undefined} onClick={() => act(p, p.featured ? "removed from featured" : "featured on the home page", () => setFeatured(p.id, !p.featured))}>
                              {p.featured ? "Unfeature" : "Feature"}
                            </button>
                          )}
                          {p.status !== "published" && (
                            <button className="btn btn--primary btn--sm" disabled={dis} onClick={() => act(p, "published", () => setStatus(p.id, "published", p))}>
                              {p.status === "removed" ? "Restore" : "Publish"}
                            </button>
                          )}
                          {p.status === "published" && (
                            <button className="btn btn--danger btn--sm" disabled={dis} onClick={() => act(p, "removed from the public catalogue", () => setStatus(p.id, "removed", p), `Remove "${p.brand} ${p.model}" from the public catalogue?\n\nIt stays in Removed / archived with its history, and can be restored later.`)}>
                              Remove
                            </button>
                          )}
                          {p.status !== "published" && (
                            <button className="btn btn--danger btn--sm" disabled={dis} onClick={() => act(p, "deleted permanently", () => deleteProductPermanently(p), `Permanently delete "${p.brand} ${p.model}" and its images?\n\nThis cannot be undone. Its view/enquiry history is kept.`)}>
                              Delete
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}
