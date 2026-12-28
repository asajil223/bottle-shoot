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
  hitRadiusBonus: 3, // Tight precision hitbox — real shots must actually hit the bottle!
});

// Complete 12-gun roster — prices scaled 10x relative to the coin economy so unlocks feel genuinely earned
export const GUNS = Object.freeze([
  { id: 0, name: 'Silver Revolver', slug: 'gun_0', style: 'revolver', price: 0, ammo: 6, baseRotSpeed: -148, recoilSpeed: -920, decelStep1: 26, cooldown: 0.28, sound: 'normal-gunshot', bulletColor: '#ff7b24', accent: '#dce4ee', secondary: '#262b33' },
  { id: 1, name: 'Snub Peacemaker', slug: 'gun_1', style: 'snub', price: 500, ammo: 7, baseRotSpeed: -120, recoilSpeed: -650, decelStep1: 25, cooldown: 0.26, sound: 'normal-gunshot', bulletColor: '#ff9500', accent: '#e6c27a', secondary: '#5b3924' },
  { id: 2, name: 'Scout Pistol', slug: 'gun_2', style: 'pistol', price: 1000, ammo: 7, baseRotSpeed: -102, recoilSpeed: -550, decelStep1: 25, cooldown: 0.10, sound: 'small-gun', bulletColor: '#2cd4ff', accent: '#7890a8', secondary: '#202630' },
  { id: 3, name: 'Tactical Semi', slug: 'gun_3', style: 'tactical', price: 1500, ammo: 8, baseRotSpeed: -102, recoilSpeed: -550, decelStep1: 25, cooldown: 0.10, sound: 'small-gun', bulletColor: '#ffb703', accent: '#3e4c59', secondary: '#1c242b' },
  { id: 4, name: 'Viper Rail', slug: 'gun_4', style: 'viper', price: 2000, ammo: 8, baseRotSpeed: -122, recoilSpeed: -550, decelStep1: 25, cooldown: 0.10, sound: 'normal-gunshot', bulletColor: '#59e07b', accent: '#59c97b', secondary: '#1f2c24' },
  { id: 5, name: 'Desert Magnum', slug: 'gun_5', style: 'magnum', price: 2500, ammo: 9, baseRotSpeed: -120, recoilSpeed: -650, decelStep1: 25, cooldown: 0.10, sound: 'short-gun-main', bulletColor: '#ff6b1a', accent: '#f0b86e', secondary: '#3c2a1d' },
  { id: 6, name: 'Cobalt Repeater', slug: 'gun_6', style: 'repeater', price: 3000, ammo: 9, baseRotSpeed: -118, recoilSpeed: -750, decelStep1: 25, cooldown: 0.09, sound: 'short-gun-main', bulletColor: '#48cae4', accent: '#3a86ff', secondary: '#1b2845' },
  { id: 7, name: 'Crimson Burst', slug: 'gun_7', style: 'smg', price: 3500, ammo: 10, baseRotSpeed: -116, recoilSpeed: -550, decelStep1: 25, cooldown: 0.06, sound: 'small-gun', bulletColor: '#ff4d6d', accent: '#e63946', secondary: '#2b1c20' },
  { id: 8, name: 'Phantom Compact', slug: 'gun_8', style: 'compact', price: 4000, ammo: 10, baseRotSpeed: -114, recoilSpeed: -550, decelStep1: 25, cooldown: 0.06, sound: 'small-gun', bulletColor: '#b8f04e', accent: '#90a4ae', secondary: '#1e272e' },
  { id: 9, name: 'Outlaw Longbarrel', slug: 'gun_9', style: 'longbarrel', price: 4500, ammo: 11, baseRotSpeed: -112, recoilSpeed: -650, decelStep1: 25, cooldown: 0.06, sound: 'normal-gunshot', bulletColor: '#ffd166', accent: '#cbd5e1', secondary: '#6b3e26' },
  { id: 10, name: 'Ironclad Carbine', slug: 'gun_10', style: 'carbine', price: 5000, ammo: 12, baseRotSpeed: -110, recoilSpeed: -500, decelStep1: 24, cooldown: 0.12, sound: 'short-gun-main', bulletColor: '#ff9f1c', accent: '#546e7a', secondary: '#263238' },
  { id: 11, name: 'Golden Sovereign', slug: 'gun_11', style: 'golden', price: 5500, ammo: 12, baseRotSpeed: -108, recoilSpeed: -550, decelStep1: 25, cooldown: 0.10, sound: 'short-gun-main', bulletColor: '#ffe047', accent: '#ffd13b', secondary: '#3a2b10' },
]);

