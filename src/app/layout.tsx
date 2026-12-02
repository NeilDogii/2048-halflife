import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "2048: Half-Life — Daily Decay Puzzle",
  description:
    "A daily seeded 2048 variant where high-value tiles decay if you stall. Beat the clock and share verifiable replay links.",
  keywords: ["2048", "puzzle game", "daily puzzle", "half-life", "web game"],
  openGraph: {
    title: "2048: Half-Life",
    description:
      "High-value tiles decay if you stall. Play today’s deterministic board and share your verified run.",
    type: "website",
  },
  twitter: {
    card: "summary",
    title: "2048: Half-Life",
    description:
      "High-value tiles decay if you stall. Play today’s deterministic board and share your verified run.",
  },
};

export const viewport: Viewport = {
  themeColor: "#111110",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased">{children}</body>
    </html>
  );
}
