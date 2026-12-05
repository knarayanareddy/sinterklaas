import type { Metadata, Viewport } from "next";
import Controller from "./Controller";

export const metadata: Metadata = { title: "Pakjesrace controller", robots: { index: false } };
export const viewport: Viewport = { width: "device-width", initialScale: 1, maximumScale: 1, userScalable: false, viewportFit: "cover", themeColor: "#120a24" };

export default async function PlayerPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  return <Controller code={code.toUpperCase().replace(/[^A-Z]/g, "").slice(0, 8)} />;
}
