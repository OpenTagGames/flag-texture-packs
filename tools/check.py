"""python3 tools/check.py <pack folder> [more folders]
Checks the nine sizes, and how far colors lie apart (CIE Lab) for normal sight and three kinds of color blindness."""
import os, sys
from PIL import Image

SIGHT = {'normal sight': [1, 0, 0, 0, 1, 0, 0, 0, 1],
         'no red cones': [.152286, 1.052583, -.204868, .114503, .786281, .099216, -.003882, -.048116, 1.051998],
         'no green cones': [.367322, .860646, -.227968, .280085, .672501, .047413, -.011820, .042940, .968881],
         'no blue cones': [1.255528, -.076749, -.178779, -.078411, .930809, .147602, .004733, .691367, .303900]}
PADS = ['speedpad', 'speedpadred', 'speedpadblue', 'portal', 'portalred', 'portalblue']


def lab(color, m):
    c = [v / 255 for v in color]
    c = [v / 12.92 if v <= .04045 else ((v + .055) / 1.055) ** 2.4 for v in c]
    r = [min(1, max(0, sum(m[i * 3 + j] * c[j] for j in range(3)))) for i in range(3)]
    f = lambda t: t ** (1 / 3) if t > .008856 else 7.787 * t + 16 / 116
    x, y, z = f((.4124 * r[0] + .3576 * r[1] + .1805 * r[2]) / .95047), f(.2126 * r[0] + .7152 * r[1] + .0722 * r[2]), f((.0193 * r[0] + .1192 * r[1] + .9505 * r[2]) / 1.08883)
    return 116 * y - 16, 500 * (x - y), 200 * (y - z)


def mean(im, vivid=False):
    raw = im.convert('RGBA').tobytes()
    p = [raw[i:i + 4] for i in range(0, len(raw), 4) if raw[i + 3] > 200]
    if vivid:
        p = sorted(p, key=lambda q: min(q[:3]) - max(q[:3]))[:max(1, len(p) // 3)]
    return [sum(q[i] for q in p) / max(1, len(p)) for i in range(3)]


def check(folder):
    faults, pic = [], {}
    for n in PADS + ['tiles', 'splats', 'gravitywell']:
        f = os.path.join(folder, n + '.png')
        if not os.path.exists(f):
            faults.append(f'{n}.png is missing')
            continue
        pic[n] = im = Image.open(f)
        w, h = im.size
        good = (w, h) == (640, 440) if n == 'tiles' else (w, h) == (40, 40) if n == 'gravitywell' else h == 240 and w % 120 == 0 if n == 'splats' else h == 40 and w % 40 == 0 and w >= 80
        if not good:
            faults.append(f'{n}.png is {w} by {h}')
    if not faults:
        t = pic['tiles'].convert('RGBA')
        cell = lambda c, r: t.crop((c * 40, r * 40, c * 40 + 40, r * 40 + 40))
        first = lambda n: pic[n].convert('RGBA').crop((0, 0, 40, 40))
        floor = mean(cell(13, 4))
        pairs = {'balls': (mean(cell(14, 0)), mean(cell(15, 0)), 25), 'flags': (mean(cell(14, 1), True), mean(cell(15, 1), True), 25),
                 'team tiles': (mean(cell(14, 4)), mean(cell(15, 4)), 10), 'gates': (mean(cell(14, 3)), mean(cell(15, 3)), 15),
                 'boosts': (mean(first('speedpadred'), True), mean(first('speedpadblue'), True), 20),
                 'red ball and floor': (mean(cell(14, 0)), floor, 18), 'blue ball and floor': (mean(cell(15, 0)), floor, 18)}
        for what, (a, b, need) in pairs.items():
            far, sight = min((sum((p - q) ** 2 for p, q in zip(lab(a, m), lab(b, m))) ** .5, n) for n, m in SIGHT.items())
            if far < need:
                faults.append(f'{what} look alike with {sight}: {far:.0f} apart, {need} or more is good')
    return faults


if __name__ == '__main__':
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    bad = 0
    for d in sys.argv[1:]:
        faults = check(d)
        bad += bool(faults)
        print(os.path.basename(d.rstrip('/')) + ':', '; '.join(faults) or 'all good')
    sys.exit(bad > 0)
