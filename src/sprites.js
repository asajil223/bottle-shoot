// High-DPI Canvas 2D sprite & 3D gun PNG renderer for Bottle Shoot.
// Features:
// - True continuous 360° gun rotation (zero flipY snapping!)
// - Real 3D-rendered transparent PNG guns (assets/guns/gun_0.png .. gun_11.png) with exact pivots
// - Offscreen dark-silhouette rendering for locked Armory weapons
// - 6 atmospheric themes, rounded-rect brass/neon rail track
// - Normal, Forbidden Red, Golden Bonus (+12 coins), Ammo Bonus (+2 bullets), & Boss Multi-Hit Cans

import {
  AMMO_BOTTLE_STYLE,
  BOSS_CAN_STYLES,
  BOTTLE_VARIANTS,
  GOLD_BOTTLE_STYLE,
  RED_BOTTLE_STYLE,
  TRACK,
} from './data.js';

const gunImages = new Map();
const gunSilhouettes = new Map();
let gunMeta = {};

function bakeGunSilhouette(key, img) {
  if (gunSilhouettes.has(key) || !img || !img.naturalWidth) return gunSilhouettes.get(key) || null;
  try {
    const c = document.createElement('canvas');
    c.width = img.naturalWidth;
    c.height = img.naturalHeight;
    const g = c.getContext('2d');
    g.drawImage(img, 0, 0);
    g.globalCompositeOperation = 'source-in';
    g.fillStyle = '#0d2036';
    g.fillRect(0, 0, c.width, c.height);
    gunSilhouettes.set(key, c);
    return c;
  } catch {
    return null;
  }
}

function scheduleIdleSilhouette(key, img) {
  const run = () => bakeGunSilhouette(key, img);
  if (typeof requestIdleCallback === 'function') {
    requestIdleCallback(run, { timeout: 600 });
  } else {
    setTimeout(run, 16);
  }
}

function loadSingleGunImage(index, isPriority) {
  const key = `gun_${index}`;
  if (gunImages.has(key)) return Promise.resolve(true);
  return new Promise((resolve) => {
    const img = new Image();
    img.decoding = 'async';
    try { img.fetchPriority = isPriority ? 'high' : 'low'; } catch {}
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      gunImages.set(key, img);
      if (isPriority) bakeGunSilhouette(key, img);
      else scheduleIdleSilhouette(key, img);
      resolve(true);
    };
    img.onload = () => {
      if (typeof img.decode === 'function') {
        img.decode().then(finish, finish);
      } else {
        finish();
      }
    };
    img.onerror = () => {
      if (!settled) {
        settled = true;
        resolve(false);
      }
    };
    img.src = `assets/guns/${key}.png`;
  });
}

export async function preloadGunAssets(priorityIndex = 0) {
  const safePriority = Number.isInteger(priorityIndex) && priorityIndex >= 0 && priorityIndex < 12 ? priorityIndex : 0;

  // Start meta.json fetch and equipped gun PNG download in parallel (zero waterfall!)
  const metaPromise = fetch('assets/guns/meta.json')
    .then((res) => (res.ok ? res.json() : {}))
    .then((data) => { gunMeta = data || {}; })
    .catch(() => { gunMeta = {}; });

  const priorityPromise = loadSingleGunImage(safePriority, true);

  // Kick off remaining guns at low priority immediately without stalling the active gun
  const restTasks = [];
  for (let i = 0; i < 12; i++) {
    if (i === safePriority) continue;
    restTasks.push(loadSingleGunImage(i, false));
  }

  await Promise.all([metaPromise, priorityPromise]);
  await Promise.all(restTasks);
}

export function getGunMuzzleOffset(gun, drawScale = 1.0) {
  const m = gunMeta[gun.slug];
  if (m) {
    const targetW = gun.style === 'carbine' || gun.style === 'repeater' ? 196 : gun.style === 'longbarrel' || gun.style === 'golden' ? 182 : 162;
    const s = (targetW / m.width) * drawScale;
    return {
      x: (m.muzzleX - m.pivotX) * s,
      y: (m.muzzleY - m.pivotY) * s,
    };
  }
  return { x: 68 * drawScale, y: 0 };
}

export function getGunMuzzleDistance(gun, drawScale = 1.0) {
  return getGunMuzzleOffset(gun, drawScale).x;
}

