"use client";

import { topicLabel } from "@/lib/feed/topics";
import { taste, useTaste } from "@/lib/client/taste";
import Link from "next/link";
import { authorPath } from "@/lib/authors/path";
import { confidence, topAuthors, topInterests, topTerms } from "@/lib/reco/profile";
import { useToast } from "../desktop/Toast";
import { CloseIcon } from "../icons";

function Chips({ items, onRemove, label }: { items: string[]; onRemove: (value: string) => void; label: string }) {
  return (
    <ul className="flex flex-wrap gap-1.5">
      {items.map((value) => (
        <li key={value}>
          <button
            type="button"
            onClick={() => onRemove(value)}
            className="mac-chip flex items-center gap-1 hover:bg-black hover:text-white"
            aria-label={`${label} ${value}`}
          >
            {value}
            <CloseIcon size={12} />
          </button>
        </li>
      ))}
    </ul>
  );
}

function titleCase(name: string): string {
  return name.replace(/\b\p{L}/gu, (letter) => letter.toUpperCase());
}

export function TastePanel() {
  const profile = useTaste();
  const notify = useToast();
  const interests = topInterests(profile, 8);
  const words = topTerms(profile, 12);
  const readers = topAuthors(profile, 8).filter((entry) => !profile.follows.includes(entry.author));
  const sure = Math.round(confidence(profile) * 100);
  const empty = interests.length === 0 && profile.follows.length === 0 && profile.muted.length === 0;

  const reset = () => {
    if (!window.confirm("Reset your taste? The feed goes back to what everyone sees.")) return;
    taste.reset();
    notify("Taste reset");
  };

  return (
    <div className="flex flex-col gap-4 text-[13px]">
      {empty ? (
        <p className="text-mute">
          Nothing yet. Save, open, share or watch posts, or use the ⋯ menu on a post, and your feed starts to follow you.
        </p>
      ) : (
        <>
          <p className="text-mute">
            How well the feed knows you: <span className="font-pixel font-bold text-black">{sure}%</span>. Until it is sure, newer and
            well cited work fills more of the feed.
          </p>
          {interests.length > 0 && (
            <div>
              <p className="mb-1.5 font-pixel text-[14px] font-bold">Top interests</p>
              <Chips
                items={interests.map((entry) => topicLabel(entry.topic))}
                label="Forget interest"
                onRemove={(label) => {
                  const entry = interests.find((item) => topicLabel(item.topic) === label);
                  if (entry) taste.unfollowTopic(entry.topic);
                }}
              />
            </div>
          )}
          {words.length > 0 && (
            <div>
              <p className="mb-1.5 font-pixel text-[14px] font-bold">Words shaping your feed</p>
              <p className="text-mute">{words.join(", ")}</p>
            </div>
          )}
          {readers.length > 0 && (
            <div>
              <p className="mb-1.5 font-pixel text-[14px] font-bold">Authors you keep reading</p>
              <ul className="flex flex-wrap gap-1.5">
                {readers.map(({ author }) => (
                  <li key={author} className="mac-chip flex items-center gap-1">
                    <Link href={authorPath(titleCase(author))} className="hover:underline">
                      {titleCase(author)}
                    </Link>
                    <button type="button" onClick={() => taste.forgetAuthor(author)} aria-label={`Forget ${titleCase(author)}`}>
                      <CloseIcon size={12} />
                    </button>
                  </li>
                ))}
              </ul>
              <p className="mt-1 text-mute">Their papers, and papers by people they write with, rank higher.</p>
            </div>
          )}
          {profile.muted.length > 0 && (
            <div>
              <p className="mb-1.5 font-pixel text-[14px] font-bold">Muted topics</p>
              <Chips
                items={profile.muted.map(topicLabel)}
                label="Unmute"
                onRemove={(label) => {
                  const topic = profile.muted.find((item) => topicLabel(item) === label);
                  if (topic) taste.unmuteTopic(topic);
                }}
              />
            </div>
          )}
          {profile.follows.length > 0 && (
            <div>
              <p className="mb-1.5 font-pixel text-[14px] font-bold">Authors you follow</p>
              <Chips items={profile.follows.map(titleCase)} label="Unfollow" onRemove={(name) => taste.unfollowAuthor(name)} />
            </div>
          )}
        </>
      )}
      <p className="text-mute">Your taste is kept in this browser. It is sent with each feed request and never stored on our servers.</p>
      <button type="button" className="mac-btn w-fit" disabled={empty && profile.mass === 0} onClick={reset}>
        Reset taste
      </button>
    </div>
  );
}
