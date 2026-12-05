import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "Pakjesboot Panic — the Sinterklaas party game",
  description:
    "A multiplayer Amsterdam & Sinterklaas party game with powers, punishments, roast poems and Dutch swear words.",
};

export const viewport: Viewport = {
  themeColor: "#0c1633",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className="antialiased">{children}</body>
    </html>
  );
}
