"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { ProductImage } from "@/lib/types";
import { IconChevronLeft, IconChevronRight, IconX, IconZoomIn, IconZoomOut } from "./Icons";

/**
 * Full-screen image viewer. Keyboard (←/→/Esc), swipe, click-to-zoom, thumbnails.
 * Captures keys while open so the parent overlay doesn't also react.
 */
export function Lightbox({
  images,
  start = 0,
  title,
  onClose,
}: {
  images: ProductImage[];
  start?: number;
  title: string;
  onClose: (lastIndex: number) => void;
}) {
  const [index, setIndex] = useState(start);
  const [zoom, setZoom] = useState(false);
  const [origin, setOrigin] = useState("50% 50%");
  const rootRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const touch = useRef<{ x: number; y: number } | null>(null);
  const n = images.length;
  const img = images[index];

  const go = useCallback(
    (d: number) => {
      if (n < 2) return;
      setZoom(false);
      setIndex((i) => (i + d + n) % n);
    },
    [n],
  );
  const close = useCallback(() => onClose(index), [onClose, index]);

  useEffect(() => {
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      // stop the product overlay underneath from handling the same key
      e.stopImmediatePropagation();
      if (e.key === "Escape") close();
      else if (e.key === "ArrowLeft") go(-1);
      else if (e.key === "ArrowRight") go(1);
      else if (e.key === "Tab" && rootRef.current) {
        const f = rootRef.current.querySelectorAll<HTMLElement>("button:not([disabled])");
        if (!f.length) return;
        const first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [close, go]);

  // keep the active thumbnail in view (scroll only the strip — scrollIntoView would also move the page behind)
  useEffect(() => {
    const strip = rootRef.current?.querySelector<HTMLElement>(".lightbox__thumbs");
    const btn = strip?.querySelector<HTMLElement>(`[data-i="${index}"]`);
    if (strip && btn) strip.scrollTo({ left: btn.offsetLeft - strip.clientWidth / 2 + btn.clientWidth / 2, behavior: "smooth" });
  }, [index]);

  if (!img) return null;

  return (
    <div className="lightbox" role="dialog" aria-modal="true" aria-label={`${title} — image viewer`} ref={rootRef}>
      <div className="lightbox__bar">
        <div style={{ minWidth: 0, display: "flex", alignItems: "center" }}>
          <span className="lightbox__title">{title}</span>
          {n > 1 && <span className="lightbox__counter" aria-live="polite">{index + 1} / {n}</span>}
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          <button className="lightbox__btn" onClick={() => setZoom((z) => !z)} aria-label={zoom ? "Zoom out" : "Zoom in"} aria-pressed={zoom}>
            {zoom ? <IconZoomOut /> : <IconZoomIn />}
          </button>
          <button ref={closeRef} className="lightbox__btn" onClick={close} aria-label="Close image viewer">
            <IconX />
          </button>
        </div>
      </div>

      <div
        className="lightbox__stage"
        onClick={(e) => e.target === e.currentTarget && close()}
        onTouchStart={(e) => (touch.current = { x: e.touches[0].clientX, y: e.touches[0].clientY })}
        onTouchEnd={(e) => {
          if (!touch.current || zoom) return;
          const dx = e.changedTouches[0].clientX - touch.current.x;
          const dy = e.changedTouches[0].clientY - touch.current.y;
          if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) go(dx < 0 ? 1 : -1);
          else if (dy > 90 && Math.abs(dy) > Math.abs(dx)) close(); // swipe down to close
          touch.current = null;
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          key={img.id}
          src={img.url}
          alt={`${title} — image ${index + 1} of ${n}`}
          className={zoom ? "zoomed" : undefined}
          style={{ transform: zoom ? "scale(2)" : undefined, transformOrigin: origin }}
          onClick={(e) => {
            const r = e.currentTarget.getBoundingClientRect();
            setOrigin(`${((e.clientX - r.left) / r.width) * 100}% ${((e.clientY - r.top) / r.height) * 100}%`);
            setZoom((z) => !z);
          }}
          onMouseMove={(e) => {
            if (!zoom) return;
            const r = e.currentTarget.getBoundingClientRect();
            // getBoundingClientRect includes the scale; map back to 0–100%
            setOrigin(`${((e.clientX - r.left) / r.width) * 100}% ${((e.clientY - r.top) / r.height) * 100}%`);
          }}
          draggable={false}
        />
        {n > 1 && (
          <>
            <button className="lightbox__btn lightbox__prev" onClick={() => go(-1)} aria-label="Previous image"><IconChevronLeft /></button>
            <button className="lightbox__btn lightbox__next" onClick={() => go(1)} aria-label="Next image"><IconChevronRight /></button>
          </>
        )}
      </div>

      {n > 1 && (
        <div className="lightbox__thumbs" role="group" aria-label="Images">
          {images.map((im, i) => (
            <button key={im.id} data-i={i} onClick={() => { setZoom(false); setIndex(i); }} aria-current={i === index} aria-label={`Show image ${i + 1}`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={im.thumbUrl || im.url} alt="" loading="lazy" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
