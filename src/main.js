// Main browser controller: wires 3D gun PNG preload, smooth 360° gameplay loop,
// Daily 7-Day Rewards, Lucky Spin Wheel, Daily Missions, Boosters, Revive, XP Rank, & Armory.

import { SoundEngine } from './audio.js';
import {
  BOOSTERS,
  DAILY_REWARDS,
  GUNS,
  REVIVE_COST,
  SPIN_COST,
  SPIN_PRIZES,
  getRankTitle,
  xpForLevel,
} from './data.js';
import { BottleShootEngine, SCREENS } from './engine.js';
import { GameRenderer } from './renderer.js';
import { drawGun, drawSunburstCard, preloadGunAssets } from './sprites.js';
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
  coinPill: document.getElementById('coin-pill'),
  coinCount: document.getElementById('coin-count'),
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
  btnPlay: document.getElementById('btn-play'),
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
  btnArmoryPlay: document.getElementById('btn-armory-play'),
  btnArmoryHome: document.getElementById('btn-armory-home'),
  btnResume: document.getElementById('btn-resume'),
  btnPauseRestart: document.getElementById('btn-pause-restart'),
  btnPauseHome: document.getElementById('btn-pause-home'),
  gameoverTitle: document.getElementById('gameover-title'),
  gameoverReason: document.getElementById('gameover-reason'),
  overScore: document.getElementById('over-score'),
  overBest: document.getElementById('over-best'),
  overStage: document.getElementById('over-stage'),
  overCoins: document.getElementById('over-coins'),
  btnRevive: document.getElementById('btn-revive'),
  btnRetry: document.getElementById('btn-retry'),
  btnOverGuns: document.getElementById('btn-over-guns'),
  btnOverHome: document.getElementById('btn-over-home'),
};

let renderer = null;
let toastTimer = null;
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
let saveDebounceTimer = null;

function scheduleSave() {
  clearTimeout(saveDebounceTimer);
  saveDebounceTimer = setTimeout(() => {
    saveDebounceTimer = null;
    persistSave(save);
  }, 150);
}
window.addEventListener('pagehide', () => {
  if (saveDebounceTimer) {
    clearTimeout(saveDebounceTimer);
    saveDebounceTimer = null;
    persistSave(save);
  }
});

function showToast(msg) {
  el.toast.textContent = msg;
  el.toast.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.toast.classList.add('hidden'), 2100);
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
    } else if (ev.type === 'coin_earned') {
      sound.play('coin', { streak: ev.streak || 1 });
      el.coinPill.classList.remove('bump');
      requestAnimationFrame(() => el.coinPill.classList.add('bump'));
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

renderer = new GameRenderer(canvas, engine);
preloadGunAssets();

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
    tokens: { ...save.tokens },
    targets: engine.targets.map((t) => ({ type: t.type, x: Math.round(t.x), y: Math.round(t.y), hp: t.hp, alive: t.alive, dir: t.dir, ghost: t.ghost })),
  }),
  jumpStage: (n) => {
    engine.stage = Math.max(1, Number(n) || 1);
    engine._loadStage(engine.stage);
    engine.screen = SCREENS.PLAYING;
    syncScreens();
    syncHud(true);
    return window.__BOTTLE_SHOOT__.getState();
  },
};

function syncSoundIcons() {
  el.iconSoundOn.classList.toggle('hidden', !save.soundEnabled);
  el.iconSoundOff.classList.toggle('hidden', save.soundEnabled);
}

function syncHeaderStats() {
  el.coinCount.textContent = String(save.coins);
  el.lvlBadge.textContent = String(save.playerLevel);
  el.lvlRank.textContent = getRankTitle(save.playerLevel);
  const pct = Math.min(100, Math.round((save.xp / xpForLevel(save.playerLevel)) * 100));
  el.xpFill.style.width = `${pct}%`;
}

function syncRewardDots() {
  el.dotDaily.classList.toggle('hidden', !engine.canClaimDaily());
  el.dotSpin.classList.toggle('hidden', !engine.canFreeSpin());
  const hasMission = engine.getMissionList().some((m) => m.completed && !m.claimed);
  el.dotMissions.classList.toggle('hidden', !hasMission);
}

