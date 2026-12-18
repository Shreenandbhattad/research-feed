import { ChevronIcon } from "../icons";
import { Panel } from "./Panel";

const RESEARCH = [
  {
    title: "Paper2Video: Automatic Video Generation from Scientific Papers",
    note: "Turning papers into short videos (2025)",
    url: "https://arxiv.org/abs/2510.05096",
  },
  {
    title: "PaperTok: Generative AI for Short-form Research Videos",
    note: "Researcher control over generated videos (CHI 2026)",
    url: "https://doi.org/10.1145/3772318.3790553",
  },
  {
    title: "Topic-Centric Explanations for News Recommendation",
    note: "Explaining why an item is in your feed (2024)",
    url: "https://doi.org/10.1145/3680295",
  },
  {
    title: "A Value and Variety-Aware News Recommendation System",
    note: "Keeping a feed varied (2024)",
    url: "https://doi.org/10.1177/10776990241246680",
  },
  {
    title: "FaStFact: Long-Form Factuality Evaluations in LLMs",
    note: "Checking generated claims against sources (EMNLP Findings 2025)",
    url: "https://aclanthology.org/2025.findings-emnlp.1295/",
  },
];

export function ResearchView() {
  return (
    <div className="mac-dither flex min-h-full flex-col gap-6 bg-[#e9e9e9] p-3 sm:p-5">
      <Panel title="Research and data">
        <p className="text-[13px] text-mute">The research that shapes how we explain papers and follow stories.</p>
        <ul className="mt-3 border-2 border-black">
          {RESEARCH.map((paper, index) => (
            <li key={paper.url} className={index > 0 ? "border-t-2 border-dotted border-black" : ""}>
              <a
                href={paper.url}
                target="_blank"
                rel="noopener noreferrer"
                className="group flex items-center gap-3 bg-white px-3 py-2.5 hover:bg-black hover:text-white"
              >
                <span className="min-w-0 flex-1">
                  <span className="block text-[13px] leading-snug font-semibold">{paper.title}</span>
                  <span className="block text-[13px] text-mute group-hover:text-white/70">{paper.note}</span>
                </span>
                <ChevronIcon size={16} className="flex-none" />
              </a>
            </li>
          ))}
        </ul>
        <p className="mt-4 text-[13px] text-mute">
          Papers, summaries and video explainers in the feed come from{" "}
          <a href="https://www.alphaxiv.org" target="_blank" rel="noopener noreferrer" className="font-semibold text-black underline">
            alphaXiv
          </a>{" "}
          and{" "}
          <a href="https://arxiv.org" target="_blank" rel="noopener noreferrer" className="font-semibold text-black underline">
            arXiv
          </a>
          , and belong to their authors. Every post links to its original.
        </p>
      </Panel>
    </div>
  );
}
