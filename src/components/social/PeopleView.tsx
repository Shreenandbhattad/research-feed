"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/lib/client/auth";
import { searchProfiles, type PublicProfile } from "@/lib/client/social";
import { searchTerm } from "@/lib/social/username";
import { useToast } from "../desktop/Toast";
import { FollowButton } from "./FollowButton";
import { PersonRow } from "./PersonRow";

// The search box already debounces the query. Run beside the source lookup.
export function PeopleView({ query }: { query: string }) {
  const { account } = useAuth();
  const me = account?.id ?? null;
  const notify = useToast();
  const term = searchTerm(query);
  const [found, setFound] = useState<PublicProfile[] | null>(null);
  const [expanded, setExpanded] = useState(false);
  useEffect(() => {
    if (term.length < 2) return;
    let active = true;
    searchProfiles(term, me)
      .then((people) => {
        if (active) setFound(people.sort((a, b) => Number(b.username === term) - Number(a.username === term)));
      })
      .catch(() => {
        if (active) setFound([]);
      });
    return () => {
      active = false;
    };
  }, [term, me]);
  if (!found?.length)
    return query.startsWith("@") && found ? (
      <p className="p-4 text-sm text-mute">No matching profiles.</p>
    ) : null;
  return (
    <section aria-label="Matching people" className="border-b border-neutral-200 py-2">
      <div className="flex justify-between px-4 text-sm">
        <h3 className="font-semibold">People</h3>
        {found.length > 3 && (
          <button className="text-blue-800" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
            {expanded ? "Show fewer" : "Show all " + found.length}
          </button>
        )}
      </div>
      <ul>
        {(expanded ? found : found.slice(0, 3)).map((person) => (
          <PersonRow
            person={person}
            key={person.id}
            action={<FollowButton me={me} person={person} onError={notify} />}
          />
        ))}
      </ul>
    </section>
  );
}
