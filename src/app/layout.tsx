import type { Metadata, Viewport } from "next";
import { Bebas_Neue, Outfit } from "next/font/google";
import { LanguageProvider } from "@/components/LanguageProvider";
import "./globals.css";

const outfit = Outfit({
  subsets: ["latin"],
  variable: "--font-outfit",
});

const bebas = Bebas_Neue({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-bebas",
});

const siteTitle = "QuoteChecker — Don't Overpay for Car Repairs";
const siteDescription =
  "Check a dealer repair quote against Inland Empire and Orange County benchmarks. Drivers pay $0. Local shops bid to beat the price. You pay the shop directly.";
const siteUrl = process.env.QUOTECHECKER_PUBLIC_URL || "https://quotechecker-production.up.railway.app";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: siteTitle,
  description: siteDescription,
  applicationName: "QuoteChecker",
  icons: {
    icon: [{ url: "/app-icon.png", type: "image/png", sizes: "512x512" }],
    apple: [{ url: "/app-icon.png", sizes: "512x512" }],
  },
  manifest: "/manifest.json",
  appleWebApp: { capable: true, title: "QuoteChecker", statusBarStyle: "black-translucent" },
  openGraph: {
    title: siteTitle,
    description: siteDescription,
    type: "website",
    url: "/",
    siteName: "QuoteChecker",
    images: [{ url: "/og-preview.png", width: 1200, height: 630, alt: "QuoteChecker overcharge scorecard preview" }],
  },
  twitter: {
    card: "summary_large_image",
    title: siteTitle,
    description: siteDescription,
    images: ["/og-preview.png"],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#07090d",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className={`${outfit.variable} ${bebas.variable}`}>
        <LanguageProvider>{children}</LanguageProvider>
      </body>
    </html>
  );
}
