"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { refreshFriendLikes } from "@/lib/client/friend-likes";
import { follow, getRelationship, unfollow, type PublicProfile, type Relationship } from "@/lib/client/social";

type Props = {
  me: string | null;
  person: PublicProfile;
  initial?: Relationship;
  onChange?: (relationship: Relationship) => void;
  onError?: (message: string) => void;
};

export function followLabel(relationship: Relationship): string {
  if (relationship.iFollow) return relationship.followsMe ? "Friends" : "Following";
  return relationship.followsMe ? "Follow back" : "Follow";
}

export function FollowButton({ me, person, initial, onChange, onError }: Props) {
  const [relationship, setRelationship] = useState<Relationship | null>(initial ?? null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (initial || !me || me === person.id) return;
    let cancelled = false;
    getRelationship(me, person.id).then((value) => {
      if (!cancelled) setRelationship(value);
    });
    return () => {
      cancelled = true;
    };
  }, [initial, me, person.id]);

  if (me === person.id) return null;
  if (!me) {
    const next = person.username ? `/u/${encodeURIComponent(person.username)}` : "/?search=people";
    return (
      <Link href={`/login?next=${encodeURIComponent(next)}`} className="mac-btn mac-btn-default">
        Follow
      </Link>
    );
  }
  if (!relationship) return <span className="mac-btn opacity-45">...</span>;

  const toggle = async () => {
    const name = person.username ? `@${person.username}` : (person.displayName ?? "this person");
    if (relationship.iFollow && !window.confirm(`Unfollow ${name}?`)) return;
    setBusy(true);
    const error = relationship.iFollow ? await unfollow(me, person.id) : await follow(me, person.id);
    setBusy(false);
    if (error) {
      onError?.(error);
      return;
    }
    const next = { ...relationship, iFollow: !relationship.iFollow };
    void refreshFriendLikes(me, true);
    setRelationship(next);
    onChange?.(next);
  };

  return (
    <button
      type="button"
      onClick={toggle}
      disabled={busy}
      aria-pressed={relationship.iFollow}
      className={`mac-btn flex-none ${relationship.iFollow ? "" : "mac-btn-default"}`}
    >
      {followLabel(relationship)}
    </button>
  );
}
