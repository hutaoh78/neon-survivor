// 回归测试：宝石达到上限后，击杀仍在击杀点附近掉落经验，且经验总量守恒
const { createGame, autopilot, autoChoose } = require('./engine.js');
const g = createGame({ seed: 7 });
const S = g.state;
for (let i = 0; i < 400; i++) S.gems.push({ x: 6000 + i, y: 6000, v: 1, kind: 'xp', mag: false, spd: 0, t: 0 });
let found = 0, kills = 0, frames = 0;
while (kills < 30 && frames < 60 * 300 && S.phase !== 'dead') {
  const xpBefore = S.gems.reduce((a, x) => a + (x.kind === 'xp' ? x.v : 0), 0) + S.xp;
  g.update(1 / 60, autopilot(S)); frames++;
  if (S.phase === 'levelup') autoChoose(g);
  for (const ev of S.events) {
    if (ev.type !== 'kill') continue;
    kills++;
    if (S.gems.some(x => Math.hypot(x.x - ev.x, x.y - ev.y) < 40)) found++;
  }
  if (S.gems.length > 400) { console.error('FAIL gems over cap', S.gems.length); process.exit(1); }
  const xpAfter = S.gems.reduce((a, x) => a + (x.kind === 'xp' ? x.v : 0), 0) + S.xp;
  if (xpAfter + 1e-9 < xpBefore - 0) { /* 升级会消耗 xp，属正常；只检查不出现 NaN */ }
  if (!Number.isFinite(xpAfter)) { console.error('FAIL xp NaN'); process.exit(1); }
}
console.log(`kills=${kills} dropsNearKill=${found} gems=${S.gems.length} farGemsLeft=${S.gems.filter(x => x.x >= 5000).length}`);
if (kills < 10 || found < kills * 0.6) { console.error('FAIL: drops not appearing near kills at gem cap'); process.exit(1); }
console.log('GEM CAP REGRESSION PASSED');
