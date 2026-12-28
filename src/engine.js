// Upgraded headless game simulation engine for Bottle Shoot (100% deterministic & testable).
// Features:
// - Smooth continuous 360° rotation + 3-phase spin-kick recoil (no flipping!)
// - Fast 0.42s stage-clear flow & accelerated multi-hit armored target progression (Stage 3+)
// - Target types: normal, red (instant fail unless revived), gold (+12 coins), ammo (+2 bullets), boss (multi-hit can)
// - Retention systems: 7-day Daily Rewards, Lucky Spin Wheel, Daily Missions, XP/Rank Levels,
//   Fire Fever multiplier, Achievements, Tactical Boosters (+2 Bullets, Laser Sight, Slow-Mo), Revive!

import {
  ACHIEVEMENTS,
  AD_REWARD_CONFIG,
  AMMO_COIN_LIMIT_PER_STAGE,
  BOOSTERS,
  BOTTLE_VARIANTS,
  BULLET_CONFIG,
  DAILY_REWARDS,
  GUNS,
  GUN_CENTER,
  LOGICAL_HEIGHT,
  LOGICAL_WIDTH,
  SPIN_PRIZES,
  THEMES,
  TRACK_PERIMETER,
  WAVE_TEMPLATES,
  buildDailyMissions,
  computeSolvableAmmo,
  getDifficultyTier,
  getRankTitle,
  getReviveAdsRequired,
  resolveStageWave,
  sampleTrack,
  xpForLevel,
} from './data.js';
import { createDefaultSave, todayKey } from './storage.js';

export const SCREENS = Object.freeze({
  TITLE: 'title',
  GUNS: 'guns',
  READY: 'ready',
  PLAYING: 'playing',
  STAGE_CLEAR: 'stage_clear',
  PAUSED: 'paused',
  GAMEOVER: 'gameover',
});

export class BottleShootEngine {
  constructor(options = {}) {
    this.rng = options.rng || Math.random;
    this.now = options.now || Date.now;
    this.onEvent = options.onEvent || (() => {});
    this.save = options.save || createDefaultSave();

    this.screen = SCREENS.TITLE;
    this.mode = 'classic';
    this.stage = 1;
    this.themeId = 0;
    this.score = 0;
    this.runCoins = 0;
    this.settledRunCoins = 0;
    this.pendingRunCoins = 0;
    this.runCoinsSettled = false;
    this._gunMuzzleOffsetProvider = null;
    this.scorePower = 1; // Streak multiplier counter (1..10)
    this.shotsFired = 0;
    this.shotsHit = 0;
    this.gameOverReason = '';
    this.reviveUsed = false;
    this.reviveAdsWatched = 0;
    this.reviveAdsRequired = 1;
    this.ammoCoinPurchasesThisStage = 0;

    // Active tactical boosters
    this.laserActive = false;
    this.slowMoTimer = 0; // seconds remaining

    // Battle mode 59s timer
    this.battleTimer = 59;
    this._lastTimerSecond = 59;

    // Continuous 360° rotating firearm
    this.gunIndex = this.save.selectedGun || 0;
    this.gunAngleDeg = 0;
    this.gunSpeedDeg = GUNS[this.gunIndex].baseRotSpeed;
    this.recoilPhase = 0;
    this.recoilHoldTimer = 0;
    this.fireCooldownTimer = 0;
    this.muzzleKick = 0;
    this.ammo = GUNS[this.gunIndex].ammo;
    this.maxAmmo = GUNS[this.gunIndex].ammo;

    // Timing & transitions (snappy 0.42s stage clear!)
    this.stageClearTimer = 0;
    this.outOfAmmoTimer = 0;
    this.stageBannerTimer = 0;
    this.stageBannerText = '';
    this.stageBannerType = 'info';
    this.armoryIndex = this.gunIndex;

    // Entities
    this.targets = [];
    this.bullets = [];
    this.nextId = 1;
    this.trackSlideOffset = 0;
    this.enemySpeed = 220;
    this.bossEmojiTimer = 0;

    // Escalating challenge state (v4 hardcore)
    this.difficultyTier = getDifficultyTier(1);
    this.gunRotMult = 1.0;
    this.gunDir = 1; // 1 = default baseRotSpeed sign (CCW), -1 = reversed (CW)
    this.gunFlipOnFire = false;
    this.missPenalty = false;
    this.missSurgeTimer = 0;
    this.trackDir = 1;
    this.flipInterval = 0;
    this.flipTimer = 0;
    this.speedPulse = false;
    this.pulsePhase = 0;
    this.pulseFactor = 1;
    this.stageTimer = 0;
    this.stageTimerMax = 0;
    this._lastStageTimerSec = 0;
    this.reverseFlash = 0;
    this.activeModifiers = [];

    // Visual juice hooks
    this.shakeTime = 0;
    this.shakeIntensity = 0;
    this.hitStopTimer = 0;
    this.redFlash = 0;
    this.stageScale = 1;
    this.feverFlash = 0;

    this._ensureDailyMissionsReset();
  }

  get currentGun() { return GUNS[this.gunIndex] || GUNS[0]; }
  get armoryGun() { return GUNS[this.armoryIndex] || GUNS[0]; }
  isGunUnlocked(index) { return this.save.unlockedGuns.includes(index); }

  setGunMuzzleOffsetProvider(fn) {
    this._gunMuzzleOffsetProvider = typeof fn === 'function' ? fn : null;
  }

  get feverTier() {
    if (this.scorePower >= 8) return 3; // FEVER MAX streak active
    if (this.scorePower >= 5) return 2; // ON FIRE streak active
    if (this.scorePower >= 3) return 1; // Combo streak active
    return 0;
  }

  // ---------- Retention: Daily Login Reward ----------
  canClaimDaily() {
    return this.save.lastDailyClaimDate !== todayKey(this.now());
  }

  _isDailyStreakAlive() {
    if (!this.save.lastDailyClaimDate || !this.save.dailyStreak) return false;
    const today = todayKey(this.now());
    const yesterday = todayKey(this.now() - 86_400_000);
    return this.save.lastDailyClaimDate === today || this.save.lastDailyClaimDate === yesterday;
  }

  getNextDailyDay() {
    if (!this.canClaimDaily()) return Math.max(1, this.save.dailyStreak || 1);
    const activeStreak = this._isDailyStreakAlive() ? (this.save.dailyStreak || 0) : 0;
    return (activeStreak % 7) + 1;
  }

