"use client";

import type { FeedItem } from "../feed/types";
import type { SignalType } from "../reco/config";
import { applyEvent, EMPTY_PROFILE, parseProfileJson, type Profile, type Subject } from "../reco/profile";
import { createLocalStore, useLocalStore } from "./local-store";

export const tasteStore = createLocalStore<Profile>("rf-taste-v1", EMPTY_PROFILE, parseProfileJson, (profile) =>
  JSON.stringify(profile),
);

export function subjectOf(item: Pick<FeedItem, "id" | "title" | "summary" | "topics" | "authors">): Subject {
  return {
    id: item.id,
    title: item.title,
    summary: item.summary,
    topics: item.topics,
    authors: item.authors.map((author) => author.name),
  };
}

export function hasTaste(profile: Profile): boolean {
  return profile.mass > 0 || profile.seeds > 0 || profile.follows.length > 0 || profile.muted.length > 0;
}

export const taste = {
  signal(type: SignalType, item: FeedItem | Subject) {
    const subject = "sourceType" in item ? subjectOf(item) : item;
    tasteStore.update((profile) => applyEvent(profile, { type }, subject, Date.now()));
  },
  followTopic(topic: string) {
    tasteStore.update((profile) =>
      applyEvent(profile, { type: "follow_topic" }, { id: `topic:${topic}`, title: topic, summary: "", topics: [topic], authors: [] }, Date.now()),
    );
  },
  unfollowTopic(topic: string) {
    tasteStore.update((profile) => {
      const topics = { ...profile.topics };
      delete topics[topic];
      return { ...profile, topics, anchors: profile.anchors.filter((anchor) => anchor.id !== `topic:${topic}`) };
    });
  },
  muteTopic(topic: string) {
    tasteStore.update((profile) => applyEvent(profile, { type: "mute_topic", topic }, null, Date.now()));
  },
  unmuteTopic(topic: string) {
    tasteStore.update((profile) => ({ ...profile, muted: profile.muted.filter((entry) => entry !== topic) }));
  },
  followAuthor(name: string) {
    tasteStore.update((profile) => applyEvent(profile, { type: "follow_author", author: name }, null, Date.now()));
  },
  unfollowAuthor(name: string) {
    tasteStore.update((profile) => ({ ...profile, follows: profile.follows.filter((entry) => entry !== name.toLowerCase()) }));
  },
  forgetAuthor(name: string) {
    tasteStore.update((profile) => {
      const authors = { ...profile.authors };
      delete authors[name.toLowerCase()];
      return { ...profile, authors };
    });
  },
  reset() {
    tasteStore.set(EMPTY_PROFILE);
  },
};

export function useTaste(): Profile {
  return useLocalStore(tasteStore);
}
