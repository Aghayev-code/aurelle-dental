"""Sculpts every AURELLE tooth from signed-distance functions and writes GLB files.

Units are millimetres, z points towards the biting edge. Vertex colour carries
R = ambient occlusion, G = light transmission (thin = bright), B = enamel mask.
Usage: python teeth.py <out dir> [names...]
"""
import sys, os
import numpy as np
from scipy.ndimage import map_coordinates, gaussian_filter
from skimage.measure import marching_cubes
import fast_simplification, trimesh

smooth = lambda a, b, t: (lambda u: u * u * (3 - 2 * u))(np.clip((t - a) / (b - a), 0, 1))
def smin(a, b, k): h = np.clip(.5 + .5 * (b - a) / k, 0, 1); return b + (a - b) * h - k * h * (1 - h)
def smax(a, b, k): return -smin(-a, -b, k)
def seg(x, y, a, b):
    px, py = x - a[0], y - a[1]; bx, by = b[0] - a[0], b[1] - a[1]
    t = np.clip((px * bx + py * by) / (bx * bx + by * by), 0, 1)
    return np.hypot(px - bx * t, py - by * t)
def profile(z, pts):
    zs, vs = zip(*pts)
    from scipy.interpolate import PchipInterpolator
    return PchipInterpolator(zs, vs, extrapolate=False)(np.clip(z, zs[0], zs[-1]))

# ---------------------------------------------------------------- molar crown
CUSPS = [(-2.6, 2.5, 1.75, 1.95), (1.75, 2.6, 1.6, 1.85), (-2.45, -2.55, 1.95, 1.9),
         (2.25, -2.5, 1.75, 1.85), (4.1, 0.75, 1.15, 1.35)]
FISSURE = [((-3.2, .1), (-1.2, -.1)), ((-1.2, -.1), (1.0, .15)), ((1.0, .15), (2.7, -.45)),
           ((-1.2, -.1), (-.35, 3.9)), ((.7, .1), (.1, -4.2)), ((1.0, .15), (3.2, 2.5)),
           ((-3.2, .1), (-4.0, 1.0)), ((-3.2, .1), (-4.0, -.9))]
def molar_crown(x, y, z):
    ang = np.arctan2(y, x)
    rx = profile(z, [(-2, 4.35), (0, 4.75), (2.6, 5.65), (4.6, 5.45), (6.4, 4.75), (9, 3.9)])
    ry = profile(z, [(-2, 3.95), (0, 4.3), (2.4, 5.2), (4.4, 4.95), (6.4, 4.15), (9, 3.2)])
    n = 2.55
    q = (np.abs(x / rx) ** n + np.abs(y / ry) ** n) ** (1 / n)
    side = (q - 1) * np.minimum(rx, ry)
    # developmental grooves running down the walls between the cusps
    for a0, w, d in [(1.66, .16, .5), (.66, .15, .34), (-1.55, .15, .46)]:
        da = np.angle(np.exp(1j * (ang - a0)))
        side += d * np.exp(-(da / w) ** 2) * smooth(1.2, 6.0, z)
    h = 4.75 + .03 * (x * x + y * y)
    for cx, cy, hh, s in CUSPS:
        r2 = ((x - cx) ** 2 + (y - cy) ** 2) / (s * s)
        h += hh * np.exp(-r2 * .85)
        # triangular ridge falling from each cusp towards the centre
        h += .3 * np.exp(-(seg(x, y, (cx * .82, cy * .82), (cx * .3, cy * .26)) / .62) ** 2)
    cut = np.zeros_like(h)
    for a, b in FISSURE:
        cut = np.maximum(cut, .42 * np.exp(-(seg(x, y, a, b) / .26) ** 2) + .24 * np.exp(-(seg(x, y, a, b) / .8) ** 2))
    top = (z - h + cut) * .72
    return smax(side, top, 1.7)

