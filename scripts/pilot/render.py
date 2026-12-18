"""Rebuild the three portrait explainers after running voice.py. See PILOT.md."""

import json
import subprocess
import sys
import wave
from functools import lru_cache
from math import ceil, cos, pi, sin
from pathlib import Path
from random import Random

import numpy as np
from PIL import Image, ImageDraw, ImageFont
from scipy.spatial import ConvexHull
from voice import cache, films, fps, out

white = "#fff8df"
ink = "#0d212e"
gold = "#ffda58"
red = "#ff6949"
mint = "#87f9bf"
palette = {
    "spin": ("#0b0f28", "#412d77", gold, "ASTRONOMY"),
    "seaweed": ("#052527", "#09685b", mint, "MATERIALS"),
    "rover": ("#102042", "#2557aa", "#afffe6", "ROBOTICS"),
}


def ease(x):
    x = min(1, max(0, x))
    return x * x * (3 - 2 * x)


@lru_cache(None)
def font(size, style=0):
    base = Path("/System/Library/Fonts/Supplemental")
    file = base / ["Arial Bold.ttf", "Georgia Bold Italic.ttf", "Courier New Bold.ttf"][style]
    fallback = ["DejaVuSans-Bold", "DejaVuSerif-BoldItalic", "DejaVuSansMono-Bold"][style]
    return ImageFont.truetype(str(file) if file.exists() else fallback + ".ttf", size)


def label(d, x, y, txt, size, color=white, style=0, width=868, anchor="lm"):
    while font(size, style).getlength(txt) > width:
        size -= 2
    d.text((x, y), txt, font=font(size, style), fill=color, anchor=anchor)


def dot(d, x, y, r, color, border=None, w=3):
    d.ellipse((x - r, y - r, x + r, y + r), color, border, w)


def backdrop(slug):
    a, b, _, _ = palette[slug]
    y, x = np.ogrid[:1920, :1080]
    mask = np.clip(1 - ((x - 475) / 870) ** 2 - ((y - 810) / 800) ** 2, 0, 1)

    def rgb(s):
        return np.array(list(bytes.fromhex(s[1:])))

    im = Image.fromarray((rgb(a) + mask[:, :, None] * (rgb(b) - rgb(a))).astype("uint8"))
    d = ImageDraw.Draw(im, "RGBA")
    rand = Random(11)
    for _ in range(1550):
        dot(
            d,
            rand.randrange(1080),
            rand.randrange(1920),
            rand.choice([1, 1, 2, 3]),
            (255, 255, 245, rand.randint(30, 185 if slug == "spin" else 55)),
        )
    if slug != "spin":
        for x in range(16, 1080, 72):
            for y in range(444, 1190, 72):
                dot(d, x, y, 1, "#ffffff46")
    return im


