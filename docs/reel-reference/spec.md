# Raja Sudarsan portfolio: "Sketchbook World" rebuild spec

Date: 2026-12-22. Source: the reel Raja shared (Video-12361.mp4, 54.3 s, 720x1280 phone recording of a laptop screen). Studied at 2 frames per second (108 frames, every 0.5 s), then again at 5 frames per second (every 0.2 s, 271 frames) around every fast transition, plus 17 full-size key frames. Frame sheets were kept outside the repo (they are stills of someone else's reel). Raja has the reel itself as Video-12361.mp4. Contact sheets (12 frames each, timestamped) are in `contact-sheets/`, 0.2 s transition sheets in `fine-0.2s-sheets/` (times there count from the start of each clip: loader 0.0 s, front door 2.8 s, projects enter 9.8 s, experience enter 20.6 s, TV click 22.8 s, about enter 32.8 s, contact enter 47.6 s, outro 52.8 s), key frames in `key-frames/` (file name = second of the video).

Style only is borrowed from the reel. Do not copy the reel creator's name, photo, projects, wording, logos or any asset. Every model, texture and drawing in this build is either drawn procedurally in code or made new. All content comes from Raja's own data (`packages/shared/src/data.ts`).

---

## 0. What the reel shows (timeline)

| Time | Scene | What happens |
|---|---|---|
| 0.0 | Loader | Cream crumpled paper fills the screen. A hand-drawn crack runs top to bottom. A dashed hand-drawn circle in the middle counts up to "100%". |
| 0.3 to 0.9 | Loader tear | At 0.3 s a jagged torn strip opens along the crack (torn white paper edges); by 0.6 s the tear is a third of the screen wide, by 0.9 s both halves have left the screen. The counter splits with the paper. |
| 0.9 to 3.0 | Front of house | Revealed scene. Behind: a pencil-sketch brick wall, a hanging wooden sign "PORTFOLIO", a double door covered with tech-logo stickers (JS, React, Node, TS, ...), a sketched tree with a computer mouse hanging like a swing, a sitting cat, a window with a small figure that waves, a flower box, a stone path. A small chip at the bottom says "EXPLORE" with a hint line. |
| 3.0 to 3.5 | Hover/click door | On hover the door "paints" from pencil grey into coloured wood. On click both door leaves swing open and the camera pushes through. |
| 4.0 to 6.0 | Hero hallway | A long white sketch corridor (hatched wooden floor, ceiling light strips). Big outlined bubble letters of the owner's name, a black-and-white cut-out photo of the owner standing in front of the letters, a subtitle "full stack developer", little doodles (stars, circles, a paper plane) orbiting. HUD appears: three paper-tag buttons top right (menu, sound, trophy). Camera keeps drifting forward. |
| 6.0 to 10.0 | Corridor walk | Camera dolly-forwards down the corridor (scroll or wheel drives it). Framed sketches hang on the walls. A door with a sign "PROJECTS" is reached on the left wall; the door is pencil grey and paints into colour with project stickers when the cursor is near. Two curved "look here" arrows point at it. |
| 10.0 to 10.5 | Door open | Click: door opens inward, camera passes through, white flash-blend into the room. |
| 10.5 to 14.5 | Projects room | Rooftop at dusk in pencil: hatched railing, sketched city skyline with water tanks and cranes, sketch clouds. A rope runs across the frame and project posters hang on it with pegs (one per project, titles in hand lettering). The row scrolls sideways (carousel). Hovered poster lifts and turns into full colour. A paper chip at the bottom: checkbox + "ART CRITIC / Click project to inspect". A back arrow sits top left. |
| 14.5 to 15.5 | Exit | Back arrow: camera pulls back out of the door into the corridor. |
| 15.5 to 21.0 | Corridor | Walk continues; a framed doodle on the right, a sketched side table, then a door "ACHIEVEMENTS" with yellow badge stickers. Hover paints it, click opens it. |
| 21.5 to 27.0 | Achievements room | White void with many floating sketched objects drifting and slowly spinning: retro CRT TVs, picture frames, cubes, cards. Hover paints one. Click a TV: everything else dims behind a soft spotlight vignette, the TV turns to face the camera and its screen shows a project screenshot; a deckle-edged (wavy cut) paper card slides in from the right: small "PROJECT" kicker, big bold title, date, two-line description, a bordered "OPEN LINK ↗" button, an X to close. |
| 27.5 to 33.0 | Corridor | Back out, walk on. Door "ABOUT" with a yellow smiley sticker. |
| 33.5 to 43.0 | About room (vertical scroll world) | Sky: sketch clouds at many depths, a paper plane in the middle that flies along as you scroll. Sections, scrolled top to bottom: 1) name in outlined letters, the owner's portrait sitting on a big cloud, "(full stack developer)", a typewriter-style one-line quote; 2) HIGHLIGHTS: three tilted cards with dashed circular badges (CERTS 8, CODE 4, WINS 2) and VIEW buttons; 3) JOURNEY: floating sketched rock islands with bubble-letter labels (college, INTERN) and year tags; 4) SKILLS: subtitle "React · Node.js · Python · Java · SQL", floating sketched balloons each carrying a tech logo; hovered balloon paints in colour and bobs. |
| 43.0 to 47.5 | Corridor | Back out. A big plant (fiddle-leaf fig) in a pot, an "infinity" sign on the end wall, door "CONTACT" with a paper-plane sticker. |
| 48.0 to 51.0 | Contact room | Pencil sea of hatched waves, a wooden jetty in the foreground, a lighthouse on a rock, a small paper boat, sketch clouds. Four wooden signposts stand in the water: GITHUB, LINKEDIN, MESSAGE, RESUME. Hovered sign paints into wood colour and pops up. |
| 51.5 to 54.3 | Outro | Back out, camera reverses all the way down the corridor and out through the front double doors. On the wall outside: "while(true){ explore(); }" in marker, a doodle flow chart IDEA -> DEV -> BUG!, a coffee mug labelled FUEL, a git-branch doodle. Loop back to hero. |

