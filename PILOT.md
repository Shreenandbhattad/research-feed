# cite question trails

The first three posts and their films ship with the app. No new Supabase setup or action is required. Existing Studio jobs keep their draft review step.

## Try it

Open [/q/seaweed/call](https://research-feed-mu.vercel.app/q/seaweed/call) signed out. Choose an answer, follow the rain question and save it. Return to For You and reopen it from Saved questions. Send a question to yourself by copying its link. The link should open that same question without including your guess.

The level menu switches between Quick, Standard and Deep. Auto starts at Standard and adapts after two different questions answered correctly or incorrectly in a row at the current level. A fixed choice overrides Auto. The browser keeps level, progress and the last question path for each account. Feed ranking receives only the resolved difficulty alongside the existing recommendation inputs. Each difficulty has its own explanation and call link. The underlying film stays the same.

Saved questions stay in this browser. A prediction and its optional reason live in the page until you leave. Sharing a link sends the question only. If you explicitly include your response in a friend share, the recipient can compare after the reveal. This is a display choice. The inbox stores the response as soon as you send it.

## Edit an episode

1. Pick a source already in `src/lib/feed/reading-seed.json`. Keep its ID and original URL. Check quantities and limits against the paper, then edit `src/lib/pilot.ts` and add the Quick and Deep editions. Keep existing step keys stable for shared links.
2. Write the narration in `scripts/pilot/voice.py`. Build a matching diagram in `scripts/pilot/render.py`. The illustrations are schematic. Every episode has seven beats and uses timed captions. The first three films are individually scripted. The regular Studio queue does not automatically author these diagrams.
3. Render with Python 3.13, FFmpeg and ffprobe. Use macOS supplemental fonts or DejaVu on Linux. Voice creation calls Edge TTS. Results are cached locally for subsequent renders.

```sh
python3 -m venv .pilot-cache/venv
.pilot-cache/venv/bin/pip install edge-tts Pillow numpy scipy
.pilot-cache/venv/bin/python scripts/pilot/voice.py
.pilot-cache/venv/bin/python scripts/pilot/render.py seaweed
```

Omit the slug to render all films. Inspect each MP4 with audio and muted, check the captions against the article and keep the duration in the card current. Commit approved media from `public/premade` with the matching copy. No video generation runs on a reader’s phone.

## Pilot checks

Ask a few readers to try the feed without prompting them to tap a question. Ask what they learned and what remains unknown. Record whether they chose a second question, came back another day, or sent a link that someone opened. Keep those separate. This pilot adds no remote analytics.
