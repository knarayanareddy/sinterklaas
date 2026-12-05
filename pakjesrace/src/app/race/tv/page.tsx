import type { Metadata } from "next";
import TvClient from "./TvClient";

export const metadata: Metadata = { title: "Pakjesrace TV" };

export default function TvPage() {
  return <TvClient />;
}