def root(x, y, z, cx, bend, length, rx0, ry0, lean=0.):
    t = np.clip(-z / length, 0, 1.2)
    px = x - (cx + bend * t * t * np.sign(cx) - .9 * np.sign(cx) * t ** 4); py = y - lean * t * t
    k = np.sqrt(np.clip(1 - np.clip(t, 0, 1) ** 2.3, 0.0, 1)) * (1 - .42 * t) + .02
    rx, ry = rx0 * k, ry0 * k
    flute = .30 * np.exp(-(py / 1.0) ** 2) * smooth(.05, .5, t) * smooth(1., .6, t)
    d = (np.sqrt((px / rx) ** 2 + (py / ry) ** 2) - 1) * np.minimum(rx, ry) + flute
    return smax(d, -z - length, .5)

def molar(x, y, z):
    c = molar_crown(x, y, z)
    trunk = (np.sqrt((x / 4.55) ** 2 + (y / 4.05) ** 2) - 1) * 4.05
    trunk = smax(smax(trunk, -z - 2.6, 2.2), z - 1.2, .8)
    r = smin(root(x, y, z, -2.45, 1.7, 13.2, 2.05, 3.5, .35), root(x, y, z, 2.35, 1.35, 12.4, 2.0, 3.15, -.3), 1.25)
    r = smax(r, z - 1.4, .8)
    r = smin(r, trunk, 2.6)
    cz = z + .42 * np.cos(2 * np.arctan2(y, x))         # the scalloped neck line
    c = smax(c, -cz - .35, .3)
    return smin(c, r, .9)

def crown_shell(x, y, z):
    """The same crown as a hollow restoration, open underneath."""
    c = smax(molar_crown(x, y, z), -(z + .42 * np.cos(2 * np.arctan2(y, x))) - .1, .35)
    r = np.hypot(x / 1.0, y / .92)
    inner = smax(r - (3.3 - .16 * z), z - 3.0, .7)
    return smax(c, -inner, .25)

# ---------------------------------------------------------------- implant parts
def abutment(x, y, z):
    r = np.hypot(x, y)
    post = smax(smax(r - (2.95 - .17 * z), z - 2.75, .5), -z - .6, .3)
    post = smax(post, (x * .966 + y * .259) - 2.3, .3)          # anti-rotation flat
    collar = smax(r - profile(z, [(-3, 2.15), (-2.2, 2.3), (-.9, 3.5), (-.25, 3.75), (0, 3.7)]), np.abs(z + 1.5) - 1.5, .18)
    conn = smax(r - 1.45, np.abs(z + 3.7) - 1.5, .2)
    bore = smax(r - .95, 1.4 - z, .12)
    return smax(smin(smin(post, collar, .25), conn, .1), -bore, .15)

def implant(x, y, z):
    r, th = np.hypot(x, y), np.arctan2(y, x)
    R = profile(z, [(-15, .9), (-14, 1.45), (-11, 1.85), (-5, 2.12), (-3, 2.2), (-2, 2.2)])
    pitch = 1.15
    f = np.mod((z + 2 + th / (2 * np.pi) * pitch) / pitch, 1.)
    prof = smooth(.0, .34, f) * smooth(1., .52, f)
    amp = .62 * smooth(-3.4, -4.4, z) * smooth(-14.9, -12.6, z)
    pf = np.mod((z + 2 + th / (2 * np.pi) * .3) / .3, 1.); micro = .05 * np.sin(np.pi * pf) * smooth(-4.2, -3.6, z)
    d = (r - (R + amp * prof - micro - .1)) * .7
    d = smax(d, -z - 14.6, .7); d = smax(d, z + 3.0, .16)
    # self-tapping flutes at the tip
    for k in range(3):
        a = th - k * 2 * np.pi / 3 - .16 * z
        cx, cy = r * np.cos(a) - 2.35, r * np.sin(a)
        d = smax(d, -smax(np.hypot(cx, cy) - .62, z + 10.2, .5), .2)
    bore = smax(r - 1.55, -5.4 - z, .1)
    return smax(d, -bore, .12)

