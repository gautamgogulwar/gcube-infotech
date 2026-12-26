"use client";

import { useEffect, useRef, useState } from "react";
import { fetchPublishedProductsOnce } from "@/lib/products";
import { firebaseConfigured } from "@/lib/firebase";
import { IconLaptop, IconWhatsApp } from "./Icons";

/**
 * The hero's G-Cube: a real 3-D cube built with CSS. The front face shows how many laptops are in stock
 * right now (counted from the live catalogue), the side invites a WhatsApp chat, the top carries the G mark.
 * It tilts gently towards the pointer.
 */
export function HeroCube() {
  const [count, setCount] = useState<number | null>(null);
  const cube = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!firebaseConfigured) return;
    fetchPublishedProductsOnce()
      .then((all) => setCount(all.filter((p) => p.availability === "available").length))
      .catch(() => setCount(null));
  }, []);

  useEffect(() => {
    const el = cube.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches || !window.matchMedia("(pointer: fine)").matches) return;
    const hero = el.closest(".hero") as HTMLElement | null;
    if (!hero) return;
    let raf = 0;
    const move = (e: PointerEvent) => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const r = hero.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - 0.5;
        const y = (e.clientY - r.top) / r.height - 0.5;
        el.style.setProperty("--tx", `${(x * 26).toFixed(2)}deg`);
        el.style.setProperty("--ty", `${(-y * 16).toFixed(2)}deg`);
      });
    };
    const leave = () => {
      el.style.setProperty("--tx", "0deg");
      el.style.setProperty("--ty", "0deg");
    };
    hero.addEventListener("pointermove", move);
    hero.addEventListener("pointerleave", leave);
    return () => {
      cancelAnimationFrame(raf);
      hero.removeEventListener("pointermove", move);
      hero.removeEventListener("pointerleave", leave);
    };
  }, []);

  const hasCount = count !== null && count > 0;
  const label = hasCount ? `${count} ${count === 1 ? "laptop" : "laptops"} in stock right now` : "Refurbished laptops in stock";

  return (
    <div className="cube-stage" role="img" aria-label={label}>
      <div className="cube-float">
        <div className="cube" ref={cube}>
          <div className="cube__face cube__face--front">
            {hasCount ? <span className="cube__num">{count}</span> : <IconLaptop className="cube__wa" />}
            <span className="cube__label">{hasCount ? `${count === 1 ? "laptop" : "laptops"} in stock right now` : "Refurbished laptops in stock"}</span>
          </div>
          <div className="cube__face cube__face--right">
            <IconWhatsApp className="cube__wa" />
            <span className="cube__right-title">Ask us on WhatsApp</span>
          </div>
          <div className="cube__face cube__face--top">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/brand/gc-sym-01-navy.svg" alt="" width={120} height={123} className="logo-light-only" />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/brand/gc-sym-02-silver.svg" alt="" width={120} height={123} className="logo-dark-only" />
          </div>
        </div>
      </div>
    </div>
  );
}
