import { redirect } from "next/navigation";

// Keep saved links and login return paths working after moving search home.
export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; tab?: string }>;
}) {
  const { q, tab } = await searchParams;
  const params = new URLSearchParams({ search: tab === "people" ? "people" : "research" });
  if (typeof q === "string") params.set("q", q.slice(0, 100));
  redirect("/?" + params);
}
