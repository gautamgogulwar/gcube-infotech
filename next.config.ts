import type { NextConfig } from "next";

// Static export: the whole site is plain HTML/JS/CSS, served from Firebase Hosting.
// All live data (products, settings, analytics) is read from Firebase in the browser.
const nextConfig: NextConfig = {
  output: "export",
  trailingSlash: false,
  images: { unoptimized: true },
  reactStrictMode: true,
};

export default nextConfig;
