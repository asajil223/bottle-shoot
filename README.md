# Bottle Shoot

A high-craft, clean-room HTML5 Canvas arcade bottle-shooting game with 12 3D-rendered weapons, continuous 360° rotation physics, a 6-tier escalating difficulty system, and retention progression features.

## Features

- **Smooth 360° Gun Rotation & Recoil:** True continuous rotation around each firearm's center with physical kickback and muzzle-aligned aiming.
- **12 Unlockable 3D Firearms (`assets/guns/`):** Transparent RGBA 3D weapon models from the Silver Revolver (`0` coins, `6` ammo) up to the Golden Sovereign (`5,500` coins, `12` ammo — **10x prestige pricing** so unlocks feel earned), with alpha-masked locked silhouettes in the 3D Arsenal.
- **Hardcore Precision Balance (v4):**
  - Tightened collision hitboxes (`hitRadiusBonus: 3`, bottle radius `28`, boss radius `46`) so shots must actually land.
  - Solvable but tight ammo budgets (no more 10-miss safety nets on early stages; `0` spare bullets on Hell non-boss waves!).
  - **Gun Spin Reversal on Fire (`SPIN ⇄`)** from Stage 8+ (every shot flips gun rotation CW ↔ CCW).
  - **Miss Penalty Speed Surge** from Stage 4+ (missing triggers a `1.3s` panic `+45%` orbit surge!).
  - **Enraged Bosses** (dropping to `≤ 50% HP` triggers glowing crimson aura + `+32%` speed boost!).
- **6-Tier Escalating Challenge System (Infinite Progression):**
  - **WARMUP (1–2):** Brisk `310–331 px/s`, `1.18–1.23x` gun spin, 2+ bottles, Red trap intro on Stage 2.
  - **RISING (3–6):** Stage 3 Armored Can (`3 HP` + Speed Pulse), Stage 4 Shielded `2-HP` bottles + `2-LANE` Red trap, Stage 5 Auto-Flip track (`4.5s`), Stage 6 Boss `MEGA` (`5 HP`) + `20s` timer.
  - **SHARP (7–12):** `428–498 px/s`, **Gun Spin Reversal on Fire** (`Stage 8+`), Phase-Ghost bottles (`Stage 10+`), `16s` stage timers, Boss `TURBO` (`6 HP`).
  - **DANGER (13–20):** `512–589 px/s`, `3.2s` auto-flip, `15s` timers, Armored Gauntlets, Boss `NITRO` (`8 HP`).
  - **NIGHTMARE (21–30):** `600–681 px/s`, `1.80–2.02x` gun spin, `12–18s` timers, Twin Bosses, Hell Crossfire.
  - **HELL (31+):** Unbounded **`695 → 880 px/s`**, **`2.04–2.55x` gun spin**, `2.0s` auto-flip, `0` spare bullets on non-boss waves, up to `16 HP` enraged bosses, extra counter-orbiting red traps, and **`2.5x`** coin/XP multipliers.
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
