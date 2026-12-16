'use strict';
const { createGame, autopilot, autopilotFor, autoChoose, calcTokens, serializeSnapshot, applySnapshot, getStyleRank, getDailyChallenge, getMasteryLevel, getBuildSynergies, getMetaMastery, CAMPAIGN_RULES, BUILD_SYNERGIES, META_BRANCHES, ARENA_R, FALLEN_START_LEVEL, MAX_SKILL_POINTS, STAGES, HEROES, HERO_PERKS, RELICS, DAILY_MUTATORS, UPGRADES, EVOLUTIONS, GAME_MODES, META_SHOP, ACHIEVEMENTS, ENEMY_TYPES, ENEMY_SKILLS, MERCHANT_ITEMS, MASTERY_TITLES, WEAPON_SKINS } = require('./engine.js');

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
  if (r1.level > 17) fail(`${heroId}: 300s leveling too fast (${r1.level} > 17)`);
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
  if (S.level < 10 || S.level > 23) fail(`late-game decelerating XP curve out of range: t=${S.time.toFixed(1)} lv=${S.level} (expected 10..23)`);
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
  if (gGem.state.beams.length < 1 || gGem.state.bullets.length < 6 || gGem.state.bullets.length > 10) fail(`gemini Lv.0 ult nerf mismatch: beams=${gGem.state.beams.length} bullets=${gGem.state.bullets.length}`);
  if (gGem.state.player.ultCd < 30) fail(`gemini base ultCdMax should be nerfed (>=30s), got ${gGem.state.player.ultCd}`);

  const gGpt = createGame({ seed: 12, heroId: 'gpt' });
  gGpt.state.player.shield = 0; gGpt.state.player.ultCd = 0;
  gGpt.update(DT, { mx: 0, my: 0, ult: true });
  if (gGpt.state.player.shield < 10 || gGpt.state.player.shield > 25) fail(`gpt Lv.0 ult nerfed shield gain mismatch: got ${gGpt.state.player.shield}`);
  if (gGpt.state.novas.length < 1) fail('gpt ult nova missing');

  const gDs = createGame({ seed: 13, heroId: 'deepseek' });
  gDs.state.player.ultCd = 0;
  gDs.update(DT, { mx: 0, my: 0, ult: true });
  if (gDs.state.player.sanctuaryTimer < 1.5 || gDs.state.player.sanctuaryTimer > 2.5) fail(`deepseek Lv.0 sanctuaryTimer nerf mismatch: ${gDs.state.player.sanctuaryTimer}`);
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

// 10. Game Modes (hyper / bossrush) & calcTokens
{
  const gN = createGame({ seed: 60, heroId: 'gemini', gameMode: 'normal' });
  const gH = createGame({ seed: 60, heroId: 'gemini', gameMode: 'hyper' });
  if (gH.state.player.speed <= gN.state.player.speed) fail('hyper mode did not boost speed');

  const gBR = createGame({ seed: 61, heroId: 'gemini', gameMode: 'bossrush' });
  const S = gBR.state;
  for (let i = 0; i < 45 * 60 && !S.boss; i++) {
    if (S.phase === 'levelup') { autoChoose(gBR); continue; }
    gBR.update(DT, autopilot(S));
  }
  if (S.bossCount < 1) fail('bossrush did not spawn first boss by 45s');

  const sampleA = { gameMode: 'normal', kills: 500, time: 120, bossesKilled: 1, beaconsDone: 1, goldfishKilled: 0 };
  const sampleB = Object.assign({}, sampleA, { gameMode: 'bossrush' });
  if (Math.abs(calcTokens(sampleB) - calcTokens(sampleA) * 2) > 2) fail(`calcTokens bossrush scaling mismatch: ${calcTokens(sampleA)} vs ${calcTokens(sampleB)}`);
}

// 11. META_SHOP permanent upgrades
{
  const base = createGame({ seed: 70, heroId: 'gemini' }).state;
  const fullMeta = { m_dmg: 5, m_hp: 5, m_speed: 5, m_magnet: 5, m_xp: 5, m_reroll: 5 };
  const buffed = createGame({ seed: 70, heroId: 'gemini', meta: fullMeta }).state;
  if (Math.abs(buffed.player.dmg - base.player.dmg * 1.4) > 1e-4) fail('m_dmg +40% mismatch');
  if (buffed.player.maxHp !== base.player.maxHp + 75) fail('m_hp +75 mismatch');
  if (buffed.player.shield < 10) fail('m_reroll Lv.5 bonus shield missing');
  if (buffed.rerolls !== base.rerolls + 5) fail('m_reroll count mismatch');
  if (buffed.player.magnet <= base.player.magnet) fail('m_magnet mismatch');
  if (buffed.player.xpGainMult <= base.player.xpGainMult) fail('m_xp mismatch');
}

// 12. Mid-battle Anomaly (beacon + goldfish), dmgStats & ACHIEVEMENTS
{
  const g = createGame({ seed: 80, heroId: 'gemini' });
  const S = g.state, P = S.player;
  let beaconSeen = false, beaconDone = false, achSeen = false;
  for (let i = 0; i < 62 * 60 && S.phase !== 'dead'; i++) {
    if (S.phase === 'levelup') { autoChoose(g); continue; }
    let inp = autopilot(S);
    if (S.zone) {
      beaconSeen = true;
      const dx = S.zone.x - P.x, dy = S.zone.y - P.y, d = Math.hypot(dx, dy) || 1;
      if (d > 25) inp = { mx: dx / d, my: dy / d, dash: inp.dash, shield: inp.shield, ult: inp.ult };
      else inp = { mx: 0, my: 0, dash: false, shield: true, ult: true };
    }
    g.update(DT, inp);
    for (const ev of S.events) {
      if (ev.type === 'beaconDone') beaconDone = true;
      if (ev.type === 'achievement') achSeen = true;
    }
  }
  if (!beaconSeen) fail('beacon anomaly did not spawn around 48s');
  if (!beaconDone || S.beaconsDone < 1) fail('standing in beacon zone did not complete capture');
  if (S.dmgStats.main <= 0) fail('dmgStats.main was not recorded');

  // Verify goldfish spawn at 2nd anomaly (96s) and goldfish kill + ach_goldfish
  const g2 = createGame({ seed: 81, heroId: 'gemini' });
  const S2 = g2.state;
  S2.anomalyIdx = 1;
  S2.anomalyTimer = 0.02;
  g2.update(DT, {});
  g2.update(DT, {});
  const gf = S2.enemies.find(e => e.golden);
  if (!gf) fail('goldfish anomaly did not spawn golden fish');
  else {
    gf.hp = 1;
    S2.novas.push({ x: gf.x, y: gf.y, r: 40, maxR: 80, dmg: 50, color: '#fde047', src: 'nova', hit: new Set() });
    for (let k = 0; k < 40 && !gf.dead; k++) g2.update(DT, {});
    if (S2.goldfishKilled < 1) fail('killing golden fish did not increment goldfishKilled');
    if (S2.dmgStats.nova <= 0) fail('dmgStats.nova was not recorded');
    if (!S2.newAchievements.some(a => a.id === 'ach_goldfish')) fail('ach_goldfish did not unlock');
  }
  if (!Array.isArray(ACHIEVEMENTS) || ACHIEVEMENTS.length < 12 || META_SHOP.length < 8 || Object.keys(GAME_MODES).length < 6) {
    fail('exported GAME_MODES / META_SHOP / ACHIEVEMENTS shape unexpected');
  }
  console.log(`v3_features ok: beacons=${S.beaconsDone} mainDmg=${Math.round(S.dmgStats.main)} achSeen=${achSeen} gfKilled=${S2.goldfishKilled}`);
}

// 13. 2-Player Co-op, Non-blocking Level-Up, Downed/Revive, Bot Ally & Snapshot Sync
{
  const g = createGame({ seed: 90, heroId: 'gemini', coop: { p2HeroId: 'gpt', botAlly: true } });
  const S = g.state;
  if (!S.coop || S.players.length !== 2 || !S.ally) fail('coop did not initialize 2 players');
  if (S.player.heroId !== 'gemini' || S.ally.heroId !== 'gpt') fail('coop heroIds mismatch');

  // Non-blocking team level-up
  S.xp = S.xpNext;
  g.update(DT, {}, {});
  if (S.phase !== 'play') fail(`coop levelup froze phase to ${S.phase}`);
  if (!S.player.pendingChoices || !S.ally.pendingChoices) fail('coop pendingChoices missing');
  if (!g.chooseFor(0, 0) || !g.chooseFor(1, 0)) fail('coop chooseFor failed');

  // Bot ally runs cleanly without error
  for (let i = 0; i < 120; i++) {
    g.update(DT, autopilot(S));
    if (S.ally.pendingChoices) autoChoose(g, 1);
    if (S.player.pendingChoices) autoChoose(g, 0);
  }
  const err = checkInvariants(S, 'coopBot');
  if (err) fail(err);

  // Downed + teammate rescue revive
  S.ally.hp = 1; S.ally.shield = 0; S.ally.iframes = 0;
  S.enemies.push({ id: 99999, type: 'grunt', x: S.ally.x, y: S.ally.y, r: 20, hp: 50, maxHp: 50, shieldHp: 0, speed: 0, dmg: 99, xp: 1, color: '#fff', kx: 0, ky: 0, rot: 0, cd: 1, flash: 0, orbCd: 0, aegisTick: 0, aegisHitCd: 0, dead: false });
  S.player.x = S.ally.x + 250; S.player.y = S.ally.y;
  g.update(DT, {}, {});
  if (!S.ally.downed) fail('lethal damage did not put ally into downed state');
  if (S.phase !== 'play') fail('team wiped when only 1 player was downed');

  // Move P1 next to downed P2 for 2.7s -> P2 revives
  let revived = false;
  for (let i = 0; i < Math.ceil(2.8 / DT); i++) {
    S.ally.x = S.player.x + 24; S.ally.y = S.player.y;
    S.player.iframes = 1;
    g.update(DT, { mx: 0, my: 0 }, {});
    if (S.events.some(e => e.type === 'revive')) revived = true;
  }
  if (!revived || S.ally.downed || S.ally.hp < S.ally.maxHp * 0.55) {
    fail(`coop revive failed: revived=${revived} downed=${S.ally.downed} hp=${S.ally.hp}`);
  }

  // Snapshot serialization -> applySnapshot round-trip
  const snap = serializeSnapshot(S);
  const gGuest = createGame({ seed: 90, heroId: 'gemini', coop: { p2HeroId: 'gpt' } });
  applySnapshot(gGuest.state, snap);
  if (Math.abs(gGuest.state.time - S.time) > 0.02 || gGuest.state.players.length !== 2 || gGuest.state.enemies.length !== Math.min(S.enemies.length, 220)) {
    fail('snapshot round-trip mismatch');
  }

  // Both downed -> game over
  S.player.hp = 1; S.player.shield = 0; S.player.iframes = 0;
  S.ally.hp = 1; S.ally.shield = 0; S.ally.iframes = 0;
  S.enemies.push({ id: 99998, type: 'grunt', x: S.player.x, y: S.player.y, r: 24, hp: 50, maxHp: 50, shieldHp: 0, speed: 0, dmg: 99, xp: 1, color: '#fff', kx: 0, ky: 0, rot: 0, cd: 1, flash: 0, orbCd: 0, aegisTick: 0, aegisHitCd: 0, dead: false });
  S.enemies.push({ id: 99997, type: 'grunt', x: S.ally.x, y: S.ally.y, r: 24, hp: 50, maxHp: 50, shieldHp: 0, speed: 0, dmg: 99, xp: 1, color: '#fff', kx: 0, ky: 0, rot: 0, cd: 1, flash: 0, orbCd: 0, aegisTick: 0, aegisHitCd: 0, dead: false });
  g.update(DT, {}, {});
  if (S.phase !== 'dead') fail('game did not end when both players were downed');
  console.log(`coop_v4 ok: level=${S.level} revived=${revived} snapEnemies=${gGuest.state.enemies.length}`);
}

// 14. 4-Player Co-op, Claude-chan Ult, Permanent Combat Shield Regen, Vision Cap & Difficulty Tiers
{
  const { DIFFICULTIES, UPGRADES, calcTokens } = require('./engine.js');
  const g4 = createGame({
    seed: 108, heroId: 'claude', difficulty: 'abyss',
    coop: { allies: [{ heroId: 'gemini', bot: true }, { heroId: 'gpt', bot: true }, { heroId: 'deepseek', bot: true }] },
  });
  const S4 = g4.state;
  if (S4.players.length !== 4) fail(`expected 4 players, got ${S4.players.length}`);
  if (S4.difficulty !== 'abyss') fail(`expected difficulty abyss, got ${S4.difficulty}`);
  if (S4.player.maxShield < 60 || S4.player.shield !== S4.player.maxShield) fail('claude permanent base shield missing');

  // Verify combat slow shield regen (noHitTime in [0.75, 3.2))
  S4.player.shield = 10;
  S4.player.noHitTime = 0.85;
  for (let i = 0; i < 10; i++) g4.update(0.05, {});
  if (S4.player.shield <= 10.5) fail(`permanent shield combat regen did not trigger: ${S4.player.shield}`);

  // Verify Vision upgrade cap at 4 levels -> fovMult <= 1.56
  const visUp = UPGRADES.find(u => u.id === 'vision');
  if (!visUp || visUp.max !== 4) fail('vision upgrade missing or max != 4');
  for (let i = 0; i < 6; i++) {
    if (S4.player.visionLevel < visUp.max) visUp.apply(S4.player);
  }
  if (S4.player.visionLevel !== 4 || Math.abs(S4.player.fovMult - 1.56) > 0.001) {
    fail(`vision upgrade cap broken: lv=${S4.player.visionLevel} fov=${S4.player.fovMult}`);
  }

  // Verify Claude-chan ultimate heals hurt nearby ally + shield and burns enemies
  const gAlly = S4.players[1];
  gAlly.x = S4.player.x + 60; gAlly.y = S4.player.y;
  gAlly.hp = Math.round(gAlly.maxHp * 0.4);
  gAlly.shield = 5;
  const preHp = gAlly.hp, preSh = gAlly.shield;
  S4.player.ultCd = 0;
  g4.update(DT, { ult: true });
  for (let i = 0; i < 40; i++) g4.update(DT, {});
  if (S4.player.claudeDomainTimer <= 0 || gAlly.hp <= preHp || gAlly.shield <= preSh) {
    fail(`claude ult failed to heal nearby ally: timer=${S4.player.claudeDomainTimer} hp=${preHp}->${gAlly.hp} sh=${preSh}->${gAlly.shield}`);
  }

  // Run 4-player bot squad for 120 frames + check snapshot sync
  for (let i = 0; i < 120; i++) {
    g4.update(DT, autopilot(S4));
    for (let pi = 0; pi < 4; pi++) if (S4.players[pi].pendingChoices) autoChoose(g4, pi);
  }
  const err4 = checkInvariants(S4, 'coop4p');
  if (err4) fail(err4);
  const snap4 = serializeSnapshot(S4);
  const gGuest4 = createGame({
    seed: 108, heroId: 'claude', difficulty: 'standard',
    coop: { allies: [{ heroId: 'gemini' }, { heroId: 'gpt' }, { heroId: 'deepseek' }] },
  });
  applySnapshot(gGuest4.state, snap4);
  if (gGuest4.state.players.length !== 4 || gGuest4.state.difficulty !== 'abyss' || Math.abs(gGuest4.state.player.fovMult - 1.56) > 0.02) {
    fail('4P snapshot round-trip failed for difficulty/fovMult');
  }

  // Verify DIFFICULTIES scaling (casual < standard < abyss) and Token multiplier
  const gCas = createGame({ seed: 11, difficulty: 'casual' });
  const gStd = createGame({ seed: 11, difficulty: 'standard' });
  const gAby = createGame({ seed: 11, difficulty: 'abyss' });
  for (let i = 0; i < 60; i++) { gCas.update(DT, {}); gStd.update(DT, {}); gAby.update(DT, {}); }
  const eCas = gCas.state.enemies[0], eStd = gStd.state.enemies[0], eAby = gAby.state.enemies[0];
  if (!eCas || !eStd || !eAby || !(eCas.maxHp < eStd.maxHp && eStd.maxHp < eAby.maxHp) || !(eCas.dmg < eStd.dmg && eStd.dmg < eAby.dmg)) {
    fail('difficulty scaling order failed');
  }
  gCas.state.kills = gStd.state.kills = gAby.state.kills = 500;
  gCas.state.time = gStd.state.time = gAby.state.time = 120;
  if (!(calcTokens(gCas.state) < calcTokens(gStd.state) && calcTokens(gStd.state) < calcTokens(gAby.state))) {
    fail('difficulty token multiplier order failed');
  }
  console.log(`v5_4p ok: players=${S4.players.length} fov=${S4.player.fovMult} claudeHeal=${preHp}->${Math.round(gAlly.hp)} abyssHp=${eAby.maxHp.toFixed(1)}`);
}

