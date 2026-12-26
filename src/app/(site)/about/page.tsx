import type { Metadata } from "next";
import Link from "next/link";
import { enabledCategories } from "@/config/categories";
import { site } from "@/config/site";
import { WhatsAppButton } from "@/components/WhatsAppButton";
import { IconArrowRight, IconBuilding, IconChat, IconCheck, IconList, IconPin, IconShield } from "@/components/Icons";

export const metadata: Metadata = {
  title: "About Us",
  description: `${site.name} is a Pune-based IT hardware business focused on refurbished laptops, backed by ${site.association.name}, ${site.association.location}.`,
  alternates: { canonical: "/about" },
};

const commitments = [
  { t: "Every listing is a real laptop", d: "Each laptop is listed individually, with its own photos and specifications and marked SOLD once it's gone." },
  { t: "Details for the exact machine", d: "Condition, warranty and testing details vary from laptop to laptop, so we share them for the specific one you ask about." },
  { t: "No hidden pricing games", d: "Prices aren't published online. Ask on WhatsApp and you'll get the current price for that laptop, directly from us." },
  { t: "A real person replies", d: "Enquiries go straight to our WhatsApp Business number, so you're talking to the people who sell the laptop." },
];

export default function AboutPage() {
  const catalogueHref = `/products/${enabledCategories[0].id}`;
  const city = site.locationShort.split(",")[0];
  const assocCity = site.association.location.split(",")[0];
  const i = (n: number) => ({ "--i": n }) as React.CSSProperties;

  return (
    <>
      <section className="page-hero">
        <div className="container">
          <nav className="breadcrumb" aria-label="Breadcrumb"><Link href="/">Home</Link> / <span>About Us</span></nav>
          <h1 data-reveal>Practical laptops, sold by people you can talk to.</h1>
          <p className="lead" data-reveal style={i(1)}>
            {site.name} is an IT hardware business from {site.locationShort}. We start with refurbished laptops for students,
            professionals, offices and small businesses, and we&apos;re backed by {site.association.name}, {assocCity}.
          </p>
          <div className="stat-row" data-reveal style={i(2)}>
            <div><strong>{city}</strong><span>Where we operate</span></div>
            <div><strong>Refurbished laptops</strong><span>Our first category</span></div>
            <div><strong>{site.association.name}</strong><span>Our association, {assocCity}</span></div>
          </div>
        </div>
      </section>

      <section className="section section--alt" aria-labelledby="who-title">
        <div className="container">
          <div className="row g-5 align-items-start">
            <div className="col-lg-6 prose" data-reveal>
              <h2 id="who-title">Practical computing, without paying for brand-new</h2>
              <p>
                {site.name} sells IT hardware from {city}. Our first focus is refurbished laptops — practical machines for students,
                working professionals, offices and small businesses who want dependable computing without the cost of new hardware.
              </p>
              <p>
                This website is our live shop window: browse what&apos;s in stock, open any laptop to see its details, and message us
                about it on WhatsApp. Because every refurbished laptop is different, we discuss price, warranty and testing for the
                specific laptop you choose rather than making blanket promises.
              </p>
            </div>
            <div className="col-lg-6">
              <ul className="commit-list">
                {commitments.map((c, n) => (
                  <li key={c.t} data-reveal style={i(n)}>
                    <span className="tick"><IconCheck /></span>
                    <div><strong>{c.t}</strong><span>{c.d}</span></div>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      <section className="section" aria-labelledby="assoc-title">
        <div className="container">
          <div className="trust-band" data-reveal>
            <div className="seal">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/brand/gc-sym-01-navy.svg" alt="" width={84} height={86} className="logo-light-only" />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/brand/gc-sym-02-silver.svg" alt="" width={84} height={86} className="logo-dark-only" />
            </div>
            <div>
              <h2 id="assoc-title">Backed by {site.association.name}</h2>
              <p>
                {site.name} is backed by {site.association.name}, an established computer business in {site.association.location}.
                When you buy from us, you&apos;re dealing with a team that has an established computer business behind it.
              </p>
              <div className="trust-locations">
                <div><IconPin /><p style={{ margin: 0 }}><strong>{site.name}</strong><span>{site.locationShort}</span></p></div>
                <div><IconBuilding /><p style={{ margin: 0 }}><strong>{site.association.name}</strong><span>{site.association.location}</span></p></div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="section section--alt" aria-labelledby="how-title">
        <div className="container">
          <div className="section-head" data-reveal>
            <h2 id="how-title">How buying from us works</h2>
          </div>
          <div className="offer-grid">
            {[
              { icon: <IconList />, t: "We list what we have", d: "Each laptop is photographed and its specifications recorded before it goes live in the catalogue." },
              { icon: <IconChat />, t: "You ask about a laptop", d: "One tap on “Enquire on WhatsApp” sends us the laptop's details, so we know exactly which one you mean." },
              { icon: <IconShield />, t: "We confirm the details", d: "We reply with the price, availability, condition and any warranty for that laptop, before you decide." },
            ].map((s, n) => (
              <div className="offer" key={s.t} data-reveal style={i(n)}>
                <span className="icon">{s.icon}</span>
                <h3>{s.t}</h3>
                <p>{s.d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section" aria-labelledby="vision-title">
        <div className="container">
          <div className="row g-5">
            <div className="col-lg-5" data-reveal>
              <h2 id="vision-title">Starting with laptops. Growing into IT hardware.</h2>
              <p className="lead">
                Refurbished laptops are where we begin. Over time we plan to bring more categories of IT hardware to the same
                simple, ask-us-directly experience.
              </p>
            </div>
            <div className="col-lg-7">
              <div className="timeline">
                <div className="timeline__item now" data-reveal>
                  <span className="timeline__tag">Today</span>
                  <h3>Refurbished laptops</h3>
                  <p>A browsable catalogue of the laptops we have in stock, with WhatsApp enquiries for every model.</p>
                </div>
                <div className="timeline__item" data-reveal style={i(1)}>
                  <span className="timeline__tag">Next</span>
                  <h3>More IT hardware</h3>
                  <p>Additional product categories, added to the same catalogue as they become available.</p>
                </div>
                <div className="timeline__item" data-reveal style={i(2)}>
                  <span className="timeline__tag">Always</span>
                  <h3>The same honest approach</h3>
                  <p>Real listings, clear specifications, and details confirmed directly with you for each product.</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="section section--tight">
        <div className="container">
          <div className="promo" data-reveal>
            <div>
              <h2>Have a question for us?</h2>
              <p>Browse the laptops in stock, or message us on WhatsApp. We&apos;re happy to help you find the right one.</p>
            </div>
            <div className="actions">
              <WhatsAppButton className="btn btn--signal btn--lg">Chat on WhatsApp</WhatsAppButton>
              <Link href={catalogueHref} className="btn btn--ghost-light btn--lg">Browse laptops <IconArrowRight /></Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
