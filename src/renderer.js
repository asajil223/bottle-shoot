// High-DPI Canvas 2D renderer with 3D gun PNGs, Laser Sight targeting beam,
// Slow-Mo vignette, Fire Fever aura, shatter shards, confetti, and flying coins.

import {
  AMMO_BOTTLE_STYLE,
  BOSS_CAN_STYLES,
  BOTTLE_VARIANTS,
  GOLD_BOTTLE_STYLE,
  GUN_CENTER,
  LOGICAL_HEIGHT,
  LOGICAL_WIDTH,
  THEMES,
} from './data.js';
import { SCREENS } from './engine.js';
import {
  drawBackground,
  drawBossCan,
  drawBottle,
  drawBullet,
  drawGun,
  drawTrack,
  getGunMuzzleDistance,
  getGunMuzzleOffset,
} from './sprites.js';

export class GameRenderer {
  constructor(canvas, engine) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.engine = engine;
    this.time = 0;
    this.dpr = 1;

    this.particles = [];
    this.flashes = [];
    this.popups = [];
    this.flyingCoins = [];
    this.enterTrans = 1;
    this.enterFrom = null;

    this.clouds = [
      { x: 95, y: 170, scale: 0.9, speed: 12 },
      { x: 470, y: 120, scale: 1.05, speed: 9 },
      { x: 540, y: 420, scale: 0.85, speed: 15 },
      { x: 75, y: 475, scale: 0.72, speed: 11 },
    ];

    this.ambient = Array.from({ length: 42 }, (_, i) => ({
      x: (i * 97) % LOGICAL_WIDTH,
      y: (i * 151) % LOGICAL_HEIGHT,
      size: 2.2 + (i % 4) * 1.4,
      speed: 24 + (i % 5) * 14,
      drift: (i % 3) - 1,
      phase: i * 0.7,
    }));