// 15. Lossless Mid-Run Save & Deterministic Restore (4P Squad + Active Entities + RNG)
{
  const gA = createGame({
    seed: 2026, heroId: 'claude', gameMode: 'hyper', difficulty: 'hard',
    coop: { allies: [{ heroId: 'gemini', bot: true }, { heroId: 'gpt', bot: true }, { heroId: 'deepseek', bot: true }] },
  });
  for (let i = 0; i < 180; i++) {
    gA.update(DT, autopilot(gA.state));
    for (let pi = 0; pi < 4; pi++) if (gA.state.players[pi].pendingChoices) autoChoose(gA, pi);
  }
  gA.state.novas.push({ x: gA.state.player.x, y: gA.state.player.y, r: 22, maxR: 150, dmg: 18, color: '#fb923c', ownerIdx: 0, hit: new Set([1, 2]) });
  const saved = JSON.parse(JSON.stringify(gA.exportSave()));
  const gB = createGame({ saveData: saved });
  for (let i = 0; i < 180; i++) {
    const inpA = autopilot(gA.state);
    const inpB = autopilot(gB.state);
    gA.update(DT, inpA);
    gB.update(DT, inpB);
    for (let pi = 0; pi < 4; pi++) {
      if (gA.state.players[pi].pendingChoices) autoChoose(gA, pi);
      if (gB.state.players[pi].pendingChoices) autoChoose(gB, pi);
    }
  }
  const sa = gA.state, sb = gB.state;
  if (Math.abs(sa.time - sb.time) > 1e-6 || sa.kills !== sb.kills || Math.abs(sa.score - sb.score) > 1e-6 || sa.level !== sb.level || Math.abs(sa.player.x - sb.player.x) > 1e-6 || sa.players.length !== sb.players.length) {
    fail(`save/restore determinism mismatch: A(t=${sa.time},k=${sa.kills},lv=${sa.level},x=${sa.player.x}) vs B(t=${sb.time},k=${sb.kills},lv=${sb.level},x=${sb.player.x})`);
  }
  const errS = checkInvariants(sb, 'saveRestore');
  if (errS) fail(errS);
  console.log(`save_v6 ok: t=${sb.time.toFixed(1)}s lv=${sb.level} kills=${sb.kills} x=${sb.player.x.toFixed(2)}`);
}

// 16. V8 Mega Expansion: 5 Stages, 30/8/10 Buffs, 6 Modes, 5 Difficulties, Enemy Skills, Active Shield Rebalance, Pickups/Traps/Mimics & Broadcasts
{
  const { STAGES, ENEMY_SKILLS, OVERCLOCK_UPGRADES, DIFFICULTIES, UPGRADES, EVOLUTIONS, calcTokens, serializeSnapshot, applySnapshot } = require('./engine.js');
  if (!Array.isArray(STAGES) || STAGES.length < 5) fail('STAGES < 5');
  if (!Array.isArray(ENEMY_SKILLS) || ENEMY_SKILLS.length < 6) fail('ENEMY_SKILLS < 6');
  if (UPGRADES.length < 28 || EVOLUTIONS.length < 8 || OVERCLOCK_UPGRADES.length < 10) {
    fail(`V8 pool sizes too small: up=${UPGRADES.length} evo=${EVOLUTIONS.length} oc=${OVERCLOCK_UPGRADES.length}`);
  }
  if (!DIFFICULTIES.nightmare || !(DIFFICULTIES.abyss.hpMult < DIFFICULTIES.nightmare.hpMult)) {
    fail('nightmare difficulty missing or weaker than abyss');
  }

  // Stage progression, exponential enemy scaling & Stage 3+ 4-card roll
  const gSt = createGame({ seed: 303, enemySkills: ENEMY_SKILLS.map(s => s.id) });
  const SS = gSt.state;
  gSt.update(DT, {});
  const e1 = SS.enemies[0] || (() => { for (let i = 0; i < 60 && !SS.enemies.length; i++) gSt.update(DT, {}); return SS.enemies[0]; })();
  const baseHp1 = e1 ? e1.maxHp : 0;
  SS.time = 455; // Stage 5
  SS.enemies.length = 0;
  let stageUpSeen = false;
  for (let i = 0; i < 90; i++) {
    gSt.update(DT, {});
    if (SS.events.some(ev => ev.type === 'stageUp' && ev.stage >= 5)) stageUpSeen = true;
    if (SS.phase === 'levelup') gSt.choose(0);
  }
  const e5 = SS.enemies[0];
  if (!stageUpSeen || SS.stage < 5) fail(`stageUp to 5 failed: seen=${stageUpSeen} stage=${SS.stage}`);
  if (!e5 || e5.maxHp < baseHp1 * 5) fail(`exponential Stage 5 scaling too weak: e1=${baseHp1} e5=${e5 && e5.maxHp}`);
  SS.xp = SS.xpNext; gSt.update(DT, {});
  if (!SS.choices || SS.choices.length !== 4) fail(`expected 4 cards at Stage 5, got ${SS.choices && SS.choices.length}`);
  gSt.choose(0);

  // Enemy skills & death_nova hazard
  const gSk = createGame({ seed: 404, enemySkills: ['death_nova', 'blink', 'barrage'] });
  const SK = gSk.state;
  SK.time = 460; SK.player.hp = SK.player.maxHp = 99999; SK.player.iframes = 5;
  for (let i = 0; i < 120; i++) { gSk.update(DT, {}); if (SK.phase === 'levelup') gSk.choose(0); }
  const skilled = SK.enemies.find(e => e.skills && e.skills.length > 0);
  if (!skilled) fail('late-stage enemies did not receive selectable enemy skills');
  const killerE = Object.assign({}, skilled, { id: 99991, skills: ['death_nova'], hp: 1, shieldHp: 0, dead: false });
  SK.enemies.push(killerE);
  SK.novas.push({ x: killerE.x, y: killerE.y, r: 10, maxR: 80, dmg: 999, color: '#fff', ownerIdx: 0, hit: new Set() });
  gSk.update(DT, {});
  if (SK.hazards.length === 0) fail('death_nova enemy skill did not spawn hazard on death');

  // Token bonus scales with enabled enemy skills
  const gNoSk = createGame({ seed: 404, enemySkills: [] });
  gNoSk.state.kills = SK.kills = 600; gNoSk.state.time = SK.time = 150;
  if (!(calcTokens(SK) > calcTokens(gNoSk.state))) fail('enabled enemy skills did not increase calcTokens');

  // Active [E] rebalance (not invincible) + optional shield buffs
  const gSh = createGame({ seed: 505, heroId: 'claude' });
  const SSh = gSh.state;
  if (SSh.player.aegisCdMax < 11 || SSh.player.aegisMax > 2.0) fail('active shield rebalance parameters incorrect');
  SSh.player.shield = 0; SSh.player.hp = SSh.player.maxHp;
  gSh.update(DT, { shield: true });
  if (SSh.player.aegisTimer <= 0) fail('[E] active shield did not activate');
  const hpPre = SSh.player.hp;
  SSh.enemies.push({ id: 88888, type: 'grunt', x: SSh.player.x, y: SSh.player.y, r: 22, hp: 50, maxHp: 50, shieldHp: 0, speed: 0, dmg: 120, xp: 1, color: '#fff', kx: 0, ky: 0, rot: 0, cd: 1, flash: 0, orbCd: 0, aegisTick: 0, aegisHitCd: 0, dead: false });
  gSh.update(DT, {});
  if (SSh.player.hp >= hpPre) fail('active shield remained invincible instead of mitigated damage');

  // Chaos / Glass / Blitz modes
  const gCh = createGame({ seed: 606, gameMode: 'chaos' });
  gCh.state.xp = gCh.state.xpNext;
  gCh.update(DT, {});
  if (gCh.state.phase !== 'play' || !gCh.state.events.some(e => e.type === 'autoPick')) fail('chaos mode did not auto-assign skill cleanly');
  const gGl = createGame({ seed: 606, gameMode: 'glass' });
  const gNm = createGame({ seed: 606, gameMode: 'normal' });
  if (!(gGl.state.player.maxHp < gNm.state.player.maxHp * 0.6 && gGl.state.player.dmg > gNm.state.player.dmg * 1.5)) fail('glass cannon mode stats mismatch');
  const gBl = createGame({ seed: 606, gameMode: 'blitz' });
  gBl.state.time = 50; gBl.update(DT, {});
  if (gBl.state.stage < 2) fail('blitz mode did not accelerate stage progression');

  // Positive, Obvious Negative, Disguised Mimic pickups & Misleading Broadcasts
  const gPk = createGame({ seed: 707, heroId: 'claude' });
  const SP = gPk.state;
  const pl = SP.player;
  pl.shield = 10; pl.ultCd = pl.ultCdMax;
  SP.gems.push({ x: pl.x, y: pl.y, v: 1, kind: 'shield_cell', mag: false, spd: 0, t: 0, ttl: 20 });
  SP.gems.push({ x: pl.x, y: pl.y, v: 1, kind: 'ult_orb', mag: false, spd: 0, t: 0, ttl: 20 });
  gPk.update(DT, {});
  if (pl.shield <= 15 || pl.ultCd >= pl.ultCdMax * 0.8) fail('new positive pickups (shield_cell/ult_orb) failed');

  // Obvious negative trap: must NOT magnetize from magnet range, applies debuff on touch
  SP.gems.push({ x: pl.x + 80, y: pl.y, v: 1, kind: 'curse_slow', mag: false, spd: 0, t: 0, negative: true, ttl: 20 });
  gPk.update(DT, {});
  const farTrap = SP.gems.find(g => g.kind === 'curse_slow');
  if (!farTrap || farTrap.mag) fail('obvious negative pickup magnetized toward player');
  farTrap.x = pl.x; farTrap.y = pl.y;
  gPk.update(DT, {});
  if (pl.curseSlowTimer <= 0) fail('curse_slow did not apply curseSlowTimer on touch');

  // Disguised mimic chest: does NOT give upgrade cards, emits mimic
  SP.gems.push({ x: pl.x, y: pl.y, v: 1, kind: 'mimic', negative: true, mimic: true, fakeKind: 'chest', mag: false, spd: 0, t: 0, ttl: 20 });
  gPk.update(DT, {});
  if (SP.phase === 'levelup' || !SP.events.some(e => e.type === 'mimic')) fail('mimic chest triggered real upgrade or failed to emit mimic');

  // Broadcast trigger
  SP.broadcastTimer = 0.01;
  gPk.update(DT, {});
  if (!SP.events.some(e => e.type === 'broadcast')) fail('tactical broadcast event did not fire');

  // Save/Restore + Snapshot round-trip
  const sv = JSON.parse(JSON.stringify(gSk.exportSave()));
  const gSk2 = createGame({ saveData: sv });
  if (gSk2.state.stage !== gSk.state.stage || gSk2.state.enabledEnemySkills.length !== 3 || gSk2.state.hazards.length !== gSk.state.hazards.length) {
    fail('V8 save/restore lost stage/enemySkills/hazards');
  }
  const snp = serializeSnapshot(SP);
  const gSn = createGame({ seed: 707 });
  applySnapshot(gSn.state, snp);
  if (gSn.state.player.curseSlowTimer <= 0) fail('V8 snapshot lost curseSlowTimer');

  console.log(`v8_mega ok: stage=${SS.stage} stage5Hp=${e5.maxHp.toFixed(0)} skills=${skilled.skills.join('+')} modes=${Object.keys(GAME_MODES).length} diffs=${Object.keys(DIFFICULTIES).length}`);
}

// 17. V9 Expansion: Jackpot Gambles (Win & Wipe), Mecha & Poison Archetypes, Torment Mode, Boss HP-Lock & Troll Traps
{
  const { JACKPOT_UPGRADES, GAME_MODES, UPGRADES, EVOLUTIONS, serializeSnapshot, applySnapshot } = require('./engine.js');
  if (!Array.isArray(JACKPOT_UPGRADES) || JACKPOT_UPGRADES.length < 4) fail('JACKPOT_UPGRADES missing or < 4');
  if (!GAME_MODES.torment || Object.keys(GAME_MODES).length < 7) fail('torment mode missing');
  if (UPGRADES.length < 35 || EVOLUTIONS.length < 12) fail(`V9 UPGRADES=${UPGRADES.length} EVOLUTIONS=${EVOLUTIONS.length}`);

  // Mecha Build + Poison DoT Build
  const gM = createGame({ seed: 901, heroId: 'gemini' });
  const SM = gM.state;
  for (const id of ['drone', 'turret', 'bomber_bot', 'mecha_guard', 'mecha_overclock', 'poison_core']) {
    const u = UPGRADES.find(x => x.id === id);
    u.apply(SM.player); u.apply(SM.player);
    SM.upgradeLevels[id] = 2;
  }
  for (const eid of ['evo_mecha_swarm', 'evo_fortress_mech', 'evo_mecha_command']) {
    EVOLUTIONS.find(x => x.id === eid).apply(SM.player);
    SM.upgradeLevels[eid] = 1;
  }
  for (let i = 0; i < 6; i++) {
    SM.enemies.push({ id: 77000 + i, type: 'tank', x: SM.player.x + 110 + i * 18, y: SM.player.y + (i % 2 ? 25 : -25), r: 22, hp: 900, maxHp: 900, shieldHp: 0, speed: 10, dmg: 1, xp: 1, color: '#fff', kx: 0, ky: 0, rot: 0, cd: 9, flash: 0, orbCd: 0, aegisTick: 0, aegisHitCd: 0, frostTimer: 0, poisonTimer: 0, poisonDmg: 0, poisonTick: 0, dead: false });
  }
  for (let i = 0; i < 240; i++) {
    gM.update(DT, autopilot(SM));
    if (SM.phase === 'levelup') autoChoose(gM);
  }
  if (SM.dmgStats.mecha <= 0) fail(`mecha build dealt no mecha damage: ${SM.dmgStats.mecha}`);
  if (SM.dmgStats.poison <= 0) fail(`poison_core dealt no poison DoT damage: ${SM.dmgStats.poison}`);
  if (SM.player.turrets.length === 0 || SM.player.mechaGuards.length === 0) fail('mecha units did not stay active');
  const errM = checkInvariants(SM, 'v9_mecha');
  if (errM) fail(errM);

  // Jackpot Gamble: Test BOTH Win (max skill / evo / god) & Wipe (all learned skills cleared)
  let winSeen = false, lossSeen = false;
  for (let seedTry = 1; seedTry <= 60 && !(winSeen && lossSeen); seedTry++) {
    const gj = createGame({ seed: seedTry * 17, heroId: 'gpt' });
    const Sj = gj.state;
    UPGRADES.find(u => u.id === 'dmg').apply(Sj.player); Sj.upgradeLevels.dmg = 1;
    UPGRADES.find(u => u.id === 'turret').apply(Sj.player); Sj.upgradeLevels.turret = 1;
    Sj.xp = Sj.xpNext; gj.update(DT, {});
    Sj.choices[0] = { id: 'jp_max_one', icon: '🎰', name: '豪赌', desc: '', rarity: 'jackpot', level: 1 };
    gj.choose(0);
    const ev = Sj.events.find(e => e.type === 'jackpot');
    if (ev && ev.win && !winSeen) {
      winSeen = true;
      const maxed = UPGRADES.some(u => (Sj.upgradeLevels[u.id] || 0) >= u.max);
      if (!maxed) fail('winning jp_max_one did not max an upgrade');
    } else if (ev && !ev.win && !lossSeen) {
      lossSeen = true;
      if ((Sj.upgradeLevels.turret || 0) !== 0 || (Sj.upgradeLevels.dmg || 0) !== 0) {
        fail(`losing jackpot did not wipe learned skills: ${JSON.stringify(Sj.upgradeLevels)}`);
      }
    }
    const errJ = checkInvariants(Sj, 'jackpot');
    if (errJ) fail(errJ);
  }
  if (!winSeen || !lossSeen) fail(`jackpot did not exercise both outcomes: win=${winSeen} loss=${lossSeen}`);

  // Torment Mode + Boss HP Lock + Troll Traps + Snapshot/Save
  const gT = createGame({ seed: 999, gameMode: 'torment', heroId: 'claude' });
  const ST = gT.state;
  ST.bossTimer = 0.01;
  gT.update(DT, {});
  const boss = ST.boss;
  if (!boss || boss.lockPhases < 2 || boss.bossVariant !== 3) fail('torment boss did not spawn with lockPhases >= 2 and variant 3');
  const lockThr = boss.maxHp * 0.65;
  ST.beams.push({ x: boss.x - 10, y: boss.y, a: 0, len: 100, w: 40, life: 0.2, max: 0.2, color: '#fff' });
  // Directly hit boss across 65% threshold via massive nova
  ST.novas.push({ x: boss.x, y: boss.y, r: 5, maxR: 90, dmg: boss.maxHp * 0.5, color: '#fff', ownerIdx: 0, hit: new Set() });
  let lockSeen = false;
  for (let i = 0; i < 8; i++) {
    gT.update(DT, {});
    if (ST.events.some(e => e.type === 'bossLock')) lockSeen = true;
  }
  if (!lockSeen || boss.hpLockTimer <= 0 || boss.hp < lockThr - 1) {
    fail(`boss HP-Lock failed: seen=${lockSeen} lockTimer=${boss.hpLockTimer} hp=${boss.hp} thr=${lockThr}`);
  }
  // Test reverse_trap inverts movement
  const px0 = ST.player.x;
  ST.gems.push({ x: ST.player.x, y: ST.player.y, v: 1, kind: 'reverse_trap', negative: true, mag: false, spd: 0, t: 0, ttl: 20 });
  gT.update(DT, {});
  const px1 = ST.player.x;
  gT.update(DT, { mx: 1, my: 0 });
  if (ST.player.reverseTimer <= 0 || !(ST.player.x < px1)) fail(`reverse_trap failed to invert movement: timer=${ST.player.reverseTimer} dx=${ST.player.x - px1} px0=${px0}`);

  // Save/Snapshot V9 fields
  const svT = JSON.parse(JSON.stringify(gM.exportSave()));
  const gM2 = createGame({ saveData: svT });
  if (gM2.state.player.turrets.length !== SM.player.turrets.length || gM2.state.dmgStats.mecha !== SM.dmgStats.mecha) {
    fail('V9 save/restore lost mecha turrets or mecha dmgStats');
  }
  const snT = serializeSnapshot(ST);
  const gSnT = createGame({ seed: 999, gameMode: 'torment' });
  applySnapshot(gSnT.state, snT);
  if (gSnT.state.player.reverseTimer <= 0 || !gSnT.state.boss || gSnT.state.boss.hpLockTimer <= 0) {
    fail('V9 snapshot lost reverseTimer or boss hpLockTimer');
  }

  console.log(`v9_mega ok: mechaDmg=${Math.round(SM.dmgStats.mecha)} poisonDmg=${Math.round(SM.dmgStats.poison)} bossVar=${boss.bossVariant} modes=${Object.keys(GAME_MODES).length}`);
}

