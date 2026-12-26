"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { getCategory } from "@/config/categories";
import type { Product } from "@/lib/types";
import { trackProductView } from "@/lib/tracking";
import { AvailabilityBadge, CategoryBadge, ProductImageThumb } from "./ProductCard";
import { IconChevronLeft, IconChevronRight, IconExpand, IconX } from "./Icons";
import { Lightbox } from "./Lightbox";
import { WhatsAppButton } from "./WhatsAppButton";

/** Floating product-details overlay. Rendered over the catalogue so its scroll, search and filters stay intact. */
export function ProductModal({ product, onClose }: { product: Product; onClose: () => void }) {
  const [index, setIndex] = useState(0);
  const [viewer, setViewer] = useState(false);
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const cat = getCategory(product.category);
  const sold = product.availability === "sold";
  const images = product.images;
  const img = images[index];

  useEffect(() => {
    trackProductView(product);
  }, [product]);

  // Lock background scroll WITHOUT changing scroll position, restore focus on close.
  useEffect(() => {
    const prevFocus = document.activeElement as HTMLElement | null;
    document.documentElement.classList.add("no-scroll");
    closeRef.current?.focus();
    return () => {
      document.documentElement.classList.remove("no-scroll");
      prevFocus?.focus?.({ preventScroll: true });
    };
  }, []);

  const go = useCallback(
    (d: number) => images.length > 1 && setIndex((i) => (i + d + images.length) % images.length),
    [images.length],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      else if (e.key === "ArrowLeft") go(-1);
      else if (e.key === "ArrowRight") go(1);
      else if (e.key === "Tab" && dialogRef.current) {
        // simple focus trap
        const f = dialogRef.current.querySelectorAll<HTMLElement>("a[href],button:not([disabled])");
        if (!f.length) return;
        const first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, go]);

  // swipe between images on touch devices
  const touchX = useRef<number | null>(null);

  const rows = cat.fields
    .map((f) => {
      const v = product.specs[f.key];
      if (v === undefined || v === null || v === "") return null;
      return [f.label, f.format ? f.format(v) : String(v)] as const;
    })
    .filter(Boolean) as [string, string][];
  if (product.condition) rows.push(["Condition", product.condition]);
  if (product.showWarranty && product.warranty) rows.push(["Warranty", product.warranty]);

  const title = `${product.brand} ${product.model}`;

  return (
    <div className="modal-root" role="presentation">
      <div className="modal-backdrop" onClick={onClose} />
      <div className="modal" role="dialog" aria-modal="true" aria-labelledby="pdp-title" ref={dialogRef}>
        <button ref={closeRef} className="modal__close" onClick={onClose} aria-label="Close details">
          <IconX />
        </button>
        <div className="pdp">
          <div className="pdp__gallery">
            <div
              className="pdp__main-img"
              onTouchStart={(e) => (touchX.current = e.touches[0].clientX)}
              onTouchEnd={(e) => {
                if (touchX.current === null) return;
                const dx = e.changedTouches[0].clientX - touchX.current;
                if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1);
                touchX.current = null;
              }}
            >
              {img ? (
                // eslint-disable-next-line @next/next/no-img-element
                <>
                  <img src={img.url} alt={`${title} — image ${index + 1} of ${images.length}`} />
                  <button className="pdp__expand" onClick={() => setViewer(true)} aria-label="View image full screen" />
                  <span className="pdp__expand-hint" aria-hidden><IconExpand /> Enlarge</span>
                </>
              ) : (
                <ProductImageThumb product={product} />
              )}
              {img?.isStock && <span className="pdp__img-note">Representative model image</span>}
              {images.length > 1 && (
                <>
                  <button className="pdp__nav pdp__nav--prev" onClick={() => go(-1)} aria-label="Previous image"><IconChevronLeft /></button>
                  <button className="pdp__nav pdp__nav--next" onClick={() => go(1)} aria-label="Next image"><IconChevronRight /></button>
                </>
              )}
            </div>
            {images.length > 1 && (
              <div className="pdp__thumbs" role="group" aria-label="Product images">
                {images.map((im, i) => (
                  <button key={im.id} onClick={() => setIndex(i)} aria-current={i === index} aria-label={`Show image ${i + 1}`}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={im.thumbUrl || im.url} alt="" loading="lazy" />
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="pdp__info">
            <div className="pdp__badges">
              <CategoryBadge category={product.category} />
              <AvailabilityBadge availability={product.availability} />
            </div>
            <h2 id="pdp-title">{title}</h2>

            <table className="spec-table">
              <caption className="visually-hidden">Specifications</caption>
              <tbody>
                {rows.map(([k, v]) => (
                  <tr key={k}>
                    <th scope="row">{k}</th>
                    <td>{v}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            {product.description && <p className="pdp__desc">{product.description}</p>}

            <div className="pdp__cta">
              {sold ? (
                <>
                  <p className="note sold-note" style={{ margin: 0 }}>
                    <strong>This laptop has been sold.</strong> Message us and we&apos;ll tell you about similar laptops in stock.
                  </p>
                  <WhatsAppButton product={product} kind="similar" className="btn btn--secondary btn--block">
                    Ask about similar laptops
                  </WhatsAppButton>
                </>
              ) : (
                <>
                  <WhatsAppButton product={product} className="btn btn--whatsapp btn--block">
                    Enquire on WhatsApp
                  </WhatsAppButton>
                  <p className="small muted" style={{ margin: 0, textAlign: "center" }}>
                    Price, availability, warranty and testing details are shared on WhatsApp.
                  </p>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
      {viewer && (
        <Lightbox
          images={images}
          start={index}
          title={title}
          onClose={(i) => {
            setIndex(i);
            setViewer(false);
          }}
        />
      )}
    </div>
  );
}
