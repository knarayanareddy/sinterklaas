import Landing from "@/components/Landing";
import { getHall } from "@/lib/game/engine";

export const dynamic = "force-dynamic";

export default async function Home() {
  let hall: Awaited<ReturnType<typeof getHall>> = [];
  try {
    hall = await getHall();
  } catch {
    hall = [];
  }
  return <Landing hall={hall} />;
}
