// Main browser controller: wires 3D gun PNG preload, smooth 360° gameplay loop,
// Daily 7-Day Rewards, Lucky Spin Wheel, Daily Missions, Boosters, Revive, XP Rank, & Armory.

import { SoundEngine } from './audio.js';
import {
  AD_REWARD_CONFIG,
  BOOSTERS,
  COIN_PACKS,
  DAILY_REWARDS,
  GUNS,
  SPIN_PRIZES,
  getRankTitle,
  xpForLevel,
} from './data.js';
import { BottleShootEngine, SCREENS } from './engine.js';
import { GameRenderer } from './renderer.js';
import { drawGun, drawSunburstCard, getGunMuzzleOffset, preloadGunAssets } from './sprites.js';
import { loadSave, persistSave } from './storage.js';

const save = loadSave();
const sound = new SoundEngine();
sound.setEnabled(save.soundEnabled, save.musicEnabled);

const canvas = document.getElementById('game-canvas');
const armoryCanvas = document.getElementById('armory-gun-canvas');
const armoryCtx = armoryCanvas.getContext('2d');
const wheelCanvas = document.getElementById('spin-wheel-canvas');
const wheelCtx = wheelCanvas.getContext('2d');

const el = {
  toast: document.getElementById('toast'),
  coinFlyLayer: document.getElementById('coin-fly-layer'),
  gameShell: document.getElementById('game-shell'),
  coinPill: document.getElementById('coin-pill'),
  coinCount: document.getElementById('coin-count'),
  runCoinPill: document.getElementById('run-coin-pill'),
  runCoinCount: document.getElementById('run-coin-count'),
  lvlBadge: document.getElementById('lvl-badge'),
  lvlRank: document.getElementById('lvl-rank'),
  xpFill: document.getElementById('xp-fill'),
  btnPause: document.getElementById('btn-pause'),
  btnSound: document.getElementById('btn-sound'),
  iconSoundOn: document.getElementById('icon-sound-on'),
  iconSoundOff: document.getElementById('icon-sound-off'),
  screenTitle: document.getElementById('screen-title'),
  screenGuns: document.getElementById('screen-guns'),
  screenPaused: document.getElementById('screen-paused'),
  screenGameover: document.getElementById('screen-gameover'),
  modalDaily: document.getElementById('modal-daily'),
  modalSpin: document.getElementById('modal-spin'),
  modalMissions: document.getElementById('modal-missions'),
  modalInventory: document.getElementById('modal-inventory'),
  modalCoins: document.getElementById('modal-coins'),
  modalAdPlayer: document.getElementById('modal-ad-player'),
  adPlayerTitle: document.getElementById('ad-player-title'),
  adPlayerNote: document.getElementById('ad-player-note'),
  bottomNav: document.getElementById('bottom-nav'),
  dotNavInv: document.getElementById('dot-nav-inv'),
  btnNavInventory: document.getElementById('btn-nav-inventory'),
  btnNavHome: document.getElementById('btn-nav-home'),
  tabShopGuns: document.getElementById('tab-shop-guns'),
  tabShopCoins: document.getElementById('tab-shop-coins'),
  tabInvCollection: document.getElementById('tab-inv-collection'),
  tabInvQuests: document.getElementById('tab-inv-quests'),
  invCollectionPane: document.getElementById('inv-collection-pane'),
  invQuestsPane: document.getElementById('inv-quests-pane'),
  invStatBottles: document.getElementById('inv-stat-bottles'),
  invStatBosses: document.getElementById('inv-stat-bosses'),
  invStatOwned: document.getElementById('inv-stat-owned'),
  invStatBadges: document.getElementById('inv-stat-badges'),
  invGunsGrid: document.getElementById('inv-guns-grid'),
  invMissionsList: document.getElementById('inv-missions-list'),
  adStatusBadge: document.getElementById('ad-status-badge'),
  adRemainingText: document.getElementById('ad-remaining-text'),
  adCoinArt: document.getElementById('ad-coin-art'),
  btnWatchAd: document.getElementById('btn-watch-ad'),
  coinPacksGrid: document.getElementById('coin-packs-grid'),
  adCountdownNum: document.getElementById('ad-countdown-num'),
  adProgressFill: document.getElementById('ad-progress-fill'),
  btnAdClaim: document.getElementById('btn-ad-claim'),
  btnAdCancel: document.getElementById('btn-ad-cancel'),
  hudOverlay: document.getElementById('hud-overlay'),
  hudScore: document.getElementById('hud-score'),
  hudStageBadge: document.getElementById('hud-stage-badge'),
  hudTierBadge: document.getElementById('hud-tier-badge'),
  hudFeverBadge: document.getElementById('hud-fever-badge'),
  stageDots: document.getElementById('stage-dots'),
  hudModRow: document.getElementById('hud-mod-row'),
  stageTimerWrap: document.getElementById('stage-timer-wrap'),
  stageTimerFill: document.getElementById('stage-timer-fill'),
  stageTimerText: document.getElementById('stage-timer-text'),
  hudTimerBadge: document.getElementById('hud-timer-badge'),
  hudAmmoPill: document.getElementById('hud-ammo-pill'),
  hudBanner: document.getElementById('hud-banner'),
  comboBurst: document.getElementById('combo-burst'),
  comboBurstTitle: document.getElementById('combo-burst-title'),
  comboBurstCoins: document.getElementById('combo-burst-coins'),
  readyPrompt: document.getElementById('ready-prompt'),
  boostAmmo: document.getElementById('boost-ammo'),
  boostLaser: document.getElementById('boost-laser'),
  boostSlowmo: document.getElementById('boost-slowmo'),
  costAmmo: document.getElementById('cost-ammo'),
  costLaser: document.getElementById('cost-laser'),
  costSlowmo: document.getElementById('cost-slowmo'),
  titleBest: document.getElementById('title-best'),
  dotDaily: document.getElementById('dot-daily'),
  dotSpin: document.getElementById('dot-spin'),
  dotMissions: document.getElementById('dot-missions'),
  modeClassic: document.getElementById('mode-classic'),
  modeBattle: document.getElementById('mode-battle'),
  btnGuns: document.getElementById('btn-guns'),
  btnOpenDaily: document.getElementById('btn-open-daily'),
  btnOpenSpin: document.getElementById('btn-open-spin'),
  btnOpenMissions: document.getElementById('btn-open-missions'),
  dailyGrid: document.getElementById('daily-grid'),
  dailySubtitle: document.getElementById('daily-subtitle'),
  btnClaimDaily: document.getElementById('btn-claim-daily'),
  btnSpinGo: document.getElementById('btn-spin-go'),
  missionsList: document.getElementById('missions-list'),
  btnGunPrev: document.getElementById('btn-gun-prev'),
  btnGunNext: document.getElementById('btn-gun-next'),
  btnUnlockGun: document.getElementById('btn-unlock-gun'),
  armoryAmmo: document.getElementById('armory-ammo'),
  armoryStats: document.getElementById('armory-stats'),
  armoryGunName: document.getElementById('armory-gun-name'),
  armoryIndexLabel: document.getElementById('armory-index-label'),
  btnResume: document.getElementById('btn-resume'),
  btnPauseRestart: document.getElementById('btn-pause-restart'),
  btnPauseHome: document.getElementById('btn-pause-home'),
  gameoverTitle: document.getElementById('gameover-title'),
  gameoverReason: document.getElementById('gameover-reason'),
  overScore: document.getElementById('over-score'),
  overBest: document.getElementById('over-best'),
  overStage: document.getElementById('over-stage'),
  overCoins: document.getElementById('over-coins'),
  btnDoubleCoins: document.getElementById('btn-double-coins'),
  btnDoubleCoinsLabel: document.getElementById('btn-double-coins-label'),
  btnRevive: document.getElementById('btn-revive'),
  btnReviveLabel: document.getElementById('btn-revive-label'),
  btnReviveBadge: document.getElementById('btn-revive-badge'),
  btnRetry: document.getElementById('btn-retry'),
  btnOverHome: document.getElementById('btn-over-home'),
};

let renderer = null;
let toastTimer = null;
let comboBurstTimer = null;
let wheelAngle = 0;
let wheelSpinning = false;
let lastAmmoMax = -1;
let lastAmmoVal = -1;
let lastScoreVal = -1;
let lastStageVal = -1;
let lastTimerSec = -1;
let lastBannerText = '';
let lastStageTimerPct = -1;
let lastStageTimerSec = -1;
let lastStageTimerUrgent = null;
let lastHasStageTimer = null;
let lastLaserActive = false;
let lastSlowSec = 0;
let saveDebounceTimer = null;
let homeTransitionTimer = null;
let isLeavingTitle = false;
let pendingCoinStorePauseRestore = false;
const isDevHost = typeof location !== 'undefined' && /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);

function scheduleSave() {
  clearTimeout(saveDebounceTimer);
  saveDebounceTimer = setTimeout(() => {
    saveDebounceTimer = null;
    persistSave(save);
  }, 150);
}
window.addEventListener('pagehide', () => {
  save.pendingRunCoins = engine.pendingRunCoins || 0;
  if (saveDebounceTimer) {
    clearTimeout(saveDebounceTimer);
    saveDebounceTimer = null;
  }
  persistSave(save);
});

