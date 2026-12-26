import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { categories } from "@/config/categories";
import { site } from "@/config/site";
import { Catalogue } from "@/components/Catalogue";
import Link from "next/link";

export const dynamicParams = false;

export function generateStaticParams() {
  return categories.filter((c) => c.enabled).map((c) => ({ category: c.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ category: string }> }): Promise<Metadata> {
  const { category } = await params;
  const c = categories.find((x) => x.id === category);
  if (!c) return {};
  return {
    title: `${c.name} in Pune`,
    description: `${c.intro} ${site.name}, ${site.locationShort}.`,
    alternates: { canonical: `/products/${c.id}` },
  };
}

export default async function CategoryPage({ params }: { params: Promise<{ category: string }> }) {
  const { category } = await params;
  const c = categories.find((x) => x.id === category && x.enabled);
  if (!c) notFound();
  return (
    <>
      <section className="page-hero">
        <div className="container">
          <nav className="breadcrumb" aria-label="Breadcrumb">
            <Link href="/">Home</Link> / <span>{c.name}</span>
          </nav>
          <h1>{c.name}</h1>
          <p className="lead" style={{ margin: 0 }}>{c.intro}</p>
        </div>
      </section>
      <section className="section" style={{ paddingTop: 32 }}>
        <div className="container">
          <Catalogue categoryId={c.id} />
        </div>
      </section>
    </>
  );
}
