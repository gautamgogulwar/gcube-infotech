"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { getCategory } from "@/config/categories";
import { fetchPublishedProducts } from "@/lib/products";
import { firebaseConfigured } from "@/lib/firebase";
import { matches, searchText } from "@/lib/search";
import type { Product } from "@/lib/types";
import { ProductCard, ProductCardSkeleton } from "./ProductCard";
import { ProductModal } from "./ProductModal";
import { IconChevronLeft, IconChevronRight, IconFilter, IconLaptop, IconSearch, IconX } from "./Icons";
import { WhatsAppButton } from "./WhatsAppButton";

/** Laptops per page (never more than 20). */
const PAGE_SIZE = 10; // never more than 20

type Indexed = Product & { _search: string };
type Selected = Record<string, string[]>;

interface Group {
  key: string;
  label: string;
  value: (p: Product) => string | undefined;
  format: (v: string) => string;
  numeric?: boolean;
}

function readUrl() {
  const sp = new URLSearchParams(window.location.search);
  const selected: Selected = {};
  sp.forEach((v, k) => {
    if (k !== "q" && k !== "product" && k !== "page" && v) selected[k] = v.split(",");
  });
  const page = Math.max(1, parseInt(sp.get("page") ?? "1", 10) || 1);
  return { q: sp.get("q") ?? "", selected, product: sp.get("product"), page };
}

function writeUrl(q: string, selected: Selected, product: string | null, mode: "replace" | "push", page = 1) {
  const sp = new URLSearchParams();
  if (q) sp.set("q", q);
  Object.entries(selected).forEach(([k, v]) => v.length && sp.set(k, v.join(",")));
  if (page > 1) sp.set("page", String(page));
  if (product) sp.set("product", product);
  const qs = sp.toString().replace(/%2C/g, ",");
  const url = `${window.location.pathname}${qs ? `?${qs}` : ""}`;
  if (url === `${window.location.pathname}${window.location.search}`) return;
  window.history[mode === "push" ? "pushState" : "replaceState"]({ ...window.history.state, gcProduct: product }, "", url);
}

