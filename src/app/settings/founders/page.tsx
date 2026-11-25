import type { Metadata } from "next";
import Link from "next/link";
import { Desktop } from "@/components/desktop/Desktop";
import { BackIcon, GitHubIcon } from "@/components/icons";
import { initials, pickColor } from "@/lib/palette";

export const metadata: Metadata = { title: "Founders" };

const FOUNDERS = [
  { name: "Shreenand Bhattad", role: "Founder", github: "https://github.com/Shreenandbhattad" },
];

export default function FoundersPage() {
  return (
    <Desktop title="Founders" active="settings" closeHref="/settings">
      <div className="mac-dither flex min-h-full flex-col gap-6 bg-[#e9e9e9] p-3 sm:p-5">
        <section className="relative overflow-hidden border-2 border-black bg-gradient-to-br from-[#0a3a5c] via-[#0e6a94] to-[#2aa5c7] px-5 pt-9 pb-5 text-white shadow-[3px_3px_0_#000]">
          <span aria-hidden="true" className="mac-rainbow-h absolute inset-x-0 top-0 h-3 border-b-2 border-black" />
          <span aria-hidden="true" className="mac-scanlines absolute inset-0" />
          <h2 className="relative font-pixel text-[34px] leading-none font-bold [text-shadow:3px_3px_0_#000]">Founders</h2>
          <p className="relative mt-2 text-[14px] [text-shadow:1px_1px_0_#000]">The people building Research Feed.</p>
        </section>

        <ul className="flex flex-col gap-4">
          {FOUNDERS.map((founder) => (
            <li key={founder.name} className="mac-card flex items-center gap-4 p-4">
              <span
                aria-hidden="true"
                className="grid size-16 flex-none place-items-center border-2 border-black font-pixel text-[22px] font-bold text-white shadow-[3px_3px_0_#000]"
                style={{ backgroundColor: pickColor(founder.name), textShadow: "2px 2px 0 #000" }}
              >
                {initials(founder.name)}
              </span>
              <div className="min-w-0 flex-1">
                <p className="font-pixel text-[21px] leading-tight font-bold">{founder.name}</p>
                <span className="mac-chip mt-1.5 bg-mac-yellow font-bold">{founder.role}</span>
              </div>
              <a
                href={founder.github}
                target="_blank"
                rel="noopener noreferrer"
                className="mac-icon-btn"
                aria-label={`${founder.name} on GitHub`}
              >
                <GitHubIcon size={22} />
              </a>
            </li>
          ))}
        </ul>

        <Link href="/settings" className="mac-btn w-fit">
          <BackIcon size={15} />
          Back to Settings
        </Link>
      </div>
    </Desktop>
  );
}
