import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { certifications, experiences, profile, projects } from "@raja/shared";
import { store, useStore, type Room } from "./store";
import { DOORS, exitRoom, goTo, HINTS, openFront } from "./nav";
import { channels } from "./scenes/Experience";
import { LINKS } from "./scenes/Contact";
import { openBadge } from "./scenes/About";
import { sfx } from "./sound";

// ---------- loader: crumpled paper that tears along a crack ----------

const CRACK: [number, number][] = [[50, -2], [50.8, 3], [49.2, 7], [50.2, 11], [51.6, 14], [50.4, 19], [51, 23], [48.8, 27], [49.6, 31], [48.6, 35], [50.4, 39], [49.6, 44], [51, 48], [50.2, 53], [51.8, 57], [50.6, 62], [51.2, 66], [49, 71], [49.8, 75], [48.4, 79], [50, 84], [49.2, 88], [50.6, 93], [49.8, 97], [50.4, 102]];
const crackPts = CRACK.map(([x, y]) => `${x}% ${y}%`).join(", ");
const LEFT = `polygon(0% 0%, ${crackPts}, 0% 100%)`;
const RIGHT = `polygon(100% 0%, ${crackPts}, 100% 100%)`;
const crackPath = CRACK.map(([x, y], i) => `${i ? "L" : "M"}${x} ${y}`).join(" ");

export function Loader({ progress, done, onGone }: { progress: number; done: boolean; onGone: () => void }) {
  const [tear, setTear] = useState(false);
  useEffect(() => {
    if (!done) return;
    const a = setTimeout(() => { setTear(true); sfx("tear"); }, 300);
    const b = setTimeout(onGone, 850);
    return () => { clearTimeout(a); clearTimeout(b); };
  }, [done, onGone]);
  useEffect(() => { document.getElementById("boot")?.remove(); }, []);
  const pct = Math.round(progress * 100);
  const half = (side: "l" | "r") => (
    <div className={`sw-tear sw-tear-${side} ${tear ? "go" : ""}`} style={{ clipPath: side === "l" ? LEFT : RIGHT }}>
      <svg className="sw-crack" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
        <path d={crackPath} stroke="#d9d3c2" fill="none" vectorEffect="non-scaling-stroke" style={{ strokeWidth: tear ? 34 : 5 }} />
        <path d={crackPath} stroke="#fff" fill="none" vectorEffect="non-scaling-stroke" style={{ strokeWidth: tear ? 28 : 3 }} />
        <path d={crackPath} stroke="#2a2a2a" fill="none" vectorEffect="non-scaling-stroke" style={{ strokeWidth: tear ? 0 : 1.8 }} />
      </svg>
      <div className="sw-counter" aria-hidden>
        <svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="50" /></svg>
        <span>{pct}%</span>
      </div>
    </div>
  );
  return (
    <div className="sw-loader" role="progressbar" aria-label="Loading the sketchbook" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
      {half("l")}
      {half("r")}
    </div>
  );
}

// ---------- deckle-edged paper card ----------

function deckle(seed: number) {
  const pts: string[] = [];
  const n = 26;
  const wob = (i: number) => (Math.sin(i * 2.3 + seed) * 0.6 + Math.sin(i * 5.1 + seed * 2) * 0.4) * 1.1;
  for (let i = 0; i <= n; i++) pts.push(`${(i / n) * 100}% ${1.2 + wob(i)}%`);
  for (let i = 0; i <= n; i++) pts.push(`${98.6 + wob(i + 40) * 0.8}% ${(i / n) * 100}%`);
  for (let i = n; i >= 0; i--) pts.push(`${(i / n) * 100}% ${98.8 + wob(i + 80)}%`);
  for (let i = n; i >= 0; i--) pts.push(`${1.4 + wob(i + 120) * 0.8}% ${(i / n) * 100}%`);
  return `polygon(${pts.join(", ")})`;
}

/** Focus moves into an open card, Tab stays inside it, and focus returns to the opener on close. */
function useDialog(open: boolean) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    if (!open) return;
    const opener = document.activeElement as HTMLElement | null;
    ref.current?.focus({ preventScroll: true });
    return () => { if (opener?.isConnected) opener.focus({ preventScroll: true }); };
  }, [open]);
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key !== "Tab") return;
    const all = ref.current!.querySelectorAll<HTMLElement>("a, button");
    const edge = e.shiftKey ? all[0] : all[all.length - 1], at = document.activeElement;
    if (at === edge || (e.shiftKey && at === ref.current)) { e.preventDefault(); all[e.shiftKey ? all.length - 1 : 0].focus(); }
  };
  return { ref, onKeyDown, tabIndex: -1, role: "dialog", "aria-modal": true };
}