# ---------------------------------------------------------------- front teeth
def front(kind):
    P = dict(  # width neck, width edge, height, depth neck, corner radius, tip drop
        central=(3.0, 4.35, 10.6, 3.5, 1.0, 0.0), lateral=(2.35, 3.35, 9.2, 3.1, 1.25, .0),
        canine=(2.75, 3.85, 10.2, 3.9, 1.0, 2.0), premolar=(2.6, 3.5, 8.6, 4.4, 1.0, 1.3),
        lower=(1.75, 2.65, 8.8, 2.9, .7, .0), lcanine=(2.4, 3.3, 9.9, 3.7, 1.0, 1.7))[kind]
    wn, we, H, dn, cr, tip = P
    def f(x, y, z):
        t = np.clip(z / H, -.3, 1.15)
        w = wn + (we - wn) * smooth(-.05, .78, t) - .28 * smooth(.8, 1.05, t)
        if kind == 'premolar': depth = profile(t * H, [(-3, dn - .4), (0, dn), (3, dn + .45), (H * .8, dn - .55), (H * 1.2, dn - 1.6)])
        elif 'canine' in kind: depth = profile(t * H, [(-3, dn - .4), (0, dn), (2, dn + .1), (H * .6, dn - 1.3), (H, .85), (H * 1.2, .5)])
        else: depth = profile(t * H, [(-3, dn - .4), (0, dn), (1.8, dn), (H * .5, dn - 1.45), (H * .85, .95), (H, .62), (H * 1.2, .5)])
        lab = .95 * smooth(-.2, .35, t) - 1.0 * smooth(.45, 1.1, t)      # the face bows forward, then back
        yf = dn * .62 + lab                                              # labial surface
        yc = yf - depth
        n = 2.5 if kind != 'premolar' else 2.35
        q = (np.abs(x / w) ** n + np.abs((y - yc) / depth) ** n) ** (1 / n)
        d = (q - 1) * np.minimum(w, depth)
        d += .10 * (np.exp(-((x - w * .33) / .42) ** 2) + np.exp(-((x + w * .33) / .42) ** 2)) * smooth(.35, .95, t) * (y > yc)
        e = H - tip * np.sqrt(x * x + .25) / we * (1 + .25 * np.abs(x) / we) - .055 * x * x
        if kind == 'premolar':
            e = H - 1.55 + 1.7 * np.exp(-(((y - yc - 2.1) / 1.7) ** 2 + (x / 2.3) ** 2)) + 1.1 * np.exp(-(((y - yc + 2.2) / 1.6) ** 2 + (x / 2.1) ** 2)) - .55 * np.exp(-(seg(x, y - yc, (-2.2, 0), (2.2, 0)) / .32) ** 2)
        return smax(smax(d, (z - e) * .9, cr), -z - 2.6, .8)
    return f

def veneer(x, y, z):
    d = front('central')(x, y, z)
    shell = smax(d, -(d + .55), .12)
    return smax(smax(shell, -(y - (1.35 - .13 * z)), .3), .25 - z, .2)