  claimDailyReward() {
    if (!this.canClaimDaily()) return { ok: false, reason: 'already_claimed' };
    const nextDay = this.getNextDailyDay();
    const reward = DAILY_REWARDS[nextDay - 1] || DAILY_REWARDS[0];
    this.save.dailyStreak = nextDay;
    this.save.lastDailyClaimDate = todayKey(this.now());
    this.save.coins += reward.coins;
    let bonusMsg = '';
    if (reward.bonusToken && this.save.tokens) {
      this.save.tokens[reward.bonusToken] = (this.save.tokens[reward.bonusToken] || 0) + 1;
      bonusMsg = ` + 1 ${reward.bonusToken.toUpperCase()} Token`;
    }
    this.onEvent({ type: 'save' });
    this.onEvent({ type: 'sound', cue: 'stage-clear' });
    this.onEvent({ type: 'toast', text: `Day ${nextDay} Reward: +${reward.coins} Coins${bonusMsg}!` });
    return { ok: true, day: nextDay, reward };
  }

  // ---------- Retention: Spin-to-Win Lucky Wheel (1 Free/Day -> Rewarded Ad) ----------
  canFreeSpin() {
    return this.save.lastFreeSpinDate !== todayKey(this.now());
  }

  spinWheel({ viaAd = false } = {}) {
    const isFree = this.canFreeSpin();
    if (!isFree && !viaAd) {
      return { ok: false, reason: 'needs_ad' };
    }
    if (isFree) {
      this.save.lastFreeSpinDate = todayKey(this.now());
    }
    const index = Math.floor(this.rng() * SPIN_PRIZES.length) % SPIN_PRIZES.length;
    const prize = SPIN_PRIZES[index];
    if (prize.type === 'coins') {
      this.save.coins += prize.value;
    } else if (prize.type === 'token') {
      this.save.tokens[prize.token] = (this.save.tokens[prize.token] || 0) + prize.value;
    }
    this.onEvent({ type: 'save' });
    return { ok: true, isFree, viaAd: !isFree && viaAd, index, prize };
  }

  spinWheelWithAd() {
    return this.spinWheel({ viaAd: true });
  }

  // ---------- Retention: Daily Missions (Rotate Daily + Score/Level Scaled) ----------
  _ensureDailyMissionsReset() {
    const key = todayKey(this.now());
    if (this.save.missionDate !== key) {
      this.save.missionDate = key;
      this.save.missionSeedBestScore = this.save.bestScore || 0;
      this.save.missionSeedLevel = this.save.playerLevel || 1;
      this.save.missionProgress = { bottles: 0, bestStage: 0, bestStreak: 0, bossKills: 0, goldHits: 0, stagesCleared: 0 };
      this.save.claimedMissions = [];
    }
  }

  getActiveMissionDefs() {
    this._ensureDailyMissionsReset();
    return buildDailyMissions(
      this.save.missionDate,
      this.save.missionSeedBestScore || 0,
      this.save.missionSeedLevel || 1,
    );
  }

  getMissionList() {
    const defs = this.getActiveMissionDefs();
    return defs.map((m) => {
      const progress = Math.min(m.target, this.save.missionProgress[m.metric] || 0);
      const claimed = this.save.claimedMissions.includes(m.id);
      return { ...m, progress, completed: progress >= m.target, claimed };
    });
  }

  claimMission(missionId) {
    const defs = this.getActiveMissionDefs();
    const m = defs.find((x) => x.id === missionId);
    if (!m) return { ok: false, reason: 'invalid' };
    if (this.save.claimedMissions.includes(missionId)) return { ok: false, reason: 'claimed' };
    const progress = this.save.missionProgress[m.metric] || 0;
    if (progress < m.target) return { ok: false, reason: 'incomplete' };
    this.save.claimedMissions.push(missionId);
    this.save.coins += m.reward;
    this.onEvent({ type: 'save' });
    this.onEvent({ type: 'sound', cue: 'coin', streak: 4 });
    this.onEvent({ type: 'toast', text: `Quest Complete: +${m.reward} Coins!` });
    return { ok: true, reward: m.reward };
  }

  getUnclaimedRewardCount() {
    let count = this.canClaimDaily() ? 1 : 0;
    if (this.canFreeSpin()) count += 1;
    count += this.getMissionList().filter((m) => m.completed && !m.claimed).length;
    return count;
  }

  // ---------- Retention: AdMob-Ready Rewarded Video Ads ----------
  _ensureAdCounterReset() {
    const key = todayKey(this.now());
    if (this.save.adRewardDate !== key) {
      this.save.adRewardDate = key;
      this.save.adsWatchedToday = 0;
    }
  }

  getAdRewardStatus() {
    this._ensureAdCounterReset();
    const watched = this.save.adsWatchedToday || 0;
    const remaining = Math.max(0, AD_REWARD_CONFIG.dailyLimit - watched);
    const elapsedSec = Math.floor((this.now() - (this.save.lastAdWatchedAt || 0)) / 1000);
    const cooldownLeftSec = (this.save.lastAdWatchedAt || 0) > 0
      ? Math.max(0, AD_REWARD_CONFIG.cooldownSeconds - elapsedSec)
      : 0;
    return {
      canWatch: remaining > 0 && cooldownLeftSec === 0,
      remaining,
      dailyLimit: AD_REWARD_CONFIG.dailyLimit,
      cooldownLeftSec,
      rewardCoins: AD_REWARD_CONFIG.rewardCoins,
    };
  }

  claimAdReward() {
    const st = this.getAdRewardStatus();
    if (st.remaining <= 0) return { ok: false, reason: 'daily_limit' };
    if (st.cooldownLeftSec > 0) return { ok: false, reason: 'cooldown', cooldownLeftSec: st.cooldownLeftSec };
    this.save.adsWatchedToday = (this.save.adsWatchedToday || 0) + 1;
    this.save.lastAdWatchedAt = this.now();
    this.save.coins += AD_REWARD_CONFIG.rewardCoins;
    this.onEvent({ type: 'save' });
    this.onEvent({ type: 'sound', cue: 'stage-clear' });
    this.onEvent({ type: 'toast', text: `Ad Reward: +${AD_REWARD_CONFIG.rewardCoins} Coins!` });
    return { ok: true, reward: AD_REWARD_CONFIG.rewardCoins, status: this.getAdRewardStatus() };
  }

  // ---------- Retention: Tactical Boosters (+2 Hybrid Coin -> Rewarded Ad) ----------
  getAmmoBoosterState() {
    const owned = this.save.tokens.ammo || 0;
    const coinRemaining = Math.max(0, AMMO_COIN_LIMIT_PER_STAGE - this.ammoCoinPurchasesThisStage);
    const price = BOOSTERS.ammo.price;
    if (owned > 0) return { mode: 'token', owned, coinRemaining, price };
    if (coinRemaining > 0 && this.save.coins >= price) return { mode: 'coin', owned: 0, coinRemaining, price };
    return { mode: 'ad', owned: 0, coinRemaining, price };
  }