def seaweed(d, i, t, u):
    # Project the ribs of a barrel vault. Each new filament joins adjacent ribs.
    if i == 1:
        for j in range(9):
            x = 105 + j * 46
            pts = [(x + k * 0.9 + 32 * sin(0.15 * k + t + j), 1110 - k * (6 + j % 4)) for k in range(61)]
            for k, (a, b) in enumerate(pts[:-1]):
                d.line(
                    [(a, b), pts[k + 1]],
                    [mint, "#29b78f", "#b6d962"][j % 3],
                    int(4 + 28 * sin(pi * k / 60) ** 2),
                )
        label(d, 573, 770, "→", 92, gold)
        px = None
        for j in range(15):
            y = 575 + 30 * j
            x = 781 + 65 * sin(j * 0.8 + t)
            if px is not None:
                d.line((px, y - 30, x, y), white, 7)
            dot(d, x, y, 19, gold if j % 2 else white, ink)
            px = x
        label(d, 746, 1100, "polymer", 42, gold, 1, anchor="mm")
        return
    if i == 4:
        for j in range(141):
            f = j / 140
            d.line((220, 591 + 425 * f, 789, 650 + 425 * f), "#adecd96c", 4)
            d.line(
                (220 + 569 * f, 591 + 59 * f, 220 + 569 * f + 20 * sin(f * 50 + t), 1016 + 59 * f),
                "#adecd95a",
                3,
            )
        d.line([(220, 591), (789, 650), (789, 1075), (220, 1016), (220, 591)], white, 5)
        label(d, 483, 825, "≈ 2 g", 146, ink, anchor="mm")
        label(d, 480, 545, "1 meter", 43, gold, 2, anchor="mm")
        label(d, 105, 810, "1 m", 43, gold, 2, anchor="mm")
        return

    def point(k, a):
        return (420 + 257 * cos(a) + 178 * k, 1087 - 375 * sin(a) - 124 * k)

    d.ellipse((110, 945, 896, 1153), "#00111c74")
    progress = [
        1,
        0,
        0.04 + 0.65 * u,
        0.69 + 0.31 * u,
        1,
        1 - ease((u - 0.18) * 1.24),
        1 - ease((u - 0.43) * 2.2),
    ][i]
    for n in range(9, -1, -1):
        k = n / 9
        if n < 9:
            for j in range(int(240 * progress)):
                a = j / 240 * pi
                d.line([point(k, a), point(k + 1 / 9, a + 0.074 * sin(j * 13 + n))], "#aeffdb8c", 3)
                d.line([point(k, a), point(k + 1 / 9, a - 0.04)], "#91ffad65", 2)
        arc = [point(k, j * pi / 99) for j in range(100)]
        d.line(arc, ink, 17)
        d.line(arc, white if n % 3 == 0 else "#b7c9cb", 10)
        for a in [0, pi]:
            x, y = point(k, a)
            d.rectangle((x - 13, y - 7, x + 13, y + 6), ink)
    if i in [5, 6]:
        for n in range(55):
            y = 510 + (n * 137 + t * 351) % 512
            if y > 680 and i == 6:
                continue
            x = 165 + (n * 139) % 695
            d.line((x, y, x - 6, y + 26), "#7de0ff", 6)
            dot(d, x - 6, y + 26, 5, "#7de0ff")
    if i in [0, 2, 3]:
        tip = (497 + 184 * sin(t * 1.7), 550 + 41 * cos(3 * t))
        joints = [(108, 935), (116, 639), (267 + 65 * sin(t * 1.7), 515), tip]
        for j, p in enumerate(joints):
            if j:
                for color, width in [(ink, 64), (red, 46), (gold, 15)]:
                    d.line((joints[j - 1], p), color, width)
            dot(d, *p, 33, white, ink, 8)
            dot(d, *p, 14, ink)
        for n in range(16):
            d.line(
                [
                    tip,
                    point(
                        0.55 + 0.23 * sin(n), pi * (0.49 - 0.23 * sin(1.7 * t)) + 0.03 * cos(n + t * 15)
                    ),
                ],
                "#ffea8dd4",
                2,
            )
        dot(d, *tip, 12, gold)


def rover(d, i, t, u):
    path = [(115, 1025), (381, 893), (575, 973), (825, 714)]
    trees = [
        (124, 815),
        (244, 739),
        (409, 708),
        (590, 752),
        (725, 636),
        (260, 1083),
        (443, 1092),
        (677, 1070),
        (823, 932),
    ]
    d.polygon(
        [(39, 762), (643, 500), (975, 705), (651, 1170), (145, 1140)],
        "#9bffe421",
        outline="#9fc4ed",
        width=4,
    )
    for k in range(1, 10):
        d.line((50 + k * 61, 763 - k * 26, 145 + k * 51, 1140 + k * 3), "#cdfaff36", 2)
    for w, c in [(86, ink), (76, "#83afcd"), (60, "#183858")]:
        d.line(path, c, w, joint="curve")
    h = [1, 1 - ease(u * 1.5), 1 - ease(u * 3), 0, 0, 0, 0.65][i]
    for n, (x, y) in enumerate(trees):
        if h > 0.01:
            d.ellipse((x - 50, y - 15, x + 68, y + 14), "#00132378")
            d.line((x, y, x, y - 126 * h), white, 14)
            for j in range(3):
                top = y - (48 + 35 * j) * h
                r = (62 - j * 9) * h
                d.polygon(
                    [(x - r, top), (x, top - 100 * h), (x + r, top)], ["#079682", "#32c494", mint][j]
                )
                d.polygon([(x, top), (x, top - 100 * h), (x + r, top)], "#063a5045")
        dot(d, x, y, 17 - 10 * h, gold, ink)
        if i in (3, 4) and (i == 3 or n in [1, 2, 3] or u < 0.44):
            dot(d, x, y, 30 + 6 * sin(t * 6), None, gold if n in [1, 2, 3] and i == 4 else red, 5)
    f = (u * 0.8 if i == 3 else 0.31 + u * 0.69 if i == 4 else 0.13 + 0.69 * u) * 2.999
    j = int(f)
    x, y = [p + (q - p) * (f - j) for p, q in zip(path[j], path[j + 1])]
    d.line(path[: j + 1] + [(x, y)], gold, 9)
    if i == 5:
        dot(d, 450, 733, 196, ink, gold, 7)
        label(d, 450, 712, "2.5 m", 110, gold, anchor="mm")
        label(d, 450, 808, "mean error", 40, white, 2, anchor="mm")
    else:
        for a, b in trees[1:4]:
            d.line((x, y, a, b - 60 * h), "#fffcee91", 4)
    for s in [-1, 1]:
        for p in [-1, 1]:
            dot(d, x + 51 * s, y + 25 * p, 21, ink, white, 3)
    d.rounded_rectangle((x - 47, y - 48, x + 47, y + 23), 12, gold, ink, 5)
    d.rectangle((x - 25, y - 72, x + 26, y - 37), white, ink, 5)
    dot(d, x + 9, y - 54, 13, ink)
    dot(d, x + 11, y - 56, 6, mint)


