"""Author and voice the CITE pilot. Run with Python 3.13, edge-tts, Pillow, numpy, scipy and ffmpeg."""

import asyncio
import hashlib
import json
import subprocess
from pathlib import Path

import edge_tts

# One camera cue per narration beat. Figures are checked against the studies in src/lib/pilot.ts.
films = {
    "seaweed": [
        (
            "Can seaweed\nmake a house?",
            "THE PROTOTYPE",
            "Imagine a wall you can wash away. Would you ever want one?",
        ),
        (
            "From kelp\nto a thread",
            "ALGINATE MIX",
            "At MIT, researchers took a substance from brown algae, called alginate, and mixed it with another polymer.",
        ),
        (
            "The robot\nspins a skin",
            "ELECTROSPINNING",
            "Watch the tip of this arm. An electric field draws tiny fibers across curved aluminum ribs.",
        ),
        (
            "A pavilion,\nlayer by layer",
            "REUSABLE FRAME",
            "The fibers overlap into a skin. The metal underneath gives the pavilion its shape.",
        ),
        (
            "About 2 grams\nper square meter",
            "MEMBRANE ONLY",
            "That skin uses about two grams of material per square meter. The frame is extra.",
        ),
        (
            "What if\nit rains?",
            "WATER SOLUBLE",
            "Here's the catch. Water can dissolve the skin. That's a problem for a roof.",
        ),
        (
            "A wall with\nan exit plan",
            "INDOOR EXHIBITS",
            "But picture an exhibition. When the show ends, wash off the skin and use the frame again.",
        ),
    ],
    "rover": [
        (
            "Where am I\nwithout GPS?",
            "THE PUZZLE",
            "You see tree trunks. Your map sees treetops. How do you know where you are?",
        ),
        (
            "Same park,\ntwo views",
            "MERIDIAN",
            "MIT's Meridian system gives a rover an aerial picture and a camera looking out from the ground.",
        ),
        (
            "Keep just\nthe pattern",
            "TREES + EDGES",
            "Forget the leaves. Turn tree positions into dots, and the edges of paths into lines.",
        ),
        (
            "One tree could\nbe anywhere",
            "POSSIBLE MATCHES",
            "One tree fits lots of places. But drive past a few, then turn.",
        ),
        (
            "The turn is\na clue",
            "MOTION + MAP",
            "Now the spacing and the turn have to fit the same patch of map. That rules out lookalikes.",
        ),
        (
            "How close\ndid it get?",
            "20 KM OF TRAVEL",
            "Over twenty kilometers of travel, the researchers report an average error of two and a half meters along the optimized routes.",
        ),
        (
            "No GPS.\nStill a map.",
            "THE LIMIT",
            "That's an average. And take away the overhead image, and you've taken away the very thing it matches against.",
        ),
    ],
    "spin": [
        (
            "Why doesn’t it\nfly apart?",
            "ASTEROID 491384",
            "This asteroid is about two and a half kilometers across. A day here lasts just over four minutes.",
        ),
        (
            "Imagine a\npile of rubble",
            "GRAVITY",
            "If loose rocks are held together by gravity alone, spinning too fast lets them escape.",
        ),
        (
            "A speed limit\nfor loose rock",
            "ABOUT 2.2 HOURS",
            "For a big rubble pile, the usual limit is roughly one turn every two point two hours.",
        ),
        (
            "How can we\ntime a spin?",
            "RUBIN OBSERVATORY",
            "Astronomers watched the brightness change. A turning rock shows us different faces, so the pattern repeats.",
        ),
        (
            "66 unusually\nfast spinners",
            "SURVEY RESULT",
            "In data from the Rubin Observatory, a team identified sixty-six asteroids spinning faster than that limit.",
        ),
        (
            "Hours versus\nminutes",
            "4.18 MINUTES",
            "Our giant turns once every four point one eight minutes. That suggests something inside holds it together.",
        ),
        (
            "Strength is\nthe clue",
            "STILL UNKNOWN",
            "What exactly? We can't tell from spin alone. We've learned something about its strength without ever touching it.",
        ),
    ],
}
voices = {"seaweed": "en-US-AvaNeural", "rover": "en-US-AndrewNeural", "spin": "en-US-EmmaNeural"}
root = Path(__file__).resolve().parents[2]
cache = root / ".pilot-cache"
out = root / "public" / "premade"
fps = 30


async def voices_for(slug):
    limit = asyncio.Semaphore(3)

    async def line(script):
        async with limit:
            key = hashlib.sha256((voices[slug] + script).encode()).hexdigest()[:18]
            audio = cache / f"{key}.mp3"
            info = cache / f"{key}.json"
            if not info.exists() or not audio.exists():
                for attempt in range(4):
                    try:
                        words = []
                        speech = edge_tts.Communicate(
                            script, voices[slug], boundary="WordBoundary", rate="+6%"
                        )
                        with audio.open("wb") as file:
                            async for part in speech.stream():
                                if part["type"] == "audio":
                                    file.write(part["data"])
                                elif part["type"] == "WordBoundary":
                                    words.append([part["text"], part["offset"] / 1e7])
                        if not words:
                            raise ValueError("Missing word timings")
                        seconds = float(
                            await asyncio.to_thread(
                                subprocess.check_output,
                                [
                                    "ffprobe",
                                    "-v",
                                    "error",
                                    "-show_entries",
                                    "format=duration",
                                    "-of",
                                    "csv=p=0",
                                    str(audio),
                                ],
                            )
                        )
                        info.write_text(json.dumps({"words": words, "seconds": seconds}))
                        break
                    except Exception:
                        if attempt == 3:
                            raise
                        await asyncio.sleep(2**attempt)
            return {**json.loads(info.read_text()), "file": audio.name}

    data = await asyncio.gather(*(line(s) for _, _, s in films[slug]))
    (cache / f"{slug}.json").write_text(json.dumps(data))
    print(slug, round(sum(x["seconds"] for x in data), 2), flush=True)


if __name__ == "__main__":
    cache.mkdir(exist_ok=True)
    for name in films:
        asyncio.run(voices_for(name))
