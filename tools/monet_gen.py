"""Pixel version of Monet, 'Houses of Parliament, Sunlight in the Fog' (1904, public domain),
with drifting fog, a breathing sun and glints on the Thames. Writes monet-fog.svg and preview."""
import math, os, random, sys
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from monet_pix import build

OUT = os.path.dirname(os.path.abspath(__file__))
W, H = 192, 108
BAYER = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]


def stroke_paths(rows_by_colour, extra=""):
    """rows_by_colour: {colour: [(y, x0, x1), ...]} -> compact stroked paths, 1px tall runs."""
    out = []
    for c, runs in rows_by_colour.items():
        runs.sort()
        d, pen = [], None
        for y, x0, x1 in runs:
            if pen is None:
                d.append(f"M{x0} {y}.5")
            else:
                dx, dy = x0 - pen[0], y - pen[1]
                d.append(f"m{dx} {dy}" if dy else f"m{dx} 0")
            d.append(f"h{x1 - x0}")
            pen = (x1, y)
        out.append(f'<path stroke="{c}"{extra} d="{"".join(d)}"/>')
    return "".join(out)


def runs_of(mask_fn, colour_fn):
    by = {}
    for y in range(H):
        x = 0
        while x < W:
            c = colour_fn(x, y) if mask_fn(x, y) else None
            if c is None:
                x += 1
                continue
            x1 = x
            while x1 < W and mask_fn(x1, y) and colour_fn(x1, y) == c:
                x1 += 1
            by.setdefault(c, []).append((y, x, x1))
            x = x1
    return by


def painting(src):
    q = build(src, W=W, H=H, k=24, blur=0.6, mode=False)
    px = q.load()
    hexes = lambda x, y: "#%02x%02x%02x" % px[x, y]
    return stroke_paths(runs_of(lambda x, y: True, hexes))


def fog_layer(seed, y_mid, y_spread, lo, hi, colour):
    """A periodic (wraps at W) band of streaky fog, Bayer-dithered from lo to hi density,
    drawn on a half-resolution grid and scaled up 2x."""
    r = random.Random(seed)
    Wf, Hf = W // 2, H // 2
    waves = [(n, r.uniform(0, 6.28), r.uniform(-0.25, 0.25), r.uniform(.4, 1)) for n in (1, 2, 3, 5, 7)]
    def density(x, y):
        v = sum(a * math.sin(2 * math.pi * n * x / Wf + p + s * y) for n, p, s, a in waves) / 2.2
        band = math.exp(-((y - y_mid / 2) / (y_spread / 2)) ** 2)
        return band * (0.65 + 0.35 * v)
    out = ""
    for k, (t, op) in enumerate([(lo, .35), ((lo + hi) / 2, .35), (hi, .4)]):
        by = {}
        for y in range(Hf):
            x = 0
            while x < Wf:
                if density(x, y) <= t:
                    x += 1; continue
                x1 = x
                while x1 < Wf and density(x1, y) > t: x1 += 1
                by.setdefault(colour, []).append((y, x, x1)); x = x1
        out += f'<g opacity="{op}">{stroke_paths(by)}</g>'
    return f'<g transform="scale(2)">{out}</g>'


def drift(name, body, dur, direction, opacity, breathe, rise=-3):
    a, b = (0, W) if direction > 0 else (0, -W)
    copy = -W if direction > 0 else W
    return (f'<g class="{name}" opacity="{opacity}"><g class="{name}b">{body}<g transform="translate({copy} 0)">{body}</g></g></g>',
            f".{name}b{{animation:{name} {dur}s linear infinite}}"
            f"@keyframes {name}{{from{{transform:translate({a}px,0px)}}to{{transform:translate({b}px,0px)}}}}"
            f".{name}{{animation:{name}o {breathe}s ease-in-out infinite}}"
            f"@keyframes {name}o{{0%,100%{{opacity:{opacity};transform:translate(0px,0px)}}50%{{opacity:{round(opacity * 0.5, 2)};transform:translate(0px,{rise}px)}}}}")


def main(src):
    body = painting(src)
    css = "path{fill:none;stroke-width:1}"
    # sun glow, breathing slowly: three see-through rings around the sun (x 93, y 6),
    # each cut into whole pixels of the painting's grid
    sun = ""
    for r, c, op in [(13, "#ffd9a0", .18), (9, "#ffe3a8", .25), (5, "#fff0c4", .35)]:
        inside = lambda x, y: ((x + .5 - 93) / (r + 4)) ** 2 + ((y + .5 - 6) / r) ** 2 <= 1
        sun += stroke_paths(runs_of(inside, lambda x, y: c), f' opacity="{op}"')
    sun = f'<g class="sun">{sun}</g>'
    css += ".sun{animation:sun 9s ease-in-out infinite}@keyframes sun{0%,100%{opacity:.75}50%{opacity:1}}"
    # fog: three layers, different heights, speeds and directions
    layers = [("fa", fog_layer(1, 64, 18, .3, .8, "#cbb9da"), 75, 1, .8, 14),
              ("fb", fog_layer(2, 80, 12, .35, .85, "#ecc0b6"), 55, -1, .7, 11),
              ("fc", fog_layer(3, 40, 24, .4, .9, "#b7bfdb"), 110, 1, .75, 17)]
    fog = ""
    for name, lb, dur, dirn, op, br in layers:
        g, c = drift(name, lb, dur, dirn, op, br)
        fog += g
        css += c
    # glints on the water, blinking out of step
    r = random.Random(7)
    gl = ""
    for g in range(4):
        d = "".join(f"M{x} {y}.5h{r.choice([2, 3, 4])}" for x, y in
                    ((int(r.gauss(95, 22)), r.randint(84, 106)) for _ in range(14)))
        gl += f'<path class="gl" style="animation-delay:-{g * 0.9:.1f}s" stroke="{["#ffb46e", "#ffd08a", "#ff9a6a", "#ffe2a6"][g]}" d="{d}"/>'
    css += ".gl{animation:gl 3.6s steps(2) infinite}@keyframes gl{0%,100%{opacity:0}50%{opacity:.9}}"
    svg = (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid slice" '
           f'shape-rendering="crispEdges"><style>{css}</style>{body}{sun}{fog}{gl}</svg>')
    open(os.path.join(OUT, "monet-fog.svg"), "w", encoding="utf-8").write(svg)
    print("monet-fog", len(svg), "chars")
    page = ("<!DOCTYPE html><html><head><meta charset='utf-8'><title>Monet fog</title><style>"
            "body{margin:0;background:#111;padding:20px}.f{width:100%;max-width:1100px;aspect-ratio:16/9;overflow:hidden;border-radius:8px}"
            ".f svg{width:100%;height:100%;display:block}</style></head><body><div class='f'>" + svg + "</div></body></html>")
    open(os.path.join(OUT, "monet.html"), "w", encoding="utf-8").write(page)


if __name__ == "__main__":
    main(sys.argv[1])