function syncBoosters() {
  const apply = (id, costEl, btnEl) => {
    const owned = save.tokens[id] || 0;
    if (owned > 0) {
      costEl.textContent = `x${owned}`;
      costEl.classList.add('free');
    } else {
      costEl.textContent = `${BOOSTERS[id].price}`;
      costEl.classList.remove('free');
    }
    btnEl.classList.toggle('active', (id === 'laser' && engine.laserActive) || (id === 'slowmo' && engine.slowMoTimer > 0));
  };
  apply('ammo', el.costAmmo, el.boostAmmo);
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

function syncScreens() {
  const s = engine.screen;
  el.screenTitle.classList.toggle('hidden', s !== SCREENS.TITLE);
  el.screenGuns.classList.toggle('hidden', s !== SCREENS.GUNS);
  el.screenPaused.classList.toggle('hidden', s !== SCREENS.PAUSED);
  el.screenGameover.classList.toggle('hidden', s !== SCREENS.GAMEOVER);

  const showHud = s === SCREENS.READY || s === SCREENS.PLAYING || s === SCREENS.STAGE_CLEAR || s === SCREENS.PAUSED;
  el.hudOverlay.classList.toggle('hidden', !showHud);
  el.readyPrompt.classList.toggle('hidden', s !== SCREENS.READY);
  el.btnPause.classList.toggle('hidden', !(s === SCREENS.PLAYING || s === SCREENS.PAUSED));
  el.hudTimerBadge.classList.toggle('hidden', engine.mode !== 'battle');

  if (s === SCREENS.TITLE) {
    syncTitleBest();
    syncRewardDots();
  } else if (s === SCREENS.GUNS) {
    syncArmory();
  }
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

function syncGameOver() {
  const reasonMap = { red: 'You hit a red bottle!', timeout: 'Time is up!', ammo: 'Out of bullets!' };
  el.gameoverTitle.textContent = engine.gameOverReason === 'timeout' ? 'TIME UP!' : 'GAME OVER';
  el.gameoverReason.textContent = reasonMap[engine.gameOverReason] || 'Round complete';
  el.overScore.textContent = String(engine.score);
  el.overBest.textContent = String(engine.mode === 'battle' ? save.battleBest : save.bestScore);
  el.overStage.textContent = String(engine.stage);
  el.overCoins.textContent = engine.mode === 'battle' ? '—' : `+${engine.runCoins}`;

  const canRevive = !engine.reviveUsed && !(engine.gameOverReason === 'timeout' && engine.mode === 'battle');
  el.btnRevive.classList.toggle('hidden', !canRevive);
  el.btnRevive.textContent = `REVIVE +3 · ${REVIVE_COST}`;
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

function syncHud(force = false) {
  if (force || engine.score !== lastScoreVal) {
    el.hudScore.textContent = String(engine.score);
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
      el.stageTimerFill.style.width = `${pct}%`;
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
  if (tier === 2) el.hudFeverBadge.textContent = 'FIRE 2x';
  if (tier === 3) el.hudFeverBadge.textContent = 'FEVER 3x!';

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

  if (engine.slowMoTimer > 0 || engine.laserActive) {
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
    cell.innerHTML = `<span>DAY ${r.day}</span><span class="daily-amt">${r.label}</span>`;
    el.dailyGrid.appendChild(cell);
  });
  el.btnClaimDaily.textContent = canClaim ? 'CLAIM REWARD' : 'CLAIMED TODAY';
  el.btnClaimDaily.className = canClaim ? 'rect-btn rect-btn-buy' : 'rect-btn rect-btn-locked';
}

function drawWheel(angle) {
  const ctx = wheelCtx;
  const w = wheelCanvas.width;
  const cx = w / 2;
  const r = cx - 8;
  const slice = (Math.PI * 2) / SPIN_PRIZES.length;
  ctx.clearRect(0, 0, w, w);

  ctx.save();
  ctx.translate(cx, cx);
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
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.save();
    ctx.rotate(a0 + slice / 2);
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#fff';
    ctx.font = '900 10.5px "Rubik", sans-serif';
    ctx.fillText(p.label.replace('\n', ' '), r - 11, 0);
    ctx.restore();
  });

  ctx.beginPath();
  ctx.arc(0, 0, 22, 0, Math.PI * 2);
  ctx.fillStyle = '#1b242c';
  ctx.fill();
  ctx.strokeStyle = '#ffd93b';
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.restore();
}

function syncSpinButton() {
  if (engine.canFreeSpin()) {
    el.btnSpinGo.textContent = 'FREE SPIN';
    el.btnSpinGo.className = 'rect-btn rect-btn-buy';
  } else {
    el.btnSpinGo.textContent = `SPIN · ${SPIN_COST} COINS`;
    el.btnSpinGo.className = save.coins >= SPIN_COST ? 'rect-btn rect-btn-blue' : 'rect-btn rect-btn-locked';
  }
}

function renderMissionsModal() {
  const list = engine.getMissionList();
  el.missionsList.innerHTML = '';
  for (const m of list) {
    const pct = Math.min(100, Math.round((m.progress / m.target) * 100));
    const row = document.createElement('div');
    row.className = 'mission-row';
    const btnText = m.claimed ? 'DONE' : m.completed ? `CLAIM +${m.reward}` : `${m.progress}/${m.target}`;
    const btnCls = m.claimed ? 'mission-claim-btn done' : m.completed ? 'mission-claim-btn ready' : 'mission-claim-btn';
    row.innerHTML = `
      <div class="mission-info">
        <span class="mission-title">${m.label} (+${m.reward})</span>
        <div class="mission-bar"><div class="mission-fill" style="width:${pct}%"></div></div>
      </div>
      <button class="${btnCls}" type="button" data-mission="${m.id}">${btnText}</button>
    `;
    const btn = row.querySelector('button');
    btn.addEventListener('click', () => {
      if (m.completed && !m.claimed) {
        engine.claimMission(m.id);
        renderMissionsModal();
        syncRewardDots();
      }
    });
    el.missionsList.appendChild(row);
  }
}

// ---------- Wire Controls ----------
function unlockAndPlay(mode = engine.mode) {
  sound.unlock();
  engine.startNewGame(mode);
}

el.btnPlay.addEventListener('click', () => unlockAndPlay(engine.mode));
el.btnArmoryPlay.addEventListener('click', () => unlockAndPlay(engine.mode));
el.btnRetry.addEventListener('click', () => unlockAndPlay(engine.mode));
el.btnPauseRestart.addEventListener('click', () => unlockAndPlay(engine.mode));
el.btnRevive.addEventListener('click', () => engine.reviveRun());

el.modeClassic.addEventListener('click', () => { sound.unlock(); sound.play('touch-new'); engine.selectMode('classic'); syncTitleBest(); });
el.modeBattle.addEventListener('click', () => { sound.unlock(); sound.play('touch-new'); engine.selectMode('battle'); syncTitleBest(); });

el.btnGuns.addEventListener('click', () => { sound.unlock(); engine.openArmory(); });
el.btnOverGuns.addEventListener('click', () => { sound.unlock(); engine.openArmory(); });
el.btnArmoryHome.addEventListener('click', () => { sound.play('touch-new'); engine.openTitle(); });
el.btnPauseHome.addEventListener('click', () => { sound.play('touch-new'); engine.openTitle(); });
el.btnOverHome.addEventListener('click', () => { sound.play('touch-new'); engine.openTitle(); });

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

el.boostAmmo.addEventListener('click', () => { sound.unlock(); engine.useBooster('ammo'); syncBoosters(); syncHud(true); });
el.boostLaser.addEventListener('click', () => { sound.unlock(); engine.useBooster('laser'); syncBoosters(); });
el.boostSlowmo.addEventListener('click', () => { sound.unlock(); engine.useBooster('slowmo'); syncBoosters(); });

el.btnOpenDaily.addEventListener('click', () => { sound.unlock(); sound.play('touch-new'); renderDailyModal(); el.modalDaily.classList.remove('hidden'); });
el.btnClaimDaily.addEventListener('click', () => { engine.claimDailyReward(); renderDailyModal(); syncRewardDots(); });

el.btnOpenSpin.addEventListener('click', () => { sound.unlock(); sound.play('touch-new'); drawWheel(wheelAngle); syncSpinButton(); el.modalSpin.classList.remove('hidden'); });
el.btnSpinGo.addEventListener('click', () => {
  if (wheelSpinning) return;
  const res = engine.spinWheel();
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
    const curSlice = Math.floor((wheelAngle / slice) % SPIN_PRIZES.length);
    if (curSlice !== lastSlice) { lastSlice = curSlice; sound.play('wheel-tick'); }
    if (p < 1) requestAnimationFrame(animate);
    else {
      wheelSpinning = false;
      sound.play('stage-clear');
      showToast(`Won ${res.prize.label.replace('\n', ' ')}!`);
      syncSpinButton();
      syncHeaderStats();
      syncRewardDots();
    }
  };
  requestAnimationFrame(animate);
});