  useBooster(id, { viaAd = false } = {}) {
    const def = BOOSTERS[id];
    if (!def) return { ok: false, reason: 'invalid' };
    if (this.screen !== SCREENS.PLAYING && this.screen !== SCREENS.READY) {
      return { ok: false, reason: 'state' };
    }
    if (id === 'laser' && this.laserActive) return { ok: false, reason: 'already_active' };
    if (id === 'slowmo' && this.slowMoTimer > 0) return { ok: false, reason: 'already_active' };

    if (id === 'ammo') {
      if (!viaAd) {
        const owned = this.save.tokens.ammo || 0;
        if (owned > 0) {
          this.save.tokens.ammo = owned - 1;
        } else if (this.ammoCoinPurchasesThisStage < AMMO_COIN_LIMIT_PER_STAGE && this.save.coins >= def.price) {
          this.save.coins -= def.price;
          this.ammoCoinPurchasesThisStage += 1;
        } else {
          return {
            ok: false,
            reason: 'needs_ad',
            coinRemaining: Math.max(0, AMMO_COIN_LIMIT_PER_STAGE - this.ammoCoinPurchasesThisStage),
          };
        }
      }
    } else {
      const owned = this.save.tokens[id] || 0;
      if (owned > 0) {
        this.save.tokens[id] = owned - 1;
      } else if (this.save.coins >= def.price) {
        this.save.coins -= def.price;
      } else {
        this.onEvent({ type: 'sound', cue: 'vib-lock' });
        this.onEvent({ type: 'insufficient_coins' });
        return { ok: false, reason: 'coins' };
      }
    }

    if (id === 'ammo') {
      this.ammo += 2;
      this.maxAmmo = Math.max(this.maxAmmo, this.ammo);
      this.outOfAmmoTimer = 0;
      this.onEvent({ type: 'toast', text: viaAd ? 'AD BONUS: +2 BULLETS!' : '+2 EXTRA BULLETS!' });
    } else if (id === 'laser') {
      this.laserActive = true;
      this.onEvent({ type: 'toast', text: 'LASER SIGHT ACTIVE!' });
    } else if (id === 'slowmo') {
      this.slowMoTimer = 8.0;
      this.onEvent({ type: 'toast', text: 'SLOW-MO FOCUS · 8s!' });
    }

    this.onEvent({ type: 'save' });
    this.onEvent({ type: 'sound', cue: 'boost' });
    this.onEvent({ type: 'booster', id, viaAd });
    return { ok: true, id, viaAd };
  }

  // ---------- Retention: Ad-Based Revive (1 Ad normally; 2 Ads at Score >= 25 or Stage >= 50) ----------
  getReviveStatus() {
    const available = this.screen === SCREENS.GAMEOVER && !this.reviveUsed && !(this.gameOverReason === 'timeout' && this.mode === 'battle');
    const required = getReviveAdsRequired(this.score, this.stage);
    return {
      available,
      required,
      watched: this.reviveAdsWatched,
      remaining: Math.max(0, required - this.reviveAdsWatched),
    };
  }

  reviveRun({ viaAd = true } = {}) {
    if (this.screen !== SCREENS.GAMEOVER || this.reviveUsed || (this.gameOverReason === 'timeout' && this.mode === 'battle')) {
      return { ok: false, reason: 'unavailable' };
    }
    const required = getReviveAdsRequired(this.score, this.stage);
    this.reviveAdsRequired = required;
    if (!viaAd) {
      return { ok: false, reason: 'needs_ad', required, watched: this.reviveAdsWatched };
    }
    this.reviveAdsWatched += 1;
    if (this.reviveAdsWatched < required) {
      this.onEvent({ type: 'sound', cue: 'touch-new' });
      this.onEvent({ type: 'revive_progress', watched: this.reviveAdsWatched, required });
      this.onEvent({ type: 'toast', text: `Ad ${this.reviveAdsWatched}/${required} complete! Watch 1 more to revive.` });
      return { ok: true, revived: false, watched: this.reviveAdsWatched, required };
    }

    this.reviveUsed = true;
    this.reviveAdsWatched = 0;
    this.ammo = Math.max(3, this.ammo + 3);
    this.maxAmmo = Math.max(this.maxAmmo, this.ammo);
    this.outOfAmmoTimer = 0;
    this.redFlash = 0;
    this.slowMoTimer = 2.5; // Brief mercy slow-mo after reviving!
    if (this.stageTimerMax > 0) this.stageTimer = Math.max(this.stageTimer, 6.0);

    // Ensure at least one shootable target remains
    const shootable = this.targets.filter((t) => t.alive && t.type !== 'red');
    if (shootable.length === 0) {
      this.stage += 1;
      this._loadStage(this.stage);
    }

    this.screen = SCREENS.PLAYING;
    this.onEvent({ type: 'save' });
    this.onEvent({ type: 'sound', cue: 'boost' });
    this.onEvent({ type: 'toast', text: 'REVIVED! +3 BULLETS' });
    this.onEvent({ type: 'screen', screen: this.screen });
    return { ok: true, revived: true, watched: required, required };
  }

  // ---------- XP & Achievements ----------
  _grantXp(amount) {
    this.save.xp = (this.save.xp || 0) + amount;
    let leveled = false;
    while (this.save.xp >= xpForLevel(this.save.playerLevel)) {
      this.save.xp -= xpForLevel(this.save.playerLevel);
      this.save.playerLevel += 1;
      this.save.coins += 20;
      leveled = true;
    }
    if (leveled) {
      const rank = getRankTitle(this.save.playerLevel);
      this.onEvent({ type: 'sound', cue: 'level-up' });
      this.onEvent({ type: 'level_up', level: this.save.playerLevel, rank });
      this.onEvent({ type: 'toast', text: `LEVEL ${this.save.playerLevel} (${rank})! +20 Coins` });
    }
    this.onEvent({ type: 'save' });
  }

  _unlockAchievement(id) {
    if (this.save.achievements.includes(id)) return;
    const ach = ACHIEVEMENTS.find((a) => a.id === id);
    if (!ach) return;
    this.save.achievements.push(id);
    this.save.coins += ach.reward;
    this.onEvent({ type: 'save' });
    this.onEvent({ type: 'toast', text: `Badge: ${ach.name} (+${ach.reward} Coins)` });
  }

