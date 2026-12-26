"use client";

import Link from "next/link";
import type React from "react";
import { useCallback, useEffect, useRef, useState } from "react";
import { enabledCategories, formatGb, laptopProcessor, laptopStorage } from "@/config/categories";
import { fetchFeaturedProducts } from "@/lib/products";
import { firebaseConfigured } from "@/lib/firebase";
import type { Product } from "@/lib/types";
import { ProductImageThumb } from "./ProductCard";
import { ProductModal } from "./ProductModal";
import { IconArrowRight, IconChevronLeft, IconChevronRight, IconPause, IconPlay } from "./Icons";
import { WhatsAppButton } from "./WhatsAppButton";

const SPEED = 38; // px per second

function chips(p: Product) {
  const s = p.specs;
  return [laptopProcessor(s), s.ramGb ? `${formatGb(s.ramGb)} RAM` : "", laptopStorage(s)].filter(Boolean).slice(0, 3);
}

function ShowCard({ product, onOpen, clone }: { product: Product; onOpen: (p: Product) => void; clone?: boolean }) {
  const sold = product.availability === "sold";
  return (
    <button
      type="button"
      className={`show-card${sold ? " is-sold" : ""}`}
      onClick={() => onOpen(product)}
      aria-label={`View details: ${product.brand} ${product.model}${sold ? " (sold)" : ""}`}
      aria-haspopup="dialog"
      aria-hidden={clone || undefined}
      tabIndex={clone ? -1 : undefined}
      data-clone={clone ? "" : undefined}
    >
      <div className="show-card__media">
        <ProductImageThumb product={product} />
        {sold ? <span className="badge badge--sold">Sold</span> : <span className="badge badge--available">Available</span>}
      </div>
      <div className="show-card__body">
        <span className="show-card__brand">{product.brand}</span>
        <h3 className="show-card__title">{product.model}</h3>
        <div className="show-card__chips">{chips(product).map((c) => <span key={c}>{c}</span>)}</div>
        <span className="show-card__cta">View details <IconArrowRight /></span>
      </div>
    </button>
  );
}

/**
 * Homepage showcase: an endlessly, slowly moving rail of the admin's Featured laptops.
 * Pauses on hover, focus, touch, when off-screen, and with the Pause button; reduced-motion users get a
 * plain swipeable rail. Falls back to the latest arrivals when nothing is featured.
 */
