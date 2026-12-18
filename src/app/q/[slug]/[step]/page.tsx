import { notFound } from "next/navigation";
import { Desktop } from "@/components/desktop/Desktop";
import { QuestionView } from "@/components/feed/QuestionView";
import { seedPost } from "@/lib/feed/reading";
import { cache } from "react";
import { editionById } from "@/lib/feed/catalog";
import { pilots, steps, storyFor } from "@/lib/pilot";

type Params = { slug: string; step: string };
export const dynamicParams = true;

export function generateStaticParams() {
  return pilots.flatMap((p) => steps(p).map((q) => ({ slug: p.slug, step: q.key })));
}

const resolve = cache(async (slug: string, step: string) => {
  const original = pilots.find((p) => p.slug === slug);
  const item = original
    ? seedPost(original.id)
    : slug.startsWith("studio-")
      ? await editionById(slug.slice(7))
      : undefined;
  if (!item) notFound();
  const pilot = storyFor(item);
  if (!pilot || pilot.slug !== slug) notFound();
  const question = steps(pilot).find((q) => q.key === step);
  if (!question) notFound();
  return { pilot, question, item };
});

export async function generateMetadata({ params }: { params: Promise<Params> }) {
  const { slug, step } = await params;
  const { question } = await resolve(slug, step);
  return {
    title: question.question,
    description:
      "choices" in question
        ? "Make a private prediction, then see the evidence on cite."
        : "Explore the evidence and the next question on cite.",
  };
}

export default async function Page({ params }: { params: Promise<Params> }) {
  const { slug, step } = await params;
  const { pilot, question, item } = await resolve(slug, step);
  return (
    <Desktop active="home" title={"choices" in question ? "Make a call" : "Research trail"} closeHref="/">
      <QuestionView key={pilot.slug + question.key} item={item} step={question.key} />
    </Desktop>
  );
}