function showToast(msg) {
  el.toast.textContent = msg;
  el.toast.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.toast.classList.add('hidden'), 2100);
}

function showComboBurst(combo, coins) {
  if (!el.comboBurst || !el.comboBurstTitle || !el.comboBurstCoins) return;
  const tierCls = combo >= 5 ? 'tier-5' : combo === 4 ? 'tier-4' : combo === 3 ? 'tier-3' : 'tier-2';
  el.comboBurstTitle.textContent = combo >= 5 ? `${combo}x FEVER!` : `${combo}x COMBO!`;
  el.comboBurstCoins.textContent = `+${coins} COINS`;
  el.comboBurst.className = `combo-burst ${tierCls}`;
  requestAnimationFrame(() => {
    el.comboBurst.classList.add('pop');
  });
  clearTimeout(comboBurstTimer);
  comboBurstTimer = setTimeout(() => {
    el.comboBurst.classList.add('hidden');
    el.comboBurst.classList.remove('pop');
  }, 850);
}

const engine = new BottleShootEngine({
  save,
  onEvent(ev) {
    if (ev.type === 'save') {
      scheduleSave();
      syncHeaderStats();
      syncRewardDots();
      syncBoosters();
    } else if (ev.type === 'sound') {
      sound.play(ev.cue, { streak: engine.scorePower });
    } else if (ev.type === 'combo') {
      showComboBurst(ev.combo, ev.coins);
    } else if (ev.type === 'coin_earned') {
      sound.play('coin', { streak: ev.streak || 1 });
      syncRunCoinPill(true);
    } else if (ev.type === 'insufficient_coins') {
      el.coinPill.classList.remove('shake');
      requestAnimationFrame(() => el.coinPill.classList.add('shake'));
      showToast('Not enough coins!');
    } else if (ev.type === 'toast') {
      showToast(ev.text);
    } else if (ev.type === 'screen') {
      syncScreens();
    } else if (ev.type === 'armory_change' || ev.type === 'gun_unlocked') {
      syncArmory();
    } else if (ev.type === 'game_over') {
      syncGameOver();
    }
    if (renderer) renderer.onEngineEvent(ev);
  },
});

engine.setGunMuzzleOffsetProvider(getGunMuzzleOffset);
renderer = new GameRenderer(canvas, engine);
preloadGunAssets(save.selectedGun);

window.__BOTTLE_SHOOT__ = {
  getState: () => ({
    screen: engine.screen,
    mode: engine.mode,
    stage: engine.stage,
    themeId: engine.themeId,
    score: engine.score,
    bestScore: save.bestScore,
    battleBest: save.battleBest,
    coins: save.coins,
    pendingRunCoins: engine.pendingRunCoins,
    runCoins: engine.runCoins,
    playerLevel: save.playerLevel,
    xp: save.xp,
    ammo: engine.ammo,
    maxAmmo: engine.maxAmmo,
    laserActive: engine.laserActive,
    slowMoTimer: engine.slowMoTimer,
    gunIndex: engine.gunIndex,
    gunAngleDeg: engine.gunAngleDeg,
    gunSpeedDeg: engine.gunSpeedDeg,
    gunRotMult: engine.gunRotMult,
    gunDir: engine.gunDir,
    gunFlipOnFire: engine.gunFlipOnFire,
    missSurgeTimer: engine.missSurgeTimer,
    enemySpeed: engine.enemySpeed,
    trackDir: engine.trackDir,
    speedPulse: engine.speedPulse,
    stageTimer: engine.stageTimer,
    stageTimerMax: engine.stageTimerMax,
    tier: engine.difficultyTier,
    modifiers: engine.activeModifiers.map((m) => m.label),
    battleTimer: engine.battleTimer,
    ammoBooster: engine.getAmmoBoosterState(),
    reviveStatus: engine.getReviveStatus(),
    canFreeSpin: engine.canFreeSpin(),
    missions: engine.getMissionList().map((m) => ({ id: m.id, metric: m.metric, target: m.target, reward: m.reward, label: m.label })),
    adsWatchedToday: save.adsWatchedToday || 0,
    tokens: { ...save.tokens },
    targets: engine.targets.map((t) => ({ type: t.type, x: Math.round(t.x), y: Math.round(t.y), hp: t.hp, alive: t.alive, dir: t.dir, ghost: t.ghost })),
  }),
};
if (isDevHost) {
  window.__BOTTLE_SHOOT__.jumpStage = (n) => {
    engine.stage = Math.max(1, Number(n) || 1);
    engine._loadStage(engine.stage);
    engine.screen = SCREENS.PLAYING;
    syncScreens();
    syncHud(true);
    return window.__BOTTLE_SHOOT__.getState();
  };
}

function syncSoundIcons() {
  el.iconSoundOn.classList.toggle('hidden', !save.soundEnabled);
  el.iconSoundOff.classList.toggle('hidden', save.soundEnabled);
}

function syncRunCoinPill(bump = false) {
  if (!el.runCoinPill || !el.runCoinCount) return;
  const s = engine.screen;
  const inRun = s === SCREENS.READY || s === SCREENS.PLAYING || s === SCREENS.STAGE_CLEAR || s === SCREENS.PAUSED;
  el.runCoinPill.classList.toggle('hidden', !inRun);
  if (inRun) {
    el.runCoinCount.textContent = `+${engine.pendingRunCoins || 0}`;
    if (bump) {
      el.runCoinPill.classList.remove('bump');
      requestAnimationFrame(() => el.runCoinPill.classList.add('bump'));
    }
  }
}

function syncHeaderStats(skipCoins = false) {
  if (!skipCoins) el.coinCount.textContent = String(save.coins);
  el.lvlBadge.textContent = String(save.playerLevel);
  el.lvlRank.textContent = getRankTitle(save.playerLevel);
  const ratio = Math.max(0, Math.min(1, save.xp / xpForLevel(save.playerLevel)));
  el.xpFill.style.transform = `scaleX(${ratio})`;
}

function syncRewardDots() {
  el.dotDaily.classList.toggle('hidden', !engine.canClaimDaily());
  el.dotSpin.classList.toggle('hidden', !engine.canFreeSpin());
  const hasMission = engine.getMissionList().some((m) => m.completed && !m.claimed);
  el.dotMissions.classList.toggle('hidden', !hasMission);
  if (el.dotNavInv) el.dotNavInv.classList.toggle('hidden', !hasMission);
}

// ---------- Visual Coin SVG Art & Smooth Flying Coin Collection ----------
function singleCoinSvg(size = 24) {
  return `<svg viewBox="0 0 36 36" width="${size}" height="${size}" aria-hidden="true"><circle cx="18" cy="18" r="15" fill="#d99000" stroke="#4a2e00" stroke-width="2.6"/><circle cx="18" cy="18" r="11.5" fill="#ffd93b"/><polygon points="18,10.5 20.1,15 25,15.5 21.3,18.8 22.4,23.5 18,21 13.6,23.5 14.7,18.8 11,15.5 15.9,15" fill="#c98500"/></svg>`;
}

function coinStackSvg(tier = 1) {
  if (tier >= 4) {
    // Day 7 Treasure Chest
    return `<svg viewBox="0 0 48 38" width="44" height="34" aria-hidden="true"><rect x="6" y="13" width="36" height="21" rx="4" fill="#b45309" stroke="#3b1d00" stroke-width="2.6"/><path d="M6 17c0-7 8-11 18-11s18 4 18 11z" fill="#f59e0b" stroke="#3b1d00" stroke-width="2.6"/><rect x="6" y="16" width="36" height="5" fill="#fde047" stroke="#3b1d00" stroke-width="1.8"/><rect x="20" y="14" width="8" height="10" rx="2" fill="#fff3a1" stroke="#3b1d00" stroke-width="2"/></svg>`;
  }
  if (tier === 3) {
    return `<svg viewBox="0 0 44 36" width="38" height="32" aria-hidden="true"><ellipse cx="16" cy="28" rx="9" ry="4" fill="#b87600" stroke="#3b2600" stroke-width="1.8"/><ellipse cx="16" cy="24" rx="9" ry="4" fill="#ffd93b" stroke="#3b2600" stroke-width="1.8"/><ellipse cx="28" cy="26" rx="9" ry="4" fill="#b87600" stroke="#3b2600" stroke-width="1.8"/><ellipse cx="28" cy="22" rx="9" ry="4" fill="#f5b700" stroke="#3b2600" stroke-width="1.8"/><ellipse cx="22" cy="18" rx="10" ry="4.5" fill="#b87600" stroke="#3b2600" stroke-width="1.8"/><ellipse cx="22" cy="13" rx="10" ry="4.5" fill="#ffe047" stroke="#3b2600" stroke-width="1.8"/><ellipse cx="22" cy="8.5" rx="10" ry="4.5" fill="#fff3a1" stroke="#3b2600" stroke-width="1.8"/></svg>`;
  }
  if (tier === 2) {
    return `<svg viewBox="0 0 38 34" width="32" height="30" aria-hidden="true"><ellipse cx="19" cy="26" rx="11" ry="4.8" fill="#b87600" stroke="#3b2600" stroke-width="2"/><ellipse cx="19" cy="21" rx="11" ry="4.8" fill="#f2b705" stroke="#3b2600" stroke-width="2"/><ellipse cx="19" cy="15.5" rx="11" ry="4.8" fill="#ffd93b" stroke="#3b2600" stroke-width="2"/><ellipse cx="19" cy="10.5" rx="11" ry="4.8" fill="#fff3a1" stroke="#3b2600" stroke-width="2"/></svg>`;
  }
  return singleCoinSvg(28);
}

