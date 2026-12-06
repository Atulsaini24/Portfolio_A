import type { Metadata, Viewport } from "next";
import "@fontsource-variable/bricolage-grotesque/standard.css";
import "./globals.css";
import { site } from "@/data/site";

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL || site.url
  ),
  title: "Atul Saini – Full-stack developer and AI engineer",
  description: "Atul Saini builds systems end to end: a ride dispatcher on real city streets, a local-first whiteboard with hand-written CRDTs, an AI video editor and more.",
  applicationName: "Atul Saini Portfolio",
  authors: [{ name: "Atul Saini", url: "https://github.com/Atulsaini24" }],
  keywords: [
    "Atul Saini",
    "Full-Stack Developer",
    "AI Engineer",
    "Next.js",
    "React",
    "TypeScript",
    "Three.js",
    "WebGL",
    "Portfolio"
  ],
  openGraph: {
    title: "Atul Saini – Full-stack developer and AI engineer",
    description: "AI products built end to end, from the database to the last pixel of motion.",
    type: "website",
    siteName: "Atul Saini Portfolio",
    locale: "en_US",
    images: [
      {
        url: "/og.jpg",
        width: 1200,
        height: 630,
        alt: "Atul Saini, full-stack developer and AI engineer",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Atul Saini – Full-stack developer and AI engineer",
    description: "AI products built end to end, from the database to the last pixel of motion.",
    images: ["/og.jpg"],
    // Add creator: "@yourhandle" here if you use X/Twitter.
  },
  robots: {
    index: true,
    follow: true,
  },
};

export const viewport: Viewport = {
  themeColor: "#1E3422",
  colorScheme: "dark",
  viewportFit: "cover",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className="is-locked">
      <body>{children}</body>
    </html>
  );
}
