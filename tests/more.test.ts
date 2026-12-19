import { afterEach, expect, it, vi } from "vitest";
import { GET } from "@/app/api/more/route";
import { novelItems } from "@/lib/client/more";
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
