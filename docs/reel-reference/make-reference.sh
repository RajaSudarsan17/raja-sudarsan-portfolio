#!/usr/bin/env bash
# Rebuild the measurement frames from Raja's own copy of the reel (Video-12361.mp4).
# Needs ffmpeg, python3, numpy and Pillow. Output goes to docs/reel-reference/out/ (git-ignored).
set -euo pipefail
VIDEO="${1:?usage: make-reference.sh /path/to/Video-12361.mp4}"
HERE="$(cd "$(dirname "$0")" && pwd)"
OUT="$HERE/out"
mkdir -p "$OUT/small" "$OUT/full" "$OUT/rectified"
ffmpeg -v error -y -i "$VIDEO" -vf "fps=10,scale=360:640" "$OUT/small/%04d.png"
ffmpeg -v error -y -i "$VIDEO" -vf fps=10 "$OUT/full/%04d.png"
(cd "$OUT" && python3 -I "$HERE/tools/quad.py" small/*.png)   # writes out/quads.json
python3 -I "$HERE/tools/rectify.py" "$OUT/quads.json" "$OUT/full" "$OUT/rectified"
python3 -I "$HERE/tools/sheets.py" "$OUT/rectified" "$OUT"
ffmpeg -v error -y -framerate 10 -i "$OUT/rectified/%04d.jpg" -c:v libx264 -pix_fmt yuv420p -crf 23 "$OUT/reel-rectified-10fps.mp4"
echo "Done: $OUT/rectified-key-frames, $OUT/rectified-sheets, $OUT/reel-rectified-10fps.mp4"
