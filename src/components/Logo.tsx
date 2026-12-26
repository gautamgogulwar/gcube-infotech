import Link from "next/link";

// Official G-Cube Infotech lockups (vectorised from the approved master artwork).
// "auto" shows the navy lockup in light mode and the reversed (silver/white) lockup in dark mode.
type Variant = "auto" | "primary" | "reversed";

export function Logo({ variant = "auto", height = 40, href = "/" }: { variant?: Variant; height?: number; href?: string | null }) {
  const w = Math.round(height * 2.873);
  /* eslint-disable @next/next/no-img-element */
  const img =
    variant === "auto" ? (
      <>
        <img className="logo-light-only" src="/brand/gc-01-primary-horizontal.svg" alt="G-Cube Infotech" width={w} height={height} />
        <img className="logo-dark-only" src="/brand/gc-02-reversed-horizontal.svg" alt="G-Cube Infotech" width={w} height={height} />
      </>
    ) : (
      <img
        src={variant === "primary" ? "/brand/gc-01-primary-horizontal.svg" : "/brand/gc-02-reversed-horizontal.svg"}
        alt="G-Cube Infotech"
        width={w}
        height={height}
      />
    );
  /* eslint-enable @next/next/no-img-element */
  if (!href) return <span className="logo">{img}</span>;
  return (
    <Link href={href} className="logo" aria-label="G-Cube Infotech — home">
      {img}
    </Link>
  );
}