def archline(a=27., b=39., n=4000):
    t = np.linspace(-1.9, 1.9, n); p = np.stack([a * np.sin(t), b * np.cos(t)], 1)
    s = np.r_[0, np.cumsum(np.hypot(*np.diff(p, axis=0).T))]; s -= s[n // 2]
    return p, s, t

SPACING = [4.35, 11.75, 18.95, 26.3, 33.3]      # tooth centres along the arch, from the midline
def gum(x, y, z):
    from scipy.spatial import cKDTree
    p, s, t = archline(); P = np.stack([x[:, :, 0].ravel(), y[:, :, 0].ravel()], 1)
    dist, i = cKDTree(p).query(P); inside = (P[:, 0] / 27.) ** 2 + (P[:, 1] / 39.) ** 2 < 1
    n = (np.where(inside, -dist, dist)).reshape(x.shape[:2])[..., None]; ss = np.abs(s[i]).reshape(x.shape[:2])[..., None]
    c = np.array(SPACING + [42.]); k = np.abs(ss[..., None] - c); near = k.min(-1)
    line = .55 + 2.75 * smooth(1.1, 3.75, near) - .5 * smooth(20, 34, ss)
    bulge = .75 * np.exp(-(near / 1.7) ** 2) * smooth(1.5, -3., z) * smooth(-13, -6, z)
    out = profile(z, [(-15, 5.2), (-9, 4.6), (-4, 3.4), (0, 2.75), (3.5, .6)]); inn = 7.2
    d = smax(n + 1.2 - out - bulge, -n - inn, 1.6)
    d = smax(d, z - line, 1.5); d = smax(d, -z - 14, .5)
    return smax(d, ss - 37.6, .8)

NAMES = {  # name: (sdf, bounds, step, target faces)
 'molar': (molar, (-7, 7, -6.8, 6.8, -15, 8.6), .11, 46000),
 'crown': (crown_shell, (-7, 7, -6.8, 6.8, -1.6, 8.6), .1, 34000),
 'abutment': (abutment, (-4.6, 4.6, -4.6, 4.6, -5.8, 4.8), .075, 14000),
 'implant': (implant, (-3.6, 3.6, -3.6, 3.6, -15.6, -2.4), .06, 46000)}
NAMES['veneer'] = (veneer, (-5.6, 5.6, -2, 5.6, -.5, 12), .07, 20000)
NAMES['gum'] = (gum, (-34, 34, -6, 46, -15, 5), .3, 60000)
for k in ('central', 'lateral', 'canine', 'premolar', 'lower', 'lcanine'):
    NAMES[k] = (front(k), (-5.6, 5.6, -9.5, 5.6, -4, 12), .1, 16000)

def build(name, out):
    f, b, h, faces = NAMES[name]
    ax = [np.arange(b[i], b[i + 1] + h, h, dtype=np.float32) for i in (0, 2, 4)]
    X, Y, Z = np.meshgrid(*ax, indexing='ij')
    D = np.nan_to_num(f(X, Y, Z), nan=1.).astype(np.float32)
    D = gaussian_filter(D, dict(molar=1.9, crown=2.0, implant=.9, abutment=1.2).get(name, 1.6))
    v, t, _, _ = marching_cubes(D, 0.)
    v, t = fast_simplification.simplify(v.astype(np.float32), t.astype(np.int32), max(0, 1 - faces / len(t)))
    G = np.gradient(D); samp = lambda A, p: map_coordinates(A, p.T, order=1, mode='nearest')
    N = np.stack([samp(g, v) for g in G], 1); N /= np.linalg.norm(N, axis=1, keepdims=True) + 1e-9
    e = np.cross(v[t[:, 1]] - v[t[:, 0]], v[t[:, 2]] - v[t[:, 0]])
    if (e * N[t[:, 0]]).sum() < 0: t = t[:, ::-1]
    # ambient occlusion: march a fan of rays through the field
    rng = np.random.default_rng(3); dirs = rng.normal(size=(40, 3)); dirs /= np.linalg.norm(dirs, axis=1, keepdims=True)
    occ = np.zeros(len(v))
    for d in dirs:
        s = np.sign(N @ d); dd = d[None] * s[:, None]; blocked = np.zeros(len(v), bool)
        for r in (.25, .5, .9, 1.5, 2.4, 3.6, 5.):
            blocked |= samp(D, v + (N * .12 + dd * r) / h) < 0
        occ += blocked * np.abs(N @ d)
    ao = 1 - occ / np.abs(N @ dirs.T).sum(1)
    thick = np.zeros(len(v)); steps = np.linspace(.3, 6, 16)
    for r in steps: thick += samp(D, v - N * r / h) < 0
    trans = np.exp(-(thick / len(steps)) * 2.4)
    p = v * h + np.array([a[0] for a in ax])
    enamel = smooth(-.9, .5, p[:, 2] + .42 * np.cos(2 * np.arctan2(p[:, 1], p[:, 0]))) if name in ('molar',) else np.ones(len(v))
    col = np.clip(np.stack([ao, trans, enamel, np.ones(len(v))], 1), 0, 1)
    # glTF is y-up
    R = lambda a: np.stack([a[:, 0], a[:, 2], -a[:, 1]], 1)
    m = trimesh.Trimesh(R(p), t, vertex_normals=R(N), process=False, vertex_colors=(col * 255).astype(np.uint8))
    m.export(os.path.join(out, name + '.glb')); print(name, len(v), len(t), os.path.getsize(os.path.join(out, name + '.glb')) // 1024, 'KB', flush=True)

if __name__ == '__main__':
    out = sys.argv[1]; os.makedirs(out, exist_ok=True)
    for n in sys.argv[2:] or NAMES: build(n, out)