  // ---------- Mode / Navigation ----------
  selectMode(mode) { this.mode = mode === 'battle' ? 'battle' : 'classic'; }

  openTitle() {
    this.screen = SCREENS.TITLE;
    this.targets = [];
    this.bullets = [];
    this.redFlash = 0;
    this.laserActive = false;
    this.slowMoTimer = 0;
    this.onEvent({ type: 'screen', screen: this.screen });
  }

  openArmory() {
    this.armoryIndex = this.gunIndex;
    this.screen = SCREENS.GUNS;
    this.onEvent({ type: 'sound', cue: 'touch-new' });
    this.onEvent({ type: 'screen', screen: this.screen });
  }

  stepArmory(delta) {
    const next = Math.max(0, Math.min(GUNS.length - 1, this.armoryIndex + delta));
    if (next === this.armoryIndex) return false;
    this.armoryIndex = next;
    this.onEvent({ type: 'sound', cue: 'touch-new' });
    this.onEvent({ type: 'armory_change', index: next });
    return true;
  }

  tryUnlockOrSelectGun(index = this.armoryIndex) {
    const gun = GUNS[index];
    if (!gun) return { ok: false, reason: 'invalid' };
    if (this.isGunUnlocked(index)) {
      this.gunIndex = index;
      this.save.selectedGun = index;
      this.onEvent({ type: 'save' });
      this.onEvent({ type: 'sound', cue: 'load-gun-new' });
      this.onEvent({ type: 'toast', text: `Equipped ${gun.name}!` });
      return { ok: true, action: 'selected', gun };
    }
    if (this.save.coins >= gun.price) {
      this.save.coins -= gun.price;
      this.save.unlockedGuns = [...this.save.unlockedGuns, index].sort((a, b) => a - b);
      this.gunIndex = index;
      this.save.selectedGun = index;
      if (this.save.unlockedGuns.length >= 3) this._unlockAchievement('collector_3');
      this.onEvent({ type: 'save' });
      this.onEvent({ type: 'sound', cue: 'load-gun-new' });
      this.onEvent({ type: 'gun_unlocked', gun });
      this.onEvent({ type: 'toast', text: `Unlocked ${gun.name}!` });
      return { ok: true, action: 'unlocked', gun };
    }
    this.onEvent({ type: 'sound', cue: 'vib-lock' });
    this.onEvent({ type: 'insufficient_coins', gun });
    return { ok: false, reason: 'coins', needed: gun.price - this.save.coins };
  }

  startNewGame(mode = this.mode) {
    this.mode = mode === 'battle' ? 'battle' : 'classic';
    if (!this.isGunUnlocked(this.gunIndex)) this.gunIndex = 0;
    this.stage = 1;
    this.score = 0;
    this.runCoins = 0;
    this.settledRunCoins = 0;
    this.pendingRunCoins = 0;
    this.save.pendingRunCoins = 0;
    this.runCoinsSettled = false;
    this.scorePower = 1;
    this.shotsFired = 0;
    this.shotsHit = 0;
    this.gameOverReason = '';
    this.reviveUsed = false;
    this.reviveAdsWatched = 0;
    this.reviveAdsRequired = 1;
    this.ammoCoinPurchasesThisStage = 0;
    this.laserActive = false;
    this.slowMoTimer = 0;
    this.battleTimer = 59;
    this._lastTimerSecond = 59;
    this.gunAngleDeg = 0;
    this.gunSpeedDeg = this.currentGun.baseRotSpeed;
    this.recoilPhase = 0;
    this.recoilHoldTimer = 0;
    this.fireCooldownTimer = 0;
    this.muzzleKick = 0;
    this.outOfAmmoTimer = 0;
    this.redFlash = 0;
    this.shakeTime = 0;
    this.hitStopTimer = 0;
    if (THEMES.length > 1) {
      const offset = 1 + Math.floor(this.rng() * (THEMES.length - 1));
      this.themeId = (this.themeId + offset) % THEMES.length;
    }

    this._loadStage(this.stage);
    this.screen = SCREENS.READY;
    this.onEvent({ type: 'sound', cue: 'load-gun-new' });
    this.onEvent({ type: 'screen', screen: this.screen });
  }

  pause() {
    if (this.screen === SCREENS.PLAYING) {
      this.screen = SCREENS.PAUSED;
      this.onEvent({ type: 'sound', cue: 'touch-new' });
      this.onEvent({ type: 'screen', screen: this.screen });
    }
  }

  resume() {
    if (this.screen === SCREENS.PAUSED) {
      this.screen = SCREENS.PLAYING;
      this.onEvent({ type: 'sound', cue: 'touch-new' });
      this.onEvent({ type: 'screen', screen: this.screen });
    }
  }

