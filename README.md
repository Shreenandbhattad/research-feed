# Research Feed

A personalised, source-linked feed for research papers, articles, newsletters and ongoing stories.
You can open the original source for every item, read an explanation if one exists, and in later
versions follow topics, people, sources and specific stories as they develop.

The project started from [alphaXiv Scroll](https://github.com/m3ghajoshi/alphaxiv-doomscroll) by
m3ghajoshi (MIT licence). That app's vertical feed, video playback, windowed rendering and paging
are the base this project builds on.

## Status

Early. The feed has two sources: alphaXiv for computer science and AI papers (with video
explainers), and OpenAlex for recent journal research in finance, economics, politics, psychology
and history. Both are converted into one general item model that later sources will plug into.

The app looks like a classic Macintosh desktop: a menu bar, Platinum windows with pinstripe title
bars, a colourful dock and changeable desktop pictures.

What works today:

- **For You.** An Instagram-style feed of post cards. Papers with a video show their poster and
  open in Reels. Papers without one get a generated pixel cover. Each card has like, discuss,
  share, save and hide, and double tapping a cover likes it.
- **Fields and topics.** A row of bubbles at the top filters the feed. The academic fields come
  first (Finance, Economics, Politics, Psychology, History, Computer Science), then the most common
  topics. Tabs switch between all posts and videos. The fields are mixed evenly in the feed.
- **Reels.** A full-screen vertical video feed with swipe, tap to pause, hold for 2x speed,
  captions, sideways mode, and like and save on the side rail.
- **Sandbox reels.** Papers without a video can get an animated reel made from their abstract:
  a title card, then the question, how they did it, what they found, the catch and why it matters.
  Each scene is a Mac window with a "Show source" button that shows the exact sentence it came from,
  and the browser reads it aloud when sound is on. For now the best `REELS_PER_FIELD` papers in each
  field get one. The Reels screen opens on the original videos, and the Sandbox checkbox in its
  title bar switches to these new reels. For You has a Sandbox tab too.
- **Saved.** A grid of everything you saved or liked. The library is stored in the browser for now.
- **Settings.** Desktop pictures, library controls, and an About section with a Founders page.
- **Original first.** Every item links to its original source. Papers with an arXiv ID link to
  arxiv.org, and others link to their alphaXiv page.
- **Source labels.** Each item shows its source type, its status (for example Preprint) and a
  short reason it is in the feed, such as "#2 on alphaXiv Hot".

## Roadmap

Work is planned in this order. Each step should be usable before the next one starts.

1. **Generalise the feed.** Optional video, text cards, source labels and filters. Done.
2. **More sources.** OpenAlex, arXiv and Crossref for papers, RSS and Atom for articles, blogs and
   newsletters, and de-duplication by DOI, arXiv ID and canonical URL.
3. **Personal feed.** Follow topics and sources, save items, hide and mute controls, a simple
   ranking with variety rules, and a visible reason for every item.
4. **Story tracking.** Create a story from one or more sources, attach new sources to it, show a
   timeline, and write short cited updates that report only what changed.
5. **Research explainers.** Structured, evidence-linked explanations at easy, medium and
   technical levels, then diagrams and charts, and short reels only once the visuals are reliable.

Public comments, follower counts, native apps and payments are out of scope for now.

## Tech stack

| Layer      | Choice                                                                   |
| ---------- | ------------------------------------------------------------------------ |
| Framework  | Next.js 16 (App Router, React 19, TypeScript, strict mode)               |
| Styling    | Tailwind CSS v4                                                          |
| Data       | alphaXiv's public feed API (MCP `get_hot_feed` as a fallback) and the OpenAlex works API |
| Validation | zod, for environment variables, query parameters and upstream payloads   |
| Tests      | Vitest, run against fixtures modelled on real alphaXiv responses          |

## How the data works

Every source is converted into the same `FeedItem` shape, defined in
[`src/lib/feed/types.ts`](src/lib/feed/types.ts). The main fields are `sourceType`,
`sourceStatus`, `title`, `summary`, `authors`, `publisher`, `publishedAt`, `canonicalUrl`,
`topics` and `whyRecommended`. `explainer` (a video) and `community` (likes, views and a
discussion link on the source's own site) are optional. `entities` and `storyIds` are in place for
story tracking and are empty for now.

The OpenAlex source asks for the most cited papers published in the last `OPENALEX_DAYS` days in
each field, limited to English articles with an abstract from core journals (the CWTS list of
established, international journals). That filter keeps out low-quality outlets. Each field is one
request per catalog rebuild. Papers link to their DOI, and journal articles are labelled peer
reviewed. The catalog takes one item from each source and field in turn, so no single field fills
the feed, and removes duplicates by id and canonical URL. If one source fails, the others are
still served.

Sandbox reels are built in four steps. They are rule-based for now, and a Claude writer can replace
step 2 later without changing the rest.

1. **Choose papers.** For each OpenAlex field, the first 15 papers (most cited first) are scored by
   how well they would work as a reel. A paper needs at least three scenes including a result.
   `REELS_PER_FIELD` of the best are kept, so a thin or purely theoretical abstract is skipped even
   if it is highly cited.
2. **Write the script** (`src/lib/reel/rules.ts`). Every abstract sentence is scored for each role
   (question, method, result, caveat, takeaway) from cue phrases such as "we study", "we exploit"
   and "we find", from numbers and units, and from where it sits in the abstract. Short, plain
   sentences score higher than long, jargon-heavy ones. An exact search then gives each sentence at
   most one role and each role at most one sentence, so no sentence is used twice. Boilerplate such
   as links, appendix notes and "open access" lines is dropped first. The key figure (a percentage,
   multiplier, money amount or range) is pulled out for the result scene.
3. **Shorten, never rewrite.** Sentences only lose citations, asides, lead-ins and trailing side
   clauses, so every scene stays a quote from the abstract.
4. **Check** (`src/lib/reel/verify.ts`). A scene is dropped if its evidence is not in the abstract,
   if its numbers do not appear in its evidence, or if its text is not taken word for word from its
   evidence. The player (`src/components/reel/GeneratedReel.tsx`) then animates what is left.

The alphaXiv source works like this:

```
Browser > /api/feed?cursor=N&type=&video= > src/lib/alphaxiv/feed.ts (cached for CACHE_TTL_SECONDS)
  1. For each list in FEED_LISTS (default Hot:30 Days, then Likes:All time),
     read pages 0 to FEED_MAX_PAGES-1 of api.alphaxiv.org/papers/v3/feed.
     Pages are fetched 4 at a time, and a failed page is skipped.
  2. Convert every paper to a FeedItem, de-duplicated across lists.
     Papers keep their video explainer when they have one.
  3. Apply the requested filter and return one page.
  Fallback, when the feed API fails and ALPHAXIV_API_KEY is set:
     MCP get_hot_feed, then each paper's /abs/<id> page.
```

- **The feed API is undocumented.** alphaXiv could change it without notice, so it is kept inside
  its own adapter in `src/lib/alphaxiv/`. The parser ignores unknown fields, skips papers that
  don't fit, and only fails if the paper list itself disappears.
- **All alphaXiv requests go through the server.** The feed API only allows CORS for
  alphaxiv.org, and the MCP endpoint refuses browsers. The browser only calls `/api/feed`.
- **No home page scraping.** alphaXiv's robots.txt disallows `/?` URLs, so the app never reads
  them. `/abs/<id>` pages are allowed.
- **Videos stream directly** from `explainers.assets.alphaxiv.org` to the browser. They are never
  proxied.
- alphaXiv does not publish which model made an explainer, so the badge only says "Video
  explainer".

## Directory structure

```
.github/workflows/ci.yml      lint, typecheck, tests and build on every push and PR
src/
  app/
    api/feed/route.ts         GET /api/feed with validated cursor, limit, type, video and topic
    page.tsx                  For You
    reels/page.tsx            Reels, optionally starting at ?start=<item id>
    saved/page.tsx            Saved
    settings/page.tsx         Settings, with settings/founders/page.tsx
    layout.tsx, globals.css   fonts and the Platinum theme classes
  components/
    desktop/                  menu bar, window, dock, wallpaper and toast alerts
    feed/                     For You feed, post card, generated cover, topic stories row
    library/SavedView.tsx     saved and liked grid
    settings/                 settings panels
    Feed.tsx                  Reels: snap scroller, windowed rendering, paging, keyboard
    Slide.tsx, VideoStage.tsx, Overlay.tsx, ActionBar.tsx
    ExpandableText.tsx, icons.tsx
  hooks/useActiveIndex.ts     tracks the slide in view
  lib/
    feed/
      types.ts                FeedItem, FeedPage, source types and statuses
      filter.ts               parse and apply feed filters
      topics.ts               top topics and readable topic names
      schema.ts               zod schema for stored items
      catalog.ts              loads every source, mixes them and serves feed pages
      merge.ts                round-robin mixing and de-duplication
    openalex/                 OpenAlex fields, works query and parser, and loader
    library/state.ts          likes, saves and hidden items as pure functions
    client/                   browser stores for the library and wallpaper, and the API client
    palette.ts                colours, initials and generated cover blocks
    alphaxiv/
      feed.ts                 builds the alphaXiv catalog and serves feed pages
      feed-api.ts             feed API client and lenient parser
      item.ts                 converts an alphaXiv paper to a FeedItem
      mcp.ts, paper-page.ts   MCP fallback
      html.ts, schema.ts, ids.ts, http.ts, cache.ts, types.ts
    config.ts                 zod-validated environment variables
    format.ts                 counts, dates and plain-text helpers
tests/                        Vitest tests and fixtures
```

## Getting started

Requirements: Node.js 20.9 or newer (22 recommended) and npm.

```bash
git clone https://github.com/Shreenandbhattad/research-feed.git
cd research-feed
npm install
cp .env.example .env.local    # optional, every setting has a default
npm run dev                   # http://localhost:3000
```

To try it on your phone, run `npm run dev -- -H 0.0.0.0` and open
`http://<your-computer-ip>:3000` from a phone on the same Wi-Fi network.

### Scripts

| Command             | What it does                        |
| ------------------- | ----------------------------------- |
| `npm run dev`       | Dev server with hot reload          |
| `npm run build`     | Production build                    |
| `npm start`         | Serve the production build          |
| `npm test`          | Unit and integration tests (Vitest) |
| `npm run lint`      | ESLint (Next.js core-web-vitals)    |
| `npm run typecheck` | `tsc --noEmit`                      |

## Configuration

Every variable is optional. See [`.env.example`](.env.example).

| Variable            | Default                           | Purpose |
| ------------------- | --------------------------------- | ------- |
| `FEED_LISTS`        | `Hot:30 Days,Likes:All time`      | alphaXiv lists to read, in order. Sorts: Hot, Likes, Views, Comments, GitHub, Recent. Intervals: 3 Days, 7 Days, 30 Days, 90 Days, All time |
| `FEED_PAGE_SIZE`    | `100`                             | Papers per alphaXiv request (5 to 100) |
| `FEED_MAX_PAGES`    | `4`                               | Pages read per list (1 to 20). Every paper is now kept, so 1 or 2 pages is usually enough |
| `FEED_SOURCE`       | `auto`                            | `auto` uses the feed API and falls back to MCP if a key is set. `feed-api` or `mcp` forces one |
| `ALPHAXIV_API_URL`  | `https://api.alphaxiv.org`        | Feed API base URL |
| `ALPHAXIV_API_KEY`  | none                              | alphaXiv MCP key, only needed for the MCP fallback. Server only |
| `ALPHAXIV_MCP_URL`  | `https://api.alphaxiv.org/mcp/v1` | MCP endpoint (streamable HTTP) |
| `ALPHAXIV_BASE_URL` | `https://www.alphaxiv.org`        | Where `/abs/<id>` pages are read from (MCP fallback) |
| `HOT_FEED_LIMIT`    | `60`                              | Papers the MCP fallback reads (1 to 200) |
| `CACHE_TTL_SECONDS` | `1800`                            | How long the server keeps the built catalog. alphaXiv feed pages can be up to about 5 MB each |
| `REELS_PER_FIELD`   | `3`                               | How many papers in each OpenAlex field get a sandbox reel, chosen from the first 15 by reel quality (0 to 100) |
| `OPENALEX_FIELDS`   | `finance,economics,politics,psychology,history` | Academic fields read from OpenAlex, in order, or `none` to turn OpenAlex off |
| `OPENALEX_PER_FIELD`| `30`                              | Papers per field (1 to 100) |
| `OPENALEX_DAYS`     | `120`                             | How far back to look for new papers (7 to 730 days) |
| `OPENALEX_API_KEY`  | none                              | Free OpenAlex key from openalex.org/settings/api. Without it, requests share a small daily budget per IP address. Server only |

### MCP fallback (optional)

The feed works without a key. To add the MCP fallback, create a key in alphaXiv under
**Settings, MCP/API**, put it in `.env.local` as `ALPHAXIV_API_KEY`, and restart the server. To
force the MCP route, also set `FEED_SOURCE=mcp`. The key is sent as a bearer token from the server
and never reaches the browser.

## API

`GET /api/feed?cursor=0&limit=5&type=paper&video=1`

| Parameter | Default | Meaning |
| --------- | ------- | ------- |
| `cursor`  | `0`     | Position to start from (0 to 10000) |
| `limit`   | `5`     | Items per page (1 to 20) |
| `type`    | all     | Comma list of `paper`, `article`, `blog`, `newsletter`, `update` |
| `video`   | `0`     | `1` returns only items with a video explainer |
| `topic`   | none    | Only items tagged with this topic, for example `cs.LG` |

Invalid values return a 400 with an error message.

```jsonc
{
  "items": [
    {
      "id": "alphaxiv:2611.24778",
      "sourceType": "paper",
      "sourceStatus": "preprint",
      "title": "Counterfactual World Models: JEPAs That Reason About \"What If\"",
      "summary": "Summary of the paper.",
      "authors": [{ "name": "Yann LeCun", "profileUrl": "https://www.alphaxiv.org/@yann-lecun", "affiliation": "NYU" }],
      "publisher": "arXiv",
      "publishedAt": "2026-11-18T17:24:00.000Z",
      "canonicalUrl": "https://arxiv.org/abs/2611.24778",
      "topics": ["cs.LG"],
      "entities": [],
      "thumbnailUrl": "https://explainers.assets.alphaxiv.org/<hash>.jpg",
      "explainer": {
        "src": "https://explainers.assets.alphaxiv.org/<hash>.mp4",
        "poster": "https://explainers.assets.alphaxiv.org/<hash>.jpg",
        "captions": "https://explainers.assets.alphaxiv.org/<hash>.vtt"
      },
      "storyIds": [],
      "whyRecommended": "#2 on alphaXiv Hot",
      "origin": { "provider": "alphaxiv", "label": "Hot", "rank": 2 },
      "community": {
        "name": "alphaXiv",
        "url": "https://www.alphaxiv.org/abs/2611.24778",
        "discussionUrl": "https://www.alphaxiv.org/abs/2611.24778#discussion",
        "views": 7696,
        "likes": 414,
        "comments": null
      }
    }
  ],
  "nextCursor": 5,          // pass back to get the next page, null at the end
  "scanned": 800,           // unique items read from all lists
  "total": 800,             // items that match the filter
  "sourceTypes": ["paper"], // source types present in the catalog
  "source": "feed-api"
}
```

`explainer` and `thumbnailUrl` are `null` for items without a video, and `community` is `null` for
sources that have no community page. `comments` is `null` when the source gives no count, and the
UI then shows **Discuss**.

## Controls

| Gesture or key                  | Action |
| ------------------------------- | ------ |
| Swipe or scroll, arrow keys, `j` `k` | Previous or next item |
| Tap a video, `space`            | Pause or resume, showing the mute, play and rotate buttons while paused |
| "Tap for sound", `m`            | Mute or unmute the whole feed |
| Press and hold a video          | Play at 2x speed until you let go |
| Rotate button (while paused)    | Sideways mode for holding the phone horizontally |
| Tap the progress bar            | Seek |
| CC                              | Captions on or off |
| more, less                      | Expand or collapse a summary |
| Filter chips                    | Switch between All, Videos and each source type |

The first video starts muted as soon as the page loads, or on your first tap if the browser blocks
autoplay. Browsers only allow sound after a tap, so if sound is blocked the feed falls back to
muted playback instead of stopping.

## Development workflow

- Branch from `staging`, and open pull requests into `staging`, not `main`.
- CI runs lint, typecheck, tests and build on every push and pull request.
- Keep each source in its own adapter that outputs `FeedItem`, and add tests with fixtures for it.

## Deployment

```bash
npm ci && npm run build
PORT=3000 npm start
```

Vercel works with the default settings, and so does any Node host. The feed is built at request
time, so builds never need network access to alphaXiv. The server needs outbound HTTPS to
`api.alphaxiv.org`, and to `www.alphaxiv.org` if the MCP fallback is used. The catalog cache is in
memory, so each server instance builds its own.

## Content and sources

Videos, abstracts, author names and counts belong to alphaXiv, the publishers and the authors.
The app links to the original for every item and does not republish full text. New sources should
use documented APIs or RSS and Atom feeds, and respect each source's terms, rate limits and
licences.

## License

[MIT](LICENSE). Based on [alphaXiv Scroll](https://github.com/m3ghajoshi/alphaxiv-doomscroll),
copyright (c) 2026 m3ghajoshi. The original copyright and licence notice are kept in
[LICENSE](LICENSE).
