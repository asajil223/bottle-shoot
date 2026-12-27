// Upgraded constants, 12 3D-gun definitions, multi-hit target waves, XP ranks,
// daily login calendar, spin wheel prizes, missions, boosters, and achievements.

export const LOGICAL_WIDTH = 640;
export const LOGICAL_HEIGHT = 1136;

export const GUN_CENTER = Object.freeze({ x: 320, y: 568 });

// Exact rounded-rect rail track bounds extracted from Construct 2 data.js (enemyMove2)
export const TRACK = Object.freeze({
  left: 101,
  right: 540,
  top: 199,
  bottom: 922,
  cornerRadius: 42,
});

const STRAIGHT_TOP = TRACK.right - TRACK.left - 2 * TRACK.cornerRadius;
const STRAIGHT_SIDE = TRACK.bottom - TRACK.top - 2 * TRACK.cornerRadius;
const CORNER_ARC = (Math.PI / 2) * TRACK.cornerRadius;

export const TRACK_PERIMETER = 2 * STRAIGHT_TOP + 2 * STRAIGHT_SIDE + 4 * CORNER_ARC;

export const BULLET_CONFIG = Object.freeze({
  speed: 4000,
  accel: 5000,
  length: 92,
  width: 22,
  muzzleOffset: 68,
  hitRadiusBonus: 15,
});

// Complete 12-gun roster matching original Construct 2 prices, ammo (6..12), rotation, recoil & sounds
export const GUNS = Object.freeze([
  { id: 0, name: 'Silver Revolver', slug: 'gun_0', style: 'revolver', price: 0, ammo: 6, baseRotSpeed: -148, recoilSpeed: -920, decelStep1: 26, cooldown: 0.28, sound: 'normal-gunshot', bulletColor: '#ff7b24', accent: '#dce4ee', secondary: '#262b33' },
  { id: 1, name: 'Snub Peacemaker', slug: 'gun_1', style: 'snub', price: 50, ammo: 7, baseRotSpeed: -120, recoilSpeed: -650, decelStep1: 25, cooldown: 0.26, sound: 'normal-gunshot', bulletColor: '#ff9500', accent: '#e6c27a', secondary: '#5b3924' },
  { id: 2, name: 'Scout Pistol', slug: 'gun_2', style: 'pistol', price: 100, ammo: 7, baseRotSpeed: -102, recoilSpeed: -550, decelStep1: 25, cooldown: 0.10, sound: 'small-gun', bulletColor: '#2cd4ff', accent: '#7890a8', secondary: '#202630' },
  { id: 3, name: 'Tactical Semi', slug: 'gun_3', style: 'tactical', price: 150, ammo: 8, baseRotSpeed: -102, recoilSpeed: -550, decelStep1: 25, cooldown: 0.10, sound: 'small-gun', bulletColor: '#ffb703', accent: '#3e4c59', secondary: '#1c242b' },
  { id: 4, name: 'Viper Rail', slug: 'gun_4', style: 'viper', price: 200, ammo: 8, baseRotSpeed: -125, recoilSpeed: -550, decelStep1: 25, cooldown: 0.10, sound: 'normal-gunshot', bulletColor: '#59e07b', accent: '#59c97b', secondary: '#1f2c24' },
  { id: 5, name: 'Desert Magnum', slug: 'gun_5', style: 'magnum', price: 250, ammo: 9, baseRotSpeed: -125, recoilSpeed: -650, decelStep1: 25, cooldown: 0.10, sound: 'short-gun-main', bulletColor: '#ff6b1a', accent: '#f0b86e', secondary: '#3c2a1d' },
  { id: 6, name: 'Cobalt Repeater', slug: 'gun_6', style: 'repeater', price: 300, ammo: 9, baseRotSpeed: -125, recoilSpeed: -750, decelStep1: 25, cooldown: 0.10, sound: 'short-gun-main', bulletColor: '#48cae4', accent: '#3a86ff', secondary: '#1b2845' },
  { id: 7, name: 'Crimson Burst', slug: 'gun_7', style: 'smg', price: 350, ammo: 10, baseRotSpeed: -125, recoilSpeed: -550, decelStep1: 25, cooldown: 0.06, sound: 'small-gun', bulletColor: '#ff4d6d', accent: '#e63946', secondary: '#2b1c20' },
  { id: 8, name: 'Phantom Compact', slug: 'gun_8', style: 'compact', price: 400, ammo: 10, baseRotSpeed: -125, recoilSpeed: -550, decelStep1: 25, cooldown: 0.06, sound: 'small-gun', bulletColor: '#b8f04e', accent: '#90a4ae', secondary: '#1e272e' },
  { id: 9, name: 'Outlaw Longbarrel', slug: 'gun_9', style: 'longbarrel', price: 450, ammo: 11, baseRotSpeed: -125, recoilSpeed: -650, decelStep1: 25, cooldown: 0.06, sound: 'normal-gunshot', bulletColor: '#ffd166', accent: '#cbd5e1', secondary: '#6b3e26' },
  { id: 10, name: 'Ironclad Carbine', slug: 'gun_10', style: 'carbine', price: 500, ammo: 12, baseRotSpeed: -125, recoilSpeed: -500, decelStep1: 20, cooldown: 0.24, sound: 'short-gun-main', bulletColor: '#ff9f1c', accent: '#546e7a', secondary: '#263238' },
  { id: 11, name: 'Golden Sovereign', slug: 'gun_11', style: 'golden', price: 550, ammo: 12, baseRotSpeed: -125, recoilSpeed: -550, decelStep1: 25, cooldown: 0.22, sound: 'short-gun-main', bulletColor: '#ffe047', accent: '#ffd13b', secondary: '#3a2b10' },
]);