  _loadStage(stageNum) {
    const info = resolveStageWave(stageNum, this.rng);
    const tpl = WAVE_TEMPLATES[info.wave] || WAVE_TEMPLATES.enemy11;
    if (info.themeShift) this.themeId = (this.themeId + 1) % THEMES.length;

    this.difficultyTier = info.tier;
    this.gunRotMult = info.gunRotMult;
    this.gunDir = 1;
    this.gunFlipOnFire = Boolean(info.gunFlipOnFire);
    this.missPenalty = Boolean(info.missPenalty);
    this.missSurgeTimer = 0;
    this.trackDir = info.direction;
    this.flipInterval = info.flipInterval;
    this.flipTimer = info.flipInterval;
    this.speedPulse = info.speedPulse;
    this.pulsePhase = 0;
    this.pulseFactor = 1;
    this.stageTimer = info.stageTimer;
    this.stageTimerMax = info.stageTimer;
    this._lastStageTimerSec = Math.ceil(info.stageTimer);
    this.reverseFlash = 0;

    this.enemySpeed = info.speed;
    this.bullets = [];
    this.outOfAmmoTimer = 0;
    this.stageClearTimer = 0;
    this.bossEmojiTimer = 3.0;
    this.trackSlideOffset = 0;
    this.stageScale = 1;
    this.laserActive = false; // laser booster lasts per stage
    this.ammoCoinPurchasesThisStage = 0;

    this.gunSpeedDeg = this.currentGun.baseRotSpeed * this.gunRotMult;
    this.recoilPhase = 0;

    if (stageNum > (this.save.missionProgress.bestStage || 0)) {
      this.save.missionProgress.bestStage = stageNum;
    }
    if (stageNum >= 10) this._unlockAchievement('stage_10');

    const rawDefs = tpl.targets.map((d) => ({ ...d }));
    // Add extra red traps into the widest open gaps in Endless Hell (stages 37+)
    for (let i = 0; i < (info.extraRed || 0); i++) {
      let bestF = -1;
      let bestGap = -1;
      for (let cand = 0; cand < 36; cand++) {
        const f = ((cand + 0.5) / 36 + i * 0.031) % 1;
        let minGap = 1;
        for (const d of rawDefs) {
          const df = Math.abs(d.frac - f);
          minGap = Math.min(minGap, Math.min(df, 1 - df));
        }
        if (minGap > bestGap) {
          bestGap = minGap;
          bestF = f;
        }
      }
      if (bestF >= 0 && bestGap >= 0.09) {
        rawDefs.push({ frac: bestF, type: 'red', opposite: i % 2 === 0, scale: 0.90 });
      }
    }

    let totalHpNeeded = 0;
    this.targets = rawDefs.map((def, idx) => {
      const dist = (def.frac * TRACK_PERIMETER) % TRACK_PERIMETER;
      const pos = sampleTrack(dist);
      const isBoss = def.type === 'boss';
      const isArmored = def.type === 'armored';
      const hp = isBoss
        ? Math.min(16, (def.hp || 2) + (info.bossHpBonus || 0))
        : isArmored
          ? (def.hp || 2)
          : 1;
      if (def.type !== 'red') totalHpNeeded += hp;
      const ghost = Boolean(def.ghost || (info.ghostMode && def.type === 'normal' && idx % 2 === 0));
      const variantIdx = isBoss
        ? (def.variant ?? 0)
        : Math.floor(this.rng() * BOTTLE_VARIANTS.length) % BOTTLE_VARIANTS.length;
      const finalScale = (def.scale ?? 1) * (isBoss ? 1 : (info.targetScaleMult ?? 1));
      return {
        id: this.nextId++,
        type: def.type, // 'normal' | 'red' | 'gold' | 'ammo' | 'armored' | 'boss'
        dist,
        x: pos.x,
        y: pos.y,
        angleDeg: pos.angleDeg,
        scale: finalScale,
        radius: isBoss ? 46 : 28 * finalScale,
        hp,
        maxHp: hp,
        dir: def.opposite ? -1 : 1,
        opposite: Boolean(def.opposite),
        ghost,
        enraged: false,
        phaseOffset: idx * 1.9,
        alpha: 1,
        variant: variantIdx,
        alive: true,
        hitShake: 0,
        emojiText: null,
        emojiTimer: 0,
      };
    });

    // Guarantee every escalating wave is fair and solvable!
    this.maxAmmo = computeSolvableAmmo(this.currentGun.ammo, totalHpNeeded, info.ammoBuffer);
    this.ammo = this.maxAmmo;

    const mods = [];
    if (this.flipInterval > 0) mods.push({ id: 'flip', label: 'FLIP' });
    else if (this.trackDir < 0) mods.push({ id: 'rev', label: 'REV' });
    if (this.speedPulse) mods.push({ id: 'pulse', label: 'PULSE' });
    if (this.targets.some((t) => t.opposite)) mods.push({ id: 'opp', label: '2-LANE' });
    if (this.targets.some((t) => t.type === 'armored')) mods.push({ id: 'armor', label: 'SHIELD' });
    if (this.targets.some((t) => t.ghost)) mods.push({ id: 'ghost', label: 'GHOST' });
    if (this.stageTimerMax > 0) mods.push({ id: 'timer', label: `${Math.round(this.stageTimerMax)}s` });
    if (this.gunFlipOnFire) mods.push({ id: 'spin', label: 'SPIN ⇄' });
    this.activeModifiers = mods;

    const hasRed = this.targets.some((t) => t.type === 'red');
    const hasBoss = this.targets.some((t) => t.type === 'boss');
    const hasArmor = this.targets.some((t) => t.type === 'armored');
    if (hasBoss) {
      const bossCount = this.targets.filter((t) => t.type === 'boss').length;
      const boss = this.targets.find((t) => t.type === 'boss');
      this.stageBannerText = bossCount > 1 ? `TWIN BOSS · ${this.difficultyTier.name}` : `ARMORED TARGET · ${boss.maxHp} HITS`;
      this.stageBannerType = 'boss';
      this.stageBannerTimer = 2.0;
    } else if (hasArmor) {
      this.stageBannerText = 'SHIELDED BOTTLES · 2 HITS!';
      this.stageBannerType = 'boss';
      this.stageBannerTimer = 1.8;
    } else if (this.flipInterval > 0 && stageNum === 5) {
      this.stageBannerText = '⇄ AUTO-FLIP ORBIT!';
      this.stageBannerType = 'warning';
      this.stageBannerTimer = 2.0;
    } else if (hasRed) {
      this.stageBannerText = "DON'T HIT THE RED BOTTLE!";
      this.stageBannerType = 'warning';
      this.stageBannerTimer = 1.8;
    } else if (stageNum > 1) {
      this.stageBannerText = `STAGE ${stageNum} · ${this.difficultyTier.name}`;
      this.stageBannerType = 'info';
      this.stageBannerTimer = 1.1;
    } else {
      this.stageBannerTimer = 0;
    }

    this.onEvent({ type: 'stage_loaded', stage: stageNum, isBoss: hasBoss, hasRed, themeId: this.themeId, tier: this.difficultyTier });
  }

  triggerAction() {
    if (this.screen === SCREENS.READY) {
      this.screen = SCREENS.PLAYING;
      this.onEvent({ type: 'screen', screen: this.screen });
      this.onEvent({ type: 'sound', cue: 'touch-new' });
      return { action: 'started' };
    }
    if (this.screen !== SCREENS.PLAYING) return { action: 'ignored' };
    return this.fire();
  }