// 18. V10 Overhaul: Opening Ambush, Nightmare Boss-Mobs & Mega-Boss, Buffed Traps, Growable Ultimates + Evolution
{
  const { UPGRADES, EVOLUTIONS } = require('./engine.js');
  // Opening ambush + Nightmare regular mobs = Normal-Boss-tier miniBoss + Mega-Boss with 3 locks
  const gN = createGame({ seed: 1010, heroId: 'gemini', difficulty: 'nightmare' });
  const SN = gN.state;
  for (let i = 0; i < 20; i++) gN.update(DT, {});
  if (SN.enemies.length < 6) fail(`nightmare opening ambush did not spawn immediately: enemies=${SN.enemies.length}`);
  const miniB = SN.enemies.find(e => e.miniBoss);
  if (!miniB || miniB.hp < 180 || miniB.shieldHp <= 0) fail(`nightmare regular mob is not miniBoss-tier: ${JSON.stringify(miniB && { hp: miniB.hp, sh: miniB.shieldHp, miniBoss: miniB.miniBoss })}`);

  SN.bossTimer = 0.01;
  gN.update(DT, {});
  if (!SN.boss || !SN.boss.megaBoss || SN.boss.lockPhases !== 3) {
    fail(`nightmare stage boss is not megaBoss with 3 lock phases: ${JSON.stringify(SN.boss && { mega: SN.boss.megaBoss, locks: SN.boss.lockPhases })}`);
  }

  // Buffed trap_mine pierces partial shield straight to HP & drops delayed secondary hazard
  const pN = SN.player;
  pN.iframes = 0; pN.shield = 200; pN.hp = pN.maxHp;
  const hpBeforeMine = pN.hp;
  SN.gems.push({ x: pN.x, y: pN.y, v: 1, kind: 'trap_mine', negative: true, mag: false, spd: 0, t: 0, ttl: 20 });
  gN.update(DT, {});
  if (!(pN.hp < hpBeforeMine) || SN.hazards.length === 0) {
    fail(`buffed trap_mine failed to pierce shield or drop hazard: hp ${hpBeforeMine}->${pN.hp} hazards=${SN.hazards.length}`);
  }

  // Growable Ultimates: ult_core + ult_amp + ult_echo + evo_ult_apocalypse
  const gU = createGame({ seed: 1011, heroId: 'deepseek' });
  const SU = gU.state, PU = SU.player;
  const baseCd = PU.ultCdMax;
  for (let k = 0; k < 3; k++) { UPGRADES.find(u => u.id === 'ult_core').apply(PU); PU.upgradeLevels.ult_core = (PU.upgradeLevels.ult_core || 0) + 1; }
  for (let k = 0; k < 2; k++) { UPGRADES.find(u => u.id === 'ult_amp').apply(PU); PU.upgradeLevels.ult_amp = (PU.upgradeLevels.ult_amp || 0) + 1; }
  UPGRADES.find(u => u.id === 'ult_echo').apply(PU); PU.upgradeLevels.ult_echo = 1;
  SU.xp = SU.xpNext; gU.update(DT, {});
  const evoUIdx = SU.choices.findIndex(c => c.id === 'evo_ult_apocalypse');
  if (evoUIdx < 0) fail('evo_ult_apocalypse did not roll when ult_core>=3 && ult_amp>=2');
  else gU.choose(evoUIdx);
  PU.ultCd = 0;
  gU.update(DT, { ult: true });
  if (!PU.evoUlt || !(PU.ultCdMax < baseCd * 0.65) || PU.sanctuaryTimer < 4.0 || SU.strikes.length < 6) {
    fail(`growable ultimate scaling failed: evoUlt=${PU.evoUlt} cd=${PU.ultCdMax}/${baseCd} sanct=${PU.sanctuaryTimer} strikes=${SU.strikes.length}`);
  }
  let echoNova = false;
  for (let i = 0; i < 80; i++) {
    gU.update(DT, {});
    if (SU.novas.some(n => n.src === 'ult' && n.maxR >= 240)) echoNova = true;
  }
  if (!echoNova) fail(`ult_echo did not fire: echo=${echoNova}`);
  const err10 = checkInvariants(SU, 'v10_ult');
  if (err10) fail(err10);

  console.log(`v10_overhaul ok: miniBossHp=${Math.round(miniB.hp)} megaLocks=${SN.boss.lockPhases} evoUltCd=${PU.ultCdMax.toFixed(1)}s sanct=${PU.sanctuaryTimer.toFixed(1)}s`);
}

// 19. V11 Boss-Fight Perf & Hard Entity Caps: 4-player Nightmare+Torment Mega-Boss Stress
{
  const { UPGRADES, EVOLUTIONS } = require('./engine.js');
  const gP = createGame({
    seed: 1111, heroId: 'claude', difficulty: 'nightmare', gameMode: 'torment',
    coop: { allies: [{ heroId: 'gemini', bot: true }, { heroId: 'gpt', bot: true }, { heroId: 'deepseek', bot: true }] },
  });
  const SP = gP.state;
  for (const pl of SP.players) {
    for (const id of ['multi', 'rate', 'ricochet', 'poison_core', 'drone', 'turret', 'bomber_bot', 'mecha_guard']) {
      const u = UPGRADES.find(x => x.id === id);
      if (u) { u.apply(pl); u.apply(pl); pl.upgradeLevels[id] = 2; }
    }
    const evP = EVOLUTIONS.find(x => x.id === 'evo_plague_nova');
    if (evP) { evP.apply(pl); pl.upgradeLevels.evo_plague_nova = 1; }
  }
  for (let i = 0; i < 160; i++) {
    const a = i * 0.25;
    SP.enemies.push({ id: 50000 + i, type: 'grunt', x: Math.cos(a) * 400, y: Math.sin(a) * 400, r: 16, hp: 500, maxHp: 500, shieldHp: 0, speed: 60, dmg: 10, xp: 1, color: '#fff', kx: 0, ky: 0, rot: 0, cd: 2, flash: 0, orbCd: 0, aegisTick: 0, aegisHitCd: 0, dead: false });
  }
  SP.bossTimer = 0.01;
  let maxEnemies = 0, maxBullets = 0, maxEBullets = 0, maxNovas = 0, maxBolts = 0;
  const t0 = Date.now();
  for (let i = 0; i < 2400; i++) {
    gP.update(DT, autopilot(SP));
    for (let pi = 0; pi < SP.players.length; pi++) if (SP.players[pi].pendingChoices) autoChoose(gP, pi);
    if (SP.enemies.length > maxEnemies) maxEnemies = SP.enemies.length;
    if (SP.bullets.length > maxBullets) maxBullets = SP.bullets.length;
    if (SP.ebullets.length > maxEBullets) maxEBullets = SP.ebullets.length;
    if (SP.novas.length > maxNovas) maxNovas = SP.novas.length;
    if (SP.bolts.length > maxBolts) maxBolts = SP.bolts.length;
    if (SP.phase === 'dead') break;
  }
  const elapsedMs = Date.now() - t0;
  if (maxEnemies > 65 || maxEBullets > 220 || maxBullets > 420 || maxNovas > 28 || maxBolts > 48 || elapsedMs >= 3500) {
    fail(`v11_boss_perf cap/perf breach: enemies=${maxEnemies} eb=${maxEBullets} b=${maxBullets} novas=${maxNovas} bolts=${maxBolts} ms=${elapsedMs}`);
  }
  const err11 = checkInvariants(SP, 'v11_boss_perf');
  if (err11) fail(err11);
  console.log(`v11_boss_perf ok: maxEnemies=${maxEnemies} maxBullets=${maxBullets} maxEBullets=${maxEBullets} maxNovas=${maxNovas} ms=${elapsedMs}`);
}

// 20) V13: Arena Structures (pylon, medbay, twin portals, EMP barrel) + persistence
{
  const g13 = createGame({ heroId: 'gemini', difficulty: 'hard', gameMode: 'classic', seed: 13013 });
  const S13 = g13.state;
  const p = S13.players[0];
  p.shield = 2; p.maxShield = 30;
  p.hp = 40; p.maxHp = 100;
  p.antiHealTimer = 4.0;
  p.reverseTimer = 3.0;
  S13.ebullets.push({ x: p.x + 80, y: p.y, vx: 0, vy: 0, r: 6, dmg: 5, life: 5 });

  // Inject deterministic arena structures
  S13.structures = [
    { id: 901, kind: 'pylon', x: p.x + 12, y: p.y, r: 68, progress: 0, need: 2.5, cd: 0, hp: 999, maxHp: 999, pairId: 0, dead: false },
    { id: 902, kind: 'medbay', x: p.x + 12, y: p.y + 8, r: 62, progress: 0, need: 2.0, cd: 0, hp: 999, maxHp: 999, pairId: 0, dead: false },
    { id: 903, kind: 'portal', x: p.x + 500, y: p.y, r: 36, progress: 0, need: 0, cd: 0, hp: 999, maxHp: 999, pairId: 77, dead: false },
    { id: 904, kind: 'portal', x: p.x + 900, y: p.y - 200, r: 36, progress: 0, need: 0, cd: 0, hp: 999, maxHp: 999, pairId: 77, dead: false },
    { id: 905, kind: 'barrel', x: p.x + 240, y: p.y, r: 18, progress: 0, need: 0, cd: 0, hp: 10, maxHp: 25, pairId: 0, dead: false },
  ];

  // Channel pylon & medbay for 3.0s without moving away
  let gotPylon = false, gotMedbay = false;
  for (let i = 0; i < 60; i++) {
    g13.update(0.05, { x: 0, y: 0 });
    for (const ev of S13.events) {
      if (ev.type === 'structure' && ev.kind === 'pylon') gotPylon = true;
      if (ev.type === 'structure' && ev.kind === 'medbay') gotMedbay = true;
    }
    if (S13.phase === 'levelup') autoChoose(g13, 0);
  }
  if (!gotPylon || p.overdrive <= 0) fail(`v13 pylon failed: got=${gotPylon} od=${p.overdrive}`);
  if (!gotMedbay || p.antiHealTimer > 0 || p.reverseTimer > 0 || p.hp <= 40) {
    fail(`v13 medbay failed: got=${gotMedbay} hp=${p.hp} ah=${p.antiHealTimer} rev=${p.reverseTimer}`);
  }

  // Test twin portal warp
  const pA = S13.structures.find(s => s.id === 903);
  const pB = S13.structures.find(s => s.id === 904);
  if (!pA || !pB) fail('v13 portals compacted unexpectedly');
  p.x = pA.x;
  p.y = pA.y;
  p.warpCd = 0;
  g13.update(0.05, { x: 0, y: 0 });
  const gotPortal = S13.events.some(e => e.type === 'structure' && e.kind === 'portal');
  if (!gotPortal || Math.hypot(p.x - pB.x, p.y - pB.y) > 40 || p.warpCd <= 0 || p.iframes <= 0) {
    fail(`v13 portal warp failed: got=${gotPortal} px=${p.x} warpCd=${p.warpCd} ifr=${p.iframes}`);
  }

  // Test EMP barrel detonation via fresh deterministic barrel & player bullet
  const barrel = { id: 906, kind: 'barrel', x: p.x + 180, y: p.y, r: 18, progress: 0, need: 0, cd: 0, hp: 10, maxHp: 25, pairId: 0, dead: false };
  S13.structures.push(barrel);
  const nearE = { id: 60001, type: 'chaser', x: barrel.x + 60, y: barrel.y, r: 14, hp: 200, maxHp: 200, shieldHp: 0, speed: 60, dmg: 10, xp: 1, color: '#fff', kx: 0, ky: 0, rot: 0, cd: 2, flash: 0, orbCd: 0, aegisTick: 0, aegisHitCd: 0, dead: false };
  S13.enemies.push(nearE);
  S13.bullets.push({
    x: barrel.x, y: barrel.y, vx: 100, vy: 0, r: 10, dmg: 30, pierce: 1,
    life: 2, maxLife: 2, color: '#38bdf8', ownerIdx: 0, homing: false,
    crit: false, blast: 0, hit: new Set(), kind: 'bullet'
  });
  g13.update(0.05, { x: 0, y: 0 });
  const gotBarrel = S13.events.some(e => e.type === 'structure' && e.kind === 'barrel');
  if (!gotBarrel || !barrel.dead || !(nearE.frostTimer > 0)) {
    fail(`v13 barrel failed: got=${gotBarrel} dead=${barrel.dead} frost=${nearE.frostTimer}`);
  }
  if (S13.structuresUsed < 4) fail(`v13 structuresUsed expected >=4 got ${S13.structuresUsed}`);

  // Persistence check: exportSave/applySaveData & serializeSnapshot/applySnapshot preserve structures
  const sv13 = JSON.parse(JSON.stringify(g13.exportSave()));
  const S13_rest = createGame({ saveData: sv13 }).state;
  if (!Array.isArray(S13_rest.structures) || S13_rest.structures.length === 0 || S13_rest.structuresUsed < 4) {
    fail(`v13 exportSave/applySaveData structure loss: len=${S13_rest.structures && S13_rest.structures.length} used=${S13_rest.structuresUsed}`);
  }
  const snap13 = serializeSnapshot(S13);
  if (!Array.isArray(snap13.strs) || snap13.strs.length === 0) fail('v13 serializeSnapshot missing strs');
  const S13_client = createGame({ heroId: 'gemini', difficulty: 'hard', gameMode: 'classic', seed: 1 }).state;
  applySnapshot(S13_client, snap13);
  if (!Array.isArray(S13_client.structures) || S13_client.structures.length !== snap13.strs.length) {
    fail(`v13 applySnapshot mismatch: ${S13_client.structures && S13_client.structures.length} vs ${snap13.strs.length}`);
  }

  const err13 = checkInvariants(S13, 'v13_arena_synergy');
  if (err13) fail(err13);
  console.log(`v13_arena_synergy ok: structuresUsed=${S13.structuresUsed} active=${S13.structures.length}`);
}

