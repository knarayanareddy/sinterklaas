import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import Snow from "@/components/Snow";
import "./globals.css";

export const metadata: Metadata = {
  title: "Pakjesavond Pandemonium: the Amsterdam Sinterklaas party game",
  description:
    "A teasing multiplayer party game set on the canals of Amsterdam. Play on your phones, steal points, dodge dares, and learn Dutch swear words the gezellige way.",
};

export const viewport: Viewport = { themeColor: "#0b1530", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className="antialiased">
        <Snow />
        <div className="relative z-10">{children}</div>
      </body>
    </html>
  );
}