rng = np.random.default_rng(27)
vertices = rng.normal(size=(460, 3))
vertices /= np.linalg.norm(vertices, axis=1)[:, None]
hull = ConvexHull(vertices).simplices
vertices *= rng.uniform(0.95, 1.04, (len(vertices), 1)) * [1, 0.78, 0.69]
shade = rng.uniform(0.77, 1, len(hull))


def rock(d, x, y, r, t):
    points = vertices @ [[cos(t), 0, sin(t)], [0, 1, 0], [-sin(t), 0, cos(t)]]
    v = points @ [[0.93, -0.367, 0], [0.367, 0.93, 0], [0, 0, 1]]
    a, b, c = v[hull].transpose(1, 0, 2)
    norm = np.cross(b - a, c - a)
    norm *= np.sign((norm * a).sum(axis=1))[:, None]
    light = ((norm @ [-0.68, -0.61, 0.38]) / np.linalg.norm(norm, axis=1)).clip(0, 1) * shade
    colors = ([60, 54, 95] + light[:, None] * [195, 182, 135]).astype(int).tolist()
    xy = (v[:, :2] * r + [x, y]).tolist()
    for j in np.argsort(a[:, 2] + b[:, 2] + c[:, 2]):
        if norm[j, 2] > 0:
            d.polygon([tuple(xy[k]) for k in hull[j]], tuple(colors[j]))