export const THEMES = Object.freeze([
  {
    id: 0, name: 'Alpine Ice', skyTop: '#0288d1', skyMid: '#4fc3f7', skyBottom: '#c9f5b8',
    treeColor: '#0e586e', hillBack: '#7fd6ff', hillFront: '#e6f9ff', iceTop: '#4ed1fa',
    iceBand: '#1099d6', iceDeep: '#0a71a8', trackOuter: '#7a5c18', trackMid: '#f6d86b',
    trackHighlight: '#fff6c2', cloudColor: 'rgba(255,255,255,0.72)', particleType: 'snow',
    rayColor: 'rgba(255,255,255,0.12)', nightGlow: false,
  },
  {
    id: 1, name: 'Desert Dusk', skyTop: '#2c3e73', skyMid: '#e06d53', skyBottom: '#ffd17a',
    treeColor: '#5c2d35', hillBack: '#c85a48', hillFront: '#f2a16b', iceTop: '#c47240',
    iceBand: '#964b2c', iceDeep: '#6b3220', trackOuter: '#4a2e19', trackMid: '#f5cb5c',
    trackHighlight: '#fff2b8', cloudColor: 'rgba(255,220,185,0.52)', particleType: 'dust',
    rayColor: 'rgba(255,230,170,0.11)', nightGlow: false,
  },
  {
    id: 2, name: 'Midnight Frost', skyTop: '#061529', skyMid: '#0d3659', skyBottom: '#1c7c7d',
    treeColor: '#081c29', hillBack: '#124159', hillFront: '#1b647d', iceTop: '#31d2d6',
    iceBand: '#127b94', iceDeep: '#0a435c', trackOuter: '#1c3e4d', trackMid: '#7ef9ff',
    trackHighlight: '#e8ffff', cloudColor: 'rgba(130,220,235,0.18)', particleType: 'star',
    rayColor: 'rgba(126,249,255,0.09)', nightGlow: true,
  },
]);

export const BOTTLE_VARIANTS = Object.freeze([
  { id: 'lime', glass: '#50b81c', dark: '#29720b', highlight: '#b8f362', labelBg: '#e9f63e', labelLine1: 'CITRUS', labelLine2: 'SPARK', cap: '#1e4a0c' },
  { id: 'ocean', glass: '#1a9be8', dark: '#0b5c9e', highlight: '#89e3ff', labelBg: '#fff3d1', labelLine1: 'FROST', labelLine2: 'WAVE', cap: '#0d4172' },
  { id: 'amber', glass: '#e08b18', dark: '#8d4c05', highlight: '#ffe078', labelBg: '#fff2e0', labelLine1: 'GOLD', labelLine2: 'TONIC', cap: '#693405' },
]);

