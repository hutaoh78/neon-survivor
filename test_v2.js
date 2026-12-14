'use strict';
const { createGame, autopilot, autoChoose, HEROES, UPGRADES, EVOLUTIONS } = require('./engine.js');

const DT = 1 / 60;
const failures = [];
const fail = msg => failures.push(msg);
const fin = v => typeof v === 'number' && Number.isFinite(v);

function checkInvariants(S, tag) {
  const P = S.player;
  if (!fin(P.x) || !fin(P.y) || !fin(P.hp) || !fin(P.shield)) return `${tag} non-finite player`;
  if (P.hp > P.maxHp + 1e-6) return `${tag} hp ${P.hp} > maxHp ${P.maxHp}`;
  if (S.enemies.length > 450) return `${tag} enemies ${S.enemies.length} > 450`;
  if (S.particles.length > 700) return `${tag} particles ${S.particles.length} > 700`;
  if (S.gems.length > 400) return `${tag} gems ${S.gems.length} > 400`;
  for (const g of S.gems) if (!fin(g.x) || !fin(g.y) || !fin(g.v)) return `${tag} gem NaN`;
  for (const e of S.enemies) if (!fin(e.x) || !fin(e.y) || !fin(e.hp)) return `${tag} enemy NaN`;
  return null;
}

// 1. All 3 AI-Chans 300s simulation + determinism + legacy alias fallback
if (createGame({ heroId: 'seri' }).state.heroId !== 'gemini') fail('legacy alias seri -> gemini failed');
if (createGame({ heroId: 'hine' }).state.heroId !== 'gpt') fail('legacy alias hine -> gpt failed');
if (createGame({ heroId: 'shizuku' }).state.heroId !== 'deepseek') fail('legacy alias shizuku -> deepseek failed');

for (const heroId of Object.keys(HEROES)) {
  const runOnce = () => {
    const g = createGame({ seed: 2026, heroId });
    const S = g.state;
    let ults = 0, aegisCount = 0, frames = 0;
    while (S.phase !== 'dead' && S.time < 300 && frames < 300 * 60 + 5000) {
      frames++;
      if (S.phase === 'levelup') { autoChoose(g); continue; }
      g.update(DT, autopilot(S));
      for (const ev of S.events) {
        if (ev.type === 'ult') ults++;
        else if (ev.type === 'aegis') aegisCount++;
      }
      const err = checkInvariants(S, `${heroId}`);
      if (err) { fail(err); break; }
    }
    return { time: S.time, score: Math.round(S.score), kills: S.kills, level: S.level, ults, aegisCount, maxCombo: S.maxCombo };
  };
  const r1 = runOnce();
  const r2 = runOnce();
  if (r1.score !== r2.score || r1.kills !== r2.kills || r1.time !== r2.time) {
    fail(`determinism ${heroId}: ${JSON.stringify(r1)} vs ${JSON.stringify(r2)}`);
  }
  if (r1.ults < 1) fail(`${heroId}: autopilot never triggered ult`);
  if (r1.aegisCount < 1) fail(`${heroId}: autopilot never triggered aegis shield`);
  if (r1.kills < 50) fail(`${heroId}: too few kills (${r1.kills})`);
  console.log(`hero=${heroId.padEnd(7)} t=${r1.time.toFixed(1)}s lv=${r1.level} kills=${r1.kills} score=${r1.score} ults=${r1.ults} aegis=${r1.aegisCount} maxCombo=${r1.maxCombo}`);
}

// 2. Late-game XP wall eliminated (600s >= Lv 38)
{
  const g = createGame({ seed: 777, heroId: 'gemini' });
  const S = g.state;
  let frames = 0;
  while (S.phase !== 'dead' && S.time < 600 && frames < 600 * 60 + 5000) {
    frames++;
    if (S.phase === 'levelup') { autoChoose(g); continue; }
    g.update(DT, autopilot(S));
    const err = checkInvariants(S, 'late600');
    if (err) { fail(err); break; }
  }
  console.log(`late600 t=${S.time.toFixed(1)}s lv=${S.level} kills=${S.kills} phase=${S.phase}`);
  if (S.phase === 'dead' || S.level < 38) fail(`late-game XP curve insufficient: t=${S.time.toFixed(1)} lv=${S.level} (expected >= 38)`);
}

// 3. Non-Nova viability (240s skipping 'nova', >= 800 kills and survives)
{
  const g = createGame({ seed: 888, heroId: 'gemini' });
  const S = g.state;
  let frames = 0;
  while (S.phase !== 'dead' && S.time < 240 && frames < 240 * 60 + 5000) {
    frames++;
    if (S.phase === 'levelup') {
      const idx = S.choices.findIndex(c => c.id !== 'nova');
      g.choose(idx >= 0 ? idx : 0);
      continue;
    }
    g.update(DT, autopilot(S));
  }
  console.log(`non-nova t=${S.time.toFixed(1)}s lv=${S.level} kills=${S.kills} phase=${S.phase}`);
  if (S.phase === 'dead' || S.kills < 800) fail(`non-nova build struggled: phase=${S.phase} kills=${S.kills}`);
}