def spin(d, i, t, u):
    if i == 4:
        for j in range(66):
            x, y = 97 + 80 * (j % 11), 612 + 88 * (j // 11)
            r = 25 * ease(10 * u - j / 12)
            dot(d, x, y, r, gold if j != 65 else red)
            if r > 8:
                dot(d, x - 7, y - 6, r * 0.4, "#fff6d4")
        return
    x, y = 483, 790 if i != 3 else 728
    r = 263 if i != 3 else 203
    ang = t * (1.8 if i == 5 else 0.82)
    for radius in [r + 57, r + 103]:
        dot(d, x, y, radius, None, "#c6befe72", 3)
    for j in range(72):
        a = j * pi / 36
        w = r + 57
        e = w + (24 if j % 6 == 0 else 9)
        d.line((x + w * cos(a), y + w * sin(a), x + e * cos(a), y + e * sin(a)), white, 3)
    if i in [1, 2]:
        for j in range(130):
            a = j * 2.39996 + ang
            distance = r * (j / 132) ** 0.5
            if i == 1 and j > 66:
                distance += ease(u * 1.3) * (56 + j % 4 * 27)
            dot(
                d,
                x + cos(a) * distance,
                y + sin(a) * distance * 0.78,
                14 + j % 16,
                [white, "#a38dba", "#82728e", gold][j % 4],
                ink,
            )
    else:
        rock(d, x, y, r, ang)
    d.arc((x - r - 57, y - r - 57, x + r + 57, y + r + 57), ang * 57 - 85, ang * 57, gold, 13)
    dot(d, x + (r + 52) * cos(ang), y + (r + 52) * sin(ang), 16, gold)
    if i == 3:
        d.rectangle((57, 976, 897, 1196), ink)
        pts = [
            (84 + k, 1062 + 42 * cos(k * 0.024 + t * 1.64) + 10 * sin(k * 0.057 + t)) for k in range(780)
        ]
        d.line(pts, mint, 6)
        dot(d, *pts[390], 12, gold)
        label(d, 470, 1160, "brightness  /  illustration", 31, white, 2, anchor="mm")
    if i in [2, 5]:
        d.rounded_rectangle((223, 720, 745, 854), 24, ink, gold, 4)
        label(d, 485, 783, "132 min" if i == 2 else "4.18 min", 90, gold, anchor="mm")


def soundtrack(slug, beats):
    rate = 24000
    buffers = []
    for i, beat in enumerate(beats):
        pcm = subprocess.check_output(
            [
                "ffmpeg",
                "-loglevel",
                "error",
                "-i",
                str(cache / beat["file"]),
                "-ar",
                str(rate),
                "-ac",
                "1",
                "-f",
                "s16le",
                "-",
            ]
        )
        samples = np.frombuffer(pcm, dtype="<i2").astype(float)
        frames = ceil(len(samples) * fps / rate)
        beat["frames"] = frames
        a = np.zeros(frames * rate // fps)
        a[: len(samples)] = samples
        t = np.arange(len(a)) / rate
        note = [330, 494, 440, 392, 523, 392, 330][i]
        a += (
            (1 - np.exp(-90 * t))
            * np.exp(-6 * t)
            * (1050 * np.sin(2 * pi * note * t) + 600 * np.sin(3 * pi * note * t))
        )
        buffers.append(a)
    path = cache / f"{slug}.wav"
    with wave.open(str(path), "wb") as w:
        w.setparams((1, 2, rate, 0, "NONE", "NONE"))
        w.writeframes(np.concatenate(buffers).clip(-32767, 32767).astype("<i2").tobytes())
    return path


def render(slug):
    beats = json.loads((cache / f"{slug}.json").read_text())
    wav = soundtrack(slug, beats)
    bg = backdrop(slug)
    accent, section = palette[slug][2:]
    draw = {"seaweed": seaweed, "rover": rover, "spin": spin}[slug]
    out.mkdir(exist_ok=True, parents=True)
    encoder = subprocess.Popen(
        [
            "ffmpeg",
            "-loglevel",
            "error",
            "-y",
            "-f",
            "rawvideo",
            "-pix_fmt",
            "rgb24",
            "-s",
            "1080x1920",
            "-r",
            str(fps),
            "-i",
            "-",
            "-i",
            str(wav),
            "-c:v",
            "libx264",
            "-preset",
            "veryfast",
            "-crf",
            "21",
            "-threads",
            "5",
            "-pix_fmt",
            "yuv420p",
            "-c:a",
            "aac",
            "-b:a",
            "96k",
            "-movflags",
            "+faststart",
            str(out / f"{slug}.mp4"),
        ],
        stdin=subprocess.PIPE,
    )
    for i, ((title, tag, script), beat) in enumerate(zip(films[slug], beats)):
        print(slug, i, flush=True)
        base = bg.copy()
        d = ImageDraw.Draw(base)
        label(d, 74, 143, "cite   /   " + section, 34, accent, 2)
        label(d, 904, 143, f"0{i + 1} / 07", 34, white, 2, anchor="rm")
        for n, line in enumerate(title.splitlines()):
            label(d, 66, 267 + 109 * n, line, 105, white if not n else accent, n)
        label(d, 478, 1250, tag, 44, accent, 2, anchor="mm")
        words = beat["words"]
        # Keep punctuation when the speech engine preserves the original word count.
        if len(script.split()) == len(words):
            words = list(zip(script.split(), [w[1] for w in words]))
        groups = []
        for index, (word, _) in enumerate(words):
            if (
                not groups
                or len(groups[-1]) == 5
                or font(63).getlength(" ".join([words[j][0] for j in groups[-1]] + [word])) > 827
            ):
                groups.append([])
            groups[-1].append(index)
        for frame in range(beat["frames"]):
            t, u = frame / fps, frame / beat["frames"]
            im = base.copy()
            d = ImageDraw.Draw(im, "RGBA")
            draw(d, i, t, u)
            for k in range(7):
                x = 74 + 121 * k
                d.line((x, 193, x + 110, 193), "#ffffff3b", 7)
                if k <= i:
                    d.line((x, 193, x + 110 * (u if k == i else 1), 193), accent, 7)
            active = max([j for j, (_, start) in enumerate(words) if start <= t + 0.045], default=0)
            group = next(g for g in groups if active in g)
            x = 482 - font(63).getlength(" ".join(words[j][0] for j in group)) / 2
            for j in group:
                word = words[j][0]
                w = font(63).getlength(word)
                if j == active:
                    d.rounded_rectangle((x - 8, 1338, x + w + 8, 1430), 13, accent)
                label(d, x, 1380, word, 63, ink if j == active else white)
                x += w + font(63).getlength(" ")
            if i == 0 and frame == 20:
                im.crop((20, 460, 960, 1190)).save(out / f"{slug}-art.webp", quality=94)
                im.save(out / f"{slug}.jpg", quality=90)
            encoder.stdin.write(im.tobytes())
    encoder.stdin.close()
    if encoder.wait():
        raise RuntimeError(slug)


if __name__ == "__main__":
    for slug in sys.argv[1:] or films:
        render(slug)