  fire() {
    if (this.screen !== SCREENS.PLAYING) return { fired: false, reason: 'state' };
    if (this.ammo <= 0) return { fired: false, reason: 'empty' };
    if (this.fireCooldownTimer > 0) return { fired: false, reason: 'cooldown' };
    if (!this.targets.some((t) => t.alive && t.type !== 'red')) return { fired: false, reason: 'cleared' };

    const gun = this.currentGun;
    this.ammo -= 1;
    this.shotsFired += 1;
    this.fireCooldownTimer = gun.cooldown;
    this.muzzleKick = 1;

    // Smooth responsive recoil kickback (no harsh 920°/s hitch or sluggish hold)
    const kickMag = Math.min(480, Math.abs(gun.recoilSpeed));
    this.recoilPhase = 1;
    this.recoilHoldTimer = 0.04;
    if (this.gunFlipOnFire) {
      // Stage 8+: cleanly flip spin direction CW <-> CCW right on trigger pull
      this.gunDir *= -1;
    }
    this.gunSpeedDeg = -kickMag * this.gunDir;

    const rad = (this.gunAngleDeg * Math.PI) / 180;
    const cos = Math.cos(rad);
    const sin = Math.sin(rad);
    const mo = this._gunMuzzleOffsetProvider
      ? this._gunMuzzleOffsetProvider(gun, 1.0)
      : { x: BULLET_CONFIG.muzzleOffset, y: 0 };
    const muzzleX = GUN_CENTER.x + cos * mo.x - sin * mo.y;
    const muzzleY = GUN_CENTER.y + sin * mo.x + cos * mo.y;

    this.bullets.push({
      id: this.nextId++,
      x: muzzleX,
      y: muzzleY,
      vx: cos * BULLET_CONFIG.speed,
      vy: sin * BULLET_CONFIG.speed,
      angleRad: rad,
      color: gun.bulletColor,
      alive: true,
    });

    this.shakeTime = Math.max(this.shakeTime, 0.075);
    this.shakeIntensity = Math.max(this.shakeIntensity, gun.sound === 'short-gun-main' ? 7 : 4);

    this.onEvent({ type: 'fired', gun, x: muzzleX, y: muzzleY, angleRad: rad, ammo: this.ammo });
    this.onEvent({ type: 'sound', cue: gun.sound });
    return { fired: true, ammo: this.ammo, angleDeg: this.gunAngleDeg };
  }

  step(rawDt) {
    const dt = Math.min(Math.max(rawDt, 0), 0.05);

    if (this.shakeTime > 0) this.shakeTime = Math.max(0, this.shakeTime - dt);
    if (this.redFlash > 0) this.redFlash = Math.max(0, this.redFlash - dt * 2.5);
    if (this.feverFlash > 0) this.feverFlash = Math.max(0, this.feverFlash - dt * 2.2);
    if (this.reverseFlash > 0) this.reverseFlash = Math.max(0, this.reverseFlash - dt * 2.4);
    if (this.muzzleKick > 0) this.muzzleKick = Math.max(0, this.muzzleKick - dt * 9.5);
    if (this.stageBannerTimer > 0) this.stageBannerTimer = Math.max(0, this.stageBannerTimer - dt);

    if (this.hitStopTimer > 0) {
      this.hitStopTimer = Math.max(0, this.hitStopTimer - dt);
      return;
    }

    if (this.trackSlideOffset < 1) {
      this.trackSlideOffset = Math.min(1, this.trackSlideOffset + dt * 5.2);
    }

    if (this.screen === SCREENS.READY) return;

    // Fast snappy stage-clear transition (0.42s vs old 0.82s!)
    if (this.screen === SCREENS.STAGE_CLEAR) {
      this.stageClearTimer += dt;
      this.stageScale = Math.max(0.9, 1 - this.stageClearTimer * 0.24);
      if (this.stageClearTimer >= 0.42) {
        this.stage += 1;
        this._grantXp(22);
        this._loadStage(this.stage);
        this.screen = SCREENS.PLAYING;
        this.onEvent({ type: 'sound', cue: 'load-gun-new' });
        this.onEvent({ type: 'screen', screen: this.screen });
      }
      return;
    }

    if (this.screen !== SCREENS.PLAYING) return;

    // Slow-Mo time dilation factor
    let timeScale = 1;
    if (this.slowMoTimer > 0) {
      this.slowMoTimer = Math.max(0, this.slowMoTimer - dt);
      timeScale = 0.55;
    }
    const worldDt = dt * timeScale;

    if (this.fireCooldownTimer > 0) {
      this.fireCooldownTimer = Math.max(0, this.fireCooldownTimer - dt);
    }

    if (this.mode === 'battle') {
      this.battleTimer = Math.max(0, this.battleTimer - dt);
      const sec = Math.ceil(this.battleTimer);
      if (sec !== this._lastTimerSecond && sec <= 10 && sec > 0) {
        this.onEvent({ type: 'sound', cue: 'timer-tick' });
      }
      this._lastTimerSecond = sec;
      if (this.battleTimer <= 0) {
        this._triggerGameOver('timeout');
        return;
      }
    }

    // Per-stage countdown timer in Nightmare / Endless Hell
    if (this.stageTimerMax > 0) {
      this.stageTimer = Math.max(0, this.stageTimer - dt);
      const stSec = Math.ceil(this.stageTimer);
      if (stSec !== this._lastStageTimerSec && stSec <= 5 && stSec > 0) {
        this.onEvent({ type: 'sound', cue: 'timer-tick' });
      }
      this._lastStageTimerSec = stSec;
      if (this.stageTimer <= 0) {
        this._triggerGameOver('timeout');
        return;
      }
    }

    // Dynamic track auto-flip (CW <-> CCW)
    if (this.flipInterval > 0) {
      this.flipTimer -= worldDt;
      if (this.flipTimer <= 0) {
        this.flipTimer = this.flipInterval;
        this.trackDir *= -1;
        this.reverseFlash = 1.0;
        this.onEvent({ type: 'sound', cue: 'wheel-tick' });
        this.onEvent({ type: 'toast', text: '⇄ REVERSE!' });
      }
    }

    // Speed pulse, miss penalty surge & enraged boss boost
    if (this.missSurgeTimer > 0) this.missSurgeTimer = Math.max(0, this.missSurgeTimer - dt);
    this.pulsePhase += worldDt * 2.4;
    this.pulseFactor = this.speedPulse ? 1 + Math.sin(this.pulsePhase) * 0.40 : 1;
    const surgeMult = this.missSurgeTimer > 0 ? 1.45 : 1;
    const hasEnragedBoss = this.targets.some((t) => t.alive && t.type === 'boss' && t.enraged);
    const enrageMult = hasEnragedBoss ? 1.32 : 1;

    // Smooth continuous 360° gun rotation
    this._updateGunRotation(worldDt);

    for (const t of this.targets) {
      if (!t.alive) continue;
      const moveDir = (t.dir ?? 1) * this.trackDir;
      t.dist = (t.dist + this.enemySpeed * this.pulseFactor * surgeMult * enrageMult * moveDir * worldDt) % TRACK_PERIMETER;
      const pos = sampleTrack(t.dist);
      t.x = pos.x;
      t.y = pos.y;
      t.angleDeg = pos.angleDeg;
      if (t.ghost) {
        t.alpha = 0.24 + 0.76 * (0.5 + 0.5 * Math.sin(this.pulsePhase * 1.9 + (t.phaseOffset || 0)));
      } else {
        t.alpha = 1;
      }
      if (t.hitShake > 0) t.hitShake = Math.max(0, t.hitShake - dt * 5);
      if (t.emojiTimer > 0) {
        t.emojiTimer = Math.max(0, t.emojiTimer - dt);
        if (t.emojiTimer === 0) t.emojiText = null;
      }
    }

    const aliveBoss = this.targets.find((t) => t.alive && t.type === 'boss');
    if (aliveBoss) {
      this.bossEmojiTimer -= dt;
      if (this.bossEmojiTimer <= 0) {
        this.bossEmojiTimer = 3.2;
        aliveBoss.emojiText = ['smirk', 'wink', 'tongue'][Math.floor(this.rng() * 3) % 3];
        aliveBoss.emojiTimer = 1.1;
      }
    }

    // Bullets always stay snappy even in slow-mo!
    this._updateBullets(dt);

    const remainingShootable = this.targets.filter((t) => t.alive && t.type !== 'red');
    if (remainingShootable.length === 0 && this.screen === SCREENS.PLAYING) {
      this.bullets = [];
      this.screen = SCREENS.STAGE_CLEAR;
      this.stageClearTimer = 0;
      this.save.missionProgress.stagesCleared = (this.save.missionProgress.stagesCleared || 0) + 1;
      this.onEvent({ type: 'save' });
      this.onEvent({ type: 'sound', cue: 'stage-clear' });
      this.onEvent({ type: 'stage_clear', stage: this.stage, score: this.score });
      return;
    }

    if (this.ammo <= 0 && this.bullets.length === 0 && remainingShootable.length > 0) {
      this.outOfAmmoTimer += dt;
      if (this.outOfAmmoTimer >= 0.5) {
        this._triggerGameOver('ammo');
      }
    }
  }