let displayedCoinVal = save.coins;
let coinRollRaf = null;
function animateCoinCounter(fromVal, toVal) {
  if (coinRollRaf) cancelAnimationFrame(coinRollRaf);
  const start = performance.now();
  const dur = 520;
  const tick = (now) => {
    const p = Math.min(1, (now - start) / dur);
    const eased = 1 - Math.pow(1 - p, 3);
    const cur = Math.round(fromVal + (toVal - fromVal) * eased);
    el.coinCount.textContent = String(cur);
    displayedCoinVal = cur;
    if (p < 1) coinRollRaf = requestAnimationFrame(tick);
    else { displayedCoinVal = toVal; coinRollRaf = null; }
  };
  coinRollRaf = requestAnimationFrame(tick);
}

function spawnFlyingCoins(sourceEl, amount = 25, prevCoins = save.coins - amount) {
  const layer = el.coinFlyLayer;
  const shell = el.gameShell;
  if (!layer || !shell) {
    el.coinCount.textContent = String(save.coins);
    return;
  }
  const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduced) {
    el.coinCount.textContent = String(save.coins);
    return;
  }
  const sRect = shell.getBoundingClientRect();
  const srcRect = sourceEl ? sourceEl.getBoundingClientRect() : sRect;
  const dstRect = el.coinPill.getBoundingClientRect();
  const sx = (srcRect.left + srcRect.width / 2) - sRect.left;
  const sy = (srcRect.top + srcRect.height / 2) - sRect.top;
  const tx = (dstRect.left + dstRect.width / 2) - sRect.left;
  const ty = (dstRect.top + dstRect.height / 2) - sRect.top;
  const count = Math.min(10, Math.max(5, Math.round(amount / 18)));
  const startDisplay = Math.max(0, prevCoins);
  el.coinCount.textContent = String(startDisplay);

  for (let i = 0; i < count; i++) {
    const coin = document.createElement('div');
    coin.className = 'fly-coin';
    coin.innerHTML = singleCoinSvg(26);
    coin.style.left = `${sx}px`;
    coin.style.top = `${sy}px`;
    layer.appendChild(coin);

    const spreadX = (Math.random() - 0.5) * 140;
    const spreadY = -60 - Math.random() * 90;
    const cx = (sx + tx) / 2 + spreadX;
    const cy = Math.min(sy, ty) + spreadY;
    const delay = i * 55;
    const dur = 560 + Math.random() * 140;
    const t0 = performance.now() + delay;

    const step = (now) => {
      if (now < t0) { requestAnimationFrame(step); return; }
      const u = Math.min(1, (now - t0) / dur);
      const ease = 1 - Math.pow(1 - u, 2.2);
      const inv = 1 - ease;
      const x = inv * inv * sx + 2 * inv * ease * cx + ease * ease * tx;
      const y = inv * inv * sy + 2 * inv * ease * cy + ease * ease * ty;
      const sc = u < 0.2 ? 0.5 + u * 3 : 1.1 - u * 0.35;
      coin.style.transform = `translate(-50%, -50%) translate(${x - sx}px, ${y - sy}px) scale(${sc})`;
      coin.style.opacity = u > 0.88 ? String((1 - u) / 0.12) : '1';
      if (u < 1) {
        requestAnimationFrame(step);
      } else {
        coin.remove();
        if (i === 0) animateCoinCounter(startDisplay, save.coins);
        el.coinPill.classList.remove('bump');
        requestAnimationFrame(() => el.coinPill.classList.add('bump'));
        sound.play('coin', { streak: 2 + i });
      }
    };
    requestAnimationFrame(step);
  }
}

function syncBoosters() {
  const ammoState = engine.getAmmoBoosterState();
  if (ammoState.mode === 'token') {
    el.costAmmo.textContent = `x${ammoState.owned}`;
    el.costAmmo.className = 'booster-cost free';
  } else if (ammoState.mode === 'coin') {
    el.costAmmo.textContent = `${ammoState.price}`;
    el.costAmmo.className = 'booster-cost tabular';
  } else {
    el.costAmmo.textContent = 'AD';
    el.costAmmo.className = 'booster-cost ad';
  }
  el.boostAmmo.classList.remove('active');

  const apply = (id, costEl, btnEl) => {
    const isLaserOn = id === 'laser' && engine.laserActive;
    const isSlowOn = id === 'slowmo' && engine.slowMoTimer > 0;
    const isActive = isLaserOn || isSlowOn;
    if (isLaserOn) {
      costEl.textContent = 'ON';
      costEl.className = 'booster-cost active-badge';
    } else if (isSlowOn) {
      costEl.textContent = `${Math.ceil(engine.slowMoTimer)}s`;
      costEl.className = 'booster-cost active-badge tabular';
    } else {
      const owned = save.tokens[id] || 0;
      if (owned > 0) {
        costEl.textContent = `x${owned}`;
        costEl.className = 'booster-cost free';
      } else {
        costEl.textContent = `${BOOSTERS[id].price}`;
        costEl.className = 'booster-cost tabular';
      }
    }
    btnEl.disabled = isActive;
    btnEl.classList.toggle('active', isActive);
    if (isActive) btnEl.setAttribute('aria-disabled', 'true');
    else btnEl.removeAttribute('aria-disabled');
  };
  apply('laser', el.costLaser, el.boostLaser);
  apply('slowmo', el.costSlowmo, el.boostSlowmo);
}

function syncTitleBest() {
  const best = engine.mode === 'battle' ? save.battleBest : save.bestScore;
  el.titleBest.textContent = String(best);
  el.modeClassic.classList.toggle('active', engine.mode === 'classic');
  el.modeClassic.setAttribute('aria-selected', String(engine.mode === 'classic'));
  el.modeBattle.classList.toggle('active', engine.mode === 'battle');
  el.modeBattle.setAttribute('aria-selected', String(engine.mode === 'battle'));
}

function closeDockedModals() {
  el.modalDaily.classList.add('hidden');
  el.modalSpin.classList.add('hidden');
  el.modalMissions.classList.add('hidden');
  el.modalInventory.classList.add('hidden');
  el.modalCoins.classList.add('hidden');
  el.modalCoins.classList.remove('over-modal');
  if (pendingCoinStorePauseRestore) {
    pendingCoinStorePauseRestore = false;
    if (engine.screen === SCREENS.PAUSED && el.modalAdPlayer.classList.contains('hidden')) {
      engine.resume();
    }
  }
}

function hasAnyModalOpen() {
  return (
    !el.modalDaily.classList.contains('hidden') ||
    !el.modalSpin.classList.contains('hidden') ||
    !el.modalMissions.classList.contains('hidden') ||
    !el.modalInventory.classList.contains('hidden') ||
    !el.modalCoins.classList.contains('hidden') ||
    !el.modalAdPlayer.classList.contains('hidden')
  );
}

function syncNavState() {
  const invOpen = !el.modalInventory.classList.contains('hidden');
  const coinsOpen = !el.modalCoins.classList.contains('hidden');
  const shopActive = (engine.screen === SCREENS.GUNS && !invOpen) || coinsOpen;
  const homeActive = engine.screen === SCREENS.TITLE && !hasAnyModalOpen();
  if (el.btnNavInventory) el.btnNavInventory.classList.toggle('active', invOpen);
  if (el.btnNavHome) el.btnNavHome.classList.toggle('active', homeActive);
  if (el.btnGuns) el.btnGuns.classList.toggle('active', shopActive);
}

function syncScreens() {
  const s = engine.screen;
  if (!isLeavingTitle) {
    el.screenTitle.classList.toggle('hidden', s !== SCREENS.TITLE);
    el.screenTitle.classList.remove('leaving');
  }
  el.screenGuns.classList.toggle('hidden', s !== SCREENS.GUNS);
  el.screenPaused.classList.toggle('hidden', s !== SCREENS.PAUSED);
  el.screenGameover.classList.toggle('hidden', s !== SCREENS.GAMEOVER);

  const showDock = s === SCREENS.TITLE || s === SCREENS.GUNS;
  if (el.bottomNav && !isLeavingTitle) {
    el.bottomNav.classList.toggle('hidden', !showDock);
    el.bottomNav.classList.remove('leaving');
  }

  const showHud = s === SCREENS.READY || s === SCREENS.PLAYING || s === SCREENS.STAGE_CLEAR || s === SCREENS.PAUSED;
  el.hudOverlay.classList.toggle('hidden', !showHud);
  el.readyPrompt.classList.toggle('hidden', s !== SCREENS.READY);
  el.btnPause.classList.toggle('hidden', !(s === SCREENS.PLAYING || s === SCREENS.PAUSED));
  el.hudTimerBadge.classList.toggle('hidden', engine.mode !== 'battle');
  sound.setMusicPaused(s === SCREENS.PAUSED || document.hidden);

  if (s === SCREENS.TITLE) {
    syncTitleBest();
    syncRewardDots();
  } else if (s === SCREENS.GUNS) {
    syncArmory();
  }
  syncNavState();
  syncRunCoinPill();
  syncBoosters();
  syncHud(true);
}