export const RED_BOTTLE_STYLE = Object.freeze({
  glass: '#e02424', dark: '#7f0e0e', highlight: '#ff8a8a', labelBg: '#1c1214', cap: '#4f0707',
});

export const GOLD_BOTTLE_STYLE = Object.freeze({
  glass: '#f5b700', dark: '#8a5a00', highlight: '#fff3a1', labelBg: '#3a2200', cap: '#ffe047',
});

export const AMMO_BOTTLE_STYLE = Object.freeze({
  glass: '#00c4b4', dark: '#00615d', highlight: '#8afff5', labelBg: '#0c2b33', cap: '#00f5d4',
});

export const BOSS_CAN_STYLES = Object.freeze([
  { primary: '#ff7b24', dark: '#a83c05', accent: '#ffe169', band: '#202630', label: 'MEGA' },
  { primary: '#2d9bf0', dark: '#0e4c85', accent: '#a8f0ff', band: '#152236', label: 'TURBO' },
  { primary: '#e63946', dark: '#7a0f18', accent: '#ffd6a5', band: '#261419', label: 'NITRO' },
  { primary: '#7c4dff', dark: '#3c1e99', accent: '#d8c4ff', band: '#1d1433', label: 'HYPER' },
  { primary: '#00bfa5', dark: '#006154', accent: '#b3fff3', band: '#102926', label: 'ULTRA' },
  { primary: '#f5b700', dark: '#8f6200', accent: '#fff4a8', band: '#29200a', label: 'APEX' },
  { primary: '#ff4d8d', dark: '#8a1444', accent: '#ffc4db', band: '#2b1220', label: 'TITAN' },
]);

export const DAILY_REWARDS = Object.freeze([
  { day: 1, coins: 25, label: '25' },
  { day: 2, coins: 40, label: '40' },
  { day: 3, coins: 60, label: '60' },
  { day: 4, coins: 85, label: '85' },
  { day: 5, coins: 120, label: '120' },
  { day: 6, coins: 160, label: '160' },
  { day: 7, coins: 250, bonusToken: 'ammo', label: '250 + AMMO' },
]);

export const SPIN_PRIZES = Object.freeze([
  { id: 'c20', label: '+20', type: 'coins', value: 20, color: '#3b82f6' },
  { id: 'ammo1', label: '+2 SHOT', type: 'token', token: 'ammo', value: 1, color: '#10b981' },
  { id: 'c50', label: '+50', type: 'coins', value: 50, color: '#f59e0b' },
  { id: 'laser1', label: 'LASER', type: 'token', token: 'laser', value: 1, color: '#ef4444' },
  { id: 'c100', label: '+100', type: 'coins', value: 100, color: '#8b5cf6' },
  { id: 'slow1', label: 'SLOW-MO', type: 'token', token: 'slowmo', value: 1, color: '#06b6d4' },
  { id: 'c35', label: '+35', type: 'coins', value: 35, color: '#22c55e' },
  { id: 'jackpot', label: 'JACKPOT +150', type: 'coins', value: 150, color: '#eab308' },
]);

export const SPIN_COST = 35;

export const BOOSTERS = Object.freeze({
  ammo: { id: 'ammo', name: '+2 Bullets', price: 30, desc: 'Instant extra rounds mid-stage' },
  laser: { id: 'laser', name: 'Laser Sight', price: 40, desc: 'Full precision aim beam for stage' },
  slowmo: { id: 'slowmo', name: 'Slow-Mo', price: 50, desc: 'Slow motion focus for 8s' },
});

export const REVIVE_COST = 45;

export const PLAYER_RANKS = Object.freeze([
  { minLevel: 1, title: 'Rookie' },
  { minLevel: 3, title: 'Sharpshooter' },
  { minLevel: 6, title: 'Gunslinger' },
  { minLevel: 10, title: 'Deadeye' },
  { minLevel: 15, title: 'Outlaw Ace' },
  { minLevel: 22, title: 'Legend' },
]);

export function xpForLevel(level) {
  return Math.round(45 + (level - 1) * 35);
}

