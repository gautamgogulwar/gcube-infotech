"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { fetchAllProducts, fetchAllStats, fetchRecentEvents } from "@/lib/admin";
import type { ActivityEvent, Product, ProductStats } from "@/lib/types";
import { fmtDate, nf, timeAgo } from "@/components/admin/util";
import { IconExternal } from "@/components/Icons";

type Filter = "all" | "product_view" | "whatsapp_click";
type SortKey = "views" | "enquiryClicks" | "rate";

const enquiryLabel: Record<string, string> = {
  product: "Product enquiry",
  similar: "Similar to sold item",
  general: "General enquiry",
  none: "",
};

export default function Activity() {
  const [events, setEvents] = useState<ActivityEvent[] | null>(null);
  const [filter, setFilter] = useState<Filter>("all");
  const [stats, setStats] = useState<ProductStats[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [sort, setSort] = useState<SortKey>("enquiryClicks");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([fetchAllStats(), fetchAllProducts()]).then(([s, p]) => { setStats(s); setProducts(p); }).catch((e) => setError(e.message));
  }, []);

  useEffect(() => {
    setEvents(null);
    fetchRecentEvents(100, filter === "all" ? undefined : filter).then(setEvents).catch((e) => setError(e.message));
  }, [filter]);

  const table = useMemo(() => {
    const rows = stats.map((s) => {
      const p = products.find((x) => x.id === s.id);
      return { ...s, product: p, name: p ? `${p.brand} ${p.model}` : `${s.brand ?? ""} ${s.model ?? ""}`.trim(), rate: s.views ? s.enquiryClicks / s.views : 0 };
    });
    return rows.sort((a, b) => (b[sort] as number) - (a[sort] as number));
  }, [stats, products, sort]);
  const maxClicks = Math.max(1, ...table.map((r) => r.enquiryClicks));

  return (
    <>
      <div className="admin-head">
        <h1>Activity &amp; analytics</h1>
        <a className="btn btn--secondary btn--sm" href="https://analytics.google.com/" target="_blank" rel="noopener noreferrer">
          Visitors &amp; traffic sources (GA4) <IconExternal />
        </a>
      </div>
      {error && <div className="alert alert--error" style={{ marginBottom: 16 }}>{error}</div>}

      <section className="panel" style={{ marginBottom: 16 }}>
        <div className="panel__head">
          <h2>Product comparison</h2>
          <label className="small" style={{ display: "flex", gap: 8, alignItems: "center" }}>
            Sort by
            <select className="input" style={{ minHeight: 36, width: "auto", padding: "4px 8px" }} value={sort} onChange={(e) => setSort(e.target.value as SortKey)}>
              <option value="enquiryClicks">Enquiry clicks</option>
              <option value="views">Views</option>
              <option value="rate">Click rate</option>
            </select>
          </label>
        </div>
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Product</th>
                <th>Status</th>
                <th className="num">Views</th>
                <th className="num">Enquiry clicks</th>
                <th className="num">Click rate</th>
                <th style={{ width: "22%" }}></th>
              </tr>
            </thead>
            <tbody>
              {table.length === 0 && <tr><td colSpan={6} className="muted">No products yet.</td></tr>}
              {table.map((r) => (
                <tr key={r.id}>
                  <td>{r.product ? <Link href={`/admin/products/edit?id=${r.id}`}>{r.name}</Link> : <>{r.name} <span className="muted">(deleted)</span></>}</td>
                  <td>
                    {r.product && (
                      <span className={`badge badge--${r.product.availability === "sold" ? "sold" : r.product.status}`}>
                        {r.product.availability === "sold" ? "Sold" : r.product.status}
                      </span>
                    )}
                  </td>
                  <td className="num">{nf(r.views)}</td>
                  <td className="num">{nf(r.enquiryClicks)}</td>
                  <td className="num">{r.views ? `${Math.round(r.rate * 100)}%` : "—"}</td>
                  <td><div className="bar" title={`${r.enquiryClicks} clicks`}><span style={{ width: `${(r.enquiryClicks / maxClicks) * 100}%` }} /></div></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="panel">
        <div className="panel__head">
          <h2>Recent activity</h2>
          <span className="small muted">Latest 100</span>
        </div>
        <div className="panel__body" style={{ paddingBottom: 0 }}>
          <div className="tabs" role="tablist">
            {([["all", "All"], ["whatsapp_click", "WhatsApp clicks"], ["product_view", "Product views"]] as const).map(([k, l]) => (
              <button key={k} role="tab" aria-selected={filter === k} onClick={() => setFilter(k)}>{l}</button>
            ))}
          </div>
        </div>
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr><th>When</th><th>Activity</th><th>Product</th><th>Device</th></tr>
            </thead>
            <tbody>
              {events === null && <tr><td colSpan={4} className="muted">Loading…</td></tr>}
              {events?.length === 0 && <tr><td colSpan={4} className="muted">No activity recorded yet.</td></tr>}
              {events?.map((e) => (
                <tr key={e.id}>
                  <td title={fmtDate(e.createdAt, true)} style={{ whiteSpace: "nowrap" }}>{timeAgo(e.createdAt)}</td>
                  <td>
                    {e.type === "whatsapp_click" ? (
                      <><strong>WhatsApp click</strong><div className="small muted">{enquiryLabel[e.enquiryType]}</div></>
                    ) : (
                      "Product view"
                    )}
                  </td>
                  <td>{e.productName || <span className="muted">—</span>}</td>
                  <td style={{ textTransform: "capitalize" }}>{e.device}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="small muted" style={{ padding: "12px 18px", margin: 0 }}>
          Enquiry clicks record a tap on a WhatsApp button; they don&apos;t confirm a message was sent or a sale was made.
          No personal visitor information is stored.
        </p>
      </section>
    </>
  );
}
