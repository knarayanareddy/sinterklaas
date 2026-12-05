import { NextResponse } from "next/server";
import { topFame } from "@/lib/game/store";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({ fame: await topFame(8) });
}
