"""Grades the source pictures and writes the responsive WebP set. usage: images.py <work dir> <public/img>"""
import sys, os
import numpy as np
from PIL import Image
W, OUT = sys.argv[1:3]; os.makedirs(OUT, exist_ok=True)

def grade(im, sat=.55, warm=1., lift=.02, gamma=.94):
    """Pulls stock photographs into the house palette: no blue, warm whites, soft blacks."""
    a = np.asarray(im.convert('RGB')).astype('f4') / 255
    l = a @ np.array([.2126, .7152, .0722], 'f4'); l3 = l[..., None]
    blue = np.clip((a[..., 2] - a[..., 0]) * 5, 0, 1)[..., None]
    c = l3 + (a - l3) * sat * (1 - blue * .95)
    c = np.clip(c, 0, 1) ** gamma
    hi, lo = np.array([1.0, .977, .935], 'f4'), np.array([.985, .955, .90], 'f4')
    c = c * (lo + (hi - lo) * l3) * warm
    return Image.fromarray((np.clip(lift + c * (1 - lift), 0, 1) * 255).astype('u1'))
def crop(im, aspect, cx=.5, cy=.5, zoom=1.):
    w, h = im.size; cw = min(w, h * aspect) / zoom; ch = cw / aspect
    x = min(max(cx * w - cw / 2, 0), w - cw); y = min(max(cy * h - ch / 2, 0), h - ch); return im.crop((round(x), round(y), round(x + cw), round(y + ch)))
def save(im, name, widths, q=80):
    for w in widths:
        if im.width < w: print('upscale', name, im.width, '->', w)
        im.resize((w, round(w * im.height / im.width)), Image.LANCZOS).save(f'{OUT}/{name}-{w}.webp', quality=q, method=6)
def photo(i): return Image.open(f'{W}/photo/{i}.jpg')
JOBS = {
    'lamp': (lambda: grade(crop(photo(6812492), .8, .72, .5)), (640, 1060)),
    'instruments': (lambda: grade(crop(photo(6812481), 4 / 3, .5, .5)), (640, 1200)),
    'chair': (lambda: grade(crop(photo(6812479), 1.5, .5, .52, 1.06)), (640, 1200, 1800)),
    'print': (lambda: grade(crop(photo(6809651), 4 / 3, .5, .5), sat=.35, gamma=.86), (640, 1200)),
    'whitening': (lambda: grade(crop(photo(6812501), 1.5, .5, .5), sat=.8), (640, 1200, 2000)),
}
RENDERS = {'cosmetic': 'cosmetic', 'veneers': 'veneers', 'assembly': 'implants', 'implants': 'macro', 'orthodontics': 'ortho', 'smile': 'smile', **{k: k for k in ('g-align-before', 'g-align-after', 'g-shape-before', 'g-shade-before', 'g-shade-after')}}
for k, (f, ws) in JOBS.items(): save(f(), k, ws)
for k, s in RENDERS.items():
    p = f'{W}/st1200/{s}.png'
    if not os.path.exists(p): print('missing', s); continue
    im = Image.open(p).convert('RGB')
    # The first shade render was yellower than a natural tooth. Half strength keeps the comparison honest.
    if k == 'g-shade-before': im = Image.blend(im, Image.open(f'{W}/st1200/g-shade-after.png').convert('RGB'), .5)
    # White on pale grey reads weakly at small sizes: deepen the ground of the two lightest pictures.
    if k in ('cosmetic', 'orthodontics'):
        a = (np.asarray(im).astype('f4') / 255) ** 1.75 * np.array([1.14, 1.10, 1.02], 'f4'); im = Image.fromarray((np.clip(a, 0, 1) * 255).astype('u1'))
    save(im, k, (640, 1200), 82)
for k in ('team-central', 'team-implant', 'team-canine'):
    p = f'{W}/st1200/{k}.png'
    if os.path.exists(p): save(crop(Image.open(p).convert('RGB'), .8), k, (480, 900), 82)
    else: print('missing', k)
def close_gaps(im):
    """The window wall has open slits that render pure black. Fills them with the plaster beside them, in shade."""
    from scipy import ndimage as nd
    a = np.asarray(im).astype('f4'); black = a.max(2) < 14; black[:, a.shape[1] // 4:] = False
    m = nd.binary_dilation(black, iterations=4); ring = nd.binary_dilation(m, iterations=26) & ~m
    lab, n = nd.label(m); out = a.copy()
    for i in range(1, n + 1):
        r = nd.binary_dilation(lab == i, iterations=26) & ~m
        px = a[r]; out[lab == i] = np.percentile(px, 70, 0) * np.array([.93, .915, .89])
    soft = nd.gaussian_filter(m.astype('f4'), 1.2)[..., None]
    out = a * (1 - soft) + np.where(m[..., None], out, nd.gaussian_filter(out, (3, 3, 0))) * soft
    return Image.fromarray(np.clip(out, 0, 255).astype('u1'))
for k, ws in (('reception', (800, 1280, 1920)), ('consult', (640, 1200))):
    p = f'{W}/rmf/{k}.png'
    if os.path.exists(p): save(close_gaps(Image.open(p).convert('RGB')), k, ws, 82)
    else: print('missing', k)
