"""Build stand-in campus films from Greenwood Hills School's own photographs (slow pan and zoom, crossfades).

The school has a campus tour on YouTube; until that file is supplied, these keep the film slots working.
The timeline matches the windows the components use: the background loop plays 33–79s (src/lib/video.ts) and
the pop-up book (src/components/e/book/config.ts) plays 9.4–11.9 campus, 12.2–16.3 buses, 21–26.5 early years,
33–39.5 labs, 57–65 sport and 84–89 awards.
Writes public/media/video/campus-film.mp4 (1280×720, 90.6s) and achievements-vertical.mp4 (720×1280, 12.4s).
Needs ffmpeg on PATH. Run: python scripts/build-film-greenwood.py
"""
import os
import subprocess

from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
WEB = os.path.dirname(HERE)
SRC = os.path.join(os.path.dirname(WEB), "_source", "greenwood")
OUT = os.path.join(WEB, "public", "media", "video")
FPS = 25
FADE = 0.5

# (file, seconds, zoom from, zoom to, pan x from, pan x to, pan y) — pan values are 0..1 across the spare room.
FILM = [
    ("campus.webp", 9.4, 1.0, 1.12, 0.5, 0.5, 0.55),
    ("user-football-ground.png", 2.8, 1.0, 1.06, 0.4, 0.6, 0.5),
    ("school-buses.webp", 4.6, 1.02, 1.12, 0.3, 0.6, 0.5),
    ("security-check.webp", 4.2, 1.0, 1.08, 0.5, 0.5, 0.4),
    ("gallery/rakhi-making.webp", 2.9, 1.0, 1.1, 0.4, 0.6, 0.5),
    ("gallery/children-activity.webp", 3.1, 1.08, 1.0, 0.5, 0.5, 0.5),
    ("gallery/classroom.webp", 3.2, 1.0, 1.08, 0.3, 0.6, 0.5),
    ("students-in-library.webp", 3.3, 1.0, 1.1, 0.5, 0.5, 0.5),
    ("students-in-chemistry-lab.webp", 3.4, 1.0, 1.1, 0.3, 0.5, 0.4),
    ("students-in-physics-lab.webp", 3.3, 1.08, 1.0, 0.5, 0.5, 0.5),
    ("students-in-biology-lab.webp", 3.5, 1.0, 1.08, 0.6, 0.4, 0.4),
    ("students-in-computer-lab.webp", 3.5, 1.0, 1.1, 0.4, 0.6, 0.5),
    ("gallery/mini-lab.webp", 3.3, 1.0, 1.08, 0.5, 0.5, 0.5),
    ("gallery/experience-day-1.webp", 3.5, 1.08, 1.0, 0.5, 0.5, 0.5),
    ("gallery/experience-day-3.webp", 3.5, 1.0, 1.08, 0.5, 0.5, 0.5),
    ("cricket.webp", 4.0, 1.0, 1.1, 0.5, 0.5, 0.5),
    ("basketball.webp", 4.0, 1.0, 1.1, 0.3, 0.6, 0.5),
    ("taekwondo.webp", 3.5, 1.08, 1.0, 0.5, 0.5, 0.5),
    ("roller-skating.webp", 3.5, 1.0, 1.08, 0.5, 0.5, 0.5),
    ("fencing.webp", 3.5, 1.0, 1.1, 0.5, 0.5, 0.5),
    ("gallery/morning-assembly.webp", 3.5, 1.0, 1.08, 0.4, 0.6, 0.5),
    ("gallery/hindi-pakhwara.webp", 3.5, 1.08, 1.0, 0.5, 0.5, 0.5),
    ("gallery/independence-day.webp", 3.5, 1.0, 1.08, 0.5, 0.5, 0.5),
    ("gallery/ddpsa-inter-school-cricket-tournament-2.webp", 3.8, 1.0, 1.08, 0.5, 0.5, 0.5),
    ("gallery/times-of-india-awards.webp", 3.2, 1.0, 1.08, 0.5, 0.5, 0.5),
    ("gallery/awards-ceremony.webp", 3.6, 1.08, 1.0, 0.5, 0.5, 0.5),
]
FILM_LEN = 90.56

