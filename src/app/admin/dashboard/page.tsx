"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { fetchAllProducts, fetchAllStats, fetchEventCounts } from "@/lib/admin";
import type { Product, ProductStats } from "@/lib/types";
import { IconActivity, IconBox, IconExternal, IconPlus } from "@/components/Icons";
import { fmtDate, nf } from "@/components/admin/util";

type Counts = Awaited<ReturnType<typeof fetchEventCounts>>;

export default function Dashboard() {
  const [products, setProducts] = useState<Product[] | null>(null);
  const [stats, setStats] = useState<ProductStats[]>([]);
  const [counts, setCounts] = useState<Counts | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([fetchAllProducts(), fetchAllStats()])
      .then(([p, s]) => { setProducts(p); setStats(s); })
      .catch((e) => setError(e.message));
    fetchEventCounts().then(setCounts).catch((e) => console.warn("event counts", e));
  }, []);

  if (error) return <div className="alert alert--error">{error}</div>;
  if (!products) return <div className="center-screen"><div className="spinner" /></div>;

  const live = products.filter((p) => p.status === "published");
  const active = live.filter((p) => p.availability === "available").length;
  const sold = products.filter((p) => p.availability === "sold" && p.status !== "draft").length;
  const drafts = products.filter((p) => p.status === "draft").length;
  const productViews = stats.reduce((a, s) => a + s.views, 0);
  const productClicks = stats.reduce((a, s) => a + s.enquiryClicks, 0);
  const name = (s: ProductStats) => {
    const p = products.find((x) => x.id === s.id);
    return p ? `${p.brand} ${p.model}` : `${s.brand ?? ""} ${s.model ?? ""}`.trim() || s.id;
  };
  const exists = (id: string) => products.some((p) => p.id === id);
  const mostViewed = [...stats].filter((s) => s.views > 0).sort((a, b) => b.views - a.views).slice(0, 5);
  const mostEnquired = [...stats].filter((s) => s.enquiryClicks > 0).sort((a, b) => b.enquiryClicks - a.enquiryClicks).slice(0, 5);
  const recent = [...products].sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0)).slice(0, 5);
  const totalDevices = counts ? counts.devices.mobile + counts.devices.tablet + counts.devices.desktop : 0;
  const pct = (n: number) => (totalDevices ? Math.round((n / totalDevices) * 100) : 0);

  return (
    <>
      <div className="admin-head">
        <h1>Dashboard</h1>
      </div>

      <div className="quick-actions">
        <Link href="/admin/products/edit" className="btn btn--primary"><IconPlus /> Add new product</Link>
        <Link href="/admin/products" className="btn btn--secondary"><IconBox /> Manage inventory</Link>
        <Link href="/admin/activity" className="btn btn--secondary"><IconActivity /> View product activity</Link>
        <a href="https://analytics.google.com/" target="_blank" rel="noopener noreferrer" className="btn btn--secondary">
          <IconExternal /> View analytics (GA4)
        </a>
      </div>

      <div className="stats">
        <div className="stat">
          <div className="label">Active products</div>
          <div className="value">{nf(active)}</div>
          <div className="sub">Published &amp; available{drafts ? ` · ${drafts} draft${drafts > 1 ? "s" : ""}` : ""}</div>
        </div>
        <div className="stat">
          <div className="label">Sold products</div>
          <div className="value">{nf(sold)}</div>
          <div className="sub">Marked as sold</div>
        </div>
        <div className="stat">
          <div className="label">Product views</div>
          <div className="value">{nf(productViews)}</div>
          <div className="sub">{counts ? `${nf(counts.last7Views)} in the last 7 days` : "Unique per visit"}</div>
        </div>
        <div className="stat">
          <div className="label">WhatsApp enquiry clicks</div>
          <div className="value">{nf(productClicks + (counts?.generalClicks ?? 0))}</div>
          <div className="sub">
            {nf(productClicks)} product · {counts ? nf(counts.generalClicks) : "…"} general
            {counts ? ` · ${nf(counts.last7Clicks)} in 7 days` : ""}
          </div>
        </div>
      </div>

      <div className="admin-grid">
        <section className="panel">
          <div className="panel__head"><h2>Recently added</h2><Link href="/admin/products" className="small">All</Link></div>
          <ul className="rank">
            {recent.length === 0 && <li className="muted">No products yet.</li>}
            {recent.map((p) => (
              <li key={p.id}>
                <Link href={`/admin/products/edit?id=${p.id}`}>{p.brand} {p.model}</Link>
                <span className="muted">{fmtDate(p.createdAt)}</span>
              </li>
            ))}
          </ul>
        </section>
        <section className="panel">
          <div className="panel__head"><h2>Most viewed</h2></div>
          <ul className="rank">
            {mostViewed.length === 0 && <li className="muted">No views recorded yet.</li>}
            {mostViewed.map((s) => (
              <li key={s.id}>
                {exists(s.id) ? <Link href={`/admin/products/edit?id=${s.id}`}>{name(s)}</Link> : <span>{name(s)} <span className="muted">(deleted)</span></span>}
                <span className="n">{nf(s.views)}</span>
              </li>
            ))}
          </ul>
        </section>
        <section className="panel">
          <div className="panel__head"><h2>Most enquired</h2></div>
          <ul className="rank">
            {mostEnquired.length === 0 && <li className="muted">No enquiry clicks recorded yet.</li>}
            {mostEnquired.map((s) => (
              <li key={s.id}>
                {exists(s.id) ? <Link href={`/admin/products/edit?id=${s.id}`}>{name(s)}</Link> : <span>{name(s)} <span className="muted">(deleted)</span></span>}
                <span className="n">{nf(s.enquiryClicks)}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <div className="admin-grid admin-grid--2" style={{ marginTop: 16 }}>
        <section className="panel">
          <div className="panel__head"><h2>Devices</h2><span className="small muted">All recorded activity</span></div>
          <div className="panel__body">
            {!counts ? (
              <p className="muted small">Loading…</p>
            ) : totalDevices === 0 ? (
              <p className="muted small" style={{ margin: 0 }}>No activity recorded yet.</p>
            ) : (
              (["mobile", "desktop", "tablet"] as const).map((d) => (
                <div key={d} style={{ marginBottom: 12 }}>
                  <div style={{ display: "flex", justifyContent: "space-between" }} className="small">
                    <span style={{ textTransform: "capitalize" }}>{d}</span>
                    <span className="n">{pct(counts.devices[d])}% · {nf(counts.devices[d])}</span>
                  </div>
                  <div className="bar"><span style={{ width: `${pct(counts.devices[d])}%` }} /></div>
                </div>
              ))
            )}
          </div>
        </section>
        <section className="panel">
          <div className="panel__head"><h2>About these numbers</h2></div>
          <div className="panel__body small" style={{ color: "var(--color-text-secondary)" }}>
            <p>
              <strong>Product views</strong> count each time a visitor opens a product&apos;s details (once per visit).
              <strong> Enquiry clicks</strong> count taps on a WhatsApp button — the site can&apos;t see whether a message
              was actually sent, so these are not confirmed enquiries or sales.
            </p>
            <p style={{ margin: 0 }}>
              Total visitors, traffic sources and page-level stats are in Google Analytics. Your own browser is
              excluded from these counts after you sign in here.
            </p>
          </div>
        </section>
      </div>
    </>
  );
}
