import assert from 'node:assert/strict';
import test from 'node:test';
import {
  AMMO_COIN_LIMIT_PER_STAGE,
  BULLET_CONFIG,
  GUNS,
  GUN_CENTER,
  THEMES,
  TRACK,
  TRACK_PERIMETER,
  buildDailyMissions,
  computeSolvableAmmo,
  getDifficultyTier,
  getReviveAdsRequired,
  resolveStageWave,
  sampleTrack,
} from '../src/data.js';
import { BottleShootEngine, SCREENS } from '../src/engine.js';
import { createDefaultSave, loadSave, persistSave } from '../src/storage.js';

function makeRng(seq = [0.0]) {
  let i = 0;
  return () => seq[i++ % seq.length];
}

function makeMemoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
  };
}

test('sampleTrack stays strictly on rounded-rect bounds', () => {
  for (let i = 0; i <= 200; i++) {
    const p = sampleTrack((i / 200) * TRACK_PERIMETER);
    assert.ok(p.x >= TRACK.left - 0.5 && p.x <= TRACK.right + 0.5);
    assert.ok(p.y >= TRACK.top - 0.5 && p.y <= TRACK.bottom + 0.5);
  }
});

test('all 12 guns have 10x prices (0..5500), ammo (6..12), and tight precision hitbox', () => {
  assert.equal(GUNS.length, 12);
  assert.equal(GUNS[0].price, 0);
  assert.equal(GUNS[1].price, 500);
  assert.equal(GUNS[5].price, 2500);
  assert.equal(GUNS[11].price, 5500);
  assert.equal(GUNS[0].ammo, 6);
  assert.equal(GUNS[11].ammo, 12);
  assert.equal(BULLET_CONFIG.hitRadiusBonus, 3);
});

test('continuous 360 degree gun rotation steps monotonically without snapping or flipping', () => {
  const eng = new BottleShootEngine({ rng: makeRng([0]) });
  eng.startNewGame('classic');
  eng.triggerAction(); // playing
  let prev = eng.gunAngleDeg;
  let totalRotated = 0;
  for (let i = 0; i < 180; i++) {
    eng.step(1 / 60);
    let delta = eng.gunAngleDeg - prev;
    if (delta > 180) delta -= 360;
    if (delta < -180) delta += 360;
    assert.ok(delta < 0 && delta > -15, `unexpected angular jump: ${delta}`);
    totalRotated += Math.abs(delta);
    prev = eng.gunAngleDeg;
  }
  assert.ok(totalRotated > 360, `expected full 360+ rotation, got ${totalRotated}`);
});

test('multi-hit armored target now starts right at Stage 3 and bosses every 6th stage', () => {
  assert.equal(resolveStageWave(3, makeRng([0])).wave, 'miniArmored2');
  assert.equal(resolveStageWave(3, makeRng([0])).isBoss, true);
  assert.equal(resolveStageWave(6, makeRng([0])).wave, 'target12');
  assert.equal(resolveStageWave(12, makeRng([0])).wave, 'target13');
  assert.equal(resolveStageWave(18, makeRng([0])).wave, 'target14');
  assert.equal(resolveStageWave(24, makeRng([0])).wave, 'target15');
  assert.equal(resolveStageWave(30, makeRng([0])).wave, 'target16');
  assert.equal(resolveStageWave(36, makeRng([0])).wave, 'target17');
  assert.equal(resolveStageWave(42, makeRng([0])).wave, 'target18');
  const s43 = resolveStageWave(43, makeRng([0]));
  assert.equal(s43.tier.id, 'hell');
  assert.ok(s43.flipInterval > 0 && s43.stageTimer === 0 && s43.extraRed >= 1);
});

test('fast 0.42s stage clear advances stage and grants XP level progress', () => {
  const eng = new BottleShootEngine({ rng: makeRng([0]) });
  eng.startNewGame('classic');
  eng.stage = 1;
  eng._loadStage(1);
  eng.screen = SCREENS.PLAYING;
  for (const t of eng.targets) {
    eng.fireCooldownTimer = 0;
    const a = (Math.atan2(t.y - GUN_CENTER.y, t.x - GUN_CENTER.x) * 180) / Math.PI;
    eng.gunAngleDeg = (a + 360) % 360;
    eng.fire();
    for (let i = 0; i < 15; i++) eng.step(1 / 60);
  }
  assert.equal(eng.screen, SCREENS.STAGE_CLEAR);
  for (let i = 0; i < 30; i++) eng.step(1 / 60); // 0.5s > 0.42s!
  assert.equal(eng.stage, 2);
  assert.equal(eng.screen, SCREENS.PLAYING);
  assert.ok(eng.save.xp > 0 || eng.save.playerLevel > 1);
});

