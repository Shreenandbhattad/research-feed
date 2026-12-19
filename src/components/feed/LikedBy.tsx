import Link from "next/link";
import type { PublicProfile } from "@/lib/client/profile-row";
import { profilePath } from "@/lib/social/username";
import { HeartIcon } from "../icons";

function Name({ person }: { person: PublicProfile }) {
  const name = person.displayName || (person.username ? "@" + person.username : "a friend");
  return person.username ? (
    <Link href={profilePath(person.username)} prefetch={false} className="font-semibold hover:underline">
      {name}
    </Link>
  ) : (
    <strong>{name}</strong>
  );
}

export function LikedBy({ people }: { people?: PublicProfile[] }) {
  if (!people?.[0]) return null;
  return (
    <div className="flex items-center gap-1.5 px-4 pt-2 text-[13px] text-neutral-700 sm:px-[22px]">
      <HeartIcon filled size={14} className="shrink-0 text-mac-red" aria-hidden />
      <span className="truncate">
        Liked by <Name person={people[0]} />
        {people.length === 2 && people[1] && (
          <>
            {" "}
            and <Name person={people[1]} />
          </>
        )}
        {people.length > 2 && " and " + (people.length - 1) + " others"}
      </span>
    </div>
  );
}
