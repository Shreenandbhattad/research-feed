import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArticleBody } from "@/components/article/ArticleBody";
import { Desktop } from "@/components/desktop/Desktop";
import { SANDBOX_ITEMS } from "@/lib/sandbox/items";

type Props = { params: Promise<{ slug: string }> };

function find(slug: string) {
  return SANDBOX_ITEMS.find((item) => item.id === `sandbox:${slug}` && item.article);
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const item = find((await params).slug);
  return { title: item ? item.title : "Article" };
}

export default async function ReadPage({ params }: Props) {
  const item = find((await params).slug);
  if (!item?.article) notFound();
  return (
    <Desktop title="Read" active="home" closeHref="/">
      <article className="bg-[#f6f4ef] px-5 py-6 text-black sm:px-8">
        <div className="mx-auto max-w-[38rem]">
          <ArticleBody src={item.article} />
        </div>
      </article>
    </Desktop>
  );
}