test('daily login reward awards escalating coins and blocks double claim same day', () => {
  const save = createDefaultSave();
  const eng = new BottleShootEngine({ save, now: () => Date.UTC(2026, 11, 27, 12) });
  assert.equal(eng.canClaimDaily(), true);
  const startCoins = save.coins;
  const r1 = eng.claimDailyReward();
  assert.equal(r1.ok, true);
  assert.equal(r1.day, 1);
  assert.equal(save.coins, startCoins + 25);
  assert.equal(eng.canClaimDaily(), false);
  assert.equal(eng.claimDailyReward().ok, false);
});

test('spin wheel grants 1 free spin per day then requires rewarded ad', () => {
  const save = createDefaultSave();
  save.coins = 50;
  const eng = new BottleShootEngine({ save, rng: makeRng([0.0]), now: () => Date.UTC(2026, 11, 27, 12) });
  assert.equal(eng.canFreeSpin(), true);
  const s1 = eng.spinWheel(); // free spin -> index 0 (+20 coins)
  assert.equal(s1.ok, true);
  assert.equal(s1.isFree, true);
  assert.equal(save.coins, 70);
  assert.equal(eng.canFreeSpin(), false);
  // Without ad, blocked with needs_ad and coins untouched
  const blocked = eng.spinWheel();
  assert.equal(blocked.ok, false);
  assert.equal(blocked.reason, 'needs_ad');
  assert.equal(save.coins, 70);
  // With ad, grants spin with zero coin cost
  const s2 = eng.spinWheelWithAd();
  assert.equal(s2.ok, true);
  assert.equal(s2.viaAd, true);
  assert.equal(save.coins, 90);
});

test('daily missions rotate by date, scale with score/level, and pay out once', () => {
  const d1 = buildDailyMissions('2026-12-27', 0, 1);
  const d2 = buildDailyMissions('2026-12-28', 0, 1);
  assert.equal(d1.length, 4);
  assert.equal(d2.length, 4);
  assert.notDeepEqual(d1.map((m) => m.id), d2.map((m) => m.id), 'quests should rotate on a new day');

  const high = buildDailyMissions('2026-12-27', 60, 10);
  assert.ok(high[0].target > d1[0].target, 'higher score/level should scale quest targets');
  assert.ok(high[0].reward > d1[0].reward, 'higher score/level should scale quest rewards');

  const save = createDefaultSave();
  const eng = new BottleShootEngine({ save, now: () => Date.UTC(2026, 11, 27, 12) });
  const list = eng.getMissionList();
  const first = list[0];
  save.missionProgress[first.metric] = first.target;
  const before = save.coins;
  const res = eng.claimMission(first.id);
  assert.equal(res.ok, true);
  assert.equal(save.coins, before + first.reward);
  assert.equal(eng.claimMission(first.id).ok, false);
});

test('boosters use free token first then coins (+2 bullets, laser, slowmo)', () => {
  const save = createDefaultSave();
  save.coins = 100;
  save.tokens = { ammo: 1, laser: 0, slowmo: 0 };
  const eng = new BottleShootEngine({ save, rng: makeRng([0]) });
  eng.startNewGame('classic');
  eng.triggerAction();
  const startAmmo = eng.ammo;

  // Uses free ammo token
  assert.equal(eng.useBooster('ammo').ok, true);
  assert.equal(save.tokens.ammo, 0);
  assert.equal(save.coins, 100);
  assert.equal(eng.ammo, startAmmo + 2);

  // Buys laser with coins (40)
  assert.equal(eng.useBooster('laser').ok, true);
  assert.equal(eng.laserActive, true);
  assert.equal(save.coins, 60);

  // Buys slow-mo with coins (50)
  assert.equal(eng.useBooster('slowmo').ok, true);
  assert.equal(eng.slowMoTimer, 8.0);
  assert.equal(save.coins, 10);
});

test('laser and slowmo block repeated clicks while active with zero extra coin or token drain', () => {
  const save = createDefaultSave();
  save.coins = 200;
  save.tokens = { ammo: 0, laser: 1, slowmo: 1 };
  const eng = new BottleShootEngine({ save, rng: makeRng([0]) });
  eng.startNewGame('classic');
  eng.triggerAction();

  // First laser uses token; rapid repeat taps must fail without spending coins
  assert.equal(eng.useBooster('laser').ok, true);
  assert.equal(save.tokens.laser, 0);
  assert.equal(eng.useBooster('laser').reason, 'already_active');
  assert.equal(eng.useBooster('laser').reason, 'already_active');
  assert.equal(save.coins, 200);

  // First slowmo uses token; rapid repeat taps must fail while timer > 0
  assert.equal(eng.useBooster('slowmo').ok, true);
  assert.equal(save.tokens.slowmo, 0);
  assert.equal(eng.useBooster('slowmo').reason, 'already_active');
  assert.equal(eng.useBooster('slowmo').reason, 'already_active');
  assert.equal(save.coins, 200);

  // Once slowmo expires, it can be purchased again
  eng.slowMoTimer = 0;
  assert.equal(eng.useBooster('slowmo').ok, true);
  assert.equal(save.coins, 150);
  assert.equal(eng.useBooster('slowmo').reason, 'already_active');
  assert.equal(save.coins, 150);

  // Next stage resets laser so it can be used again
  eng._loadStage(2);
  assert.equal(eng.laserActive, false);
  assert.equal(eng.useBooster('laser').ok, true);
  assert.equal(save.coins, 110);
});

