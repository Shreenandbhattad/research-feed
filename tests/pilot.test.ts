import { videoFor } from "@/lib/editions";
import { existsSync } from "node:fs";
import { expect, it, vi } from "vitest";
import { pilotPage, seedPost } from "@/lib/feed/reading";
import { feedItemSchema } from "@/lib/feed/schema";
import { pilots, steps, questionPath } from "@/lib/pilot";
import { getSupabase } from "@/lib/client/supabase";
import { sendShare, loadInbox } from "@/lib/client/social";

vi.mock("@/lib/client/supabase", () => ({ getSupabase: vi.fn() }));

it("ships three different narrated edits of the opening film",()=>{
  const lead = pilotPage()!.items[0]!;
  const videos = (["quick","standard","deep"] as const).map(level=>videoFor(lead,level)!);
  expect(new Set(videos.map(v=>v.src)).size).toBe(3);
  for(const video of videos){
    expect(existsSync("public"+video.src)).toBe(true);
    expect(existsSync("public"+video.poster)).toBe(true);
  }
});

it("ships a complete set of local films and stable question links", () => {
  const paths = new Set<string>();
  for (const pilot of pilots) {
    const post = feedItemSchema.parse(seedPost(pilot.id));
    expect(post.summary).toBe(pilot.start.answer);
    expect(post.authors.length).toBeGreaterThan(0);
    expect(post.explainer?.vertical).toBe(true);
    for (const asset of [post.explainer?.src, post.explainer?.poster, post.thumbnailUrl]) {
      expect(existsSync("public" + asset)).toBe(true);
    }
    expect(new URL(pilot.study.url).protocol).toBe("https:");
    expect(pilot.study.url).not.toBe(post.canonicalUrl);
    expect(pilot.call.choices[pilot.call.correct]).toBeTruthy();
    expect(pilot.branches).toHaveLength(2);
    for (const q of steps(pilot)) {
      expect(q.answer && q.limit && q.evidence).toBeTruthy();
      const path = questionPath(pilot, q);
      expect(path).toMatch(/^\/q\/[a-z]+\/[a-z]+$/);
      expect(paths.has(path)).toBe(false);
      paths.add(path);
    }
  }
  expect(paths.size).toBe(30);
});

it("starts at each requested local reel and resumes after the local films in the catalog", async () => {
  const { shortFilms } = await import("@/lib/feed/opening");
  const ids = [...pilots.map(p => p.id), ...shortFilms.keys()];
  for (const [index, id] of ids.entries()) {
    const page = pilotPage(true, id)!;
    expect(page.items.map(item => item.id)).toEqual(ids.slice(index));
    expect(page.nextCursor).toBe(ids.length);
  }
  expect(pilotPage(true, "some-other-reel")).toBeNull();
  expect(pilotPage()?.nextCursor).toBe(0);
});

it("keeps a friend's opt-in response out of saved articles and subsequent shares", async () => {
  const article = seedPost(pilots[0]!.id)!;
  const insert = vi.fn().mockResolvedValue({ error: null });
  const query = {
    insert,
    select: () => query, eq: () => query, order: () => query,
    limit: () => Promise.resolve({ data: [{ id: "s", ...insert.mock.calls[0]![0][0] }] }),
  };
  vi.mocked(getSupabase).mockResolvedValue({ from: () => query } as unknown as Awaited<ReturnType<typeof getSupabase>>);
  await sendShare(["friend"], article, "", "call", "My guess");
  const received = (await loadInbox("friend"))[0]!;
  expect(received.response).toBe("My guess");
  expect(received.item).not.toHaveProperty("response");
  expect(received.item).not.toHaveProperty("questionStep");
  await sendShare(["another"], received.item, "", "call");
  expect(JSON.stringify(insert.mock.calls[1])).not.toContain("My guess");
});

it("keeps the new films attached to their source and available in Reels", async () => {
  const { shortFilms, openingPicks } = await import("@/lib/feed/opening");
  const videos = openingPicks([...pilots.map(p => p.id), ...shortFilms.keys()].map(id => seedPost(id)!)).filter(item => item.explainer);
  expect(videos.slice(0,3).map(item => item.id)).toEqual(pilots.map(p => p.id));
  for (const [id, slug] of shortFilms) {
    const post = feedItemSchema.parse(seedPost(id));
    expect(post.explainer?.src).toBe("/premade/" + slug + ".mp4");
    expect(existsSync("public" + post.explainer?.src)).toBe(true);
    expect(existsSync("public" + post.explainer?.poster)).toBe(true);
    expect(videos.some(video => video.id === id)).toBe(true);
  }
});
