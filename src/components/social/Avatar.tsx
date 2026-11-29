import Image from "next/image";
import { initialsOf } from "@/lib/account/validate";

const COLORS = ["bg-mac-yellow", "bg-mac-cyan", "bg-mac-pink", "bg-mac-green", "bg-mac-orange", "bg-mac-purple"];

export function isGoogleAvatar(url: string | null): url is string {
  if (!url) return false;
  try {
    return new URL(url).hostname.endsWith(".googleusercontent.com");
  } catch {
    return false;
  }
}

function colorFor(seed: string): string {
  let total = 0;
  for (const char of seed) total += char.charCodeAt(0);
  return COLORS[total % COLORS.length] ?? "bg-mac-yellow";
}

type Props = {
  id: string;
  name: string | null;
  avatarUrl: string | null;
  size?: number;
};

export function Avatar({ id, name, avatarUrl, size = 40 }: Props) {
  const box = { width: size, height: size };
  if (isGoogleAvatar(avatarUrl)) {
    return (
      <Image
        src={avatarUrl}
        alt=""
        width={size}
        height={size}
        style={box}
        className="flex-none border-2 border-black object-cover shadow-[2px_2px_0_#000]"
      />
    );
  }
  return (
    <span
      aria-hidden="true"
      style={{ ...box, fontSize: Math.round(size * 0.36) }}
      className={`grid flex-none place-items-center border-2 border-black font-pixel font-bold shadow-[2px_2px_0_#000] ${colorFor(id)}`}
    >
      {initialsOf(name, null)}
    </span>
  );
}