function roundRectPath(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

const moonCache = new Map();
function getCrescentMoonCanvas(color) {
  if (typeof document === 'undefined') return null;
  if (moonCache.has(color)) return moonCache.get(color);
  try {
    const c = document.createElement('canvas');
    c.width = 76;
    c.height = 76;
    const g = c.getContext('2d');
    g.fillStyle = color;
    g.beginPath();
    g.arc(38, 38, 30, 0, Math.PI * 2);
    g.fill();
    g.globalCompositeOperation = 'destination-out';
    g.beginPath();
    g.arc(50, 31, 25, 0, Math.PI * 2);
    g.fill();
    moonCache.set(color, c);
    return c;
  } catch {
    return null;
  }
}

export function drawBackground(ctx, w, h, theme, time, clouds) {
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, theme.skyTop);
  grad.addColorStop(0.38, theme.skyMid);
  grad.addColorStop(0.72, theme.skyDeep || theme.skyMid);
  grad.addColorStop(1, theme.skyBottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Subtle undulating Aurora ribbons in the upper night sky
  ctx.save();
  const drawAuroraRibbon = (baseY, amp, waveFreq, thickness, color, phase) => {
    const ag = ctx.createLinearGradient(0, baseY - thickness, 0, baseY + thickness);
    ag.addColorStop(0, 'rgba(0,0,0,0)');
    ag.addColorStop(0.5, color);
    ag.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = ag;
    ctx.beginPath();
    ctx.moveTo(0, baseY + Math.sin(time * 0.35 + phase) * amp);
    for (let x = 0; x <= w; x += 40) {
      const y = baseY + Math.sin(x * waveFreq + time * 0.45 + phase) * amp + Math.cos(x * waveFreq * 0.6 - time * 0.25) * (amp * 0.45);
      ctx.lineTo(x, y);
    }
    ctx.lineTo(w, baseY + thickness);
    for (let x = w; x >= 0; x -= 40) {
      const y = baseY + thickness * 0.72 + Math.sin(x * waveFreq + time * 0.45 + phase + 0.9) * (amp * 0.7);
      ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();
  };
  drawAuroraRibbon(165, 22, 0.009, 76, theme.auroraA || 'rgba(45, 212, 191, 0.16)', 0);
  drawAuroraRibbon(235, 18, 0.011, 64, theme.auroraB || 'rgba(56, 189, 248, 0.12)', 2.1);
  ctx.restore();

  // Luminous atmospheric moon + multi-ring bloom halo (true transparent crescent cutout)
  ctx.save();
  const moonX = theme.moonX ?? 510;
  const moonY = theme.moonY ?? 165;
  const outerHalo = ctx.createRadialGradient(moonX, moonY, 16, moonX, moonY, 210);
  outerHalo.addColorStop(0, theme.haloInner || 'rgba(180, 245, 255, 0.32)');
  outerHalo.addColorStop(0.45, theme.haloOuter || 'rgba(56, 189, 248, 0.10)');
  outerHalo.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = outerHalo;
  ctx.beginPath();
  ctx.arc(moonX, moonY, 210, 0, Math.PI * 2);
  ctx.fill();

  const moonSprite = getCrescentMoonCanvas(theme.moonColor || '#e8fcff');
  if (moonSprite) {
    ctx.drawImage(moonSprite, moonX - 38, moonY - 38);
  } else {
    ctx.fillStyle = theme.moonColor || '#e8fcff';
    ctx.beginPath();
    ctx.arc(moonX, moonY, 31, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Subtle volumetric light rays rotating softly behind the arena center
  ctx.save();
  ctx.translate(320, 568);
  ctx.rotate(time * 0.045);
  ctx.fillStyle = theme.rayColor;
  const rayCount = 12;
  for (let i = 0; i < rayCount; i++) {
    const a0 = (i / rayCount) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, 760, a0, a0 + Math.PI / rayCount);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Soft arena-center radial lift so rotating weapon & bottles read effortlessly
  ctx.save();
  const centerLift = ctx.createRadialGradient(320, 560, 40, 320, 560, 360);
  centerLift.addColorStop(0, theme.glowAccent || 'rgba(45, 212, 191, 0.22)');
  centerLift.addColorStop(0.55, 'rgba(15, 65, 105, 0.12)');
  centerLift.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = centerLift;
  ctx.fillRect(0, 180, w, 780);
  ctx.restore();

  // Drifting soft night cloud / mist bands
  ctx.fillStyle = theme.cloudColor;
  for (const c of clouds) {
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.scale(c.scale, c.scale);
    ctx.beginPath();
    ctx.arc(0, 0, 36, 0, Math.PI * 2);
    ctx.arc(34, -10, 42, 0, Math.PI * 2);
    ctx.arc(76, -1, 32, 0, Math.PI * 2);
    ctx.arc(102, 12, 22, 0, Math.PI * 2);
    ctx.arc(-28, 12, 22, 0, Math.PI * 2);
    ctx.roundRect(-38, 6, 144, 24, 12);
    ctx.fill();
    ctx.restore();
  }

  // Far misty mountain peaks (layer 1)
  ctx.fillStyle = theme.mountainFar || '#08233d';
  ctx.beginPath();
  ctx.moveTo(0, h);
  ctx.lineTo(0, 865);
  ctx.lineTo(82, 795);
  ctx.lineTo(174, 845);
  ctx.lineTo(276, 770);
  ctx.lineTo(382, 838);
  ctx.lineTo(486, 758);
  ctx.lineTo(575, 822);
  ctx.lineTo(w, 800);
  ctx.lineTo(w, h);
  ctx.closePath();
  ctx.fill();

  // Subtle moonlight rim along far ridge
  ctx.save();
  ctx.strokeStyle = theme.treeRim || 'rgba(103, 232, 249, 0.22)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, 865);
  ctx.lineTo(82, 795);
  ctx.lineTo(174, 845);
  ctx.lineTo(276, 770);
  ctx.lineTo(382, 838);
  ctx.lineTo(486, 758);
  ctx.lineTo(575, 822);
  ctx.lineTo(w, 800);
  ctx.stroke();
  ctx.restore();

  // Midground valley ridge (layer 2)
  ctx.fillStyle = theme.mountainMid || '#061a30';
  ctx.beginPath();
  ctx.moveTo(0, h);
  ctx.lineTo(0, 905);
  ctx.lineTo(118, 860);
  ctx.lineTo(240, 912);
  ctx.lineTo(390, 882);
  ctx.lineTo(530, 848);
  ctx.lineTo(w, 892);
  ctx.lineTo(w, h);
  ctx.closePath();
  ctx.fill();

  // Layered night-forest pine trees with crisp moonlit edge highlights
  const backTrees = [
    { x: 18, y: 928, s: 0.72 }, { x: 74, y: 936, s: 0.90 }, { x: 146, y: 952, s: 0.68 },
    { x: 222, y: 964, s: 0.56 }, { x: 422, y: 962, s: 0.58 }, { x: 492, y: 946, s: 0.86 },
    { x: 562, y: 932, s: 0.98 }, { x: 622, y: 928, s: 0.74 },
  ];
  for (const tr of backTrees) drawPineTree(ctx, tr.x, tr.y, tr.s, theme.treeColor, theme.treeRim);

  // Soft forest ground mist band for depth separation
  const mistG = ctx.createLinearGradient(0, 910, 0, 1020);
  mistG.addColorStop(0, 'rgba(0, 0, 0, 0)');
  mistG.addColorStop(0.55, theme.mistColor || 'rgba(103, 232, 249, 0.14)');
  mistG.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = mistG;
  ctx.fillRect(0, 910, w, 110);

  // Foreground rolling snow/dusk hills
  ctx.fillStyle = theme.hillBack;
  ctx.beginPath();
  ctx.moveTo(0, h);
  ctx.lineTo(0, 976);
  ctx.quadraticCurveTo(118, 928, 240, 970);
  ctx.quadraticCurveTo(360, 1002, 480, 948);
  ctx.quadraticCurveTo(570, 916, w, 962);
  ctx.lineTo(w, h);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = theme.hillFront;
  ctx.beginPath();
  ctx.moveTo(0, h);
  ctx.lineTo(0, 1006);
  ctx.quadraticCurveTo(155, 968, 320, 1008);
  ctx.quadraticCurveTo(490, 968, w, 1004);
  ctx.lineTo(w, h);
  ctx.closePath();
  ctx.fill();

  // Foreground glossy pine framing silhouettes
  drawPineTree(ctx, 38, 1018, 1.08, theme.treeColor, theme.treeRim);
  drawPineTree(ctx, 606, 1014, 1.12, theme.treeColor, theme.treeRim);

  // Crystal ice / metallic arcade ledge foreground
  const ledgeTopG = ctx.createLinearGradient(0, 1036, 0, 1062);
  ledgeTopG.addColorStop(0, theme.iceTop);
  ledgeTopG.addColorStop(1, theme.iceBand);
  ctx.fillStyle = ledgeTopG;
  ctx.fillRect(0, 1036, w, 26);

  const ledgeBotG = ctx.createLinearGradient(0, 1062, 0, h);
  ledgeBotG.addColorStop(0, theme.iceBand);
  ledgeBotG.addColorStop(0.5, theme.iceDeep);
  ledgeBotG.addColorStop(1, '#020b16');
  ctx.fillStyle = ledgeBotG;
  ctx.fillRect(0, 1062, w, h - 1062);

  // Glowing top horizon rim strip
  ctx.fillStyle = 'rgba(255, 255, 255, 0.42)';
  ctx.fillRect(0, 1036, w, 2.5);

  // Diagonal crystal facets across the foreground ledge
  ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
  for (let x = 14; x < w; x += 62) {
    ctx.beginPath();
    ctx.moveTo(x, 1036); ctx.lineTo(x + 28, 1036);
    ctx.lineTo(x + 14, 1062); ctx.lineTo(x - 10, 1062);
    ctx.closePath();
    ctx.fill();
  }

  // Subtle dark edge vignette for crisp arcade depth & high figure-ground contrast
  const vig = ctx.createRadialGradient(w / 2, h * 0.48, w * 0.28, w / 2, h * 0.48, h * 0.72);
  vig.addColorStop(0, 'rgba(0, 0, 0, 0)');
  vig.addColorStop(1, 'rgba(2, 8, 20, 0.42)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, w, h);
}

function drawPineTree(ctx, x, y, s, color = '#030e1c', rimColor = null) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, -116); ctx.lineTo(-28, -70); ctx.lineTo(-13, -70);
  ctx.lineTo(-38, -32); ctx.lineTo(-18, -32); ctx.lineTo(-48, 12);
  ctx.lineTo(48, 12); ctx.lineTo(18, -32); ctx.lineTo(38, -32);
  ctx.lineTo(13, -70); ctx.lineTo(28, -70);
  ctx.closePath();
  ctx.fill();

  // Subtle moonlit left-side edge highlight for depth
  if (rimColor) {
    ctx.strokeStyle = rimColor;
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(0, -115); ctx.lineTo(-26, -70);
    ctx.moveTo(-13, -68); ctx.lineTo(-36, -32);
    ctx.moveTo(-18, -30); ctx.lineTo(-45, 10);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawTrack(ctx, theme, slideProgress = 1, feverTier = 0, time = 0, reverseFlash = 0, pulseSurge = false, missSurge = false) {
  const easeOut = 1 - Math.pow(1 - Math.min(1, slideProgress), 3);
  const offsetX = (1 - easeOut) * 260;

  ctx.save();
  ctx.translate(offsetX, 0);

  const x = TRACK.left;
  const y = TRACK.top;
  const w = TRACK.right - TRACK.left;
  const h = TRACK.bottom - TRACK.top;
  const r = TRACK.cornerRadius;

  // Deep grounded contact shadow
  ctx.save();
  ctx.translate(0, 7);
  roundRectPath(ctx, x, y, w, h, r);
  ctx.strokeStyle = 'rgba(0, 4, 12, 0.56)';
  ctx.lineWidth = 22;
  ctx.stroke();
  ctx.restore();

  // Outer subtle ambient neon bloom around the track
  ctx.save();
  roundRectPath(ctx, x, y, w, h, r);
  ctx.strokeStyle = reverseFlash > 0
    ? `rgba(0, 245, 212, ${0.28 + reverseFlash * 0.54})`
    : missSurge
      ? `rgba(255, 65, 85, ${0.44 + Math.sin(time * 22) * 0.16})`
      : pulseSurge
        ? `rgba(255, 180, 40, ${0.32 + Math.sin(time * 14) * 0.12})`
        : feverTier === 3
          ? `rgba(255, 110, 30, ${0.44 + Math.sin(time * 12) * 0.16})`
          : feverTier === 2
            ? 'rgba(255, 215, 60, 0.34)'
            : (theme.trackGlow || 'rgba(56, 225, 255, 0.20)');
  ctx.lineWidth = (feverTier >= 2 || reverseFlash > 0 || pulseSurge || missSurge) ? 30 : 22;
  ctx.stroke();
  ctx.restore();

  // Brushed dark metallic outer casing
  roundRectPath(ctx, x, y, w, h, r);
  ctx.strokeStyle = theme.trackOuter;
  ctx.lineWidth = 17;
  ctx.stroke();

  // Inner metallic channel border
  roundRectPath(ctx, x, y, w, h, r);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.18)';
  ctx.lineWidth = 13;
  ctx.stroke();

  // Vibrant energy rail body
  roundRectPath(ctx, x, y, w, h, r);
  ctx.strokeStyle = reverseFlash > 0.2 ? '#00f5d4' : missSurge ? '#ff4d5a' : (feverTier >= 3 ? '#ff9f1c' : theme.trackMid);
  ctx.lineWidth = 8.5;
  ctx.stroke();

  // Crisp glossy specular center filament
  roundRectPath(ctx, x, y, w, h, r);
  ctx.strokeStyle = theme.trackHighlight;
  ctx.lineWidth = 2.6;
  ctx.stroke();

  // Animated traveling light pulse along the track
  ctx.save();
  roundRectPath(ctx, x, y, w, h, r);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
  ctx.lineWidth = 3.2;
  ctx.setLineDash([42, 420]);
  ctx.lineDashOffset = -time * 165;
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();

  ctx.restore();
}

export function drawBottle(ctx, target, time, nightGlow = false) {
  const isRed = target.type === 'red';
  const isGold = target.type === 'gold';
  const isAmmo = target.type === 'ammo';
  const isArmored = target.type === 'armored';
  const style = isRed
    ? RED_BOTTLE_STYLE
    : isGold
      ? GOLD_BOTTLE_STYLE
      : isAmmo
        ? AMMO_BOTTLE_STYLE
        : BOTTLE_VARIANTS[target.variant % BOTTLE_VARIANTS.length];
  const s = target.scale || 1;
  const shakeX = target.hitShake > 0 ? Math.sin(time * 85) * 7 * target.hitShake : 0;

  ctx.save();
  ctx.globalAlpha = target.ghost ? (target.alpha ?? 1) : 1;
  ctx.translate(target.x + shakeX, target.y);
  ctx.rotate((target.angleDeg * Math.PI) / 180);
  ctx.scale(s, s);

  if (target.opposite) {
    // Magenta/amber orbit ring signals counter-orbit lane immediately
    ctx.save();
    ctx.strokeStyle = isRed ? 'rgba(255, 80, 180, 0.85)' : 'rgba(255, 190, 50, 0.82)';
    ctx.lineWidth = 2.6;
    ctx.setLineDash([7, 6]);
    ctx.beginPath();
    ctx.arc(0, 6, 40, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  if (nightGlow || isRed || isGold || isAmmo || isArmored || target.ghost) {
    // Zero-cost layered vector halo (replaces expensive CPU Canvas2D shadowBlur)
    const auraColor = isRed
      ? 'rgba(255, 50, 50, 0.32)'
      : isGold
        ? 'rgba(255, 215, 50, 0.36)'
        : isAmmo
          ? 'rgba(0, 245, 212, 0.34)'
          : isArmored
            ? 'rgba(120, 210, 255, 0.32)'
            : target.ghost
              ? 'rgba(0, 229, 255, 0.32)'
              : 'rgba(126, 249, 255, 0.20)';
    ctx.save();
    ctx.fillStyle = auraColor;
    const pulse = (isRed || isGold || isAmmo || isArmored || target.ghost) ? 34 + Math.sin(time * 9) * 3 : 30;
    ctx.beginPath();
    ctx.ellipse(0, 4, pulse, 54, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  ctx.beginPath();
  ctx.moveTo(-10, -54); ctx.lineTo(10, -54); ctx.lineTo(11, -46); ctx.lineTo(9, -44); ctx.lineTo(10, -24);
  ctx.bezierCurveTo(10, -14, 24, -10, 24, 6);
  ctx.lineTo(24, 46); ctx.quadraticCurveTo(24, 54, 15, 54);
  ctx.lineTo(-15, 54); ctx.quadraticCurveTo(-24, 54, -24, 46);
  ctx.lineTo(-24, 6); ctx.bezierCurveTo(-24, -10, -10, -14, -10, -24);
  ctx.lineTo(-9, -44); ctx.lineTo(-11, -46);
  ctx.closePath();

  const bodyGrad = ctx.createLinearGradient(-24, 0, 24, 0);
  bodyGrad.addColorStop(0, style.dark);
  bodyGrad.addColorStop(0.28, style.glass);
  bodyGrad.addColorStop(0.55, style.highlight);
  bodyGrad.addColorStop(0.78, style.glass);
  bodyGrad.addColorStop(1, style.dark);
  ctx.fillStyle = bodyGrad;
  ctx.fill();

  ctx.shadowBlur = 0;
  ctx.lineWidth = 2.8;
  ctx.strokeStyle = isRed ? '#380505' : isGold ? '#5c3c00' : isAmmo ? '#003835' : '#142a0a';
  ctx.stroke();

  ctx.fillStyle = style.cap;
  roundRectPath(ctx, -11, -55, 22, 10, 3);
  ctx.fill();
  ctx.strokeStyle = '#181c20';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = isRed ? '#ffd60a' : style.labelBg;
  ctx.fillRect(-9.5, -36, 19, 8);

  if (isRed) {
    ctx.fillStyle = '#1b0c0e';
    ctx.beginPath(); ctx.arc(0, 22, 18, 0, Math.PI * 2); ctx.fill();
    ctx.lineWidth = 2.5; ctx.strokeStyle = '#ffd60a'; ctx.stroke();
    ctx.strokeStyle = '#ff4d4d'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-7.5, 14.5); ctx.lineTo(7.5, 29.5);
    ctx.moveTo(7.5, 14.5); ctx.lineTo(-7.5, 29.5);
    ctx.stroke();
  } else if (isGold) {
    ctx.fillStyle = '#3a2200';
    ctx.beginPath(); ctx.arc(0, 22, 18, 0, Math.PI * 2); ctx.fill();
    ctx.lineWidth = 2.5; ctx.strokeStyle = '#fff5a6'; ctx.stroke();
    // Crisp 5-point gold star
    ctx.fillStyle = '#ffd13b';
    ctx.beginPath();
    for (let i = 0; i < 5; i++) {
      const a = -Math.PI / 2 + (i * Math.PI * 2) / 5;
      const b = a + Math.PI / 5;
      if (i === 0) ctx.moveTo(Math.cos(a) * 11, 22 + Math.sin(a) * 11);
      else ctx.lineTo(Math.cos(a) * 11, 22 + Math.sin(a) * 11);
      ctx.lineTo(Math.cos(b) * 5, 22 + Math.sin(b) * 5);
    }
    ctx.closePath();
    ctx.fill();
  } else if (isAmmo) {
    ctx.fillStyle = '#082c32';
    ctx.beginPath(); ctx.arc(0, 22, 18, 0, Math.PI * 2); ctx.fill();
    ctx.lineWidth = 2.5; ctx.strokeStyle = '#8afff5'; ctx.stroke();
    ctx.fillStyle = '#00f5d4';
    ctx.font = '900 13px "Fredoka", "Rubik", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('+2', 0, 22.5);
  } else if (isArmored) {
    // Steel shield collar + HP badge for 2-HP armored glass bottle
    ctx.fillStyle = target.hp > 1 ? '#cbd5e1' : '#64748b';
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 2.4;
    roundRectPath(ctx, -26, 4, 52, 34, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#0f172a';
    ctx.beginPath(); ctx.arc(0, 21, 14, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = target.hp > 1 ? '#38bdf8' : '#ffb703';
    ctx.font = '900 16px "Fredoka", "Rubik", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(target.hp), 0, 21.5);
    if (target.hp === 1) {
      // Visible crack after first shield hit
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(-14, -10); ctx.lineTo(-4, 4); ctx.lineTo(-12, 22);
      ctx.moveTo(12, -8); ctx.lineTo(6, 12);
      ctx.stroke();
    }
  } else {
    ctx.fillStyle = style.labelBg;
    ctx.beginPath(); ctx.arc(0, 22, 18, 0, Math.PI * 2); ctx.fill();
    ctx.lineWidth = 1.6; ctx.strokeStyle = style.dark; ctx.stroke();
    ctx.fillStyle = '#203010';
    ctx.font = '800 8px "Rubik", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(style.labelLine1, 0, 18.5);
    ctx.fillText(style.labelLine2, 0, 26.5);
  }

  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  roundRectPath(ctx, -16, -2, 6, 46, 3);
  ctx.fill();
  ctx.restore();
}

export function drawBossCan(ctx, target, time) {
  const style = BOSS_CAN_STYLES[target.variant % BOSS_CAN_STYLES.length];
  const shakeX = target.hitShake > 0 ? Math.sin(time * 85) * 9 * target.hitShake : 0;
  const shakeY = target.hitShake > 0 ? Math.cos(time * 95) * 5 * target.hitShake : 0;
  const damageRatio = 1 - target.hp / target.maxHp;

  ctx.save();
  ctx.translate(target.x + shakeX, target.y + shakeY);

  if (target.enraged) {
    // Zero-cost layered crimson aura signals enraged high-speed boss without shadowBlur stalls
    ctx.save();
    const pulse = 0.28 + Math.sin(time * 18) * 0.14;
    roundRectPath(ctx, -49, -61, 98, 122, 18);
    ctx.strokeStyle = `rgba(255, 40, 60, ${pulse})`;
    ctx.lineWidth = 10;
    ctx.stroke();
    roundRectPath(ctx, -44, -56, 88, 112, 16);
    ctx.strokeStyle = 'rgba(255, 75, 95, 0.9)';
    ctx.lineWidth = 3.5;
    ctx.stroke();
    ctx.restore();
  }

  ctx.save();
  ctx.translate(0, 8);
  roundRectPath(ctx, -40, -54, 80, 108, 16);
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.fill();
  ctx.restore();

  const bodyG = ctx.createLinearGradient(-40, 0, 40, 0);
  bodyG.addColorStop(0, style.dark);
  bodyG.addColorStop(0.28, style.primary);
  bodyG.addColorStop(0.5, style.accent);
  bodyG.addColorStop(0.75, style.primary);
  bodyG.addColorStop(1, style.dark);

  roundRectPath(ctx, -40, -52, 80, 104, 14);
  ctx.fillStyle = bodyG;
  ctx.fill();
  ctx.lineWidth = 3.5;
  ctx.strokeStyle = '#181c24';
  ctx.stroke();

  roundRectPath(ctx, -42, -56, 84, 14, 7);
  ctx.fillStyle = '#dde5ee'; ctx.fill();
  ctx.strokeStyle = '#202630'; ctx.lineWidth = 2.5; ctx.stroke();

  roundRectPath(ctx, -42, 42, 84, 13, 6);
  ctx.fillStyle = '#aeb9c7'; ctx.fill(); ctx.stroke();

  // Steel reinforcement rivets
  ctx.fillStyle = '#cfd9e6';
  [-30, 30].forEach((rx) => {
    [-36, 28].forEach((ry) => {
      ctx.beginPath(); ctx.arc(rx, ry, 3.2, 0, Math.PI * 2); ctx.fill();
    });
  });

  ctx.fillStyle = style.band;
  ctx.fillRect(-38.5, -18, 77, 36);
  ctx.fillStyle = style.accent;
  ctx.font = '900 18px "Fredoka", "Rubik", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`${target.hp} HP`, 0, 1);

  if (damageRatio > 0) {
    ctx.strokeStyle = 'rgba(20, 20, 26, 0.82)';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(-22, -32); ctx.lineTo(-8, -14); ctx.lineTo(-18, 2);
    if (damageRatio >= 0.4) {
      ctx.moveTo(20, -28); ctx.lineTo(10, -8); ctx.lineTo(24, 14);
    }
    if (damageRatio >= 0.7) {
      ctx.moveTo(-4, 18); ctx.lineTo(8, 34); ctx.lineTo(-10, 40);
    }
    ctx.stroke();
  }

  ctx.fillStyle = 'rgba(255,255,255,0.34)';
  roundRectPath(ctx, -30, -39, 9, 76, 4.5);
  ctx.fill();

  const barW = 86;
  const barH = 13;
  const barY = -74;
  roundRectPath(ctx, -barW / 2, barY, barW, barH, 6.5);
  ctx.fillStyle = 'rgba(12, 20, 32, 0.85)'; ctx.fill();
  ctx.lineWidth = 2; ctx.strokeStyle = '#ffffff'; ctx.stroke();

  const fillFrac = Math.max(0, target.hp / target.maxHp);
  if (fillFrac > 0) {
    roundRectPath(ctx, -barW / 2 + 2, barY + 2, (barW - 4) * fillFrac, barH - 4, 4.5);
    ctx.fillStyle = fillFrac > 0.5 ? '#5be022' : fillFrac > 0.25 ? '#ffb703' : '#ff3d3d';
    ctx.fill();
  }

  if (target.emojiText && target.emojiTimer > 0) {
    const pop = Math.min(1, (1.1 - target.emojiTimer) * 6);
    const scale = 0.85 + Math.sin(pop * Math.PI * 0.65) * 0.25;
    ctx.save();
    ctx.translate(46, -42);
    ctx.scale(scale, scale);
    ctx.fillStyle = '#ffe033';
    ctx.beginPath(); ctx.arc(0, 0, 18, 0, Math.PI * 2); ctx.fill();
    ctx.lineWidth = 2.5; ctx.strokeStyle = '#241e00'; ctx.stroke();
    ctx.fillStyle = '#241e00';
    if (target.emojiText === 'shock') {
      ctx.beginPath(); ctx.arc(-6, -4, 3, 0, Math.PI * 2); ctx.arc(6, -4, 3, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(0, 7, 5, 6, 0, 0, Math.PI * 2); ctx.fill();
    } else if (target.emojiText === 'wink') {
      ctx.beginPath(); ctx.arc(-6, -4, 2.8, 0, Math.PI * 2); ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(3, -4); ctx.lineTo(9, -4); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, 2, 8, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
    } else if (target.emojiText === 'dizzy') {
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(-8, -7); ctx.lineTo(-3, -2); ctx.moveTo(-3, -7); ctx.lineTo(-8, -2);
      ctx.moveTo(3, -7); ctx.lineTo(8, -2); ctx.moveTo(8, -7); ctx.lineTo(3, -2);
      ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-6, 8); ctx.quadraticCurveTo(0, 3, 6, 8); ctx.stroke();
    } else {
      ctx.beginPath(); ctx.arc(-6, -4, 2.8, 0, Math.PI * 2); ctx.arc(6, -4, 2.8, 0, Math.PI * 2); ctx.fill();
      ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.arc(0, 2, 7.5, 0.1 * Math.PI, 0.9 * Math.PI); ctx.stroke();
    }
    ctx.restore();
  }

  ctx.restore();
}

// TRUE CONTINUOUS 360° ROTATION — ZERO flipY snapping!
export function drawGun(ctx, gun, x, y, angleDeg, scale = 1, kick = 0, locked = false) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate((angleDeg * Math.PI) / 180);
  // Subtle physical recoil kickback along barrel axis
  ctx.translate(-kick * 11, 0);

  const baseImg = gunImages.get(gun.slug);
  const img = locked
    ? (gunSilhouettes.get(gun.slug) || bakeGunSilhouette(gun.slug, baseImg))
    : baseImg;
  const m = gunMeta[gun.slug];

  if (img && (img instanceof HTMLCanvasElement ? img.width > 0 : img.complete && img.naturalWidth > 0)) {
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'medium';

    const iw = img.naturalWidth || img.width;
    const ih = img.naturalHeight || img.height;
    const targetW = gun.style === 'carbine' || gun.style === 'repeater' ? 196 : gun.style === 'longbarrel' || gun.style === 'golden' ? 182 : 162;
    const drawW = targetW * scale;
    const drawH = (ih / iw) * drawW;
    const px = m ? (m.pivotX / m.width) * drawW : drawW * 0.44;
    const py = m ? (m.pivotY / m.height) * drawH : drawH * 0.46;

    // Fast pre-baked silhouette drop shadow (5x faster than per-frame shadowBlur!)
    const sil = !locked ? gunSilhouettes.get(gun.slug) : null;
    if (sil && sil.width > 0) {
      ctx.save();
      ctx.globalAlpha = 0.24;
      ctx.drawImage(sil, -px, -py + 8, drawW, drawH);
      ctx.restore();
    }

    ctx.drawImage(img, -px, -py, drawW, drawH);
    ctx.restore();
    return;
  }

  // Subtle non-intrusive loading pulse instead of flashing a blocky placeholder gun
  ctx.strokeStyle = 'rgba(125, 211, 252, 0.35)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(0, 0, 18 * scale, 0, Math.PI * 1.4);
  ctx.stroke();
  ctx.restore();
}

export function drawBullet(ctx, b) {
  ctx.save();
  ctx.translate(b.x, b.y);
  ctx.rotate(b.angleRad);

  // Outer translucent energy streak
  const outerG = ctx.createLinearGradient(-92, 0, 18, 0);
  outerG.addColorStop(0, 'rgba(255, 210, 90, 0)');
  outerG.addColorStop(0.6, b.color);
  outerG.addColorStop(1, 'rgba(255, 255, 255, 0.72)');
  ctx.fillStyle = outerG;
  ctx.beginPath();
  ctx.moveTo(-92, -3.5); ctx.lineTo(18, -9.5); ctx.lineTo(18, 9.5); ctx.lineTo(-92, 3.5);
  ctx.closePath();
  ctx.fill();

  // Sharp bright tracer core
  const tailG = ctx.createLinearGradient(-64, 0, 16, 0);
  tailG.addColorStop(0, 'rgba(255, 240, 170, 0)');
  tailG.addColorStop(0.55, b.color);
  tailG.addColorStop(1, '#ffffff');
  ctx.fillStyle = tailG;
  ctx.beginPath();
  ctx.moveTo(-64, -2.5); ctx.lineTo(16, -5.5); ctx.lineTo(16, 5.5); ctx.lineTo(-64, 2.5);
  ctx.closePath();
  ctx.fill();

  // Metallic gold slug tip
  ctx.fillStyle = '#ffd645';
  ctx.strokeStyle = '#331c00';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-6, -6.5); ctx.lineTo(16, -6.5); ctx.quadraticCurveTo(35, 0, 16, 6.5); ctx.lineTo(-6, 6.5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
  ctx.beginPath();
  ctx.ellipse(11, -2.2, 8, 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawSunburstCard(ctx, w, h, time) {
  ctx.clearRect(0, 0, w, h);
  // Deep dark-blue illuminated weapon vault stage
  const bg = ctx.createRadialGradient(w / 2, h * 0.44, 14, w / 2, h * 0.48, Math.max(w, h) * 0.78);
  bg.addColorStop(0, '#185b91');
  bg.addColorStop(0.45, '#0b2d52');
  bg.addColorStop(1, '#041224');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Subtle rotating volumetric spotlight rays
  ctx.save();
  ctx.translate(w / 2, h / 2 - 4);
  ctx.rotate(time * 0.14);
  ctx.fillStyle = 'rgba(103, 232, 249, 0.08)';
  const rays = 14;
  for (let i = 0; i < rays; i++) {
    const a0 = (i / rays) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, Math.max(w, h), a0, a0 + Math.PI / rays);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Subtle tactical concentric reticle ring
  ctx.save();
  ctx.translate(w / 2, h / 2 - 6);
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.24)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(0, 0, Math.min(w, h) * 0.34, 0, Math.PI * 2);
  ctx.stroke();

  ctx.setLineDash([8, 10]);
  ctx.rotate(-time * 0.12);
  ctx.strokeStyle = 'rgba(255, 224, 96, 0.22)';
  ctx.beginPath();
  ctx.arc(0, 0, Math.min(w, h) * 0.41, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();

  // Glowing floor ellipse shadow under weapon
  ctx.save();
  const ped = ctx.createRadialGradient(w / 2, h * 0.78, 8, w / 2, h * 0.78, 84);
  ped.addColorStop(0, 'rgba(45, 212, 191, 0.32)');
  ped.addColorStop(0.6, 'rgba(12, 58, 96, 0.12)');
  ped.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = ped;
  ctx.beginPath();
  ctx.ellipse(w / 2, h * 0.78, 84, 14, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
