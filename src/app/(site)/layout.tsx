import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { MobileDock } from "@/components/MobileDock";
import { site } from "@/config/site";

const orgJsonLd = {
  "@context": "https://schema.org",
  "@type": "ComputerStore",
  name: site.name,
  url: site.url,
  logo: `${site.url}/brand/gc-sym-01-navy.svg`,
  image: `${site.url}/og-image.png`,
  description: site.description,
  address: { "@type": "PostalAddress", addressLocality: "Pune", addressRegion: "Maharashtra", addressCountry: "IN" },
  areaServed: "IN",
};

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <a href="#main" className="skip-link">Skip to content</a>
      <Header />
      <main id="main">{children}</main>
      <Footer />
      <MobileDock />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(orgJsonLd) }} />
    </>
  );
}
