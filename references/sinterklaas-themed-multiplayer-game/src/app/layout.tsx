import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "Sint Ahoy! De Grote Pakjesavond Party",
  description:
    "A multiplayer Sinterklaas party game set in Amsterdam: powers, punishments, Dutch phrases, insults and famous Dutchies.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#14246b",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className="antialiased">{children}</body>
    </html>
  );
}
