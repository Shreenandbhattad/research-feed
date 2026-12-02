import Link from "next/link";
import type { PublicProfile } from "@/lib/client/social";
import { profilePath } from "@/lib/social/username";
import { Avatar } from "./Avatar";

export function PersonRow({ person, action }: { person: PublicProfile; action?: React.ReactNode }) {
  const name = person.displayName ?? person.username ?? "Someone";
  const body = (
    <>
      <Avatar id={person.id} name={name} avatarUrl={person.avatarUrl} size={40} />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[14px] font-semibold">{name}</span>
        {person.username && <span className="block truncate text-[13px] text-mute">@{person.username}</span>}
      </span>
    </>
  );
  return (
    <li className="flex items-center gap-3 bg-white px-3 py-2.5">
      {person.username ? (
        <Link href={profilePath(person.username)} className="flex min-w-0 flex-1 items-center gap-3 hover:underline">
          {body}
        </Link>
      ) : (
        <span className="flex min-w-0 flex-1 items-center gap-3">{body}</span>
      )}
      {action}
    </li>
  );
}

export function PeopleList({ people, empty, action }: {
  people: PublicProfile[];
  empty: string;
  action?: (person: PublicProfile) => React.ReactNode;
}) {
  if (people.length === 0) return <p className="text-[13px] text-mute">{empty}</p>;
  return (
    <ul className="divide-y-2 divide-dotted divide-black border-2 border-black">
      {people.map((person) => (
        <PersonRow key={person.id} person={person} action={action?.(person)} />
      ))}
    </ul>
  );
}