// 4. Hero Ultimate specifics
{
  const gGem = createGame({ seed: 11, heroId: 'gemini' });
  gGem.state.player.ultCd = 0;
  gGem.update(DT, { mx: 0, my: 0, ult: true });
  if (!gGem.state.events.some(e => e.type === 'ult')) fail('gemini ult event missing');
  if (gGem.state.beams.length < 1 || gGem.state.bullets.length < 18) fail('gemini ult missing beam or homing missiles');
  if (gGem.state.player.ultCd <= 0) fail('gemini ultCd did not reset');

  const gGpt = createGame({ seed: 12, heroId: 'gpt' });
  gGpt.state.player.ultCd = 0;
  gGpt.update(DT, { mx: 0, my: 0, ult: true });
  if (gGpt.state.player.shield < 40) fail(`gpt ult shield expected >=40, got ${gGpt.state.player.shield}`);
  if (gGpt.state.novas.length < 1) fail('gpt ult nova missing');

  const gDs = createGame({ seed: 13, heroId: 'deepseek' });
  gDs.state.player.ultCd = 0;
  gDs.update(DT, { mx: 0, my: 0, ult: true });
  if (gDs.state.player.sanctuaryTimer < 4) fail('deepseek ult sanctuaryTimer not activated');
}

// 5. Active Shield Skill (input.shield = true) + reflect + expiry burst
{
  const g = createGame({ seed: 21 });
  const S = g.state, P = S.player;
  S.ebullets.push({ x: 20, y: 0, vx: -100, vy: 0, r: 6, life: 5 });
  g.update(DT, { mx: 0, my: 0, shield: true });
  if (P.aegisTimer <= 0) fail('aegisTimer did not activate');
  if (P.shield <= 0) fail('aegis shield barrier not granted');
  if (P.aegisCd <= 0) fail('aegisCd did not go on cooldown');
  if (!S.bullets.some(b => b.reflected)) fail('aegis dome did not reflect incoming ebullet');
  let burstSeen = false;
  for (let i = 0; i < 200 && P.aegisTimer > 0; i++) {
    g.update(DT, { mx: 0, my: 0 });
    if (S.events.some(e => e.type === 'aegisBurst')) burstSeen = true;
  }
  if (!burstSeen) fail('aegis expiry did not emit aegisBurst');
}

// 6. Upgrade 'aegis' & Evolution 'evo_aegis'
{
  const g = createGame({ seed: 22 });
  const S = g.state, P = S.player;
  S.xp = S.xpNext; g.update(DT, {});
  S.choices = [{ id: 'aegis' }, { id: 'dmg' }, { id: 'rate' }];
  g.choose(0);
  g.update(DT, {});
  if (P.aegisPlates.length < 1) fail('aegis upgrade did not spawn orbiting shield plate');

  S.upgradeLevels.aegis = 3; S.upgradeLevels.shield = 2;
  S.xp = S.xpNext; g.update(DT, {});
  const evoIdx = S.choices.findIndex(c => c.id === 'evo_aegis');
  if (evoIdx < 0) fail('evo_aegis did not appear when aegis>=3 && shield>=2');
  else {
    g.choose(evoIdx);
    if (!P.evoAegis) fail('evo_aegis did not set player.evoAegis');
  }
}

// 7. Limit-Break Overclock fallback (choices[0] === 'heal' + overclock cards)
{
  const g = createGame({ seed: 23 });
  const S = g.state;
  for (const id of [...UPGRADES.map(u => u.id), ...EVOLUTIONS.map(e => e.id)]) S.upgradeLevels[id] = 99;
  S.xp = S.xpNext; g.update(DT, {});
  if (!S.choices || S.choices[0].id !== 'heal') fail('maxed pool: choices[0] must be heal');
  if (!S.choices.some(c => c.id === 'overclock_dmg') || !S.choices.some(c => c.id === 'overclock_haste')) {
    fail('maxed pool: expected overclock_dmg and overclock_haste choices');
  }
  const dmgBefore = S.player.dmg;
  const ocIdx = S.choices.findIndex(c => c.id === 'overclock_dmg');
  g.choose(ocIdx);
  if (!(S.player.dmg > dmgBefore)) fail('overclock_dmg did not increase player.dmg');
}

// 8. Reroll mechanic
{
  const g = createGame({ seed: 33 });
  const S = g.state;
  if (g.reroll() !== false) fail('reroll() should return false outside levelup');
  S.xp = S.xpNext; g.update(DT, {});
  if (S.phase !== 'levelup') fail('reroll setup levelup failed');
  const r0 = S.rerolls;
  if (!g.reroll() || S.rerolls !== r0 - 1) fail('reroll() did not decrement rerolls');
  g.reroll();
  if (g.reroll() !== false) fail('reroll() should fail when rerolls === 0');
}

// 9. Weapon Evolution evo_rail + Chest
{
  const g = createGame({ seed: 44 });
  const S = g.state;
  S.upgradeLevels.pierce = 3;
  S.upgradeLevels.dmg = 3;
  S.xp = S.xpNext; g.update(DT, {});
  const evoIdx = S.choices.findIndex(c => c.id === 'evo_rail');
  if (evoIdx < 0) fail('evo_rail did not appear when pierce>=3 && dmg>=3');
  else {
    g.choose(evoIdx);
    if (!S.player.evoRail) fail('evo_rail did not set player.evoRail');
  }

  const g5 = createGame({ seed: 55 });
  const S5 = g5.state;
  const oldNext = S5.xpNext;
  S5.gems.push({ x: 0, y: 0, v: 1, kind: 'chest', mag: true, spd: 0, t: 0 });
  g5.update(DT, {});
  if (S5.phase !== 'levelup') fail('chest pickup did not open levelup');
  if (S5.xpNext !== oldNext) fail(`chest altered xpNext ${oldNext} -> ${S5.xpNext}`);
  if (!S5.events.some(e => e.type === 'chest')) fail('chest event missing');
}

if (failures.length) {
  console.error('FAILURES:', failures);
  process.exit(1);
}
console.log('V2 MECHANICS ALL CHECKS PASSED');