// 21) V14: 8 Hero Signature Perks, MetaShop(8), Achievements(12), Style Rank Fever, Tactical Bounties + persistence
{
  if (META_SHOP.length < 8 || !META_SHOP.some(m => m.id === 'm_shield') || !META_SHOP.some(m => m.id === 'm_crit')) {
    fail(`v14 META_SHOP missing m_shield/m_crit: len=${META_SHOP.length}`);
  }
  if (ACHIEVEMENTS.length < 12 || !ACHIEVEMENTS.some(a => a.id === 'ach_bounty') || !ACHIEVEMENTS.some(a => a.id === 'ach_sss')) {
    fail(`v14 ACHIEVEMENTS missing ach_bounty/ach_sss: len=${ACHIEVEMENTS.length}`);
  }
  for (const hid of Object.keys(HEROES)) {
    if (!Array.isArray(HERO_PERKS[hid]) || HERO_PERKS[hid].length !== 2) fail(`v14 HERO_PERKS[${hid}] count != 2`);
  }

  // Test 1: gemini_flash (dash CD -25%, dashBuff=2.5s, fires 4 shards)
  const gGF = createGame({ heroId: 'gemini', heroPerk: 'gemini_flash', seed: 14001 });
  gGF.update(DT, { mx: 1, my: 0, dash: true });
  const pGF = gGF.state.player;
  if (Math.abs(pGF.dashCd - (1.35 * 0.75 - DT)) > 0.05 || pGF.dashBuff < 2.2 || gGF.state.bullets.length < 4) {
    fail(`v14 gemini_flash failed: dashCd=${pGF.dashCd} dashBuff=${pGF.dashBuff} b=${gGF.state.bullets.length}`);
  }

  // Test 2: gemini_pro (25-gem nova)
  const gGP = createGame({ heroId: 'gemini', heroPerk: 'gemini_pro', seed: 14002 });
  const pGP = gGP.state.player;
  for (let i = 0; i < 25; i++) gGP.state.gems.push({ x: pGP.x, y: pGP.y, v: 2, kind: 'xp', mag: false, spd: 0, t: 0, dead: false });
  gGP.update(DT, {});
  if (!gGP.state.novas.some(n => n.maxR === 240)) fail('v14 gemini_pro 25-gem nova did not trigger');

  // Test 3: gpt_o1 (pierce+2, crit+0.10, crit lightning) & gpt_dragon (hurt wave)
  const gO1 = createGame({ heroId: 'gpt', heroPerk: 'gpt_o1', seed: 14003 });
  const pO1 = gO1.state.player;
  if (pO1.pierce !== HEROES.gpt.stats.pierce + 2) fail(`v14 gpt_o1 pierce mismatch: ${pO1.pierce}`);
  pO1.critChance = 1.0;
  const eO1 = { id: 70001, type: 'tank', x: pO1.x + 30, y: pO1.y, r: 22, hp: 500, maxHp: 500, shieldHp: 0, speed: 0, dmg: 0, xp: 1, color: '#fff', kx: 0, ky: 0, rot: 0, cd: 9, flash: 0, orbCd: 0, aegisTick: 0, aegisHitCd: 0, cvx: 0, cvy: 0, dead: false };
  const eO2 = { id: 70002, type: 'grunt', x: pO1.x + 80, y: pO1.y, r: 12, hp: 500, maxHp: 500, shieldHp: 0, speed: 0, dmg: 0, xp: 1, color: '#fff', kx: 0, ky: 0, rot: 0, cd: 9, flash: 0, orbCd: 0, aegisTick: 0, aegisHitCd: 0, cvx: 0, cvy: 0, dead: false };
  gO1.state.enemies.push(eO1, eO2);
  gO1.state.bullets.push({ x: eO1.x, y: eO1.y, vx: 100, vy: 0, life: 1, pierce: 0, homing: 0, dmgMult: 1, splashR: 0, shape: 'code', color: '#fff', ownerIdx: 0, hit: [] });
  gO1.update(DT, {});
  if (gO1.state.bolts.length === 0) fail('v14 gpt_o1 crit lightning did not trigger');

  const gDr = createGame({ heroId: 'gpt', heroPerk: 'gpt_dragon', seed: 14004 });
  const pDr = gDr.state.player;
  if (pDr.maxHp !== HEROES.gpt.stats.hp + 40 || pDr.maxShield !== Math.round(HEROES.gpt.stats.hp * 0.42) + 45) fail('v14 gpt_dragon stats failed');
  gDr.state.enemies.push({ id: 70003, type: 'tank', x: pDr.x, y: pDr.y, r: 25, hp: 500, maxHp: 500, shieldHp: 0, speed: 0, dmg: 10, xp: 1, color: '#fff', kx: 0, ky: 0, rot: 0, cd: 9, flash: 0, orbCd: 0, aegisTick: 0, aegisHitCd: 0, cvx: 0, cvy: 0, dead: false });
  pDr.shield = 0; pDr.iframes = 0;
  gDr.update(DT, {});
  if (!gDr.state.novas.some(n => n.maxR === 190 && n.src === 'aegis')) fail('v14 gpt_dragon hurt wave failed');

  // Test 4: deepseek ds_r1 (orbit+1, chain+2, chain frost) & ds_open (drone+1, summon +35%)
  const gR1 = createGame({ heroId: 'deepseek', heroPerk: 'ds_r1', seed: 14005 });
  if (gR1.state.player.orbitCount < 2 || gR1.state.player.chain < 3) fail('v14 ds_r1 base bonuses failed');
  const gOp = createGame({ heroId: 'deepseek', heroPerk: 'ds_open', seed: 14006 });
  if (gOp.state.player.droneCount < 1 || !(gOp.state.player.xpGainMult > HEROES.deepseek.stats.xpGainMult)) fail('v14 ds_open failed');

  // Test 5: claude_artifact (4-shot double petal + splash) & claude_const (shield + aegis reflect+4)
  const gCA = createGame({ heroId: 'claude', heroPerk: 'claude_artifact', seed: 14007 });
  const pCA = gCA.state.player;
  pCA.shotCount = 3; pCA.fireCd = 0;
  gCA.state.enemies.push({ id: 70004, type: 'grunt', x: pCA.x + 120, y: pCA.y, r: 12, hp: 500, maxHp: 500, shieldHp: 0, speed: 0, dmg: 0, xp: 1, color: '#fff', kx: 0, ky: 0, rot: 0, cd: 9, flash: 0, orbCd: 0, aegisTick: 0, aegisHitCd: 0, cvx: 0, cvy: 0, dead: false });
  gCA.update(DT, {});
  if (gCA.state.bullets.length < HEROES.claude.stats.multishot + 2) fail(`v14 claude_artifact expected +2 petals got bullets=${gCA.state.bullets.length}`);

  const gCC = createGame({ heroId: 'claude', heroPerk: 'claude_const', seed: 14008 });
  const pCC = gCC.state.player;
  if (pCC.maxShield !== HEROES.claude.stats.baseShield + 55) fail('v14 claude_const shield mismatch');
  gCC.update(DT, { shield: true });
  if (pCC.aegisReflectLeft < 8) fail(`v14 claude_const reflectLeft=${pCC.aegisReflectLeft}`);

  // Test 6: Style Rank Fever & Tactical Bounty Lifecycle + Save/Snapshot persistence
  if (getStyleRank(0) !== 'D' || getStyleRank(100) !== 'S' || getStyleRank(250) !== 'SSS') fail('v14 getStyleRank thresholds wrong');
  const gB = createGame({ heroId: 'gemini', heroPerk: 'gemini_flash', seed: 14009 });
  const SB = gB.state;
  SB.combo = 260; SB.comboTimer = 5;
  SB.bountyTimer = 0.01;
  gB.update(DT, {});
  if (SB.styleRank !== 'SSS' || !SB.bounty) fail(`v14 rank/bounty start failed: rank=${SB.styleRank} bounty=${!!SB.bounty}`);
  // Force completion of kill_rush bounty
  SB.kills += SB.bounty.need + 2;
  const tokBefore = calcTokens(SB);
  gB.update(DT, {});
  if (SB.bountiesDone < 1 || SB.bounty !== null) fail(`v14 bounty done failed: done=${SB.bountiesDone}`);
  const tokAfter = calcTokens(SB);
  if (!(tokAfter > tokBefore)) fail(`v14 calcTokens bounty bonus missing: ${tokBefore} -> ${tokAfter}`);

  // Persistence check: heroPerk, styleRank, bountiesDone, active bounty (untouchable)
  SB.gems.length = 0;
  SB.xp = 0;
  while (SB.phase === 'levelup') autoChoose(gB, 0);
  SB.phase = 'play';
  SB.bounty = null;
  SB.bountyTimer = 0.01;
  gB.update(DT, {});
  const sv14 = JSON.parse(JSON.stringify(gB.exportSave()));
  const gB2 = createGame({ saveData: sv14 });
  if (gB2.state.player.heroPerk !== 'gemini_flash' || gB2.state.bountiesDone < 1 || gB2.state.styleRank !== 'SSS' || !gB2.state.bounty) {
    fail('v14 save/restore lost perk/bounty/rank');
  }
  const snap14 = serializeSnapshot(SB);
  const gB3 = createGame({ seed: 1 });
  applySnapshot(gB3.state, snap14);
  if (gB3.state.player.heroPerk !== 'gemini_flash' || gB3.state.styleRank !== 'SSS' || gB3.state.bountiesDone < 1 || !gB3.state.bounty) {
    fail('v14 snapshot lost perk/bounty/rank');
  }
  // Verify untouchable bounty fails cleanly on real HP damage to P
  while (SB.phase === 'levelup') autoChoose(gB, 0);
  if (SB.bounty && SB.bounty.kind === 'untouchable') {
    SB.player.shield = 0; SB.player.maxShield = 0; SB.player.iframes = 0; SB.player.aegisLevel = 0; SB.player.aegisPlates.length = 0;
    SB.ebullets.push({ x: SB.player.x, y: SB.player.y, vx: 0, vy: 0, r: 8, dmg: 18, life: 1 });
    gB.update(DT, {});
    if (SB.bounty !== null) fail('v14 untouchable did not fail on real HP loss');
  }

  const err14 = checkInvariants(SB, 'v14_perks_bounty_rank');
  if (err14) fail(err14);
  console.log(`v14_perks_bounty_rank ok: rank=${SB.styleRank} bountiesDone=${SB.bountiesDone} achs=${ACHIEVEMENTS.length} shop=${META_SHOP.length}`);
}

// 22) V15: 6 Relics, Deterministic Daily Challenge + Mutators, KillCounts & 14 Achievements
{
  if (RELICS.length !== 7 || ACHIEVEMENTS.length < 14 || Object.keys(DAILY_MUTATORS).length !== 5) {
    fail(`v15 catalog count mismatch: relics=${RELICS.length} achs=${ACHIEVEMENTS.length} muts=${Object.keys(DAILY_MUTATORS).length}`);
  }

  // Test Relic 1: relic_vampire_chip (HP -15% + kill heal/shield)
  const gVc = createGame({ heroId: 'gemini', relicId: 'relic_vampire_chip', seed: 15001 });
  if (gVc.state.player.maxHp !== Math.round(HEROES.gemini.stats.hp * 0.85)) fail('v15 vampire_chip maxHp failed');

  // Test Relic 2: relic_overclock_core (rerolls+2, 12s overdrive, Lv%5 overdrive)
  const gOc = createGame({ heroId: 'gemini', relicId: 'relic_overclock_core', seed: 15002 });
  if (gOc.state.player.rerolls !== 4 || gOc.state.player.overdrive < 11) fail('v15 overclock_core init failed');
  gOc.state.level = 4; gOc.state.player.overdrive = 0;
  gOc.state.xp = gOc.state.xpNext;
  gOc.update(DT, {});
  if (gOc.state.level !== 5 || gOc.state.player.overdrive < 3.5) fail(`v15 overclock_core Lv5 overdrive failed: lv=${gOc.state.level} od=${gOc.state.player.overdrive}`);

  // Test Relic 3: relic_glass_prism (pierce+1, multishot+1, dmg*1.22, dmgTaken*1.25)
  const gGp = createGame({ heroId: 'gemini', relicId: 'relic_glass_prism', seed: 15003 });
  if (gGp.state.player.pierce !== HEROES.gemini.stats.pierce + 1 || gGp.state.player.multishot !== HEROES.gemini.stats.multishot + 1) {
    fail('v15 glass_prism pierce/multishot failed');
  }

  // Test Relic 4: relic_greed_ledger (XP+22%, Token+25%)
  const gGl0 = createGame({ heroId: 'gemini', relicId: 'none', seed: 15004 });
  const gGl1 = createGame({ heroId: 'gemini', relicId: 'relic_greed_ledger', seed: 15004 });
  gGl0.state.kills = gGl1.state.kills = 200; gGl0.state.time = gGl1.state.time = 100;
  if (!(gGl1.state.player.xpGainMult > gGl0.state.player.xpGainMult) || !(calcTokens(gGl1.state) > calcTokens(gGl0.state))) {
    fail('v15 greed_ledger bonus failed');
  }

  // Test Relic 5: relic_time_anchor (triggers 2.4s timeSlowTimer, clears 160px ebullets, 16s cd)
  const gTa = createGame({ heroId: 'gemini', relicId: 'relic_time_anchor', seed: 15005 });
  const pTa = gTa.state.player;
  pTa.shield = 0; pTa.maxShield = 0; pTa.iframes = 0; pTa.aegisLevel = 0;
  gTa.state.ebullets.push(
    { x: pTa.x, y: pTa.y, vx: 0, vy: 0, r: 8, dmg: 15, life: 2 },
    { x: pTa.x + 90, y: pTa.y, vx: 10, vy: 0, r: 6, dmg: 10, life: 2 },
    { x: pTa.x + 300, y: pTa.y, vx: 10, vy: 0, r: 6, dmg: 10, life: 2 }
  );
  gTa.update(DT, {});
  if (!(gTa.state.timeSlowTimer > 2.0) || pTa.timeAnchorCd <= 14 || gTa.state.ebullets.length !== 1) {
    fail(`v15 time_anchor failed: tsl=${gTa.state.timeSlowTimer} cd=${pTa.timeAnchorCd} eb=${gTa.state.ebullets.length}`);
  }

  // Test Relic 6: relic_mecha_blueprint (turret+1, bomber+1)
  const gMb = createGame({ heroId: 'gemini', relicId: 'relic_mecha_blueprint', seed: 15006 });
  if (gMb.state.player.turretLevel < 1 || gMb.state.player.bomberLevel < 1) fail('v15 mecha_blueprint failed');

  // Test Deterministic Daily Challenge + Ach Daily/Relic + KillCounts + Save/Snapshot round-trip
  const dcA = getDailyChallenge('2026-12-15');
  const dcB = getDailyChallenge('2026-12-15');
  if (JSON.stringify(dcA) !== JSON.stringify(dcB) || !DAILY_MUTATORS[dcA.mutatorId] || dcA.relicId === 'none') {
    fail('v15 getDailyChallenge determinism or payload invalid');
  }
  const gDy = createGame({
    seed: dcA.seed, heroId: dcA.heroId, heroPerk: dcA.heroPerk, relicId: dcA.relicId,
    gameMode: dcA.gameMode, difficulty: dcA.difficulty, enemySkills: dcA.enemySkills,
    dailyChallenge: { date: dcA.date, mutatorId: dcA.mutatorId },
  });
  const SDy = gDy.state;
  SDy.time = 95; SDy.bossesKilled = 1; SDy.kills = 300;
  SDy.enemies.push({ id: 80001, type: 'tank', x: SDy.player.x + 20, y: SDy.player.y, r: 20, hp: 1, maxHp: 50, shieldHp: 0, speed: 0, dmg: 0, xp: 1, color: '#fff', kx: 0, ky: 0, rot: 0, cd: 9, flash: 0, orbCd: 0, aegisTick: 0, aegisHitCd: 0, cvx: 0, cvy: 0, dead: false });
  SDy.bullets.push({ x: SDy.player.x + 20, y: SDy.player.y, vx: 100, vy: 0, life: 1, pierce: 0, homing: 0, dmgMult: 2, splashR: 0, shape: 'star', color: '#fff', ownerIdx: 0, hit: [] });
  gDy.update(DT, {});
  if ((SDy.killCounts.tank || 0) < 1) fail('v15 killCounts did not track tank kill');
  if (!SDy.newAchievements.some(a => a.id === 'ach_daily') || !SDy.newAchievements.some(a => a.id === 'ach_relic_win')) {
    fail('v15 ach_daily / ach_relic_win did not unlock');
  }

  // Round-trip save & snapshot
  SDy.timeSlowTimer = 1.7;
  const sv15 = JSON.parse(JSON.stringify(gDy.exportSave()));
  const gDy2 = createGame({ saveData: sv15 });
  if (gDy2.state.relicId !== dcA.relicId || !gDy2.state.dailyChallenge || Math.abs(gDy2.state.timeSlowTimer - 1.7) > 0.05 || (gDy2.state.killCounts.tank || 0) < 1) {
    fail('v15 save/restore lost relic/daily/timeSlow/killCounts');
  }
  const snap15 = serializeSnapshot(SDy);
  const gDy3 = createGame({ seed: 1 });
  applySnapshot(gDy3.state, snap15);
  if (gDy3.state.relicId !== dcA.relicId || !gDy3.state.dailyChallenge || Math.abs(gDy3.state.timeSlowTimer - 1.7) > 0.05) {
    fail('v15 snapshot lost relic/daily/timeSlow');
  }

  const err15 = checkInvariants(SDy, 'v15_relics_daily_biomes');
  if (err15) fail(err15);
  console.log(`v15_relics_daily_biomes ok: daily=${dcA.date}/${dcA.mutatorId} relic=${dcA.relicId} achs=${ACHIEVEMENTS.length}`);
}

