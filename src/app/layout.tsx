import type { Metadata } from "next";
import { Anton, Oswald, Inter } from "next/font/google";
import "./globals.css";

// Manus brand fonts: Anton (display headlines), Oswald (labels/mono), Inter (body).
const anton = Anton({
  weight: "400",
  variable: "--font-anton",
  subsets: ["latin"],
  display: "swap",
});

const oswald = Oswald({
  weight: ["500", "600", "700"],
  variable: "--font-oswald",
  subsets: ["latin"],
  display: "swap",
});

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Turn4 — Grassroots Racing Lives Here",
  description: "Live results, points standings, and driver profiles for dirt oval kart tracks.",
  icons: {
    icon: "https://boycaubsdmyptpitutkg.supabase.co/storage/v1/object/public/Brand/turn4-logo.png",
    shortcut: "https://boycaubsdmyptpitutkg.supabase.co/storage/v1/object/public/Brand/turn4-logo.png",
    apple: "https://boycaubsdmyptpitutkg.supabase.co/storage/v1/object/public/Brand/turn4-logo.png",
  },
  openGraph: {
    images: ["https://boycaubsdmyptpitutkg.supabase.co/storage/v1/object/public/Brand/turn4-logo.png"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${anton.variable} ${oswald.variable} ${inter.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-background text-foreground font-sans">{children}</body>
    </html>
  );
}
