'use strict';
// Plain Node test harness for engine.js (no dependencies). Run: node test.js
const { createGame, autopilot, autoChoose } = require('./engine.js');

const DT = 1 / 60, MAX_T = 600;
const failures = [];
const fail = (msg) => { failures.push(msg); };
const fin = (v) => typeof v === 'number' && Number.isFinite(v);

function checkInvariants(S, tag) {
  const P = S.player;
  if (!fin(P.x) || !fin(P.y) || !fin(P.hp)) return `${tag} t=${S.time.toFixed(2)} player non-finite x=${P.x} y=${P.y} hp=${P.hp}`;
  if (P.hp > P.maxHp + 1e-6) return `${tag} t=${S.time.toFixed(2)} hp ${P.hp} > maxHp ${P.maxHp}`;
  if (S.enemies.length > 450) return `${tag} enemies ${S.enemies.length} > 450`;
  if (S.particles.length > 700) return `${tag} particles ${S.particles.length} > 700`;
  if (S.gems.length > 400) return `${tag} gems ${S.gems.length} > 400`;
  for (const e of S.enemies) if (!fin(e.x) || !fin(e.y)) return `${tag} t=${S.time.toFixed(2)} enemy ${e.id}/${e.type} NaN pos`;
  for (const b of S.bullets) if (!fin(b.x) || !fin(b.y)) return `${tag} bullet NaN pos`;
  for (const b of S.ebullets) if (!fin(b.x) || !fin(b.y)) return `${tag} ebullet NaN pos`;
  for (const g of S.gems) if (!fin(g.x) || !fin(g.y) || !fin(g.v)) return `${tag} gem NaN`;
  return null;
}

function run(seed, mode) {
  const g = createGame({ seed });
  const S = g.state;
  const r = { seed, mode, levelups: 0, bossSpawns: 0, bossKills: 0, invariantErr: null, picks: [] };
  const t0 = process.hrtime.bigint();
  let frames = 0;
  const maxFrames = Math.ceil(MAX_T / DT) + 10000; // levelup frames don't advance time
  while (S.phase !== 'dead' && S.time < MAX_T && frames < maxFrames) {
    frames++;
    if (S.phase === 'levelup') { const id = S.choices && S.choices.length; if (!id) { fail(`seed ${seed} ${mode}: levelup with no choices`); break; } autoChoose(g); continue; }
    const input = mode === 'idle' ? { mx: 0, my: 0, dash: false } : autopilot(S);
    g.update(DT, input);
    for (const ev of S.events) {
      if (ev.type === 'levelup') r.levelups++;
      else if (ev.type === 'boss') r.bossSpawns++;
      else if (ev.type === 'bossDown') r.bossKills++;
      else if (ev.type === 'pick') r.picks.push(ev.id);
    }
    if (!r.invariantErr) {
      const err = checkInvariants(S, `seed ${seed} ${mode}`);
      if (err) { r.invariantErr = err; fail(err); break; }
    }
  }
  if (frames >= maxFrames) fail(`seed ${seed} ${mode}: frame cap hit (stuck in levelup loop?)`);
  r.ms = Number(process.hrtime.bigint() - t0) / 1e6;
  r.time = S.time; r.level = S.level; r.kills = S.kills; r.score = Math.round(S.score);
  r.dead = S.phase === 'dead'; r.bossCount = S.bossCount; r.hp = S.player.hp; r.maxHp = S.player.maxHp;
  r.upgrades = Object.assign({}, S.upgradeLevels);
  return r;
}

// ---------- 1. Main seeds ----------
const SEEDS = [1, 42, 1337, 2024, 77777, 0xC0FFEE];
const results = SEEDS.map(s => run(s, 'auto'));
for (const r of results) {
  if (r.levelups < 1) fail(`seed ${r.seed}: no level-up happened`);
  if (r.time > 150 && r.bossSpawns < 1) fail(`seed ${r.seed}: survived ${r.time.toFixed(1)}s but no boss event`);
  if (r.bossSpawns !== r.bossCount) fail(`seed ${r.seed}: boss events ${r.bossSpawns} != state.bossCount ${r.bossCount}`);
}