    this.resize();
  }

  resize() {
    const rect = this.canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.dpr = dpr;
    const width = Math.max(1, Math.round(rect.width * dpr));
    const height = Math.max(1, Math.round(rect.height * dpr));
    if (this.canvas.width !== width || this.canvas.height !== height) {
      this.canvas.width = width;
      this.canvas.height = height;
    }
  }

  onEngineEvent(ev) {
    switch (ev.type) {
      case 'fired': {
        const mo = getGunMuzzleOffset(ev.gun, 1.0);
        const cos = Math.cos(ev.angleRad);
        const sin = Math.sin(ev.angleRad);
        const fx = GUN_CENTER.x + cos * mo.x - sin * mo.y;
        const fy = GUN_CENTER.y + sin * mo.x + cos * mo.y;
        this.flashes.push({ x: fx, y: fy, angleRad: ev.angleRad, life: 0.14, maxLife: 0.14, color: ev.gun.bulletColor });
        for (let i = 0; i < 6; i++) {
          const spread = ev.angleRad + (Math.random() - 0.5) * 0.9;
          const spd = 80 + Math.random() * 140;
          this.particles.push({
            x: fx, y: fy,
            vx: Math.cos(spread) * spd, vy: Math.sin(spread) * spd,
            rot: 0, vRot: 0, size: 5 + Math.random() * 7,
            color: 'rgba(255,255,255,0.65)', life: 0.25 + Math.random() * 0.15,
            maxLife: 0.4, gravity: -40, shape: 'circle',
          });
        }
        break;
      }

      case 'target_destroyed': {
        const t = ev.target;
        let colors = ['#74d628', '#c6f863', '#2f8c0d', '#f2ff6e'];
        if (ev.isRed) colors = ['#ff2b2b', '#ff7b7b', '#a80909', '#ffe066'];
        else if (ev.isGold) colors = [GOLD_BOTTLE_STYLE.glass, '#fff5a6', '#ffb703', '#ffffff'];
        else if (ev.isAmmo) colors = [AMMO_BOTTLE_STYLE.glass, '#8afff5', '#00f5d4', '#ffffff'];
        else if (ev.isBoss) {
          const s = BOSS_CAN_STYLES[t.variant % BOSS_CAN_STYLES.length];
          colors = [s.primary, s.accent, '#dde5ee', '#ffdf6b'];
        } else {
          const v = BOTTLE_VARIANTS[t.variant % BOTTLE_VARIANTS.length];
          colors = [v.glass, v.highlight, v.dark, v.labelBg];
        }
        this._spawnShatter(t.x, t.y, colors, ev.isBoss ? 38 : ev.isGold ? 30 : 22);
        if (ev.isRed) this.popups.push({ x: t.x, y: t.y - 20, text: 'OH NO!', color: '#ff4242', life: 0.95, maxLife: 0.95, size: 34 });
        if (ev.isGold) this.popups.push({ x: t.x, y: t.y - 45, text: 'GOLD +3!', color: '#ffe047', life: 0.95, maxLife: 0.95, size: 30 });
        if (ev.isAmmo) this.popups.push({ x: t.x, y: t.y - 45, text: '+2 BULLETS!', color: '#00f5d4', life: 0.95, maxLife: 0.95, size: 28 });
        break;
      }

      case 'level_up':
        this._spawnConfetti(320, 420, 42);
        break;

      case 'armored_hit':
        this._spawnShatter(ev.x, ev.y, ['#cbd5e1', '#38bdf8', '#ffffff'], 14);
        this.popups.push({ x: ev.x, y: ev.y - 34, text: 'CRACK!', color: '#38bdf8', life: 0.65, maxLife: 0.65, size: 22 });
        break;

      case 'boss_hit':
        this._spawnShatter(ev.x, ev.y, ['#ffffff', '#ffe066', '#9fb3c8'], 10);
        break;

      case 'combo': {
        const ringColor = ev.combo >= 4 ? '#ff6b1a' : ev.combo === 3 ? '#ffe047' : '#38bdf8';
        this.particles.push({
          x: ev.x, y: ev.y, vx: 0, vy: 0, rot: 0, vRot: 0, size: 18,
          color: ringColor, life: 0.34, maxLife: 0.34, gravity: 0, shape: 'ring',
        });
        for (let i = 0; i < Math.min(12, 4 + ev.combo * 2); i++) {
          const ang = (Math.PI * 2 * i) / Math.min(12, 4 + ev.combo * 2);
          const spd = 110 + Math.random() * 140;
          this.particles.push({
            x: ev.x, y: ev.y,
            vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd - 40,
            rot: ang, vRot: (Math.random() - 0.5) * 10,
            size: 6 + Math.random() * 5, color: ringColor,
            life: 0.42, maxLife: 0.42, gravity: 240, shape: 'shard',
          });
        }
        break;
      }

      case 'score': {
        const label = ev.combo >= 2 ? `${ev.combo}x COMBO!` : '';
        this.popups.push({
          x: ev.x, y: ev.y - 30,
          text: label || '+1',
          color: ev.combo >= 4 ? '#ff9f1c' : ev.combo === 3 ? '#ffe047' : ev.combo === 2 ? '#7dd3fc' : '#ffffff',
          life: 0.72, maxLife: 0.72, size: ev.combo >= 4 ? 32 : ev.combo >= 2 ? 28 : 24,
        });
        break;
      }

      case 'coin_earned':
        for (let i = 0; i < Math.min(ev.amount, 5); i++) {
          this.flyingCoins.push({
            startX: ev.x + (Math.random() - 0.5) * 40,
            startY: ev.y + (Math.random() - 0.5) * 40,
            ctrlX: 320 + (Math.random() - 0.5) * 140,
            ctrlY: Math.min(ev.y, 260) - 80,
            targetX: 82, targetY: 98,
            t: -i * 0.08, duration: 0.6,
          });
        }
        this.popups.push({
          x: ev.x, y: ev.y - 60,
          text: `+${ev.amount} COIN${ev.amount > 1 ? 'S' : ''}`,
          color: '#ffd13b', life: 0.85, maxLife: 0.85, size: 22,
        });
        break;

      case 'miss':
        this.popups.push({
          x: ev.x < 100 ? 85 : ev.x > 540 ? 555 : ev.x,
          y: Math.max(120, Math.min(980, ev.y)),
          text: ev.penalized ? 'SURGE!' : 'MISS',
          color: ev.penalized ? '#ff5266' : 'rgba(255,255,255,0.75)',
          life: ev.penalized ? 0.65 : 0.48,
          maxLife: ev.penalized ? 0.65 : 0.48,
          size: ev.penalized ? 25 : 20,
        });
        break;

      default: break;
    }
  }

  _spawnShatter(x, y, colors, count) {
    this.particles.push({
      x, y, vx: 0, vy: 0, rot: 0, vRot: 0, size: 24,
      color: colors[0], life: 0.28, maxLife: 0.28, gravity: 0, shape: 'ring',
    });
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      const spd = 140 + Math.random() * 420;
      const isShard = i % 3 !== 0;
      this.particles.push({
        x, y, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd - 90,
        rot: Math.random() * Math.PI * 2, vRot: (Math.random() - 0.5) * 16,
        size: isShard ? 8 + Math.random() * 14 : 4 + Math.random() * 6,
        color: colors[i % colors.length], life: 0.48 + Math.random() * 0.36,
        maxLife: 0.84, gravity: 680, shape: isShard ? 'shard' : 'circle',
      });
    }
  }

  _spawnConfetti(x, y, count) {
    const palette = ['#ffd13b', '#ff4d6d', '#00f5d4', '#87e61a', '#48cae4', '#ffffff'];
    for (let i = 0; i < count; i++) {
      const ang = -Math.PI / 2 + (Math.random() - 0.5) * 2.2;
      const spd = 220 + Math.random() * 380;
      this.particles.push({
        x, y, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd,
        rot: Math.random() * Math.PI * 2, vRot: (Math.random() - 0.5) * 18,
        size: 10 + Math.random() * 8, color: palette[i % palette.length],
        life: 1.0 + Math.random() * 0.5, maxLife: 1.5, gravity: 520, shape: 'shard',
      });
    }
  }

  beginTitleToGameTransition() {
    const bobY = Math.sin(this.time * 2.2) * 8;
    const tilt = -12 + Math.sin(this.time * 1.4) * 3.5;
    this.enterFrom = { x: 314, y: 610 + bobY, angle: tilt, scale: 1.58 };
    this.enterTrans = 0;
  }

  update(dt) {
    this.time += dt;
    if (this.enterTrans < 1) {
      this.enterTrans = Math.min(1, this.enterTrans + dt / 0.44);
      if (this.enterTrans >= 1) this.enterFrom = null;
    }
    for (const c of this.clouds) {
      c.x += c.speed * dt;
      if (c.x > LOGICAL_WIDTH + 160) c.x = -170;
    }
    const theme = THEMES[this.engine.themeId] || THEMES[0];
    for (const p of this.ambient) {
      if (theme.particleType === 'star') p.phase += dt * 2.4;
      else {
        p.y += p.speed * dt;
        p.x += (p.drift * 16 + Math.sin(this.time + p.phase) * 12) * dt;
        if (p.y > LOGICAL_HEIGHT + 20) { p.y = -20; p.x = Math.random() * LOGICAL_WIDTH; }
        if (p.x < -20) p.x = LOGICAL_WIDTH + 20;
        if (p.x > LOGICAL_WIDTH + 20) p.x = -20;
      }
    }
    for (const pt of this.particles) {
      pt.life -= dt;
      pt.vy += pt.gravity * dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.rot += pt.vRot * dt;
      if (pt.shape === 'ring') pt.size += dt * 240;
    }
    this.particles = this.particles.filter((p) => p.life > 0);
    if (this.particles.length > 120) this.particles.splice(0, this.particles.length - 120);
    for (const f of this.flashes) f.life -= dt;
    this.flashes = this.flashes.filter((f) => f.life > 0);
    for (const pop of this.popups) { pop.life -= dt; pop.y -= dt * 58; }
    this.popups = this.popups.filter((p) => p.life > 0);
    for (const fc of this.flyingCoins) fc.t += dt / fc.duration;
    this.flyingCoins = this.flyingCoins.filter((fc) => fc.t < 1);
  }

  render() {
    const ctx = this.ctx;
    const scaleX = this.canvas.width / LOGICAL_WIDTH;
    const scaleY = this.canvas.height / LOGICAL_HEIGHT;
    const eng = this.engine;
    const theme = THEMES[eng.themeId] || THEMES[0];

    ctx.save();
    ctx.scale(scaleX, scaleY);

    if (eng.shakeTime > 0) {
      const mag = eng.shakeIntensity * (eng.shakeTime / 0.25);
      ctx.translate((Math.random() - 0.5) * mag * 2, (Math.random() - 0.5) * mag * 2);
    }

    drawBackground(ctx, LOGICAL_WIDTH, LOGICAL_HEIGHT, theme, this.time, this.clouds);
    this._drawAmbient(ctx, theme);

    const showArena =
      eng.screen === SCREENS.READY || eng.screen === SCREENS.PLAYING ||
      eng.screen === SCREENS.STAGE_CLEAR || eng.screen === SCREENS.PAUSED ||
      eng.screen === SCREENS.GAMEOVER;

    if (eng.screen === SCREENS.TITLE) {
      // Dramatic arcade hero pedestal + rotating tactical reticle + spotlight behind 3D weapon
      const bobY = Math.sin(this.time * 2.2) * 8;
      const tilt = -12 + Math.sin(this.time * 1.4) * 3.5;
      ctx.save();
      const glow = ctx.createRadialGradient(320, 608, 18, 320, 608, 210);
      glow.addColorStop(0, theme.glowAccent || 'rgba(120, 232, 255, 0.42)');
      glow.addColorStop(0.45, theme.trackGlow || 'rgba(30, 144, 255, 0.16)');
      glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(320, 608, 210, 0, Math.PI * 2);
      ctx.fill();

      // Rotating outer reticle ring
      ctx.save();
      ctx.translate(320, 608);
      ctx.rotate(this.time * 0.18);
      ctx.strokeStyle = theme.treeRim || 'rgba(103, 232, 249, 0.32)';
      ctx.lineWidth = 2;
      ctx.setLineDash([18, 14]);
      ctx.beginPath();
      ctx.arc(0, 0, 142, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      // Inner metallic ring with subtle cardinal ticks
      ctx.save();
      ctx.translate(320, 608);
      ctx.strokeStyle = 'rgba(255, 224, 96, 0.28)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(0, 0, 114, 0, Math.PI * 2);
      ctx.stroke();
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * 106, Math.sin(a) * 106);
        ctx.lineTo(Math.cos(a) * 122, Math.sin(a) * 122);
        ctx.stroke();
      }
      ctx.restore();

      // Soft ground pedestal reflection under floating firearm
      const ped = ctx.createRadialGradient(320, 728, 12, 320, 728, 110);
      ped.addColorStop(0, theme.glowAccent || 'rgba(45, 212, 191, 0.28)');
      ped.addColorStop(0.6, theme.trackGlow || 'rgba(10, 50, 90, 0.12)');
      ped.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = ped;
      ctx.beginPath();
      ctx.ellipse(320, 728, 110, 20, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      drawGun(ctx, eng.currentGun, 314, 608 + bobY, tilt, 1.58, 0, false);
    }

    if (showArena) {
      ctx.save();
      if (eng.stageScale !== 1) {
        ctx.translate(GUN_CENTER.x, GUN_CENTER.y);
        ctx.scale(eng.stageScale, eng.stageScale);
        ctx.translate(-GUN_CENTER.x, -GUN_CENTER.y);
      }

      drawTrack(ctx, theme, eng.trackSlideOffset, eng.feverTier, this.time, eng.reverseFlash, eng.speedPulse && eng.pulseFactor > 1.15, eng.missSurgeTimer > 0);

      const morphing = this.enterTrans < 1 && this.enterFrom;
      const easeM = morphing ? 1 - Math.pow(1 - this.enterTrans, 3) : 1;
      const arenaAlpha = morphing ? Math.max(0, Math.min(1, (easeM - 0.08) / 0.92)) : 1;

      if (arenaAlpha < 1) {
        ctx.save();
        ctx.globalAlpha = arenaAlpha;
      }

      // Tactical pivot compass dial beneath central weapon
      ctx.save();
      ctx.translate(GUN_CENTER.x, GUN_CENTER.y);
      const dialGlow = ctx.createRadialGradient(0, 0, 12, 0, 0, 108);
      dialGlow.addColorStop(0, 'rgba(56, 189, 248, 0.18)');
      dialGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = dialGlow;
      ctx.beginPath();
      ctx.arc(0, 0, 108, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(125, 211, 252, 0.24)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(0, 0, 88, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
      ctx.lineWidth = 1.4;
      for (let i = 0; i < 12; i++) {
        const a = (i * Math.PI) / 6;
        const inner = i % 3 === 0 ? 79 : 84;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * inner, Math.sin(a) * inner);
        ctx.lineTo(Math.cos(a) * 92, Math.sin(a) * 92);
        ctx.stroke();
      }
      ctx.restore();

      if (eng.screen === SCREENS.PLAYING || eng.screen === SCREENS.READY) {
        this._drawAimLine(ctx, eng.currentGun, eng.gunAngleDeg, eng.currentGun.bulletColor, eng.laserActive);
      }

      // Subtle Slow-Mo countdown ring around central pivot
      if (eng.slowMoTimer > 0) {
        ctx.save();
        ctx.strokeStyle = 'rgba(0, 245, 212, 0.25)';
        ctx.lineWidth = 9;
        ctx.beginPath();
        ctx.arc(GUN_CENTER.x, GUN_CENTER.y, 108, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = '#00f5d4';
        ctx.lineWidth = 6;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(GUN_CENTER.x, GUN_CENTER.y, 108, -Math.PI / 2, -Math.PI / 2 + (Math.min(8, eng.slowMoTimer) / 8) * Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Subtle Fever ring around central pivot
      if (eng.feverTier >= 2) {
        ctx.save();
        const r = 98 + Math.sin(this.time * 12) * 5;
        const g = ctx.createRadialGradient(GUN_CENTER.x, GUN_CENTER.y, 40, GUN_CENTER.x, GUN_CENTER.y, r + 28);
        g.addColorStop(0, eng.feverTier === 3 ? 'rgba(255,130,30,0.34)' : 'rgba(255,220,70,0.26)');
        g.addColorStop(1, 'rgba(255,150,30,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(GUN_CENTER.x, GUN_CENTER.y, r + 28, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      for (const t of eng.targets) {
        if (!t.alive) continue;
        if (t.type === 'boss') drawBossCan(ctx, t, this.time);
        else drawBottle(ctx, t, this.time, theme.nightGlow);
      }

      for (const b of eng.bullets) drawBullet(ctx, b);

      if (arenaAlpha < 1) ctx.restore();

      // TRUE CONTINUOUS 360° 3D GUN RENDER (morphs smoothly from Title pose!)
      if (morphing) {
        const gx = this.enterFrom.x + (GUN_CENTER.x - this.enterFrom.x) * easeM;
        const gy = this.enterFrom.y + (GUN_CENTER.y - this.enterFrom.y) * easeM;
        const ga = this.enterFrom.angle + (eng.gunAngleDeg - this.enterFrom.angle) * easeM;
        const gs = this.enterFrom.scale + (1.0 - this.enterFrom.scale) * easeM;
        drawGun(ctx, eng.currentGun, gx, gy, ga, gs, eng.muzzleKick, false);
      } else {
        drawGun(ctx, eng.currentGun, GUN_CENTER.x, GUN_CENTER.y, eng.gunAngleDeg, 1.0, eng.muzzleKick, false);
      }

      for (const f of this.flashes) {
        const a = f.life / f.maxLife;
        ctx.save();
        ctx.translate(f.x, f.y);
        ctx.rotate(f.angleRad);
        ctx.globalAlpha = a;
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.moveTo(0, 0); ctx.lineTo(28 * a + 18, -14 * a); ctx.lineTo(18, 0); ctx.lineTo(28 * a + 18, 14 * a);
        ctx.closePath(); ctx.fill();
        ctx.fillStyle = f.color;
        ctx.beginPath(); ctx.arc(8, 0, 18 * a, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }

      ctx.restore();
    }

    for (const p of this.particles) {
      const a = Math.max(0, p.life / p.maxLife);
      ctx.save();
      ctx.globalAlpha = a;
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      if (p.shape === 'ring') {
        ctx.strokeStyle = p.color; ctx.lineWidth = 6 * a;
        ctx.beginPath(); ctx.arc(0, 0, p.size, 0, Math.PI * 2); ctx.stroke();
      } else if (p.shape === 'shard') {
        ctx.fillStyle = p.color; ctx.strokeStyle = 'rgba(0,0,0,0.32)'; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.moveTo(-p.size * 0.6, -p.size * 0.2); ctx.lineTo(p.size * 0.65, 0); ctx.lineTo(-p.size * 0.15, p.size * 0.5);
        ctx.closePath(); ctx.fill(); ctx.stroke();
      } else {
        ctx.fillStyle = p.color;
        ctx.beginPath(); ctx.arc(0, 0, p.size, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    }

    for (const fc of this.flyingCoins) {
      if (fc.t < 0) continue;
      const u = Math.min(1, fc.t);
      const inv = 1 - u;
      const x = inv * inv * fc.startX + 2 * inv * u * fc.ctrlX + u * u * fc.targetX;
      const y = inv * inv * fc.startY + 2 * inv * u * fc.ctrlY + u * u * fc.targetY;
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(1 - u * 0.25, 1 - u * 0.25);
      ctx.fillStyle = '#ffd13b'; ctx.strokeStyle = '#6d4500'; ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.arc(0, 0, 15, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#fff5b8';
      ctx.beginPath(); ctx.arc(-4, -4, 5, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }

    for (const pop of this.popups) {
      const a = Math.min(1, (pop.life / pop.maxLife) * 1.4);
      ctx.save();
      ctx.globalAlpha = a;
      ctx.font = `900 ${pop.size}px "Fredoka", "Rubik", system-ui, sans-serif`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(0,0,0,0.68)';
      ctx.strokeText(pop.text, pop.x, pop.y);
      ctx.fillStyle = pop.color;
      ctx.fillText(pop.text, pop.x, pop.y);
      ctx.restore();
    }

    if (eng.slowMoTimer > 0) {
      const g = ctx.createRadialGradient(320, 568, 220, 320, 568, 640);
      g.addColorStop(0, 'rgba(0,220,255,0)');
      g.addColorStop(1, 'rgba(0,175,215,0.22)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);
    }

    if (eng.feverFlash > 0) {
      ctx.fillStyle = `rgba(255, 210, 60, ${eng.feverFlash * 0.14})`;
      ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);
    }

    if (eng.reverseFlash > 0) {
      ctx.fillStyle = `rgba(0, 245, 212, ${eng.reverseFlash * 0.14})`;
      ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);
    }

    if (eng.redFlash > 0) {
      ctx.fillStyle = `rgba(255, 35, 35, ${eng.redFlash * 0.38})`;
      ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);
    }

    ctx.restore();
  }

  _drawAimLine(ctx, gun, angleDeg, color, laserActive) {
    const rad = (angleDeg * Math.PI) / 180;
    const mo = getGunMuzzleOffset(gun, 1.0);
    const startX = mo.x;
    const boreY = mo.y;
    ctx.save();
    ctx.translate(GUN_CENTER.x, GUN_CENTER.y);
    ctx.rotate(rad);

    if (laserActive) {
      // Zero-cost layered tactical precision laser sight aligned directly to gun bore tip!
      ctx.strokeStyle = 'rgba(255, 45, 70, 0.30)';
      ctx.lineWidth = 8.5;
      ctx.beginPath();
      ctx.moveTo(startX, boreY);
      ctx.lineTo(520, boreY);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(255, 50, 75, 0.9)';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(startX, boreY);
      ctx.lineTo(520, boreY);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(startX, boreY);
      ctx.lineTo(520, boreY);
      ctx.stroke();
    } else {
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
      ctx.lineWidth = 2.5;
      ctx.setLineDash([8, 12]);
      ctx.beginPath();
      ctx.moveTo(startX + 4, boreY);
      ctx.lineTo(210, boreY);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = color;
      ctx.globalAlpha = 0.5;
      ctx.beginPath();
      ctx.arc(216, boreY, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  _drawAmbient(ctx, theme) {
    for (let i = 0; i < this.ambient.length; i++) {
      const p = this.ambient[i];
      if (theme.particleType === 'star') {
        // Twinkling upper-sky stars + soft cyan/gold forest fireflies lower down
        if (i % 3 === 0) {
          const fy = 620 + ((p.y * 0.42 + Math.sin(this.time * 0.9 + p.phase) * 26) % 410);
          const fx = (p.x + Math.sin(this.time * 0.65 + p.phase) * 24 + LOGICAL_WIDTH) % LOGICAL_WIDTH;
          const fa = 0.25 + 0.55 * (0.5 + 0.5 * Math.sin(this.time * 2.1 + p.phase));
          ctx.fillStyle = `rgba(110, 247, 224, ${fa * 0.28})`;
          ctx.beginPath(); ctx.arc(fx, fy, p.size * 2.5, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = `rgba(232, 255, 250, ${fa})`;
          ctx.beginPath(); ctx.arc(fx, fy, p.size * 0.68, 0, Math.PI * 2); ctx.fill();
        } else {
          const a = 0.28 + 0.62 * (0.5 + 0.5 * Math.sin(p.phase));
          const sy = Math.min(p.y, 700);
          ctx.fillStyle = `rgba(186, 242, 255, ${a * 0.24})`;
          ctx.beginPath(); ctx.arc(p.x, sy, p.size * 1.9, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = `rgba(235, 252, 255, ${a})`;
          ctx.beginPath(); ctx.arc(p.x, sy, p.size * 0.62, 0, Math.PI * 2); ctx.fill();
        }
      } else if (theme.particleType === 'dust') {
        const a = 0.20 + 0.40 * (0.5 + 0.5 * Math.sin(this.time * 1.5 + p.phase));
        ctx.fillStyle = `rgba(255, 200, 130, ${a * 0.26})`;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.size * 2.1, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = `rgba(255, 232, 185, ${a})`;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.size * 0.72, 0, Math.PI * 2); ctx.fill();
      } else {
        ctx.fillStyle = 'rgba(190, 240, 255, 0.20)';
        ctx.beginPath(); ctx.arc(p.x, p.y, p.size * 1.8, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = 'rgba(255, 255, 255, 0.74)';
        ctx.beginPath(); ctx.arc(p.x, p.y, p.size * 0.85, 0, Math.PI * 2); ctx.fill();
      }
    }
  }
}
