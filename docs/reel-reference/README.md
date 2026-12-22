# Reel reference

- `spec.md`: the full rebuild spec. Section 7 has every measured position (percent of the straightened screen) and every timing; section 8 is the checklist.
- `checklist.md`: the side-by-side checklist on its own.
- `make-reference.sh`: makes the straightened reference frames on your machine from Raja's copy of the reel (Video-12361.mp4):

```bash
bash docs/reel-reference/make-reference.sh /path/to/Video-12361.mp4
```

It writes, under `docs/reel-reference/out/` (git-ignored):
- `rectified-key-frames/g_*.jpg`: 24 frames at the measured times, 10 percent grid drawn on, time in the corner;
- `rectified-sheets/r_*.jpg`: every 0.2 s, 16 per sheet, timestamped;
- `reel-rectified-10fps.mp4`: the whole reel straightened.

These are the same frames the cloud measured. They are stills of someone else's video, so they stay out of this public repo.