// 23. V16 Cyber Field Merchant + 3 New Enemies + Boss Variant 4 + Mastery Lv.1-10 + DPS Tracker
{
  if (Object.keys(ENEMY_TYPES).length < 13) fail(`expected >= 13 ENEMY_TYPES, got ${Object.keys(ENEMY_TYPES).length}`);
  if (MERCHANT_ITEMS.length < 7) fail(`expected >= 7 MERCHANT_ITEMS, got ${MERCHANT_ITEMS.length}`);
  if (ACHIEVEMENTS.length < 16) fail(`expected >= 16 ACHIEVEMENTS, got ${ACHIEVEMENTS.length}`);
  if (MASTERY_TITLES.length !== 10) fail(`expected 10 MASTERY_TITLES, got ${MASTERY_TITLES.length}`);
  if (getMasteryLevel(0).level !== 1 || getMasteryLevel(26000).level !== 10) fail('getMasteryLevel bounds mismatch');

  // Mastery Lv.10 scaling check
  const gLv1 = createGame({ heroId: 'gemini', difficulty: 'normal', gameMode: 'classic', masteryLv: 1, seed: 1601 });
  const gLv10 = createGame({ heroId: 'gemini', difficulty: 'normal', gameMode: 'classic', masteryLv: 10, seed: 1601 });
  const p1 = gLv1.state.players[0];
  const p10 = gLv10.state.players[0];
  if (p10.maxHp !== p1.maxHp + 36) fail(`masteryLv 10 maxHp mismatch: lv1=${p1.maxHp} lv10=${p10.maxHp}`);
  if (Math.abs(p10.dmg / p1.dmg - 1.18) > 0.02) fail(`masteryLv 10 dmg scale mismatch: lv1=${p1.dmg} lv10=${p10.dmg}`);

  // Merchant spawn & 3 purchases -> ach_merchant
  const gM = createGame({ heroId: 'claude', difficulty: 'normal', gameMode: 'classic', seed: 1602 });
  const SM = gM.state;
  const pM = SM.players[0];
  pM.hp = Math.max(10, pM.maxHp - 40);
  SM.credits = 500;
  SM.merchantTimer = 0.01;
  gM.update(DT, {});
  if (!SM.merchant || !Array.isArray(SM.merchant.items) || SM.merchant.items.length < 4) {
    fail('merchant failed to spawn with >= 4 items');
  } else {
    SM.merchant.items[0] = { id: 'merc_heal', name: 'A', icon: '💉', cost: 45, desc: 'a', bought: false };
    SM.merchant.items[1] = { id: 'merc_reroll_pack', name: 'B', icon: '🎲', cost: 55, desc: 'b', bought: false };
    SM.merchant.items[2] = { id: 'merc_curse_power', name: 'C', icon: '☠', cost: 90, desc: 'c', bought: false };
    const r0 = gM.buyMerchant(0, 0);
    const r1 = gM.buyMerchant(1, 0);
    const r2 = gM.buyMerchant(2, 0);
    if (!r0 || !r1 || !r2) fail(`buyMerchant failed: ${JSON.stringify([r0, r1, r2])}`);
    if (SM.credits !== 500 - 45 - 55 - 90) fail(`credits deduction mismatch: ${SM.credits}`);
    if (SM.merchantBuys !== 3) fail(`merchantBuys expected 3, got ${SM.merchantBuys}`);
    if (!SM.newAchievements.some(a => a.id === 'ach_merchant')) fail('ach_merchant did not unlock after 3 buys');
  }

  // Sniper / Healer / Leech / Boss Variant 4 / DPS >= 1500 -> ach_dps_10k
  const gE = createGame({ heroId: 'gpt', difficulty: 'normal', gameMode: 'classic', seed: 1603 });
  const SE = gE.state;
  const pE = SE.players[0];
  pE.x = 0; pE.y = 0; pE.hp = pE.maxHp = 9999; pE.shield = pE.maxShield = 200;
  SE.bossCount = 3;
  SE.bossTimer = 0.01;
  gE.update(DT, {});
  const boss4 = SE.enemies.find((e) => e.boss && e.bossVariant === 4);
  if (!boss4) fail('bossVariant === 4 did not spawn when S.bossCount === 3');

  // Inject sniper, healer, leech & injured tank to test AI and DPS sparkline
  const injured = SE.enemies.find((e) => !e.boss) || boss4;
  injured.hp = Math.max(10, injured.maxHp * 0.4);
  const baseEn = { shieldHp: 0, maxShieldHp: 0, vx: 0, vy: 0, kx: 0, ky: 0, rot: 0, flash: 0, orbCd: 0, aegisTick: 0, aegisHitCd: 0, cvx: 0, cvy: 0, frostTimer: 0, poisonTimer: 0, poisonDmg: 0, poisonTick: 0, skills: [], skillCd: 9, dead: false };
  SE.enemies.push(
    { ...baseEn, id: 90001, type: 'sniper', x: 260, y: 0, r: 15, hp: 100, maxHp: 100, speed: 60, dmg: 12, xp: 3, color: '#ff2a55', sniper: true, aimWarmup: 0.9, aimAngle: Math.PI, cd: 0.05 },
    { ...baseEn, id: 90002, type: 'healer', x: injured.x + 40, y: injured.y, r: 16, hp: 120, maxHp: 120, speed: 55, dmg: 8, xp: 3, color: '#22ffaa', healer: true, healCd: 0.02, cd: 9 },
    { ...baseEn, id: 90003, type: 'leech', x: 35, y: 0, r: 13, hp: 90, maxHp: 90, speed: 95, dmg: 10, xp: 2, color: '#d946ef', leech: true, leechCd: 0, cd: 9 },
    { ...baseEn, id: 90004, type: 'tank', x: 35, y: 0, r: 25, hp: 2200, maxHp: 2200, speed: 0, dmg: 0, xp: 10, color: '#fff', cd: 9 }
  );
  // Step sniper/healer/leech + hit tank for 2200 damage + flush 1.0s DPS bucket + trigger kill check
  SE.bullets.push({ x: 35, y: 0, vx: 10, vy: 0, life: 1, pierce: 0, homing: 0, dmgMult: 1, splashR: 0, shape: 'star', color: '#fff', ownerIdx: 0, hit: [] });
  pE.dmg = 2200;
  for (let i = 0; i < 65; i++) {
    if (SE.phase === 'levelup') { autoChoose(gE); continue; }
    gE.update(DT, {});
  }
  // Ensure one more kill check after peakDps >= 1500 flushes
  SE.enemies.push({ ...baseEn, id: 90005, type: 'grunt', x: 35, y: 0, r: 14, hp: 1, maxHp: 10, speed: 0, dmg: 0, xp: 1, color: '#fff', cd: 9 });
  SE.bullets.push({ x: 35, y: 0, vx: 10, vy: 0, life: 1, pierce: 0, homing: 0, dmgMult: 1, splashR: 0, shape: 'star', color: '#fff', ownerIdx: 0, hit: [] });
  gE.update(DT, {});
  if (!SE.dpsHistory.length || SE.peakDps < 1500) fail(`expected peakDps >= 1500 and non-empty dpsHistory, got peakDps=${SE.peakDps} len=${SE.dpsHistory.length}`);
  if (!SE.newAchievements.some(a => a.id === 'ach_dps_10k')) fail('ach_dps_10k did not unlock with peakDps >= 1500');

  // Snapshot round-trip for V16 fields (cr, mer, dps, pdps, aimWarmup, aimAngle)
  const snap16 = serializeSnapshot(SM);
  const gM2 = createGame({ heroId: 'claude', difficulty: 'normal', gameMode: 'classic', seed: 1602 });
  applySnapshot(gM2.state, snap16);
  if (gM2.state.credits !== SM.credits) fail(`snapshot credits mismatch: ${gM2.state.credits} vs ${SM.credits}`);
  if (!gM2.state.merchant || gM2.state.merchant.items.length < 4) fail('snapshot merchant missing');

  const err16 = checkInvariants(SE, 'v16_merchant_enemies_mastery_dps');
  if (err16) fail(err16);
  console.log(`v16_merchant_enemies_mastery_dps ok: boss4=${!!boss4} peakDps=${SE.peakDps} credits=${SM.credits}`);
}

// 24. V17 Stability (ds_open crash fix, early death, ARENA_R clamp), Exponential Endgame, Decelerating XP & Nasty Mechanics
{
  if (ARENA_R !== 2600) fail(`expected ARENA_R === 2600, got ${ARENA_R}`);
  if (ENEMY_SKILLS.length !== 9) fail(`expected 9 ENEMY_SKILLS, got ${ENEMY_SKILLS.length}`);
  if (ACHIEVEMENTS.length < 18) fail(`expected >= 18 ACHIEVEMENTS, got ${ACHIEVEMENTS.length}`);
  const st5 = STAGES.find(s => s.stage === 5);
  if (!st5 || st5.hpMult < 15 || st5.dmgMult < 3) fail(`V17 exponential stage 5 scaling too low: ${JSON.stringify(st5)}`);

  // 24a. DeepSeek ds_open perk + chainLightning must never throw
  const gDsOpen = createGame({ heroId: 'deepseek', heroPerk: 'ds_open', seed: 1701 });
  const SDs = gDsOpen.state;
  SDs.enemies.push(
    { shieldHp: 0, maxShieldHp: 0, id: 70001, type: 'grunt', x: 60, y: 0, r: 12, hp: 500, maxHp: 500, speed: 0, dmg: 0, xp: 1, color: '#fff', kx: 0, ky: 0, rot: 0, cd: 9, flash: 0, orbCd: 0, aegisTick: 0, aegisHitCd: 0, frostTimer: 0, poisonTimer: 0, poisonDmg: 0, poisonTick: 0, skills: [], skillCd: 9, dead: false },
    { shieldHp: 0, maxShieldHp: 0, id: 70002, type: 'grunt', x: 110, y: 0, r: 12, hp: 500, maxHp: 500, speed: 0, dmg: 0, xp: 1, color: '#fff', kx: 0, ky: 0, rot: 0, cd: 9, flash: 0, orbCd: 0, aegisTick: 0, aegisHitCd: 0, frostTimer: 0, poisonTimer: 0, poisonDmg: 0, poisonTick: 0, skills: [], skillCd: 9, dead: false }
  );
  SDs.player.chain = 3;
  for (let i = 0; i < 45; i++) gDsOpen.update(DT, {});

  // 24b. Early death at t < 0.5s
  const gEarly = createGame({ heroId: 'gemini', difficulty: 'nightmare', gameMode: 'glass', seed: 1702 });
  const pEar = gEarly.state.player;
  pEar.shield = 0; pEar.maxShield = 0; pEar.hp = 5; pEar.iframes = 0;
  gEarly.state.ebullets.push({ x: pEar.x, y: pEar.y, vx: 0, vy: 0, r: 10, dmg: 50, life: 2 });
  gEarly.update(DT, {});
  if (gEarly.state.phase !== 'dead' || !gEarly.state.events.some(e => e.type === 'dead')) fail('early death failed to enter dead phase and emit dead event');
  if (!Number.isFinite(calcTokens(gEarly.state))) fail('early death calcTokens non-finite');

  // 24c. ARENA_R boundary clamp + rootTimer + silenceTimer
  const gBnd = createGame({ heroId: 'claude', seed: 1703 });
  const PB = gBnd.state.player;
  PB.x = 4200; PB.y = 4200;
  gBnd.update(DT, {});
  if (Math.hypot(PB.x, PB.y) > ARENA_R) fail(`ARENA_R clamp failed: (${PB.x}, ${PB.y})`);
  PB.x = 0; PB.y = 0; PB.rootTimer = 1.5; PB.silenceTimer = 1.5; PB.dashCd = 0; PB.aegisCd = 0; PB.ultCd = 0;
  gBnd.update(DT, { mx: 1, my: 0, dash: true, shield: true, ult: true });
  if (Math.abs(PB.x) > 1e-3 || PB.aegisTimer > 0 || PB.claudeDomainTimer > 0) fail(`rootTimer/silenceTimer did not block move/abilities: x=${PB.x} ae=${PB.aegisTimer}`);

  // 24d. Decelerating XP threshold ratio
  const gXp = createGame({ seed: 1704 });
  gXp.state.xp = 0;
  let lv10Next = 0, lv28Next = 0;
  for (let lv = 1; lv <= 28; lv++) {
    gXp.state.xp = gXp.state.xpNext + 1;
    gXp.update(DT, {});
    if (gXp.state.phase === 'levelup') gXp.choose(0);
    if (gXp.state.level === 10) lv10Next = gXp.state.xpNext;
    if (gXp.state.level === 28) lv28Next = gXp.state.xpNext;
  }
  if (!(lv28Next > lv10Next * 20)) fail(`decelerating XP threshold did not scale steeply enough: lv10=${lv10Next} lv28=${lv28Next}`);

  // 24e. Skill strip + rebuildPlayerFromUpgrades + ach_strip_survive
  const gSt = createGame({ heroId: 'gpt', seed: 1705 });
  const PSt = gSt.state.player;
  const dmgBefore = PSt.dmg;
  const dmgUp = UPGRADES.find(u => u.id === 'dmg');
  for (let k = 0; k < 4; k++) { dmgUp.apply(PSt); PSt.upgradeLevels.dmg = (PSt.upgradeLevels.dmg || 0) + 1; }
  const dmgBuffed = PSt.dmg;
  const stripped = gSt.stripSkill(0, true);
  if (!stripped || (PSt.upgradeLevels.dmg || 0) !== 0 || Math.abs(PSt.dmg - dmgBefore) > 0.5) {
    fail(`stripSkill(fullWipe) failed to revert dmg: before=${dmgBefore} buffed=${dmgBuffed} after=${PSt.dmg} lv=${PSt.upgradeLevels.dmg}`);
  }
  if (gSt.state.skillsStripped !== 1) fail(`skillsStripped expected 1, got ${gSt.state.skillsStripped}`);
  gSt.state.enemies.push({ shieldHp: 0, maxShieldHp: 0, id: 70009, type: 'boss', boss: true, bossVariant: 1, x: PSt.x + 20, y: PSt.y, r: 40, hp: 1, maxHp: 100, speed: 0, dmg: 0, xp: 1, color: '#fff', kx: 0, ky: 0, rot: 0, cd: 9, flash: 0, orbCd: 0, aegisTick: 0, aegisHitCd: 0, frostTimer: 0, poisonTimer: 0, poisonDmg: 0, poisonTick: 0, skills: [], skillCd: 9, dead: false });
  gSt.state.bullets.push({ x: PSt.x + 20, y: PSt.y, vx: 10, vy: 0, life: 1, pierce: 0, homing: 0, dmgMult: 2, splashR: 0, shape: 'star', color: '#fff', ownerIdx: 0, hit: [] });
  gSt.update(DT, {});
  if (!gSt.state.newAchievements.some(a => a.id === 'ach_strip_survive')) fail('ach_strip_survive did not unlock');

  // 24f. Cyber Cage trap + shatter + ach_cage_break + Mirror Reflect + save/snapshot
  const gCg = createGame({ heroId: 'gemini', seed: 1706 });
  const PCg = gCg.state.player;
  for (let c = 0; c < 3; c++) {
    const cg = gCg.spawnCage(PCg.x, PCg.y, 100, 3.0, 500, '#e879f9');
    for (let i = 0; i < 24; i++) {
      if (gCg.state.phase === 'levelup') gCg.choose(0);
      else gCg.update(DT, {});
    }
    for (let i = 0; i < 30; i++) {
      if (gCg.state.phase === 'levelup') gCg.choose(0);
      else gCg.update(DT, { mx: 1, my: 0 });
    }
    if (Math.hypot(PCg.x - cg.x, PCg.y - cg.y) > 102) fail(`cage failed to contain player: d=${Math.hypot(PCg.x - cg.x, PCg.y - cg.y)}`);
    cg.hp = 10;
    gCg.state.bullets.push({ x: cg.x + cg.r, y: cg.y, vx: 10, vy: 0, life: 1, pierce: 0, homing: 0, dmgMult: 5, splashR: 0, shape: 'star', color: '#fff', ownerIdx: 0, hit: [] });
    gCg.update(DT, {});
  }
  if (gCg.state.cagesSurvived < 3 || !gCg.state.newAchievements.some(a => a.id === 'ach_cage_break')) {
    fail(`ach_cage_break failed: survived=${gCg.state.cagesSurvived}`);
  }
  // Reflector enemy bounces ebullet back
  gCg.state.ebullets.length = 0;
  PCg.aegisTimer = 0; PCg.aegisPlates.length = 0; PCg.orbitCount = 0; PCg.blades.length = 0;
  gCg.state.enemies.push({ shieldHp: 0, maxShieldHp: 0, id: 70011, type: 'tank', x: PCg.x + 80, y: PCg.y, r: 22, hp: 5000, maxHp: 5000, speed: 0, dmg: 0, xp: 1, color: '#fff', kx: 0, ky: 0, rot: 0, cd: 9, flash: 0, orbCd: 0, aegisTick: 0, aegisHitCd: 0, frostTimer: 0, poisonTimer: 0, poisonDmg: 0, poisonTick: 0, skills: ['reflector'], reflectTimer: 2.0, _refShotCd: 0, skillCd: 9, dead: false });
  gCg.state.bullets.push({ x: PCg.x + 80, y: PCg.y, vx: 100, vy: 0, life: 1, pierce: 0, homing: 0, dmgMult: 1, splashR: 0, shape: 'star', color: '#fff', ownerIdx: 0, hit: [] });
  gCg.update(DT, {});
  if (!gCg.state.ebullets.some(eb => eb.color === '#fde047')) fail('reflector enemy did not bounce ebullet back');

  // Snapshot round-trip for V17 fields
  gCg.spawnCage(120, 80, 108, 4.0, 220, '#e879f9');
  PCg.rootTimer = 1.1; PCg.silenceTimer = 1.4;
  const snap17 = serializeSnapshot(gCg.state);
  const gCg2 = createGame({ heroId: 'gemini', seed: 1706 });
  applySnapshot(gCg2.state, snap17);
  if (gCg2.state.cagesSurvived !== gCg.state.cagesSurvived || !gCg2.state.cages.length || Math.abs(gCg2.state.player.rootTimer - 1.1) > 0.2) {
    fail('v17 snapshot lost cages/cagesSurvived/rootTimer');
  }

  const err17 = checkInvariants(gCg.state, 'v17_stability_exponential_nasty_mechanics');
  if (err17) fail(err17);
  console.log(`v17_stability_exponential_nasty_mechanics ok: achs=${ACHIEVEMENTS.length} skills=${ENEMY_SKILLS.length} lv10=${lv10Next} lv28=${lv28Next} cages=${gCg.state.cagesSurvived}`);
}

