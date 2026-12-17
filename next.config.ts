import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV === "development";

// Content Security Policy without nonces, so pages stay pre-rendered and fast.
// Razorpay Checkout needs its script, frames and API calls.
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline' https://checkout.razorpay.com${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https:",
  "font-src 'self' data:",
  `connect-src 'self' https://*.razorpay.com${isDev ? " ws: wss:" : ""}`,
  "frame-src https://api.razorpay.com https://checkout.razorpay.com",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  // Isolates the site from other windows; popups (Razorpay, WhatsApp) still work
  { key: "Cross-Origin-Opener-Policy", value: "same-origin-allow-popups" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(self \"https://checkout.razorpay.com\")" },
];

const nextConfig: NextConfig = {
  // Small self-contained server for Docker / VPS deployment.
  output: "standalone",
  cacheComponents: true,
  partialPrefetching: true,
  poweredByHeader: false,
  async headers() {
    const noIndex = [{ key: "X-Robots-Tag", value: "noindex, nofollow" }];
    return [
      { source: "/(.*)", headers: securityHeaders },
      // Private areas never appear on Google
      { source: "/admin/:path*", headers: noIndex },
      { source: "/account/:path*", headers: noIndex },
      { source: "/account", headers: noIndex },
      { source: "/api/:path*", headers: noIndex },
      { source: "/order/:path*", headers: noIndex },
    ];
  },
  images: {
    // Photos are saved with ready-made 640px/1200px copies (lib/image-variants.ts) and the loader picks one,
    // so the server never resizes images on request. That keeps small hosts (Render free: 0.1 CPU, 512 MB) fast.
    loader: "custom",
    loaderFile: "./lib/image-loader.ts",
  },
  experimental: {
    // Admin uploads several product photos per request.
    serverActions: { bodySizeLimit: "40mb" },
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
