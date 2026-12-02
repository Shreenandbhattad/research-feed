# Research Feed

A personalised, source-linked feed for research papers, articles, newsletters and ongoing stories.
You can open the original source for every item, read an explanation if one exists, and in later
versions follow topics, people, sources and specific stories as they develop.

The project started from [alphaXiv Scroll](https://github.com/m3ghajoshi/alphaxiv-doomscroll) by
m3ghajoshi (MIT licence). That app's vertical feed, video playback, windowed rendering and paging
are the base this project builds on.

## Status

Early, but a full loop already works: discover a paper or article, watch a short explainer,
discuss it, and share it with friends. The feed has two live sources: alphaXiv for computer science
and AI papers (with video explainers), and OpenAlex for recent journal research in finance,
economics, politics, psychology and history. The Sandbox adds our own narrated explainers of papers
and open-licence articles. Everything is converted into one general item model that later sources
will plug into.

The app looks like a classic Macintosh desktop: a menu bar, Platinum windows with pinstripe title
bars, a colourful dock and changeable desktop pictures.

What works today:

- **For You.** An Instagram-style feed of post cards. Papers with a video show their poster and
  open in Reels. Papers without one get a generated pixel cover. Each card has like, discuss,
  share, save and hide, and double tapping a cover likes it.
- **Recommendations.** The feed learns from what you save, open, share, like, hide and watch to
  the end, and from the fields and papers you pick in the "Tune your feed" card. Every post says
  why it is there. The ⋯ menu on a post offers more like this, less like this, mute a topic and
  follow an author. Settings shows what the feed knows about you, with a reset. See
  [Recommendations](#recommendations).
- **Fields and topics.** A row of bubbles at the top filters the feed. The academic fields come
  first (Finance, Economics, Politics, Psychology, History, Computer Science), then the most common
  topics. Tabs switch between all posts and videos. The fields are mixed evenly in the feed.
- **Reels.** A full-screen vertical video feed with swipe, tap to pause, hold for 2x speed, a
  1x, 1.5x and 2x speed slider, captions, sideways mode, and like and save on the side rail.
- **Sandbox.** Narrated, vertical explainer videos made by the Research Feed team, one per paper or
  article, with captions. The files live in `public/premade/` and the list is
  `src/lib/sandbox/videos.json`. The Reels screen opens on the alphaXiv videos, and the Sandbox
  checkbox in its title bar switches to these. For You has a Sandbox tab too. The videos are made
  in the separate `paper-videos` project, where `tools/make.py <slug> --publish` renders one and
  adds it here.
- **Saved.** A grid of everything you saved or liked.
- **Your comments.** Everything you have written in discussions, at `/comments`, each linked back
  to its thread.
- **Profile and sign in.** Sign in with Google or a one-time code sent by email. Your likes, saves
  and hidden posts are then stored with your account and follow you to every device. Without
  sign in, the library stays in the browser. Accounts are optional and run on Supabase.
- **Friends and sharing.** Pick a username, find people, and follow them. Two people who follow
  each other are friends. Share opens a sheet to send a post to friends with a note, copy the
  link, or use the phone's share menu. Sent posts land in **Shared with you**, with an unread badge
  on the Profile icon. Profiles live at `/u/<username>` with follower and following lists.
  Usernames are unique, and the username box says live whether a name is free.
- **Discussions.** Every post has a Reddit-style discussion at `/discuss/<item id>`: threaded
  replies, up and down votes, Top, New and Old sorting, and labels (Question, Evidence, Take) that
  readers can filter by. Comments support links, `>` quotes
  and `code`, can be edited or deleted, and each has a shareable link. Anyone can read; posting
  needs an account. The Discuss button on posts and reels opens it and shows the comment count.
- **Settings.** Desktop pictures, library controls, What's new (every update, newest first), and an
  About section with a Founders page.
- **Welcome.** First-time visitors who are not signed in see a short introduction that closes
  itself after 25 seconds (it pauses while you hover or tab into it) and never shows again.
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
   ranking with variety rules, and a visible reason for every item. Version 0 done (content based).
   Next: SPECTER2 embeddings computed offline, taste synced to accounts, collaborative signals.
4. **Story tracking.** Create a story from one or more sources, attach new sources to it, show a
   timeline, and write short cited updates that report only what changed.
5. **Research explainers.** Structured, evidence-linked explanations at easy, medium and
   technical levels, then diagrams and charts, and short reels only once the visuals are reliable.

Accounts, friends, sharing and discussions have shipped. Private accounts, follow requests,
reporting and blocking, native apps and payments are not built yet. The running task list is
kept in the project's `research/todo.md`.

## Tech stack

| Layer      | Choice                                                                   |
| ---------- | ------------------------------------------------------------------------ |
| Framework  | Next.js 16 (App Router, React 19, TypeScript, strict mode)               |
| Styling    | Tailwind CSS v4                                                          |
| Data       | alphaXiv's public feed API (MCP `get_hot_feed` as a fallback) and the OpenAlex works API |
| Accounts and data | Supabase (Postgres with row level security, email code and Google sign in) |
| Validation | zod, for environment variables, query parameters and upstream payloads   |
| Tests      | Vitest, run against fixtures modelled on real alphaXiv responses. The database rules are tested separately in PGlite |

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

To add a sandbox video by hand, copy its `.mp4`, `.vtt` captions and `.jpg` poster into
`public/premade/` and add one entry to `src/lib/sandbox/videos.json` (the `paper-videos` tool does
both). `sourceType` can be `paper` or `article`. Sandbox items never mix into the other tabs.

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
    login/page.tsx            Sign in with Google or an email code
    profile/page.tsx          Profile, username, friends, library counts and sign out
    u/[username]/page.tsx     Public profile with followers and following
    people/page.tsx           Find people and follow back suggestions
    inbox/page.tsx            Posts friends sent you
    discuss/[id]/page.tsx     Discussion thread for one post
    comments/page.tsx         Everything you have commented, linked to each thread
    settings/page.tsx         Settings, with settings/founders/page.tsx
    layout.tsx, globals.css   fonts and the Platinum theme classes
  components/
    desktop/                  menu bar, window, dock, wallpaper and toast alerts
    feed/                     For You feed, post card, generated cover, topic stories row
    library/SavedView.tsx     saved and liked grid
    account/                  login and profile views, and the library sync hook
    social/                   avatar, follow button, share sheet, people, inbox, public profile
    discuss/                  discussion page, threaded comment, composer, comment text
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
    library/state.ts          likes, saves and hidden items as pure functions, and merging
    account/validate.ts       email, code, name and redirect checks
    social/                   username rules and relative times
    discuss/                  labels, thread building and sorting, comment formatting
    sandbox/                  the team's own explainer videos (items.ts reads videos.json)
    changelog/releases.ts     the What's new release notes
    client/                   browser stores (library, wallpaper, speed), the API client,
                              the Supabase client, sign in state and library sync
    palette.ts                colours, initials and generated cover blocks
    alphaxiv/
      feed.ts                 builds the alphaXiv catalog and serves feed pages
      feed-api.ts             feed API client and lenient parser
      item.ts                 converts an alphaXiv paper to a FeedItem
      mcp.ts, paper-page.ts   MCP fallback
      html.ts, schema.ts, ids.ts, http.ts, cache.ts, types.ts
    config.ts                 zod-validated environment variables
    format.ts                 counts, dates and plain-text helpers
supabase/schema.sql           profiles and libraries tables with row level security
supabase/social.sql           usernames, follows and shares, with their security rules
supabase/discussions.sql      discussions, comments and votes, with their security rules
supabase/performance.sql      search indexes and the friends_of function
supabase/friend-likes.sql     likes shared with friends, readable only by mutual friends
supabase/studio.sql           Studio reel requests, PDF uploads and finished reels
supabase/portfolio.sql        saves and top interests shared with friends, for portfolios
supabase/invites.sql          scrambled record of invites sent, with the 5 a day limit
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
| `OPENALEX_FIELDS`   | `finance,economics,politics,psychology,history` | Academic fields read from OpenAlex, in order, or `none` to turn OpenAlex off |
| `OPENALEX_PER_FIELD`| `30`                              | Papers per field (1 to 100) |
| `OPENALEX_DAYS`     | `120`                             | How far back to look for new papers (7 to 730 days) |
| `NEXT_PUBLIC_SUPABASE_URL` | none                     | Supabase project URL. With the key below, turns on sign in and synced libraries |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | none                | Supabase anon or publishable key. Safe in the browser because row level security protects the data |
| `RESEND_API_KEY`                | none                | Server only, never `NEXT_PUBLIC_`. Lets `/api/invite` email invites from Citetheory. Without it, Invite opens the user's own email app |
| `INVITE_FROM`                   | none                | Sender for invites, on a domain verified in Resend, for example `Citetheory <invites@citetheory.app>` |
| `OPENALEX_API_KEY`  | none                              | Free OpenAlex key from openalex.org/settings/api. Without it, requests share a small daily budget per IP address. Server only |

### Accounts (optional)

Sign in runs entirely in the browser with Supabase. Each user can only read and write their own
rows, which the database enforces.

1. Create a free project at [supabase.com](https://supabase.com).
2. In **SQL Editor**, run [`supabase/schema.sql`](supabase/schema.sql). It creates `profiles` and
   `libraries`, the row level security rules, and a trigger that makes a profile for each new user.
   Then run [`supabase/social.sql`](supabase/social.sql) for usernames, follows and shares, and
   [`supabase/discussions.sql`](supabase/discussions.sql) for discussions, and
   [`supabase/performance.sql`](supabase/performance.sql) for fast name search and a one-query
   friends list, then [`supabase/discussion-labels.sql`](supabase/discussion-labels.sql) to move
   discussions to the three labels Question, Evidence and Take, then
   [`supabase/friend-likes.sql`](supabase/friend-likes.sql) so friends' likes can shape each other's
   feeds, [`supabase/portfolio.sql`](supabase/portfolio.sql) for friends' portfolios, [`supabase/invites.sql`](supabase/invites.sql) for email invites, then [`supabase/studio.sql`](supabase/studio.sql) for the Studio app (reel requests,
   private PDF uploads and the public reels bucket). Reels are made by `tools/worker.py` in the
   paper-videos repo. All files are safe to run again.
3. **Authentication, Emails, Templates.** In both **Magic link** and **Confirm signup**, put the
   code in the email, for example `<p>Your Research Feed code is <strong>{{ .Token }}</strong></p>`.
   Without `{{ .Token }}` people get a link instead of a code.
4. **Authentication, URL Configuration.** Set Site URL to the live site. Add redirect URLs
   `http://localhost:3000/login**` and `https://<your-domain>/login**`.
5. **Google.** In Google Cloud Console, create an OAuth client (Web application). Add the
   authorised redirect URI `https://<project-ref>.supabase.co/auth/v1/callback`. Paste the client
   ID and secret into Supabase under **Authentication, Sign In / Providers, Google**, and enable it.
6. Put `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` in `.env.local`, and in the
   Vercel project's environment variables, then redeploy.
7. Before launch, add your own email sender (for example Resend) under **Authentication, Emails,
   SMTP Settings**. The built-in sender has a very low hourly limit.

How the library syncs: the first time you sign in on a device, what is in the browser is merged
with your account. After that the account is the source of truth: changes upload within a second,
and the app pulls the latest copy whenever the tab comes back into view. Signing out clears the
library from that browser.

### MCP fallback (optional)

The feed works without a key. To add the MCP fallback, create a key in alphaXiv under
**Settings, MCP/API**, put it in `.env.local` as `ALPHAXIV_API_KEY`, and restart the server. To
force the MCP route, also set `FEED_SOURCE=mcp`. The key is sent as a bearer token from the server
and never reaches the browser.

## Recommendations

The engine lives in `src/lib/reco/` and is plain TypeScript with no model to host.

- **Items.** Each item becomes a weighted term vector (title words count twice, IDF from the
  catalog), plus its topics, authors, age and a quality prior (citations, or alphaXiv likes,
  views and comments, scaled within its field, with small bonuses for peer review and video).
- **Taste.** A profile of term and topic weights built from signals. Strong: save, open the
  original, share, watch to the end, seed papers. Light: like, a long view. Negative: a fast skip,
  hide, less like this. Older signals fade with a 45 day half-life.
- **Score.** Relevance, recency, quality and novelty, blended with named weights in
  `config.ts`. While the profile is thin, recency and quality carry more of the score.
- **Variety.** MMR re-ranking keeps near-duplicates apart, no topic fills more than 5 of any 8
  slots, and about one slot in six goes to a nearby field, picked with a daily seed.
- **Why this.** One sentence from the biggest reason: a followed author, a similar paper you saved,
  a matching interest, or the item's own standing.
- **Privacy.** The profile is kept in the browser (`rf-taste-v1`) and sent with each request. The
  server ranks and forgets it.
- **Tests.** `tests/reco.test.ts` covers the parts. `tests/reco-sim.test.ts` runs 40 simulated
  readers over 1,200 items: precision in later sessions is about 0.77, against about 0.2 for
  random, popular and newest.

The design notes and next steps are in the project's `research/rec-engine.md`.

## API

`POST /api/recommend` returns a ranked page for a taste profile.

```jsonc
{ "profile": { "v": 1, "...": "from rf-taste-v1" }, "cursor": 0, "limit": 8, "day": 20788,
  "filter": { "sourceTypes": [], "videoOnly": false, "topic": null } }
```

The answer has the same shape as `/api/feed`, with `whyRecommended` set by the engine. `day` is
the number of days since 1970 and must be within two days of today. Bodies over 64 KB are refused.

`GET /api/seed?q=` finds papers to seed a taste profile, from the catalog and OpenAlex. `q` can be
a title, DOI, arXiv id or OpenAlex id, 3 to 300 characters.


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

## Releasing

Every update ships with a release note. Add an entry at the top of
`src/lib/changelog/releases.ts` (version, date, a title and highlights written for users) and set
the same `version` in `package.json`. Settings shows these in What's new, newest first.
`tests/releases.test.ts` fails if the two do not match.

## Speed and security

- The built feed catalog is cached compressed in the Next.js data cache, so a new server instance
  answers in about 0.1 s instead of rebuilding it from alphaXiv and OpenAlex (about 4 s).
- The sign-in library loads after the page appears, not before.
- Discussions arrive with the page from the server, then refresh in the browser.
- Reels decode one video per slide (no blurred copy), and remember where each video was paused.
- Every response carries a Content Security Policy, HSTS, `X-Frame-Options: DENY`,
  `nosniff`, a strict referrer policy and a permissions policy (see `next.config.ts`). Scripts
  may only come from this site, connections only to this site and Supabase, media only from this
  site and alphaXiv.
- All user data is protected by row level security in Supabase. The rules are tested in
  PGlite against every file in `supabase/`.

## Content and sources

Videos, abstracts, author names and counts belong to alphaXiv, the publishers and the authors.
The app links to the original for every item and does not republish full text. New sources should
use documented APIs or RSS and Atom feeds, and respect each source's terms, rate limits and
licences.

## License

[MIT](LICENSE). Based on [alphaXiv Scroll](https://github.com/m3ghajoshi/alphaxiv-doomscroll),
copyright (c) 2026 m3ghajoshi. The original copyright and licence notice are kept in
[LICENSE](LICENSE).
