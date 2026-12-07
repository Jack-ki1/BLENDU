"""One-off asset pipeline (already run; outputs are committed).
  * relabel(): the supplied bottle photos carry the old 'Blendy' label -> repaint logo + flavour name as 'Blendu'
  * clean():   remove grey/white backgrounds + shadow halos from fruit cut-outs and split groups into separate pieces
Needs: pip install pillow numpy scipy ; fonts in scripts/fonts (Google Fonts, OFL)."""
import json, os
import numpy as np
from PIL import Image, ImageDraw, ImageFont
from scipy import ndimage as ndi

ROOT = 'public/assets'; SRC = ROOT + '/photo'; FONTS = 'scripts/fonts'
os.makedirs(ROOT + '/bottles', exist_ok=True); os.makedirs(ROOT + '/fruit3d', exist_ok=True)
load = lambda p: Image.open(p).convert('RGBA')
def font(name, size, var=None):
    f = ImageFont.truetype(f'{FONTS}/{name}', size)
    if var:
        try: f.set_variation_by_name(var)
        except Exception: pass
    return f

NAMES = {'berry': 'Berry', 'kiwi': 'Kiwi', 'banana': 'Banana', 'strawberry': 'Strawberry'}
def relabel(n):
    im = load(f'{SRC}/{n}-0.png'); a = np.array(im).astype(float); rgb = a[..., :3]; al = a[..., 3]
    for thr in (226, 214, 204, 194):  # label paper colour differs per bottle: relax until the oval is found whole
        mask = (rgb.min(2) > thr) & (al > 200); mask = ndi.binary_opening(mask, iterations=2); lab, k = ndi.label(mask)
        i = 1 + int(np.argmax(ndi.sum(mask, lab, range(1, k + 1)))); filled = ndi.binary_fill_holes(lab == i)
        yy, xx = np.where(filled)
        if .45 < (xx.max() - xx.min()) / (yy.max() - yy.min()) < .7 and filled.sum() / ((xx.max() - xx.min()) * (yy.max() - yy.min())) > .74: break
    ys, xs = np.where(filled); x0, x1, y0, y1 = xs.min(), xs.max(), ys.min(), ys.max(); w = x1 - x0
    sub = rgb[y0:y1, x0:x1]; mx = sub.max(2); mn = sub.min(2); sat = (mx - mn) / (mx + 1e-6); ink = (sat > .22) | (mx < 190)
    rows = ink[:, int(w * .1):int(w * .9)].sum(1); bands = []; on = False
    for y, v in enumerate(rows):
        if v > 3 and not on: on = True; s = y
        if v <= 3 and on:
            on = False
            if y - s > 6: bands.append((s + y0, y + y0))
    logo, name = bands[1], bands[5]
    def inkcol(b):
        reg = rgb[b[0]:b[1], x0:x1].reshape(-1, 3); m = reg.max(1); s = (m - reg.min(1)) / (m + 1e-6); reg = reg[s > .35]
        reg = reg[np.argsort(reg.sum(1))[:max(30, len(reg) // 4)]]; return tuple(int(v) for v in np.median(reg, 0))
    col = inkcol(logo); rng = np.random.default_rng(3)
    sm = rgb.max(2) - rgb.min(2); inkm = ndi.binary_dilation((sm > 40) | (rgb.max(2) < 200), iterations=3)
    valid = (filled & ~inkm & (rgb.min(2) > 190)).astype(float)
    field = np.dstack([ndi.gaussian_filter(rgb[..., c] * valid, 10) for c in range(3)]) / (ndi.gaussian_filter(valid, 10)[..., None] + 1e-6)
    def wipe(b, pad, inset):
        r = np.zeros_like(filled); r[b[0] - pad:b[1] + pad, x0 + int(w * inset):x1 - int(w * inset)] = True; r &= filled
        a[r, :3] = field[r] + rng.normal(0, 1.2, (int(r.sum()), 3))
    wipe(logo, 4, .06); wipe(name, 4, .1)
    out = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8), 'RGBA'); d = ImageDraw.Draw(out); cx = (x0 + x1) / 2
    bh = logo[1] - logo[0]; sz = 20
    while True:  # fit 'Blendy'-sized text
        f = font('Baloo2.ttf', sz, 'ExtraBold'); bb = f.getbbox('Blendu')
        if bb[3] - bb[1] >= bh * .74 or bb[2] - bb[0] > w * .8: break
        sz += 2
    bb = f.getbbox('Blendu'); d.text((cx - (bb[0] + bb[2]) / 2, logo[0] + 3 - bb[1]), 'Blendu', font=f, fill=col + (255,))
    txt = NAMES[n]; sz = 30
    while sz < 90:
        f2 = font('DancingScript.ttf', sz, 'Bold'); bb2 = f2.getbbox(txt)
        if bb2[2] - bb2[0] > w * .5 or bb2[3] - bb2[1] > (name[1] - name[0]) * 1.05: break
        sz += 2
    f2 = font('DancingScript.ttf', sz - 2, 'Bold'); bb2 = f2.getbbox(txt); ty = (name[0] + name[1]) / 2 - (bb2[1] + bb2[3]) / 2
    d.text((cx - (bb2[0] + bb2[2]) / 2, ty), txt, font=f2, fill=col + (255,))
    for sgn in (-1, 1):  # small leaf ornaments either side
        ox = cx + sgn * (w * .3 + (bb2[2] - bb2[0]) * .18); oy = (name[0] + name[1]) / 2
        d.ellipse((ox - 9, oy - 4, ox + 9, oy + 4), fill=col + (200,))
    out.save(f'{ROOT}/bottles/{n}.png', optimize=True)
    return {'w': out.width, 'h': out.height, 'label': [int(x0), int(y0), int(x1), int(y1)]}

def clean(path):
    im = load(path); a = np.array(im).astype(float); rgb = a[..., :3]; al = a[..., 3] / 255; H, W = al.shape
    mx = rgb.max(2); mn = rgb.min(2); sat = (mx - mn) / (mx + 1e-6); v = mx / 255
    opaque = al[:4].mean() > .9 and al[:, :4].mean() > .9 and al[-4:].mean() > .9
    light = (sat < (.16 if opaque else .13)) & (v > (.58 if opaque else .74)); transp = al < .08
    seeds = np.zeros_like(light); seeds[0] = seeds[-1] = True; seeds[:, 0] = seeds[:, -1] = True; seeds |= ndi.binary_dilation(transp, iterations=2)
    cand = light | transp; lab, k = ndi.label(cand); keep = np.unique(lab[seeds & cand]); keep = keep[keep > 0]
    fg = ~np.isin(lab, keep); fg = ndi.binary_opening(fg, iterations=1); fg = ndi.binary_fill_holes(fg)
    lb, kk = ndi.label(fg); ar = ndi.sum(fg, lb, range(1, kk + 1)); fg = np.isin(lb, 1 + np.where(ar > fg.sum() * .015)[0])
    alpha = ndi.gaussian_filter(fg.astype(float), 1.1); alpha = np.clip((alpha - .38) / .35, 0, 1) * al
    res = np.dstack([rgb, alpha * 255]).astype(np.uint8); body = alpha > .5
    mk, mkn = ndi.label(ndi.binary_erosion(body, iterations=9))  # eroded markers separate pieces that only touch through a shadow
    big = [j for j in range(1, mkn + 1) if (mk == j).sum() > body.sum() * .03]
    if len(big) >= 2:
        keepm = np.where(np.isin(mk, big), mk, 0); _, idx = ndi.distance_transform_edt(keepm == 0, return_indices=True); lb = np.where(body, keepm[idx[0], idx[1]], 0); kk = int(lb.max())
        ar = np.array([(lb == j).sum() for j in range(1, kk + 1)], dtype=float)
        for j in range(1, kk + 1): res[(lb != j) & body, 3] = res[(lb != j) & body, 3]  # keep full image; crop per piece below
    else:
        lb, kk = ndi.label(body); ar = ndi.sum(body, lb, range(1, kk + 1))
    pieces = []
    for j in np.argsort(-ar)[:3]:
        if ar[j] < (alpha > .5).sum() * .04: continue
        ys, xs = np.where(lb == j + 1); p = 6; box = (max(xs.min() - p, 0), max(ys.min() - p, 0), min(xs.max() + p, W), min(ys.max() + p, H))
        piece = res.copy(); piece[lb != j + 1, 3] = 0; pieces.append(Image.fromarray(piece, 'RGBA').crop(box))
    return pieces

if __name__ == '__main__':
    meta = {'bottles': {n: relabel(n) for n in NAMES}, 'fruit': {}}
    direct = {'banana': ['banana-1', 'banana-2', 'banana-3'], 'strawberry': ['strawberry-1', 'strawberry-2', 'strawberry-3'], 'kiwi': ['kiwi-1', 'kiwi-2', 'kiwi-3'], 'blueberry': ['berry-2'], 'raspberry': ['berry-1'], 'blackberry': ['berry-3']}
    for fid in ['mango', 'pineapple', 'orange', 'apple', 'watermelon', 'cherry', 'peach', 'lemon', 'tangerine', 'passion', 'dragonfruit', 'pomegranate', 'mint']:
        direct[fid] = None
    for fid, srcs in direct.items():
        ps = [load(f'{SRC}/{s}.png') for s in srcs] if srcs else clean(f'{SRC}/{fid}-real.png')
        meta['fruit'][fid] = []
        for i, p in enumerate(ps):
            p.thumbnail((640, 640)); fn = f'{fid}-{i}.png'; p.save(f'{ROOT}/fruit3d/{fn}', optimize=True); meta['fruit'][fid].append({'file': fn, 'w': p.width, 'h': p.height})
    json.dump(meta, open(f'{ROOT}/fruit3d/manifest.json', 'w'), indent=1); print({k: len(v) for k, v in meta['fruit'].items()})
