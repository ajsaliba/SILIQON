"""Render the home-page hero video: a 10 s seamless loop cut from five stills.

The stills in scripts/hero-frames/ were generated with Figma AI (gpt-image-2.5)
for this site: an engineer writing Verilog, hands on the keyboard, a logic
simulation, the FPGA on its board and a silicon die. Each shot gets a slow
camera move; shots crossfade, and the last fades back into the first so the
loop has no seam.

usage (from client/):
    pip install pillow numpy imageio-ffmpeg
    python scripts/render_hero.py scripts/hero-frames public/hero
"""
import math
import sys
from pathlib import Path

import imageio_ffmpeg
import numpy as np
from PIL import Image, ImageFilter

FRAMES, OUT = Path(sys.argv[1]), Path(sys.argv[2])
FPS, SECONDS = 30, 10
W, H = 1920, 1080
FADE = 0.7  # crossfade length, seconds

# (file, zoom from, zoom to, focus x/y from, focus x/y to) — focus is the
# point of the still (0..1) the camera centres on; it drifts during the shot.
SHOTS = [
    ("1-verilog-desk.jpg", 1.04, 1.13, (0.60, 0.48), (0.64, 0.46)),
    ("2-typing.jpg", 1.12, 1.03, (0.58, 0.55), (0.54, 0.52)),
    ("3-simulation.jpg", 1.03, 1.12, (0.58, 0.45), (0.62, 0.42)),
    ("4-fpga.jpg", 1.14, 1.04, (0.62, 0.52), (0.58, 0.50)),
    ("5-logic.jpg", 1.04, 1.14, (0.60, 0.50), (0.66, 0.48)),
]
SHOT_LEN = SECONDS / len(SHOTS)
# Start mid-way into the first shot so frame 0 (also the poster) is a clean
# frame rather than the middle of a crossfade.
OFFSET = FADE

stills = [Image.open(FRAMES / name).convert("RGB") for name, *_ in SHOTS]


def smooth(x):
    x = min(max(x, 0.0), 1.0)
    return x * x * (3 - 2 * x)


def render_shot(i, local):
    """Shot i at `local` seconds since its fade-in started (0 .. SHOT_LEN + FADE)."""
    _, z0, z1, f0, f1 = SHOTS[i]
    img = stills[i]
    p = local / (SHOT_LEN + FADE)
    e = 0.5 - 0.5 * math.cos(math.pi * p)  # ease in and out
    z = z0 + (z1 - z0) * e
    fx = f0[0] + (f1[0] - f0[0]) * e
    fy = f0[1] + (f1[1] - f0[1]) * e
    sw, sh = img.size
    # Largest 16:9 window that fits the still, then narrowed by the zoom.
    cw0, ch0 = (sh * W / H, sh) if sw / sh > W / H else (sw, sw * H / W)
    cw, ch = cw0 / z, ch0 / z
    cx = min(max(fx * sw, cw / 2), sw - cw / 2)
    cy = min(max(fy * sh, ch / 2), sh - ch / 2)
    box = (cx - cw / 2, cy - ch / 2, cx + cw / 2, cy + ch / 2)
    return img.resize((W, H), Image.LANCZOS, box=box)


def frame(n):
    t = (n / FPS + OFFSET) % SECONDS
    # Shot k is fully visible over [k*L + FADE/2, (k+1)*L - FADE/2] and fades
    # across the boundaries; the boundary at t=0 joins the last shot to the first.
    k = int(t // SHOT_LEN)
    into = t - k * SHOT_LEN
    cur = render_shot(k, into + FADE / 2)
    if into < FADE / 2:  # still fading in from the previous shot
        prev = (k - 1) % len(SHOTS)
        w = smooth(0.5 + into / FADE)
        return Image.blend(render_shot(prev, SHOT_LEN + FADE / 2 + into), cur, w)
    if into > SHOT_LEN - FADE / 2:  # starting to fade out into the next shot
        nxt = (k + 1) % len(SHOTS)
        w = smooth((into - (SHOT_LEN - FADE / 2)) / FADE)
        return Image.blend(cur, render_shot(nxt, into - (SHOT_LEN - FADE / 2)), w)
    return cur


OUT.mkdir(parents=True, exist_ok=True)
writer = imageio_ffmpeg.write_frames(
    str(OUT / "hero.mp4"),
    (W, H),
    fps=FPS,
    codec="libx264",
    quality=None,
    bitrate=None,
    pix_fmt_out="yuv420p",
    macro_block_size=8,
    output_params=["-crf", "23", "-preset", "slow", "-tune", "film", "-movflags", "+faststart", "-an"],
)
writer.send(None)
for n in range(FPS * SECONDS):
    f = frame(n).filter(ImageFilter.UnsharpMask(radius=1.2, percent=40, threshold=2))
    if n == 0:
        f.save(OUT / "hero-poster.jpg", quality=84, optimize=True, progressive=True)
    writer.send(np.ascontiguousarray(np.asarray(f)))
writer.close()
print("done", (OUT / "hero.mp4").stat().st_size, "bytes")