export function Catalogue({ categoryId }: { categoryId: string }) {
  const category = getCategory(categoryId);
  const [products, setProducts] = useState<Indexed[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const [selected, setSelected] = useState<Selected>({});
  const [page, setPage] = useState(1);
  const [openId, setOpenId] = useState<string | null>(null);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const hydrated = useRef(false);

  const groups: Group[] = useMemo(
    () => [
      { key: "brand", label: "Brand", value: (p) => p.brand, format: (v) => v },
      ...category.fields
        .filter((f) => f.filter)
        .map<Group>((f) => ({
          key: f.key,
          label: f.label,
          numeric: f.type === "number",
          value: (p) => {
            const v = p.specs[f.key];
            return v === undefined || v === "" ? undefined : String(v);
          },
          format: (v) => (f.format ? f.format(f.type === "number" ? Number(v) : v) : v),
        })),
      {
        key: "availability",
        label: "Availability",
        value: (p) => p.availability,
        format: (v) => (v === "sold" ? "Sold" : "Available"),
      },
    ],
    [category],
  );

  // Initial state from URL (so shared links & back/forward restore search, filters and open product)
  useEffect(() => {
    const u = readUrl();
    setQ(u.q);
    setSelected(u.selected);
    setOpenId(u.product);
    setPage(u.page);
    hydrated.current = true;
    const onPop = () => {
      const s = readUrl();
      setOpenId(s.product);
      setPage(s.page);
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  useEffect(() => {
    if (!firebaseConfigured) {
      setProducts([]);
      setError("The catalogue is not connected yet.");
      return;
    }
    fetchPublishedProducts(category.id)
      .then((list) => setProducts(list.map((p) => ({ ...p, _search: searchText(p) }))))
      .catch((e) => {
        console.error(e);
        setError("We couldn't load the catalogue right now. Please refresh the page or contact us on WhatsApp.");
        setProducts([]);
      });
  }, [category.id]);

  // Keep URL in sync with search + filters (replace, so Back leaves the page rather than undoing each keystroke)
  useEffect(() => {
    if (!hydrated.current) return;
    const t = setTimeout(() => writeUrl(q.trim(), selected, openId, "replace", page), 250);
    return () => clearTimeout(t);
  }, [q, selected, openId, page]);

  const passes = useCallback(
    (p: Indexed, skipKey?: string) =>
      matches(p, q) &&
      groups.every((g) => {
        if (g.key === skipKey) return true;
        const sel = selected[g.key];
        if (!sel?.length) return true;
        const v = g.value(p);
        return v !== undefined && sel.includes(v);
      }),
    [q, selected, groups],
  );

  const results = useMemo(() => (products ?? []).filter((p) => passes(p)), [products, passes]);

  const facets = useMemo(() => {
    const out: Record<string, { value: string; count: number }[]> = {};
    for (const g of groups) {
      const counts = new Map<string, number>();
      for (const p of products ?? []) {
        const v = g.value(p);
        if (v === undefined) continue;
        if (!counts.has(v)) counts.set(v, 0);
        if (passes(p, g.key)) counts.set(v, counts.get(v)! + 1);
      }
      // keep selected values visible even if 0
      (selected[g.key] ?? []).forEach((v) => !counts.has(v) && counts.set(v, 0));
      out[g.key] = [...counts.entries()]
        .map(([value, count]) => ({ value, count }))
        .sort((a, b) => (g.numeric ? Number(a.value) - Number(b.value) : a.value.localeCompare(b.value)));
    }
    return out;
  }, [products, groups, passes, selected]);

  const toggle = (key: string, value: string) => {
    setPage(1);
    setSelected((s) => {
      const cur = new Set(s[key] ?? []);
      if (cur.has(value)) cur.delete(value);
      else cur.add(value);
      const next = { ...s, [key]: [...cur] };
      if (!next[key].length) delete next[key];
      return next;
    });
  };

  const clearAll = () => {
    setPage(1);
    setSelected({});
    setQ("");
  };

  const activeChips = Object.entries(selected).flatMap(([k, vals]) => {
    const g = groups.find((x) => x.key === k);
    return vals.map((v) => ({ key: k, value: v, label: g ? g.format(v) : v }));
  });

  const openProduct = (p: Product) => {
    setOpenId(p.id);
    writeUrl(q.trim(), selected, p.id, "push", page);
  };

  const closeProduct = useCallback(() => {
    setOpenId(null);
    if (window.history.state?.gcProduct) window.history.back();
    else writeUrl(q.trim(), selected, null, "replace", page);
  }, [q, selected, page]);

  // ---- pagination ----
  const pageCount = Math.max(1, Math.ceil(results.length / PAGE_SIZE));
  const current = products ? Math.min(page, pageCount) : page;
  const pageItems = results.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);
  const resultsTop = useRef<HTMLDivElement>(null);
  const goToPage = (n: number) => {
    const next = Math.min(Math.max(1, n), pageCount);
    if (next === current) return;
    setPage(next);
    writeUrl(q.trim(), selected, null, "push", next);
    const top = resultsTop.current;
    if (top) {
      const y = top.getBoundingClientRect().top + window.scrollY - 96;
      window.scrollTo({ top: Math.max(0, y), behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    }
  };

  const openProductObj = openId ? products?.find((p) => p.id === openId) : undefined;

  useEffect(() => {
    document.documentElement.classList.toggle("no-scroll", filtersOpen);
  }, [filtersOpen]);

  const filterPanel = (
    <aside className={`filters glass${filtersOpen ? " open" : ""}`} aria-label="Filters" id="filters">
      <div className="filters__head">
        <h2>Filters</h2>
        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          {activeChips.length > 0 && (
            <button className="link-btn small" onClick={() => { setSelected({}); setPage(1); }}>
              Clear all
            </button>
          )}
          <button className="close-filters" onClick={() => setFiltersOpen(false)} aria-label="Close filters">
            <IconX />
          </button>
        </div>
      </div>
      <div className="filters__body">
        {groups.map((g) =>
          facets[g.key]?.length ? (
            <div className="filter-group" key={g.key}>
              <fieldset>
                <legend>
                  {g.label}
                  {facets[g.key].length > 4 && <span className="filter-group__n">{facets[g.key].length} options</span>}
                </legend>
                <div
                  className={`filter-options${facets[g.key].length > 4 ? " is-scroll" : ""}`}
                  tabIndex={facets[g.key].length > 4 ? -1 : undefined}
                >
                {facets[g.key].map(({ value, count }) => (
                  <label className="check" key={value}>
                    <input
                      type="checkbox"
                      checked={selected[g.key]?.includes(value) ?? false}
                      onChange={() => toggle(g.key, value)}
                    />
                    {g.format(value)}
                    <span className="count">{count}</span>
                  </label>
                ))}
                </div>
              </fieldset>
            </div>
          ) : null,
        )}
        {products && products.length === 0 && <div className="filter-group muted small">Filters appear when products are listed.</div>}
      </div>
      <div className="filters__foot">
        <button className="btn btn--secondary" onClick={() => { setSelected({}); setPage(1); }}>Reset</button>
        <button className="btn btn--primary" onClick={() => setFiltersOpen(false)}>
          Show {results.length} result{results.length === 1 ? "" : "s"}
        </button>
      </div>
    </aside>
  );

  return (
    <div className="catalogue">
      {filterPanel}
      {filtersOpen && <div className="backdrop" onClick={() => setFiltersOpen(false)} />}

      <div className="catalogue__main">
        <div className="toolbar">
          <div className="search" role="search">
            <IconSearch />
            <label htmlFor="catalogue-search" className="visually-hidden">Search laptops</label>
            <input
              id="catalogue-search"
              type="search"
              value={q}
              onChange={(e) => { setQ(e.target.value); setPage(1); }}
              placeholder="Search brand, model, processor, RAM, storage…"
              autoComplete="off"
              enterKeyHint="search"
            />
            {q && (
              <button className="clear" onClick={() => { setQ(""); setPage(1); }} aria-label="Clear search">
                <IconX />
              </button>
            )}
          </div>
          <button className="btn btn--secondary filters-btn" onClick={() => setFiltersOpen(true)} aria-controls="filters" aria-expanded={filtersOpen}>
            <IconFilter /> Filters{activeChips.length ? ` (${activeChips.length})` : ""}
          </button>
        </div>

        {activeChips.length > 0 && (
          <div className="active-filters">
            {activeChips.map((c) => (
              <span className="chip" key={`${c.key}-${c.value}`}>
                {c.label}
                <button onClick={() => toggle(c.key, c.value)} aria-label={`Remove filter ${c.label}`}>
                  <IconX />
                </button>
              </span>
            ))}
          </div>
        )}

        {products === null ? (
          <div className="product-grid" aria-busy="true" aria-label="Loading products">
            {Array.from({ length: 6 }).map((_, i) => (
              <ProductCardSkeleton key={i} />
            ))}
          </div>
        ) : error ? (
          <div className="empty">
            <IconLaptop />
            <h3>{error}</h3>
            <WhatsAppButton>Chat on WhatsApp</WhatsAppButton>
          </div>
        ) : products.length === 0 ? (
          <div className="empty">
            <IconLaptop />
            <h3>New stock is being added</h3>
            <p className="muted">Message us on WhatsApp to ask what&apos;s currently available.</p>
            <WhatsAppButton>Ask on WhatsApp</WhatsAppButton>
          </div>
        ) : (
          <>
            <div className="result-meta" aria-live="polite" ref={resultsTop}>
              <span>
                {results.length === 0 ? (
                  "No laptops found"
                ) : (
                  <>
                    Showing <strong>{(current - 1) * PAGE_SIZE + 1}–{Math.min(current * PAGE_SIZE, results.length)}</strong> of{" "}
                    <strong>{results.length}</strong> {results.length === 1 ? "laptop" : "laptops"}
                  </>
                )}
                {q.trim() && <> for “{q.trim()}”</>}
              </span>
              {pageCount > 1 && <span className="result-meta__page">Page {current} of {pageCount}</span>}
            </div>
            {results.length === 0 ? (
              <div className="empty">
                <IconSearch />
                <h3>No laptops match your search</h3>
                <p className="muted">Try fewer filters or a different term — or tell us what you need on WhatsApp.</p>
                <div style={{ display: "flex", gap: 10, justifyContent: "center", flexWrap: "wrap" }}>
                  <button className="btn btn--secondary" onClick={clearAll}>Clear search &amp; filters</button>
                  <WhatsAppButton>Ask on WhatsApp</WhatsAppButton>
                </div>
              </div>
            ) : (
              <div className="product-grid">
                {pageItems.map((p, i) => (
                  <ProductCard key={p.id} product={p} index={i} onOpen={openProduct} />
                ))}
              </div>
            )}
            {pageCount > 1 && <Pagination page={current} count={pageCount} onChange={goToPage} />}
          </>
        )}
      </div>

      {openProductObj && <ProductModal key={openProductObj.id} product={openProductObj} onClose={closeProduct} />}
    </div>
  );
}

/** 1 … 4 5 [6] 7 8 … 20 — compact page list. */
function pageList(page: number, count: number, span: number): (number | "gap")[] {
  const out: (number | "gap")[] = [];
  const lo = Math.max(2, page - span);
  const hi = Math.min(count - 1, page + span);
  out.push(1);
  if (lo > 2) out.push("gap");
  for (let i = lo; i <= hi; i++) out.push(i);
  if (hi < count - 1) out.push("gap");
  if (count > 1) out.push(count);
  return out;
}

function Pagination({ page, count, onChange }: { page: number; count: number; onChange: (n: number) => void }) {
  return (
    <nav className="pagination" aria-label="Catalogue pages">
      <button className="pagination__step" onClick={() => onChange(page - 1)} disabled={page === 1} aria-label="Previous page">
        <IconChevronLeft /> <span>Previous</span>
      </button>
      <ol className="pagination__pages pagination__pages--wide">
        {pageList(page, count, 2).map((n, i) =>
          n === "gap" ? (
            <li key={`g${i}`} aria-hidden className="pagination__gap">…</li>
          ) : (
            <li key={n}>
              <button onClick={() => onChange(n)} aria-current={n === page ? "page" : undefined} aria-label={`Page ${n}`}>{n}</button>
            </li>
          ),
        )}
      </ol>
      <ol className="pagination__pages pagination__pages--narrow">
        {pageList(page, count, 0).map((n, i) =>
          n === "gap" ? (
            <li key={`g${i}`} aria-hidden className="pagination__gap">…</li>
          ) : (
            <li key={n}>
              <button onClick={() => onChange(n)} aria-current={n === page ? "page" : undefined} aria-label={`Page ${n}`}>{n}</button>
            </li>
          ),
        )}
      </ol>
      <button className="pagination__step" onClick={() => onChange(page + 1)} disabled={page === count} aria-label="Next page">
        <span>Next</span> <IconChevronRight />
      </button>
    </nav>
  );
}