test('ad-based revive requires 1 ad normally and 2 ads at score >= 25 or stage >= 50', () => {
  assert.equal(getReviveAdsRequired(10, 5), 1);
  assert.equal(getReviveAdsRequired(25, 5), 2);
  assert.equal(getReviveAdsRequired(10, 50), 2);

  const save = createDefaultSave();
  save.coins = 0; // Revive must work with 0 coins via ads!
  const eng = new BottleShootEngine({ save, rng: makeRng([0]) });
  eng.startNewGame('classic');
  eng.triggerAction();
  eng.score = 10;
  eng.ammo = 0;
  eng.bullets = [];
  for (let i = 0; i < 40; i++) eng.step(1 / 60);
  assert.equal(eng.screen, SCREENS.GAMEOVER);

  const rNoAd = eng.reviveRun({ viaAd: false });
  assert.equal(rNoAd.ok, false);
  assert.equal(rNoAd.reason, 'needs_ad');

  const r = eng.reviveRun({ viaAd: true });
  assert.equal(r.ok, true);
  assert.equal(r.revived, true);
  assert.equal(eng.screen, SCREENS.PLAYING);
  assert.equal(eng.ammo, 3);
  assert.equal(save.coins, 0);
  assert.equal(eng.reviveUsed, true);

  // High score (25+) or Stage 50+ requires 2 ads
  const eng2 = new BottleShootEngine({ save: createDefaultSave(), rng: makeRng([0]) });
  eng2.startNewGame('classic');
  eng2.triggerAction();
  eng2.score = 26;
  eng2.ammo = 0;
  eng2.bullets = [];
  for (let i = 0; i < 40; i++) eng2.step(1 / 60);
  assert.equal(eng2.screen, SCREENS.GAMEOVER);
  assert.equal(eng2.getReviveStatus().required, 2);

  const step1 = eng2.reviveRun({ viaAd: true });
  assert.equal(step1.ok, true);
  assert.equal(step1.revived, false);
  assert.equal(step1.watched, 1);
  assert.equal(eng2.screen, SCREENS.GAMEOVER);

  const step2 = eng2.reviveRun({ viaAd: true });
  assert.equal(step2.ok, true);
  assert.equal(step2.revived, true);
  assert.equal(eng2.screen, SCREENS.PLAYING);
  assert.equal(eng2.ammo, 3);
});

test('+2 bullets booster allows 2 coin buys per stage then switches to rewarded ad', () => {
  const save = createDefaultSave();
  save.tokens = { ammo: 0, laser: 0, slowmo: 0 };
  save.coins = 200;
  const eng = new BottleShootEngine({ save, rng: makeRng([0]) });
  eng.startNewGame('classic');
  eng.triggerAction();
  const baseAmmo = eng.ammo;

  assert.equal(AMMO_COIN_LIMIT_PER_STAGE, 2);
  assert.equal(eng.getAmmoBoosterState().mode, 'coin');
  assert.equal(eng.useBooster('ammo').ok, true);
  assert.equal(eng.useBooster('ammo').ok, true);
  assert.equal(save.coins, 140);
  assert.equal(eng.ammo, baseAmmo + 4);

  // 3rd attempt in same stage requires ad even though player still has coins!
  assert.equal(eng.getAmmoBoosterState().mode, 'ad');
  assert.equal(eng.useBooster('ammo').reason, 'needs_ad');
  assert.equal(eng.useBooster('ammo', { viaAd: true }).ok, true);
  assert.equal(save.coins, 140);
  assert.equal(eng.ammo, baseAmmo + 6);

  // Next stage resets coin limit
  eng._loadStage(2);
  assert.equal(eng.getAmmoBoosterState().mode, 'coin');
});

