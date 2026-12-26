import type { Metadata, Viewport } from "next";
import "./globals.css";
import { Footer } from "@/components/Footer";
import { Navbar } from "@/components/Navbar";

export const metadata: Metadata = {
  title: { default: "TruthLens: See Beyond the Content. Verify the Truth.", template: "%s | TruthLens" },
  description:
    "TruthLens uses AI and trusted information sources to help you investigate images, verify claims, and identify potentially unsafe websites.",
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#FFFDF7" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="flex min-h-screen flex-col">
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-full focus:bg-solar focus:px-4 focus:py-2 focus:font-semibold">
          Skip to content
        </a>
        <Navbar />
        <main id="main" className="flex-1">{children}</main>
        <Footer />
      </body>
    </html>
  );
}
