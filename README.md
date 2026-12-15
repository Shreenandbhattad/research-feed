# Citetheory

A personalised, source-linked feed for research papers and articles, with explainers you can watch,
listen to or read. Every item links to its original source, and every number in our own explainers
is checked against the paper. The project was called Research Feed until version 0.13.

## Status

Early, but a full loop already works: discover a paper or article, watch, hear or read a short
explainer, discuss it, share it with friends, and request an explainer of any paper you choose.

At the centre is our own explainer engine (see [Our explainers](#our-explainers)), which turns a
paper into a fact-checked video, audio explainer and article. Around it, the feed reads recent
journal research from OpenAlex (finance, economics, politics, psychology and history) and trending
AI papers from arXiv listings. Everything is converted into one general item model.

The app looks like a classic Macintosh desktop: a menu bar, Platinum windows with pinstripe title
bars, a colourful dock and changeable desktop pictures.

What works today:

- **For You.** An Instagram-style feed of post cards. Papers with a video show their poster and
  open in Reels. Papers without one get a generated pixel cover. Each card has like, discuss,
  share, save and hide, and double tapping a cover likes it. Author names open author pages.
- **Recommendations.** The feed learns from what you save, open, share, like, hide and watch, from
  the fields and papers you pick in "Tune your feed", from the authors you read and the people they
  write with, from topics next to yours, from what your friends like, and from what you did in the
  last few hours. Posts you keep scrolling past make way for new ones. Every post says why it is
  there. See [Recommendations](#recommendations).
- **Fields and topics.** A row of bubbles at the top filters the feed, and tabs switch between all
  posts, reels and the Sandbox.
- **Reels.** A full-screen vertical feed with swipe, tap to pause, hold for 2x speed, a speed
  toggle, captions, and a side rail for like, discuss, share and save. The zoom box in the title
  bar switches to fullscreen, which shows the paper's details beside the reel and stays on across
  tabs and visits.
- **Watch, listen or read.** Every Sandbox explainer comes as a video, a fast-paced audio
  explainer and a written article with properly typeset formulas; tabs in the Reels title bar
  switch between them. The choice is remembered across visits. Articles also open on their own at
  `/read/<slug>`.
- **Seasons.** The Sandbox is told as seasons: papers linked into one argument, with a recall, a
  prediction, the explainer and a checked reveal in each episode. The first season, How big should
  a model be?, sits at the top of For You.
- **Studio.** Paste a paper link, arXiv id or DOI, or upload a PDF, and an explainer is made for
  you. Your reels appear in Studio when ready, next to the reels you saved, as a video, an audio
  version and an article. Reels are made in the cloud by a GitHub Actions worker in `paper-videos`,
  woken the moment you send a paper. Reels from a link join the Sandbox feed for everyone; uploaded
  PDFs stay private.
- **Author pages.** `/author?name=...` shows an author's papers, citations, research topics, video
  explainers and a graph of who they write with, using OpenAlex. Follow an author from there.
- **Profile and sign in.** Sign in with Google or a one-time code sent by email. Likes, saves and
  hidden posts then follow you to every device. Without sign in, the library stays in the browser.
  Accounts are optional and run on Supabase.
- **Friends.** Pick a username, find people and follow them. Two people who follow each other are
  friends. A friend's profile shows their portfolio: top interests, saved papers and likes. Share a
  post with friends, and invite someone new by email from the Profile page. Sharing with friends
  can be switched off in Profile.
- **Discussions.** Every post has a Reddit-style discussion at `/discuss/<item id>`: threaded
  replies, votes, sorting and labels (Question, Evidence, Take). Anyone can read; posting needs an
  account.
- **Settings.** Your library (saved and liked posts), your taste, What's new, desktop pictures
  (including Shuffle, which changes the picture every 10 minutes) and an About section.
- **Welcome.** First-time visitors see a short introduction that closes itself and never shows
  again.
- **Original first.** Every item links to its original source and shows its source type, status
  and a short reason it is in the feed.

## Our explainers

Every Sandbox explainer is made independently, in the separate `paper-videos` project, from the
paper itself:

1. **Read the paper.** The fetcher keeps what most text extractors drop: display equations as
   exact TeX with their numbers, tables, footnotes, appendices, and every figure as an image with
   its caption.
2. **Plan once.** A single AI call writes a structured brief (question, method, equations,
   evidence, limits) and a storyboard. This is the only AI cost, about 0.15 to 0.25 USD a paper,
   or under a cent on a small model.
3. **Check every number.** Before anything renders, a validator refuses any number on screen that
   is not in the paper, any quote that is not word for word, any formula that does not typeset and
   any plotted constant the paper does not state.
4. **Render without AI.** Scenes are drawn with Manim: exact equations built term by term, the
   paper's real figures with zoom-ins, 3D surfaces of its formulas, charts, networks and more,
   with narration, captions, chapter cards and music. Eight academic colour palettes are built in.
5. **Three formats.** The same checked storyboard becomes a video, a fast audio explainer and a
   markdown article with typeset formulas that people and agents can read.

The Studio app sends user requests to the same pipeline. The storyboard step can use Claude or any
OpenAI-compatible endpoint; the same checks judge every reply. After a request is saved, the app
calls `/api/studio/wake`, which checks the person has a queued job and dispatches the `Studio`
workflow in the paper-videos repo. The workflow also runs every six hours as a safety net. Finished
link reels are read from the `public_reels` view and shown in the Sandbox feed as `studio:<id>`.

### Seasons

The Sandbox is organised as seasons: a few papers linked into one argument. The first,
**How big should a model be?**, runs Kaplan et al. (2020), then Hoffmann et al. (2022, Chinchilla),
then Touvron et al. (2023, LLaMA). Each episode is a short flow: recall the last episode, predict
the answer, watch, listen or read, then see the answer in the paper's own words with its figure and
the authors' stated limits. Episodes unlock one a day, with an option to go early, and progress is
kept on the device.

No quote, no edge: every link between episodes is the next paper's own sentence citing the last
one. `tools/check_season.py` in `paper-videos` refuses a season unless every such sentence, every
prediction answer and every limit is word for word in its paper, and every citation label resolves
to a reference titled as the cited paper. Each season names a human editor.

## Roadmap

Work is planned in this order. Each step should be usable before the next one starts.

1. **Generalise the feed.** Optional video, text cards, source labels and filters. Done.
2. **More sources.** OpenAlex, arXiv and Crossref for papers, RSS and Atom for articles, blogs and
   newsletters, and de-duplication by DOI, arXiv ID and canonical URL.
3. **Personal feed.** Follow topics and sources, save items, hide and mute controls, a ranking
   with variety rules, and a visible reason for every item. Done: content, authors, co-authors,
   topic neighbours, friends, session intent and fatigue. Next: embeddings computed offline and
   taste synced to accounts.
4. **Story tracking.** Create a story from one or more sources, attach new sources to it, show a
   timeline, and write short cited updates that report only what changed.
5. **Research explainers.** Fact-checked video, audio and written explainers with exact
   equations and real figures are live. Next: explainers for every paper on request, at easy,
   medium and technical levels.

Accounts, friends, portfolios, sharing, discussions and Studio have shipped. Private accounts, follow requests,
reporting and blocking, native apps and payments are not built yet. The running task list is
kept in the project's `research/todo.md`.

## Tech stack

| Layer      | Choice                                                                   |
| ---------- | ------------------------------------------------------------------------ |
| Framework  | Next.js 16 (App Router, React 19, TypeScript, strict mode)               |
| Styling    | Tailwind CSS v4                                                          |
| Data       | OpenAlex works API, arXiv listings, and our own explainers |
| Explainers | Python, Manim, matplotlib mathtext, edge-tts and ffmpeg, in `paper-videos` |
| Accounts and data | Supabase (Postgres with row level security, email code and Google sign in) |
| Validation | zod, for environment variables, query parameters and upstream payloads   |
| Tests      | Vitest with fixtures for every source. The database rules are tested separately in PGlite |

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

To add a Sandbox explainer by hand, copy its `.mp4`, `.vtt` captions and `.jpg` poster (and
optionally `.mp3` and `.md`) into `public/premade/` and add one entry to
`src/lib/sandbox/videos.json`. The `paper-videos` tools do both. An article-only entry sets
`"video": false` and `"article": true`.

Trending AI papers come from alphaXiv's public listings through a small adapter in
`src/lib/alphaxiv/`, read on the server and cached. Its settings are in `.env.example`.

## Directory structure

```
.github/workflows/ci.yml      lint, typecheck, tests and build on every push and PR
src/
  app/
    api/feed/route.ts         GET /api/feed with validated cursor, limit, type, video and topic
    api/recommend/route.ts    POST /api/recommend: a ranked page for a taste profile
    api/seed/route.ts         paper search for "Tune your feed"
    api/invite/route.ts       sends an invite email when Resend is set up
    api/studio/wake/route.ts  starts the cloud Studio worker for a queued request
    page.tsx                  For You
    reels/page.tsx            Reels, optionally starting at ?start=<item id>
    read/[slug]/page.tsx      a Sandbox article
    season/[slug]/            a season and its episode flow
    studio/page.tsx           Studio: request explainers, see your reels and saved reels
    author/page.tsx           author page with papers, videos and collaborators
    saved/page.tsx            saved and liked posts, opened from Settings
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
    reel/                     paper panel, Watch, Listen and Read tabs and views
    article/ArticleBody.tsx   article renderer with KaTeX formulas
    studio/StudioView.tsx     Studio requests and reels
    authors/                  author page and collaboration graph
    account/                  login and profile views, and the library sync hook
    social/                   avatar, follow button, share sheet, people, inbox, public profile,
                              friend portfolios and the invite button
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
    sandbox/                  our own explainers (items.ts reads videos.json)
    seasons/                  season data from check_season.py and the unlock rules
    reco/                     the recommendation engine (see Recommendations)
    article/markdown.ts       safe markdown parser for articles
    openalex/author.ts        author pages from OpenAlex
    studio/link.ts            turns a link, arXiv id or DOI into a paper URL
    studio/reels.ts           turns public Studio reels into Sandbox feed items
    studio/wake.ts            the GitHub workflow dispatch request
    changelog/releases.ts     the What's new release notes
    client/                   browser stores (library, taste, wallpaper, speed, reel mode, view
                              preferences, impressions), the API client, the Supabase client,
                              sign in, library and likes sync, friends, Studio and invites
    palette.ts                colours, initials and generated cover blocks
    alphaxiv/                 adapter for the arXiv listings (trending AI papers)
    config.ts                 zod-validated environment variables
    format.ts                 counts, dates and plain-text helpers
supabase/schema.sql           profiles and libraries tables with row level security
supabase/social.sql           usernames, follows and shares, with their security rules
supabase/discussions.sql      discussions, comments and votes, with their security rules
supabase/performance.sql      search indexes and the friends_of function
supabase/discussion-labels.sql the Question, Evidence and Take labels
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
| `FEED_*`, `ALPHAXIV_*`, `HOT_FEED_LIMIT` | see `.env.example` | Settings for the arXiv listings adapter |
| `CACHE_TTL_SECONDS` | `1800` | How long the server keeps the built catalog |
| `OPENALEX_FIELDS`   | `finance,economics,politics,psychology,history` | Academic fields read from OpenAlex, in order, or `none` to turn OpenAlex off |
| `OPENALEX_PER_FIELD`| `30`                              | Papers per field (1 to 100) |
| `OPENALEX_DAYS`     | `120`                             | How far back to look for new papers (7 to 730 days) |
| `NEXT_PUBLIC_SUPABASE_URL` | none                     | Supabase project URL. With the key below, turns on sign in and synced libraries |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | none                | Supabase anon or publishable key. Safe in the browser because row level security protects the data |
| `RESEND_API_KEY`                | none                | Server only, never `NEXT_PUBLIC_`. Lets `/api/invite` email invites from Citetheory. Without it, Invite opens the user's own email app |
| `INVITE_FROM`                   | none                | Sender for invites, on a domain verified in Resend, for example `Citetheory <invites@citetheory.app>` |
| `GITHUB_DISPATCH_REPO`          | none                | Server only. The paper-videos repo as `owner/name`, for example `you/paper-videos` |
| `GITHUB_DISPATCH_TOKEN`         | none                | Server only, never `NEXT_PUBLIC_`. Fine-grained token with Contents read and write on that repo. Lets `/api/studio/wake` start the Studio worker. Without it, reels wait for the six-hourly run |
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
   code in the email, for example `<p>Your Citetheory code is <strong>{{ .Token }}</strong></p>`.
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

## Recommendations

The engine lives in `src/lib/reco/` and is plain TypeScript with no model to host.

- **Items.** Each item becomes a weighted term vector (title words count twice, IDF from the
  catalog), plus its topics, authors, age and a quality prior (citations, or community likes,
  views and comments, scaled within its field, with small bonuses for peer review and video).
- **Taste.** A profile of term, topic and author weights built from signals. Strong: save, open
  the original, share, watch to the end, seed papers. Light: like, a long view. Negative: a fast
  skip, hide, less like this. Older signals fade with a 45 day half-life.
- **People.** Followed authors rank higher, and so do authors you keep reading. A co-author graph
  built from the catalog lifts papers by the people they write with.
- **Topics.** Topics that often appear together spread interest to their neighbours, so a feed can
  grow beyond the topics you started with.
- **Friends.** Papers mutual friends liked, and topics they read, get a lift. Friends' likes are
  read from Supabase with row level security and sent with each request in summary form.
- **This visit.** What you engaged with in the last 6 hours counts extra, so related work rises
  within the same visit. Papers you just engaged with step aside for a few hours, and posts you
  keep scrolling past without engaging slowly sink.
- **Score.** Relevance, recency, quality and novelty, blended with named weights in
  `config.ts`. While the profile is thin, recency and quality carry more of the score.
- **Variety.** MMR re-ranking keeps near-duplicates apart, no topic fills more than 5 of any 8
  slots, and about one slot in six goes to a nearby field, picked with a daily seed.
- **Why this.** One sentence from the biggest reason: a followed author, friends who liked it, a
  co-author, a similar paper you saved, a matching or nearby interest, or the item's own standing.
- **Privacy.** The profile (`rf-taste-v1`) and the count of posts you have seen (`rf-seen-v1`) stay
  in the browser and are sent with each request. The server ranks and forgets them.
- **Tests.** `tests/reco.test.ts`, `tests/reco-network.test.ts` and `tests/reco-session.test.ts`
  cover the parts. `tests/reco-sim.test.ts` runs 40 simulated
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
      "id": "sandbox:transformer",
      "sourceType": "paper",
      "sourceStatus": "peer-reviewed",
      "title": "Attention Is All You Need",
      "summary": "The Transformer replaces recurrence with scaled dot-product attention.",
      "authors": [{ "name": "Ashish Vaswani", "profileUrl": null, "affiliation": null }],
      "publisher": "NeurIPS 2017",
      "publishedAt": "2017-06-12",
      "canonicalUrl": "https://arxiv.org/abs/1706.03762",
      "topics": ["Machine Learning", "Language"],
      "entities": [],
      "thumbnailUrl": "/premade/transformer.jpg",
      "explainer": {
        "src": "/premade/transformer.mp4",
        "poster": "/premade/transformer.jpg",
        "captions": "/premade/transformer.vtt",
        "vertical": true,
        "audio": "/premade/transformer.mp3",
        "article": "/premade/transformer.md"
      },
      "article": "/premade/transformer.md",
      "storyIds": [],
      "whyRecommended": "Explained by a Citetheory sandbox video",
      "origin": { "provider": "sandbox", "label": "Sandbox", "rank": 1 },
      "community": null
    }
  ],
  "nextCursor": 5,          // pass back to get the next page, null at the end
  "scanned": 800,           // unique items read from all lists
  "total": 800,             // items that match the filter
  "sourceTypes": ["paper"], // source types present in the catalog
  "source": "feed-api"
}
```

`explainer` and `thumbnailUrl` are `null` for items without a video, `audio` and `article` are
`null` when there is no listen or read version, and `community` is `null` for
sources that have no community page. `comments` is `null` when the source gives no count, and the
UI then shows **Discuss**.

## Controls

| Gesture or key                  | Action |
| ------------------------------- | ------ |
| Swipe or scroll, arrow keys, `j` `k` | Previous or next item |
| Tap a video, `space`            | Pause or resume, showing the mute, play and rotate buttons while paused |
| "Tap for sound", `m`            | Mute or unmute the whole feed |
| Press and hold a video          | Play at 2x speed until you let go |
| Zoom box in the Reels title bar | Fullscreen, with the paper's details beside the reel |
| Watch, Listen, Read tabs        | Switch how to take in an explainer (remembered) |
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
time, so builds never need network access to the sources. The server needs outbound HTTPS to
OpenAlex and the arXiv listings. The catalog cache is in memory, so each server instance builds its
own. Studio reels are made by `paper-videos/tools/worker.py`, run by GitHub Actions, never by this
server.

## Releasing

Every update ships with a release note. Add an entry at the top of
`src/lib/changelog/releases.ts` (version, date, a title and highlights written for users) and set
the same `version` in `package.json`. Settings shows these in What's new, newest first.
`tests/releases.test.ts` fails if the two do not match.

## Speed and security

- The built feed catalog is cached compressed in the Next.js data cache, so a new server instance
  answers in about 0.1 s instead of rebuilding it from its sources (about 4 s).
- The sign-in library loads after the page appears, not before.
- Discussions arrive with the page from the server, then refresh in the browser.
- Reels decode one video per slide (no blurred copy), and remember where each video was paused.
- Every response carries a Content Security Policy, HSTS, `X-Frame-Options: DENY`,
  `nosniff`, a strict referrer policy and a permissions policy (see `next.config.ts`). Scripts
  may only come from this site, connections only to this site and Supabase, and media only from
  this site, Supabase Storage (Studio reels) and the listings' video host.
- All user data is protected by row level security in Supabase. The rules are tested in
  PGlite against every file in `supabase/`.

## Content and sources

Papers, abstracts, figures and author names belong to the publishers and the authors. Our own
explainers quote figures and equations from openly available papers and always link to the
original.
The app links to the original for every item and does not republish full text. New sources should
use documented APIs or RSS and Atom feeds, and respect each source's terms, rate limits and
licences.

## License

[MIT](LICENSE). The reel player began from an MIT-licensed project by m3ghajoshi; its copyright
notice is kept in [LICENSE](LICENSE).