test('combo shots award exact escalating coins: 2x=+5, 3x=+10, 4x=+20, 5x=+40', () => {
  const save = createDefaultSave();
  const combos = [];
  const eng = new BottleShootEngine({ save, rng: makeRng([0]), onEvent: (e) => { if (e.type === 'combo') combos.push([e.combo, e.coins]); } });
  eng.startNewGame('classic');
  eng.screen = SCREENS.PLAYING;
  const hit = () => eng._addScoreAndStreak({ type: 'normal', x: 320, y: 199 }, 1, 10);
  hit(); // 1st hit (no combo bonus yet)
  hit(); // 2x combo -> +5
  hit(); // 3x combo -> +10
  hit(); // 4x combo -> +20
  hit(); // 5x combo -> +40
  assert.deepEqual(combos, [[2, 5], [3, 10], [4, 20], [5, 40]]);
  assert.equal(eng.pendingRunCoins, 75);
});

test('gold bonus bottle grants +12 coins and +3 score; ammo bottle grants +2 bullets', () => {
  const save = createDefaultSave();
  save.coins = 0;
  const eng = new BottleShootEngine({ save, rng: makeRng([0]) });
  eng.startNewGame('classic');
  const topDist = 320 - (TRACK.left + TRACK.cornerRadius); // exact top-center (320, 199)
  const bottomDist = TRACK_PERIMETER / 2 + topDist; // exact bottom-center (320, 922)
  const topPos = sampleTrack(topDist);
  const botPos = sampleTrack(bottomDist);
  eng.enemySpeed = 0; // keep stationary during aimed hit test
  eng.targets = [
    { id: 1, type: 'gold', dist: topDist, x: topPos.x, y: topPos.y, angleDeg: topPos.angleDeg, scale: 1, radius: 36, hp: 1, maxHp: 1, variant: 0, alive: true, hitShake: 0 },
    { id: 2, type: 'ammo', dist: bottomDist, x: botPos.x, y: botPos.y, angleDeg: botPos.angleDeg, scale: 1, radius: 36, hp: 1, maxHp: 1, variant: 0, alive: true, hitShake: 0 },
  ];
  eng.screen = SCREENS.PLAYING;
  eng.ammo = 6;
  eng.gunAngleDeg = 270; // aim straight UP at gold bottle
  eng.fire();
  for (let i = 0; i < 15; i++) eng.step(1 / 60);
  assert.equal(eng.score, 3);
  assert.ok(eng.pendingRunCoins >= 12);
  // Only achievement rewards (first_shot + gold_hunter = 60) hit save.coins directly; run coins stay pending for 2X Ad!
  const beforeClaim = save.coins;
  const doubled = eng.claimRunCoins({ doubled: true });
  assert.equal(doubled.ok, true);
  assert.equal(save.coins, beforeClaim + doubled.base * 2);
  assert.equal(eng.pendingRunCoins, 0);

  eng.fireCooldownTimer = 0;
  eng.gunAngleDeg = 90; // aim straight DOWN at ammo bottle
  eng.fire();
  for (let i = 0; i < 15; i++) eng.step(1 / 60);
  assert.equal(eng.ammo, 6); // 6 - 1 - 1 + 2 = 6
});

test('localStorage v2 persistence round-trips all new retention fields', () => {
  const mem = makeMemoryStorage();
  const data = createDefaultSave();
  data.coins = 333;
  data.playerLevel = 4;
  data.xp = 27;
  data.dailyStreak = 3;
  data.tokens = { ammo: 2, laser: 1, slowmo: 3 };
  persistSave(data, mem);
  const loaded = loadSave(mem);
  assert.equal(loaded.coins, 333);
  assert.equal(loaded.playerLevel, 4);
  assert.equal(loaded.dailyStreak, 3);
  assert.deepEqual(loaded.tokens, { ammo: 2, laser: 1, slowmo: 3 });
});

test('6 difficulty tiers escalate monotonically with unbounded speed and gun rotation mult', () => {
  assert.equal(getDifficultyTier(1).id, 'warmup');
  assert.equal(getDifficultyTier(3).id, 'rising');
  assert.equal(getDifficultyTier(7).id, 'sharp');
  assert.equal(getDifficultyTier(13).id, 'danger');
  assert.equal(getDifficultyTier(21).id, 'nightmare');
  assert.equal(getDifficultyTier(31).id, 'hell');

  const s1 = resolveStageWave(1, makeRng([0]));
  const s6 = resolveStageWave(6, makeRng([0]));
  const s12 = resolveStageWave(12, makeRng([0]));
  const s20 = resolveStageWave(20, makeRng([0]));
  const s30 = resolveStageWave(30, makeRng([0]));
  const s50 = resolveStageWave(50, makeRng([0]));

  assert.ok(s6.speed > s1.speed);
  assert.ok(s12.speed > s6.speed);
  assert.ok(s20.speed > s12.speed);
  assert.ok(s30.speed > s20.speed);
  assert.ok(s50.speed > s30.speed);
  assert.ok(s50.gunRotMult > s30.gunRotMult && s30.gunRotMult > s12.gunRotMult && s12.gunRotMult > s1.gunRotMult);
  assert.ok(s50.bossHpBonus > 0);
  assert.ok(s50.extraRed >= 2);
});

