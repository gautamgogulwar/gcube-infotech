import type { Metadata } from "next";
import Link from "next/link";
import { site } from "@/config/site";
import { ContactDetails } from "./ContactDetails";

export const metadata: Metadata = {
  title: "Contact Us",
  description: `Contact ${site.name} on WhatsApp for prices, availability and warranty details. ${site.locationShort}.`,
  alternates: { canonical: "/contact" },
};

export default function ContactPage() {
  return (
    <>
      <section className="page-hero">
        <div className="container">
          <nav className="breadcrumb" aria-label="Breadcrumb"><Link href="/">Home</Link> / <span>Contact</span></nav>
          <h1 data-reveal>Talk to us</h1>
          <p className="lead" style={{ margin: 0 }}>
            WhatsApp is the quickest way to reach us, or write to us by email. Ask about prices, availability, warranty, delivery or anything else.
          </p>
        </div>
      </section>
      <section className="section">
        <div className="container">
          <ContactDetails />
        </div>
      </section>
    </>
  );
}
