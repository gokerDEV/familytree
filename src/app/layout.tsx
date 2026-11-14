import type { Metadata, Viewport } from "next";
import { Figtree, Geist_Mono, Outfit } from "next/font/google";
import "./globals.css";
import { SITE_URL } from "@/lib/site";
import { cn } from "@/lib/utils";

const figtreeHeading = Figtree({
  subsets: ["latin", "latin-ext"],
  variable: "--font-heading",
});

const outfit = Outfit({
  subsets: ["latin", "latin-ext"],
  variable: "--font-sans",
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin", "latin-ext"],
});

const description =
  "Write your family tree in plain markdown (FTMD) and get a printable SVG family tree instantly. Everything stays in your browser.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "Family Tree — Markdown to printable family tree",
    template: "%s · Family Tree",
  },
  description,
  applicationName: "Family Tree",
  keywords: ["family tree", "genealogy", "markdown", "ftmd", "svg"],
  openGraph: {
    type: "website",
    title: "Family Tree",
    description,
    url: "/",
    siteName: "Family Tree",
  },
  twitter: {
    card: "summary_large_image",
    title: "Family Tree",
    description,
  },
};

export const viewport: Viewport = {
  themeColor: "#ffffff",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={cn(
        "h-full",
        "antialiased",
        geistMono.variable,
        "font-sans",
        outfit.variable,
        figtreeHeading.variable,
      )}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