test('every stage 1..60 guarantees solvable ammo and honors equipped gun full magazine', () => {
  const save = createDefaultSave();
  const eng = new BottleShootEngine({ save, rng: makeRng([0.25, 0.75, 0.5]) });
  for (let st = 1; st <= 60; st++) {
    eng._loadStage(st);
    const totalHp = eng.targets.filter((t) => t.type !== 'red').reduce((acc, t) => acc + t.hp, 0);
    assert.ok(eng.maxAmmo >= totalHp, `Stage ${st} ammo ${eng.maxAmmo} < totalHp ${totalHp}`);
    assert.ok(eng.maxAmmo >= eng.currentGun.ammo, `Stage ${st} must honor gun magazine ${eng.currentGun.ammo}`);
  }
  // Golden Sovereign (12 ammo in Shop) must deliver its FULL 12 bullets when equipped!
  save.unlockedGuns = [0, 11];
  eng.gunIndex = 11;
  eng._loadStage(1);
  assert.equal(eng.maxAmmo, 12, `Golden Sovereign must give full 12 bullets, got ${eng.maxAmmo}`);
});

test('armored 2-HP bottle cracks on first hit and shatters on second hit', () => {
  const save = createDefaultSave();
  const events = [];
  const eng = new BottleShootEngine({ save, rng: makeRng([0]), onEvent: (e) => events.push(e) });
  eng.startNewGame('classic');
  const topDist = 320 - (TRACK.left + TRACK.cornerRadius);
  const pos = sampleTrack(topDist);
  eng.enemySpeed = 0;
  eng.targets = [
    { id: 1, type: 'armored', dist: topDist, x: pos.x, y: pos.y, angleDeg: pos.angleDeg, scale: 1, radius: 36, hp: 2, maxHp: 2, dir: 1, ghost: false, alpha: 1, variant: 0, alive: true, hitShake: 0 },
  ];
  eng.screen = SCREENS.PLAYING;
  eng.ammo = 6;
  eng.gunAngleDeg = 270;
  eng.fire();
  for (let i = 0; i < 15; i++) eng.step(1 / 60);
  assert.equal(eng.targets[0].alive, true);
  assert.equal(eng.targets[0].hp, 1);
  assert.ok(events.some((e) => e.type === 'armored_hit'));

  eng.fireCooldownTimer = 0;
  eng.gunAngleDeg = 270;
  eng.fire();
  for (let i = 0; i < 15; i++) eng.step(1 / 60);
  assert.equal(eng.targets[0].alive, false);
});

test('nightmare auto-flip reverses track direction after flipInterval', () => {
  const save = createDefaultSave();
  const eng = new BottleShootEngine({ save, rng: makeRng([0]) });
  eng.startNewGame('classic');
  eng._loadStage(25);
  eng.screen = SCREENS.PLAYING;
  assert.ok(eng.flipInterval > 0);
  const initialDir = eng.trackDir;
  for (let i = 0; i < Math.ceil((eng.flipInterval + 0.5) * 60); i++) {
    eng.step(1 / 60);
  }
  assert.equal(eng.trackDir, -initialDir);
});

test('classic stages have no countdown timer even at high difficulty tiers', () => {
  const save = createDefaultSave();
  const eng = new BottleShootEngine({ save, rng: makeRng([0]) });
  eng.startNewGame('classic');
  for (const st of [6, 13, 22, 31, 50]) {
    eng._loadStage(st);
    assert.equal(eng.stageTimerMax, 0, `Stage ${st} should have no per-stage countdown timer`);
    assert.equal(eng.stageTimer, 0);
  }
});

test('ghost target smoothly oscillates alpha between 0.24 and 1.0', () => {
  const save = createDefaultSave();
  const eng = new BottleShootEngine({ save, rng: makeRng([0]) });
  eng.startNewGame('classic');
  eng.targets = [
    { id: 1, type: 'normal', dist: 100, x: 200, y: 199, angleDeg: 90, scale: 1, radius: 36, hp: 1, maxHp: 1, dir: 1, ghost: true, phaseOffset: 0, alpha: 1, variant: 0, alive: true, hitShake: 0 },
  ];
  eng.screen = SCREENS.PLAYING;
  const alphas = [];
  for (let i = 0; i < 120; i++) {
    eng.step(1 / 60);
    alphas.push(eng.targets[0].alpha);
  }
  assert.ok(Math.min(...alphas) < 0.35);
  assert.ok(Math.max(...alphas) > 0.9);
});