// 25. V18: Phase Clone + Void Blade + Overcharge Orb + Protocol Firewall + Sandbox Mode + 6 Weapon Skins + Emotes
{
  if (!Array.isArray(WEAPON_SKINS) || WEAPON_SKINS.length !== 6) fail(`expected 6 WEAPON_SKINS, got ${WEAPON_SKINS && WEAPON_SKINS.length}`);
  if (EVOLUTIONS.length < 15) fail(`expected >= 15 EVOLUTIONS, got ${EVOLUTIONS.length}`);
  if (ACHIEVEMENTS.length < 20) fail(`expected >= 20 ACHIEVEMENTS, got ${ACHIEVEMENTS.length}`);
  if (Object.keys(GAME_MODES).length < 8 || !GAME_MODES.sandbox) fail('GAME_MODES.sandbox or 8 modes missing');
  if (Object.keys(ENEMY_TYPES).length !== 14 || !ENEMY_TYPES.dummy) fail('ENEMY_TYPES.dummy or 14 enemy types missing');

  // 25a. Sandbox gating & calcTokens === 0 & achievements suppressed
  const gNonSb = createGame({ heroId: 'gemini', gameMode: 'normal', seed: 1801 });
  if (gNonSb.sandboxAction('dummy') !== false) fail('sandboxAction worked outside sandbox mode');

  const gSb = createGame({ heroId: 'gemini', gameMode: 'sandbox', seed: 1802 });
  if (calcTokens(gSb.state) !== 0) fail('sandbox mode should yield 0 tokens');
  gSb.sandboxAction('dummy');
  const dummyE = gSb.state.enemies.find(e => e.type === 'dummy');
  if (!dummyE || !dummyE.dummy) fail('sandbox dummy not spawned');
  gSb.sandboxAction('maxbuild');
  const unlockedEvos = EVOLUTIONS.filter(ev => (gSb.state.player.upgradeLevels[ev.id] || 0) > 0).length;
  if (unlockedEvos < 15) fail(`sandbox maxbuild unlocked ${unlockedEvos}/${EVOLUTIONS.length} evolutions`);

  // Step sandbox to test immortal dummy & DPS & no achievements unlocked in sandbox
  for (let i = 0; i < 90; i++) gSb.update(DT, { mx: 0, my: 0 });
  if (dummyE.hp !== dummyE.maxHp || dummyE.dead) fail(`dummy lost HP or died: ${dummyE.hp}/${dummyE.maxHp}`);
  if (gSb.state.newAchievements.length !== 0) fail('sandbox unlocked ranked achievements');

  // Other sandbox actions
  const vSeen = new Set();
  for (let i = 0; i < 4; i++) {
    gSb.sandboxAction('boss');
    if (gSb.state.boss) vSeen.add(gSb.state.boss.bossVariant);
  }
  if (vSeen.size !== 4) fail(`sandbox boss did not cycle 4 variants: ${[...vSeen]}`);
  gSb.sandboxAction('wave');
  if (gSb.state.enemies.length < 10) fail('sandbox wave did not spawn enemies');
  gSb.sandboxAction('merchant');
  if (!gSb.state.merchant) fail('sandbox merchant did not spawn');
  gSb.sandboxAction('cage');
  if (!gSb.state.cages.length) fail('sandbox cage did not spawn');
  gSb.sandboxAction('god');
  if (!gSb.state.player.godMode) fail('sandbox godMode toggle failed');
  const hpBeforeGod = gSb.state.player.hp;
  gSb.state.ebullets.push({ x: gSb.state.player.x, y: gSb.state.player.y, vx: 0, vy: 0, r: 10, dmg: 999, life: 1, color: '#ff006e' });
  gSb.update(DT, {});
  if (gSb.state.player.hp < hpBeforeGod) fail('godMode took HP damage');
  gSb.sandboxAction('clear');
  if (gSb.state.enemies.length !== 0 || gSb.state.cages.length !== 0) fail('sandbox clear did not clear arena');

  // 25b. Phase Clone + Void Blade + Overcharge Orb + Protocol Firewall in ranked run
  const g18 = createGame({ heroId: 'claude', gameMode: 'normal', difficulty: 'standard', seed: 1803 });
  const P18 = g18.state.player;
  const uClone = UPGRADES.find(u => u.id === 'phase_clone');
  const uBlade = UPGRADES.find(u => u.id === 'void_blade');
  const uOrb = UPGRADES.find(u => u.id === 'overcharge_orb');
  const uFw = UPGRADES.find(u => u.id === 'protocol_firewall');
  const uMulti = UPGRADES.find(u => u.id === 'multi');
  const uCrit = UPGRADES.find(u => u.id === 'crit');
  for (let k = 0; k < 3; k++) { uClone.apply(P18); uBlade.apply(P18); uOrb.apply(P18); uFw.apply(P18); uMulti.apply(P18); uCrit.apply(P18); }
  P18.upgradeLevels.phase_clone = 3; P18.upgradeLevels.void_blade = 3; P18.upgradeLevels.overcharge_orb = 3; P18.upgradeLevels.protocol_firewall = 3;
  EVOLUTIONS.find(e => e.id === 'evo_phantom_army').apply(P18); P18.upgradeLevels.evo_phantom_army = 1;
  EVOLUTIONS.find(e => e.id === 'evo_void_reaper').apply(P18); P18.upgradeLevels.evo_void_reaper = 1;

  // Test protocol_firewall blocking stripSkill bullet, snare bullet, and negative trap
  P18.firewallCharges = 3; P18.iframes = 0; P18.aegisTimer = 0; P18.aegisPlates.length = 0;
  g18.state.ebullets.push({ x: P18.x, y: P18.y, vx: 0, vy: 0, r: 10, dmg: 12, life: 1, stripSkill: 'full', color: '#e879f9' });
  g18.update(DT, {});
  if (g18.state.skillsStripped !== 0 || g18.state.firewallBlocks < 1 || P18.firewallCharges !== 2) {
    fail(`firewall did not block stripSkill: blocks=${g18.state.firewallBlocks} charges=${P18.firewallCharges}`);
  }
  P18.iframes = 0;
  g18.state.ebullets.push({ x: P18.x, y: P18.y, vx: 0, vy: 0, r: 10, dmg: 12, life: 1, snare: 2.0, color: '#c084fc' });
  g18.update(DT, {});
  P18.iframes = 0;
  g18.state.gems.push({ x: P18.x, y: P18.y, v: 0, kind: 'reverse_trap', negative: true, t: 0, dead: false });
  g18.update(DT, {});
  if (g18.state.firewallBlocks < 3 || !g18.state.newAchievements.some(a => a.id === 'ach_firewall')) {
    fail(`ach_firewall failed: blocks=${g18.state.firewallBlocks}`);
  }

  // Test Void Blade slicing enemy bullets & Phantom Clone / Orb + ach_clone_army
  g18.state.enemies.push({ shieldHp: 60, maxShieldHp: 60, id: 80001, type: 'tank', x: P18.x + 120, y: P18.y, r: 22, hp: 500, maxHp: 500, speed: 0, dmg: 0, xp: 1, color: '#fff', kx: 0, ky: 0, rot: 0, cd: 9, flash: 0, orbCd: 0, aegisTick: 0, aegisHitCd: 0, frostTimer: 0, poisonTimer: 0, poisonDmg: 0, poisonTick: 0, skills: [], skillCd: 9, dead: false });
  g18.state.ebullets.push({ x: P18.x + 70, y: P18.y, vx: 0, vy: 0, r: 10, dmg: 10, life: 2, color: '#ff006e' });
  P18.fireCd = 0; P18.shotCount = 1; P18.cloneCd = 0.01; P18.plasmaCd = 0.01;
  P18.dashCd = 0;
  for (let i = 0; i < 60; i++) g18.update(DT, { dash: i % 18 === 0 });
  if (g18.state.clonesSpawned < 2 || g18.state.slashesFired < 1) {
    fail(`clones/slashes failed: clones=${g18.state.clonesSpawned} slashes=${g18.state.slashesFired}`);
  }
  for (let i = 0; i < 600; i++) {
    if (P18.dashCd <= 0) g18.update(DT, { dash: true });
    else g18.update(DT, {});
    if (g18.state.newAchievements.some(a => a.id === 'ach_clone_army')) break;
  }
  if (!g18.state.newAchievements.some(a => a.id === 'ach_clone_army')) {
    fail(`ach_clone_army did not unlock: clones=${g18.state.clonesSpawned} slashes=${g18.state.slashesFired}`);
  }

  // Test triggerEmote + exportSave/applySaveData + serializeSnapshot/applySnapshot round-trip
  g18.triggerEmote(0, '🔥 火力全开!');
  if (g18.state.emotes.length !== 1) fail('triggerEmote did not push emote');
  const snap18 = serializeSnapshot(g18.state);
  const g18b = createGame({ heroId: 'claude', seed: 1804 });
  applySnapshot(g18b.state, snap18);
  if (g18b.state.firewallBlocks !== g18.state.firewallBlocks || g18b.state.clonesSpawned !== g18.state.clonesSpawned || !g18b.state.emotes.length) {
    fail('v18 snapshot round-trip lost firewallBlocks/clonesSpawned/emotes');
  }
  const sav18 = g18.exportSave();
  const g18c = createGame({ heroId: 'claude', seed: 1805, saveData: sav18 });
  if (g18c.state.firewallBlocks !== g18.state.firewallBlocks || g18c.state.clonesSpawned !== g18.state.clonesSpawned) {
    fail('v18 exportSave/saveData round-trip lost counters');
  }

  const gXp18 = createGame({ heroId: 'gemini', difficulty: 'standard', seed: 1806 });
  for (let i = 0; i < 3600 && gXp18.state.phase !== 'dead'; i++) {
    if (gXp18.state.phase === 'levelup') { autoChoose(gXp18); continue; }
    gXp18.update(DT, autopilot(gXp18.state));
  }
  if (gXp18.state.level < 2 || gXp18.state.level > 6) fail(`60s standard opening lv out of range: ${gXp18.state.level}`);

  const gNm60 = createGame({ heroId: 'gemini', difficulty: 'nightmare', seed: 1807 });
  for (let i = 0; i < 3600 && gNm60.state.phase !== 'dead'; i++) {
    if (gNm60.state.phase === 'levelup') { autoChoose(gNm60); continue; }
    gNm60.update(DT, autopilot(gNm60.state));
  }
  if (gNm60.state.level > 7) fail(`60s nightmare opening lv too fast: ${gNm60.state.level}`);

  const gRatio = createGame({ heroId: 'gemini', seed: 1808 });
  let x10 = 0, x28 = 0;
  for (let lv = 1; lv <= 28; lv++) {
    gRatio.state.xp = gRatio.state.xpNext + 1;
    gRatio.update(DT, {});
    if (gRatio.state.phase === 'levelup') gRatio.choose(0);
    if (gRatio.state.level === 10) x10 = gRatio.state.xpNext;
    if (gRatio.state.level === 28) x28 = gRatio.state.xpNext;
  }
  if (!(x28 > x10 * 50)) fail(`steep XP deceleration failed: lv10=${x10} lv28=${x28}`);

  const err18 = checkInvariants(g18.state, 'v18_clones_slash_plasma_firewall_sandbox_skins');
  if (err18) fail(err18);
  console.log(`v18 ok: skins=${WEAPON_SKINS.length} evos=${EVOLUTIONS.length} achs=${ACHIEVEMENTS.length} blocks=${g18.state.firewallBlocks} clones=${g18.state.clonesSpawned} slashes=${g18.state.slashesFired} std60=Lv.${gXp18.state.level} nm60=Lv.${gNm60.state.level} lv10Xp=${x10} lv28Xp=${x28}`);
}

// 26. V19: Mob Cage Nerf & Early Rarity (Boss Unchanged), Map Jackpot Orb, & Dash/Evasion Growth + Cage-Breaker
{
  if (EVOLUTIONS.length !== 16) fail(`expected 16 EVOLUTIONS, got ${EVOLUTIONS.length}`);
  if (ACHIEVEMENTS.length < 21) fail(`expected >= 21 ACHIEVEMENTS, got ${ACHIEVEMENTS.length}`);
  if (!UPGRADES.some(u => u.id === 'phase_dash') || !UPGRADES.some(u => u.id === 'blink_counter')) {
    fail('phase_dash or blink_counter missing from UPGRADES');
  }

  // 26a. V20.1 cage probability drop & -1s control duration nerf (mob 2.6s cd>=15s cap 1, boss 4.4s cd>=9.5s)
  const gEarly = createGame({ heroId: 'gemini', difficulty: 'standard', seed: 1901 });
  for (let i = 0; i < 60 * 30; i++) {
    if (gEarly.state.phase === 'levelup') { autoChoose(gEarly); continue; }
    gEarly.update(DT, autopilot(gEarly.state));
  }
  const earlyJailer = gEarly.state.enemies.find(e => !e.boss && e.skills && e.skills.includes('jailer'));
  if (earlyJailer) fail('early standard (<120s) non-boss rolled jailer skill');

  // Late-game non-boss jailer roll rate must remain low
  const gLateMob = createGame({ heroId: 'gemini', difficulty: 'hard', seed: 1910 });
  let lateSkilled = 0, lateJailers = 0;
  for (let w = 0; w < 24; w++) {
    gLateMob.state.time = 300;
    gLateMob.state.enemies.length = 0;
    gLateMob.state.spawnAcc = 12;
    for (let f = 0; f < 25; f++) gLateMob.update(DT, {});
    for (const e of gLateMob.state.enemies) {
      if (!e.boss && e.skills && e.skills.length) {
        lateSkilled++;
        if (e.skills.includes('jailer')) lateJailers++;
      }
    }
  }
  if (lateSkilled >= 20 && lateJailers / lateSkilled > 0.12) {
    fail(`late non-boss jailer rate too high: ${lateJailers}/${lateSkilled}`);
  }

  const gMobCage = createGame({ heroId: 'gemini', difficulty: 'hard', seed: 1902 });
  const PMc = gMobCage.state.player;
  gMobCage.state.enemies.push({
    shieldHp: 0, maxShieldHp: 0, id: 90001, type: 'tank', elite: true,
    x: PMc.x + 120, y: PMc.y, r: 22, hp: 9000, maxHp: 9000, speed: 0, dmg: 0, xp: 1,
    color: '#fff', kx: 0, ky: 0, rot: 0, cd: 9, flash: 0, orbCd: 0, aegisTick: 0, aegisHitCd: 0,
    frostTimer: 0, poisonTimer: 0, poisonDmg: 0, poisonTick: 0,
    skills: ['jailer'], skillCd: 0.01, dead: false,
  });
  gMobCage.state.enemies.push({
    shieldHp: 0, maxShieldHp: 0, id: 90002, type: 'tank', elite: true,
    x: PMc.x - 120, y: PMc.y, r: 22, hp: 9000, maxHp: 9000, speed: 0, dmg: 0, xp: 1,
    color: '#fff', kx: 0, ky: 0, rot: 0, cd: 9, flash: 0, orbCd: 0, aegisTick: 0, aegisHitCd: 0,
    frostTimer: 0, poisonTimer: 0, poisonDmg: 0, poisonTick: 0,
    skills: ['jailer'], skillCd: 0.02, dead: false,
  });
  gMobCage.update(DT, {});
  gMobCage.update(DT, {});
  const mobCg = gMobCage.state.cages[0];
  const mobE = gMobCage.state.enemies.find(e => e.id === 90001);
  if (!mobCg || Math.abs(mobCg.maxTimer - 2.6) > 0.05) fail(`mob cage maxTimer=${mobCg && mobCg.maxTimer} != 2.6`);
  if (gMobCage.state.cages.length !== 1) fail(`mob cage simultaneous cap expected 1, got ${gMobCage.state.cages.length}`);
  if (!mobE || mobE.skillCd < 14.5) fail(`mob jailer cooldown too fast: ${mobE && mobE.skillCd}`);
  if ((gMobCage.state.mobCageCd || 0) < 11.5) fail(`global mobCageCd not set: ${gMobCage.state.mobCageCd}`);

  // Clearing active mob cage still blocks consecutive mob cage while mobCageCd > 0
  gMobCage.state.cages.length = 0;
  const mobE2 = gMobCage.state.enemies.find(e => e.id === 90002);
  mobE2.skillCd = 0.01;
  gMobCage.update(DT, {});
  if (gMobCage.state.cages.length !== 0) fail('consecutive mob cage spawned while global mobCageCd active');

  // With 1 Boss cage active and mobCageCd=0, mob can add 1 cage (total 2); with 2 Boss cages, mob cannot add a 3rd
  gMobCage.state.mobCageCd = 0;
  gMobCage.spawnCage(PMc.x, PMc.y, 110, 4.4, 300, '#ff006e', true);
  mobE2.skillCd = 0.01;
  gMobCage.update(DT, {});
  if (gMobCage.state.cages.length !== 2) fail(`expected 1 boss + 1 mob = 2 cages, got ${gMobCage.state.cages.length}`);

  gMobCage.state.cages.length = 0;
  gMobCage.state.mobCageCd = 0;
  gMobCage.spawnCage(PMc.x, PMc.y, 110, 4.4, 300, '#ff006e', true);
  gMobCage.spawnCage(PMc.x, PMc.y, 110, 4.4, 300, '#ff006e', true);
  mobE2.skillCd = 0.01;
  gMobCage.update(DT, {});
  if (gMobCage.state.cages.length !== 2) fail(`mob bypassed combined cap of 2 when 2 boss cages active: got ${gMobCage.state.cages.length}`);

  // Boss jailer skill cage duration 4.4s & unlimited stacking without touching mobCageCd
  const gBossCage = createGame({ heroId: 'gemini', difficulty: 'hard', seed: 1911 });
  const PBc = gBossCage.state.player;
  gBossCage.state.enemies.push({
    shieldHp: 0, maxShieldHp: 0, id: 90003, type: 'boss', boss: true, elite: false,
    x: PBc.x + 140, y: PBc.y, r: 34, hp: 90000, maxHp: 90000, speed: 0, dmg: 0, xp: 1,
    color: '#ff006e', kx: 0, ky: 0, rot: 0, cd: 9, flash: 0, orbCd: 0, aegisTick: 0, aegisHitCd: 0,
    frostTimer: 0, poisonTimer: 0, poisonDmg: 0, poisonTick: 0, lockThresholds: [], hpLockTimer: 0, nastyCd: 9,
    skills: ['jailer'], skillCd: 0.01, dead: false,
  });
  for (let bi = 0; bi < 5; bi++) {
    gBossCage.state.enemies.find(e => e.id === 90003).skillCd = 0.01;
    gBossCage.update(DT, {});
  }
  const bossCg = gBossCage.state.cages[0];
  const bossE = gBossCage.state.enemies.find(e => e.id === 90003);
  if (gBossCage.state.cages.length !== 5) fail(`boss cages failed unlimited stacking: got ${gBossCage.state.cages.length}`);
  if ((gBossCage.state.mobCageCd || 0) !== 0) fail(`boss cage modified mobCageCd: ${gBossCage.state.mobCageCd}`);
  if (!bossCg || Math.abs(bossCg.maxTimer - 4.4) > 0.05) fail(`boss cage maxTimer=${bossCg && bossCg.maxTimer} != 4.4`);
  if (!bossE || bossE.skillCd < 9.0) fail(`boss jailer cooldown too fast: ${bossE && bossE.skillCd}`);

  // 26b. Map jackpot_orb does not auto-magnetize & stepping onto it runs applyJackpot
  const gJp = createGame({ heroId: 'gemini', seed: 1903 });
  const PJp = gJp.state.player;
  const uDmg = UPGRADES.find(u => u.id === 'dmg');
  uDmg.apply(PJp); PJp.upgradeLevels.dmg = 1;
  gJp.state.gems.push({ x: PJp.x + 110, y: PJp.y, v: 1, kind: 'jackpot_orb', t: 0, dead: false, mag: false });
  gJp.update(DT, {});
  const jpGemFar = gJp.state.gems.find(g => g.kind === 'jackpot_orb');
  if (!jpGemFar || jpGemFar.mag) fail('jackpot_orb should NOT auto-magnetize');
  jpGemFar.x = PJp.x; jpGemFar.y = PJp.y;
  let sawJackpotEv = false;
  gJp.update(DT, {});
  if (gJp.state.events.some(ev => ev.type === 'jackpot')) sawJackpotEv = true;
  if (!sawJackpotEv) fail('stepping onto jackpot_orb did not trigger applyJackpot event');

  // 26c. Dash growth (phase_dash Lv.2 = 2 charges + 2 consecutive dashes shatter cage; Lv.4 / evo = 1 dash shatter + ach_dash_breaker)
  const gDash = createGame({ heroId: 'gpt', gameMode: 'normal', difficulty: 'standard', seed: 1904 });
  const PD = gDash.state.player;
  const uDash = UPGRADES.find(u => u.id === 'phase_dash');
  const uBlink = UPGRADES.find(u => u.id === 'blink_counter');
  uDash.apply(PD); uDash.apply(PD); PD.upgradeLevels.phase_dash = 2;
  uBlink.apply(PD); PD.upgradeLevels.blink_counter = 1;
  if (PD.dashMaxCharges !== 2 || PD.dashCharges !== 2) fail(`Lv.2 phase_dash charges expected 2/2, got ${PD.dashCharges}/${PD.dashMaxCharges}`);

  // Spawn cage & dash twice consecutively inside cage
  gDash.spawnCage(PD.x, PD.y, 120, 6.0, 420, '#c084fc');
  gDash.state.ebullets.push({ x: PD.x + 30, y: PD.y, vx: 0, vy: 0, r: 6, life: 3, dmg: 10 });
  gDash.update(DT, { dash: true });
  if (gDash.state.ebullets.some(eb => eb.life > 0)) fail('blink_counter did not clear nearby enemy bullets on dash');
  if (!gDash.state.cages.length) {
    // OK if 1st dash already broke it via counter bolts, still check dashCageBreaks!
  } else {
    for (let f = 0; f < 14; f++) gDash.update(DT, {});
    gDash.update(DT, { dash: true });
  }
  if (gDash.state.cages.length !== 0 || gDash.state.dashCageBreaks < 1) {
    fail(`2 consecutive dashes did not shatter cage: cages=${gDash.state.cages.length} breaks=${gDash.state.dashCageBreaks}`);
  }

  // Upgrade to Lv.4 + evo_dash_breaker -> 4 charges + instant 1-dash shatter + ach_dash_breaker
  uDash.apply(PD); uDash.apply(PD); PD.upgradeLevels.phase_dash = 4;
  uBlink.apply(PD); PD.upgradeLevels.blink_counter = 2;
  EVOLUTIONS.find(e => e.id === 'evo_dash_breaker').apply(PD); PD.upgradeLevels.evo_dash_breaker = 1;
  if (PD.dashMaxCharges !== 4) fail(`evo_dash_breaker expected 4 dashMaxCharges, got ${PD.dashMaxCharges}`);
  gDash.spawnCage(PD.x, PD.y, 120, 6.0, 999, '#ff006e');
  for (let f = 0; f < 14; f++) gDash.update(DT, {});
  gDash.update(DT, { dash: true });
  if (gDash.state.cages.length !== 0 || gDash.state.dashCageBreaks < 2 || !gDash.state.newAchievements.some(a => a.id === 'ach_dash_breaker')) {
    fail(`evo_dash_breaker instant shatter / ach failed: cages=${gDash.state.cages.length} breaks=${gDash.state.dashCageBreaks}`);
  }

  // Save & snapshot round-trip for V19 fields
  const snap19 = serializeSnapshot(gDash.state);
  const gDashB = createGame({ heroId: 'gpt', seed: 1905 });
  applySnapshot(gDashB.state, snap19);
  if (gDashB.state.dashCageBreaks !== gDash.state.dashCageBreaks || gDashB.state.player.dashMaxCharges !== 4) {
    fail('v19 snapshot lost dashCageBreaks / dashMaxCharges');
  }
  const sav19 = gDash.exportSave();
  const gDashC = createGame({ heroId: 'gpt', seed: 1906, saveData: sav19 });
  if (gDashC.state.dashCageBreaks !== gDash.state.dashCageBreaks || gDashC.state.player.dashMaxCharges !== 4) {
    fail('v19 saveData lost dashCageBreaks / dashMaxCharges');
  }

  const err19 = checkInvariants(gDash.state, 'v19_cage_nerf_jackpot_orb_dash_breaker');
  if (err19) fail(err19);
  console.log(`v19 ok: evos=${EVOLUTIONS.length} achs=${ACHIEVEMENTS.length} mobCage=${mobCg.maxTimer}s maxDash=${PD.dashMaxCharges} dashBreaks=${gDash.state.dashCageBreaks}`);
}

