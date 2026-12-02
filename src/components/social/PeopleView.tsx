"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { loadProfile, useAuth } from "@/lib/client/auth";
import {
  listFollowers,
  listFollowing,
  notFollowedBack,
  searchProfiles,
  type PublicProfile,
  type Relationship,
} from "@/lib/client/social";
import { searchTerm } from "@/lib/social/username";
import { useToast } from "../desktop/Toast";
import { Panel } from "../settings/Panel";
import { FollowButton } from "./FollowButton";
import { InvitePanel } from "./InvitePanel";
import { PeopleList } from "./PersonRow";

const SEARCH_DELAY_MS = 300;

export function PeopleView() {
  const { status, account } = useAuth();
  const me = status === "signed-in" ? (account?.id ?? null) : null;
  const notify = useToast();
  const [query, setQuery] = useState("");
  const [found, setFound] = useState<{ term: string; people: PublicProfile[] } | null>(null);
  const [followers, setFollowers] = useState<PublicProfile[]>([]);
  const [following, setFollowing] = useState<PublicProfile[]>([]);
  const [hasUsername, setHasUsername] = useState(true);
  const [username, setUsername] = useState<string | null>(null);

  useEffect(() => {
    if (!me) return;
    let cancelled = false;
    Promise.all([listFollowers(me), listFollowing(me), loadProfile(me)]).then(([nextFollowers, nextFollowing, profile]) => {
      if (cancelled) return;
      setFollowers(nextFollowers);
      setFollowing(nextFollowing);
      setHasUsername(Boolean(profile?.username));
      setUsername(profile?.username ?? null);
    });
    return () => {
      cancelled = true;
    };
  }, [me]);

  useEffect(() => {
    const term = searchTerm(query);
    if (term.length < 2) return;
    let cancelled = false;
    const timer = setTimeout(() => {
      searchProfiles(term, me).then((people) => {
        if (!cancelled) setFound({ term, people });
      });
    }, SEARCH_DELAY_MS);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query, me]);

  const term = searchTerm(query);
  const results = term.length >= 2 && found?.term === term ? found.people : null;
  const followingIds = useMemo(() => new Set(following.map((person) => person.id)), [following]);
  const followerIds = useMemo(() => new Set(followers.map((person) => person.id)), [followers]);
  const relationshipOf = (person: PublicProfile): Relationship => ({
    iFollow: followingIds.has(person.id),
    followsMe: followerIds.has(person.id),
  });
  const changed = (person: PublicProfile, next: Relationship) => {
    setFollowing((current) =>
      next.iFollow ? [person, ...current.filter((entry) => entry.id !== person.id)] : current.filter((entry) => entry.id !== person.id),
    );
    if (next.iFollow && next.followsMe) notify(`You and ${person.displayName ?? person.username ?? "they"} are now friends`);
  };
  const action = (person: PublicProfile) => {
    const relationship = relationshipOf(person);
    return (
      <FollowButton
        key={`${person.id}-${relationship.iFollow}-${relationship.followsMe}`}
        me={me}
        person={person}
        initial={me ? relationship : undefined}
        onChange={(next) => changed(person, next)}
        onError={notify}
      />
    );
  };
  const suggestions = notFollowedBack(followers, following);

  return (
    <div className="mac-dither flex min-h-full flex-col gap-6 bg-[#e9e9e9] p-3 sm:p-5">
      {me && !hasUsername && (
        <Panel title="Get found">
          <p className="text-[14px]">Pick a username so friends can find and follow you.</p>
          <Link href="/profile" className="mac-btn mac-btn-default mt-3">
            Choose a username
          </Link>
        </Panel>
      )}

      <Panel title="Find people">
        <label htmlFor="people-search" className="font-pixel text-[14px] font-bold">
          Search by username or name
        </label>
        <input
          id="people-search"
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="@username or name"
          autoComplete="off"
          className="mac-input mt-2"
        />
        <div className="mt-4">
          {term.length < 2 ? (
            <p className="text-[13px] text-mute">Type at least 2 letters.</p>
          ) : results === null ? (
            <p className="text-[13px] text-mute">Searching...</p>
          ) : (
            <PeopleList people={results} empty="No one found." action={action} />
          )}
        </div>
        {status === "signed-out" && (
          <p className="mt-4 text-[13px]">
            <Link href="/login?next=/people" className="font-semibold underline">
              Sign in
            </Link>{" "}
            to follow people and send them posts.
          </p>
        )}
      </Panel>

      {me && <InvitePanel username={username} />}

      {me && suggestions.length > 0 && (
        <Panel title="Follows you">
          <p className="mb-3 text-[13px] text-mute">Follow them back to become friends and send each other posts.</p>
          <PeopleList people={suggestions} empty="" action={action} />
        </Panel>
      )}
    </div>
  );
}