test('difficulty tier multiplier scales XP earned in Hell vs Warmup', () => {
  const s1 = createDefaultSave();
  const e1 = new BottleShootEngine({ save: s1, rng: makeRng([0]) });
  e1.startNewGame('classic');
  e1._loadStage(1);
  const t1 = { id: 1, type: 'normal', x: 320, y: 199, hp: 1, maxHp: 1, alive: true, variant: 0 };
  e1._handleTargetHit(t1, { x: 320, y: 199 });

  const s2 = createDefaultSave();
  const e2 = new BottleShootEngine({ save: s2, rng: makeRng([0]) });
  e2.startNewGame('classic');
  e2._loadStage(35);
  const t2 = { id: 2, type: 'normal', x: 320, y: 199, hp: 1, maxHp: 1, alive: true, variant: 0 };
  e2._handleTargetHit(t2, { x: 320, y: 199 });

  assert.ok(s2.xp > s1.xp * 2, `Hell XP (${s2.xp}) should be >= 2x Warmup XP (${s1.xp})`);
});

test('stage 8+ reverses gun spin direction on every shot (gunFlipOnFire)', () => {
  const save = createDefaultSave();
  const eng = new BottleShootEngine({ save, rng: makeRng([0]) });
  eng.startNewGame('classic');
  eng._loadStage(8);
  eng.screen = SCREENS.PLAYING;
  assert.equal(eng.gunFlipOnFire, true);
  assert.equal(eng.gunDir, 1);
  eng.fire();
  assert.equal(eng.gunDir, -1);
  eng.fireCooldownTimer = 0;
  eng.fire();
  assert.equal(eng.gunDir, 1);
});

test('missing a shot on stage 4+ triggers panic speed surge penalty', () => {
  const save = createDefaultSave();
  const events = [];
  const eng = new BottleShootEngine({ save, rng: makeRng([0]), onEvent: (e) => events.push(e) });
  eng.startNewGame('classic');
  eng._loadStage(4);
  eng.screen = SCREENS.PLAYING;
  eng.targets = [
    { id: 1, type: 'normal', dist: 0, x: 101, y: 199, angleDeg: 90, scale: 1, radius: 28, hp: 1, maxHp: 1, dir: 1, ghost: false, alpha: 1, variant: 0, alive: true, hitShake: 0 },
  ];
  eng.enemySpeed = 0;
  eng.gunAngleDeg = 90; // shoot straight down at empty space
  eng.fire();
  for (let i = 0; i < 20; i++) eng.step(1 / 60);
  assert.ok(eng.missSurgeTimer > 0.5);
  assert.ok(events.some((e) => e.type === 'miss' && e.penalized));
});

test('boss can enrages at <= 50% HP and increases orbit speed', () => {
  const save = createDefaultSave();
  const events = [];
  const eng = new BottleShootEngine({ save, rng: makeRng([0]), onEvent: (e) => events.push(e) });
  eng.startNewGame('classic');
  eng._loadStage(6);
  const boss = { id: 9, type: 'boss', x: 320, y: 199, hp: 4, maxHp: 6, enraged: false, alive: true, variant: 0 };
  eng._handleTargetHit(boss, { x: 320, y: 199 });
  assert.equal(boss.hp, 3);
  assert.equal(boss.enraged, true);
  assert.ok(events.some((e) => e.type === 'boss_enraged'));
});

test('armory browsing does not auto-equip and equip selects gun cleanly', () => {
  const save = createDefaultSave();
  save.unlockedGuns = [0, 1];
  const eng = new BottleShootEngine({ save, rng: makeRng([0]) });
  eng.openArmory();
  eng.stepArmory(1);
  assert.equal(eng.armoryIndex, 1);
  assert.equal(eng.gunIndex, 0); // browsing alone must NOT auto-equip
  const res = eng.tryUnlockOrSelectGun(eng.armoryIndex);
  assert.equal(res.ok, true);
  assert.equal(res.action, 'selected');
  assert.equal(eng.gunIndex, 1);
  assert.equal(save.selectedGun, 1);
});

test('rewarded ad grants +150 coins, enforces cooldown and daily limit', () => {
  let clock = 1_700_000_000_000;
  const save = createDefaultSave();
  save.coins = 0;
  const eng = new BottleShootEngine({ save, now: () => clock });
  const r1 = eng.claimAdReward();
  assert.equal(r1.ok, true);
  assert.equal(save.coins, 150);
  // Immediate retry blocked by cooldown
  assert.equal(eng.claimAdReward().ok, false);
  // After cooldown, allowed up to dailyLimit (5)
  for (let i = 0; i < 4; i++) {
    clock += 60_000;
    assert.equal(eng.claimAdReward().ok, true);
  }
  assert.equal(save.coins, 750);
  clock += 60_000;
  const over = eng.claimAdReward();
  assert.equal(over.ok, false);
  assert.equal(over.reason, 'daily_limit');
});

