import Image from "next/image";
import Link from "next/link";
import { type Pilot, questionPath } from "@/lib/pilot";
import { PlayIcon } from "../icons";

export function FilmCover({ pilot, watch, ready }: { pilot: Pilot; watch: () => void; ready: boolean }) {
  const words = pilot.start.question.split(" ");
  const ending = words.splice(pilot.slug === "seaweed" ? -1 : -2).join(" ");
  return (
    <button type="button" disabled={!ready} onClick={watch}
      className={
        "w-full text-left film-cover film-" +
        (pilot.art ? "generated" : pilot.slug) +
        " group relative isolate flex min-h-44 flex-col items-start justify-center gap-2 overflow-hidden border-b-2 border-black bg-[#0b1420] px-4 py-4 text-white sm:min-h-52 sm:px-5"
      }
    >
      <div className="film-art absolute inset-y-0 right-0 -z-10 w-[51%] overflow-hidden [mask-image:radial-gradient(ellipse_farthest-side,black_69%,transparent_100%)]">
        <Image
          src={pilot.art ?? "/premade/" + pilot.slug + "-art.webp"}
          alt=""
          fill
          unoptimized
          loading={pilot.slug === "spin" ? "eager" : "lazy"}
          className="absolute object-contain object-right transition-transform duration-500 motion-safe:group-hover:scale-105"
        />
      </div>
      <span
        className="film-topic font-mono text-xs font-bold tracking-widest uppercase"
        style={{ color: pilot.color }}
      >
        {pilot.topic}
      </span>
      <h2 className="max-w-[49%] text-[clamp(19px,5.5vw,28px)] leading-[1.05] font-extrabold tracking-tight text-balance">
        {words.join(" ")} <em style={{ color: pilot.color }}>{ending}</em>
      </h2>
      <span
        className="film-watch mt-1 inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[13px] font-bold text-black"
        style={{ background: pilot.color }}
      >
        <PlayIcon size={14} /> Watch {pilot.duration}
      </span>
    </button>
  );
}

export function QuestionLinks({ pilot, current }: { pilot: Pilot; current?: string }) {
  return (
    <nav aria-label="Explore this question" className="question-links flex flex-col gap-1.5 text-sm text-black">
      <div className="flex flex-wrap items-center justify-between gap-1">
        <Link className="py-2 font-bold hover:underline" href={questionPath(pilot)}>
          Explore this question
        </Link>
        {current !== pilot.call.key && (
          <Link
            className="mac-chip font-bold"
            style={{ backgroundColor: pilot.color }}
            href={questionPath(pilot, pilot.call)}
          >
            Make a call ↗
          </Link>
        )}
      </div>
      {pilot.branches
        .filter((q) => q.key !== current)
        .map((q, i) => (
          <Link
            key={q.key}
            className="question-branch flex items-center gap-2 border border-black bg-white px-2.5 py-2.5 font-semibold hover:bg-mac-note"
            href={questionPath(pilot, q)}
          >
            <span
              aria-hidden
              className="size-2.5 shrink-0 rounded-full border border-black"
              style={{ background: i ? "#ffb29d" : pilot.color }}
            />
            <span>{q.question}</span>
            <span aria-hidden className="ml-auto">
              →
            </span>
          </Link>
        ))}
    </nav>
  );
}