VERTICAL = [
    ("student-activity.webp", 2.6, 1.0, 1.1, 0.5, 0.5, 0.5),
    ("gallery/times-of-india-awards-1.webp", 2.5, 1.0, 1.08, 0.5, 0.5, 0.5),
    ("gallery/awards-ceremony.webp", 2.5, 1.08, 1.0, 0.5, 0.5, 0.5),
    ("gallery/chess-competition-2.webp", 2.4, 1.0, 1.08, 0.5, 0.5, 0.5),
    ("gallery/ddpsa-inter-school-cricket-tournament-2.webp", 2.4, 1.0, 1.08, 0.5, 0.5, 0.5),
]
VERT_LEN = 12.38


def load(name: str, w: int, h: int, zmax: float) -> Image.Image:
    """The photo scaled to cover the frame at the largest zoom, with a little margin."""
    im = Image.open(os.path.join(SRC, name)).convert("RGB")
    s = max(w / im.width, h / im.height) * max(zmax, 1.0) * 1.02
    return im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS)


def frame(big: Image.Image, w: int, h: int, z: float, zmax: float, px: float, py: float) -> Image.Image:
    # `big` is the photo at (cover scale × zmax × 1.02), so at zoom z the visible window is the frame size
    # times zmax × 1.02 / z, in big-image pixels.
    m = max(zmax, 1.0) * 1.02 / z
    cw, ch = w * m, h * m
    cw, ch = min(cw, big.width), min(ch, big.height)
    x = (big.width - cw) * px
    y = (big.height - ch) * py
    return big.transform((w, h), Image.EXTENT, (x, y, x + cw, y + ch), Image.BICUBIC)


def render(shots, w: int, h: int, total: float, path: str) -> None:
    # Stretch the last shot so the film ends exactly at `total`.
    times = [s[1] for s in shots]
    times[-1] += total - sum(times)
    n_total = round(total * FPS)
    cmd = ["ffmpeg", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{w}x{h}", "-r", str(FPS),
           "-i", "-", "-c:v", "libx264", "-preset", "slow", "-crf", "24", "-pix_fmt", "yuv420p", "-movflags", "+faststart",
           "-an", path]
    proc = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    bigs = [load(s[0], w, h, max(s[2], s[3])) for s in shots]
    starts = [sum(times[:i]) for i in range(len(times))]
    fade_n = FADE * FPS

    def shot_frame(i: int, t: float) -> Image.Image:
        name, dur, z0, z1, x0, x1, py = shots[i]
        k = min(max(t / (times[i] + FADE), 0), 1)
        k = k * k * (3 - 2 * k)  # ease in and out
        zmax = max(z0, z1)
        return frame(bigs[i], w, h, z0 + (z1 - z0) * k, zmax, x0 + (x1 - x0) * k, py)

    for n in range(n_total):
        t = n / FPS
        i = max(j for j in range(len(shots)) if starts[j] <= t)
        im = shot_frame(i, t - starts[i])
        # Crossfade into the next shot over the last FADE seconds of this one.
        into_next = starts[i] + times[i] - t
        if i + 1 < len(shots) and into_next < FADE:
            a = 1 - into_next * FPS / fade_n
            im = Image.blend(im, shot_frame(i + 1, t - starts[i + 1]), max(0.0, min(1.0, a)))
        proc.stdin.write(im.tobytes())
    proc.stdin.close()
    if proc.wait() != 0:
        raise SystemExit(f"ffmpeg failed for {path}")


def main() -> None:
    render(FILM, 1280, 720, FILM_LEN, os.path.join(OUT, "campus-film.mp4"))
    render(VERTICAL, 720, 1280, VERT_LEN, os.path.join(OUT, "achievements-vertical.mp4"))
    print("films written")


if __name__ == "__main__":
    main()