  _updateGunRotation(dt) {
    const gun = this.currentGun;
    const dir = this.gunDir || 1;
    const baseSpeed = gun.baseRotSpeed * (this.gunRotMult || 1) * dir;
    const tickScale = dt * 60;

    if (this.recoilPhase === 1) {
      this.recoilHoldTimer -= dt;
      if (this.recoilHoldTimer <= 0) this.recoilPhase = 2;
    } else if (this.recoilPhase === 2) {
      const mag = Math.abs(this.gunSpeedDeg);
      const targetMag = Math.abs(baseSpeed);
      if (mag > targetMag) {
        const decel = mag > 300 ? Math.max(gun.decelStep1, 28) : mag > 200 ? 16 : 10;
        const nextMag = Math.max(targetMag, mag - decel * tickScale);
        this.gunSpeedDeg = Math.sign(baseSpeed) * nextMag;
        if (nextMag <= targetMag) {
          this.gunSpeedDeg = baseSpeed;
          this.recoilPhase = 0;
        }
      } else {
        this.gunSpeedDeg = baseSpeed;
        this.recoilPhase = 0;
      }
    } else {
      this.gunSpeedDeg = baseSpeed;
    }

    this.gunAngleDeg = (this.gunAngleDeg + this.gunSpeedDeg * dt) % 360;
    if (this.gunAngleDeg < 0) this.gunAngleDeg += 360;
  }

  _updateBullets(dt) {
    for (const b of this.bullets) {
      if (!b.alive) continue;
      const prevX = b.x;
      const prevY = b.y;
      const speed = Math.hypot(b.vx, b.vy);
      const nextSpeed = Math.min(6200, speed + BULLET_CONFIG.accel * dt);
      const factor = speed > 0 ? nextSpeed / speed : 1;
      b.vx *= factor;
      b.vy *= factor;
      b.x += b.vx * dt;
      b.y += b.vy * dt;

      for (const t of this.targets) {
        if (!t.alive) continue;
        const hitDist = this._pointToSegmentDist(t.x, t.y, prevX, prevY, b.x, b.y);
        if (hitDist <= t.radius + BULLET_CONFIG.hitRadiusBonus) {
          b.alive = false;
          this._handleTargetHit(t, b);
          break;
        }
      }

      if (b.alive && (b.x < -30 || b.x > LOGICAL_WIDTH + 30 || b.y < -30 || b.y > LOGICAL_HEIGHT + 30)) {
        b.alive = false;
        this.scorePower = 1;
        const penalized = this.missPenalty;
        if (penalized) {
          this.missSurgeTimer = 1.3;
          this.redFlash = Math.max(this.redFlash, 0.22);
          this.shakeTime = Math.max(this.shakeTime, 0.08);
          this.shakeIntensity = Math.max(this.shakeIntensity, 4);
        }
        this.onEvent({ type: 'miss', penalized, x: Math.max(0, Math.min(LOGICAL_WIDTH, b.x)), y: Math.max(0, Math.min(LOGICAL_HEIGHT, b.y)) });
      }
    }
    this.bullets = this.bullets.filter((b) => b.alive);
  }