export const THEMES = Object.freeze([
  {
    id: 0, name: 'Midnight Frost',
    skyTop: '#030b1a', skyMid: '#071f3b', skyDeep: '#0d3b5c', skyBottom: '#156678',
    auroraA: 'rgba(45, 212, 191, 0.18)', auroraB: 'rgba(56, 189, 248, 0.14)',
    mountainFar: '#08233d', mountainMid: '#061a30',
    treeColor: '#030e1c', treeRim: 'rgba(103, 232, 249, 0.28)',
    hillBack: '#0a2f4a', hillFront: '#114761',
    iceTop: '#2dd4bf', iceBand: '#0f6a82', iceDeep: '#06374d',
    trackOuter: '#081b2e', trackMid: '#48e5ff', trackHighlight: '#e8ffff',
    trackGlow: 'rgba(56, 225, 255, 0.20)',
    cloudColor: 'rgba(103, 232, 249, 0.12)', particleType: 'star',
    mistColor: 'rgba(103, 232, 249, 0.14)',
    rayColor: 'rgba(103, 232, 249, 0.065)', nightGlow: true,
    moonX: 510, moonY: 165, moonColor: '#e8fcff',
    haloInner: 'rgba(180, 245, 255, 0.32)', haloOuter: 'rgba(56, 189, 248, 0.10)',
    glowAccent: 'rgba(45, 212, 191, 0.34)',
  },
  {
    id: 1, name: 'Alpine Glacier',
    skyTop: '#045a9e', skyMid: '#1192d4', skyDeep: '#2ec4e8', skyBottom: '#8be8d5',
    auroraA: 'rgba(255, 255, 255, 0.16)', auroraB: 'rgba(125, 249, 255, 0.14)',
    mountainFar: '#0e6187', mountainMid: '#0b4d70',
    treeColor: '#0b3d4f', treeRim: 'rgba(220, 252, 255, 0.32)',
    hillBack: '#46b5df', hillFront: '#c9f3ff',
    iceTop: '#4ed1fa', iceBand: '#1099d6', iceDeep: '#0a5e8f',
    trackOuter: '#5b3f0c', trackMid: '#f6d86b', trackHighlight: '#fff6c2',
    trackGlow: 'rgba(255, 218, 96, 0.20)',
    cloudColor: 'rgba(255, 255, 255, 0.42)', particleType: 'snow',
    mistColor: 'rgba(224, 252, 255, 0.18)',
    rayColor: 'rgba(255, 255, 255, 0.10)', nightGlow: false,
    moonX: 512, moonY: 160, moonColor: '#ffffff',
    haloInner: 'rgba(255, 255, 255, 0.36)', haloOuter: 'rgba(125, 211, 252, 0.14)',
    glowAccent: 'rgba(186, 244, 255, 0.32)',
  },
  {
    id: 2, name: 'Crimson Sunset',
    skyTop: '#1d1135', skyMid: '#591e46', skyDeep: '#a63646', skyBottom: '#ec7c47',
    auroraA: 'rgba(251, 146, 60, 0.20)', auroraB: 'rgba(244, 63, 94, 0.14)',
    mountainFar: '#3d1936', mountainMid: '#2a1228',
    treeColor: '#1b0b1a', treeRim: 'rgba(253, 186, 116, 0.28)',
    hillBack: '#5e2334', hillFront: '#8c3a32',
    iceTop: '#f59e0b', iceBand: '#a93a2b', iceDeep: '#4a1721',
    trackOuter: '#30111a', trackMid: '#ffc845', trackHighlight: '#fff2b8',
    trackGlow: 'rgba(255, 165, 65, 0.22)',
    cloudColor: 'rgba(255, 198, 150, 0.20)', particleType: 'dust',
    mistColor: 'rgba(255, 160, 110, 0.18)',
    rayColor: 'rgba(255, 200, 120, 0.08)', nightGlow: true,
    moonX: 495, moonY: 192, moonColor: '#ffe4a8',
    haloInner: 'rgba(255, 210, 130, 0.36)', haloOuter: 'rgba(249, 115, 22, 0.14)',
    glowAccent: 'rgba(251, 146, 60, 0.32)',
  },
  {
    id: 3, name: 'Emerald Jungle',
    skyTop: '#031918', skyMid: '#073c36', skyDeep: '#0d634d', skyBottom: '#259e68',
    auroraA: 'rgba(74, 222, 128, 0.20)', auroraB: 'rgba(250, 204, 21, 0.10)',
    mountainFar: '#06332c', mountainMid: '#042420',
    treeColor: '#021512', treeRim: 'rgba(134, 239, 172, 0.30)',
    hillBack: '#0a4a3a', hillFront: '#136b4d',
    iceTop: '#4ade80', iceBand: '#0f7a53', iceDeep: '#053b29',
    trackOuter: '#072419', trackMid: '#a3ff57', trackHighlight: '#f0ffd1',
    trackGlow: 'rgba(74, 222, 128, 0.22)',
    cloudColor: 'rgba(134, 239, 172, 0.13)', particleType: 'star',
    mistColor: 'rgba(110, 231, 183, 0.16)',
    rayColor: 'rgba(134, 239, 172, 0.075)', nightGlow: true,
    moonX: 506, moonY: 168, moonColor: '#e2ffe8',
    haloInner: 'rgba(167, 243, 208, 0.32)', haloOuter: 'rgba(52, 211, 153, 0.12)',
    glowAccent: 'rgba(74, 222, 128, 0.30)',
  },
  {
    id: 4, name: 'Royal Amethyst',
    skyTop: '#0f0824', skyMid: '#2a1352', skyDeep: '#551e7a', skyBottom: '#9333a8',
    auroraA: 'rgba(232, 121, 249, 0.20)', auroraB: 'rgba(99, 102, 241, 0.16)',
    mountainFar: '#241042', mountainMid: '#180a2e',
    treeColor: '#0f051f', treeRim: 'rgba(240, 171, 252, 0.28)',
    hillBack: '#39185c', hillFront: '#582582',
    iceTop: '#e879f9', iceBand: '#86198f', iceDeep: '#3b0764',
    trackOuter: '#1c0933', trackMid: '#f472b6', trackHighlight: '#ffe6f4',
    trackGlow: 'rgba(232, 121, 249, 0.22)',
    cloudColor: 'rgba(216, 180, 254, 0.14)', particleType: 'star',
    mistColor: 'rgba(232, 121, 249, 0.16)',
    rayColor: 'rgba(216, 180, 254, 0.07)', nightGlow: true,
    moonX: 504, moonY: 162, moonColor: '#fce7f3',
    haloInner: 'rgba(245, 208, 254, 0.34)', haloOuter: 'rgba(168, 85, 247, 0.14)',
    glowAccent: 'rgba(232, 121, 249, 0.32)',
  },
  {
    id: 5, name: 'Golden Mirage',
    skyTop: '#161b33', skyMid: '#373056', skyDeep: '#7c4d35', skyBottom: '#d99136',
    auroraA: 'rgba(253, 224, 71, 0.16)', auroraB: 'rgba(245, 158, 11, 0.14)',
    mountainFar: '#3d2a3a', mountainMid: '#291c27',
    treeColor: '#1a1117', treeRim: 'rgba(253, 224, 71, 0.28)',
    hillBack: '#6e4528', hillFront: '#a66a32',
    iceTop: '#facc15', iceBand: '#b45309', iceDeep: '#451a03',
    trackOuter: '#291906', trackMid: '#ffd13b', trackHighlight: '#fff8c4',
    trackGlow: 'rgba(250, 204, 21, 0.22)',
    cloudColor: 'rgba(254, 235, 185, 0.18)', particleType: 'dust',
    mistColor: 'rgba(253, 224, 71, 0.16)',
    rayColor: 'rgba(253, 224, 71, 0.08)', nightGlow: true,
    moonX: 498, moonY: 185, moonColor: '#fff5c2',
    haloInner: 'rgba(254, 240, 138, 0.36)', haloOuter: 'rgba(245, 158, 11, 0.14)',
    glowAccent: 'rgba(250, 204, 21, 0.30)',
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

export const AMMO_COIN_LIMIT_PER_STAGE = 2;

export function getReviveAdsRequired(score = 0, stage = 1) {
  return score >= 25 || stage >= 50 ? 2 : 1;
}

export const BOOSTERS = Object.freeze({
  ammo: { id: 'ammo', name: '+2 Bullets', price: 30, desc: 'Instant extra rounds mid-stage' },
  laser: { id: 'laser', name: 'Laser Sight', price: 40, desc: 'Full precision aim beam for stage' },
  slowmo: { id: 'slowmo', name: 'Slow-Mo', price: 50, desc: 'Slow motion focus for 8s' },
});

// AdMob-ready Rewarded Ad & Coin Shop configuration
// Real native AdMob SDK runs 30-40s ads; web build uses a short preview timer.
export const AD_REWARD_CONFIG = Object.freeze({
  rewardCoins: 150,
  dailyLimit: 5,
  cooldownSeconds: 45,
  previewDurationSeconds: 5,
});

export const COIN_PACKS = Object.freeze([
  { id: 'pack_small', name: 'Starter Pouch', coins: 500, tier: 1, badge: 'COMING SOON' },
  { id: 'pack_med', name: 'Sharpshooter Crate', coins: 1500, tier: 2, badge: 'COMING SOON' },
  { id: 'pack_mega', name: 'Golden Vault', coins: 5000, tier: 3, badge: 'COMING SOON' },
]);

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
  { id: 'm_bottles', label: 'Shatter {n} bottles', metric: 'bottles', base: 10, step: 4, reward: 40, rewardStep: 15 },
  { id: 'm_stage', label: 'Reach Stage {n}', metric: 'bestStage', base: 4, step: 2, reward: 55, rewardStep: 20 },
  { id: 'm_streak', label: 'Hit a {n}x combo streak', metric: 'bestStreak', base: 4, step: 1, reward: 45, rewardStep: 15 },
  { id: 'm_boss', label: 'Crack {n} multi-hit {targetWord}', metric: 'bossKills', base: 1, step: 1, reward: 60, rewardStep: 25 },
  { id: 'm_gold', label: 'Smash {n} golden {bottleWord}', metric: 'goldHits', base: 1, step: 1, reward: 50, rewardStep: 20 },
  { id: 'm_clear', label: 'Clear {n} stages', metric: 'stagesCleared', base: 3, step: 2, reward: 45, rewardStep: 15 },
  { id: 'm_bottles_pro', label: 'Break {n} bottles today', metric: 'bottles', base: 18, step: 6, reward: 65, rewardStep: 20 },
  { id: 'm_streak_pro', label: 'Chain a {n}x fire streak', metric: 'bestStreak', base: 5, step: 1, reward: 60, rewardStep: 20 },
  { id: 'm_clear_pro', label: 'Sweep {n} waves', metric: 'stagesCleared', base: 5, step: 2, reward: 70, rewardStep: 25 },
  { id: 'm_stage_pro', label: 'Push to Stage {n}', metric: 'bestStage', base: 6, step: 3, reward: 75, rewardStep: 25 },
]);

function hashDateKey(dateKey = '') {
  let h = 2166136261;
  const s = String(dateKey);
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function buildDailyMissions(dateKey, bestScore = 0, playerLevel = 1) {
  const tierBoost = Math.min(3, Math.floor((bestScore || 0) / 25) + Math.floor((Math.max(1, playerLevel || 1) - 1) / 3));
  let seed = hashDateKey(dateKey || 'default');
  const pool = [...MISSION_TEMPLATES];
  const picked = [];
  const usedMetrics = new Set();

  while (picked.length < 4 && pool.length > 0) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const idx = seed % pool.length;
    const [cand] = pool.splice(idx, 1);
    if (usedMetrics.has(cand.metric) && pool.some((p) => !usedMetrics.has(p.metric))) {
      continue;
    }
    usedMetrics.add(cand.metric);
    const target = cand.base + cand.step * tierBoost;
    const reward = cand.reward + cand.rewardStep * tierBoost;
    picked.push({
      id: cand.id,
      metric: cand.metric,
      target,
      reward,
      label: cand.label
        .replace('{n}', String(target))
        .replace('{bottleWord}', target === 1 ? 'bottle' : 'bottles')
        .replace('{targetWord}', target === 1 ? 'target' : 'targets'),
    });
  }
  return picked;
}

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

export function computeSolvableAmmo(gunAmmo, totalHpNeeded, ammoBuffer = 1) {
  // Always honor the equipped gun's full magazine shown in the Shop,
  // and scale up when a boss/armored wave needs more rounds to stay solvable.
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
  miniArmored2: { targets: [{ frac: 0.08, type: 'boss', hp: 3, variant: 0 }, { frac: 0.54, type: 'red', opposite: true }, { frac: 0.78, type: 'gold', scale: 0.88 }] },
  miniArmored3: { targets: [{ frac: 0.08, type: 'boss', hp: 4, variant: 1 }, { frac: 0.44, type: 'red', opposite: true }, { frac: 0.72, type: 'ammo', scale: 0.88 }] },
  bossMixRed: { targets: [{ frac: 0.08, type: 'boss', hp: 4, variant: 2 }, { frac: 0.46, type: 'red', opposite: true }, { frac: 0.76, type: 'red' }] },
  twinBoss: { targets: [{ frac: 0.08, type: 'boss', hp: 5, variant: 3 }, { frac: 0.42, type: 'red', opposite: true }, { frac: 0.66, type: 'boss', hp: 4, variant: 5 }] },
  target12: { targets: [{ frac: 0.08, type: 'boss', hp: 5, variant: 0 }, { frac: 0.58, type: 'red', opposite: true }] },
  target13: { targets: [{ frac: 0.08, type: 'boss', hp: 6, variant: 1 }, { frac: 0.46, type: 'red', opposite: true }, { frac: 0.76, type: 'red' }] },
  target14: { targets: [{ frac: 0.08, type: 'boss', hp: 8, variant: 2 }, { frac: 0.58, type: 'red', opposite: true }] },
  target15: { targets: [{ frac: 0.08, type: 'boss', hp: 9, variant: 3 }, { frac: 0.46, type: 'red', opposite: true }, { frac: 0.74, type: 'ammo' }] },
  target16: { targets: [{ frac: 0.08, type: 'boss', hp: 10, variant: 4 }, { frac: 0.44, type: 'red', opposite: true }, { frac: 0.74, type: 'red' }] },
  target17: { targets: [{ frac: 0.08, type: 'boss', hp: 12, variant: 5 }, { frac: 0.42, type: 'armored', hp: 2, scale: 0.86 }, { frac: 0.72, type: 'red', opposite: true }] },
  target18: { targets: [{ frac: 0.08, type: 'boss', hp: 14, variant: 6 }, { frac: 0.36, type: 'red', opposite: true }, { frac: 0.62, type: 'gold', ghost: true }, { frac: 0.84, type: 'red' }] },
});