export function getRankTitle(level) {
  let title = PLAYER_RANKS[0].title;
  for (const r of PLAYER_RANKS) {
    if (level >= r.minLevel) title = r.title;
  }
  return title;
}

export const MISSION_TEMPLATES = Object.freeze([
  { id: 'm_bottles', label: 'Shatter 12 bottles', metric: 'bottles', target: 12, reward: 40 },
  { id: 'm_stage', label: 'Reach Stage 5', metric: 'bestStage', target: 5, reward: 55 },
  { id: 'm_streak', label: 'Hit a 4x combo streak', metric: 'bestStreak', target: 4, reward: 45 },
  { id: 'm_boss', label: 'Crack a multi-hit target', metric: 'bossKills', target: 1, reward: 60 },
]);

export const ACHIEVEMENTS = Object.freeze([
  { id: 'first_shot', name: 'First Crack', desc: 'Shatter your first bottle', reward: 20 },
  { id: 'boss_slayer', name: 'Can Crusher', desc: 'Destroy a multi-hit armored target', reward: 50 },
  { id: 'fever_5', name: 'Hot Barrel', desc: 'Reach a 5x Fever streak', reward: 45 },
  { id: 'stage_10', name: 'Stage 10 Hero', desc: 'Reach Stage 10', reward: 80 },
  { id: 'collector_3', name: 'Armory Starter', desc: 'Own 3 firearms', reward: 60 },
  { id: 'gold_hunter', name: 'Gold Rush', desc: 'Hit a Golden Bonus Bottle', reward: 40 },
]);

export const DIFFICULTY_TIERS = Object.freeze([
  { id: 'warmup', name: 'WARMUP', minStage: 1, mult: 1.0, color: '#87e61a', bg: 'rgba(24, 92, 32, 0.85)' },
  { id: 'rising', name: 'RISING', minStage: 3, mult: 1.2, color: '#38bdf8', bg: 'rgba(12, 74, 110, 0.88)' },
  { id: 'sharp', name: 'SHARP', minStage: 7, mult: 1.4, color: '#facc15', bg: 'rgba(113, 63, 18, 0.88)' },
  { id: 'danger', name: 'DANGER', minStage: 13, mult: 1.7, color: '#fb923c', bg: 'rgba(124, 45, 18, 0.90)' },
  { id: 'nightmare', name: 'NIGHTMARE', minStage: 21, mult: 2.0, color: '#f43f5e', bg: 'rgba(110, 18, 42, 0.92)' },
  { id: 'hell', name: 'HELL', minStage: 31, mult: 2.5, color: '#e879f9', bg: 'rgba(74, 14, 92, 0.94)' },
]);

export function getDifficultyTier(stage) {
  let tier = DIFFICULTY_TIERS[0];
  for (const t of DIFFICULTY_TIERS) {
    if (stage >= t.minStage) tier = t;
  }
  return tier;
}

export function computeSolvableAmmo(gunAmmo, totalHpNeeded, ammoBuffer = 2) {
  return Math.max(gunAmmo, totalHpNeeded + ammoBuffer);
}

