import Link from "next/link";
import type React from "react";
import { enabledCategories } from "@/config/categories";
import { site } from "@/config/site";
import { FeaturedShowcase } from "@/components/FeaturedShowcase";
import { HeroCube } from "@/components/HeroCube";
import { StoryScroll } from "@/components/StoryScroll";
import { WhatsAppButton } from "@/components/WhatsAppButton";
import { IconArrowRight, IconBuilding, IconChat, IconFilter, IconLaptop, IconList, IconPin, IconShield } from "@/components/Icons";

const d = (i: number) => ({ "--i": i }) as React.CSSProperties;

export default function HomePage() {
  const catalogueHref = `/products/${enabledCategories[0].id}`;
  const city = site.locationShort.split(",")[0];
  const assocCity = site.association.location.split(",")[0];
  return (
    <>
      <section className="hero" aria-labelledby="hero-title">
        <div className="container">
          <div>
            <h1 id="hero-title" data-reveal>Good laptops, ready for their next desk.</h1>
            <p className="lead" data-reveal style={d(1)}>
              Refurbished laptops from {site.name}, {site.locationShort}. Browse what&apos;s in stock, compare the specifications,
              then ask us on WhatsApp for the price, availability and warranty.
            </p>
            <div className="hero-actions" data-reveal style={d(2)}>
              <Link href={catalogueHref} className="btn btn--primary btn--lg">
                Browse laptops <IconArrowRight />
              </Link>
              <WhatsAppButton className="btn btn--secondary btn--lg">Chat on WhatsApp</WhatsAppButton>
            </div>
            <p className="hero-backed" data-reveal style={d(3)}>
              <IconBuilding style={{ width: 22, height: 22, flexShrink: 0 }} />
              <span>Backed by <strong>{site.association.name}</strong>, {assocCity}</span>
            </p>
          </div>
          <HeroCube />
        </div>
      </section>

      <FeaturedShowcase />

      <section className="section section--alt" aria-labelledby="how-title">
        <div className="container">
          <div className="section-head" data-reveal>
            <h2 id="how-title">From browsing to buying, in three steps</h2>
          </div>
          <StoryScroll />
        </div>
      </section>

      <section className="section" aria-labelledby="why-title">
        <div className="container">
          <div className="section-head" data-reveal>
            <div>
              <h2 id="why-title">A straightforward way to buy a refurbished laptop</h2>
              <p>
                {site.name} is a {city}-based IT hardware business. The catalogue shows the laptops we actually have, each with
                its own photos and specifications.
              </p>
            </div>
            <Link href="/about" className="btn btn--secondary">About us <IconArrowRight /></Link>
          </div>
          <ul className="points">
            <li data-reveal>
              <span className="icon"><IconLaptop /></span>
              <h3>Every listing is a real laptop</h3>
              <p>What you see is what we have. Sold laptops are clearly marked, so you never chase one that&apos;s gone.</p>
            </li>
            <li data-reveal style={d(1)}>
              <span className="icon"><IconFilter /></span>
              <h3>Search the way you talk</h3>
              <p>Type “i5 16gb”, or filter by brand, processor, generation, RAM and storage.</p>
            </li>
            <li data-reveal style={d(2)}>
              <span className="icon"><IconList /></span>
              <h3>Specifications side by side</h3>
              <p>Processor, memory, storage, display and condition, laid out the same way for every laptop.</p>
            </li>
            <li data-reveal style={d(3)}>
              <span className="icon"><IconChat /></span>
              <h3>Talk to a person</h3>
              <p>Enquiries go straight to our WhatsApp Business number, with the laptop&apos;s details already filled in.</p>
            </li>
            <li data-reveal style={d(4)}>
              <span className="icon"><IconShield /></span>
              <h3>Answers before you buy</h3>
              <p>Price, availability and warranty are confirmed with you directly for each laptop.</p>
            </li>
            <li data-reveal style={d(5)}>
              <span className="icon"><IconPin /></span>
              <h3>Local to {city}</h3>
              <p>We operate from {site.locationShort}. You deal directly with us, not with a marketplace seller.</p>
            </li>
          </ul>
        </div>
      </section>

      <section className="section section--tight" aria-labelledby="trust-title">
        <div className="container">
          <div className="trust-band" data-reveal>
            <div className="seal">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/brand/gc-sym-01-navy.svg" alt="" width={84} height={86} className="logo-light-only" />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/brand/gc-sym-02-silver.svg" alt="" width={84} height={86} className="logo-dark-only" />
            </div>
            <div>
              <h2 id="trust-title">Backed by {site.association.name}, {assocCity}</h2>
              <p>
                {site.name} operates from {city} and is backed by {site.association.name}, an established computer business
                in {site.association.location}.
              </p>
              <div className="trust-locations">
                <div><IconPin /><p style={{ margin: 0 }}><strong>{site.name}</strong><span>{site.locationShort}</span></p></div>
                <div><IconBuilding /><p style={{ margin: 0 }}><strong>{site.association.name}</strong><span>{site.association.location}</span></p></div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="section" aria-labelledby="contact-title">
        <div className="container">
          <div className="promo" data-reveal>
            <div>
              <h2 id="contact-title">Looking for something specific?</h2>
              <p>
                Tell us your budget, processor, RAM or screen size and we&apos;ll tell you what we have. Enquiries go straight to
                our WhatsApp Business number.
              </p>
            </div>
            <div className="actions">
              <WhatsAppButton className="btn btn--signal btn--lg">Chat on WhatsApp</WhatsAppButton>
              <Link href={catalogueHref} className="btn btn--ghost-light btn--lg">Browse laptops</Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
