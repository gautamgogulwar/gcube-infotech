import Link from "next/link";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";

export default function NotFound() {
  return (
    <>
      <Header />
      <main id="main">
        <section className="section">
          <div className="container" style={{ textAlign: "center" }}>
            <span className="eyebrow">404</span>
            <h1>Page not found</h1>
            <p className="lead" style={{ margin: "0 auto 24px" }}>The page you&apos;re looking for doesn&apos;t exist or has moved.</p>
            <Link href="/" className="btn btn--primary">Back to home</Link>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