Things I could not see: the real cursor style (only the OS cursor shows), the sound, the menu panel contents, the inside of the "VIEW" and "MESSAGE" actions, and mobile layout (the reel is desktop only). Those are specified below from best practice, not from the reel.

---

## 1. Concept mapped to Raja

"Raja's sketchbook house". Everything starts as a pencil sketch on paper and gets painted when you hover or visit it, which says "ideas to shipped apps" without words.

- Front sign: `RAJA SUDARSAN` on the hanging board (or `PORTFOLIO`). Door stickers: MongoDB, Express, React, Node.js, TypeScript, Next.js, Three.js, Docker, SQL, Python.
- Hero: outlined bubble letters `RAJA`, subtitle `associate MERN stack developer`, Raja's cut-out photo in front (desktop session supplies the photo; until then a pencil silhouette).
- Doors in order: PROJECTS, EXPERIENCE (replaces the reel's ACHIEVEMENTS: floating TVs = jobs + projects), ABOUT, CONTACT.
- Projects room posters: one per entry in `projects` (3D Industrial Product Website, 3D Power Systems Website, Quotation & Finance App, Smart Retail AI, This Portfolio, Smart Grid Energy Analysis).
- Experience room TVs: one per entry in `experiences` (KIAQ, Maxmoc freelance, Maxmoc intern) plus IEEE paper; the paper card shows role, company, period, 2 key points.
- About room: name + portrait on cloud + typed line from `profile.tagline`; HIGHLIGHTS from `stats` (1 yr, 2 client projects, 4 APIs, IEEE); JOURNEY islands from `education` + jobs (St. Joseph's B.Tech 2022-26, KIAQ, Maxmoc); SKILLS balloons from `skills["MERN Stack"]` + SQL, Python, Docker.
- Contact jetty signs: GITHUB (github.com/RajaSudarsan17), LINKEDIN (`profile.linkedin`), EMAIL (mailto `profile.email`), RESUME (`profile.resume`).
- Outro wall: `while (true) { build(); ship(); }`, flow chart IDEA -> API -> DEPLOY, mug "CHAI".

---

## 2. Tech

> As built in the cloud (branch `rajasudarsan-reel-rebuild-2026-12-22`): drei was not needed (own Float, hover and text helpers), the text version is `?view=text` instead of `/classic`, and the line boil and inverted-hull outlines were left out (EdgesGeometry ink lines only). `HANDOVER.md` lists what is built and what is left.

- Keep the monorepo (npm workspaces, Vite, React 19, TypeScript, Tailwind 4). New package `packages/sketch-world` holds the whole 3D experience as a lazy chunk.
- three 0.178, @react-three/fiber 9, @react-three/drei 10 (Text, useCursor, Float, PerformanceMonitor), GSAP 3 (camera timelines; ScrollTrigger not needed because the scene is in a fixed canvas, scroll drives a progress value).
- No GLTF files needed. All objects are built from primitives (BoxGeometry, ExtrudeGeometry from SVG-like 2D shapes, LatheGeometry) with canvas-generated textures. This keeps the build legal, small (< 450 KB gz for the 3D chunk) and editable.
- Old pages (Home/About/Experience/Work/Skills/Contact) stay as the text version at `/classic` and for `prefers-reduced-motion`, no WebGL, or the "Text version" menu item. They also serve SEO.

### 2.1 The core effect: sketch to paint

One custom material `SketchMaterial` (ShaderMaterial) used on every mesh:

- Uniforms: `uPaint` 0..1, `uColor` (painted colour), `uMap` (optional painted texture), `uPaperTex` (shared paper grain), `uHatch` (tileable hatch texture with 3 tone levels in RGB), `uTime`, `uHover` (world-space point), `uRadius`.
- Sketch look: paper base #F7F4EC; light = dot(N, L) with L = normalize(0.4, 1.0, 0.6); tone picks hatch channels (light -> no hatch, mid -> R single hatch, dark -> R+G cross-hatch, very dark -> B dense); hatch sampled in screen space (`gl_FragCoord.xy / 6.0`) so strokes stay pencil-sized; ink colour #2A2A2A at 70 to 85 percent.
- Paint look: `uColor` or `uMap` multiplied by soft toon light (2 bands) plus the paper grain at 15 percent so it still looks hand-painted.
- Blend: `mask = smoothstep(uPaint - 0.15, uPaint, noise(worldPos * 3.0) * 0.5 + 0.5)`: a watercolour dissolve, not a fade. Animate `uPaint` 0 -> 1 in 0.6 s `power2.out` on hover in, 1 -> 0 in 0.9 s `power2.inOut` on hover out. Visited doors stay at 0.35 (lightly tinted).
- Outlines: back-face inverted hull (scale normals 1.5 to 2.5 percent, ink #222) plus `EdgesGeometry` line segments with slight per-vertex jitter (wobble 0.004 every 120 ms, "boiling line" at ~8 fps) for the hand-drawn feel. Turn wobble off on low-power devices.

### 2.2 Textures drawn on canvas at start (no downloads)

- Paper grain 512x512: noise + faint fibres.
- Hatch tone map 256x256 RGB.
- Brick wall, wood planks (floor, doors, signs), stone path, waves: drawn with jittered strokes in 2D canvas, used as `uMap` for sketch strokes AND tinted for paint.
- Sign boards and labels: canvas text in the hand font, uploaded as CanvasTexture.
- Stickers (tech logos): simple coloured roundels with 2 to 3 letter marks (JS, TS, ⚛, N, Ex, Mg, Py, SQL, 🐳-like whale drawn as shape). No brand logo files.

### 2.3 Scene graph

```
<Canvas dpr={[1, 1.75]} gl={{ antialias: true, powerPreference: "high-performance" }} camera={{ fov: 50 }}>
  <Rig/>            // camera controller, reads store (zone, progress, targets)
  <Front/>          // zone "front": brick wall, sign, double door, tree+mouse swing, cat, window waver, path
  <Hallway/>        // zone "hall": corridor 6 m wide x 3.2 m high x 60 m long, hero letters, doors, props
  <ProjectsRoom/>   // zone "projects": rooftop, skyline, rope + posters carousel
  <ExperienceRoom/> // zone "experience": floating TVs/frames/cubes
  <AboutRoom/>      // zone "about": sky column, clouds, plane, 4 vertical stops
  <ContactRoom/>    // zone "contact": sea, jetty, lighthouse, signs
</Canvas>
```

Rooms live far apart in world space (e.g. x = 200, 400, ...). Only the active zone and the one being entered render (`visible` toggle) to keep draw calls < 150.

### 2.4 State (zustand-free, a tiny store with `useSyncExternalStore`)

`zone: "loading" | "front" | "hall" | "projects" | "experience" | "about" | "contact"`, `hallProgress 0..1`, `aboutProgress 0..1`, `selected: id | null`, `muted: boolean`, `menuOpen`, `visited: Set`.

URL sync: `/` (front/hall), `/projects`, `/experience`, `/about`, `/contact`; `history.pushState` on room enter, back button = exit room. Deep links open the room directly after the loader.

### 2.5 Camera and input

- Hallway: wheel / trackpad / touch-drag / arrow keys / PageDown change `hallTarget` (0..1). `hallProgress` lerps to target with damping `1 - exp(-6 dt)`. Camera z = lerp(+2, -52, progress), y = 1.6, slight sway `sin(t*0.6)*0.02`, look-ahead target z - 6. Mouse parallax: yaw ±4°, pitch ±2°.
- Door stops: snap points at each door (progress where the door is centred at 35 percent from the edge). When wheel stops within 0.03 of a stop, ease onto it in 0.5 s.
- Enter room: GSAP timeline 1.4 s: 0 to 0.5 s door leaf rotates 0 -> -100° (`power2.out`), camera turns to face the door (0.4 s) and moves to the doorway (`power3.in`), at 0.9 s a white overlay (paper) fades 0 -> 1 in 0.25 s, zone switches, overlay fades out 0.35 s while the room camera starts from a pulled-back pose.
- Exit room: reverse, 1.1 s.
- Front door (from the 0.2 s frames): hover paints the leaves in 0.4 s; click: leaves open (left -105°, right +105°) in 0.8 s, the camera starts pushing at 0.6 s, passes the door frame at 1.2 s (door frame fills the screen, wall goes out of view), then the hallway hero is seen from far and the name letters grow as the camera keeps gliding forward for 0.6 s more. Total about 1.8 s, `power2.inOut`.
- TV click (0.2 s frames): TV moves to centre in 0.4 s, vignette darkens 0.4 to 0.6 s, card appears at 0.6 s and is settled by 0.8 s.

### 2.6 Per-room interactions

Projects (rooftop):
- Rope as CatmullRom curve; posters (0.9 x 1.2 plane + peg) hang at even spacing, slight pendulum sway (spring on mouse velocity).
- Carousel: wheel/drag shifts offset; posters wrap around. Arrow buttons left/right for keyboard.
- Hover: poster paints, lifts 0.08, tilt to face camera (0.35 s `back.out(2)`).
- Click: poster flies to centre, scales 2.2x, a paper detail card opens (same deckle card as Experience): kicker, name, year, summary, up to 4 points, stack chips, CTA link if `href`.
- "ART CRITIC" chip: checkbox toggles "inspect mode" (all posters painted), text "Click a project to inspect".

Experience (floating):
- 14 objects: 4 TVs (jobs + IEEE), plus frames, cubes, cards as filler; each floats with `Float` (speed 1 to 2, rotation 0.3, float 0.4) at random positions inside a 10x6x8 box, seeded random so layout is stable.
- Mouse moves the whole cluster slightly (parallax 0.3).
- Click TV: others fade to 30 percent and a radial vignette DOM overlay (radial-gradient, 0.4 s) appears; TV animates to (0, 0, 4) facing camera (0.8 s `power3.out`); its screen texture switches to a drawn mock screenshot (canvas: title bar + headline + coloured blocks); card slides in from right (x 40px -> 0, opacity 0 -> 1, 0.45 s).
- Close (X, Esc, click outside): reverse.

About (vertical sky):
- Own scroll progress 0..1 over 4 stops. Camera y goes from 0 to -36 (9 units per stop). Clouds: 40 instances at 3 depth layers with parallax factors 0.4/0.7/1.0; paper plane follows a sine path in front of the camera.
- Stop 1 hero: outlined name, portrait plane on big cloud (desktop session supplies the photo), "(associate MERN stack developer)", typewriter line (40 ms per char) from tagline.
- Stop 2 HIGHLIGHTS: 4 tilted cards (rotZ -6°, 4°, -3°, 5°) with dashed circle badges: 1 yr / 2 / 4 / IEEE, label under each; hover lifts.
- Stop 3 JOURNEY: 3 floating rock islands (Lathe + noise displacement) with bubble labels: "ST. JOSEPH'S 2022-26", "MAXMOC 2024 / 2026", "KIAQ NOW"; dotted path between them.
- Stop 4 SKILLS: 10 balloons (sphere scaled 1, 1.15, 1 + string line) with letter roundels; hover paints and bobs up 0.2; subtitle "React · Node.js · Express · MongoDB · SQL".

Contact (sea):
- Sea plane 60x60 with a hatched wave texture whose UVs scroll slowly; vertex wave `sin(x*0.6 + t)*0.05`.
- Jetty (plank boxes) foreground, lighthouse (Lathe) on rock left, paper boat right bobbing, clouds.
- 4 signposts: GITHUB, LINKEDIN, EMAIL, RESUME. Hover paints + pops up 0.15. Click opens link (new tab) / mailto / PDF.

### 2.7 DOM overlay (React, outside canvas)

- Loader: full-screen paper (CSS background from the same paper canvas data URL), SVG crack path (stroke-dasharray draw-in 0.8 s), dashed SVG circle that rotates slowly, percentage counter driven by real asset readiness (textures + fonts) with a minimum 1.2 s; at 100 percent the paper TEARS: two halves split along the crack with jagged torn white edges (SVG polygon clip-paths sharing the crack path, each edge offset by a 6 px white torn-fibre border), the gap widens to one third of the width in 0.3 s and both halves leave the screen by 0.6 s more (`power3.in`), each half also rotates 2 to 3 degrees outward. The counter splits with them.
- HUD top-right: 3 paper-tag buttons 36x36 with torn edges (SVG mask): menu (opens a paper panel listing rooms + "Text version" + "Resume"), sound toggle (soft paper/pencil sfx and ambient; muted by default), trophy (rooms visited x/4, paints the badge when all done).
- Back arrow top-left inside rooms (also Esc and browser back).
- Hint chip bottom centre: "EXPLORE / scroll to walk, click a door" in hall; changes per room.
- Detail card: deckle-edge paper (SVG `feTurbulence`+`feDisplacementMap` filter on a rect, or a precomputed wavy path), cream #FFF8D9, shadow `0 18px 40px rgba(0,0,0,.18)`.

### 2.8 Typography (Google Fonts, all free)

- Bubble outlined display (name, room titles, JOURNEY labels): "Bungee" or "Luckiest Guy" drawn with `-webkit-text-stroke: 3px #222; color: #fff` in DOM, and as canvas text with stroke for 3D.
- Hand lettering (signs, hints, chips, doodles): "Gochi Hand" (signs), "Patrick Hand" (body in cards), "Caveat" for marker doodles.
- Card body: "Patrick Hand" 16/24; kicker "Patrick Hand" 11px letter-spacing .2em.

### 2.9 Colour palette (hex estimates from the frames)

| Token | Hex | Use |
|---|---|---|
| paper | #F7F4EC | background, sketch base |
| paper-shade | #ECE7DA | hatch fill, card shadow tone |
| ink | #232323 | outlines, text |
| pencil | #8A8A86 | light strokes |
| wood | #C98E4E | painted doors, signs |
| wood-dark | #8E5A2B | wood grain |
| sticker-yellow | #F4D31F | stickers, smiley |
| sticker-red | #E5484D | stickers |
| sky-cloud | #D8D9C9 | cloud fill |
| card-cream | #FFF6CF | detail card |
| cursor-accent | #6E56CF | hover rings, focus |
| sea-ink | #3E4A57 | wave hatching |

### 2.10 Motion defaults

Hover paint 0.6 s `power2.out`; unpaint 0.9 s. Lifts 0.35 s `back.out(1.8)`. Room enter 1.4 s, exit 1.1 s. Paper flash 0.25 in / 0.35 out. Cards 0.45 s. Doodle boil 8 fps. Loader min 1.2 s, split 0.9 s. Everything honours `prefers-reduced-motion` (no boil, no float, instant cuts with a 0.2 s fade).

---

## 3. Responsive and mobile (390 px)

- Portrait phones: camera fov 62, hallway walk by vertical swipe (touch drag dy -> progress), doors snap one by one with big "Open" pill under each door. Projects carousel by swipe. Experience: tap TV. About: native vertical swipe. Contact: signs stack two by two.
- HUD buttons 40x40 (tap target 44 px with padding), back arrow 44 px.
- Cards become bottom sheets (max-height 70vh, scrollable).
- dpr capped at 1.5 on mobile; boil off; clouds 20 instead of 40; `PerformanceMonitor` drops dpr to 1 on decline.
- No horizontal scroll at 390 px. Text minimum 14 px.

## 4. Accessibility and fallback

- Every interactive 3D object has a matching visually hidden DOM button list (`<nav aria-label="Rooms">`), keyboard Tab moves focus through doors/posters/signs and the camera follows focus; Enter opens.
- `/classic` route and menu item render the existing text pages. If WebGL is not available, or `prefers-reduced-motion: reduce`, start there with a note "Open the sketchbook world" button.
- Colour contrast of text 4.5:1 on paper.
- `<title>` and meta updated per room.

## 5. Performance limits (check with Lighthouse, mobile, simulated throttling)

- Performance score >= 80 mobile, >= 90 desktop. LCP <= 2.5 s (the loader paper is the LCP element; it is plain DOM so it paints fast). CLS < 0.05. TBT <= 300 ms.
- Initial JS (before the 3D chunk) <= 120 KB gzip. 3D chunk <= 450 KB gzip. No textures downloaded (all canvas). Fonts preloaded with `display=swap`.
- 60 fps on a mid laptop, >= 40 fps on a mid Android. Draw calls <= 150 per frame (check `renderer.info`). Pause the render loop when the tab is hidden.

## 6. Repo rules, steps and checks

- Repo: RajaSudarsan17/raja-sudarsan-portfolio. Work only on a branch starting with `rajasudarsan-` (cloud branch: `rajasudarsan-reel-rebuild-2026-12-22`). Never commit to main. No deploy, no Vercel promote, until Raja says yes.
- Commands: `npm install`, `npm run dev`, `npm run build` (runs `tsc --noEmit` then `vite build`), `npm run preview`.
- Checks before handing over:
  1. `npm run build` passes with no TypeScript errors.
  2. Manual run: loader -> front door -> hall -> each of the 4 rooms -> back, deep links `/projects`, `/experience`, `/about`, `/contact`, browser back and forward.
  3. 390 x 844 check in Chrome device mode and on a real phone: no horizontal scroll, all buttons tappable, cards readable.
  4. Lighthouse mobile and desktop against the limits in section 5; save the reports under `docs/lighthouse/`.
  5. Keyboard-only run and screen-reader labels.
  6. `/classic` still renders all old pages.
- Desktop-only items: Raja's cut-out photo (PNG with transparent background, 1200 px tall) for hall hero and About cloud, real project screenshots for the TVs/posters (optional; drawn mocks are the fallback), real-device phone test, Lighthouse runs, final polish of timings, deploy after Raja's yes.

---

## 7. Measured layout and timing (straightened frames)

Every frame of the reel was straightened to a flat 1440 x 900 laptop screen (the screen's four edges were fitted per frame and the picture warped back to a rectangle). Positions below are percent of that screen: x from the left edge, y from the top. Times are seconds in the reel, read at 0.1 s steps from a frame-difference curve, so cuts are accurate to about ±0.1 s. Straightened frames: `reel-rectified-10fps.mp4`, `rectified-sheets/` (every 0.2 s, timestamped) and `rectified-key-frames/g_*.jpg` (10 percent grid drawn on).

### 7.1 Timing (from frame differences)

| Event | Reel time | Duration |
|---|---|---|
| Loader paper tears along the crack | 0.3 to 0.8 s (fastest at 0.6-0.7) | 0.5 s |
| Front scene fully shown, still | 0.8 to 3.0 s | 2.2 s |
| Door paints (hover) | 3.0 s, done by 3.4 s | 0.4 s |
| Door opens, camera pushes through | 3.8 to 4.3 s (peak 4.1) | 0.5 s |
| Hero zooms in from far (name grows from 16% to 45% of width) | 4.3 to 5.6 s | 1.3 s |
| HUD tags appear | 5.6 s | fade 0.3 s |
| Walk starts (camera dolly, fastest) | 6.2 to 6.6 s | then steady |
| Camera turns to face PROJECTS door square on | 8.0 to 9.5 s | 1.5 s |
| Paper flash into Projects room | 10.4 to 10.5 s | 0.1 to 0.25 s |
| Posters drift left on their own | 10.5 to 14.5 s | about 0.45 poster per second |
| Exit Projects | 14.9 to 15.0 s | |
| Enter Achievements (our Experience) | 21.4 s | |
| TV selected: TV to front, vignette, card | 23.1 to 23.5 s, card settled 23.9 s | 0.8 s |
| Card closed | 25.2 to 25.4 s | 0.2 s |
| Exit | 27.5 to 27.6 s | |
| Enter About | 33.4 s | |
| About flight steps (section to section) | 37.4 s and 38.8-38.9 s | about 1.4 s per section |
| Exit About | 43.2 s | |
| Enter Contact | 48.4 s | |
| Exit Contact | 51.4 to 51.5 s | |
| Outro framing (doodle wall, doors open) | 53.7 s | |

### 7.2 Front of house (t = 1.0 s, camera square on to the facade)

| Element | x % | y % | Notes |
|---|---|---|---|
| Brick wall | 0-100 | 0-80 | fills the screen; ground/path below 80% |
| Plank shelf above the sign | 40-62 | 19-23 | wooden board with a ring hook |
| PORTFOLIO sign | 41-59 | 28-35 | hangs from the shelf on 2 short chains |
| Double door | 41.5-58 | 42-80 | 12 stickers, 6 per leaf, 2 columns x 3 rows |
| Tree (trunk + crown) | 0-35 | 0-88 | trunk centre at 17% x |
| Mouse swing | 25-29.5 | 62-71 | cable from a branch at 26% x |
| Cat | 33-38 | 64-80 | sitting, facing camera |
| Window | 65-78 | 42-60 | 2 x 2 panes, small waving figure inside |
| Flower box | 60-83 | 66-73 | plants poke out |
| Stone path | 39-62 at the top, wider at the bottom | 80-100 | |
| Hint chip | 37-63 | 88-95 | line 1 "EXPLORER", line 2 "Click a door to enter. Audio is currently [ ON]" |

Built: camera 7 m in front of the facade, looking at y 1.97 m (`Rig.tsx` front case), door 1.7 x 2.5 m.

### 7.3 Hallway hero (t = 5.6 s)

| Element | x % | y % |
|---|---|---|
| Name in outlined bubble letters | 28-73 | 44-61 |
| Cut-out photo | 45-60 | 38-100 (feet below the bottom edge) |
| Subtitle "‹ full stack developer ⁄›" | 37-67 | 68-72 (sits on the floor line) |
| Ceiling light strip | 41-58 | 26-28 |
| Doodles | star 24-26 / 22-25, dotted circle 66-70 / 30-37, small sparks around | |
| HUD tags | 85-99 (three 4.3%-wide tags, 0.5% gaps) | 1-8 |

Built: camera at z 3.7, name 8.3 m away, 5.6 x 1.4 m.

### 7.4 Door stop (t = 9.5 s, PROJECTS)

| Element | x % | y % |
|---|---|---|
| Door (painted, blueprint stickers) | 42.5-57.5 | 37-90 |
| Sign | 41-58 | 17-27 |
| Curved arrows | 33-38 and 61-67 | 49-57 |
| Wall frame | 77-83 | 41-55 |

Door is square on to the camera at 4.9 m (door height = 53% of the screen). The camera slides to the far side of the corridor and turns 90 degrees as it arrives (`hallPose` in `Rig.tsx`).

### 7.5 Projects room (t = 11.0 to 13.0 s)

| Element | x % | y % |
|---|---|---|
| Clouds (olive-grey, outlined) | across | 3-35 |
| Rope | 0-100 | 29-33 (slight sag) |
| Posters (7 visible) | 9% wide, centres 16.5% apart | 31-54 |
| Hovered poster | scales about 1.15x, lifts 2% and paints | |
| Skyline | 0-100 | 45-62 |
| Railing (balusters) | 0-100 | 63-86 |
| ART CRITIC chip | 41-58 | 89-97 |
| Back arrow tag | 0.5-4 | 1-7 |

### 7.6 Experience room (t = 22.0 and 24.0 s)

| Element | x % | y % |
|---|---|---|
| Floating objects | spread 15-95 | 0-100 |
| Selected TV | 10-52 | 29-73 |
| Vignette centre | 33 | 58 (dark edges, about 55% black at the corners) |
| Detail card | 58-88 (30% wide) | 18-81 |
| Card parts | kicker "PROJECT" at 22%, title 23-32%, date 37%, body 42-48%, OPEN LINK button 59-63%, X at 85/22 | |

### 7.7 About flight (t = 34.5 to 40.5 s)

| Moment | Element | x % | y % |
|---|---|---|---|
| 34.5 s | name, small | 38-60 | 30-33 |
| | role "(…developer)" | 45-58 | 34-36 |
| | portrait on cloud | 41-58 | 37-55 |
| | quote | 44-56 | 57-60 |
| | paper plane | 39-59 | 69-82 (stays here the whole flight) |
| 36.0 s | next title far away | 40-58 | 28-31 |
| 37.0 s | HIGHLIGHTS title | 36-68 | 9-15 |
| | CERTS / CODE / WINS cards | 30-43 / 44-58 / 58-71 | 30-48 / 23-41 / 35-53 |
| 38.6 s | JOURNEY title + subtitle | 39-63 | 21-29 |
| | left island (smaller) / right island (bigger) | 30-43 / 50-72 | 37-55 / 33-56 |
| 40.5 s | SKILLS subtitle | 34-68 | 2-6 |
| | balloons | 2-98 | 5-62 |

Sections rise toward the top as the camera reaches them, so they sit slightly above the flight line (built: sections 14 m apart, camera stops 10 m before each).

### 7.8 Contact room (t = 49.0 s)

| Element | x % | y % |
|---|---|---|
| Horizon | 0-100 | 49 |
| Lighthouse on rock | 23-33 | 28-48 |
| Paper boat | 61-72 | 49-53 |
| GITHUB sign (near) | 22-32 | 60-63 board |
| LINKEDIN sign (far) | 34-41 | 53-56 |
| MESSAGE sign (nearest, hovered: painted, 1.2x, tilted) | 44-55 | 65-68 |
| RESUME sign (far) | 58-65 | 55-57 |
| Jetty | 30-62 at the bottom | 82-100 |
| Clouds | across | 3-28 |

### 7.9 Outro (t = 53.7 s)

Doodle wall just inside the facade, camera 2.2 m from it: code "while(true){ explore(); }" at 46-62% x / 3-14% y; IDEA box 0-8 / 8-14 with a bulb; DEV box 0-9 / 24-36; BUG! burst 0-10 / 45-60; open door frame 18-80% x, top at 10% y; leaves stand open toward the camera; mug "FUEL" 87-93 / 30-38, crossed-out bug 94-99 / 29-37, git branch 93-97 / 41-45. Through the door: the hero far away (name 34-60% x at 48% y).

Generic interface words from the reel (EXPLORER, ART CRITIC, HIGHLIGHTS, JOURNEY, SKILLS, OPEN LINK, the outro doodles) are kept word for word. Only the other person's name, photo, project names, quote and personal details are replaced with Raja's.

---

## 8. Side-by-side checklist (desktop session)

Open the reel frame and the build at the same moment at 1440 x 900, then tick each line. A line passes when the element is within 2% of the measured box and the timing within 0.2 s.

Loader
- [ ] Crumpled cream paper, crack top to bottom near 50% x, dashed circle with "100%" at 50/50.
- [ ] Tear starts 0.3 s after 100%, halves gone by 0.8 s, jagged white torn edges.

Front
- [ ] Every row of 7.2 matches (sign, door, tree, mouse, cat, window, flower box, path, chip).
- [ ] Hover paints the door in 0.4 s (wood colour, stickers stay colour).
- [ ] Click: leaves open and the camera is through the door in 0.5 s; hero grows 16% -> 45% width in 1.3 s.

Hallway
- [ ] Hero rows of 7.3; HUD tags appear after the hero settles.
- [ ] Walking: floor hatch lines converge to the centre; fog whitens the far end.
- [ ] Each door stop matches 7.4 (square on, 53% height, sign above, two arrows).
- [ ] Door paints on hover; opening + flash takes about 1 s.

Projects
- [ ] Rows of 7.5; posters drift left by themselves; hovered poster lifts and paints.
- [ ] ART CRITIC chip paints every poster when ticked.

Experience
- [ ] Floating objects bob and turn slowly; TV click matches 7.6 and the 0.8 s timing; X / Esc / click outside closes in 0.2 s.

About
- [ ] Frames at 34.5 / 36 / 37 / 38.6 / 40.5 s match 7.7; the plane stays at 39-59% x / 69-82% y.
- [ ] Balloons paint and rise on hover.

Contact
- [ ] Rows of 7.8; hovered sign paints, grows 1.2x and tilts; clicks open GitHub, LinkedIn, email, resume.

Outro
- [ ] Scrolling back to the start (or "back to the start") lands on the 7.9 framing.

All
- [ ] Back arrow and browser back leave each room; deep links open the right room.
- [ ] 390 px phone: same order and look, bottom-sheet cards, nothing cut off.
