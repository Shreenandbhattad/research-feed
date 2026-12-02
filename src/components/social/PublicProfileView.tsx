"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useAuth } from "@/lib/client/auth";
import {
  getCounts,
  getProfileByUsername,
  getRelationship,
  listFollowers,
  listFollowing,
  removeFollower,
  type Counts,
  type PublicProfile,
  type Relationship,
} from "@/lib/client/social";
import { useToast } from "../desktop/Toast";
import { Panel } from "../settings/Panel";
import { FriendTastePanel } from "./FriendTaste";
import { Avatar } from "./Avatar";
import { FollowButton } from "./FollowButton";
import { PeopleList } from "./PersonRow";
import { Loading } from "../Skeleton";

type Tab = "followers" | "following";

export function PublicProfileView({ username, tab: initialTab }: { username: string; tab: Tab }) {
  const { status, account } = useAuth();
  const me = status === "signed-in" ? (account?.id ?? null) : null;
  const notify = useToast();
  const [profile, setProfile] = useState<PublicProfile | null | undefined>(undefined);
  const [counts, setCounts] = useState<Counts | null>(null);
  const [relationship, setRelationship] = useState<Relationship | null>(null);
  const [tab, setTab] = useState<Tab>(initialTab);
  const [listed, setListed] = useState<{ key: string; people: PublicProfile[] } | null>(null);

  useEffect(() => {
    if (status === "loading") return;
    let cancelled = false;
    getProfileByUsername(username).then((found) => {
      if (!cancelled) setProfile(found);
    });
    return () => {
      cancelled = true;
    };
  }, [username, status]);

  const [version, setVersion] = useState(0);
  const refresh = () => setVersion((value) => value + 1);

  useEffect(() => {
    if (!profile) return;
    let cancelled = false;
    Promise.all([getCounts(profile.id), me ? getRelationship(me, profile.id) : Promise.resolve(null)]).then(
      ([nextCounts, nextRelationship]) => {
        if (cancelled) return;
        setCounts(nextCounts);
        setRelationship(nextRelationship);
      },
    );
    return () => {
      cancelled = true;
    };
  }, [profile, me, version]);

  const listKey = profile ? `${profile.id}:${tab}:${version}` : "";
  useEffect(() => {
    if (!profile) return;
    let cancelled = false;
    (tab === "followers" ? listFollowers(profile.id) : listFollowing(profile.id)).then((list) => {
      if (!cancelled) setListed({ key: listKey, people: list });
    });
    return () => {
      cancelled = true;
    };
  }, [profile, tab, listKey]);
  const people = listed?.key === listKey ? listed.people : null;

  if (profile === undefined) {
    return (
      <div className="mac-dither flex min-h-full flex-col gap-6 bg-[#e9e9e9] p-3 sm:p-5">
        <Panel title={`@${username}`}>
          <Loading />
        </Panel>
      </div>
    );
  }

  if (profile === null) {
    return (
      <div className="mac-dither flex min-h-full flex-col gap-6 bg-[#e9e9e9] p-3 sm:p-5">
        <Panel title="Not found">
          <p className="text-[14px]">No one uses the username @{username}.</p>
          <Link href="/people" className="mac-btn mt-4">
            Find people
          </Link>
        </Panel>
      </div>
    );
  }

  const isMe = me === profile.id;
  const name = profile.displayName ?? profile.username ?? "Someone";
  const friends = relationship?.iFollow && relationship.followsMe;

  const copyLink = async () => {
    const url = `${window.location.origin}/u/${encodeURIComponent(profile.username ?? username)}`;
    try {
      await navigator.clipboard.writeText(url);
      notify("Profile link copied");
    } catch {
      window.prompt("Copy this link", url);
    }
  };

  const tabButton = (key: Tab, label: string, value: number | undefined) => (
    <button
      type="button"
      role="tab"
      aria-selected={tab === key}
      onClick={() => setTab(key)}
      className={`flex flex-col-reverse border-2 border-black py-2 text-center shadow-[2px_2px_0_#000] ${
        tab === key ? "bg-black text-white" : "bg-white"
      }`}
    >
      <span className={`mt-1 text-[12px] ${tab === key ? "text-white/80" : "text-mute"}`}>{label}</span>
      <span className="font-pixel text-[22px] leading-none font-bold">{value ?? "-"}</span>
    </button>
  );

  return (
    <div className="mac-dither flex min-h-full flex-col gap-6 bg-[#e9e9e9] p-3 sm:p-5">
      <Panel title={`@${profile.username ?? username}`}>
        <div className="flex items-center gap-4">
          <Avatar id={profile.id} name={name} avatarUrl={profile.avatarUrl} size={64} />
          <div className="min-w-0 flex-1">
            <p className="truncate font-pixel text-[20px] font-bold">{name}</p>
            <p className="truncate text-[13px] text-mute">@{profile.username}</p>
            <div className="mt-1 flex flex-wrap gap-1.5">
              {isMe && <span className="mac-chip">This is you</span>}
              {friends && <span className="mac-chip !bg-mac-green">Friends</span>}
              {!friends && relationship?.followsMe && <span className="mac-chip">Follows you</span>}
            </div>
          </div>
        </div>
        <div className="mt-4 flex flex-wrap gap-3">
          {isMe ? (
            <Link href="/profile" className="mac-btn">
              Edit profile
            </Link>
          ) : (
            <FollowButton
              key={`${me}-${relationship ? "ready" : "loading"}`}
              me={me}
              person={profile}
              initial={relationship ?? undefined}
              onChange={refresh}
              onError={notify}
            />
          )}
          <button type="button" onClick={copyLink} className="mac-btn">
            Copy link
          </button>
        </div>
      </Panel>

      {friends && !isMe && <FriendTastePanel friendId={profile.id} name={name} />}

      <Panel title="People">
        <div role="tablist" className="grid grid-cols-2 gap-3">
          {tabButton("followers", "Followers", counts?.followers)}
          {tabButton("following", "Following", counts?.following)}
        </div>
        <div className="mt-4">
          {people === null ? (
            <Loading />
          ) : (
            <PeopleList
              people={people}
              empty={tab === "followers" ? "No followers yet." : "Not following anyone yet."}
              action={
                isMe && tab === "followers"
                  ? (person) => (
                      <button
                        type="button"
                        className="mac-btn flex-none"
                        onClick={async () => {
                          if (!me || !window.confirm(`Remove ${person.displayName ?? person.username ?? "this follower"}?`)) return;
                          const problem = await removeFollower(me, person.id);
                          if (problem) notify(problem);
                          else refresh();
                        }}
                      >
                        Remove
                      </button>
                    )
                  : undefined
              }
            />
          )}
        </div>
      </Panel>
    </div>
  );
}
