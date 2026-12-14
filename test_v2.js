'use strict';
const { createGame, autopilot, autoChoose, HEROES } = require('./engine.js');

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

// 1. All 3 heroines 300s simulation + determinism
for (const heroId of Object.keys(HEROES)) {
  const runOnce = () => {
    const g = createGame({ seed: 2026, heroId });
    const S = g.state;
    let ults = 0, frames = 0;
    while (S.phase !== 'dead' && S.time < 300 && frames < 300 * 60 + 5000) {
      frames++;
      if (S.phase === 'levelup') { autoChoose(g); continue; }
      g.update(DT, autopilot(S));
      for (const ev of S.events) if (ev.type === 'ult') ults++;
      const err = checkInvariants(S, `${heroId}`);
      if (err) { fail(err); break; }
    }
    return { time: S.time, score: Math.round(S.score), kills: S.kills, level: S.level, ults, maxCombo: S.maxCombo };
  };
  const r1 = runOnce();
  const r2 = runOnce();
  if (r1.score !== r2.score || r1.kills !== r2.kills || r1.time !== r2.time) {
    fail(`determinism ${heroId}: ${JSON.stringify(r1)} vs ${JSON.stringify(r2)}`);
  }
  if (r1.ults < 1) fail(`${heroId}: autopilot never triggered ult`);
  if (r1.kills < 50) fail(`${heroId}: too few kills (${r1.kills})`);
  console.log(`hero=${heroId.padEnd(7)} t=${r1.time.toFixed(1)}s lv=${r1.level} kills=${r1.kills} score=${r1.score} ults=${r1.ults} maxCombo=${r1.maxCombo}`);
}

// 2. Hero Ultimate specifics
{
  const gSeri = createGame({ seed: 11, heroId: 'seri' });
  gSeri.state.player.ultCd = 0;
  gSeri.update(DT, { mx: 0, my: 0, ult: true });
  if (!gSeri.state.events.some(e => e.type === 'ult')) fail('seri ult event missing');
  if (gSeri.state.beams.length < 1 || gSeri.state.bullets.length < 18) fail('seri ult missing beam or homing missiles');
  if (gSeri.state.player.ultCd <= 0) fail('seri ultCd did not reset');

  const gHine = createGame({ seed: 12, heroId: 'hine' });
  gHine.state.player.ultCd = 0;
  gHine.update(DT, { mx: 0, my: 0, ult: true });
  if (gHine.state.player.shield < 40) fail(`hine ult shield expected >=40, got ${gHine.state.player.shield}`);
  if (gHine.state.novas.length < 1) fail('hine ult nova missing');

  const gShi = createGame({ seed: 13, heroId: 'shizuku' });
  gShi.state.player.ultCd = 0;
  gShi.update(DT, { mx: 0, my: 0, ult: true });
  if (gShi.state.player.sanctuaryTimer < 4) fail('shizuku ult sanctuaryTimer not activated');
}

// 3. Reroll mechanic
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

// 4. Weapon Evolution + Synergy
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
}

// 5. Chest pickup triggers levelup without raising xpNext
{
  const g = createGame({ seed: 55 });
  const S = g.state;
  const oldNext = S.xpNext;
  S.gems.push({ x: 0, y: 0, v: 1, kind: 'chest', mag: true, spd: 0, t: 0 });
  g.update(DT, {});
  if (S.phase !== 'levelup') fail('chest pickup did not open levelup');
  if (S.xpNext !== oldNext) fail(`chest altered xpNext ${oldNext} -> ${S.xpNext}`);
  if (!S.events.some(e => e.type === 'chest')) fail('chest event missing');
}

if (failures.length) {
  console.error('FAILURES:', failures);
  process.exit(1);
}
console.log('V2 MECHANICS ALL CHECKS PASSED');
