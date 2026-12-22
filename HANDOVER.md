# Handover: sketchbook world rebuild (branch `rajasudarsan-reel-rebuild-2026-12-22`)

Built in the cloud on 2026-12-22 from the reel Raja shared. Full spec: `docs/reel-reference/spec.md` (measured positions and timings in section 7), checklist: `docs/reel-reference/checklist.md`. Make the straightened reference frames from Raja's Video-12361.mp4 with `bash docs/reel-reference/make-reference.sh /path/to/Video-12361.mp4` (see `docs/reel-reference/README.md`).
`main` is untouched. Raja approved deploying from this branch on 2026-12-22.

## How to run

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # tsc --noEmit + vite build (passes in the cloud)
npm run preview
```

Views: the 3D sketchbook world is the default. `?view=text` (or menu > Text version) shows the old pages; `?view=world` forces the world. No WebGL or `prefers-reduced-motion` starts on the text version with an "Open the sketchbook world" button.

Deep links: `/projects` (also `/work`), `/experience`, `/about` (also `/skills`), `/contact`. Browser back leaves a room.

## What is done (cloud)

New package `packages/sketch-world` (lazy chunk, ~19 KB gz own code + three.js chunk shared with the old island):

- `textures.ts`: every texture is drawn on canvas at start (paper grain, hatch tones, bricks, planks, doors, waves, railing, signs, stickers, bubble letters, posters, TV screens, badge cards, clouds, skyline, doodles). No image downloads, no third-party art.
- `material.ts`: `SketchMaterial` shader: pencil hatching on paper that dissolves (watercolour noise mask) into paint as `uPaint` goes 0 -> 1; shared fog uniforms.
- `Sk.tsx`: sketch mesh with ink outlines (EdgesGeometry), damped paint level, hover hook with pointer cursor, `Card` for flat labels, `Bob` float helper.
- `nav.ts` + `Rig.tsx` + `input.ts`: zones (front, hall, 4 rooms), hallway walk by wheel / touch / arrow keys / PageDown with snap to each door, door approach + paper flash room transitions, front door open glide, room exit, URL sync, Esc / back.
- Scenes:
  - Front: brick facade, PORTFOLIO sign, double door with tech stickers (paints on hover, opens on click), tree with a mouse swing, cat with a wagging tail, window with a waving figure and flower box, stone path.
  - Hall: corridor with hatched plank floor, ceiling lights, hero (bubble letters RAJA, subtitle, cut-out photo or pencil silhouette, orbiting doodles), 4 doors (PROJECTS, EXPERIENCE, ABOUT, CONTACT) with signs, stickers and arrows, wall frames, table, fig plant, end wall (while(true){ build(); ship(); }, IDEA > API > DEPLOY, CHAI mug, git branch, "back to the start").
  - Projects: rooftop, skyline, clouds, railing, rope carousel of 6 project posters (two copies so the wrap is off screen), hover lift + paint, click opens the deckle card, ART CRITIC checkbox paints everything.
  - Experience: 4 floating TVs (KIAQ, Maxmoc freelance, Maxmoc intern, IEEE paper) + 14 floating frames/cubes/cards; click a TV: it flies to the front, vignette, deckle card.
  - About: sky column with 26 parallax clouds and a paper plane; intro (name, portrait on cloud, role, tagline), HIGHLIGHTS badge cards from `stats`, JOURNEY floating islands, SKILLS balloons with stickers.
  - Contact: hatched sea, jetty, lighthouse with turning beam, paper boat, signposts GITHUB / LINKEDIN / EMAIL / RESUME (open links).
- `Overlay.tsx` + `world.css`: crumpled-paper loader with crack and dashed % counter that tears apart, paper-tag HUD (menu, sound, rooms visited x/4), back arrow, hint chip, deckle detail card (bottom sheet under 640 px), menu (rooms, resume, email, text version), keyboard / screen-reader button list, reduced-motion support.
- `sound.ts`: tiny procedural pencil / paper sounds, muted by default.
- `apps/web`: `App.tsx` now picks world or text view; old pages moved unchanged into a lazy `Classic.tsx`. Initial JS is now ~72 KB gz.

## Matched to the reel's measurements (second pass)

Every reel frame was straightened to a flat screen and measured (spec sections 7 and 8). The build now uses those numbers: front framing (camera 7 m from the facade), hero sizes, doors seen square on at each stop (camera slides across and turns 90 degrees), the doodle wall with open inner doors for the outro, Projects poster size / spacing / rope / auto drift, the About room as a forward flight on the paper plane with sections 14 m apart, Contact signs placed as measured with a level horizon, hint chip and HUD sizes. Work through the side-by-side checklist in spec section 8 frame by frame.

## Desktop session (2026-12-22)

Run and checked in Chrome at 1440 x 900 and 390 x 844.

- All scenes redrawn as cut-out pencil drawings (`art.ts`) and placed by the percentages in spec section 7.
- Loader paints before any script runs (`#boot` in `apps/web/index.html`); the tear, door and walk timings follow section 7.
- Fonts are self-hosted (`@fontsource`), so lettering no longer depends on Google Fonts.
- Speed: one shared shader for every surface (8 programs down to 2), noise baked into a texture, the WebGL context opened first, artwork drawn and uploaded one picture per task (`warm.ts`), rooms built while idle, resolution drops by itself when frames run slow.
- `window.__sw` (`debug.ts`, dev server only) reports the store, draw calls and the on-screen box of each measured object.

## Still open

1. Raja's cut-out photo: save a transparent PNG (about 1200 px tall) as `apps/web/public/raja-cutout.png`. It is picked up by the hall and the About cloud; until then a faceless pencil figure stands in.
2. Frame-by-frame check against the video itself. `Video-12361.mp4` was not on the laptop, so scenes were matched to the measured numbers in the spec, not to the frames. The checklist stays unticked for that reason.
3. Project posters and TV screens use drawn mock-ups instead of screenshots.