test('storage round-trips rewarded ad counters cleanly', () => {
  const mem = makeMemoryStorage();
  const data = createDefaultSave();
  data.adRewardDate = '2026-12-27';
  data.adsWatchedToday = 3;
  data.lastAdWatchedAt = 123456789;
  data.missionSeedBestScore = 42;
  data.missionSeedLevel = 6;
  data.missionProgress.goldHits = 2;
  data.missionProgress.stagesCleared = 5;
  persistSave(data, mem);
  const loaded = loadSave(mem);
  assert.equal(loaded.adRewardDate, '2026-12-27');
  assert.equal(loaded.adsWatchedToday, 3);
  assert.equal(loaded.lastAdWatchedAt, 123456789);
  assert.equal(loaded.missionSeedBestScore, 42);
  assert.equal(loaded.missionSeedLevel, 6);
  assert.equal(loaded.missionProgress.goldHits, 2);
  assert.equal(loaded.missionProgress.stagesCleared, 5);
});

test('bullet spawn follows gun barrel muzzle offset (zero laser parallax miss)', async () => {
  const fs = await import('node:fs');
  const meta = JSON.parse(fs.readFileSync(new URL('../assets/guns/meta.json', import.meta.url), 'utf8'));
  const getMuzzle = (gun, scale = 1.0) => {
    const m = meta[gun.slug];
    const targetW = gun.style === 'carbine' || gun.style === 'repeater' ? 196 : gun.style === 'longbarrel' || gun.style === 'golden' ? 182 : 162;
    const s = (targetW / m.width) * scale;
    return { x: (m.muzzleX - m.pivotX) * s, y: (m.muzzleY - m.pivotY) * s };
  };

  for (const [gunIdx, scale] of [[0, 0.90], [0, 0.78], [1, 0.96], [2, 0.90], [8, 0.85], [11, 0.66]]) {
    const save = createDefaultSave();
    save.unlockedGuns = [0, 1, 2, 8, 11];
    const eng = new BottleShootEngine({ save, rng: makeRng([0]) });
    eng.setGunMuzzleOffsetProvider(getMuzzle);
    eng.gunIndex = gunIdx;
    eng.startNewGame('classic');
    eng.screen = SCREENS.PLAYING;
    eng.enemySpeed = 0;

    const mo = getMuzzle(GUNS[gunIdx], 1.0);
    const bottleX = GUN_CENTER.x + mo.y;
    const topDist = bottleX - (TRACK.left + TRACK.cornerRadius);
    const pos = sampleTrack(topDist);
    eng.targets = [
      { id: 1, type: 'normal', dist: topDist, x: pos.x, y: pos.y, angleDeg: pos.angleDeg, scale, radius: 28 * scale, hp: 1, maxHp: 1, dir: 1, ghost: false, alpha: 1, variant: 0, alive: true, hitShake: 0 },
    ];
    eng.gunAngleDeg = 270;
    eng.fire();
    for (let i = 0; i < 15; i++) eng.step(1 / 60);
    assert.equal(eng.targets[0].alive, false, `${GUNS[gunIdx].slug} (scale ${scale}) missed dead-center laser target!`);
  }
});

test('revive followed by second 2X coin claim preserves cumulative runCoins total', () => {
  const save = createDefaultSave();
  save.coins = 50;
  const eng = new BottleShootEngine({ save, rng: makeRng([0]) });
  eng.startNewGame('classic');
  eng.screen = SCREENS.PLAYING;
  eng._awardCoins({ x: 320, y: 200 }, 100);
  eng._triggerGameOver('ammo');
  const first = eng.claimRunCoins({ doubled: true });
  assert.equal(first.ok, true);
  assert.equal(eng.runCoins, 200);
  assert.equal(save.coins, 250);

  eng.reviveRun({ viaAd: true });
  eng._awardCoins({ x: 320, y: 200 }, 10);
  eng._triggerGameOver('ammo');
  const second = eng.claimRunCoins({ doubled: true });
  assert.equal(second.ok, true);
  assert.equal(second.amount, 20);
  assert.equal(eng.runCoins, 220, 'cumulative runCoins must not drop after revive + 2X');
  assert.equal(save.coins, 270);
});

test('pendingRunCoins recover safely into bank on reload via storage migration', () => {
  const mem = makeMemoryStorage();
  const data = createDefaultSave();
  data.coins = 100;
  data.pendingRunCoins = 75;
  persistSave(data, mem);
  const loaded = loadSave(mem);
  assert.equal(loaded.coins, 175);
  assert.equal(loaded.pendingRunCoins, 0);
});

