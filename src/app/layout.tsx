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
  "Turn a simple, readable document into a beautiful family tree. Open source, private by design, and stored entirely in your browser.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "familyTree — Map the people who made you",
    template: "%s · familyTree",
  },
  description,
  applicationName: "familyTree",
  keywords: ["family tree", "genealogy", "markdown", "ftmd", "svg"],
  openGraph: {
    type: "website",
    title: "familyTree",
    description,
    url: "/",
    siteName: "familyTree",
  },
  twitter: {
    card: "summary_large_image",
    title: "familyTree",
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