export const WAVE_TEMPLATES = Object.freeze({
  enemy11: { targets: [{ frac: 0.08, type: 'normal' }] },
  enemy12: { targets: [{ frac: 0.08, type: 'normal' }, { frac: 0.78, type: 'normal' }] },
  enemy13: { targets: [{ frac: 0.08, type: 'normal' }, { frac: 0.56, type: 'gold' }, { frac: 0.80, type: 'normal' }] },
  enemy21N: { targets: [{ frac: 0.08, type: 'normal' }, { frac: 0.78, type: 'red' }] },
  enemy22: { targets: [{ frac: 0.08, type: 'normal' }, { frac: 0.52, type: 'ammo' }, { frac: 0.78, type: 'normal' }] },
  enemy23: { targets: [{ frac: 0.06, type: 'normal' }, { frac: 0.72, type: 'normal' }, { frac: 0.86, type: 'normal' }] },
  enemy24: { targets: [{ frac: 0.06, type: 'normal' }, { frac: 0.31, type: 'gold' }, { frac: 0.62, type: 'normal' }, { frac: 0.85, type: 'normal' }] },
  enemy33N: { targets: [{ frac: 0.05, type: 'normal' }, { frac: 0.64, type: 'normal' }, { frac: 0.76, type: 'gold', scale: 0.92 }, { frac: 0.88, type: 'red' }] },
  enemy34: { targets: [{ frac: 0.05, type: 'normal' }, { frac: 0.45, type: 'ammo', scale: 0.92 }, { frac: 0.72, type: 'normal' }, { frac: 0.87, type: 'normal', scale: 0.88 }] },
  enemy73N2: { targets: [{ frac: 0.04, type: 'normal', scale: 0.88 }, { frac: 0.24, type: 'red' }, { frac: 0.44, type: 'gold', scale: 0.88 }, { frac: 0.64, type: 'red', scale: 0.90 }, { frac: 0.84, type: 'normal', scale: 0.88 }] },
  enemy74N1: { targets: [{ frac: 0.04, type: 'normal', scale: 0.88 }, { frac: 0.24, type: 'normal', scale: 0.86 }, { frac: 0.44, type: 'ammo', scale: 0.90 }, { frac: 0.64, type: 'red', scale: 0.90 }, { frac: 0.84, type: 'normal', scale: 0.88 }] },
  enemy82N2: { targets: [{ frac: 0.08, type: 'normal', scale: 0.86 }, { frac: 0.33, type: 'red' }, { frac: 0.58, type: 'normal', scale: 0.86 }, { frac: 0.83, type: 'red', scale: 0.90 }] },
  enemy83N2: { targets: [{ frac: 0.04, type: 'normal', scale: 0.86 }, { frac: 0.24, type: 'red' }, { frac: 0.44, type: 'normal', scale: 0.86 }, { frac: 0.64, type: 'red', scale: 0.90 }, { frac: 0.84, type: 'gold', scale: 0.88 }] },
  // Escalating special mechanic waves (v3)
  armoredPair: { targets: [{ frac: 0.08, type: 'armored', hp: 2, scale: 0.96 }, { frac: 0.46, type: 'normal', scale: 0.88 }, { frac: 0.78, type: 'red' }] },
  oppositeWeave: { targets: [{ frac: 0.06, type: 'normal', scale: 0.88 }, { frac: 0.38, type: 'red', opposite: true }, { frac: 0.62, type: 'gold', scale: 0.90 }, { frac: 0.86, type: 'normal', scale: 0.88 }] },
  ghostRun: { targets: [{ frac: 0.06, type: 'normal', ghost: true, scale: 0.88 }, { frac: 0.36, type: 'ammo' }, { frac: 0.64, type: 'normal', ghost: true, scale: 0.88 }, { frac: 0.86, type: 'red' }] },
  armoredGauntlet: { targets: [{ frac: 0.06, type: 'armored', hp: 2, scale: 0.92 }, { frac: 0.34, type: 'red', opposite: true }, { frac: 0.58, type: 'armored', hp: 2, scale: 0.92 }, { frac: 0.84, type: 'gold', scale: 0.86 }] },
  hellCrossfire: { targets: [{ frac: 0.05, type: 'armored', hp: 2, scale: 0.86 }, { frac: 0.26, type: 'red', opposite: true }, { frac: 0.46, type: 'normal', ghost: true, scale: 0.84 }, { frac: 0.66, type: 'red', opposite: true }, { frac: 0.84, type: 'armored', hp: 2, scale: 0.86 }] },
  miniArmored2: { targets: [{ frac: 0.08, type: 'boss', hp: 2, variant: 0 }, { frac: 0.58, type: 'gold' }] },
  miniArmored3: { targets: [{ frac: 0.08, type: 'boss', hp: 3, variant: 1 }, { frac: 0.56, type: 'ammo' }] },
  bossMixRed: { targets: [{ frac: 0.08, type: 'boss', hp: 3, variant: 2 }, { frac: 0.58, type: 'red' }] },
  twinBoss: { targets: [{ frac: 0.08, type: 'boss', hp: 4, variant: 3 }, { frac: 0.42, type: 'red', opposite: true }, { frac: 0.66, type: 'boss', hp: 3, variant: 5 }] },
  target12: { targets: [{ frac: 0.08, type: 'boss', hp: 3, variant: 0 }] },
  target13: { targets: [{ frac: 0.08, type: 'boss', hp: 5, variant: 1 }, { frac: 0.58, type: 'red' }] },
  target14: { targets: [{ frac: 0.08, type: 'boss', hp: 7, variant: 2 }, { frac: 0.58, type: 'red', opposite: true }] },
  target15: { targets: [{ frac: 0.08, type: 'boss', hp: 8, variant: 3 }, { frac: 0.46, type: 'red', opposite: true }, { frac: 0.74, type: 'ammo' }] },
  target16: { targets: [{ frac: 0.08, type: 'boss', hp: 9, variant: 4 }, { frac: 0.44, type: 'red', opposite: true }, { frac: 0.74, type: 'red' }] },
  target17: { targets: [{ frac: 0.08, type: 'boss', hp: 10, variant: 5 }, { frac: 0.42, type: 'armored', hp: 2, scale: 0.90 }, { frac: 0.72, type: 'red', opposite: true }] },
  target18: { targets: [{ frac: 0.08, type: 'boss', hp: 12, variant: 6 }, { frac: 0.36, type: 'red', opposite: true }, { frac: 0.62, type: 'gold', ghost: true }, { frac: 0.84, type: 'red' }] },
});

