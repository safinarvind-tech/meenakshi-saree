import type { Metadata, Viewport } from "next";
import { Cormorant_Garamond, Jost } from "next/font/google";
import "./globals.css";

// Fonts from the design handoff (Dec 2026): Cormorant Garamond for headings, Jost for everything else.
const heading = Cormorant_Garamond({
  variable: "--font-heading",
  subsets: ["latin"],
  weight: ["500", "600"],
  style: ["normal", "italic"],
});
const body = Jost({ variable: "--font-body", subsets: ["latin"], weight: ["300", "400", "500", "600"] });

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
  title: {
    default: "Sri Meenakshi Silk House — Handwoven Kanchipuram Silk Sarees",
    template: "%s · Sri Meenakshi Silk House",
  },
  description:
    "Handwoven Kanchipuram silk sarees with pure zari, sourced directly from weaver families since 1972. Silk Mark certified. Free shipping across India.",
  icons: { icon: "/brand/logo-icon-plum.png", apple: "/brand/logo-icon-plum.png" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#3a1638",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en-IN" className={`${heading.variable} ${body.variable} h-full`}>
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