function syncArmory() {
  const gun = engine.armoryGun;
  const unlocked = engine.isGunUnlocked(gun.id);
  el.armoryGunName.textContent = gun.name;
  el.armoryIndexLabel.textContent = `${gun.id + 1} / ${GUNS.length}`;
  const spdLabel = Math.abs(gun.baseRotSpeed) <= 105 ? 'STEADY' : Math.abs(gun.baseRotSpeed) <= 125 ? 'BALANCED' : 'FAST';
  el.armoryStats.textContent = `AMMO ${gun.ammo} · ${spdLabel} · CD ${gun.cooldown.toFixed(2)}s`;

  el.armoryAmmo.innerHTML = '';
  for (let i = 0; i < gun.ammo; i++) {
    const pip = document.createElement('span');
    pip.className = 'bullet-pip';
    el.armoryAmmo.appendChild(pip);
  }

  el.btnUnlockGun.classList.remove('rect-btn-blue', 'rect-btn-buy', 'rect-btn-locked');
  if (unlocked) {
    el.btnUnlockGun.textContent = engine.gunIndex === gun.id ? 'EQUIPPED' : 'EQUIP';
    el.btnUnlockGun.classList.add(engine.gunIndex === gun.id ? 'rect-btn-blue' : 'rect-btn-buy');
  } else if (save.coins >= gun.price) {
    el.btnUnlockGun.textContent = `UNLOCK · ${gun.price}`;
    el.btnUnlockGun.classList.add('rect-btn-buy');
  } else {
    el.btnUnlockGun.textContent = `${gun.price} COINS`;
    el.btnUnlockGun.classList.add('rect-btn-locked');
  }
}

let overScoreRaf = null;
function animateOverScore(targetVal) {
  if (overScoreRaf) cancelAnimationFrame(overScoreRaf);
  const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduced || targetVal <= 0) {
    el.overScore.textContent = String(targetVal);
    return;
  }
  const t0 = performance.now();
  const dur = Math.min(580, 260 + targetVal * 18);
  const tick = (now) => {
    const p = Math.min(1, (now - t0) / dur);
    const eased = 1 - Math.pow(1 - p, 3);
    el.overScore.textContent = String(Math.round(targetVal * eased));
    if (p < 1) overScoreRaf = requestAnimationFrame(tick);
    else { el.overScore.textContent = String(targetVal); overScoreRaf = null; }
  };
  overScoreRaf = requestAnimationFrame(tick);
}

function syncGameOver() {
  const reasonMap = { red: 'You hit a red bottle!', timeout: 'Time is up!', ammo: 'Out of bullets!' };
  el.gameoverTitle.textContent = engine.gameOverReason === 'timeout' ? 'TIME UP!' : 'GAME OVER';
  el.gameoverReason.textContent = reasonMap[engine.gameOverReason] || 'Round complete';
  animateOverScore(engine.score);
  el.overBest.textContent = String(engine.mode === 'battle' ? save.battleBest : save.bestScore);
  el.overStage.textContent = String(engine.stage);
  el.overCoins.textContent = `+${engine.runCoins}`;

  const canDouble = engine.pendingRunCoins > 0 && !engine.runCoinsSettled;
  const alreadyDoubled = engine.runCoinsSettled && engine.runCoins > 0;
  if (el.btnDoubleCoins) {
    el.btnDoubleCoins.classList.remove('hidden');
    el.btnDoubleCoins.classList.toggle('claimed', alreadyDoubled);
    el.btnDoubleCoins.classList.toggle('empty', !canDouble && !alreadyDoubled);
    el.btnDoubleCoins.disabled = !canDouble;
    if (canDouble) {
      el.btnDoubleCoinsLabel.textContent = `2X COINS (+${engine.pendingRunCoins * 2})`;
    } else if (alreadyDoubled) {
      el.btnDoubleCoinsLabel.textContent = `SAVED 2X · +${engine.runCoins}`;
    } else {
      el.btnDoubleCoinsLabel.textContent = 'EARN COINS TO 2X';
    }
  }

  const st = engine.getReviveStatus();
  el.btnRevive.classList.toggle('hidden', !st.available);
  if (st.required >= 2) {
    el.btnReviveLabel.textContent = `REVIVE +3 (${st.watched}/${st.required})`;
    el.btnReviveBadge.textContent = '2x AD';
  } else {
    el.btnReviveLabel.textContent = 'REVIVE +3';
    el.btnReviveBadge.textContent = 'AD';
  }
  el.btnReviveBadge.classList.remove('hidden');
}

function syncStageDots() {
  const posInCycle = ((engine.stage - 1) % 6) + 1;
  el.stageDots.innerHTML = '';
  for (let i = 1; i <= 6; i++) {
    const dot = document.createElement('span');
    dot.className = 'stage-dot';
    if (i < posInCycle) dot.classList.add('done');
    if (i === posInCycle) dot.classList.add('current');
    if (i === 3 || i === 6) dot.classList.add('boss');
    el.stageDots.appendChild(dot);
  }
}

let scoreBumpTimer = null;
function syncHud(force = false) {
  if (force || engine.score !== lastScoreVal) {
    el.hudScore.textContent = String(engine.score);
    const pill = el.hudScore.parentElement;
    if (pill && !force && lastScoreVal >= 0 && engine.score > lastScoreVal) {
      pill.classList.remove('bump');
      void pill.offsetWidth;
      pill.classList.add('bump');
      clearTimeout(scoreBumpTimer);
      scoreBumpTimer = setTimeout(() => pill.classList.remove('bump'), 160);
    } else if (pill && force) {
      pill.classList.remove('bump');
    }
    lastScoreVal = engine.score;
  }
  if (force || engine.stage !== lastStageVal) {
    el.hudStageBadge.textContent = `STAGE ${engine.stage}`;
    const tier = engine.difficultyTier;
    if (tier) {
      el.hudTierBadge.textContent = tier.mult > 1 ? `${tier.name} x${tier.mult}` : tier.name;
      el.hudTierBadge.style.color = tier.color;
      el.hudTierBadge.style.background = tier.bg;
    }
    el.hudModRow.innerHTML = '';
    for (const m of engine.activeModifiers || []) {
      const chip = document.createElement('span');
      chip.className = `mod-chip ${m.id}`;
      chip.textContent = m.label;
      el.hudModRow.appendChild(chip);
    }
    syncStageDots();
    lastStageVal = engine.stage;
  }

  // Per-stage countdown bar — only write DOM when values actually change (no 60Hz layout churn!)
  const hasStageTimer = engine.stageTimerMax > 0 && (engine.screen === SCREENS.PLAYING || engine.screen === SCREENS.READY);
  if (force || hasStageTimer !== lastHasStageTimer) {
    el.stageTimerWrap.classList.toggle('hidden', !hasStageTimer);
    lastHasStageTimer = hasStageTimer;
  }
  if (hasStageTimer) {
    const pct = Math.round(Math.max(0, Math.min(100, (engine.stageTimer / engine.stageTimerMax) * 100)) * 2) / 2;
    if (force || pct !== lastStageTimerPct) {
      el.stageTimerFill.style.transform = `scaleX(${pct / 100})`;
      lastStageTimerPct = pct;
    }
    const sec = Math.ceil(engine.stageTimer);
    if (force || sec !== lastStageTimerSec) {
      el.stageTimerText.textContent = `${sec}s`;
      lastStageTimerSec = sec;
    }
    const urgent = engine.stageTimer <= 4.0;
    if (force || urgent !== lastStageTimerUrgent) {
      el.stageTimerWrap.classList.toggle('urgent', urgent);
      lastStageTimerUrgent = urgent;
    }
  }

  const tier = engine.feverTier;
  el.hudFeverBadge.classList.toggle('hidden', tier < 2);
  if (tier === 2) el.hudFeverBadge.textContent = 'ON FIRE!';
  if (tier === 3) el.hudFeverBadge.textContent = 'FEVER MAX!';

  if (force || engine.maxAmmo !== lastAmmoMax || engine.ammo !== lastAmmoVal) {
    if (force || engine.maxAmmo !== lastAmmoMax) {
      el.hudAmmoPill.innerHTML = '';
      for (let i = 0; i < engine.maxAmmo; i++) {
        const pip = document.createElement('span');
        pip.className = 'bullet-pip';
        el.hudAmmoPill.appendChild(pip);
      }
      lastAmmoMax = engine.maxAmmo;
    }
    const pips = el.hudAmmoPill.children;
    for (let i = 0; i < pips.length; i++) pips[i].classList.toggle('spent', i >= engine.ammo);
    el.hudAmmoPill.classList.toggle('low', engine.ammo > 0 && engine.ammo <= 2);
    lastAmmoVal = engine.ammo;
  }

  if (engine.mode === 'battle') {
    const sec = Math.max(0, Math.ceil(engine.battleTimer));
    if (force || sec !== lastTimerSec) {
      const m = Math.floor(sec / 60);
      const s = sec % 60;
      el.hudTimerBadge.textContent = `${m}:${s < 10 ? '0' : ''}${s}`;
      el.hudTimerBadge.classList.toggle('urgent', sec <= 10);
      lastTimerSec = sec;
    }
  }

  const showBanner = engine.stageBannerTimer > 0 && (engine.screen === SCREENS.READY || engine.screen === SCREENS.PLAYING);
  if (showBanner) {
    if (engine.stageBannerText !== lastBannerText || el.hudBanner.classList.contains('hidden')) {
      el.hudBanner.textContent = engine.stageBannerText;
      el.hudBanner.classList.remove('warning', 'boss', 'hidden');
      if (engine.stageBannerType === 'warning') el.hudBanner.classList.add('warning');
      if (engine.stageBannerType === 'boss') el.hudBanner.classList.add('boss');
      lastBannerText = engine.stageBannerText;
    }
  } else if (!el.hudBanner.classList.contains('hidden')) {
    el.hudBanner.classList.add('hidden');
  }

  const slowSec = Math.ceil(engine.slowMoTimer);
  if (engine.laserActive !== lastLaserActive || slowSec !== lastSlowSec) {
    lastLaserActive = engine.laserActive;
    lastSlowSec = slowSec;
    syncBoosters();
  }
}