/** Click outside closes; the second half of a double click that opened the card does not. */
const outside = (close: () => void) => (e: { detail: number }) => { if (e.detail < 2) close(); };

function DetailCard() {
  const sel = useStore((s) => s.selected);
  const dialog = useDialog(!!sel);
  const clip = useMemo(() => deckle(3), []);
  if (!sel) return null;
  let kicker = "", title = "", meta = "", body = "", points: string[] = [], chips: string[] = [], href = "";
  if (sel.kind === "project") {
    const p = projects[sel.index];
    kicker = "Project"; title = p.name; meta = `${p.year} · ${p.kicker}`; body = p.summary; points = p.points.slice(0, 3); chips = p.stack; href = p.href;
  } else if (sel.kind === "badge") {
    kicker = "Highlights";
    if (sel.index === 0) { title = "Certifications"; meta = `${certifications.length} certifications`; points = certifications.map((c) => `${c.name} · ${c.issuer}`); }
    else { title = "Public APIs"; meta = `${experiences[0].role} · ${experiences[0].company}`; points = experiences[0].points.filter((t) => t.includes("REST APIs")).map((t) => `${t.split("; ")[0]}.`); }
  } else if (sel.index < experiences.length) {
    const e = experiences[sel.index];
    kicker = "Experience"; title = e.company; meta = `${e.role} · ${e.period} · ${e.place}`; points = e.points.slice(0, 2).map((t) => t.split(". ")[0].replace(/\.$/, "") + ".");
  } else {
    const p = projects[3];
    kicker = p.kicker; title = p.name; meta = p.year; body = p.summary; points = p.points.slice(0, 3); href = p.href;
  }
  return (
    <div className="sw-card-wrap" onClick={outside(() => store.set({ selected: null }))}>
      <article {...dialog} className={`sw-card sw-detail ${sel.kind}`} style={{ clipPath: clip }} onClick={(e) => e.stopPropagation()} aria-label={title}>
        <button className="sw-x" aria-label="Close" onClick={() => store.set({ selected: null })}>×</button>
        <p className="sw-kicker">{kicker}</p>
        <h2>{title}</h2>
        <p className="sw-meta">{meta}</p>
        {body && <p className="sw-body">{body}</p>}
        <ul>{points.map((t, i) => <li key={i}>{t}</li>)}</ul>
        {chips.length > 0 && <div className="sw-chips">{chips.map((c) => <span key={c}>{c}</span>)}</div>}
        {href && <a className="sw-open" href={href} target="_blank" rel="noopener noreferrer" aria-label={`Open link: ${title} (opens in a new tab)`}>Open link ↗</a>}
      </article>
    </div>
  );
}

// ---------- HUD ----------

const icon = {
  menu: <path d="M5 7h14M5 12h14M5 17h14" />,
  sound: <><path d="M4 10v4h3l5 4V6L7 10z" /><path d="M16 9c1.5 1.5 1.5 4.5 0 6" /></>,
  mute: <><path d="M4 10v4h3l5 4V6L7 10z" /><path d="M16 9l5 6M21 9l-5 6" /></>,
  trophy: <><path d="M8 4h8v5a4 4 0 01-8 0z" /><path d="M8 6H5a3 3 0 003 4M16 6h3a3 3 0 01-3 4M12 13v4M8 20h8" /></>,
  back: <path d="M15 5l-7 7 7 7" />,
};
const Ico = ({ d }: { d: React.ReactNode }) => <svg viewBox="0 0 24 24" aria-hidden>{d}</svg>;

const NAMES: Record<Room, string> = { projects: "Projects", experience: "Experience", about: "About", contact: "Contact" };