el.btnOpenMissions.addEventListener('click', () => { sound.unlock(); sound.play('touch-new'); renderMissionsModal(); el.modalMissions.classList.remove('hidden'); });

document.querySelectorAll('[data-close-modal]').forEach((btn) => {
  btn.addEventListener('click', () => {
    sound.play('touch-new');
    document.getElementById(btn.dataset.closeModal).classList.add('hidden');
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

canvas.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  sound.unlock();
  engine.triggerAction();
});

window.addEventListener('keydown', (e) => {
  if (e.code === 'Space' || e.code === 'Enter') {
    if (engine.screen === SCREENS.READY || engine.screen === SCREENS.PLAYING) {
      e.preventDefault();
      sound.unlock();
      engine.triggerAction();
    } else if (engine.screen === SCREENS.TITLE && el.modalDaily.classList.contains('hidden') && el.modalSpin.classList.contains('hidden') && el.modalMissions.classList.contains('hidden')) {
      e.preventDefault();
      unlockAndPlay(engine.mode);
    } else if (engine.screen === SCREENS.GAMEOVER) {
      e.preventDefault();
      unlockAndPlay(engine.mode);
    } else if (engine.screen === SCREENS.GUNS && e.code === 'Enter') {
      e.preventDefault();
      engine.tryUnlockOrSelectGun(engine.armoryIndex);
    }
  } else if (e.code === 'ArrowLeft' && engine.screen === SCREENS.GUNS) engine.stepArmory(-1);
  else if (e.code === 'ArrowRight' && engine.screen === SCREENS.GUNS) engine.stepArmory(1);
  else if (e.code === 'Escape' || e.code === 'KeyP') {
    if (engine.screen === SCREENS.PLAYING) engine.pause();
    else if (engine.screen === SCREENS.PAUSED) engine.resume();
  } else if (e.code === 'KeyM') el.btnSound.click();
});

window.addEventListener('resize', () => renderer.resize());
document.addEventListener('visibilitychange', () => {
  if (document.hidden && engine.screen === SCREENS.PLAYING) engine.pause();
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
