// High-DPI Canvas 2D sprite & 3D gun PNG renderer for Bottle Shoot.
// Features:
// - True continuous 360° gun rotation (zero flipY snapping!)
// - Real 3D-rendered transparent PNG guns (assets/guns/gun_0.png .. gun_11.png) with exact pivots
// - Offscreen dark-silhouette rendering for locked Armory weapons
// - 3 atmospheric themes, rounded-rect brass/neon rail track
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

export async function preloadGunAssets() {
  try {
    const res = await fetch('assets/guns/meta.json');
    if (res.ok) gunMeta = await res.json();
  } catch {
    gunMeta = {};
  }

  const tasks = [];
  for (let i = 0; i < 12; i++) {
    const key = `gun_${i}`;
    tasks.push(
      new Promise((resolve) => {
        const img = new Image();
        img.onload = () => {
          gunImages.set(key, img);
          // Pre-bake clean alpha-masked silhouette for locked Armory state
          try {
            const c = document.createElement('canvas');
            c.width = img.naturalWidth;
            c.height = img.naturalHeight;
            const g = c.getContext('2d');
            g.drawImage(img, 0, 0);
            g.globalCompositeOperation = 'source-in';
            g.fillStyle = '#182430';
            g.fillRect(0, 0, c.width, c.height);
            gunSilhouettes.set(key, c);
          } catch {
            // ignore offscreen errors
          }
          resolve(true);
        };
        img.onerror = () => resolve(false);
        img.src = `assets/guns/${key}.png`;
      }),
    );
  }
  await Promise.all(tasks);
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

export function drawBackground(ctx, w, h, theme, time, clouds) {
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, theme.skyTop);
  grad.addColorStop(0.55, theme.skyMid);
  grad.addColorStop(1, theme.skyBottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  if (theme.id === 2) {
    ctx.save();
    const moonX = 505;
    const moonY = 175;
    const mg = ctx.createRadialGradient(moonX, moonY, 10, moonX, moonY, 125);
    mg.addColorStop(0, 'rgba(220, 252, 255, 0.35)');
    mg.addColorStop(1, 'rgba(220, 252, 255, 0)');
    ctx.fillStyle = mg;
    ctx.beginPath();
    ctx.arc(moonX, moonY, 125, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e8fbff';
    ctx.beginPath();
    ctx.arc(moonX, moonY, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = theme.skyTop;
    ctx.beginPath();
    ctx.arc(moonX + 14, moonY - 8, 29, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  } else if (theme.id === 1) {
    const sunG = ctx.createRadialGradient(320, 810, 20, 320, 810, 280);
    sunG.addColorStop(0, 'rgba(255, 240, 180, 0.72)');
    sunG.addColorStop(0.45, 'rgba(255, 190, 110, 0.28)');
    sunG.addColorStop(1, 'rgba(255, 160, 80, 0)');
    ctx.fillStyle = sunG;
    ctx.fillRect(0, 500, w, 636);
  }

  // Rotating sunburst rays centered on gun pivot
  ctx.save();
  ctx.translate(320, 568);
  ctx.rotate(time * 0.08);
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

  ctx.fillStyle = theme.cloudColor;
  for (const c of clouds) {
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.scale(c.scale, c.scale);
    ctx.beginPath();
    ctx.arc(0, 0, 36, 0, Math.PI * 2);
    ctx.arc(32, -12, 42, 0, Math.PI * 2);
    ctx.arc(72, -2, 34, 0, Math.PI * 2);
    ctx.arc(98, 12, 24, 0, Math.PI * 2);
    ctx.arc(-28, 12, 24, 0, Math.PI * 2);
    ctx.roundRect(-36, 6, 140, 26, 13);
    ctx.fill();
    ctx.restore();
  }

  ctx.fillStyle = theme.treeColor;
  if (theme.id === 1) {
    ctx.beginPath();
    ctx.moveTo(0, h);
    ctx.lineTo(0, 910);
    ctx.lineTo(75, 910);
    ctx.lineTo(95, 845);
    ctx.lineTo(190, 845);
    ctx.lineTo(215, 920);
    ctx.lineTo(395, 920);
    ctx.lineTo(420, 865);
    ctx.lineTo(545, 865);
    ctx.lineTo(575, 905);
    ctx.lineTo(w, 905);
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fill();
    drawCactus(ctx, 135, 955, 0.85, theme.treeColor);
    drawCactus(ctx, 515, 955, 1.0, theme.treeColor);
  } else {
    const trees = [
      { x: 40, y: 940, s: 1.0 }, { x: 118, y: 955, s: 0.72 },
      { x: 185, y: 965, s: 0.56 }, { x: 465, y: 955, s: 0.82 },
      { x: 540, y: 948, s: 0.68 }, { x: 608, y: 938, s: 0.95 },
    ];
    for (const tr of trees) drawPineTree(ctx, tr.x, tr.y, tr.s);
  }

  ctx.fillStyle = theme.hillBack;
  ctx.beginPath();
  ctx.moveTo(0, h);
  ctx.lineTo(0, 978);
  ctx.quadraticCurveTo(110, 932, 230, 972);
  ctx.quadraticCurveTo(350, 1005, 470, 952);
  ctx.quadraticCurveTo(565, 916, w, 962);
  ctx.lineTo(w, h);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = theme.hillFront;
  ctx.beginPath();
  ctx.moveTo(0, h);
  ctx.lineTo(0, 1005);
  ctx.quadraticCurveTo(155, 970, 320, 1012);
  ctx.quadraticCurveTo(490, 968, w, 1002);
  ctx.lineTo(w, h);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = theme.iceTop;
  ctx.fillRect(0, 1038, w, 24);
  ctx.fillStyle = theme.iceBand;
  ctx.fillRect(0, 1062, w, 34);
  ctx.fillStyle = theme.iceDeep;
  ctx.fillRect(0, 1096, w, 40);

  ctx.fillStyle = 'rgba(255,255,255,0.28)';
  for (let x = 16; x < w; x += 64) {
    ctx.beginPath();
    ctx.moveTo(x, 1038); ctx.lineTo(x + 28, 1038);
    ctx.lineTo(x + 18, 1062); ctx.lineTo(x - 6, 1062);
    ctx.closePath();
    ctx.fill();
  }
}

function drawPineTree(ctx, x, y, s) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.beginPath();
  ctx.moveTo(0, -108); ctx.lineTo(-26, -68); ctx.lineTo(-12, -68);
  ctx.lineTo(-36, -32); ctx.lineTo(-18, -32); ctx.lineTo(-46, 8);
  ctx.lineTo(46, 8); ctx.lineTo(18, -32); ctx.lineTo(36, -32);
  ctx.lineTo(12, -68); ctx.lineTo(26, -68);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawCactus(ctx, x, y, s, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.fillStyle = color;
  roundRectPath(ctx, -9, -110, 18, 110, 9); ctx.fill();
  roundRectPath(ctx, -30, -82, 22, 12, 6); ctx.fill();
  roundRectPath(ctx, -30, -102, 12, 30, 6); ctx.fill();
  roundRectPath(ctx, 8, -68, 22, 12, 6); ctx.fill();
  roundRectPath(ctx, 18, -94, 12, 36, 6); ctx.fill();
  ctx.restore();
}

export function drawTrack(ctx, theme, slideProgress = 1, feverTier = 0, time = 0, reverseFlash = 0, pulseSurge = false) {
  const easeOut = 1 - Math.pow(1 - Math.min(1, slideProgress), 3);
  const offsetX = (1 - easeOut) * 260;

  ctx.save();
  ctx.translate(offsetX, 0);

  const x = TRACK.left;
  const y = TRACK.top;
  const w = TRACK.right - TRACK.left;
  const h = TRACK.bottom - TRACK.top;
  const r = TRACK.cornerRadius;

  ctx.save();
  ctx.translate(0, 6);
  roundRectPath(ctx, x, y, w, h, r);
  ctx.strokeStyle = 'rgba(0,0,0,0.22)';
  ctx.lineWidth = 17;
  ctx.stroke();
  ctx.restore();

  if (feverTier >= 2 || reverseFlash > 0 || pulseSurge) {
    ctx.save();
    roundRectPath(ctx, x, y, w, h, r);
    ctx.strokeStyle = reverseFlash > 0
      ? `rgba(0, 245, 212, ${reverseFlash * 0.72})`
      : pulseSurge
        ? `rgba(255, 165, 30, ${0.30 + Math.sin(time * 14) * 0.14})`
        : feverTier === 3
          ? `rgba(255, 110, 30, ${0.45 + Math.sin(time * 12) * 0.2})`
          : 'rgba(255, 215, 60, 0.35)';
    ctx.lineWidth = 26;
    ctx.stroke();
    ctx.restore();
  }

  roundRectPath(ctx, x, y, w, h, r);
  ctx.strokeStyle = theme.trackOuter;
  ctx.lineWidth = 15;
  ctx.stroke();

  roundRectPath(ctx, x, y, w, h, r);
  ctx.strokeStyle = reverseFlash > 0.2 ? '#00f5d4' : (feverTier >= 3 ? '#ff9f1c' : theme.trackMid);
  ctx.lineWidth = 10;
  ctx.stroke();

  roundRectPath(ctx, x, y, w, h, r);
  ctx.strokeStyle = theme.trackHighlight;
  ctx.lineWidth = 3;
  ctx.stroke();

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

  const img = locked ? gunSilhouettes.get(gun.slug) : gunImages.get(gun.slug);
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

  // Fallback crisp vector silhouette while image loads
  ctx.scale(scale * 1.15, scale * 1.15);
  ctx.fillStyle = locked ? '#182430' : gun.accent;
  ctx.strokeStyle = '#171b22';
  ctx.lineWidth = 2.4;
  roundRectPath(ctx, -20, -14, 68, 18, 4);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = locked ? '#182430' : gun.secondary;
  ctx.beginPath();
  ctx.moveTo(-16, 4); ctx.lineTo(-34, 34); ctx.lineTo(-16, 36); ctx.lineTo(-2, 8); ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

export function drawBullet(ctx, b) {
  ctx.save();
  ctx.translate(b.x, b.y);
  ctx.rotate(b.angleRad);

  const tailG = ctx.createLinearGradient(-76, 0, 14, 0);
  tailG.addColorStop(0, 'rgba(255, 210, 90, 0)');
  tailG.addColorStop(0.55, b.color);
  tailG.addColorStop(1, '#fff5cc');
  ctx.fillStyle = tailG;
  ctx.beginPath();
  ctx.moveTo(-76, -4.5); ctx.lineTo(14, -7.5); ctx.lineTo(14, 7.5); ctx.lineTo(-76, 4.5);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#ffd13b';
  ctx.strokeStyle = '#332000';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-6, -7); ctx.lineTo(16, -7); ctx.quadraticCurveTo(34, 0, 16, 7); ctx.lineTo(-6, 7);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

export function drawSunburstCard(ctx, w, h, time) {
  ctx.clearRect(0, 0, w, h);
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#50b6ff');
  bg.addColorStop(1, '#a9e2ff');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  ctx.save();
  ctx.translate(w / 2, h / 2);
  ctx.rotate(time * 0.25);
  ctx.fillStyle = 'rgba(255,255,255,0.20)';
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
}
