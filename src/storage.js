// Safe localStorage persistence for scores, coins, 12 guns, XP level,
// daily login streak, spin timer, booster tokens, missions & achievements.

const STORAGE_KEY = 'bottle_shoot_save_v2';

export function todayKey(now = Date.now()) {
  const d = new Date(now);
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
}

export function createDefaultSave() {
  return {
    bestScore: 0,
    battleBest: 0,
    coins: 50,
    pendingRunCoins: 0,
    selectedGun: 0,
    unlockedGuns: [0],
    soundEnabled: true,
    musicEnabled: true,
    xp: 0,
    playerLevel: 1,
    totalBottles: 0,
    totalBossKills: 0,
    dailyStreak: 0,
    lastDailyClaimDate: '',
    lastFreeSpinDate: '',
    tokens: { ammo: 1, laser: 1, slowmo: 0 },
    missionDate: '',
    missionSeedBestScore: 0,
    missionSeedLevel: 1,
    missionProgress: { bottles: 0, bestStage: 0, bestStreak: 0, bossKills: 0, goldHits: 0, stagesCleared: 0 },
    claimedMissions: [],
    achievements: [],
    adRewardDate: '',
    adsWatchedToday: 0,
    lastAdWatchedAt: 0,
  };
}

export function loadSave(storage = typeof localStorage !== 'undefined' ? localStorage : null) {
  const def = createDefaultSave();
  if (!storage) return def;
  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (!raw) {
      const legacyBest = Number.parseInt(storage.getItem('bottle_shoot_best') ?? '0', 10);
      const legacyBattle = Number.parseInt(storage.getItem('bottle_shoot_battle_best') ?? '0', 10);
      const legacyCoins = Number.parseInt(storage.getItem('bottle_shoot_coins') ?? '0', 10);
      const legacyGun = Number.parseInt(storage.getItem('bottle_shoot_selected_gun') ?? '0', 10);
      const legacyUnlockedRaw = storage.getItem('bottle_shoot_unlocked_guns');
      let unlockedGuns = [0];
      if (legacyUnlockedRaw) {
        const parsed = JSON.parse(legacyUnlockedRaw);
        if (Array.isArray(parsed)) unlockedGuns = Array.from(new Set([0, ...parsed.filter((n) => Number.isInteger(n) && n >= 0 && n <= 11)]));
      }
      return {
        ...def,
        bestScore: Number.isFinite(legacyBest) && legacyBest >= 0 ? legacyBest : 0,
        battleBest: Number.isFinite(legacyBattle) && legacyBattle >= 0 ? legacyBattle : 0,
        coins: Number.isFinite(legacyCoins) && legacyCoins > 0 ? legacyCoins : def.coins,
        selectedGun: unlockedGuns.includes(legacyGun) ? legacyGun : 0,
        unlockedGuns,
      };
    }

    const parsed = JSON.parse(raw);
    const unlocked = Array.isArray(parsed.unlockedGuns)
      ? Array.from(new Set([0, ...parsed.unlockedGuns.filter((n) => Number.isInteger(n) && n >= 0 && n <= 11)])).sort((a, b) => a - b)
      : [0];
    const recoveredPending = Math.max(0, Number(parsed.pendingRunCoins) || 0);
    const loadedCoins = Math.max(0, Number(parsed.coins) || 0) + recoveredPending;
    const result = {
      ...def,
      ...parsed,
      bestScore: Math.max(0, Number(parsed.bestScore) || 0),
      battleBest: Math.max(0, Number(parsed.battleBest) || 0),
      coins: loadedCoins,
      pendingRunCoins: 0,
      playerLevel: Math.max(1, Number(parsed.playerLevel) || 1),
      xp: Math.max(0, Number(parsed.xp) || 0),
      totalBottles: Math.max(0, Number(parsed.totalBottles) || 0),
      totalBossKills: Math.max(0, Number(parsed.totalBossKills) || 0),
      dailyStreak: Math.max(0, Math.min(7, Number(parsed.dailyStreak) || 0)),
      unlockedGuns: unlocked,
      selectedGun: unlocked.includes(parsed.selectedGun) ? parsed.selectedGun : 0,
      soundEnabled: parsed.soundEnabled !== false,
      musicEnabled: parsed.musicEnabled !== false,
      tokens: {
        ammo: Math.max(0, Number(parsed.tokens?.ammo) || 0),
        laser: Math.max(0, Number(parsed.tokens?.laser) || 0),
        slowmo: Math.max(0, Number(parsed.tokens?.slowmo) || 0),
      },
      missionSeedBestScore: Math.max(0, Number(parsed.missionSeedBestScore) || 0),
      missionSeedLevel: Math.max(1, Number(parsed.missionSeedLevel) || 1),
      missionProgress: {
        bottles: Math.max(0, Number(parsed.missionProgress?.bottles) || 0),
        bestStage: Math.max(0, Number(parsed.missionProgress?.bestStage) || 0),
        bestStreak: Math.max(0, Number(parsed.missionProgress?.bestStreak) || 0),
        bossKills: Math.max(0, Number(parsed.missionProgress?.bossKills) || 0),
        goldHits: Math.max(0, Number(parsed.missionProgress?.goldHits) || 0),
        stagesCleared: Math.max(0, Number(parsed.missionProgress?.stagesCleared) || 0),
      },
      claimedMissions: Array.isArray(parsed.claimedMissions) ? parsed.claimedMissions : [],
      achievements: Array.isArray(parsed.achievements) ? parsed.achievements : [],
      adRewardDate: typeof parsed.adRewardDate === 'string' ? parsed.adRewardDate : '',
      adsWatchedToday: Math.max(0, Number(parsed.adsWatchedToday) || 0),
      lastAdWatchedAt: Math.max(0, Number(parsed.lastAdWatchedAt) || 0),
    };
    if (recoveredPending > 0) persistSave(result, storage);
    return result;
  } catch {
    return def;
  }
}

export function persistSave(save, storage = typeof localStorage !== 'undefined' ? localStorage : null) {
  if (!storage) return;
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(save));
  } catch {
    // Ignore storage quota / private mode failures
  }
}