// ---------- 2. Idle variant ----------
const idle = run(SEEDS[0], 'idle');
if (!idle.dead) fail(`idle: player did not die within ${MAX_T}s`);

// ---------- 3. Determinism ----------
for (const s of [SEEDS[0], SEEDS[2]]) {
  const a = run(s, 'auto'), b = results[SEEDS.indexOf(s)];
  if (a.score !== b.score || a.kills !== b.kills || a.time !== b.time || a.level !== b.level)
    fail(`determinism seed ${s}: ${JSON.stringify([a.score, a.kills, a.time, a.level])} vs ${JSON.stringify([b.score, b.kills, b.time, b.level])}`);
}

// ---------- 4. choose() applies upgrades ----------
(function testChoose() {
  const g = createGame({ seed: 5 });
  const S = g.state;
  if (g.choose(0) !== false) fail('choose(): should return false outside levelup');
  S.xp = S.xpNext; g.update(DT, { mx: 0, my: 0 });
  if (S.phase !== 'levelup') { fail('choose(): forced xp did not trigger levelup'); return; }
  if (!Array.isArray(S.choices) || S.choices.length !== 3) fail(`choose(): expected 3 choices, got ${S.choices && S.choices.length}`);
  S.choices = [{ id: 'multi' }, { id: 'hp' }, { id: 'dmg' }];
  const before = S.player.multishot;
  if (!g.choose(0)) fail('choose(0) returned false');
  if (S.player.multishot !== before + 1) fail(`choose(multi): multishot ${before} -> ${S.player.multishot}`);
  if (S.phase !== 'play') fail(`choose(): phase after pick is ${S.phase}`);
  if (S.upgradeLevels.multi !== 1) fail('choose(): upgradeLevels.multi not incremented');
  // hp upgrade
  S.xp = S.xpNext; g.update(DT, { mx: 0, my: 0 });
  S.choices = [{ id: 'hp' }];
  const mh = S.player.maxHp; g.choose(0);
  if (S.player.maxHp !== mh + 25 || S.player.hp !== S.player.maxHp) fail('choose(hp): maxHp/hp not applied');
  if (g.choose(5) !== false) fail('choose(): out-of-range index should return false');
  // maxed-out upgrade pool -> heal fallback
  const g2 = createGame({ seed: 9 });
  for (const id of ['dmg', 'rate', 'multi', 'pierce', 'speed', 'hp', 'magnet', 'orbit', 'nova', 'regen', 'chain']) g2.state.upgradeLevels[id] = 99;
  g2.state.xp = g2.state.xpNext; g2.update(DT, { mx: 0, my: 0 });
  if (!g2.state.choices || g2.state.choices.length < 1 || g2.state.choices[0].id !== 'heal') fail('maxed pool: expected heal fallback');
})();

// ---------- Report ----------
const pad = (v, n) => String(v).padStart(n);
const line = (r) => `${pad(r.seed, 9)} ${pad(r.mode, 5)} ${pad(r.time.toFixed(1) + 's', 8)} ${pad(r.dead ? 'dead' : 'alive', 6)} ${pad(r.level, 5)} ${pad(r.kills, 6)} ${pad(r.score, 8)} ${pad(r.bossSpawns, 7)} ${pad(r.bossKills, 7)} ${pad(r.ms.toFixed(0), 7)}`;
console.log(`${pad('seed', 9)} ${pad('mode', 5)} ${pad('survive', 8)} ${pad('state', 6)} ${pad('level', 5)} ${pad('kills', 6)} ${pad('score', 8)} ${pad('bosses', 7)} ${pad('bossKO', 7)} ${pad('ms', 7)}`);
for (const r of results) console.log(line(r));
console.log(line(idle));
console.log('\nupgrades per seed:');
for (const r of results) console.log(`  ${r.seed}: ${JSON.stringify(r.upgrades)}`);

if (failures.length) {
  console.log(`\nFAIL (${failures.length}):`);
  for (const f of failures) console.log('  - ' + f);
  process.exit(1);
}
console.log('\nALL CHECKS PASSED');