// ---------- Retention Modals ----------
function renderDailyModal() {
  const canClaim = engine.canClaimDaily();
  const activeDay = engine.getNextDailyDay();
  el.dailySubtitle.textContent = canClaim ? `Day ${activeDay} bonus ready!` : `Come back tomorrow for Day ${(save.dailyStreak % 7) + 1}!`;
  el.dailyGrid.innerHTML = '';
  DAILY_REWARDS.forEach((r) => {
    const cell = document.createElement('div');
    cell.className = 'daily-cell';
    if (r.day === 7) cell.classList.add('day7');
    if (r.day < activeDay || (!canClaim && r.day === activeDay)) cell.classList.add('claimed');
    else if (canClaim && r.day === activeDay) cell.classList.add('today');
    const stackTier = r.day === 7 ? 4 : r.day >= 5 ? 3 : r.day >= 3 ? 2 : 1;
    const labelTxt = r.day === 7 ? `+${r.coins} + AMMO` : `+${r.coins}`;
    cell.innerHTML = `<span>DAY ${r.day}</span><span class="daily-coin-art">${coinStackSvg(stackTier)}</span><span class="daily-amt tabular">${labelTxt}</span>`;
    el.dailyGrid.appendChild(cell);
  });
  el.btnClaimDaily.textContent = canClaim ? 'CLAIM REWARD' : 'CLAIMED TODAY';
  el.btnClaimDaily.className = canClaim ? 'rect-btn rect-btn-buy' : 'rect-btn rect-btn-locked';
}