test('hell stage 48 spawns requested extraRed traps even on dense wave templates', () => {
  const save = createDefaultSave();
  const eng = new BottleShootEngine({ save, rng: makeRng([0.99]) });
  eng._loadStage(48);
  const redCount = eng.targets.filter((t) => t.type === 'red').length;
  // target18 has 2 base reds + 2 extraRed on stage 48
  assert.ok(redCount >= 4, `Expected >= 4 red targets on Stage 48 target18, got ${redCount}`);
});

test('daily streak resets to Day 1 after missing a day and Day 7 toast mentions ammo token', () => {
  const save = createDefaultSave();
  save.dailyStreak = 4;
  save.lastDailyClaimDate = '2026-12-20';
  const eng = new BottleShootEngine({ save, now: () => new Date(2026, 11, 27, 12).getTime() });
  assert.equal(eng.getNextDailyDay(), 1, 'Missed days should reset streak to Day 1');
  const claimed = eng.claimDailyReward();
  assert.equal(claimed.day, 1);

  const toasts = [];
  const save7 = createDefaultSave();
  save7.dailyStreak = 6;
  save7.lastDailyClaimDate = '2026-12-26';
  const eng7 = new BottleShootEngine({
    save: save7,
    now: () => new Date(2026, 11, 27, 12).getTime(),
    onEvent: (e) => { if (e.type === 'toast') toasts.push(e.text); },
  });
  eng7.claimDailyReward();
  assert.ok(toasts.some((t) => /AMMO/i.test(t)), `Day 7 toast should mention bonus ammo token, got: ${toasts}`);
});

test('top-tier guns have competitive fire cooldowns and snappy recoil settle (< 0.6s)', () => {
  assert.ok(GUNS[10].cooldown <= 0.14, `Ironclad Carbine cooldown too slow: ${GUNS[10].cooldown}`);
  assert.ok(GUNS[11].cooldown <= 0.12, `Golden Sovereign cooldown too slow: ${GUNS[11].cooldown}`);

  for (const gunIdx of [0, 1, 2, 10, 11]) {
    const save = createDefaultSave();
    save.unlockedGuns = [0, 1, 2, 10, 11];
    const eng = new BottleShootEngine({ save, rng: makeRng([0]) });
    eng.gunIndex = gunIdx;
    eng.startNewGame('classic');
    eng.screen = SCREENS.PLAYING;
    eng.fire();
    let ticks = 0;
    while (eng.recoilPhase !== 0 && ticks < 120) {
      eng.step(1 / 60);
      ticks++;
    }
    assert.ok(ticks / 60 <= 0.6, `${GUNS[gunIdx].slug} recoil took ${(ticks / 60).toFixed(2)}s (> 0.6s)`);
  }
});

test('battle mode awards run coins on combo/gold hits so boosters and 2X stay consistent', () => {
  const save = createDefaultSave();
  const eng = new BottleShootEngine({ save, rng: makeRng([0]) });
  eng.startNewGame('battle');
  eng.screen = SCREENS.PLAYING;
  eng._addScoreAndStreak({ type: 'normal', x: 320, y: 199 }, 1, 10);
  eng._addScoreAndStreak({ type: 'normal', x: 320, y: 199 }, 1, 10);
  assert.equal(eng.pendingRunCoins, 5);
});

test('themes offer 6 distinct color palettes and always change on every new game and themeShift', () => {
  assert.ok(THEMES.length >= 6, `expected >= 6 themes, got ${THEMES.length}`);
  assert.equal(new Set(THEMES.map((t) => t.name)).size, THEMES.length);
  assert.equal(new Set(THEMES.map((t) => t.skyTop)).size, THEMES.length);

  const eng = new BottleShootEngine({ save: createDefaultSave(), rng: makeRng([0]) });
  const seen = new Set();
  let prev = eng.themeId;
  for (let i = 0; i < THEMES.length; i++) {
    eng.startNewGame('classic');
    assert.notEqual(eng.themeId, prev, `run ${i + 1} repeated themeId ${prev}`);
    seen.add(eng.themeId);
    prev = eng.themeId;
  }
  assert.equal(seen.size, THEMES.length, 'should rotate cleanly across all themes');

  // Verify random draws also never repeat the current theme back-to-back
  const randEng = new BottleShootEngine({ save: createDefaultSave(), rng: makeRng([0.0, 0.99, 0.42, 0.77, 0.15]) });
  let lastId = randEng.themeId;
  for (let i = 0; i < 8; i++) {
    randEng.startNewGame('classic');
    assert.notEqual(randEng.themeId, lastId);
    lastId = randEng.themeId;
  }

  // Stage 5 triggers themeShift across all THEMES
  const beforeShift = eng.themeId;
  eng._loadStage(5);
  assert.equal(eng.themeId, (beforeShift + 1) % THEMES.length);
});

