import sys, json, numpy as np
from PIL import Image
# Fit the 4 edges of the bright laptop screen and intersect them, so corners outside the frame are still found.
def fit(xs, ys):
    # robust line y = a*x + b (or x = a*y + b), two trimming passes
    a, b = np.polyfit(xs, ys, 1)
    for _ in range(2):
        r = np.abs(ys - (a * xs + b)); k = r < max(2.0, np.percentile(r, 70))
        if k.sum() > 10: xs, ys = xs[k], ys[k]; a, b = np.polyfit(xs, ys, 1)
    return a, b
def quad(path):
    a = np.asarray(Image.open(path).convert("L"), dtype=np.float32)
    H, W = a.shape
    m = a > 105
    m[: int(H * 0.235)] = False  # caption band
    cols = np.where(m.sum(0) > 20)[0]; rows = np.where(m.sum(1) > 20)[0]
    if len(cols) < 40 or len(rows) < 40: return None
    tx, ty, bx, by = [], [], [], []
    for x in cols[5:-5]:
        c = np.nonzero(m[:, x])[0]; tx.append(x); ty.append(c[0]); bx.append(x); by.append(c[-1])
    lx, ly, rx, ry = [], [], [], []
    y0, y1 = rows[0], rows[-1]
    for y in rows[5:-5]:
        r = np.nonzero(m[y])[0]
        f = (y - y0) / max(1, y1 - y0)
        if r[0] > 1 and 0.12 < f < 0.9: lx.append(r[0]); ly.append(y)
        if r[-1] < W - 2 and f < 0.55: rx.append(r[-1]); ry.append(y)
    T = fit(np.array(tx, float), np.array(ty, float)); B = fit(np.array(bx, float), np.array(by, float))
    L = fit(np.array(ly, float), np.array(lx, float)) if len(lx) > 20 else None
    R = fit(np.array(ry, float), np.array(rx, float)) if len(rx) > 20 else None
    def inter(h, v):  # h: y = a x + b ; v: x = c y + d
        a_, b_ = h; c_, d_ = v
        y = (a_ * d_ + b_) / (1 - a_ * c_); return [float(c_ * y + d_), float(y)]
    if L is None or R is None: return None
    return [inter(T, L), inter(T, R), inter(B, R), inter(B, L)]
out = {p.split("/")[-1]: quad(p) for p in sys.argv[1:]}
json.dump(out, open("quads.json", "w"))
