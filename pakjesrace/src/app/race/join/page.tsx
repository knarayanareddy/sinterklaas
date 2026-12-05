import { redirect } from "next/navigation";

/** /race/join?code=ABCD → the controller page (handy when typing the code by hand). */
export default async function JoinRedirect({ searchParams }: { searchParams: Promise<{ code?: string }> }) {
  const { code } = await searchParams;
  const clean = String(code ?? "").toUpperCase().replace(/[^A-Z]/g, "").slice(0, 8);
  redirect(clean ? `/p/${clean}` : "/");
}
