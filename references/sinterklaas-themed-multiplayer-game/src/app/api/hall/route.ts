import { getHall } from "@/lib/game/engine";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    return Response.json({ hall: await getHall() });
  } catch {
    return Response.json({ hall: [] });
  }
}