// 27. V20: UI Mode Filtering, Random Campaign Stage Rules, Build Synergies, Skill Breakpoints & Stability
{
  if (!Array.isArray(CAMPAIGN_RULES) || CAMPAIGN_RULES.length !== 8) fail(`expected 8 CAMPAIGN_RULES, got ${CAMPAIGN_RULES && CAMPAIGN_RULES.length}`);
  if (!Array.isArray(BUILD_SYNERGIES) || BUILD_SYNERGIES.length !== 4) fail(`expected 4 BUILD_SYNERGIES, got ${BUILD_SYNERGIES && BUILD_SYNERGIES.length}`);
  if (ACHIEVEMENTS.length < 22) fail(`expected >=22 ACHIEVEMENTS, got ${ACHIEVEMENTS.length}`);
  const visibleModes = Object.values(GAME_MODES).filter(m => !m.hidden);
  if (visibleModes.length < 6 || !GAME_MODES.campaign) fail(`expected >=6 visible modes + campaign, got ${visibleModes.length}`);

  // 27a. mecha_only campaign rule: player main weapon fires 0 bullets, free mechas fight & deal damage
  const gMc = createGame({ heroId: 'gemini', gameMode: 'campaign', campaignRule: 'mecha_only', difficulty: 'standard', seed: 2001 });
  const PMc = gMc.state.player;
  gMc.state.enemies.push({
    shieldHp: 0, maxShieldHp: 0, id: 92001, type: 'grunt', elite: false,
    x: PMc.x + 140, y: PMc.y, r: 16, hp: 5000, maxHp: 5000, speed: 0, dmg: 0, xp: 1,
    color: '#fff', kx: 0, ky: 0, rot: 0, cd: 9, flash: 0, orbCd: 0, aegisTick: 0, aegisHitCd: 0,
    frostTimer: 0, poisonTimer: 0, poisonDmg: 0, poisonTick: 0, skills: [], skillCd: 9, dead: false,
  });
  for (let f = 0; f < 60 * 3; f++) gMc.update(DT, {});
  const mainFired = gMc.state.bullets.filter(b => b.shape === 'star' || !b.kind).length;
  if (gMc.state.dmgStats.mecha <= 0) fail(`mecha_only rule did not deal mecha damage: ${gMc.state.dmgStats.mecha}`);
  if (PMc.shotCount !== 0) fail(`mecha_only fired player main weapon: shotCount=${PMc.shotCount}, mainFired=${mainFired}`);

  // 27b. blade_storm & dash_overdrive rules
  const gBs = createGame({ heroId: 'gemini', gameMode: 'campaign', campaignRule: 'blade_storm', difficulty: 'standard', seed: 2002 });
  gBs.update(DT, {});
  if ((gBs.state.player.blades || []).length < 2) fail(`blade_storm did not add extra orbiting blades: ${(gBs.state.player.blades || []).length}`);
  gBs.update(DT, { dash: true });
  if ((gBs.state.slashes || []).length < 1) fail('blade_storm dash did not emit void slashes');

  // 27c. Stage Guardian Boss spawn on stageGoalKills -> advance stage, roll distinct rule, unlock ach_campaign_5
  const gCmp = createGame({ heroId: 'gpt', gameMode: 'campaign', campaignRule: 'boss_duel', difficulty: 'standard', seed: 2003 });
  if (gCmp.state.campaignStage !== 1 || !gCmp.state.campaignRule) fail('campaign stage 1 failed to initialize');
  gCmp.state.stageKills = gCmp.state.stageGoalKills;
  gCmp.update(DT, {});
  if (!gCmp.state.stageBossSpawned || !gCmp.state.boss) fail('campaign stageGoalKills did not spawn Guardian Boss');
  for (let st = 1; st <= 5; st++) {
    while (gCmp.state.phase === 'levelup') autoChoose(gCmp);
    const prevRule = gCmp.state.campaignRule.id;
    if (!gCmp.state.boss) {
      gCmp.state.stageKills = gCmp.state.stageGoalKills;
      gCmp.update(DT, {});
    }
    const curBoss = gCmp.state.boss;
    if (!curBoss) { fail(`missing guardian boss on stage ${st} (phase=${gCmp.state.phase})`); break; }
    curBoss.hp = 1; curBoss.shieldHp = 0; curBoss.lockThresholds = []; curBoss.hpLockTimer = 0;
    gCmp.state.bullets.push({ x: curBoss.x, y: curBoss.y, vx: 0, vy: 0, r: 12, life: 1, dmg: 999999, pierce: 1, hit: [], color: '#fff', shape: 'code', owner: gCmp.state.player });
    gCmp.update(DT, {});
    while (gCmp.state.phase === 'levelup') autoChoose(gCmp);
    if (gCmp.state.campaignStage !== st + 1) fail(`expected stage ${st + 1}, got ${gCmp.state.campaignStage}`);
    if (gCmp.state.campaignRule.id === prevRule) fail(`campaign stage ${st + 1} rolled duplicate consecutive rule ${prevRule}`);
  }
  if (!gCmp.state.newAchievements.some(a => a.id === 'ach_campaign_5')) fail('clearing 5 campaign stages did not unlock ach_campaign_5');

  // 27d. BUILD_SYNERGIES + orbit Lv.4 bullet cut + nova Lv.3 frost
  const gSyn = createGame({ heroId: 'claude', gameMode: 'normal', seed: 2004 });
  const PSyn = gSyn.state.player;
  const giveUp = (id, lv) => {
    const u = UPGRADES.find(x => x.id === id);
    for (let i = 0; i < lv; i++) { u.apply(PSyn); PSyn.upgradeLevels[id] = (PSyn.upgradeLevels[id] || 0) + 1; }
  };
  giveUp('drone', 3); giveUp('turret', 2); giveUp('orbit', 4); giveUp('void_blade', 1); giveUp('nova', 3);
  const syns = getBuildSynergies(PSyn);
  if (syns.find(s => s.id === 'syn_mecha').tier < 1 || syns.find(s => s.id === 'syn_blade').tier < 1) {
    fail('getBuildSynergies failed to activate expected Tier 1 synergies');
  }
  gSyn.update(DT, {});
  const bx = PSyn.blades[0].x, by = PSyn.blades[0].y;
  for (let k = 0; k < 20; k++) gSyn.state.ebullets.push({ x: bx, y: by, vx: 0, vy: 0, r: 6, life: 5, dmg: 5 });
  gSyn.update(DT, {});
  if (gSyn.state.ebullets.filter(eb => eb.life > 0).length >= 20) fail('orbit Lv.4 did not deflect any enemy bullets');
  gSyn.state.enemies.push({
    shieldHp: 0, maxShieldHp: 0, id: 92002, type: 'grunt', elite: false,
    x: PSyn.x + 30, y: PSyn.y, r: 16, hp: 5000, maxHp: 5000, speed: 0, dmg: 0, xp: 1,
    color: '#fff', kx: 0, ky: 0, rot: 0, cd: 9, flash: 0, orbCd: 0, aegisTick: 0, aegisHitCd: 0,
    frostTimer: 0, poisonTimer: 0, poisonDmg: 0, poisonTick: 0, skills: [], skillCd: 9, dead: false,
  });
  PSyn.novaCd = 0.01;
  gSyn.update(DT, {});
  const frostedE = gSyn.state.enemies.find(e => e.id === 92002);
  if (!frostedE || frostedE.frostTimer <= 0) fail('nova Lv.3+ did not apply frostTimer');

  // 27e. Save & snapshot round-trip + NaN/negative dt stability
  const snap20 = serializeSnapshot(gCmp.state);
  const gCmpB = createGame({ heroId: 'gpt', seed: 2005 });
  applySnapshot(gCmpB.state, snap20);
  if (gCmpB.state.campaignStage !== gCmp.state.campaignStage || !gCmpB.state.campaignRule || gCmpB.state.campaignRule.id !== gCmp.state.campaignRule.id) {
    fail('v20 snapshot lost campaignStage / campaignRule');
  }
  const sav20 = gCmp.exportSave();
  const gCmpC = createGame({ heroId: 'gpt', seed: 2006, saveData: sav20 });
  if (gCmpC.state.campaignStage !== gCmp.state.campaignStage || !gCmpC.state.campaignRule || gCmpC.state.campaignRule.id !== gCmp.state.campaignRule.id) {
    fail('v20 saveData lost campaignStage / campaignRule');
  }
  gCmpC.update(NaN, {}); gCmpC.update(-1, {});
  if (!Number.isFinite(gCmpC.state.player.x) || !Number.isFinite(gCmpC.state.player.y)) {
    fail('NaN or negative dt corrupted player coordinates');
  }

  const err20 = checkInvariants(gCmp.state, 'v20_campaign_rules_synergies_perf');
  if (err20) fail(err20);
  console.log(`v20 ok: rules=${CAMPAIGN_RULES.length} syns=${BUILD_SYNERGIES.length} achs=${ACHIEVEMENTS.length} visibleModes=${visibleModes.length} cmpStage=${gCmp.state.campaignStage}`);
}

// 28. V21: 4-Branch Token Workshop (16 nodes, 4 Branch Masteries, Gameplay Hooks)
{
  if (!Array.isArray(META_BRANCHES) || META_BRANCHES.length !== 4) fail(`expected 4 META_BRANCHES, got ${META_BRANCHES && META_BRANCHES.length}`);
  if (!Array.isArray(META_SHOP) || META_SHOP.length !== 16) fail(`expected 16 META_SHOP items, got ${META_SHOP && META_SHOP.length}`);
  for (const br of META_BRANCHES) {
    const cnt = META_SHOP.filter(m => m.branch === br.id).length;
    if (cnt !== 4) fail(`branch ${br.id} expected 4 items, got ${cnt}`);
  }

  // Test Offense + Tactical build
  const metaOffTac = { m_dmg: 5, m_crit: 5, m_fire: 5, m_pierce: 5, m_dash: 5, m_greed: 5 };
  const mmOT = getMetaMastery(metaOffTac);
  if (!mmOT.active.offense || mmOT.active.defense || mmOT.active.tech || !mmOT.active.tactical) {
    fail(`getMetaMastery active mismatch: ${JSON.stringify(mmOT.active)}`);
  }
  const gBase = createGame({ heroId: 'gemini', meta: {}, seed: 2101 });
  const gOT = createGame({ heroId: 'gemini', meta: metaOffTac, seed: 2102 });
  const PBase = gBase.state.player, POT = gOT.state.player;
  if (POT.multishot !== PBase.multishot + 1) fail(`m_fire Lv.5 multishot expected +1, got ${POT.multishot} vs ${PBase.multishot}`);
  if (POT.pierce !== PBase.pierce + 2 || POT.bossDmgMult < 1.44) fail(`m_pierce Lv.5 failed: pierce=${POT.pierce}, bossDmgMult=${POT.bossDmgMult}`);
  if (POT.critMult < PBase.critMult + 0.74) fail(`offense mastery + m_crit critMult failed: ${POT.critMult} vs ${PBase.critMult}`);
  if (POT.dashMaxCharges < 2) fail(`m_dash Lv.5 expected dashMaxCharges >= 2, got ${POT.dashMaxCharges}`);
  if (gOT.state.credits < 125 || POT.fovMult <= 1) fail(`m_greed Lv.5 failed: credits=${gOT.state.credits}, fov=${POT.fovMult}`);
  gOT.update(DT, { dash: true });
  if (POT.shadowCritTimer <= 0) fail('tactical mastery dash did not set shadowCritTimer');

  // Compare calcTokens with tactical mastery (+15%)
  gBase.state.kills = 1000; gBase.state.time = 200; gBase.state.bossesKilled = 1;
  gOT.state.kills = 1000; gOT.state.time = 200; gOT.state.bossesKilled = 1;
  if (calcTokens(gOT.state) <= calcTokens(gBase.state)) {
    fail(`tactical mastery calcTokens boost failed: ${calcTokens(gOT.state)} vs ${calcTokens(gBase.state)}`);
  }

  // Test Defense + Tech build
  const metaDefTech = { m_hp: 5, m_shield: 5, m_sregen: 5, m_thorns: 5, m_mecha: 5, m_ult: 5 };
  const gDT = createGame({ heroId: 'claude', meta: metaDefTech, seed: 2103 });
  const PDT = gDT.state.player;
  if (PDT.thornsLevel < 1 || PDT.firewallCharges < 1) fail(`m_thorns Lv.5 failed: thorns=${PDT.thornsLevel}, fw=${PDT.firewallCharges}`);
  if (PDT.droneCount < 1 || PDT.turretLevel < 1) fail(`m_mecha Lv.5 failed: drone=${PDT.droneCount}, turret=${PDT.turretLevel}`);
  if (PDT.ultCd !== 0) fail(`m_ult Lv.5 expected initial ultCd=0, got ${PDT.ultCd}`);
  gDT.update(DT, { ult: true });
  if (PDT.mechaOverdriveTimer <= 0) fail('tech mastery ult did not activate mechaOverdriveTimer');

  const err21 = checkInvariants(gDT.state, 'v21_workshop_branches_mastery');
  if (err21) fail(err21);
  console.log(`v21 ok: branches=${META_BRANCHES.length} shop=${META_SHOP.length} credits=${gOT.state.credits} tok=${calcTokens(gBase.state)}->${calcTokens(gOT.state)} drone=${PDT.droneCount} turret=${PDT.turretLevel}`);
}