function drawWheel(angle) {
  const ctx = wheelCtx;
  const w = wheelCanvas.width;
  const cx = w / 2;
  const outerR = cx - 4;
  const r = cx - 18;
  const slice = (Math.PI * 2) / SPIN_PRIZES.length;
  ctx.clearRect(0, 0, w, w);

  ctx.save();
  ctx.translate(cx, cx);

  // Outer metallic gold arcade bezel
  const bezelG = ctx.createRadialGradient(0, -outerR * 0.3, r * 0.7, 0, 0, outerR);
  bezelG.addColorStop(0, '#fff29c');
  bezelG.addColorStop(0.55, '#f5b700');
  bezelG.addColorStop(1, '#7a4300');
  ctx.fillStyle = bezelG;
  ctx.beginPath();
  ctx.arc(0, 0, outerR, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#1b1100';
  ctx.lineWidth = 3;
  ctx.stroke();

  // Inner dark recessed ring
  ctx.fillStyle = '#061529';
  ctx.beginPath();
  ctx.arc(0, 0, r + 4, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.rotate(angle);
  SPIN_PRIZES.forEach((p, i) => {
    const a0 = -Math.PI / 2 + i * slice;
    const a1 = a0 + slice;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, r, a0, a1);
    ctx.closePath();
    ctx.fillStyle = p.color;
    ctx.fill();

    // Subtle radial glossy sheen per wedge
    const wg = ctx.createRadialGradient(0, 0, 18, 0, 0, r);
    wg.addColorStop(0, 'rgba(0, 0, 0, 0.25)');
    wg.addColorStop(0.55, 'rgba(255, 255, 255, 0.14)');
    wg.addColorStop(1, 'rgba(0, 0, 0, 0.16)');
    ctx.fillStyle = wg;
    ctx.fill();

    ctx.strokeStyle = 'rgba(6, 21, 41, 0.75)';
    ctx.lineWidth = 2.6;
    ctx.stroke();

    ctx.save();
    ctx.rotate(a0 + slice / 2);
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    const label = p.label.replace('\n', ' ');
    ctx.font = '900 10.5px "Rubik", sans-serif';
    ctx.lineWidth = 3.2;
    ctx.strokeStyle = 'rgba(6, 18, 36, 0.85)';
    ctx.strokeText(label, r - 11, 0);
    ctx.fillStyle = '#fff';
    ctx.fillText(label, r - 11, 0);
    ctx.restore();
  });

  // Glowing perimeter peg lights around rim
  for (let i = 0; i < SPIN_PRIZES.length * 2; i++) {
    const a = -Math.PI / 2 + (i * slice) / 2;
    const px = Math.cos(a) * (r + 9);
    const py = Math.sin(a) * (r + 9);
    ctx.fillStyle = i % 2 === 0 ? '#fff6bd' : '#38bdf8';
    ctx.beginPath();
    ctx.arc(px, py, 3.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Metallic jeweled center hub cap
  const hubG = ctx.createRadialGradient(-6, -6, 3, 0, 0, 24);
  hubG.addColorStop(0, '#38bdf8');
  hubG.addColorStop(0.55, '#0b365e');
  hubG.addColorStop(1, '#041224');
  ctx.fillStyle = hubG;
  ctx.beginPath();
  ctx.arc(0, 0, 23, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffe047';
  ctx.lineWidth = 4;
  ctx.stroke();

  ctx.fillStyle = '#ffe047';
  ctx.beginPath();
  ctx.arc(0, 0, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

const AD_PLAY_SVG = '<svg viewBox="0 0 24 24" width="19" height="19" fill="currentColor" aria-hidden="true"><path d="M5 4a2 2 0 00-2 2v12a2 2 0 002 2h14a2 2 0 002-2V6a2 2 0 00-2-2H5zm5 4.2l6.2 3.8L10 15.8V8.2z"/></svg>';

function syncSpinButton() {
  if (engine.canFreeSpin()) {
    el.btnSpinGo.textContent = 'FREE SPIN';
    el.btnSpinGo.className = 'rect-btn rect-btn-buy';
  } else {
    el.btnSpinGo.innerHTML = `${AD_PLAY_SVG}<span>WATCH AD · SPIN</span>`;
    el.btnSpinGo.className = 'rect-btn rect-btn-buy spin-ad-btn';
  }
}

function renderMissionsInto(containerEl) {
  const list = engine.getMissionList();
  containerEl.innerHTML = '';
  for (const m of list) {
    const ratio = Math.max(0, Math.min(1, m.progress / m.target));
    const row = document.createElement('div');
    row.className = `mission-row${m.completed && !m.claimed ? ' ready' : ''}${m.claimed ? ' done' : ''}`;
    const btnText = m.claimed ? 'DONE' : m.completed ? `CLAIM +${m.reward}` : `${m.progress}/${m.target}`;
    const btnCls = m.claimed ? 'mission-claim-btn done' : m.completed ? 'mission-claim-btn ready' : 'mission-claim-btn';
    row.innerHTML = `
      <div class="mission-info">
        <span class="mission-title">${m.label} <span class="mission-reward">(+${m.reward})</span></span>
        <div class="mission-bar"><div class="mission-fill" style="transform:scaleX(${ratio})"></div></div>
      </div>
      <button class="${btnCls}" type="button" data-mission="${m.id}">${btnText}</button>
    `;
    const btn = row.querySelector('button');
    btn.addEventListener('click', () => {
      if (m.completed && !m.claimed) {
        const before = save.coins;
        const res = engine.claimMission(m.id);
        if (res.ok) spawnFlyingCoins(btn, res.reward, before);
        renderMissionsInto(el.missionsList);
        renderMissionsInto(el.invMissionsList);
        syncRewardDots();
      }
    });
    containerEl.appendChild(row);
  }
}

function renderMissionsModal() {
  renderMissionsInto(el.missionsList);
}

function renderInventoryModal() {
  el.invStatBottles.textContent = String(save.totalBottles || 0);
  el.invStatBosses.textContent = String(save.totalBossKills || 0);
  el.invStatOwned.textContent = `${save.unlockedGuns.length}/${GUNS.length}`;
  el.invStatBadges.textContent = `${(save.achievements || []).length}/6`;
  el.invGunsGrid.innerHTML = '';
  GUNS.forEach((g) => {
    const owned = engine.isGunUnlocked(g.id);
    const active = engine.gunIndex === g.id;
    const tile = document.createElement('button');
    tile.type = 'button';
    tile.className = `inv-gun-tile${active ? ' active' : ''}${owned ? '' : ' locked'}`;
    tile.innerHTML = `<img src="assets/guns/${g.slug}.png" alt="${g.name}" decoding="async" /><span>${g.name}</span>`;
    if (owned) {
      tile.addEventListener('click', () => {
        engine.gunIndex = g.id;
        save.selectedGun = g.id;
        persistSave(save);
        sound.play('load-gun-new');
        showToast(`Equipped ${g.name}!`);
        el.modalInventory.classList.add('hidden');
        engine.openTitle();
      });
    }
    el.invGunsGrid.appendChild(tile);
  });
  renderMissionsInto(el.invMissionsList);
}

let adCountdownInterval = null;
let pendingAdRewardFn = null;
let pendingAdPauseRestore = false;

function cancelRewardedAd() {
  clearInterval(adCountdownInterval);
  adCountdownInterval = null;
  pendingAdRewardFn = null;
  el.modalAdPlayer.classList.add('hidden');
  const shouldResume = pendingAdPauseRestore;
  pendingAdPauseRestore = false;
  if (shouldResume && engine.screen === SCREENS.PAUSED && el.modalCoins.classList.contains('hidden')) {
    engine.resume();
  }
}

function playRewardedAd({
  title = 'Rewarded Video Playing',
  note = 'Real native AdMob SDK runs 30–40s ads when wrapped for Android/iOS.',
  claimLabel = 'CLAIM REWARD',
  pauseGame = false,
  onReward = () => {},
} = {}) {
  if (pauseGame && engine.screen === SCREENS.PLAYING) {
    engine.pause();
    pendingAdPauseRestore = true;
  } else {
    pendingAdPauseRestore = false;
  }

  // Native Android/iOS AdMob WebView bridge hook when packaged
  if (typeof window !== 'undefined' && window.AdMob && typeof window.AdMob.showRewarded === 'function') {
    window.AdMob.showRewarded({
      onComplete: () => {
        if (pendingAdPauseRestore && engine.screen === SCREENS.PAUSED) engine.resume();
        pendingAdPauseRestore = false;
        onReward();
      },
      onClose: () => {
        if (pendingAdPauseRestore && engine.screen === SCREENS.PAUSED) engine.resume();
        pendingAdPauseRestore = false;
      },
    });
    return;
  }

  pendingAdRewardFn = onReward;
  const dur = AD_REWARD_CONFIG.previewDurationSeconds;
  let left = dur;
  el.adPlayerTitle.textContent = title;
  el.adPlayerNote.textContent = note;
  el.btnAdClaim.textContent = claimLabel;
  el.btnAdClaim.classList.add('hidden');
  el.adCountdownNum.textContent = String(left);
  el.adProgressFill.style.transform = 'scaleX(0)';
  el.modalAdPlayer.classList.remove('hidden');
  clearInterval(adCountdownInterval);
  const startMs = performance.now();
  adCountdownInterval = window.setInterval(() => {
    const elapsed = (performance.now() - startMs) / 1000;
    const ratio = Math.min(1, elapsed / dur);
    el.adProgressFill.style.transform = `scaleX(${ratio})`;
    left = Math.max(0, Math.ceil(dur - elapsed));
    el.adCountdownNum.textContent = String(left);
    if (elapsed >= dur) {
      clearInterval(adCountdownInterval);
      adCountdownInterval = null;
      el.adCountdownNum.textContent = '✓';
      el.btnAdClaim.classList.remove('hidden');
    }
  }, 120);
}

function renderCoinStore() {
  const st = engine.getAdRewardStatus();
  el.adCoinArt.innerHTML = coinStackSvg(3);
  el.adRemainingText.textContent = `${st.remaining} / ${st.dailyLimit} left`;
  el.adStatusBadge.className = 'ad-status-pill';
  if (st.remaining <= 0) {
    el.adStatusBadge.textContent = 'DAILY LIMIT';
    el.adStatusBadge.classList.add('done');
    el.btnWatchAd.textContent = 'COME BACK TOMORROW';
    el.btnWatchAd.className = 'rect-btn rect-btn-locked';
  } else if (st.cooldownLeftSec > 0) {
    el.adStatusBadge.textContent = `COOLDOWN ${st.cooldownLeftSec}s`;
    el.adStatusBadge.classList.add('cooldown');
    el.btnWatchAd.textContent = `WAIT ${st.cooldownLeftSec}s`;
    el.btnWatchAd.className = 'rect-btn rect-btn-locked';
  } else {
    el.adStatusBadge.textContent = 'AD READY';
    el.adStatusBadge.classList.add('ready');
    el.btnWatchAd.textContent = `WATCH AD · +${st.rewardCoins}`;
    el.btnWatchAd.className = 'rect-btn rect-btn-buy';
  }

  el.coinPacksGrid.innerHTML = '';
  COIN_PACKS.forEach((pk) => {
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'coin-pack-card';
    card.innerHTML = `<span class="coin-pack-badge">${pk.badge}</span>${coinStackSvg(pk.tier + 1)}<span class="coin-pack-amt tabular">${pk.coins.toLocaleString()}</span><span class="coin-pack-name">${pk.name}</span>`;
    card.addEventListener('click', () => {
      sound.play('touch-new');
      showToast('Bundles coming soon — watch an ad for +150 free coins!');
    });
    el.coinPacksGrid.appendChild(card);
  });
}

function openCoinStore() {
  if (!el.modalAdPlayer.classList.contains('hidden')) return;
  sound.unlock();
  sound.play('touch-new');
  const alreadyOverModal = engine.screen === SCREENS.PAUSED || engine.screen === SCREENS.GAMEOVER;
  const shouldAutoPause = engine.screen === SCREENS.PLAYING;
  closeDockedModals();
  if (shouldAutoPause) {
    engine.pause();
    pendingCoinStorePauseRestore = true;
  }
  el.modalCoins.classList.toggle('over-modal', shouldAutoPause || alreadyOverModal);
  renderCoinStore();
  el.modalCoins.classList.remove('hidden');
  syncNavState();
}

function startAdPreview() {
  const st = engine.getAdRewardStatus();
  if (!st.canWatch) {
    sound.play('vib-lock');
    showToast(st.remaining <= 0 ? 'Daily ad limit reached!' : `Wait ${st.cooldownLeftSec}s for next ad`);
    return;
  }
  playRewardedAd({
    title: 'Coin Store Reward Ad',
    note: 'Real native AdMob SDK runs 30–40s ads when wrapped for Android/iOS.',
    claimLabel: `CLAIM +${st.rewardCoins} COINS`,
    pauseGame: true,
    onReward: () => {
      const before = save.coins;
      const res = engine.claimAdReward();
      if (res.ok) {
        if (saveDebounceTimer) { clearTimeout(saveDebounceTimer); saveDebounceTimer = null; }
        persistSave(save);
        spawnFlyingCoins(el.btnWatchAd, res.reward, before);
      }
      renderCoinStore();
      syncRewardDots();
    },
  });
}

// ---------- Wire Controls ----------
function unlockAndPlay(mode = engine.mode) {
  sound.unlock();
  closeDockedModals();
  if (engine.screen === SCREENS.TITLE && !isLeavingTitle) {
    isLeavingTitle = true;
    renderer.beginTitleToGameTransition();
    el.screenTitle.classList.add('leaving');
    if (el.bottomNav) el.bottomNav.classList.add('leaving');
    engine.startNewGame(mode);
    clearTimeout(homeTransitionTimer);
    homeTransitionTimer = setTimeout(() => {
      isLeavingTitle = false;
      el.screenTitle.classList.add('hidden');
      el.screenTitle.classList.remove('leaving');
      if (el.bottomNav) {
        el.bottomNav.classList.add('hidden');
        el.bottomNav.classList.remove('leaving');
      }
      syncScreens();
    }, 340);
    return;
  }
  engine.startNewGame(mode);
}

function runWheelSpin(viaAd = false) {
  if (wheelSpinning) return;
  const res = engine.spinWheel({ viaAd });
  if (!res.ok) return;
  wheelSpinning = true;
  const slice = (Math.PI * 2) / SPIN_PRIZES.length;
  const targetOffset = (SPIN_PRIZES.length - res.index - 0.5) * slice;
  const startAngle = wheelAngle;
  const endAngle = startAngle + Math.PI * 2 * 5 + ((targetOffset - (startAngle % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2));
  const t0 = performance.now();
  const dur = 2600;
  let lastSlice = -1;
  const animate = (now) => {
    const p = Math.min(1, (now - t0) / dur);
    const ease = 1 - Math.pow(1 - p, 3);
    wheelAngle = startAngle + (endAngle - startAngle) * ease;
    drawWheel(wheelAngle);
    const modalVisible = !el.modalSpin.classList.contains('hidden');
    const curSlice = Math.floor((wheelAngle / slice) % SPIN_PRIZES.length);
    if (modalVisible && curSlice !== lastSlice) { lastSlice = curSlice; sound.play('wheel-tick'); }
    if (p < 1) requestAnimationFrame(animate);
    else {
      wheelSpinning = false;
      if (modalVisible) {
        sound.play('stage-clear');
        showToast(`Won ${res.prize.label.replace('\n', ' ')}!`);
        if (res.prize.type === 'coins') {
          spawnFlyingCoins(el.btnSpinGo, res.prize.value, save.coins - res.prize.value);
        }
      } else {
        showToast(`Wheel Prize: ${res.prize.label.replace('\n', ' ')}`);
      }
      syncSpinButton();
      syncHeaderStats(modalVisible && res.prize.type === 'coins');
      syncRewardDots();
    }
  };
  requestAnimationFrame(animate);
}

if (el.btnNavHome) el.btnNavHome.addEventListener('click', () => { sound.play('touch-new'); closeDockedModals(); engine.openTitle(); });
function settlePendingCoinsIfNeeded(sourceEl = null) {
  if (engine.pendingRunCoins > 0 && !engine.runCoinsSettled) {
    const before = save.coins;
    const res = engine.claimRunCoins({ doubled: false });
    if (res.ok && sourceEl) {
      spawnFlyingCoins(sourceEl, res.amount, before);
    }
  }
}

el.btnRetry.addEventListener('click', (e) => {
  e.stopPropagation();
  settlePendingCoinsIfNeeded(el.overCoins);
  unlockAndPlay(engine.mode);
});
el.btnPauseRestart.addEventListener('click', () => {
  settlePendingCoinsIfNeeded();
  unlockAndPlay(engine.mode);
});
if (el.btnDoubleCoins) {
  el.btnDoubleCoins.addEventListener('click', (e) => {
    e.stopPropagation();
    sound.unlock();
    if (engine.pendingRunCoins <= 0 || engine.runCoinsSettled) return;
    playRewardedAd({
      title: 'Double Run Coins (2X)',
      note: `Watch a short ad to save 2X coins (+${engine.pendingRunCoins * 2}) straight to your bank!`,
      claimLabel: `CLAIM +${engine.pendingRunCoins * 2} COINS`,
      onReward: () => {
        const before = save.coins;
        const res = engine.claimRunCoins({ doubled: true });
        if (res.ok) {
          if (saveDebounceTimer) { clearTimeout(saveDebounceTimer); saveDebounceTimer = null; }
          persistSave(save);
          spawnFlyingCoins(el.btnDoubleCoins, res.amount, before);
        }
        syncGameOver();
      },
    });
  });
}
el.btnRevive.addEventListener('click', () => {
  sound.unlock();
  const st = engine.getReviveStatus();
  if (!st.available) return;
  const nextNum = st.watched + 1;
  playRewardedAd({
    title: st.required >= 2 ? `Revive Ad (${nextNum}/${st.required})` : 'Revive Second Chance',
    note: st.required >= 2
      ? `Score 25+ / Stage 50+ needs 2 short ads to revive (${nextNum} of ${st.required}).`
      : 'Watch a short ad to revive right here with +3 bullets!',
    claimLabel: nextNum < st.required ? `COMPLETE AD ${nextNum}/${st.required}` : 'REVIVE +3 BULLETS',
    onReward: () => {
      const res = engine.reviveRun({ viaAd: true });
      if (res.ok && !res.revived) {
        syncGameOver();
      }
    },
  });
});

el.modeClassic.addEventListener('click', () => { sound.unlock(); sound.play('touch-new'); engine.selectMode('classic'); syncTitleBest(); });
el.modeBattle.addEventListener('click', () => { sound.unlock(); sound.play('touch-new'); engine.selectMode('battle'); syncTitleBest(); });

el.btnGuns.addEventListener('click', () => { sound.unlock(); closeDockedModals(); engine.openArmory(); });
el.btnPauseHome.addEventListener('click', () => { sound.play('touch-new'); settlePendingCoinsIfNeeded(); closeDockedModals(); engine.openTitle(); });
el.btnOverHome.addEventListener('click', (e) => { e.stopPropagation(); sound.play('touch-new'); settlePendingCoinsIfNeeded(el.overCoins); closeDockedModals(); engine.openTitle(); });

function handleArmoryPrimaryAction() {
  sound.unlock();
  const res = engine.tryUnlockOrSelectGun(engine.armoryIndex);
  if (res.ok && res.action === 'selected') {
    if (saveDebounceTimer) { clearTimeout(saveDebounceTimer); saveDebounceTimer = null; }
    persistSave(save);
    engine.openTitle();
    return;
  }
  if (res.ok && res.action === 'unlocked') {
    if (saveDebounceTimer) { clearTimeout(saveDebounceTimer); saveDebounceTimer = null; }
    persistSave(save);
  }
  syncArmory();
}

el.btnGunPrev.addEventListener('click', () => engine.stepArmory(-1));
el.btnGunNext.addEventListener('click', () => engine.stepArmory(1));
el.btnUnlockGun.addEventListener('click', handleArmoryPrimaryAction);
armoryCanvas.addEventListener('click', handleArmoryPrimaryAction);

el.boostAmmo.addEventListener('click', () => {
  sound.unlock();
  const res = engine.useBooster('ammo');
  if (!res.ok && res.reason === 'needs_ad') {
    playRewardedAd({
      title: '+2 Extra Bullets',
      note: 'Watch a short ad to reload +2 extra bullets mid-stage!',
      claimLabel: 'CLAIM +2 BULLETS',
      pauseGame: true,
      onReward: () => {
        engine.useBooster('ammo', { viaAd: true });
        syncBoosters();
        syncHud(true);
      },
    });
    return;
  }
  syncBoosters();
  syncHud(true);
});
el.boostLaser.addEventListener('click', () => { sound.unlock(); engine.useBooster('laser'); syncBoosters(); });
el.boostSlowmo.addEventListener('click', () => { sound.unlock(); engine.useBooster('slowmo'); syncBoosters(); });

el.coinPill.addEventListener('click', openCoinStore);
el.tabShopCoins.addEventListener('click', openCoinStore);
el.tabShopGuns.addEventListener('click', () => { el.modalCoins.classList.add('hidden'); sound.play('touch-new'); syncNavState(); });

el.btnNavInventory.addEventListener('click', () => {
  sound.unlock();
  sound.play('touch-new');
  closeDockedModals();
  renderInventoryModal();
  el.tabInvCollection.classList.add('active');
  el.tabInvQuests.classList.remove('active');
  el.invCollectionPane.classList.remove('hidden');
  el.invQuestsPane.classList.add('hidden');
  el.modalInventory.classList.remove('hidden');
  syncNavState();
});
el.tabInvCollection.addEventListener('click', () => {
  sound.play('touch-new');
  el.tabInvCollection.classList.add('active');
  el.tabInvQuests.classList.remove('active');
  el.invCollectionPane.classList.remove('hidden');
  el.invQuestsPane.classList.add('hidden');
});
el.tabInvQuests.addEventListener('click', () => {
  sound.play('touch-new');
  el.tabInvQuests.classList.add('active');
  el.tabInvCollection.classList.remove('active');
  el.invQuestsPane.classList.remove('hidden');
  el.invCollectionPane.classList.add('hidden');
  renderMissionsInto(el.invMissionsList);
});

el.btnWatchAd.addEventListener('click', startAdPreview);
el.btnAdClaim.addEventListener('click', () => {
  el.modalAdPlayer.classList.add('hidden');
  const cb = pendingAdRewardFn;
  pendingAdRewardFn = null;
  const shouldResume = pendingAdPauseRestore;
  pendingAdPauseRestore = false;
  if (shouldResume && engine.screen === SCREENS.PAUSED && el.modalCoins.classList.contains('hidden')) engine.resume();
  if (typeof cb === 'function') cb();
});
if (el.btnAdCancel) {
  el.btnAdCancel.addEventListener('click', () => {
    sound.play('touch-new');
    cancelRewardedAd();
  });
}

el.btnOpenDaily.addEventListener('click', () => { sound.unlock(); sound.play('touch-new'); closeDockedModals(); renderDailyModal(); el.modalDaily.classList.remove('hidden'); syncNavState(); });
el.btnClaimDaily.addEventListener('click', () => {
  const before = save.coins;
  const res = engine.claimDailyReward();
  if (res.ok) {
    if (saveDebounceTimer) { clearTimeout(saveDebounceTimer); saveDebounceTimer = null; }
    persistSave(save);
    spawnFlyingCoins(el.btnClaimDaily, res.reward.coins, before);
  }
  renderDailyModal();
  syncRewardDots();
});

el.btnOpenSpin.addEventListener('click', () => { sound.unlock(); sound.play('touch-new'); closeDockedModals(); drawWheel(wheelAngle); syncSpinButton(); el.modalSpin.classList.remove('hidden'); syncNavState(); });
el.btnSpinGo.addEventListener('click', () => {
  if (wheelSpinning) return;
  if (engine.canFreeSpin()) {
    runWheelSpin(false);
    return;
  }
  playRewardedAd({
    title: 'Lucky Wheel Spin Ad',
    note: 'Watch a short ad to unlock an extra Lucky Wheel spin!',
    claimLabel: 'CLAIM & SPIN',
    onReward: () => runWheelSpin(true),
  });
});

el.btnOpenMissions.addEventListener('click', () => { sound.unlock(); sound.play('touch-new'); closeDockedModals(); renderMissionsModal(); el.modalMissions.classList.remove('hidden'); syncNavState(); });

document.querySelectorAll('[data-close-modal]').forEach((btn) => {
  btn.addEventListener('click', () => {
    sound.play('touch-new');
    closeDockedModals();
    syncNavState();
  });
});

[el.modalDaily, el.modalSpin, el.modalMissions, el.modalInventory, el.modalCoins].forEach((modal) => {
  modal.addEventListener('click', (e) => {
    if (e.target === modal) {
      sound.play('touch-new');
      closeDockedModals();
      syncNavState();
    }
  });
});

el.btnPause.addEventListener('click', () => {
  if (engine.screen === SCREENS.PLAYING) engine.pause();
  else if (engine.screen === SCREENS.PAUSED) engine.resume();
});
el.btnResume.addEventListener('click', () => engine.resume());

el.btnSound.addEventListener('click', () => {
  save.soundEnabled = !save.soundEnabled;
  save.musicEnabled = save.soundEnabled;
  sound.setEnabled(save.soundEnabled, save.musicEnabled);
  persistSave(save);
  syncSoundIcons();
  if (save.soundEnabled) sound.play('touch-new');
});

const TAP_MAX_DURATION_MS = 260;
const TAP_MAX_MOVE_PX = 14;
const MULTI_TOUCH_COOLDOWN_MS = 280;
const activePointers = new Set();
let pendingTap = null;
let gestureTainted = false;
let touchBlockedUntil = 0;

function taintTouchGesture() {
  gestureTainted = true;
  pendingTap = null;
  touchBlockedUntil = Math.max(touchBlockedUntil, performance.now() + MULTI_TOUCH_COOLDOWN_MS);
}

function isInteractiveUiTarget(target) {
  return Boolean(
    target &&
    typeof target.closest === 'function' &&
    target.closest('button, a, input, select, textarea, .top-bar, .bottom-nav, .mode-switch, .reward-hub, .modal-card, .modal-backdrop, .overlay-card'),
  );
}

canvas.addEventListener('contextmenu', (e) => e.preventDefault());
el.gameShell.addEventListener('contextmenu', (e) => {
  if (!isInteractiveUiTarget(e.target)) e.preventDefault();
});

window.addEventListener('touchstart', (e) => {
  if (e.touches && e.touches.length > 1) taintTouchGesture();
}, { passive: true });

window.addEventListener('touchmove', (e) => {
  if (e.touches && e.touches.length > 1) taintTouchGesture();
}, { passive: true });

window.addEventListener('touchcancel', () => {
  taintTouchGesture();
}, { passive: true });

window.addEventListener('touchend', (e) => {
  if ((!e.touches || e.touches.length === 0) && activePointers.size === 0) {
    gestureTainted = false;
  }
}, { passive: true });

el.gameShell.addEventListener('pointerdown', (e) => {
  if (e.pointerType === 'mouse' && e.button !== 0) return;

  activePointers.add(e.pointerId);
  if (activePointers.size > 1 || e.isPrimary === false || performance.now() < touchBlockedUntil) {
    taintTouchGesture();
    return;
  }

  if (isInteractiveUiTarget(e.target)) return;
  if (hasAnyModalOpen() || isLeavingTitle) return;

  const isCanvasTarget = e.target === canvas;
  const onTitleBg = engine.screen === SCREENS.TITLE;
  const onReadyCanvas = isCanvasTarget && engine.screen === SCREENS.READY;
  const onPlayingCanvas = isCanvasTarget && engine.screen === SCREENS.PLAYING;

  if (onTitleBg || onReadyCanvas) {
    e.preventDefault();
    pendingTap = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      t: performance.now(),
      screen: engine.screen,
      source: onTitleBg ? 'title' : 'ready',
    };
    return;
  }

  if (onPlayingCanvas) {
    e.preventDefault();
    sound.unlock();
    if (!gestureTainted) engine.triggerAction();
  }
});

window.addEventListener('pointermove', (e) => {
  if (!pendingTap || e.pointerId !== pendingTap.id) return;
  const dist = Math.hypot(e.clientX - pendingTap.x, e.clientY - pendingTap.y);
  if (dist > TAP_MAX_MOVE_PX) pendingTap = null;
});

window.addEventListener('pointerup', (e) => {
  const tap = pendingTap;
  activePointers.delete(e.pointerId);

  if (activePointers.size > 0) {
    taintTouchGesture();
    return;
  }

  const blocked = gestureTainted || performance.now() < touchBlockedUntil;
  gestureTainted = false;

  if (!tap || tap.id !== e.pointerId) return;
  pendingTap = null;

  if (blocked || isLeavingTitle || hasAnyModalOpen()) return;
  const dur = performance.now() - tap.t;
  const dist = Math.hypot(e.clientX - tap.x, e.clientY - tap.y);
  if (dur > TAP_MAX_DURATION_MS || dist > TAP_MAX_MOVE_PX) return;
  if (engine.screen !== tap.screen) return;

  sound.unlock();
  if (tap.source === 'title') unlockAndPlay(engine.mode);
  else if (tap.source === 'ready') engine.triggerAction();
});

window.addEventListener('pointercancel', (e) => {
  activePointers.delete(e.pointerId);
  taintTouchGesture();
  if (activePointers.size === 0) gestureTainted = false;
});

window.addEventListener('keydown', (e) => {
  if (e.code === 'Space' || e.code === 'Enter') {
    if (e.repeat || isLeavingTitle) {
      e.preventDefault();
      return;
    }
    if (hasAnyModalOpen()) {
      e.preventDefault();
      if (!el.modalAdPlayer.classList.contains('hidden') && !el.btnAdClaim.classList.contains('hidden')) {
        el.btnAdClaim.click();
      }
      return;
    }
    if (engine.screen === SCREENS.READY || engine.screen === SCREENS.PLAYING) {
      e.preventDefault();
      sound.unlock();
      engine.triggerAction();
    } else if (engine.screen === SCREENS.TITLE) {
      e.preventDefault();
      unlockAndPlay(engine.mode);
    } else if (engine.screen === SCREENS.GAMEOVER) {
      e.preventDefault();
      settlePendingCoinsIfNeeded(el.overCoins);
      unlockAndPlay(engine.mode);
    } else if (engine.screen === SCREENS.GUNS && e.code === 'Enter') {
      e.preventDefault();
      handleArmoryPrimaryAction();
    }
  } else if (e.code === 'ArrowLeft' && engine.screen === SCREENS.GUNS && !hasAnyModalOpen()) engine.stepArmory(-1);
  else if (e.code === 'ArrowRight' && engine.screen === SCREENS.GUNS && !hasAnyModalOpen()) engine.stepArmory(1);
  else if (e.code === 'Escape' || e.code === 'KeyP') {
    if (!el.modalAdPlayer.classList.contains('hidden')) {
      if (e.code === 'Escape') cancelRewardedAd();
      return;
    }
    if (hasAnyModalOpen()) {
      if (e.code === 'Escape') {
        sound.play('touch-new');
        closeDockedModals();
        syncNavState();
      }
      return;
    }
    if (engine.screen === SCREENS.PLAYING) engine.pause();
    else if (engine.screen === SCREENS.PAUSED) engine.resume();
  } else if (e.code === 'KeyM') el.btnSound.click();
});

window.addEventListener('resize', () => renderer.resize());
document.addEventListener('visibilitychange', () => {
  if (document.hidden && engine.screen === SCREENS.PLAYING) engine.pause();
  sound.setMusicPaused(document.hidden || engine.screen === SCREENS.PAUSED);
});

// ---------- Initial Sync & rAF Loop ----------
syncSoundIcons();
syncHeaderStats();
syncTitleBest();
syncRewardDots();
syncScreens();
drawWheel(0);

let lastTs = performance.now();
function loop(ts) {
  const dt = Math.min(0.05, Math.max(0, (ts - lastTs) / 1000));
  lastTs = ts;

  engine.step(dt);
  renderer.update(dt);
  renderer.render();

  if (engine.screen === SCREENS.GUNS) {
    const gun = engine.armoryGun;
    const locked = !engine.isGunUnlocked(gun.id);
    drawSunburstCard(armoryCtx, armoryCanvas.width, armoryCanvas.height, renderer.time);
    drawGun(armoryCtx, gun, armoryCanvas.width / 2 - 14, armoryCanvas.height / 2 - 10, -14 + Math.sin(renderer.time * 2.1) * 2.5, 1.32, 0, locked);
  }

  syncHud();
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