export function resolveStageWave(stage, rng = Math.random) {
  const pick = (arr) => arr[Math.floor(rng() * arr.length) % arr.length];
  const tier = getDifficultyTier(stage);

  // Smooth unbounded speed curve — never stops getting harder!
  let baseSpeed;
  if (stage <= 6) baseSpeed = 216 + (stage - 1) * 12;          // 216 .. 276
  else if (stage <= 12) baseSpeed = 282 + (stage - 7) * 11;    // 282 .. 337
  else if (stage <= 20) baseSpeed = 344 + (stage - 13) * 9;    // 344 .. 407
  else if (stage <= 30) baseSpeed = 415 + (stage - 21) * 7.5;  // 415 .. 482
  else baseSpeed = Math.min(680, 490 + Math.floor(Math.log2(stage - 29) * 36) + Math.floor((stage - 30) * 1.4));

  // Gun rotation accelerates steadily with stage for genuine arcade tension
  let gunRotMult;
  if (stage <= 2) gunRotMult = 1.0;
  else if (stage <= 6) gunRotMult = +(1.02 + (stage - 3) * 0.02).toFixed(2);
  else if (stage <= 12) gunRotMult = +(1.10 + (stage - 7) * 0.016).toFixed(2);
  else if (stage <= 20) gunRotMult = +(1.20 + (stage - 13) * 0.014).toFixed(2);
  else if (stage <= 30) gunRotMult = +(1.32 + (stage - 21) * 0.013).toFixed(2);
  else gunRotMult = Math.min(1.85, +(1.45 + (stage - 30) * 0.012).toFixed(2));

  const ammoBuffer = stage <= 6 ? 4 : stage <= 12 ? 3 : stage <= 25 ? 2 : 1;
  const bossHpBonus = stage <= 18 ? 0 : Math.min(8, Math.floor((stage - 18) / 6));
  const extraRed = stage >= 48 ? 2 : stage >= 37 ? 1 : 0;

  // Dynamic modifiers scale cleanly by tier
  const direction = stage >= 5 && stage % 2 === 1 ? -1 : 1;
  const flipInterval = stage >= 31 ? Math.max(2.6, 3.8 - (stage - 31) * 0.04)
    : stage >= 21 ? 4.2
    : 0;
  const speedPulse = stage >= 21 || (stage >= 7 && stage % 3 === 0);
  const ghostMode = stage >= 34 && stage % 2 === 0;
  const isBossStage = stage % 6 === 0;
  const stageTimer = stage >= 31 ? (isBossStage ? 20 : 13)
    : stage >= 21 ? (isBossStage ? 22 : Math.max(14, 18 - Math.floor((stage - 21) / 3)))
    : stage >= 16 && isBossStage ? 24
    : 0;

  let wave;
  let themeShift = stage % 6 === 5;
  let isBoss = isBossStage;

  if (stage === 1) wave = pick(['enemy11', 'enemy12', 'enemy13']);
  else if (stage === 2) wave = pick(['enemy21N', 'enemy22', 'enemy24']);
  else if (stage === 3) { wave = 'miniArmored2'; isBoss = true; }
  else if (stage === 4) wave = pick(['enemy33N', 'enemy34', 'miniArmored3']);
  else if (stage === 5) wave = pick(['enemy24', 'enemy33N', 'bossMixRed']);
  else if (stage === 6) wave = 'target12';
  else if (stage === 12) wave = 'target13';
  else if (stage === 18) wave = 'target14';
  else if (stage === 24) wave = 'target15';
  else if (stage === 30) wave = 'target16';
  else if (stage === 36) wave = 'target17';
  else if (stage === 42) wave = 'target18';
  else if (isBossStage) {
    wave = pick(['twinBoss', 'target16', 'target17', 'target18']);
  } else if (stage >= 31) {
    wave = pick(['hellCrossfire', 'armoredGauntlet', 'twinBoss', 'ghostRun', 'enemy83N2', 'enemy73N2']);
  } else if (stage >= 21) {
    wave = pick(['armoredGauntlet', 'ghostRun', 'oppositeWeave', 'enemy73N2', 'enemy82N2', 'twinBoss']);
  } else if (stage >= 13) {
    wave = pick(['armoredPair', 'oppositeWeave', 'enemy73N2', 'enemy74N1', 'enemy82N2', 'miniArmored3']);
  } else {
    // Stages 7..11 (Sharpshooter)
    wave = pick(['enemy33N', 'enemy73N2', 'enemy74N1', 'armoredPair', 'oppositeWeave', 'bossMixRed']);
  }

  return {
    wave,
    speed: Math.round(baseSpeed),
    themeShift,
    isBoss,
    tier,
    gunRotMult,
    direction,
    flipInterval,
    speedPulse,
    stageTimer,
    ammoBuffer,
    bossHpBonus,
    extraRed,
    ghostMode,
  };
}