export function resolveStageWave(stage, rng = Math.random) {
  const pick = (arr) => arr[Math.floor(rng() * arr.length) % arr.length];
  const tier = getDifficultyTier(stage);

  // Hardcore escalating speed curve — brisk right from Stage 1, ferocious past Stage 12!
  let baseSpeed;
  if (stage <= 6) baseSpeed = 310 + (stage - 1) * 21;          // 310 .. 415
  else if (stage <= 12) baseSpeed = 428 + (stage - 7) * 14;    // 428 .. 498
  else if (stage <= 20) baseSpeed = 512 + (stage - 13) * 11;   // 512 .. 589
  else if (stage <= 30) baseSpeed = 600 + (stage - 21) * 9;    // 600 .. 681
  else baseSpeed = Math.min(880, 695 + Math.floor(Math.log2(stage - 29) * 38) + Math.floor((stage - 30) * 1.8));

  // Fast, aggressive gun sweep multiplier right out of the gate
  let gunRotMult;
  if (stage <= 2) gunRotMult = +(1.18 + (stage - 1) * 0.05).toFixed(2);
  else if (stage <= 6) gunRotMult = +(1.26 + (stage - 3) * 0.035).toFixed(2);
  else if (stage <= 12) gunRotMult = +(1.40 + (stage - 7) * 0.03).toFixed(2);
  else if (stage <= 20) gunRotMult = +(1.58 + (stage - 13) * 0.025).toFixed(2);
  else if (stage <= 30) gunRotMult = +(1.80 + (stage - 21) * 0.022).toFixed(2);
  else gunRotMult = Math.min(2.55, +(2.04 + (stage - 30) * 0.015).toFixed(2));

  const isBossStage = stage % 6 === 0;
  // Tight precision ammo buffers: 2 spare early, 1 mid, 0 spare (perfect shots!) on Hell non-boss
  const ammoBuffer = stage <= 6 ? 2 : stage <= 29 ? 1 : (isBossStage ? 1 : 0);
  const bossHpBonus = stage <= 18 ? 0 : Math.min(10, Math.floor((stage - 18) / 6));
  const extraRed = stage >= 48 ? 2 : stage >= 37 ? 1 : 0;

  // Brutal mechanics arrive early and stack relentlessly
  const direction = stage >= 3 && stage % 2 === 1 ? -1 : 1;
  const flipInterval = stage >= 31 ? Math.max(2.0, 3.0 - (stage - 31) * 0.03)
    : stage >= 15 ? 3.2
    : stage >= 5 ? 4.5
    : 0;
  const speedPulse = stage >= 3; // Surging rhythm starts at Stage 3!
  const ghostMode = stage >= 10 && stage % 2 === 0;
  const gunFlipOnFire = stage >= 8; // Trigger pulls reverse gun spin CW <-> CCW!
  const missPenalty = stage >= 4;   // Missing a shot triggers a panic speed surge!
  const targetScaleMult = stage <= 2 ? 0.96 : stage <= 6 ? 0.90 : stage <= 12 ? 0.85 : stage <= 20 ? 0.82 : 0.78;

  // Classic progressive challenge has no per-stage countdown timer (Battle 59s stays timed).
  const stageTimer = 0;

  let wave;
  let themeShift = stage % 6 === 5;
  let isBoss = isBossStage;

  if (stage === 1) wave = pick(['enemy12', 'enemy13']); // Never a trivial 1-bottle Stage 1
  else if (stage === 2) wave = pick(['enemy21N', 'oppositeWeave']); // Red trap danger on Stage 2
  else if (stage === 3) { wave = 'miniArmored2'; isBoss = true; } // 3-HP Armored Can + opposite Red + Pulse!
  else if (stage === 4) wave = pick(['armoredPair', 'oppositeWeave', 'miniArmored3']); // Shields + 2-Lane!
  else if (stage === 5) wave = pick(['armoredPair', 'bossMixRed', 'enemy33N']); // Auto-Flip CW <-> CCW begins!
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
    wave = pick(['hellCrossfire', 'armoredGauntlet', 'twinBoss', 'ghostRun', 'enemy83N2']);
  } else if (stage >= 21) {
    wave = pick(['hellCrossfire', 'armoredGauntlet', 'ghostRun', 'oppositeWeave', 'twinBoss']);
  } else if (stage >= 13) {
    wave = pick(['armoredGauntlet', 'armoredPair', 'ghostRun', 'oppositeWeave', 'enemy82N2', 'enemy73N2']);
  } else {
    // Stages 7..11 (Sharpshooter — Gun Flip on fire active!)
    wave = pick(['armoredPair', 'oppositeWeave', 'ghostRun', 'enemy73N2', 'enemy74N1', 'bossMixRed']);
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
    gunFlipOnFire,
    missPenalty,
    targetScaleMult,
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
