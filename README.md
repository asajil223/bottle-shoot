# Bottle Shoot

A high-craft, clean-room HTML5 Canvas arcade bottle-shooting game with 12 3D-rendered weapons, continuous 360° rotation physics, a 6-tier escalating difficulty system, and retention progression features.

## Features

- **Smooth 360° Gun Rotation & Barrel-Aligned Aiming:** True continuous rotation around each firearm's center with snappy recoil kickback (`< 0.5s` settle) and barrel-aligned bullet spawn matching the Laser Sight and muzzle flash.
- **12 Unlockable 3D Firearms (`assets/guns/`):** Transparent RGBA 3D weapon models from the Silver Revolver (`0` coins, `6` ammo) up to the Golden Sovereign (`5,500` coins, `12` ammo, fast `0.10s` cooldown), with alpha-masked locked silhouettes in the 3D Arsenal.
- **Hardcore Precision Balance (v4):**
  - Tightened collision hitboxes (`hitRadiusBonus: 3`, bottle radius `28`, boss radius `46`) so shots must actually land.
  - Solvable but tight ammo budgets (no more 10-miss safety nets on early stages; `0` spare bullets on Hell non-boss waves!).
  - **Gun Spin Reversal on Fire (`SPIN ⇄`)** from Stage 8+ (every shot flips gun rotation CW ↔ CCW).
  - **Miss Penalty Speed Surge** from Stage 4+ (missing triggers a `1.3s` panic `+45%` orbit surge with crimson track glow!).
  - **Enraged Bosses** (dropping to `≤ 50% HP` triggers glowing crimson aura + `+32%` speed boost!).
- **6-Tier Escalating Challenge System (Infinite Progression — No Classic Per-Stage Countdown):**
  - **WARMUP (1–2):** Brisk `310–331 px/s`, `1.18–1.23x` gun spin, 2+ bottles, Red trap intro on Stage 2.
  - **RISING (3–6):** Stage 3 Armored Can (`3 HP` + Speed Pulse + Reverse intro), Stage 4 Shielded `2-HP` bottles, Stage 5 Auto-Flip track (`4.5s`), Stage 6 Boss `MEGA` (`5 HP`).
  - **SHARP (7–12):** `428–498 px/s`, **Gun Spin Reversal on Fire** (`Stage 8+`), Phase-Ghost bottles (`Stage 10+`), Boss `TURBO` (`6 HP`).
  - **DANGER (13–20):** `512–589 px/s`, `3.2s` auto-flip, Armored Gauntlets, Boss `NITRO` (`8 HP`).
  - **NIGHTMARE (21–30):** `600–681 px/s`, `1.80–2.02x` gun spin, Twin Bosses, Hell Crossfire.
  - **HELL (31+):** Unbounded **`695 → 880 px/s`**, **`2.04–2.55x` gun spin**, `2.0s` auto-flip, `0` spare bullets on non-boss waves, up to `16 HP` enraged bosses, extra widest-gap counter-orbiting red traps, and **`2.5x`** XP multipliers.
- **Retention, Ads & Economy:**
  - 7-Day Daily Bonus Streak (resets on missed days; local midnight reset)
  - Daily Free Lucky Spin Wheel (1 free/day, extra via Rewarded Ad)
  - Daily Quests / Missions + Inventory Collection dock
  - Player XP & Rank Progression (`Rookie` → `Legend`)
  - Coin Store with Rewarded Video Ads (`+150` coins, cooldown + daily limit) & `2X COINS` post-run claim (persisted safely across reload!)
  - Escalating combo rewards: `2x=+5`, `3x=+10`, `4x=+20`, `5x=+40`, `6x+=+50` coins
  - Tactical Boosters: `+2 Bullets` (token → 2 coin buys/stage → Ad), `Laser Sight` (exact barrel-aligned), and `Slow-Mo Focus`
  - Second-Chance Ad Revive (`+3` bullets; 1 ad normally, 2 ads at Score ≥ 25 or Stage ≥ 50)
  - Streak status badges (`ON FIRE!` / `FEVER MAX!`)
- **Synthesized Web Audio API SFX:** Pitch-escalating glass shatters, coin chimes, gunfire variations, level-up fanfares, and wheel ticks (auto-pauses background music when paused or tab hidden).
- **Dual Modes:** Classic (infinite escalating stages, no countdown timer) and Battle `59s` blitz (both earn run coins & support `2X COINS`).

## Controls

- **Click / Tap / Space / Enter:** Shoot (or Restart safely on Game Over)
- **P / Esc:** Pause / Resume (or cancel/close open modals & ad preview)
- **M:** Toggle Sound
- **Arrow Left / Right:** Browse guns in the 3D Arsenal

## Run Locally

No build step required (native ES modules):

```bash
python3 -m http.server 8765
```

Then open `http://127.0.0.1:8765/`.

## Run Unit Tests

```bash
node --test tests/engine.test.mjs
```

35 tests cover track geometry, continuous 360° rotation, barrel-aligned bullet muzzle offsets, 6-tier escalating difficulty, solvable ammo guarantees across Stages `1–60`, armored 2-HP bottles, auto-flip track reversals, ghost oscillation, boosters, spin wheel, daily rewards & streak reset, missions, revive + cumulative `2X` run coins, Hell `extraRed` widest-gap spawning, Battle run coins, and `localStorage` persistence with `pendingRunCoins` recovery.

## Project Structure

- `index.html` — Layout, HUD, 3D Arsenal, Inventory, Coin Store, and retention modals
- `styles.css` — Responsive arcade UI styling, safe-area support & GPU-composited animations
- `src/data.js` — Gun roster, wave templates, 6-tier curve, rewards, and track math
- `src/engine.js` — Deterministic headless simulation engine
- `src/sprites.js` — 3D PNG gun renderer, silhouettes, bottles, bosses, and track themes
- `src/renderer.js` — High-DPI Canvas 2D renderer, laser sight, particles, and confetti
- `src/audio.js` — Procedural Web Audio API sound engine
- `src/storage.js` — Versioned `localStorage` persistence (`v2` schema with `v1` migration & `pendingRunCoins` recovery)
- `src/main.js` — DOM controller, rAF loop, and modal wiring
- `assets/guns/` — 12 transparent 3D gun PNGs + pivot/muzzle `meta.json`
- `tests/engine.test.mjs` — Node built-in test runner suite
