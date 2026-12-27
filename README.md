# Bottle Shoot

A high-craft, clean-room HTML5 Canvas arcade bottle-shooting game with 12 3D-rendered weapons, continuous 360° rotation physics, a 6-tier escalating difficulty system, and retention progression features.

## Features

- **Smooth 360° Gun Rotation & Recoil:** True continuous rotation around each firearm's center with physical kickback and muzzle-aligned aiming.
- **12 Unlockable 3D Firearms (`assets/guns/`):** Transparent RGBA 3D weapon models from the Silver Revolver (`6` ammo) up to the Golden Sovereign (`12` ammo), with alpha-masked locked silhouettes in the 3D Arsenal.
- **6-Tier Escalating Challenge System (Infinite Progression):**
  - **WARMUP (1–2):** Classic targets, Gold Bonus Bottles (`+12` coins, `+3` score), Ammo Bonus Bottles (`+2` bullets), Red trap intro.
  - **RISING (3–6):** Early Multi-Hit Armored Can (`Stage 3`), Reverse Orbit (`Stage 5`), Boss `MEGA` (`Stage 6`).
  - **SHARP (7–12):** Smaller targets, Speed Pulse surges, multiple red traps, Boss `TURBO`.
  - **DANGER (13–20):** Shielded `2-HP` glass bottles with fracture cracks, opposite-lane (`2-LANE`) red traps, Boss `NITRO`.
  - **NIGHTMARE (21–30):** Auto-flipping track (`CW ↔ CCW`), Phase-Ghost shimmering bottles, per-stage countdown timers, Twin Bosses.
  - **HELL (31+):** Unbounded speed/rotation scaling, up to `16 HP` bosses, extra counter-orbiting red traps, and `2.5x` coin/XP multipliers.
- **Retention & Economy:**
  - 7-Day Daily Bonus Streak
  - Daily Free Lucky Spin Wheel
  - Daily Quests / Missions
  - Player XP & Rank Progression (`Rookie` → `Legend`)
  - Tactical Boosters: `+2 Bullets`, `Laser Sight` (barrel-aligned), and `Slow-Mo Focus`
  - Second-Chance Revive (`+3` bullets, `+6s` mercy time on timed Classic stages)
  - Fire Fever streak multipliers (`2x` / `3x`)
- **Synthesized Web Audio API SFX:** Pitch-escalating glass shatters, coin chimes, gunfire variations, level-up fanfares, and wheel ticks.
- **Dual Modes:** Classic (infinite escalating stages) and Battle `59s` blitz.

## Controls

- **Click / Tap / Space / Enter:** Shoot
- **P / Esc:** Pause / Resume
- **M:** Toggle Sound
- **Arrow Left / Right:** Browse guns in the 3D Arsenal

## Run Locally

No build step required (native ES modules):

```bash
python -m http.server 8765
```

Then open `http://127.0.0.1:8765/`.

## Run Unit Tests

```bash
node --test tests/engine.test.mjs
```

19 tests cover track geometry, continuous 360° rotation, 6-tier escalating difficulty, solvable ammo guarantees across Stages `1–60`, armored 2-HP bottles, auto-flip track reversals, ghost oscillation, stage timers, boosters, spin wheel, daily rewards, missions, revive, and `localStorage` persistence.

## Project Structure

- `index.html` — Layout, HUD, 3D Arsenal, and retention modals
- `styles.css` — Responsive arcade UI styling & animations
- `src/data.js` — Gun roster, wave templates, 6-tier curve, rewards, and track math
- `src/engine.js` — Deterministic headless simulation engine
- `src/sprites.js` — 3D PNG gun renderer, silhouettes, bottles, bosses, and track themes
- `src/renderer.js` — High-DPI Canvas 2D renderer, laser sight, particles, and confetti
- `src/audio.js` — Procedural Web Audio API sound engine
- `src/storage.js` — Versioned `localStorage` persistence (`v2` schema with `v1` migration)
- `src/main.js` — DOM controller, rAF loop, and modal wiring
- `assets/guns/` — 12 transparent 3D gun PNGs + pivot/muzzle `meta.json`
- `tests/engine.test.mjs` — Node built-in test runner suite
