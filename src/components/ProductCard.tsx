"use client";

import type React from "react";

import { formatGb, getCategory, laptopProcessor, laptopStorage } from "@/config/categories";
import { isPinnedFeatured } from "@/lib/products";
import type { Product } from "@/lib/types";
import { IconArrowRight, IconLaptop } from "./Icons";

export function ProductImageThumb({ product, size = "thumb" }: { product: Product; size?: "thumb" | "full" }) {
  const img = product.images[0];
  if (!img) {
    return (
      <div className="img-placeholder" aria-hidden>
        <IconLaptop />
      </div>
    );
  }
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={size === "thumb" ? img.thumbUrl || img.url : img.url} alt={`${product.brand} ${product.model}`} loading="lazy" decoding="async" width={640} height={480} />;
}

export function CategoryBadge({ category }: { category: string }) {
  const c = getCategory(category);
  return <span className={`badge badge--${c.badgeStyle}`}>{c.badge}</span>;
}

export function AvailabilityBadge({ availability }: { availability: Product["availability"] }) {
  return availability === "sold" ? <span className="badge badge--sold">Sold</span> : <span className="badge badge--available">Available</span>;
}

export function cardSpecs(p: Product): [string, string][] {
  const s = p.specs;
  return [
    ["Processor", [laptopProcessor(s), s.generation ? String(s.generation) : ""].filter(Boolean).join(", ")],
    ["RAM", s.ramGb ? formatGb(s.ramGb) : ""],
    ["Storage", laptopStorage(s)],
    ["Display", s.displaySize ? String(s.displaySize) : ""],
  ].filter(([, v]) => v) as [string, string][];
}

export function ProductCard({ product, onOpen, index = 0 }: { product: Product; onOpen: (p: Product) => void; index?: number }) {
  const sold = product.availability === "sold";
  return (
    <button
      type="button"
      className={`product-card${sold ? " is-sold" : ""}`}
      onClick={() => onOpen(product)}
      aria-label={`View details: ${product.brand} ${product.model}${sold ? " (sold)" : ""}`}
      aria-haspopup="dialog"
      data-spotlight
      style={{ "--i": index % 12 } as React.CSSProperties}
    >
      <div className="product-card__media">
        <ProductImageThumb product={product} />
        <div className="product-card__badges">
          {isPinnedFeatured(product) ? <span className="badge badge--featured">Featured</span> : <CategoryBadge category={product.category} />}
          {!sold && <AvailabilityBadge availability="available" />}
        </div>
        {sold && <div className="sold-ribbon">SOLD</div>}
      </div>
      <div className="product-card__body">
        <div className="product-card__brand">{product.brand}</div>
        <h3 className="product-card__title">{product.model}</h3>
        <dl className="spec-list">
          {cardSpecs(product).map(([k, v]) => (
            <div key={k} style={{ display: "contents" }}>
              <dt>{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
        </dl>
        <div className="product-card__foot">
          <span className="muted">{product.condition ? `Condition: ${product.condition}` : "\u00a0"}</span>
          <span className="product-card__more">
            Details <IconArrowRight />
          </span>
        </div>
      </div>
    </button>
  );
}

export function ProductCardSkeleton() {
  return (
    <div className="skeleton-card" aria-hidden>
      <div className="skeleton" />
      <div className="lines">
        <div className="skeleton" style={{ width: "40%" }} />
        <div className="skeleton" style={{ width: "80%", height: 16 }} />
        <div className="skeleton" style={{ width: "70%" }} />
        <div className="skeleton" style={{ width: "60%" }} />
      </div>
    </div>
  );
}
