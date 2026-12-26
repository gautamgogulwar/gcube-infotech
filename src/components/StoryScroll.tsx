"use client";

import { useEffect, useRef, useState } from "react";
import { IconSearch } from "./Icons";

const steps = [
  {
    title: "Find your laptop",
    short: "Find",
    text: "Search by model or filter by brand, processor, generation, RAM and storage. Every listing is a laptop we actually have.",
  },
  {
    title: "Check every detail",
    short: "Check details",
    text: "Open any laptop to see its own photos and full specifications. Your place in the list, search and filters stay exactly where you left them.",
  },
  {
    title: "Ask us on WhatsApp",
    short: "Ask on WhatsApp",
    text: "One tap opens WhatsApp with the laptop's details already filled in. We reply with the price, availability and warranty.",
  },
];

/** Scrollytelling: a sticky phone mock whose screen follows the step currently in view. */
export function StoryScroll() {
  const [active, setActive] = useState(0);
  const [manual, setManual] = useState(false); // phones: stop auto-advancing once the visitor taps a step
  const refs = useRef<(HTMLDivElement | null)[]>([]);

  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) setActive(Number((e.target as HTMLElement).dataset.step));
      },
      { rootMargin: "-45% 0px -45% 0px" },
    );
    const narrow = window.matchMedia("(max-width: 860px)");
    const still = window.matchMedia("(prefers-reduced-motion: reduce)");
    // On narrow screens the phone isn't sticky, so cycle its screens gently instead.
    let timer: number | undefined;
    if (narrow.matches) {
      if (!still.matches && !manual) timer = window.setInterval(() => setActive((a) => (a + 1) % steps.length), 4200);
    } else refs.current.forEach((el) => el && io.observe(el));
    return () => {
      io.disconnect();
      window.clearInterval(timer);
    };
  }, [manual]);

  return (
    <div className="story">
      <div className="story__sticky" aria-hidden>
        <div className="story__device">
          <div className="story__screen">
            <div className={`story__frame${active === 0 ? " active" : ""}`}>
              <div className="mini-search"><IconSearch /> i5 11th gen 16gb</div>
              <div className="mini-chips"><span className="on">Dell</span><span className="on">16 GB</span><span>HP</span><span>Lenovo</span></div>
              {["Latitude 5420", "Latitude 7410", "Vostro 3510"].map((m) => (
                <div className="mini-card" key={m}><i /><div><b>Dell {m}</b>Intel Core i5 · 16 GB · 512 GB SSD</div></div>
              ))}
            </div>
            <div className={`story__frame${active === 1 ? " active" : ""}`}>
              <div className="mini-detail">
                <i />
                <b>Dell Latitude 5420</b>
                <div className="mini-row"><span>Processor</span><span>Core i5 · 11th Gen</span></div>
                <div className="mini-row"><span>RAM</span><span>16 GB</span></div>
                <div className="mini-row"><span>Storage</span><span>512 GB SSD</span></div>
                <div className="mini-row"><span>Display</span><span>14&quot;</span></div>
                <div className="mini-wa">Enquire on WhatsApp</div>
              </div>
            </div>
            <div className={`story__frame${active === 2 ? " active" : ""}`}>
              <div className="mini-chat">
                <div className="head">G-Cube Infotech</div>
                <div className="msg out">Hi G-Cube Infotech! I&apos;m interested in the Dell Latitude 5420 (Core i5 11th Gen, 16 GB, 512 GB SSD). Please share its price and availability.</div>
                <div className="msg in">Hello! Thanks for your enquiry — sharing the details now. 👋</div>
              </div>
            </div>
          </div>
        </div>
      </div>
      {/* Phones: step switcher + caption sit directly under the phone, as one unit. */}
      <div className="story__mobile">
        <div className="story__tabs" role="tablist" aria-label="How it works">
          {steps.map((s, i) => (
            <button
              key={s.title}
              type="button"
              role="tab"
              aria-selected={active === i}
              className={active === i ? "active" : undefined}
              onClick={() => { setManual(true); setActive(i); }}
            >
              <span>{i + 1}</span>{s.short}
            </button>
          ))}
        </div>
        <div className="story__caption" role="tabpanel" aria-live="polite">
          <h3>{steps[active].title}</h3>
          <p>{steps[active].text}</p>
        </div>
      </div>
      <div className="story__steps">
        {steps.map((s, i) => (
          <div
            key={s.title}
            data-step={i}
            ref={(el) => { refs.current[i] = el; }}
            className={`story__step${active === i ? " active" : ""}`}
          >
            <span className="story__num">0{i + 1}</span>
            <h3>{s.title}</h3>
            <p>{s.text}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
