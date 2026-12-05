import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "Pakjesavond Pandemonium: Amsterdam Sinterklaas brawler-RPG",
  description:
    "A playable Amsterdam x Sinterklaas action RPG with powers, punishments, Dutch voices and swearing, and a live multiplayer present-grab arena.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className="bg-[#0b0720] text-indigo-50 antialiased">{children}</body>
    </html>
  );
}
