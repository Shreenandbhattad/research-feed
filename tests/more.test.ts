import { afterEach, expect, it, vi } from "vitest";
import { GET } from "@/app/api/more/route";
import { novelItems, nextSources } from "@/lib/client/more";
import { makeItem } from "./make-item";

const query = (params: string) => GET(new Request("https://example.com/api/more?" + params));
afterEach(() => vi.unstubAllGlobals());
vi.mock("@/lib/config", () => ({ getConfig: () => ({ openAlex: {} }) }));

it("rejects invalid upstream inputs before sending a request", async () => {
  const spy = vi.fn();
  vi.stubGlobal("fetch", spy);
  for (const args of [
    "kind=book",
    "kind=video&cursor=-1",
    "kind=paper&url=https://example.org",
    "kind=paper&q=" + "z".repeat(101),
  ]) {
    expect((await query(args)).status).toBe(400);
  }
  expect(spy).not.toHaveBeenCalled();
});

it("keeps the search when loading a second page with no OpenAlex key", async () => {
  const requests: URL[] = [];
  vi.stubGlobal("fetch", async (input: string) => {
    const url = new URL(input);
    requests.push(url);
    return Response.json({
      meta: { count: 21 },
      results: [
        {
          id: "https://openalex.org/W" + url.searchParams.get("page"),
          title: "Example",
          abstract_inverted_index: { Result: [0] },
        },
      ],
    });
  });
  const first = await (await query("kind=paper&q=Urban+planning")).json();
  expect(first.next).toBe("2");
  const next = await (await query("kind=paper&q=Urban+planning&cursor=" + first.next)).json();
  expect(next.items[0].id).toBe("openalex:W2");
  expect(next.next).toBeNull();
  expect(requests[1]?.searchParams.get("search")).toBe("Urban planning");
  expect(requests[1]?.searchParams.has("cursor")).toBe(false);
});

it("deduplicates across publisher pages, mirrors and titles", () => {
  const a = makeItem("a");
  expect(
    novelItems(
      [a],
      [
        a,
        { ...makeItem("b"), title: " TITLE   A " },
        { ...makeItem("c"), canonicalUrl: a.canonicalUrl },
        makeItem("d"),
      ],
    ).map((i) => i.id),
  ).toEqual(["d"]);
});

it("continues papers and reads independently after the ranked feed", async () => {
  const signal = new AbortController().signal;
  vi.stubGlobal("fetch", async (input: string) => {
    const params = new URL(input, "https://example.org").searchParams;
    const kind = params.get("kind");
    if (kind === "paper" && params.get("cursor") === "2") return new Response("", { status: 503 });
    return Response.json({
      items: [makeItem(kind + "1"), makeItem(kind + "2")],
      next: kind === "paper" ? "2" : params.has("cursor") ? null : "64",
    });
  });
  const first = await nextSources(
    [
      { kind: "paper", cursor: "" },
      { kind: "all", cursor: "" },
    ],
    "",
    false,
    signal,
  );
  expect(first.items.map((i) => i.id)).toEqual(["paper1", "all1", "paper2", "all2"]);
  const second = await nextSources(first.next, "", false, signal);
  expect(second.next).toEqual([{ kind: "paper", cursor: "2" }]);
  expect(second.items).toHaveLength(2);
});