  _handleTargetHit(target, bullet) {
    this.shotsHit += 1;

    if (target.type === 'red') {
      target.alive = false;
      this.redFlash = 1;
      this.shakeTime = 0.4;
      this.shakeIntensity = 15;
      this.onEvent({ type: 'sound', cue: 'bottle-smash4', streak: 1 });
      this.onEvent({ type: 'sound', cue: 'vib1' });
      this.onEvent({ type: 'target_destroyed', target, isRed: true });
      this._triggerGameOver('red');
      return;
    }

    if (target.type === 'boss') {
      target.hp -= 1;
      target.hitShake = 1;
      target.emojiText = target.hp > 0 ? 'shock' : 'dizzy';
      target.emojiTimer = 0.85;
      if (target.hp > 0 && !target.enraged && target.hp <= Math.ceil(target.maxHp * 0.5)) {
        target.enraged = true;
        this.onEvent({ type: 'boss_enraged', target });
        this.onEvent({ type: 'toast', text: 'BOSS ENRAGED! +SPEED' });
      }
      this._addScoreAndStreak(target, 1, 8);

      if (target.hp > 0) {
        this.shakeTime = 0.14;
        this.shakeIntensity = 8;
        this.onEvent({ type: 'sound', cue: 'can-hit' });
        this.onEvent({ type: 'boss_hit', target, x: bullet.x, y: bullet.y });
      } else {
        target.alive = false;
        this.hitStopTimer = 0.02;
        this.shakeTime = 0.22;
        this.shakeIntensity = 10;
        this.save.totalBossKills = (this.save.totalBossKills || 0) + 1;
        this.save.missionProgress.bossKills = (this.save.missionProgress.bossKills || 0) + 1;
        this._unlockAchievement('boss_slayer');
        this._grantXp(30);
        this.onEvent({ type: 'sound', cue: 'bottle-smash4', streak: this.scorePower });
        this.onEvent({ type: 'target_destroyed', target, isBoss: true });
        this._awardCoins(target, 8);
      }
      return;
    }

    if (target.type === 'armored' && target.hp > 1) {
      target.hp -= 1;
      target.hitShake = 1;
      this.shakeTime = 0.12;
      this.shakeIntensity = 7;
      this._addScoreAndStreak(target, 1, 10);
      this.onEvent({ type: 'sound', cue: 'can-hit' });
      this.onEvent({ type: 'armored_hit', target, x: bullet.x, y: bullet.y });
      return;
    }

    target.alive = false;
    this.shakeTime = 0.11;
    this.shakeIntensity = 6;
    this.save.totalBottles = (this.save.totalBottles || 0) + 1;
    this.save.missionProgress.bottles = (this.save.missionProgress.bottles || 0) + 1;
    this._unlockAchievement('first_shot');

    if (target.type === 'gold') {
      this._unlockAchievement('gold_hunter');
      this.save.missionProgress.goldHits = (this.save.missionProgress.goldHits || 0) + 1;
      this._addScoreAndStreak(target, 3, 24);
      this._awardCoins(target, 12);
      this.feverFlash = 0.8;
      this.onEvent({ type: 'sound', cue: 'bottle-smash4', streak: this.scorePower + 2 });
      this.onEvent({ type: 'target_destroyed', target, isGold: true });
      return;
    }

    if (target.type === 'ammo') {
      this.ammo += 2;
      this.maxAmmo = Math.max(this.maxAmmo, this.ammo);
      this.outOfAmmoTimer = 0;
      this._addScoreAndStreak(target, 1, 14);
      this.onEvent({ type: 'sound', cue: 'boost' });
      this.onEvent({ type: 'sound', cue: 'bottle-smash4', streak: this.scorePower });
      this.onEvent({ type: 'target_destroyed', target, isAmmo: true });
      this.onEvent({ type: 'toast', text: '+2 BONUS BULLETS!' });
      return;
    }

    this._addScoreAndStreak(target, 1, 12);
    this.onEvent({ type: 'sound', cue: 'bottle-smash4', streak: this.scorePower });
    this.onEvent({ type: 'target_destroyed', target, isRed: false, isBoss: false });
  }

  _addScoreAndStreak(target, basePoints, xpGain) {
    this.score += basePoints;
    this.scorePower = Math.min(10, this.scorePower + 1);
    if (this.scorePower > (this.save.missionProgress.bestStreak || 0)) {
      this.save.missionProgress.bestStreak = this.scorePower;
    }
    if (this.scorePower >= 5) {
      this._unlockAchievement('fever_5');
      this.feverFlash = 0.55;
    }

    const tierMult = this.difficultyTier ? this.difficultyTier.mult : 1;
    this._grantXp(Math.round(xpGain * tierMult));

    // Exact combo coin escalation: 2x -> +5, 3x -> +10, 4x -> +20, 5x -> +40, 6x+ -> +50
    const combo = Math.max(0, this.scorePower - 1);
    let comboCoins = 0;
    if (combo >= 2) {
      comboCoins = Math.min(50, 5 * Math.pow(2, combo - 2));
      this._awardCoins(target, comboCoins);
      this.onEvent({ type: 'combo', combo, coins: comboCoins, x: target.x, y: target.y });
    }

    if (this.mode === 'classic' && this.score > this.save.bestScore) {
      this.save.bestScore = this.score;
      this.onEvent({ type: 'save' });
    } else if (this.mode === 'battle' && this.score > this.save.battleBest) {
      this.save.battleBest = this.score;
      this.onEvent({ type: 'save' });
    }

    this.onEvent({
      type: 'score',
      score: this.score,
      scorePower: this.scorePower,
      combo,
      comboCoins,
      feverTier: this.feverTier,
      x: target.x,
      y: target.y,
    });
  }

  _awardCoins(target, amount) {
    this.pendingRunCoins += amount;
    this.runCoins = this.settledRunCoins + this.pendingRunCoins;
    this.save.pendingRunCoins = this.pendingRunCoins;
    this.runCoinsSettled = false;
    this.onEvent({ type: 'coin_earned', amount, streak: this.scorePower, x: target.x, y: target.y });
    this.onEvent({ type: 'save' });
  }

  claimRunCoins({ doubled = false } = {}) {
    if (this.runCoinsSettled || this.pendingRunCoins <= 0) {
      return { ok: false, amount: 0, doubled: false };
    }
    const base = this.pendingRunCoins;
    const amount = doubled ? base * 2 : base;
    this.save.coins += amount;
    this.settledRunCoins += amount;
    this.pendingRunCoins = 0;
    this.save.pendingRunCoins = 0;
    this.runCoins = this.settledRunCoins;
    this.runCoinsSettled = true;
    if (doubled) {
      this.onEvent({ type: 'sound', cue: 'stage-clear' });
      this.onEvent({ type: 'toast', text: `2X BONUS! +${amount} Coins Saved` });
    } else {
      this.onEvent({ type: 'toast', text: `+${amount} Coins Saved` });
    }
    this.onEvent({ type: 'save' });
    return { ok: true, amount, base, doubled };
  }

  _triggerGameOver(reason) {
    if (this.screen === SCREENS.GAMEOVER) return;
    this.gameOverReason = reason;
    this.reviveAdsWatched = 0;
    this.reviveAdsRequired = getReviveAdsRequired(this.score, this.stage);
    this.screen = SCREENS.GAMEOVER;
    this.bullets = [];

    if (this.mode === 'classic' && this.score > this.save.bestScore) {
      this.save.bestScore = this.score;
    } else if (this.mode === 'battle' && this.score > this.save.battleBest) {
      this.save.battleBest = this.score;
    }
    this.onEvent({ type: 'save' });
    if (reason !== 'red') this.onEvent({ type: 'sound', cue: 'vib1' });
    this.onEvent({ type: 'game_over', reason, score: this.score, stage: this.stage, runCoins: this.runCoins });
    this.onEvent({ type: 'screen', screen: this.screen });
  }

  _pointToSegmentDist(px, py, x1, y1, x2, y2) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const lenSq = dx * dx + dy * dy;
    if (lenSq === 0) return Math.hypot(px - x1, py - y1);
    const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / lenSq));
    return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
  }
}
