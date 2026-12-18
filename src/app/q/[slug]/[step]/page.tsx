import { notFound } from "next/navigation";
import { Desktop } from "@/components/desktop/Desktop";
import { QuestionView } from "@/components/feed/QuestionView";
import { seedPost } from "@/lib/feed/reading";
import { pilots, steps } from "@/lib/pilot";

type Params = { slug: string; step: string };
export const dynamicParams = false;

export function generateStaticParams() {
  return pilots.flatMap(p => steps(p).map(q => ({ slug: p.slug, step: q.key })));
}

function resolve({ slug, step }: Params) {
  const pilot = pilots.find(p => p.slug === slug);
  if (!pilot) notFound();
  const question = steps(pilot).find(q => q.key === step);
  if (!question) notFound();
  return { pilot, question };
}

export async function generateMetadata({ params }: { params: Promise<Params> }) {
  const { pilot, question } = resolve(await params);
  return { title: question.question, description: question === pilot.call
    ? "Make a private prediction, then see the evidence on CITE." : "Explore the evidence and the next question on CITE." };
}

export default async function Page({ params }: { params: Promise<Params> }) {
  const { pilot, question } = resolve(await params);
  const item = seedPost(pilot.id);
  if (!item) notFound();
  return (
    <Desktop active="home" title={question === pilot.call ? "Make a call" : "Research trail"} closeHref="/">
      <QuestionView key={pilot.slug + question.key} item={item} step={question.key} />
    </Desktop>
  );
}
