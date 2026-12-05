import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "Pakjesavond Pandemonium | The Dutch Sinterklaas Party Game",
  description:
    "A chaotic multiplayer party game full of Dutch roasts, powers, punishments, swear words and Sinterklaas poems. Gezellig, gemeen en gek.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#121c4a",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className="antialiased">{children}</body>
    </html>
  );
}