export function Hud({ onClassic }: { onClassic: () => void }) {
  const s = useStore((x) => x);
  const dialog = useDialog(s.menu);
  const here = (z: string) => (s.zone === z ? "·  you are here" : "");
  const inRoom = s.zone !== "front" && s.zone !== "hall";
  return (
    <>
      <div className={`sw-flash ${s.flash ? "on" : ""}`} aria-hidden />
      <div className={`sw-vignette ${s.selected?.kind === "job" ? "on" : ""}`} aria-hidden />
      <div className={`sw-hud ${s.zone === "front" ? "off" : ""}`}>
        <button className="sw-tag" aria-label="Menu" aria-expanded={s.menu} onClick={() => { sfx("click"); store.set({ menu: !s.menu }); }}><Ico d={icon.menu} /></button>
        <button className="sw-tag" aria-label={s.muted ? "Turn sound on" : "Turn sound off"} onClick={() => store.set({ muted: !s.muted })}><Ico d={s.muted ? icon.mute : icon.sound} /></button>
        <button className="sw-tag" aria-label={`Rooms visited: ${s.visited.length} of 4`} onClick={() => store.set({ menu: true })}>
          <Ico d={icon.trophy} />
          <em className={s.visited.length === 4 ? "all" : ""}>{s.visited.length}/4</em>
        </button>
      </div>
      {inRoom && (
        <button className="sw-tag sw-back" aria-label="Back to the hallway" onClick={() => exitRoom()}><Ico d={icon.back} /></button>
      )}
      {s.ready && !s.selected && (
        <div className="sw-hint" aria-live="polite">
          {s.zone === "projects" ? (
            <label><input type="checkbox" checked={s.inspect} onChange={(e) => store.set({ inspect: e.target.checked })} /> <b>ART CRITIC</b> <span>{HINTS.projects}</span></label>
          ) : (
            <><b>{s.zone === "front" || s.zone === "hall" ? "EXPLORER" : NAMES[s.zone as Room].toUpperCase()}</b> <span>{s.hint}{s.zone === "front" ? ` Audio is currently [ ${s.muted ? "OFF" : "ON"} ]` : ""}</span></>
          )}
        </div>
      )}
      {s.menu && (
        <div className="sw-card-wrap" onClick={outside(() => store.set({ menu: false }))}>
          <nav {...dialog} className="sw-card sw-menu" style={{ clipPath: deckle(9) }} onClick={(e) => e.stopPropagation()} aria-label="Menu">
            <button className="sw-x" aria-label="Close menu" onClick={() => store.set({ menu: false })}>×</button>
            <p className="sw-kicker">Raja Sudarsan · sketchbook</p>
            <h2>Where to?</h2>
            <ul className="sw-rooms">
              <li><button aria-current={s.zone === "hall" ? "page" : undefined} onClick={() => { store.set({ menu: false }); if (s.zone === "front") openFront(); else goTo("hall"); }}>Hallway {here("hall")}</button></li>
              {DOORS.map((d) => (
                <li key={d.room}><button aria-current={s.zone === d.room ? "page" : undefined} onClick={() => { store.set({ menu: false }); goTo(d.room); }}>{NAMES[d.room]} {s.visited.includes(d.room) && <span role="img" aria-label="visited">✓</span>} {here(d.room)}</button></li>
              ))}
            </ul>
            <div className="sw-chips">
              <a href={profile.resume} download>Resume (PDF)</a>
              <a href={`mailto:${profile.email}`}>Email</a>
              <button onClick={onClassic}>Text version</button>
            </div>
          </nav>
        </div>
      )}
      <DetailCard />
      <A11yNav onClassic={onClassic} />
    </>
  );
}

/** Keyboard and screen-reader route through the 3D world. */
function A11yNav({ onClassic }: { onClassic: () => void }) {
  const zone = useStore((s) => s.zone);
  return (
    <nav className="sw-sr" aria-label="Sketchbook controls">
      {zone === "front" && <button onClick={() => openFront()}>Open the front door</button>}
      {zone === "front" && <button onClick={onClassic}>Read the text version</button>}
      {zone === "hall" && DOORS.map((d) => <button key={d.room} onClick={() => goTo(d.room)}>Open the {NAMES[d.room]} door</button>)}
      {zone === "projects" && projects.map((p, i) => <button key={p.name} onClick={() => store.set({ selected: { kind: "project", index: i } })}>Inspect {p.name}</button>)}
      {zone === "experience" && channels.map((c, i) => <button key={c.title} onClick={() => store.set({ selected: { kind: "job", index: i } })}>Tune in to {c.title}</button>)}
      {zone === "about" && <button onClick={() => openBadge(0)}>View certifications</button>}
      {zone === "about" && <button onClick={() => openBadge(1)}>View the code projects</button>}
      {zone === "about" && <button onClick={() => openBadge(2)}>View public APIs</button>}
      {zone === "contact" && LINKS.map((l) => <a key={l.label} href={l.href} target={l.href.startsWith("mailto") ? undefined : "_blank"} aria-label={l.href.startsWith("mailto") ? undefined : `${l.label} (opens in a new tab)`} rel="noopener noreferrer">{l.label}</a>)}
    </nav>
  );
}
