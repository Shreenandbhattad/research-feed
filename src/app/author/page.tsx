import type { Metadata } from "next";
import { Desktop } from "@/components/desktop/Desktop";
import { AuthorView } from "@/components/authors/AuthorView";
import { getAuthorPage } from "@/lib/openalex/author";

export const dynamic = "force-dynamic";

type Props = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

function nameFrom(value: string | string[] | undefined): string {
  const raw = Array.isArray(value) ? value[0] : value;
  return (raw ?? "").trim().slice(0, 120);
}

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const name = nameFrom((await searchParams).name);
  return { title: name || "Author" };
}

export default async function AuthorPage({ searchParams }: Props) {
  const name = nameFrom((await searchParams).name);
  const page = name ? await getAuthorPage(name) : null;
  return (
    <Desktop title={page?.name ?? (name || "Author")} active="home" closeHref="/">
      <AuthorView query={name} page={page} />
    </Desktop>
  );
}