export function FeaturedShowcase() {
  const [data, setData] = useState<{ items: Product[]; curated: boolean } | null>(null);
  const [open, setOpen] = useState<Product | null>(null);
  const [userPaused, setUserPaused] = useState(false);
  const [reduced, setReduced] = useState(false);
  const [loop, setLoop] = useState(false); // true once we know the rail is wider than the screen
  const rail = useRef<HTMLDivElement>(null);
  const hold = useRef({ hover: false, focus: false, touch: false, hidden: false, offscreen: true });
  const pos = useRef(0);
  const drag = useRef<{ x: number; left: number; moved: boolean } | null>(null);
  const suppressClick = useRef(false);
  const resumeTimer = useRef<number | undefined>(undefined);

  useEffect(() => {
    if (!firebaseConfigured) return setData({ items: [], curated: false });
    fetchFeaturedProducts(10).then(setData).catch(() => setData({ items: [], curated: false }));
  }, []);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  const items = data?.items ?? [];
  const canMove = !reduced && items.length >= 2;

  /** Width of one full set of cards (distance from the first card to its first clone). */
  const setWidth = useCallback(() => {
    const el = rail.current;
    const first = el?.querySelector<HTMLElement>(".show-card:not([data-clone])");
    const clone = el?.querySelector<HTMLElement>(".show-card[data-clone]");
    return first && clone ? clone.offsetLeft - first.offsetLeft : 0;
  }, []);

  // Decide whether there is enough content to loop (one set must be wider than the visible rail).
  useEffect(() => {
    const el = rail.current;
    if (!el || !canMove) return setLoop(false);
    const check = () => {
      const cards = el.querySelectorAll<HTMLElement>(".show-card:not([data-clone])");
      if (!cards.length) return setLoop(false);
      const last = cards[cards.length - 1];
      const span = last.offsetLeft + last.offsetWidth - cards[0].offsetLeft;
      setLoop(span > el.clientWidth * 0.85);
    };
    check();
    const ro = new ResizeObserver(check);
    ro.observe(el);
    return () => ro.disconnect();
  }, [canMove, items.length, setWidth]);

  // Visibility: pause while off-screen or the tab is hidden.
  useEffect(() => {
    const el = rail.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => (hold.current.offscreen = !e.isIntersecting), { threshold: 0.05 });
    io.observe(el);
    const vis = () => (hold.current.hidden = document.hidden);
    document.addEventListener("visibilitychange", vis);
    return () => {
      io.disconnect();
      document.removeEventListener("visibilitychange", vis);
    };
  }, [data]);

  // The motion loop.
  useEffect(() => {
    const el = rail.current;
    if (!el || !loop || userPaused) return;
    pos.current = el.scrollLeft;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(64, now - last);
      last = now;
      const h = hold.current;
      if (!(h.hover || h.focus || h.touch || h.hidden || h.offscreen || drag.current)) {
        const w = setWidth();
        // Re-sync if the visitor scrolled the rail themselves.
        if (Math.abs(el.scrollLeft - pos.current) > 2) pos.current = el.scrollLeft;
        pos.current += (SPEED * dt) / 1000;
        if (w > 0 && pos.current >= w) pos.current -= w;
        el.scrollLeft = pos.current;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [loop, userPaused, setWidth]);

  // Keep manual scrolling endless too.
  const onScroll = () => {
    const el = rail.current;
    if (!el || !loop) return;
    const w = setWidth();
    if (w > 0 && el.scrollLeft >= w) {
      el.scrollLeft -= w;
      pos.current = el.scrollLeft;
    }
  };

  const touchStart = () => {
    window.clearTimeout(resumeTimer.current);
    hold.current.touch = true;
  };
  const touchEnd = () => {
    window.clearTimeout(resumeTimer.current);
    resumeTimer.current = window.setTimeout(() => (hold.current.touch = false), 2500);
  };
  useEffect(() => () => window.clearTimeout(resumeTimer.current), []);

  // Mouse drag (touch uses native swiping).
  const onPointerDown = (e: React.PointerEvent) => {
    if (e.pointerType !== "mouse" || e.button !== 0 || !rail.current) return;
    drag.current = { x: e.clientX, left: rail.current.scrollLeft, moved: false };
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const d = drag.current;
    const el = rail.current;
    if (!d || !el) return;
    const dx = e.clientX - d.x;
    if (!d.moved && Math.abs(dx) > 6) {
      d.moved = true;
      el.classList.add("dragging");
      el.setPointerCapture(e.pointerId);
    }
    if (d.moved) el.scrollLeft = d.left - dx;
  };
  const endDrag = () => {
    const d = drag.current;
    drag.current = null;
    rail.current?.classList.remove("dragging");
    if (d?.moved) {
      suppressClick.current = true;
      window.setTimeout(() => (suppressClick.current = false), 50);
    }
  };

  const step = (dir: 1 | -1) => {
    const el = rail.current;
    const card = el?.querySelector<HTMLElement>(".show-card");
    if (!el || !card) return;
    const amount = card.offsetWidth + 20;
    if (dir < 0 && loop && el.scrollLeft < amount) {
      el.scrollLeft += setWidth(); // jump to the identical position in the clone set first
    }
    el.scrollBy({ left: dir * amount, behavior: reduced ? "auto" : "smooth" });
  };

  const openProduct = (p: Product) => {
    if (suppressClick.current) return;
    setOpen(p);
  };

  const catalogueHref = `/products/${enabledCategories[0].id}`;
  const curated = data?.curated ?? true;
  const moving = loop && !userPaused;

  return (
    <section className="showcase" aria-labelledby="featured-title">
      <div className="container">
        <div className="showcase__head" data-reveal>
          <div>
            <h2 id="featured-title">{curated ? "Featured laptops" : "Latest arrivals"}</h2>
            <p>{curated ? "A few machines we think deserve a closer look." : "The newest laptops in our catalogue."} Tap any laptop for its full specifications.</p>
          </div>
          <div className="showcase__controls">
            {items.length > 1 && (
              <>
                <button type="button" className="icon-btn" onClick={() => step(-1)} aria-label="Previous laptops"><IconChevronLeft /></button>
                {loop && (
                  <button
                    type="button"
                    className="icon-btn showcase__pause"
                    onClick={() => setUserPaused((v) => !v)}
                    aria-label={userPaused ? "Play the moving showcase" : "Pause the moving showcase"}
                    aria-pressed={userPaused}
                  >
                    {userPaused ? <IconPlay /> : <IconPause />}
                  </button>
                )}
                <button type="button" className="icon-btn" onClick={() => step(1)} aria-label="More laptops"><IconChevronRight /></button>
              </>
            )}
            <Link href={catalogueHref} className="btn btn--secondary">View all <IconArrowRight /></Link>
          </div>
        </div>
      </div>

      {data === null ? (
        <div className="rail" aria-hidden>
          {[0, 1, 2, 3, 4].map((i) => (
            <div key={i} className="show-card skeleton-card"><div className="skeleton" style={{ aspectRatio: "5/4" }} /><div className="lines"><div className="skeleton" /><div className="skeleton" style={{ width: "60%" }} /></div></div>
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="container">
          <div className="empty">
            <h3>Fresh stock is on its way</h3>
            <p className="muted">Message us on WhatsApp to hear what&apos;s available today.</p>
            <WhatsAppButton>Ask on WhatsApp</WhatsAppButton>
          </div>
        </div>
      ) : (
        <div
          ref={rail}
          className={`rail${loop ? "" : " rail--static"}`}
          data-moving={moving ? "true" : "false"}
          role="region"
          aria-roledescription="carousel"
          aria-label={curated ? "Featured laptops" : "Latest arrivals"}
          onScroll={onScroll}
          onMouseEnter={() => (hold.current.hover = true)}
          onMouseLeave={() => (hold.current.hover = false)}
          onFocus={() => (hold.current.focus = true)}
          onBlur={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget as Node)) hold.current.focus = false;
          }}
          onTouchStart={touchStart}
          onTouchEnd={touchEnd}
          onTouchCancel={touchEnd}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
          onClickCapture={(e) => {
            if (suppressClick.current) {
              e.preventDefault();
              e.stopPropagation();
            }
          }}
        >
          {items.map((p) => <ShowCard key={p.id} product={p} onOpen={openProduct} />)}
          {canMove && items.map((p) => <ShowCard key={`${p.id}-clone`} product={p} onOpen={openProduct} clone />)}
        </div>
      )}
      {open && <ProductModal key={open.id} product={open} onClose={() => setOpen(null)} />}
    </section>
  );
}
