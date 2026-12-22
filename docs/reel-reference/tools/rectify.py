"""Warp each frame's laptop screen to a flat 1440x900 picture, using the corners from quad.py.
usage: python3 -I rectify.py quads.json frames_dir out_dir"""
import sys, json, numpy as np
from PIL import Image
q = json.load(open(sys.argv[1])); src, dst = sys.argv[2], sys.argv[3]
keys = sorted(q)
arr = np.array([q[k] for k in keys], dtype=float)  # corners in 360x640 coordinates
med = np.median(arr, axis=0)
sm = np.array([np.median(arr[max(0, i - 3): i + 4], axis=0) for i in range(len(arr))])
sm[np.abs(sm - med).max(axis=(1, 2)) > 25] = med  # vignette or flash frames fall back to the median screen
W, H = 1440, 900
def coeffs(d, s):
    A, b = [], []
    for (u, v), (x, y) in zip(d, s):
        A += [[u, v, 1, 0, 0, 0, -x * u, -x * v], [0, 0, 0, u, v, 1, -y * u, -y * v]]; b += [x, y]
    return np.linalg.solve(np.array(A), np.array(b))
for i, k in enumerate(keys):
    co = coeffs([(0, 0), (W, 0), (W, H), (0, H)], [tuple(p) for p in sm[i] * 2.0])
    Image.open(f"{src}/{k}").convert("RGB").transform((W, H), Image.PERSPECTIVE, tuple(co), Image.BICUBIC).save(f"{dst}/{k[:-4]}.jpg", quality=85)
