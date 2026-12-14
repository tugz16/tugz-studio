import type { Metadata, Viewport } from "next";
import { Inter, Rajdhani, Space_Grotesk } from "next/font/google";
import { siteUrl } from "@/lib/siteUrl";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
// Optional headline fonts: only downloaded when the owner selects one in the editor.
const rajdhani = Rajdhani({ subsets: ["latin"], weight: ["700"], variable: "--font-rajdhani", display: "swap", preload: false });
const grotesk = Space_Grotesk({ subsets: ["latin"], weight: ["700"], variable: "--font-grotesk", display: "swap", preload: false });

export const metadata: Metadata = { metadataBase: new URL(siteUrl) };
export const viewport: Viewport = { themeColor: "#080E18", colorScheme: "dark" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    // The intro script in app/page.tsx marks <html> before React loads.
    <html lang="en" suppressHydrationWarning className={`${inter.variable} ${rajdhani.variable} ${grotesk.variable}`}>
      <body>{children}</body>
    </html>
  );
}
