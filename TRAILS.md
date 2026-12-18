# Research trails and article reels

Open **Research trail** on a post or reel. Each branch explains the connection through shared words, authors, topics or subject areas. Use **Branch here** to explore another post, **Copy trail** to share up to six previous steps, or **Make a reel** to request a draft from a source that has no video. Matches depend on the current catalog. The app skips duplicates and can leave a section empty when nothing matches.

## Rollout

1. Run [supabase/trails.sql](supabase/trails.sql) in your Supabase SQL editor after [supabase/studio.sql](supabase/studio.sql). Existing published reels retain their visibility. The new worker requires this migration.
2. Deploy the updated web app with the existing Supabase settings. Deploy the matching `paper-videos` worker and Studio workflow to its default branch. Keep `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `API_KEY`, `BASE_URL` and `MODEL` in GitHub Actions secrets. The service role key belongs only in the worker. The site's existing GitHub dispatch configuration handles immediate requests and revisions.
3. Run **Studio** from GitHub Actions to import reading metadata. Scheduled runs repeat every six hours. User dispatches skip the feed refresh. The bundled snapshot supplies 59 posts even if the database has no articles.
4. Optional daily drafting uses the repository variables below in `paper-videos`. Leave them unset to keep only manual reel requests and scheduled feed refreshes.

| Variable | Value |
| --- | --- |
| `TRAIL_APP_URL` | HTTPS origin of the deployed app, without a path |
| `TRAIL_SEED_ID` | Use `opening` for the six launch stories and subsequent articles. For a single research trail, use the decoded `id` from its URL, including its prefix. |
| `TRAIL_EDITOR_ID` | Supabase profile UUID of the consenting account that owns and reviews the drafts |
| `STUDIO_DAILY_DRAFTS` | Optional production cap per UTC day. Defaults to 1 once configured. Use 0 to pause, 6 for the launch batch, or up to 24 for ongoing production. |
| `STUDIO_SECOND_PASS` | Set to 1 to request a separate model edit on articles. By default a validated first draft goes to rendering. |

The worker fetches `/api/trail?id=opening` or a specific trail. The opening order is a spinning asteroid, seaweed walls, AI at work, the wildlife index, navigation without GPS and a cosmic thought experiment. The same hooks appear on illustrated cards for new readers. Later candidates rotate among publications, favoring recent articles with concrete examples or questions. A source still needs a readable full article.

Each scheduled or manual run queues up to six unique URLs, skipping existing jobs and waiting for previous automated jobs to finish. The service-only function `queue_trail_batch` enforces the configured daily cap across runs. Manual requests keep their own limits and get priority. Two jobs can prepare at once, with one active render. Nothing is published automatically. To retry a failed source, remove its failed job first.

Start with a small batch. Actual throughput depends on the runner and external services. Each stored version consumes space, even when unlisted. Check Storage, Actions minutes and your existing script model allowance before raising it. No new hosting or paid image service is required. Edge TTS and Wikimedia availability can affect completion times.

## Before publishing

In Studio, play the entire draft and open **Review and edit draft**. Compare each passage with the original, especially who found what, units, uncertainty and limits. Check each photo's relevance, source and credit. Search results can be approximate and may change when rebuilding. Only use content you can share. You can change headings, narration, summaries and, for articles, photo subjects and highlights. Each draft allows up to three rebuild attempts. A successful rebuild needs another review. Choose **Approve and publish** to add a link reel to the public feed. Approval records the owner's decision. It does not certify scientific accuracy.

The uploaded PDF bucket is private. Rendered files use the existing public `studio-reels` bucket. Drafts and PDF reels stay out of the public feed, but anyone with their media URLs can play them. Removing a job does not erase existing storage objects. Account for old revisions when managing storage.

## Sources and rendering

The scheduled importer reads One Useful Thing and Experimental History on Substack, The Gradient, Quanta Magazine, Our World in Data and MIT News. It saves short descriptions, dates, bylines, topics and links. A reel needs a readable full source. Paywalls and short excerpts can prevent generation.

Studio uses structured plans with source excerpts and numeric checks. Articles use credited contextual photos, animated illustrations, a synthesized sound bed and word-highlighted captions built into the video. When a photo cannot be retrieved the renderer draws a typographic illustration. The paper renderer uses animated diagrams and data charts. Both output 1080 × 1920 video, a poster and a separate WebVTT file. Models still draft and edit text. Rendering and matching use built-in code.