// 29. V23: Black Market Exclusive Skills (5 new -> 12 total), Expanded 128px Zone & 4.5s Shopping Sanctuary
{
  const exItems = MERCHANT_ITEMS.filter(it => it.exclusive);
  if (MERCHANT_ITEMS.length !== 12 || exItems.length !== 5) {
    fail(`expected 12 MERCHANT_ITEMS (5 exclusive), got ${MERCHANT_ITEMS.length} (${exItems.length} exclusive)`);
  }

  const gMk = createGame({ heroId: 'gemini', difficulty: 'standard', seed: 2301 });
  const SMk = gMk.state;
  const PMk = SMk.player;
  SMk.credits = 900;
  SMk.merchantTimer = 0.01;
  gMk.update(DT, {});
  if (!SMk.merchant || SMk.merchant.r !== 128 || SMk.merchant.items.length !== 5) {
    fail(`merchant spawn mismatch: r=${SMk.merchant && SMk.merchant.r}, items=${SMk.merchant && SMk.merchant.items.length}`);
  }
  const stockEx = SMk.merchant.items.filter(it => it.exclusive).length;
  if (stockEx < 2) fail(`expected >= 2 exclusive items in merchant stock, got ${stockEx}`);

  // Step within 148px -> near=true, within 140px -> safeTimer triggers & clears ebullets inside dome
  PMk.x = SMk.merchant.x + 145; PMk.y = SMk.merchant.y;
  gMk.update(DT, {});
  if (!SMk.merchant.near) fail('merchant.near expected true within 148px');
  if (SMk.merchant.safeUsed) fail('sanctuary should not trigger before entering r+12 (140px)');

  SMk.ebullets.push({ x: SMk.merchant.x + 30, y: SMk.merchant.y, vx: 0, vy: 0, r: 6, life: 5, dmg: 20 });
  PMk.x = SMk.merchant.x + 80; PMk.y = SMk.merchant.y;
  gMk.update(DT, {});
  if (!SMk.merchant.safeUsed || SMk.merchant.safeTimer <= 4.0) {
    fail(`sanctuary failed to trigger: safeUsed=${SMk.merchant.safeUsed}, safeTimer=${SMk.merchant.safeTimer}`);
  }
  if (SMk.ebullets.some(b => b.life > 0)) fail('sanctuary did not clear enemy bullets inside dome');
  if (PMk.iframes <= 0) fail('sanctuary did not protect player inside dome');

  // Test rerollMerchant & grantShopGrace
  const crBefore = SMk.credits;
  if (!gMk.rerollMerchant() || SMk.credits !== crBefore - 20) fail('rerollMerchant failed or wrong credit cost');
  PMk.iframes = 0;
  gMk.grantShopGrace(0);
  if (PMk.iframes < 1.35) fail(`grantShopGrace expected >= 1.4s iframes, got ${PMk.iframes}`);

  // Test all 5 exclusive items
  for (let i = 0; i < 5; i++) SMk.merchant.items[i] = Object.assign({}, exItems[i], { bought: false });
  PMk.upgradeLevels.dmg = 3; PMk.upgradeLevels.pierce = 3; // satisfies evo_rail prereq for merc_evo_catalyst
  SMk.enemies.push({
    shieldHp: 0, maxShieldHp: 0, id: 92301, type: 'tank', elite: false,
    x: PMk.x + 120, y: PMk.y, r: 22, hp: 5000, maxHp: 5000, speed: 0, dmg: 0, xp: 1,
    color: '#fff', kx: 0, ky: 0, rot: 0, cd: 9, flash: 0, orbCd: 0, aegisTick: 0, aegisHitCd: 0,
    frostTimer: 0, poisonTimer: 0, poisonDmg: 0, poisonTick: 0, skills: [], skillCd: 9, dead: false,
  });
  SMk.ebullets.push({ x: PMk.x + 300, y: PMk.y, vx: 0, vy: 0, r: 5, life: 5, dmg: 10 });
  gMk.spawnCage(PMk.x, PMk.y, 120, 4.0, 300, '#fff');
  for (let i = 0; i < 5; i++) {
    if (!gMk.buyMerchant(i, 0)) fail(`failed buying exclusive item ${exItems[i].id}`);
  }
  if (PMk.orbitalSatLevel !== 1 || PMk.chronoFieldLevel !== 1 || PMk.obsidianMatrixLevel !== 1) {
    fail(`exclusive skill levels not applied: orb=${PMk.orbitalSatLevel}, chr=${PMk.chronoFieldLevel}, obs=${PMk.obsidianMatrixLevel}`);
  }
  if (PMk.firewallCharges < 2 || SMk.cages.length !== 0 || SMk.ebullets.some(b => b.life > 0)) {
    fail('aegis_overlord / emp_nuke failed to apply firewall/cage clear/ebullet clear');
  }
  if (!PMk.evoRail) fail('merc_evo_catalyst failed to catalyze eligible evo_rail evolution');

  // Verify orbitalSat strike & obsidian retaliation fire cleanly
  PMk.orbitalSatCd = 0.01;
  gMk.update(DT, {});
  if (!SMk.strikes.length) fail('orbitalSatLevel did not fire orbital ion strike');

  // Verify snapshot preserves expanded radius & safeTimer
  const snap23 = serializeSnapshot(SMk);
  const gMkB = createGame({ heroId: 'gemini', seed: 2302 });
  applySnapshot(gMkB.state, snap23);
  if (!gMkB.state.merchant || gMkB.state.merchant.r !== 128 || !gMkB.state.merchant.safeUsed) {
    fail('v23 snapshot lost merchant r=128 or safeUsed');
  }

  const err23 = checkInvariants(SMk, 'v23_merchant_exclusives_safezone');
  if (err23) fail(err23);
  console.log(`v23 ok: mercItems=${MERCHANT_ITEMS.length} ex=${exItems.length} r=${SMk.merchant.r} safe=${SMk.merchant.safeTimer.toFixed(1)}s evoRail=${PMk.evoRail} fw=${PMk.firewallCharges}`);
}

// 30. V24: Fallen Genius (Doubao-chan reverse leveling + zero-effect ult) & Fate Rollercoaster (random fate spikes + infinite revive)
{
  if (ACHIEVEMENTS.length !== 24) fail(`expected 24 ACHIEVEMENTS in V24, got ${ACHIEVEMENTS.length}`);
  const visModes = Object.values(GAME_MODES).filter(m => !m.hidden);
  if (visModes.length !== 8 || !GAME_MODES.fallen_genius || !GAME_MODES.rollercoaster) {
    fail(`expected 8 visible modes incl. fallen_genius & rollercoaster, got ${visModes.length}`);
  }
  if (!HEROES.doubao || HEROES.doubao.modeOnly !== 'fallen_genius') fail('HEROES.doubao missing or wrong modeOnly');
  if (!Array.isArray(HERO_PERKS.doubao) || HERO_PERKS.doubao.length !== 2) fail('HERO_PERKS.doubao must have 2 perks');

  // 30a. fallen_genius locks any requested hero to doubao, starts at Lv.205 (1 + all 204 skill pts), enemies mirror S.level
  const gFg = createGame({ heroId: 'gemini', gameMode: 'fallen_genius', difficulty: 'standard', seed: 2401 });
  const SFg = gFg.state;
  const PFg = SFg.player;
  const initPts = Object.values(PFg.upgradeLevels || {}).reduce((a, b) => a + (b | 0), 0);
  if (PFg.heroId !== 'doubao') fail(`fallen_genius failed to lock heroId to doubao: got ${PFg.heroId}`);
  if (FALLEN_START_LEVEL !== 1 + MAX_SKILL_POINTS) fail(`FALLEN_START_LEVEL=${FALLEN_START_LEVEL} !== 1+${MAX_SKILL_POINTS}`);
  if (SFg.level !== FALLEN_START_LEVEL || initPts !== MAX_SKILL_POINTS) {
    fail(`fallen_genius should start at Lv.${FALLEN_START_LEVEL} with ${MAX_SKILL_POINTS} pts, got Lv.${SFg.level} / ${initPts} pts`);
  }
  if (!PFg.evoStorm || !PFg.evoRail) fail('fallen_genius failed to pre-learn max evolutions at start');

  // Enemy mirror level + Doubao [Q] ult deals 0 damage and clears 0 enemy bullets
  SFg.enemies.push({
    shieldHp: 0, maxShieldHp: 0, id: 92401, type: 'tank', elite: false,
    x: PFg.x + 900, y: PFg.y, r: 22, hp: 100000, maxHp: 100000, speed: 0, dmg: 0, xp: 1,
    color: '#fff', kx: 0, ky: 0, rot: 0, cd: 9, flash: 0, orbCd: 0, aegisTick: 0, aegisHitCd: 0,
    frostTimer: 0, poisonTimer: 0, poisonDmg: 0, poisonTick: 0, skills: [], skillCd: 9, dead: false,
    enemyLevel: SFg.level,
  });
  SFg.ebullets.push({ x: PFg.x + 950, y: PFg.y, vx: 0, vy: 0, r: 5, life: 5, dmg: 10 });
  PFg.ultCd = 0;
  gFg.update(DT, { ult: true });
  const hasNonsenseEv = SFg.events.some(ev => ev.type === 'doubaoNonsense');
  const dummyMob = SFg.enemies.find(e => e.id === 92401);
  if (!hasNonsenseEv) fail('doubao [Q] ult did not emit doubaoNonsense');
  if (!dummyMob || dummyMob.hp !== 100000) fail(`doubao [Q] ult must deal 0 damage, hp became ${dummyMob && dummyMob.hp}`);
  if (!SFg.ebullets.some(b => b.life > 0)) fail('doubao [Q] ult should not clear enemy bullets');

  // Natural spawn carries enemyLevel === S.level
  for (let f = 0; f < 150 && SFg.enemies.filter(e => e.id !== 92401).length < 1; f++) gFg.update(DT, {});
  const spMob = SFg.enemies.find(e => e.id !== 92401 && !e.dead);
  if (!spMob || spMob.enemyLevel !== SFg.level) fail(`expected spawned enemyLevel=${SFg.level}, got ${spMob && spMob.enemyLevel}`);
  const snapStart = serializeSnapshot(SFg);
  const gFgStart = createGame({ heroId: 'doubao', gameMode: 'fallen_genius', seed: 2403 });
  applySnapshot(gFgStart.state, snapStart);
  if (!gFgStart.state.enemies.some(e => e.enemyLevel === FALLEN_START_LEVEL)) fail(`v24 snapshot failed to preserve enemyLevel=${FALLEN_START_LEVEL}`);

  // Self-selected single degrade step: opens 3-card degrade choices, free reroll works, chosen skill -1, all enemies -1 level + weaker stats
  const liveBefore = SFg.enemies.find(e => e.id === 92401);
  const oldMobHp = liveBefore.maxHp;
  SFg.xp += SFg.xpNext;
  gFg.update(DT, {});
  if (SFg.phase !== 'levelup' || !Array.isArray(SFg.choices) || SFg.choices.length !== 3 || !SFg.choices.every(c => c.degrade)) {
    fail(`fallen_genius should open 3 degrade choices on XP fill, got phase=${SFg.phase} choices=${SFg.choices && SFg.choices.length}`);
  }
  if (!gFg.reroll() || !SFg.choices || SFg.choices.length !== 3) fail('fallen_genius free reroll failed');
  const chosenCard = SFg.choices[1];
  const chosenBefore = PFg.upgradeLevels[chosenCard.id] || 0;
  if (!gFg.choose(1)) fail('fallen_genius choose(1) failed');
  const afterStepPts = Object.values(PFg.upgradeLevels || {}).reduce((a, b) => a + (b | 0), 0);
  const chosenAfter = PFg.upgradeLevels[chosenCard.id] || 0;
  const degEv = SFg.events.find(ev => ev.type === 'fallenDegrade');
  if (SFg.phase !== 'play' || SFg.level !== FALLEN_START_LEVEL - 1 || afterStepPts !== MAX_SKILL_POINTS - 1) {
    fail(`single degrade expected play lv=${FALLEN_START_LEVEL - 1} pts=${MAX_SKILL_POINTS - 1}, got phase=${SFg.phase} lv=${SFg.level} pts=${afterStepPts}`);
  }
  if (chosenAfter !== chosenBefore - 1) {
    fail(`chosen degrade skill ${chosenCard.id} expected ${chosenBefore - 1}, got ${chosenAfter}`);
  }
  if (!degEv || degEv.skillId !== chosenCard.id || degEv.oldLv !== chosenBefore || degEv.newLv !== chosenAfter) {
    fail(`fallenDegrade event mismatch: ${JSON.stringify(degEv)} vs ${chosenCard.id}`);
  }
  if (liveBefore.enemyLevel !== SFg.level || liveBefore.maxHp >= oldMobHp) {
    fail(`live enemy did not degrade cleanly: lv=${liveBefore.enemyLevel} (exp ${SFg.level}) hp=${liveBefore.maxHp} vs ${oldMobHp}`);
  }

  // Forbid skill learning in fallen_genius (chest never gives learning choices / merchant blocked)
  SFg.gems.push({ x: PFg.x, y: PFg.y, v: 1, kind: 'chest', t: SFg.time, ttl: 20, dead: false });
  gFg.update(DT, {});
  while (SFg.phase === 'levelup') gFg.choose(0);
  const ptsAfterChest = Object.values(PFg.upgradeLevels || {}).reduce((a, b) => a + (b | 0), 0);
  if (ptsAfterChest > afterStepPts) {
    fail(`fallen_genius allowed learning via chest: pts=${ptsAfterChest}>${afterStepPts}`);
  }
  if (gFg.buyMerchant(0, 0) !== false || SFg.merchant !== null) fail('fallen_genius must block merchant');

  // Self-pick degrade all the way down to Lv.1 (0 skills left) -> triggers victory + ach_fallen_genius + calcTokens bonus
  while (SFg.level > 1 && SFg.phase !== 'victory' && SFg.phase !== 'dead') {
    if (SFg.phase === 'levelup') {
      if (!gFg.choose(0)) break;
    } else {
      SFg.xp += SFg.xpNext;
      gFg.update(DT, {});
    }
  }
  const remKeys = Object.keys(PFg.upgradeLevels || {}).length;
  if (SFg.level !== 1 || remKeys !== 0 || SFg.phase !== 'victory' || !SFg.victory) {
    fail(`fallen_genius did not end cleanly at Lv.1 with 0 skills: lv=${SFg.level} keys=${remKeys} phase=${SFg.phase} vic=${SFg.victory}`);
  }
  if (!SFg.newAchievements.some(a => a.id === 'ach_fallen_genius')) fail('fallen_genius victory did not unlock ach_fallen_genius');
  const fgTokens = calcTokens(SFg);
  if (fgTokens < 120) fail(`fallen_genius victory should award >=120 tokens, got ${fgTokens}`);

  // 30b. rollercoaster: random fate spikes (max_god & reset_lv1), ach_rollercoaster & infinite revive
  const gRc = createGame({ heroId: 'gemini', gameMode: 'rollercoaster', difficulty: 'standard', seed: 2402 });
  const SRc = gRc.state;
  const PRc = SRc.player;
  gRc.triggerFateTwist('max_god');
  if (SRc.level !== 30 || !SRc.fateSawMax || !PRc.evoStorm) {
    fail(`rollercoaster max_god failed: lv=${SRc.level} sawMax=${SRc.fateSawMax}`);
  }
  gRc.triggerFateTwist('reset_lv1');
  const ptsAfterReset = Object.values(PRc.upgradeLevels || {}).reduce((s, n) => s + (n || 0), 0);
  if (SRc.level !== 1 || !SRc.fateSawZero || ptsAfterReset !== 0) {
    fail(`rollercoaster reset_lv1 failed: lv=${SRc.level} pts=${ptsAfterReset} sawZero=${SRc.fateSawZero}`);
  }
  if (!SRc.newAchievements.some(a => a.id === 'ach_rollercoaster')) fail('rollercoaster did not unlock ach_rollercoaster');

  // Lethal enemy bullet triggers infinite free revive rather than gameover
  PRc.iframes = 0; PRc.shield = 0; PRc.aegisTimer = 0; PRc.firewallCharges = 0; PRc.phoenix = 0; PRc.hp = 1;
  SRc.ebullets.push({ x: PRc.x, y: PRc.y, vx: 0, vy: 0, r: 16, life: 2, dmg: 999 });
  gRc.update(DT, {});
  if (SRc.phase !== 'play' || SRc.reviveCount < 1 || PRc.hp !== PRc.maxHp) {
    fail(`rollercoaster infiniteRevive failed: phase=${SRc.phase} rev=${SRc.reviveCount} hp=${PRc.hp}/${PRc.maxHp}`);
  }

  // Save & snapshot roundtrip preserves victory & reviveCount
  const snap24 = serializeSnapshot(SFg);
  const gFgB = createGame({ heroId: 'doubao', gameMode: 'fallen_genius', seed: 2404 });
  applySnapshot(gFgB.state, snap24);
  if (!gFgB.state.victory) fail('v24 snapshot failed to preserve victory');
  const sdRc = gRc.exportSave();
  const gRcB = createGame({ heroId: 'gemini', gameMode: 'rollercoaster', saveData: sdRc, seed: 2405 });
  if (gRcB.state.reviveCount !== SRc.reviveCount) fail(`saveData lost reviveCount: ${gRcB.state.reviveCount}`);

  const errFg = checkInvariants(SFg, 'v24_fallen_genius');
  const errRc = checkInvariants(SRc, 'v24_rollercoaster');
  if (errFg) fail(errFg);
  if (errRc) fail(errRc);
  console.log(`v24 ok: ach=${ACHIEVEMENTS.length} modes=${visModes.length} fgVic=${SFg.victory} tokens=${fgTokens} rcRev=${SRc.reviveCount}`);
}

if (failures.length) {
  console.error('FAILURES:', failures);
  process.exit(1);
}
console.log('V2 MECHANICS ALL CHECKS PASSED');
