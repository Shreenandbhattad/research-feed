import type { Metadata } from "next";
import { Desktop } from "@/components/desktop/Desktop";
import { SearchView } from "@/components/search/SearchView";

export const metadata: Metadata = { title: "Search" };

export default async function SearchPage({ searchParams }: { searchParams: Promise<{ tab?: string; q?: string }> }) {
  const { tab, q } = await searchParams;
  return (
    <Desktop title="Search" active="search" closeHref="/">
      <SearchView
        initialTab={tab === "people" ? "people" : "posts"}
        initialQuery={typeof q === "string" ? q.slice(0, 200) : ""}
      />
    </Desktop>
  );
}
