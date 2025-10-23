import type { NextConfig } from "next";

// Derive basePath from environment (set in CI for GitHub Pages)
const rawBasePath = process.env.NEXT_PUBLIC_BASE_PATH || "";
const normalizedBasePath = rawBasePath && rawBasePath !== "/" ? rawBasePath : "";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // Static export for GitHub Pages
  output: "export",
  trailingSlash: true,
  images: { unoptimized: true },
  // Apply basePath only when provided
  ...(normalizedBasePath ? { basePath: normalizedBasePath, assetPrefix: `${normalizedBasePath}/` } : {}),
  turbopack: {
    // Keep default settings; migrated from experimental.turbo
  },
};

export default nextConfig;


