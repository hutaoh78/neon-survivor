/* NEON SURVIVOR — 纯逻辑引擎（无 DOM 依赖，可在浏览器与 Node 中运行，可确定性复现） */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.NeonEngine = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  const ENEMY_TYPES = {
    grunt:    { hp: 10,   speed: 70,  r: 12, dmg: 10, xp: 1,  color: '#ff4d6d' },
    runner:   { hp: 6,    speed: 140, r: 9,  dmg: 8,  xp: 1,  color: '#ffb703' },
    tank:     { hp: 70,   speed: 45,  r: 22, dmg: 20, xp: 6,  color: '#9b5de5' },
    spitter:  { hp: 16,   speed: 60,  r: 13, dmg: 10, xp: 3,  color: '#00f5d4', ranged: true },
    splitter: { hp: 26,   speed: 65,  r: 16, dmg: 12, xp: 2,  color: '#f15bb5', split: true },
    mini:     { hp: 5,    speed: 115, r: 8,  dmg: 6,  xp: 0,  color: '#ff8fd8' },
    boss:     { hp: 1600, speed: 58,  r: 48, dmg: 30, xp: 80, color: '#ff006e', boss: true },
  };

  const UPGRADES = [
    { id: 'dmg',    icon: '✦', name: '过载核心', desc: '子弹伤害 +25%',               max: 8, apply: p => { p.dmg *= 1.25; } },
    { id: 'rate',   icon: '➤', name: '急速扳机', desc: '射速 +18%',                   max: 8, apply: p => { p.fireInterval *= 0.85; } },
    { id: 'multi',  icon: '⁂', name: '分裂弹幕', desc: '每次多发射 1 颗子弹',          max: 5, apply: p => { p.multishot++; } },
    { id: 'pierce', icon: '⟿', name: '穿甲弹头', desc: '子弹穿透 +1 个敌人',           max: 4, apply: p => { p.pierce++; } },
    { id: 'speed',  icon: '»', name: '相位推进', desc: '移动速度 +12%',               max: 5, apply: p => { p.speed *= 1.12; } },
    { id: 'hp',     icon: '♥', name: '纳米装甲', desc: '最大生命 +25 并回满',          max: 6, apply: p => { p.maxHp += 25; p.hp = p.maxHp; } },
    { id: 'magnet', icon: '◎', name: '引力井',   desc: '经验拾取范围 +40%',            max: 5, apply: p => { p.magnet *= 1.4; } },
    { id: 'orbit',  icon: '❂', name: '环绕光刃', desc: '增加一把环绕自身旋转的光刃',    max: 6, apply: p => { p.orbitCount++; } },
    { id: 'nova',   icon: '✺', name: '脉冲新星', desc: '周期释放冲击波，叠加缩短冷却',  max: 5, apply: p => { p.novaLevel++; p.novaCd = Math.min(p.novaCd, 0.5); } },
    { id: 'regen',  icon: '✚', name: '自修复',   desc: '每秒回复 1 点生命',            max: 5, apply: p => { p.regen += 1; } },
    { id: 'chain',  icon: 'ϟ', name: '链式闪电', desc: '命中时 25% 几率弹射闪电 (+1 跳)', max: 4, apply: p => { p.chain++; } },
  ];
  const HEAL_UPGRADE = { id: 'heal', icon: '✚', name: '应急维修', desc: '回复 50% 生命', max: Infinity, apply: p => { p.hp = Math.min(p.maxHp, p.hp + p.maxHp * 0.5); } };

  const CELL = 64;
  const MAX_ENEMIES = 450, MAX_PARTICLES = 700, MAX_GEMS = 400, MAX_TEXTS = 80;
  const cellKey = (cx, cy) => (cx + 32768) * 65536 + (cy + 32768);

  function createGame(opts) {
    opts = opts || {};
    const seed = opts.seed != null ? opts.seed >>> 0 : (Math.random() * 4294967296) >>> 0;
    const rand = mulberry32(seed);
    const rr = (a, b) => a + (b - a) * rand();
    const spawnRadius = opts.spawnRadius || 760;

    const S = {
      seed, time: 0, phase: 'play', kills: 0, score: 0, level: 1, xp: 0, xpNext: 5,
      events: [], choices: null, upgradeLevels: {},
      enemies: [], bullets: [], ebullets: [], gems: [], particles: [], texts: [], bolts: [], novas: [],
      spawnAcc: 0, bossTimer: 150, bossCount: 0, boss: null, swarmTimer: 60, nextId: 1, shake: 0,
      player: {
        x: 0, y: 0, r: 14, hp: 100, maxHp: 100, speed: 230, dmg: 10, fireInterval: 0.42, fireCd: 0,
        multishot: 1, pierce: 0, bulletSpeed: 640, magnet: 90, orbitCount: 0, orbitAngle: 0, blades: [],
        novaLevel: 0, novaCd: 0, regen: 0, chain: 0, iframes: 0, dashCd: 0, dashTime: 0,
        dirX: 1, dirY: 0, aim: 0, moving: false,
      },
    };
    const P = S.player;
    const spawnQueue = [];
    const grid = new Map();
    const tmp = [], tmpChain = [];

    const emit = (type, data) => { S.events.push(Object.assign({ type }, data)); };

    // ---------- 空间哈希 ----------
    function gridBuild() {
      grid.clear();
      for (const e of S.enemies) {
        if (e.dead) continue;
        const k = cellKey(Math.floor(e.x / CELL), Math.floor(e.y / CELL));
        let c = grid.get(k);
        if (!c) { c = []; grid.set(k, c); }
        c.push(e);
      }
    }
    function gridQuery(x, y, r, out) {
      out.length = 0;
      const x0 = Math.floor((x - r) / CELL), x1 = Math.floor((x + r) / CELL);
      const y0 = Math.floor((y - r) / CELL), y1 = Math.floor((y + r) / CELL);
      for (let cx = x0; cx <= x1; cx++)
        for (let cy = y0; cy <= y1; cy++) {
          const c = grid.get(cellKey(cx, cy));
          if (c) for (let i = 0; i < c.length; i++) if (!c[i].dead) out.push(c[i]);
        }
      return out;
    }

    // ---------- 生成 ----------
    const hpScale = () => 1 + S.time / 60 * 0.4 + Math.pow(S.time / 300, 2);
    function spawnEnemy(type, x, y) {
      const T = ENEMY_TYPES[type];
      if (S.enemies.length + spawnQueue.length >= MAX_ENEMIES) {
        if (!T.boss) return null;
        S.enemies.shift(); // boss always spawns: evict the oldest regular enemy to respect the cap
      }
      const sc = T.boss ? 1 + S.bossCount * 0.8 : hpScale();
      const e = {
        id: S.nextId++, type, x, y, kx: 0, ky: 0, r: T.r, hp: T.hp * sc, maxHp: T.hp * sc,
        speed: T.speed * (T.boss ? 1 : 1 + Math.min(S.time / 600, 0.5)), dmg: T.dmg, xp: T.xp,
        color: T.color, boss: !!T.boss, ranged: !!T.ranged, split: !!T.split,
        cd: rr(1, 2.5), flash: 0, orbCd: 0, dead: false, rot: rr(0, 6.28), attackN: 0, charge: 0, cvx: 0, cvy: 0,
      };
      spawnQueue.push(e);
      return e;
    }
    function ringPos(extra) {
      const a = rr(0, Math.PI * 2), d = spawnRadius + rr(0, extra || 120);
      return [P.x + Math.cos(a) * d, P.y + Math.sin(a) * d];
    }
    function pickType() {
      const t = S.time;
      const w = [['grunt', 10], ['runner', t > 20 ? 6 : 0], ['spitter', t > 45 ? 3.5 : 0],
                 ['splitter', t > 75 ? 4 : 0], ['tank', t > 100 ? 2.5 + t / 200 : 0]];
      let sum = 0; for (const x of w) sum += x[1];
      let r = rand() * sum;
      for (const x of w) { r -= x[1]; if (r <= 0) return x[0]; }
      return 'grunt';
    }

    // ---------- 特效 ----------
    function burst(x, y, color, n, spd) {
      spd = spd || 220;
      for (let i = 0; i < n; i++) {
        if (S.particles.length >= MAX_PARTICLES) S.particles.shift();
        const a = rr(0, Math.PI * 2), v = rr(0.2, 1) * spd, life = rr(0.3, 0.8);
        S.particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life, max: life, color, size: rr(1.5, 3.5) });
      }
    }
    function floatText(x, y, txt, color, big) {
      if (S.texts.length >= MAX_TEXTS) S.texts.shift();
      S.texts.push({ x, y, txt, color: color || '#fff', life: 0.7, max: 0.7, big: !!big });
    }

    // ---------- 战斗 ----------
    function damage(e, amt, kx, ky) {
      if (e.dead) return;
      e.hp -= amt; e.flash = 0.08;
      if (!e.boss) { e.kx += (kx || 0); e.ky += (ky || 0); }
      floatText(e.x + rr(-8, 8), e.y - e.r, Math.round(amt), amt > P.dmg * 1.4 ? '#ffd166' : '#ffffff', amt > P.dmg * 1.4);
      emit('hit', { x: e.x, y: e.y });
      if (e.hp <= 0) killEnemy(e);
    }
    function dropGem(x, y, v, kind) {
      if (S.gems.length >= MAX_GEMS) {
        // 达到上限：回收离玩家最远的经验宝石，把它的经验并入本次掉落（经验守恒，且总在击杀点可见）
        if (kind === 'heart') return;
        let fi = -1, fd = -1;
        for (let i = 0; i < S.gems.length; i++) {
          const g = S.gems[i];
          if (g.kind === 'heart') continue;
          const d = (g.x - P.x) ** 2 + (g.y - P.y) ** 2;
          if (d > fd) { fd = d; fi = i; }
        }
        if (fi < 0) return;
        v += S.gems[fi].v;
        S.gems.splice(fi, 1);
      }
      S.gems.push({ x: x + rr(-10, 10), y: y + rr(-10, 10), v, kind: kind || 'xp', mag: false, spd: 0, t: rr(0, 6) });
    }
    function killEnemy(e) {
      e.dead = true;
      S.kills++;
      S.score += Math.round(Math.max(e.xp, 0.5) * 10 * (1 + S.time / 120));
      burst(e.x, e.y, e.color, e.boss ? 120 : 12, e.boss ? 520 : 240);
      let v = Math.round(e.xp * (1 + S.time / 200));
      while (v > 0) { const g = v >= 25 ? 25 : v >= 5 ? 5 : 1; dropGem(e.x, e.y, g); v -= g; }
      if (!e.boss && rand() < 0.012) dropGem(e.x, e.y, 20, 'heart');
      if (e.split) for (let i = 0; i < 3; i++) spawnEnemy('mini', e.x + rr(-12, 12), e.y + rr(-12, 12));
      if (e.boss) {
        S.boss = null; S.score += 5000;
        P.hp = Math.min(P.maxHp, P.hp + P.maxHp * 0.5);
        S.shake = Math.max(S.shake, 24);
        emit('bossDown', { x: e.x, y: e.y });
      } else emit('kill', { x: e.x, y: e.y });
    }
    function hurtPlayer(d) {
      if (P.iframes > 0 || S.phase !== 'play') return;
      P.hp -= d; P.iframes = 0.7; S.shake = Math.max(S.shake, 10);
      burst(P.x, P.y, '#ff3355', 16, 260);
      emit('hurt', { dmg: d });
      if (P.hp <= 0) { P.hp = 0; S.phase = 'dead'; burst(P.x, P.y, '#7df9ff', 160, 600); emit('dead', {}); }
    }
    function chainLightning(from, jumps) {
      const hit = new Set([from.id]);
      let cur = from;
      for (let j = 0; j < jumps; j++) {
        gridQuery(cur.x, cur.y, 190, tmpChain); // own buffer: caller is iterating `tmp`
        let best = null, bd = 190 * 190;
        for (const e of tmpChain) {
          if (hit.has(e.id)) continue;
          const d = (e.x - cur.x) ** 2 + (e.y - cur.y) ** 2;
          if (d < bd) { bd = d; best = e; }
        }
        if (!best) break;
        hit.add(best.id);
        S.bolts.push({ x1: cur.x, y1: cur.y, x2: best.x, y2: best.y, life: 0.18, seed: rand() });
        damage(best, P.dmg * 0.7, 0, 0);
        cur = best;
      }
      emit('zap', {});
    }
    function nearestEnemy(range) {
      let best = null, bd = range * range;
      for (const e of S.enemies) {
        if (e.dead) continue;
        const d = (e.x - P.x) ** 2 + (e.y - P.y) ** 2;
        if (d < bd) { bd = d; best = e; }
      }
      return best;
    }
    function rollChoices() {
      const avail = UPGRADES.filter(u => (S.upgradeLevels[u.id] || 0) < u.max);
      for (let i = avail.length - 1; i > 0; i--) { const j = (rand() * (i + 1)) | 0; [avail[i], avail[j]] = [avail[j], avail[i]]; }
      const pick = avail.slice(0, 3);
      if (pick.length < 3) pick.push(HEAL_UPGRADE);
      return pick.map(u => ({ id: u.id, icon: u.icon, name: u.name, desc: u.desc, level: (S.upgradeLevels[u.id] || 0) + 1 }));
    }
    function checkLevel() {
      if (S.phase === 'play' && S.xp >= S.xpNext) {
        S.xp -= S.xpNext; S.level++;
        S.xpNext = Math.floor(S.xpNext * 1.22 + 4);
        S.phase = 'levelup'; S.choices = rollChoices();
        emit('levelup', { level: S.level });
      }
    }

    // ---------- 主更新 ----------
    function update(dt, input) {
      S.events.length = 0;
      if (S.phase !== 'play') { updateFx(dt * (S.phase === 'dead' ? 1 : 0)); return; }
      dt = Math.min(dt, 1 / 20);
      input = input || {};
      S.time += dt;

      // 玩家移动 / 冲刺
      let mx = input.mx || 0, my = input.my || 0;
      const ml = Math.hypot(mx, my);
      if (ml > 1) { mx /= ml; my /= ml; }
      P.moving = ml > 0.05;
      if (P.moving) { const l = Math.hypot(mx, my); P.dirX = mx / l; P.dirY = my / l; }
      P.dashCd -= dt; P.iframes -= dt;
      if (input.dash && P.dashCd <= 0) {
        P.dashTime = 0.18; P.dashCd = 1.1; P.iframes = Math.max(P.iframes, 0.3);
        emit('dash', {}); burst(P.x, P.y, '#7df9ff', 14, 180);
      }
      if (P.dashTime > 0) {
        P.dashTime -= dt;
        P.x += P.dirX * P.speed * 3.4 * dt; P.y += P.dirY * P.speed * 3.4 * dt;
        if (S.particles.length < MAX_PARTICLES) S.particles.push({ x: P.x, y: P.y, vx: 0, vy: 0, life: 0.3, max: 0.3, color: '#7df9ff', size: 6 });
      } else { P.x += mx * P.speed * dt; P.y += my * P.speed * dt; }
      if (P.regen > 0) P.hp = Math.min(P.maxHp, P.hp + P.regen * dt);

      // 生成敌人
      const rate = Math.min(1.3 + S.time * 0.04, 16);
      S.spawnAcc += rate * dt;
      while (S.spawnAcc >= 1) {
        S.spawnAcc -= 1;
        if (S.enemies.length + spawnQueue.length < MAX_ENEMIES) { const [x, y] = ringPos(); spawnEnemy(pickType(), x, y); }
      }
      S.swarmTimer -= dt;
      if (S.swarmTimer <= 0) {
        S.swarmTimer = 60;
        const n = 18 + Math.floor(S.time / 30) * 2, base = rr(0, 6.28);
        for (let i = 0; i < n && S.enemies.length + spawnQueue.length < MAX_ENEMIES; i++) {
          const a = base + i / n * Math.PI * 2;
          spawnEnemy('runner', P.x + Math.cos(a) * spawnRadius, P.y + Math.sin(a) * spawnRadius);
        }
        emit('swarm', {});
      }
      S.bossTimer -= dt;
      if (S.bossTimer <= 0 && !S.boss) {
        S.bossTimer = 150;
        const [x, y] = ringPos(0);
        S.boss = spawnEnemy('boss', x, y); S.bossCount++;
        emit('boss', {});
      }
      if (spawnQueue.length) { for (const e of spawnQueue) S.enemies.push(e); spawnQueue.length = 0; }

      // 敌人 AI
      for (const e of S.enemies) {
        if (e.dead) continue;
        e.flash -= dt; e.orbCd -= dt; e.rot += dt * (e.boss ? 0.8 : 2);
        const dx = P.x - e.x, dy = P.y - e.y, d = Math.hypot(dx, dy) || 1;
        const ux = dx / d, uy = dy / d;
        let vx = ux * e.speed, vy = uy * e.speed;
        if (e.ranged) {
          if (d < 230) { vx = -ux * e.speed; vy = -uy * e.speed; }
          else if (d < 320) { vx = -uy * e.speed * 0.7; vy = ux * e.speed * 0.7; }
          e.cd -= dt;
          if (e.cd <= 0 && d < 520) {
            e.cd = rr(1.8, 2.8);
            S.ebullets.push({ x: e.x, y: e.y, vx: ux * 280, vy: uy * 280, r: 6, life: 5 });
            emit('spit', {});
          }
        }
        if (e.boss) {
          e.cd -= dt;
          const enraged = e.hp < e.maxHp * 0.5;
          if (e.cd <= 0) {
            e.attackN++; e.cd = enraged ? 1.6 : 2.3;
            if (e.attackN % 3 === 0) { e.charge = 0.75; e.cvx = ux * 460; e.cvy = uy * 460; emit('bossCharge', {}); }
            else {
              const n = enraged ? 28 : 18, off = e.attackN * 0.37;
              for (let i = 0; i < n; i++) {
                const a = off + i / n * Math.PI * 2;
                S.ebullets.push({ x: e.x, y: e.y, vx: Math.cos(a) * 230, vy: Math.sin(a) * 230, r: 7, life: 6 });
              }
              if (enraged) for (let i = 0; i < 3; i++) spawnEnemy('mini', e.x + rr(-30, 30), e.y + rr(-30, 30));
              emit('bossAttack', {});
            }
          }
          if (e.charge > 0) { e.charge -= dt; vx = e.cvx; vy = e.cvy; }
        }
        e.x += (vx + e.kx) * dt; e.y += (vy + e.ky) * dt;
        const kd = Math.exp(-dt * 8); e.kx *= kd; e.ky *= kd;
        if (d > spawnRadius * 1.9 && !e.boss) { const [x, y] = ringPos(); e.x = x; e.y = y; } // 远离的敌人回收重投
      }
      gridBuild();

      // 敌人分离（空间哈希邻域）
      for (const e of S.enemies) {
        if (e.dead) continue;
        gridQuery(e.x, e.y, e.r + 48, tmp);
        for (const o of tmp) {
          if (o === e || o.id < e.id) continue;
          const dx = o.x - e.x, dy = o.y - e.y, rs = e.r + o.r, d2 = dx * dx + dy * dy;
          if (d2 > 0.0001 && d2 < rs * rs) {
            const d = Math.sqrt(d2), push = (rs - d) * 0.5, nx = dx / d, ny = dy / d;
            const we = e.boss ? 0.05 : o.boss ? 1.95 : 1, wo = 2 - we;
            e.x -= nx * push * we; e.y -= ny * push * we;
            o.x += nx * push * wo; o.y += ny * push * wo;
          }
        }
        // 接触伤害
        const pdx = e.x - P.x, pdy = e.y - P.y, pr = e.r + P.r - 3;
        if (pdx * pdx + pdy * pdy < pr * pr) hurtPlayer(e.dmg);
      }

      // 自动射击
      P.fireCd -= dt;
      const target = nearestEnemy(680);
      if (target) P.aim = Math.atan2(target.y - P.y, target.x - P.x);
      else if (P.moving) P.aim = Math.atan2(P.dirY, P.dirX);
      if (P.fireCd <= 0 && target) {
        P.fireCd = P.fireInterval;
        const n = P.multishot, spread = 0.11;
        for (let i = 0; i < n; i++) {
          const a = P.aim + (i - (n - 1) / 2) * spread;
          S.bullets.push({ x: P.x, y: P.y, vx: Math.cos(a) * P.bulletSpeed, vy: Math.sin(a) * P.bulletSpeed, life: 1.1, pierce: P.pierce, hit: [] });
        }
        emit('shoot', {});
      }

      // 子弹
      for (const b of S.bullets) {
        b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt;
        if (b.life <= 0) continue;
        gridQuery(b.x, b.y, 4 + 48, tmp);
        for (const e of tmp) {
          if (b.hit.indexOf(e.id) >= 0) continue;
          const dx = e.x - b.x, dy = e.y - b.y, rs = e.r + 4;
          if (dx * dx + dy * dy < rs * rs) {
            b.hit.push(e.id);
            const crit = rand() < 0.1;
            damage(e, P.dmg * (crit ? 2 : 1), b.vx * 0.12, b.vy * 0.12);
            if (P.chain > 0 && rand() < 0.25) chainLightning(e, P.chain + 1);
            if (b.pierce-- <= 0) { b.life = 0; break; }
          }
        }
      }
      S.bullets = S.bullets.filter(b => b.life > 0);

      // 环绕光刃
      P.orbitAngle += dt * 3.4;
      P.blades.length = 0;
      for (let i = 0; i < P.orbitCount; i++) {
        const a = P.orbitAngle + i / P.orbitCount * Math.PI * 2;
        const bx = P.x + Math.cos(a) * 78, by = P.y + Math.sin(a) * 78;
        P.blades.push({ x: bx, y: by, a });
        gridQuery(bx, by, 16 + 48, tmp);
        for (const e of tmp) {
          if (e.orbCd > 0) continue;
          const dx = e.x - bx, dy = e.y - by, rs = e.r + 16;
          if (dx * dx + dy * dy < rs * rs) { e.orbCd = 0.35; damage(e, P.dmg * 0.9, (e.x - P.x) * 2, (e.y - P.y) * 2); }
        }
      }

      // 脉冲新星
      if (P.novaLevel > 0) {
        P.novaCd -= dt;
        if (P.novaCd <= 0) {
          P.novaCd = Math.max(1.2, 4.6 - P.novaLevel * 0.65);
          S.novas.push({ x: P.x, y: P.y, r: 0, maxR: 150 + P.novaLevel * 35, dmg: P.dmg * (1.2 + P.novaLevel * 0.5), hit: new Set() });
          emit('nova', {});
        }
      }
      for (const n of S.novas) {
        n.r += 560 * dt;
        gridQuery(n.x, n.y, n.r + 48, tmp);
        for (const e of tmp) {
          if (n.hit.has(e.id)) continue;
          const d = Math.hypot(e.x - n.x, e.y - n.y);
          if (d < n.r + e.r) { n.hit.add(e.id); const k = 260 / (d || 1); damage(e, n.dmg, (e.x - n.x) * k, (e.y - n.y) * k); }
        }
      }
      S.novas = S.novas.filter(n => n.r < n.maxR);

      // 敌方子弹
      for (const b of S.ebullets) {
        b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt;
        const dx = b.x - P.x, dy = b.y - P.y, rs = b.r + P.r - 4;
        if (dx * dx + dy * dy < rs * rs) { b.life = 0; hurtPlayer(12); }
      }
      S.ebullets = S.ebullets.filter(b => b.life > 0);

      // 宝石 / 回血
      for (const g of S.gems) {
        g.t += dt;
        const dx = P.x - g.x, dy = P.y - g.y, d = Math.hypot(dx, dy) || 1;
        if (!g.mag && d < P.magnet) g.mag = true;
        if (g.mag) { g.spd = Math.min(g.spd + 1800 * dt, 1100); g.x += dx / d * g.spd * dt; g.y += dy / d * g.spd * dt; }
        if (d < P.r + 8) {
          g.v = g.kind === 'heart' ? -g.v : g.v; g.dead = true;
          if (g.kind === 'heart') { P.hp = Math.min(P.maxHp, P.hp - g.v); floatText(P.x, P.y - 24, '+' + (-g.v), '#5dff9a', true); emit('heal', {}); }
          else { S.xp += g.v; emit('pickup', { v: g.v }); }
        }
      }
      S.gems = S.gems.filter(g => !g.dead);

      S.enemies = S.enemies.filter(e => !e.dead);
      if (spawnQueue.length) { for (const e of spawnQueue) S.enemies.push(e); spawnQueue.length = 0; }
      S.score += dt * 2;
      updateFx(dt);
      checkLevel();
    }

    function updateFx(dt) {
      for (const p of S.particles) { p.x += p.vx * dt; p.y += p.vy * dt; const f = Math.exp(-dt * 3); p.vx *= f; p.vy *= f; p.life -= dt; }
      S.particles = S.particles.filter(p => p.life > 0);
      for (const t of S.texts) { t.y -= 40 * dt; t.life -= dt; }
      S.texts = S.texts.filter(t => t.life > 0);
      for (const b of S.bolts) b.life -= dt;
      S.bolts = S.bolts.filter(b => b.life > 0);
      S.shake *= Math.exp(-dt * 10);
    }

    function choose(i) {
      if (S.phase !== 'levelup' || !S.choices || !S.choices[i]) return false;
      const c = S.choices[i];
      const u = c.id === 'heal' ? HEAL_UPGRADE : UPGRADES.find(x => x.id === c.id);
      u.apply(P);
      S.upgradeLevels[u.id] = (S.upgradeLevels[u.id] || 0) + 1;
      S.choices = null; S.phase = 'play';
      emit('pick', { id: u.id });
      checkLevel();
      return true;
    }

    return { state: S, update, choose, rand };
  }

  // 演示 / 测试用自动驾驶：势场避障 + 拾取经验
  function autopilot(S) {
    const P = S.player;
    let fx = 0, fy = 0, danger = false;
    for (const e of S.enemies) {
      const dx = P.x - e.x, dy = P.y - e.y, d2 = dx * dx + dy * dy;
      const R = e.boss ? 380 : 200;
      if (d2 < R * R && d2 > 1) {
        const d = Math.sqrt(d2), w = (R - d) / R * (e.boss ? 3 : 1);
        fx += dx / d * w * w * 3; fy += dy / d * w * w * 3;
        if (d < e.r + P.r + 26) danger = true;
      }
    }
    for (const b of S.ebullets) {
      const dx = P.x - b.x, dy = P.y - b.y, d2 = dx * dx + dy * dy;
      if (d2 < 130 * 130 && d2 > 1) { const d = Math.sqrt(d2), w = (130 - d) / 130; fx += dx / d * w * 4; fy += dy / d * w * 4; }
    }
    let best = null, bd = 380 * 380;
    for (const g of S.gems) { const d = (g.x - P.x) ** 2 + (g.y - P.y) ** 2; if (d < bd) { bd = d; best = g; } }
    if (best) { const d = Math.sqrt(bd) || 1; fx += (best.x - P.x) / d * 0.9; fy += (best.y - P.y) / d * 0.9; }
    fx += -fy * 0.25; fy += fx * 0.25;
    const L = Math.hypot(fx, fy);
    return { mx: L > 0.05 ? fx / L : 0, my: L > 0.05 ? fy / L : 0, dash: danger };
  }

  function autoChoose(game) {
    const prio = ['multi', 'rate', 'dmg', 'orbit', 'nova', 'hp', 'pierce', 'chain', 'regen', 'magnet', 'speed', 'heal'];
    const cs = game.state.choices;
    let bi = 0, bs = 1e9;
    cs.forEach((c, i) => { const s = prio.indexOf(c.id); if (s >= 0 && s < bs) { bs = s; bi = i; } });
    return game.choose(bi);
  }

  return { createGame, autopilot, autoChoose, ENEMY_TYPES, UPGRADES };
});

