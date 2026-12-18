import Link from "next/link";
import { GearIcon, HomeIcon, ReelsIcon, SearchIcon, SparkIcon, UserIcon } from "../icons";
import { UnreadBadge } from "../social/UnreadBadge";

export type DockKey = "home" | "reels" | "search" | "studio" | "profile" | "settings";

const APPS: { key: DockKey; href: string; label: string; color: string; Icon: typeof HomeIcon }[] = [
  { key: "home", href: "/", label: "For You", color: "bg-mac-cyan", Icon: HomeIcon },
  { key: "reels", href: "/reels", label: "Reels", color: "bg-mac-pink", Icon: ReelsIcon },
  { key: "search", href: "/search", label: "Search", color: "bg-mac-yellow", Icon: SearchIcon },
  { key: "studio", href: "/studio", label: "Studio", color: "bg-mac-orange", Icon: SparkIcon },
  { key: "profile", href: "/profile", label: "Profile", color: "bg-mac-green", Icon: UserIcon },
  { key: "settings", href: "/settings", label: "Settings", color: "bg-mac-purple", Icon: GearIcon },
];

export function Dock({ active }: { active: DockKey }) {
  return (
    <nav
      aria-label="Dock"
      className="pointer-events-none fixed inset-x-0 bottom-0 z-40 flex justify-center pb-[max(8px,env(safe-area-inset-bottom))]"
    >
      <div className="mac-dock pointer-events-auto">
        {APPS.map(({ key, href, label, color, Icon }, index) => (
          <div key={key} className="flex items-end gap-[10px]">
            {index === APPS.length - 1 && (
              <span aria-hidden="true" className="h-12 self-center border-r-2 border-l-2 border-r-white border-l-[#888]" />
            )}
            <Link
              href={href}
              aria-label={label}
              aria-current={active === key ? "page" : undefined}
              className="mac-dock-item relative flex flex-col items-center outline-none"
            >
              <span className={`mac-dock-icon relative ${color}`}>
                <Icon size={26} />
                {key === "profile" && <UnreadBadge />}
              </span>
              <span className="mac-dock-tip max-sm:hidden">{label}</span>
              <span
                aria-hidden="true"
                className={`absolute -bottom-[9px] h-0 w-0 border-x-[5px] border-b-[7px] border-x-transparent border-b-black ${
                  active === key ? "opacity-100" : "opacity-0"
                }`}
              />
            </Link>
          </div>
        ))}
      </div>
    </nav>
  );
}
