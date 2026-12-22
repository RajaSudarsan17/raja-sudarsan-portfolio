"""Timestamped 4x4 sheets every 0.2 s, and grid key frames at the times measured in spec.md section 7.
usage: python3 -I sheets.py rectified_dir out_dir"""
import sys, glob, os
from PIL import Image, ImageDraw
src, out = sys.argv[1], sys.argv[2]
os.makedirs(f"{out}/rectified-sheets", exist_ok=True); os.makedirs(f"{out}/rectified-key-frames", exist_ok=True)
fs = sorted(glob.glob(f"{src}/*.jpg")); sel = fs[::2]
for s in range(0, len(sel), 16):
    sh = Image.new("RGB", (1440, 900), "white"); d = ImageDraw.Draw(sh)
    for j, f in enumerate(sel[s:s + 16]):
        t = (int(os.path.basename(f)[:-4]) - 1) / 10; x, y = (j % 4) * 360, (j // 4) * 225
        sh.paste(Image.open(f).resize((360, 225)), (x, y)); d.rectangle([x, y, x + 64, y + 16], fill="white"); d.text((x + 3, y + 2), f"{t:5.1f}s", fill="red")
    sh.save(f"{out}/rectified-sheets/r_{s // 16 + 1:02d}.jpg", quality=80)
for t in [0.0, 0.4, 0.6, 0.8, 1.0, 3.0, 4.3, 5.6, 8.0, 9.5, 11.0, 13.0, 20.0, 22.0, 24.0, 32.0, 34.5, 36.0, 37.0, 38.6, 40.5, 48.6, 49.0, 53.8]:
    im = Image.open(fs[int(round(t * 10))]); d = ImageDraw.Draw(im)
    for k in range(1, 10):
        d.line([(k * 144, 0), (k * 144, 900)], fill=(255, 0, 0)); d.line([(0, k * 90), (1440, k * 90)], fill=(255, 0, 0))
        d.text((k * 144 + 3, 3), f"{k * 10}", fill=(255, 0, 0)); d.text((3, k * 90 + 3), f"{k * 10}", fill=(255, 0, 0))
    d.text((1310, 872), f"t={t:.1f}s", fill="red"); im.save(f"{out}/rectified-key-frames/g_{t:04.1f}.jpg", quality=80)