export function sampleTrack(dist) {
  let d = ((dist % TRACK_PERIMETER) + TRACK_PERIMETER) % TRACK_PERIMETER;
  const r = TRACK.cornerRadius;
  const topLeftX = TRACK.left + r;
  const topRightX = TRACK.right - r;
  const topY = TRACK.top;
  const bottomY = TRACK.bottom;
  const rightX = TRACK.right;
  const leftX = TRACK.left;

  if (d < STRAIGHT_TOP) return { x: topLeftX + d, y: topY, angleDeg: 90 };
  d -= STRAIGHT_TOP;

  if (d < CORNER_ARC) {
    const t = d / CORNER_ARC;
    const rad = -Math.PI / 2 + t * (Math.PI / 2);
    return { x: topRightX + Math.cos(rad) * r, y: topY + r + Math.sin(rad) * r, angleDeg: 90 + t * 90 };
  }
  d -= CORNER_ARC;

  if (d < STRAIGHT_SIDE) return { x: rightX, y: topY + r + d, angleDeg: 180 };
  d -= STRAIGHT_SIDE;

  if (d < CORNER_ARC) {
    const t = d / CORNER_ARC;
    const rad = t * (Math.PI / 2);
    return { x: topRightX + Math.cos(rad) * r, y: bottomY - r + Math.sin(rad) * r, angleDeg: 180 + t * 90 };
  }
  d -= CORNER_ARC;

  if (d < STRAIGHT_TOP) return { x: topRightX - d, y: bottomY, angleDeg: 270 };
  d -= STRAIGHT_TOP;

  if (d < CORNER_ARC) {
    const t = d / CORNER_ARC;
    const rad = Math.PI / 2 + t * (Math.PI / 2);
    return { x: topLeftX + Math.cos(rad) * r, y: bottomY - r + Math.sin(rad) * r, angleDeg: 270 + t * 90 };
  }
  d -= CORNER_ARC;

  if (d < STRAIGHT_SIDE) return { x: leftX, y: bottomY - r - d, angleDeg: 0 };
  d -= STRAIGHT_SIDE;

  const t = Math.min(1, d / CORNER_ARC);
  const rad = Math.PI + t * (Math.PI / 2);
  return { x: topLeftX + Math.cos(rad) * r, y: topY + r + Math.sin(rad) * r, angleDeg: t * 90 };
}
