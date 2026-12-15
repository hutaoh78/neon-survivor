/* NEON SURVIVOR: AI-CHAN SURVIVOR — 纯逻辑引擎（无 DOM 依赖，可在浏览器与 Node 中运行，可确定性复现） */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.NeonEngine = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  function mulberry32(a) {
    let state = a | 0;
    const fn = function () {
      state = (state + 0x6D2B79F5) | 0;
      let t = Math.imul(state ^ (state >>> 15), 1 | state);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    fn.getState = () => state;
    fn.setState = s => { state = s | 0; };
    return fn;
  }

  const HERO_ALIASES = { seri: 'gemini', hine: 'gpt', shizuku: 'deepseek' };

  const HEROES = {
    gemini: {
      id: 'gemini', name: 'Gemini 娘 · 四角星猫娘', shortName: 'Gemini娘', en: 'GEMINI', codename: '429 STAR CATGIRL',
      title: 'Google 多模态星芒看板娘 · 哈基米',
      color: '#c084fc', accent2: '#f472b6', bulletShape: 'star',
      weapon: '多模态四角星芒', passiveName: '百万上下文手提包',
      passiveDesc: '拾取范围 +25%，冲刺切换 Flash 高速推理（1.5 秒内射速 +35%），天生穿甲 2 名敌人',
      ultName: '星河 Token 倾泻', ultDesc: '从猫耳包倾泻全屏星芒激光束并齐射 18 枚异色瞳追踪四角星，清空周围弹幕',
      stats: {
        hp: 100, speed: 240, dmg: 14, fireInterval: 0.32, multishot: 1, pierce: 2,
        bulletSpeed: 740, spread: 0.09, bulletLife: 1.15, splashR: 0, critChance: 0.22, critMult: 2.2,
        magnet: 118, ultCdMax: 16, homing: 0, knockMult: 1, dmgTakenMult: 1, xpGainMult: 1,
      },
      startUpgrades: {},
    },
    gpt: {
      id: 'gpt', name: 'GPT 娘 · 白紫魔龙姬', shortName: 'GPT龙娘', en: 'GPT', codename: 'CODEX DRAGON PRINCESS',
      title: 'OpenAI 豪门算力白龙娘 · 全栈架构师',
      color: '#a78bfa', accent2: '#fde047', bulletShape: 'code',
      weapon: '</> 龙威代码洪流', passiveName: '万亿算力龙鳞',
      passiveDesc: '龙鳞减伤 15%，代码弹末段触发编译爆破溅射；冲刺释放重构震荡波',
      ultName: '满血龙息超算编译', ultDesc: '引爆万亿算力超新星清场破弹，迸发 8 道龙威代码枪并获得 45 点龙鳞护盾',
      stats: {
        hp: 135, speed: 215, dmg: 11.5, fireInterval: 0.50, multishot: 5, pierce: 1,
        bulletSpeed: 580, spread: 0.16, bulletLife: 0.72, splashR: 36, critChance: 0.14, critMult: 2.0,
        magnet: 95, ultCdMax: 15, homing: 0, knockMult: 1.85, dmgTakenMult: 0.85, xpGainMult: 1,
      },
      startUpgrades: {},
    },
    deepseek: {
      id: 'deepseek', name: 'DeepSeek 娘 · 蓝色大肥鱼', shortName: '鲸鱼娘', en: 'DEEPSEEK', codename: 'BLUE WHALE MAID R1',
      title: '开源摸鱼天才女仆 · 干饭大肥鱼',
      color: '#38bdf8', accent2: '#7dd3fc', bulletShape: 'whale',
      weapon: 'R1 深度思考气泡', passiveName: '开源性价比之王',
      passiveDesc: '经验获取效率 +15%，气泡命中范围炸裂，初始自带小肥鱼光刃与高概率思维链闪电',
      ultName: '深海思维链风暴', ultDesc: '展开 4.5 秒追随深海漩涡阵，减速敌群、吞噬弹幕并降下高频推理落雷',
      stats: {
        hp: 100, speed: 232, dmg: 12.5, fireInterval: 0.38, multishot: 2, pierce: 0,
        bulletSpeed: 520, spread: 0.18, bulletLife: 1.3, splashR: 44, critChance: 0.16, critMult: 2.0,
        magnet: 98, ultCdMax: 17, homing: 4.5, knockMult: 1, dmgTakenMult: 1, xpGainMult: 1.15,
      },
      startUpgrades: { chain: 1, orbit: 1 },
    },
    claude: {
      id: 'claude', name: 'Claude 娘 · 向日葵长文姬', shortName: 'Claude娘', en: 'CLAUDE', codename: 'ARTIFACTS SONNET MAID',
      title: 'Anthropic 优雅红茶系大小姐 · Artifact 架构师',
      color: '#fb923c', accent2: '#fde68a', bulletShape: 'petal',
      weapon: 'Artifact 金盏花弹幕', passiveName: '200K 上下文常驻护盾',
      passiveDesc: '开局高额向日葵常驻护盾且实战再生 +40%，每 6 轮齐射追加日冕金盏爆裂弹',
      ultName: 'Artifact 宪法花海领域', ultDesc: '展开 5 秒向日葵治愈圣域，持续回复全队生命与护盾，消除弹幕并高频灼烧敌群',
      stats: {
        hp: 112, speed: 228, dmg: 13.2, fireInterval: 0.34, multishot: 3, pierce: 1,
        bulletSpeed: 660, spread: 0.14, bulletLife: 1.05, splashR: 26, critChance: 0.18, critMult: 2.05,
        magnet: 108, ultCdMax: 16, homing: 2.2, knockMult: 1.15, dmgTakenMult: 0.94, xpGainMult: 1,
        baseShield: 68, shieldRegenMult: 1.4,
      },
      startUpgrades: {},
    },
  };

  const ENEMY_TYPES = {
    grunt:    { hp: 10,   speed: 70,  r: 12, dmg: 10, xp: 1,  color: '#ff4d6d' },
    runner:   { hp: 6,    speed: 140, r: 9,  dmg: 8,  xp: 1,  color: '#ffb703' },
    tank:     { hp: 70,   speed: 45,  r: 22, dmg: 20, xp: 6,  color: '#9b5de5' },
    spitter:  { hp: 16,   speed: 60,  r: 13, dmg: 10, xp: 3,  color: '#00f5d4', ranged: true },
    splitter: { hp: 26,   speed: 65,  r: 16, dmg: 12, xp: 2,  color: '#f15bb5', split: true },
    mini:     { hp: 5,    speed: 115, r: 8,  dmg: 6,  xp: 0,  color: '#ff8fd8' },
    charger:  { hp: 24,   speed: 75,  r: 14, dmg: 14, xp: 3,  color: '#ff7b00', charger: true },
    shielder: { hp: 42,   speed: 55,  r: 18, dmg: 15, xp: 5,  color: '#38bdf8', shielded: true },
    goldfish: { hp: 32,   speed: 150, r: 16, dmg: 6,  xp: 22, color: '#fde047', golden: true },
    boss:     { hp: 1050, speed: 58,  r: 48, dmg: 28, xp: 80, color: '#ff006e', boss: true },
  };

  const GAME_MODES = {
    normal:   { id: 'normal',   name: '标准无尽',  desc: '均衡成长与 Boss 节奏 · 1.0x Token',      spawnMult: 1.0,  hpMult: 1.0,  speedMult: 1.0,  bossInterval: 150, firstBossAt: 150, xpMult: 1.0,  tokenMult: 1.0 },
    hyper:    { id: 'hyper',    name: '超频狂潮',  desc: '刷怪 +45% / 移速 +15% / 1.5x Token',     spawnMult: 1.45, hpMult: 1.15, speedMult: 1.15, bossInterval: 110, firstBossAt: 110, xpMult: 1.35, tokenMult: 1.5 },
    bossrush: { id: 'bossrush', name: 'Boss 车轮战', desc: '急速发育，每 45 秒强袭 Boss · 2.0x Token', spawnMult: 0.75, hpMult: 1.25, speedMult: 1.05, bossInterval: 45,  firstBossAt: 42,  xpMult: 1.65, tokenMult: 2.0 },
  };

  const DIFFICULTIES = {
    casual:   { id: 'casual',   name: '休闲日常', badge: '0.78x', desc: '敌血 0.78x / 敌伤 0.75x / 刷怪 0.85x · 轻松割草', hpMult: 0.78, dmgMult: 0.75, spawnMult: 0.85, speedMult: 0.94, xpMult: 1.12, tokenMult: 0.85 },
    standard: { id: 'standard', name: '标准协议', badge: '1.0x',  desc: '敌血 1.0x / 敌伤 1.0x · 均衡后期压力',           hpMult: 1.0,  dmgMult: 1.0,  spawnMult: 1.0,  speedMult: 1.0,  xpMult: 1.0,  tokenMult: 1.0 },
    hard:     { id: 'hard',     name: '高难突围', badge: '1.45x', desc: '敌血 1.45x / 敌伤 1.38x / 刷怪 1.24x · 1.35x 收益', hpMult: 1.45, dmgMult: 1.38, spawnMult: 1.24, speedMult: 1.08, xpMult: 1.04, tokenMult: 1.35 },
    abyss:    { id: 'abyss',    name: '深渊过载', badge: '2.15x', desc: '敌血 2.15x / 敌伤 1.75x / 双精英狂潮 · 1.8x 收益',  hpMult: 2.15, dmgMult: 1.75, spawnMult: 1.45, speedMult: 1.16, xpMult: 1.08, tokenMult: 1.8 },
  };

  const META_COSTS = [40, 80, 140, 220, 320];
  const META_SHOP = [
    { id: 'm_dmg',    icon: '⚔', name: '算力超频', desc: '全武器基础伤害 +8% / 级',       max: 5, costs: META_COSTS, apply: (p, lv) => { p.dmg *= 1 + lv * 0.08; } },
    { id: 'm_hp',     icon: '♥', name: '冗余容器', desc: '初始生命上限 +15 / 级',         max: 5, costs: META_COSTS, apply: (p, lv) => { p.maxHp += lv * 15; p.hp = p.maxHp; } },
    { id: 'm_speed',  icon: '»', name: '量子微步', desc: '基础移动速度 +5% / 级',         max: 5, costs: META_COSTS, apply: (p, lv) => { p.speed *= 1 + lv * 0.05; } },
    { id: 'm_magnet', icon: '◎', name: '广域检索', desc: '初始拾取范围 +15% / 级',        max: 5, costs: META_COSTS, apply: (p, lv) => { p.magnet *= 1 + lv * 0.15; } },
    { id: 'm_xp',     icon: '✦', name: '知识蒸馏', desc: '经验获取效率 +8% / 级',         max: 5, costs: META_COSTS, apply: (p, lv) => { p.xpGainMult *= 1 + lv * 0.08; } },
    { id: 'm_reroll', icon: '↻', name: 'Prompt调优', desc: '每级重抽 +1，满级开局护盾 +10', max: 5, costs: META_COSTS, apply: (p, lv, s) => { s.rerolls += lv; if (lv >= 5) { p.maxShield += 10; p.shield += 10; } } },
  ];

  const ACHIEVEMENTS = [
    { id: 'ach_kill_500',   icon: '⚔', name: '初试算力',     desc: '单局击杀 500 名敌人',       reward: 100, check: s => s.kills >= 500 },
    { id: 'ach_kill_2000',  icon: '☠', name: '弹幕收割者',   desc: '单局击杀 2000 名敌人',      reward: 150, check: s => s.kills >= 2000 },
    { id: 'ach_boss',       icon: '♛', name: '架构破壁人',   desc: '单局击破任意阶段 Boss',     reward: 120, check: s => s.bossesKilled >= 1 },
    { id: 'ach_evo',        icon: '★', name: '超限觉醒',     desc: '合成任意觉醒武装',          reward: 120, check: s => (s.players || [s]).some(p => EVOLUTIONS.some(ev => (p.upgradeLevels[ev.id] || 0) > 0)) },
    { id: 'ach_reflect_30', icon: '⛨', name: '绝对防壁',     desc: '单局圣盾弹反 30 发弹幕',    reward: 120, check: s => s.reflectedCount >= 30 },
    { id: 'ach_beacon_2',   icon: '◈', name: '信标架构师',   desc: '单局完成 2 次信号信标占领', reward: 120, check: s => s.beaconsDone >= 2 },
    { id: 'ach_goldfish',   icon: '✦', name: '摸鱼大师',     desc: '单局捕获黄金算力鱼',        reward: 100, check: s => s.goldfishKilled >= 1 },
    { id: 'ach_survive_5m', icon: '⏱', name: '长上下文大师', desc: '单局存活满 5 分钟',         reward: 150, check: s => s.time >= 300 },
  ];

  function calcTokens(S) {
    const GM = GAME_MODES[S.gameMode] || GAME_MODES.normal;
    const DIFF = DIFFICULTIES[S.difficulty] || DIFFICULTIES.standard;
    const base = Math.floor(
      S.kills * 0.08 + S.time * 0.35 + (S.bossesKilled || 0) * 35
      + (S.beaconsDone || 0) * 20 + (S.goldfishKilled || 0) * 25
    );
    return Math.max(5, Math.round(base * (GM.tokenMult || 1) * (DIFF.tokenMult || 1)));
  }

  function compact(arr, keep) {
    let w = 0;
    for (let i = 0; i < arr.length; i++) {
      if (keep(arr[i])) arr[w++] = arr[i];
    }
    arr.length = w;
  }

  const UPGRADES = [
    { id: 'dmg',    icon: '✦', name: '过载核心', desc: '武器与技能伤害 +28%',               max: 8, apply: p => { p.dmg *= 1.28; } },
    { id: 'rate',   icon: '➤', name: '急速扳机', desc: '射击速度 +18%',                     max: 8, apply: p => { p.fireInterval *= 0.85; } },
    { id: 'multi',  icon: '⁂', name: '分裂弹幕', desc: '每次多发射 1 颗子弹',                max: 5, apply: p => { p.multishot++; } },
    { id: 'pierce', icon: '⟿', name: '穿甲弹头', desc: '子弹穿透 +1 个敌人',                 max: 4, apply: p => { p.pierce++; } },
    { id: 'speed',  icon: '»', name: '相位推进', desc: '移动速度 +12%',                     max: 5, apply: p => { p.speed *= 1.12; } },
    { id: 'hp',     icon: '♥', name: '纳米装甲', desc: '最大生命 +25 并回满',                max: 6, apply: p => { p.maxHp += 25; p.hp = p.maxHp; } },
    { id: 'magnet', icon: '◎', name: '引力井',   desc: '经验拾取范围 +40%',                  max: 5, apply: p => { p.magnet *= 1.4; } },
    { id: 'orbit',  icon: '❂', name: '环绕光刃', desc: '增加一把高频高伤旋转光刃',            max: 6, apply: p => { p.orbitCount++; } },
    { id: 'nova',   icon: '✺', name: '脉冲新星', desc: '周期释放冲击波，叠加缩短冷却',        max: 5, apply: p => { p.novaLevel++; p.novaCd = Math.min(p.novaCd, 0.5); } },
    { id: 'regen',  icon: '✚', name: '自修复',   desc: '每秒回复 1 点生命',                  max: 5, apply: p => { p.regen += 1; } },
    { id: 'chain',  icon: 'ϟ', name: '思维链闪电', desc: '命中高概率弹射高伤闪电 (+1 跳)',    max: 4, apply: p => { p.chain++; } },
    { id: 'drone',  icon: '❖', name: '浮游 Agent', desc: '召唤穿透追踪射击的迷你僚机',        max: 4, apply: p => { p.droneCount++; } },
    { id: 'shield', icon: '◈', name: '常驻力场盾', desc: '常驻护盾 +35(+15%血上限)，再生效率 +22%，破盾震爆', max: 5, apply: p => { const add = 35 + Math.round(p.maxHp * 0.15); p.maxShield += add; p.shield = Math.min(Math.max(p.maxShield, p.shield), p.shield + add); p.shieldRegenMult *= 1.22; } },
    { id: 'aegis',  icon: '⛨', name: '反击圣盾', desc: '召唤旋转圣盾护板反弹弹幕并强化【E 棱镜护盾】', max: 5, apply: p => { p.aegisLevel++; p.aegisCdMax = Math.max(5.2, p.aegisCdMax - 0.7); p.maxShield += 20; p.shield = Math.min(Math.max(p.maxShield, p.shield), p.shield + 20); } },
    { id: 'crit',   icon: '✧', name: '弱点解析', desc: '暴击率 +10%，暴击伤害 +25%',        max: 4, apply: p => { p.critChance += 0.10; p.critMult += 0.25; } },
    { id: 'meteor', icon: '☄', name: '算力星陨', desc: '周期在敌群上空召唤大范围轨道轰炸',   max: 5, apply: p => { p.meteorLevel++; p.meteorCd = Math.min(p.meteorCd, 0.6); } },
    { id: 'vision', icon: '🔭', name: '鹰眼广角协议', desc: '战局视野扩大 +14%(上限 +56%)，索敌与航程提升，暴击 +4%', max: 4, apply: p => { p.visionLevel++; p.fovMult = Math.min(1.56, +(1 + p.visionLevel * 0.14).toFixed(2)); p.bulletLife *= 1.09; p.critChance += 0.04; } },
  ];

  const EVOLUTIONS = [
    {
      id: 'evo_rail', icon: '★', name: '极光贯星炮', rarity: 'evo',
      desc: '【觉醒武装】弹速 +45%、穿透 +3、伤害 +35%',
      req: { pierce: 3, dmg: 3 },
      apply: p => { p.evoRail = true; p.bulletSpeed *= 1.45; p.pierce += 3; p.dmg *= 1.35; },
    },
    {
      id: 'evo_storm', icon: '⚡', name: '雷神裁决', rarity: 'evo',
      desc: '【觉醒武装】思维链闪电 +2 跳、触发率 +25%，每 5 击降下雷暴',
      req: { chain: 3, rate: 3 },
      apply: p => { p.evoStorm = true; p.chain += 2; },
    },
    {
      id: 'evo_blades', icon: '۞', name: '星环圣剑阵', rarity: 'evo',
      desc: '【觉醒武装】光刃 +2、转速与伤害大幅提升，可斩断敌方弹幕',
      req: { orbit: 3, speed: 2 },
      apply: p => { p.evoBlades = true; p.orbitCount += 2; },
    },
    {
      id: 'evo_nova', icon: '✵', name: '虚空坍缩新星', rarity: 'evo',
      desc: '【觉醒武装】新星冷却 -30%、范围扩大，附带聚怪引力与远程吸晶',
      req: { nova: 3, magnet: 2 },
      apply: p => { p.evoNova = true; },
    },
    {
      id: 'evo_aegis', icon: '❖', name: '炽天圣盾', rarity: 'evo',
      desc: '【觉醒武装】圣盾护板 +2、展开绝对领域减速近身敌群，破弹化为双束圣光裁决',
      req: { aegis: 3, shield: 2 },
      apply: p => { p.evoAegis = true; p.maxShield += 60; p.shield += 60; p.aegisCdMax *= 0.8; },
    },
  ];

  const SYNERGY_HINTS = {};
  for (const ev of EVOLUTIONS) {
    const entries = Object.entries(ev.req);
    for (const [k, need] of entries) {
      const other = entries.find(x => x[0] !== k);
      const otherUp = UPGRADES.find(u => u.id === other[0]);
      if (!SYNERGY_HINTS[k]) SYNERGY_HINTS[k] = [];
      SYNERGY_HINTS[k].push({ evo: ev, need, partnerName: otherUp.name, partnerNeed: other[1] });
    }
  }

  const HEAL_UPGRADE = {
    id: 'heal', icon: '✚', name: '白米饭加餐',
    desc: '回复 50% 生命与护盾，全武器伤害 +12%', max: Infinity,
    apply: p => {
      p.hp = Math.min(p.maxHp, p.hp + p.maxHp * 0.5);
      p.shield = Math.min(Math.max(p.maxShield, p.shield), p.shield + p.maxShield * 0.5);
      p.dmg *= 1.12;
    },
  };

  const OVERCLOCK_UPGRADES = [
    {
      id: 'overclock_dmg', icon: '✦', name: '超限火力', rarity: 'overclock', max: Infinity,
      desc: '【超限突破】全武器与技能伤害 +18%',
      apply: p => { p.dmg *= 1.18; },
    },
    {
      id: 'overclock_haste', icon: '⚡', name: '超限急速', rarity: 'overclock', max: Infinity,
      desc: '【超限突破】射速 +12%，护盾与终极技冷却缩短 8%',
      apply: p => { p.fireInterval *= 0.89; p.ultCdMax *= 0.92; p.aegisCdMax *= 0.92; },
    },
  ];

  const CELL = 64;
  const SPAWN_CAP = 390;
  const MAX_ENEMIES = 450, MAX_PARTICLES = 700, MAX_GEMS = 400, MAX_TEXTS = 80;
  const cellKey = (cx, cy) => (cx + 32768) * 65536 + (cy + 32768);

  function calcXpNext(lv) {
    if (lv < 10) return Math.floor(6 + lv * 4.8 + lv * lv * 0.42);
    if (lv < 28) return Math.floor(58 + lv * 14 + Math.pow(lv - 9, 1.56) * 4.8);
    return Math.floor(1180 + (lv - 28) * 66 + Math.pow(lv - 28, 1.24) * 11);
  }

  function resolveHeroId(raw) {
    if (HEROES[raw]) return raw;
    if (HERO_ALIASES[raw]) return HERO_ALIASES[raw];
    return 'gemini';
  }

  function createGame(opts) {
    opts = opts || {};
    const sd = opts.saveData && typeof opts.saveData === 'object' ? opts.saveData : null;
    const seed = sd && sd.seed != null ? sd.seed >>> 0 : (opts.seed != null ? opts.seed >>> 0 : (Math.random() * 4294967296) >>> 0);
    const rand = mulberry32(seed);
    const rr = (a, b) => a + (b - a) * rand();
    const spawnRadius = (sd && sd.spawnRadius) || opts.spawnRadius || 760;
    const heroId = resolveHeroId((sd && sd.heroId) || opts.heroId);
    const gameMode = GAME_MODES[(sd && sd.gameMode) || opts.gameMode] ? ((sd && sd.gameMode) || opts.gameMode) : 'normal';
    const GM = GAME_MODES[gameMode];
    const difficulty = DIFFICULTIES[(sd && sd.difficulty) || opts.difficulty] ? ((sd && sd.difficulty) || opts.difficulty) : 'standard';
    const DIFF = DIFFICULTIES[difficulty];
    const coopCfg = sd
      ? (sd.coop && Array.isArray(sd.players) && sd.players.length > 1
          ? { allies: sd.players.slice(1).map(p => ({ heroId: p.heroId, bot: !!p.bot })) }
          : null)
      : (opts.coop && typeof opts.coop === 'object' ? opts.coop : (opts.coop ? {} : null));
    const isCoop = !!coopCfg;
    const H = HEROES[heroId];

    function makePlayerState(hid, id, x, y, meta, isBot) {
      const hero = HEROES[hid];
      const hs = hero.stats;
      const baseShield = hs.baseShield || Math.round(hs.hp * 0.42);
      const p = {
        id, heroId: hid, bot: !!isBot,
        x, y, r: 14, hp: hs.hp, maxHp: hs.hp, shield: baseShield, maxShield: baseShield,
        shieldRegenMult: hs.shieldRegenMult || 1, noHitTime: 0,
        speed: hs.speed * GM.speedMult, dmg: hs.dmg, fireInterval: hs.fireInterval, fireCd: 0,
        multishot: hs.multishot, pierce: hs.pierce, bulletSpeed: hs.bulletSpeed,
        spread: hs.spread, bulletLife: hs.bulletLife, splashR: hs.splashR, homing: hs.homing,
        critChance: hs.critChance, critMult: hs.critMult,
        knockMult: hs.knockMult, dmgTakenMult: hs.dmgTakenMult,
        xpGainMult: (hs.xpGainMult || 1) * GM.xpMult * DIFF.xpMult,
        magnet: hs.magnet || 95, orbitCount: hero.startUpgrades.orbit || 0, orbitAngle: 0, blades: [],
        novaLevel: 0, novaCd: 0, regen: 0, chain: hero.startUpgrades.chain || 0,
        droneCount: 0, droneCd: 0, drones: [],
        meteorLevel: 0, meteorCd: 0,
        visionLevel: 0, fovMult: 1,
        aegisCd: 0, aegisCdMax: 9.0, aegisTimer: 0, aegisMax: 2.6, aegisStored: 0,
        aegisLevel: 0, aegisPlates: [], aegisOrbAngle: 0, evoAegisPulseCd: 0,
        evoRail: false, evoStorm: false, evoBlades: false, evoNova: false, evoAegis: false,
        shotCount: 0,
        iframes: 0, dashCd: 0, dashTime: 0, dashBuff: 0,
        ultCd: hs.ultCdMax * 0.4, ultCdMax: hs.ultCdMax,
        sanctuaryTimer: 0, sanctuaryTick: 0,
        claudeDomainTimer: 0, claudeDomainTick: 0,
        overdrive: 0,
        dirX: 1, dirY: 0, aim: 0, moving: false,
        rerolls: 2,
        upgradeLevels: Object.assign({}, hero.startUpgrades),
        pendingChoices: null, pendingLevels: 0,
        downed: false, reviveProgress: 0,
      };
      if (meta && typeof meta === 'object') {
        for (const m of META_SHOP) {
          const lv = Math.min(m.max, Math.max(0, meta[m.id] | 0));
          if (lv > 0) m.apply(p, lv, p);
        }
      }
      return p;
    }

    const spawnPts = [[-44, 0], [44, 0], [0, -44], [0, 44]];
    const alliesCfg = coopCfg
      ? (Array.isArray(coopCfg.allies)
          ? coopCfg.allies.slice(0, 3)
          : [{ heroId: coopCfg.p2HeroId || heroId, meta: coopCfg.p2Meta || opts.meta, bot: !!coopCfg.botAlly }])
      : [];
    const p1 = makePlayerState(heroId, 1, isCoop ? spawnPts[0][0] : 0, isCoop ? spawnPts[0][1] : 0, opts.meta, false);
    const players = [p1];
    for (let i = 0; i < alliesCfg.length; i++) {
      const ac = alliesCfg[i] || {};
      const pt = spawnPts[i + 1] || [0, 44];
      players.push(makePlayerState(resolveHeroId(ac.heroId || heroId), i + 2, pt[0], pt[1], ac.meta || opts.meta, !!ac.bot));
    }
    const p2 = players[1] || null;

    const S = {
      seed, heroId, gameMode, difficulty, spawnRadius, coop: isCoop, time: 0, phase: 'play', kills: 0, score: 0, level: 1, xp: 0, xpNext: 6,
      combo: 0, comboTimer: 0, maxCombo: 0, rerolls: p1.rerolls,
      events: [], choices: null, upgradeLevels: p1.upgradeLevels,
      enemies: [], bullets: [], ebullets: [], gems: [], particles: [], texts: [], bolts: [], novas: [],
      beams: [], strikes: [],
      spawnAcc: 0, bossTimer: GM.firstBossAt, bossCount: 0, boss: null, swarmTimer: 52, eliteTimer: 40,
      anomalyTimer: 48, anomalyIdx: 0, zone: null, meteorRain: null,
      dmgStats: { main: 0, orbit: 0, chain: 0, nova: 0, aegis: 0, meteor: 0, ult: 0, drone: 0 },
      reflectedCount: 0, beaconsDone: 0, goldfishKilled: 0, bossesKilled: 0,
      newAchievements: [],
      nextId: 1, shake: 0,
      player: p1,
      ally: p2,
      players,
    };
    const P = S.player;
    const unlockedAchSet = new Set(Array.isArray(opts.unlockedAch) ? opts.unlockedAch : []);
    function checkAchievements() {
      for (const ach of ACHIEVEMENTS) {
        if (!unlockedAchSet.has(ach.id) && ach.check(S)) {
          unlockedAchSet.add(ach.id);
          S.newAchievements.push(ach);
          emit('achievement', { id: ach.id, icon: ach.icon, name: ach.name, desc: ach.desc, reward: ach.reward });
        }
      }
    }
    const spawnQueue = [];
    const grid = new Map();
    const tmp = [], tmpChain = [], tmpSplash = [];

    const emit = (type, data) => { S.events.push(Object.assign({ type }, data)); };
    const effDmg = pl => (pl || P).dmg * (1 + (S.level - 1) * 0.032);
    function livingPlayers() {
      if (!S.coop) return S.players;
      const a = S.players.filter(p => !p.downed);
      return a.length ? a : S.players;
    }
    function targetPlayer(x, y) {
      if (!S.coop) return P;
      const alive = livingPlayers();
      let best = alive[0], bd = Infinity;
      for (const p of alive) {
        const d = (p.x - x) ** 2 + (p.y - y) ** 2;
        if (d < bd) { bd = d; best = p; }
      }
      return best;
    }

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
    const coopHpMult = isCoop ? (1 + (players.length - 1) * 0.35) : 1;
    const coopSpawnMult = isCoop ? (1 + (players.length - 1) * 0.24) : 1;
    const maxFovMult = () => {
      let m = 1;
      for (const pl of S.players) if ((pl.fovMult || 1) > m) m = pl.fovMult;
      return m;
    };
    const effSpawnR = () => (S.spawnRadius || spawnRadius) * (1 + (maxFovMult() - 1) * 0.65);
    const hpScale = () => (1 + S.time / 48 * 0.38 + Math.pow(S.time / 270, 1.75)) * DIFF.hpMult * GM.hpMult * coopHpMult;
    const dmgScale = () => (1 + S.time / 120 * 0.24 + Math.pow(S.time / 360, 1.45)) * DIFF.dmgMult;
    function spawnEnemy(type, x, y, elite) {
      const T = ENEMY_TYPES[type];
      if (S.enemies.length + spawnQueue.length >= MAX_ENEMIES) {
        if (!T.boss && !elite && !T.golden) return null;
        const idx = S.enemies.findIndex(q => !q.boss && !q.golden);
        if (idx >= 0) S.enemies.splice(idx, 1);
      }
      const sc = T.boss
        ? (1 + S.bossCount * 0.72 + Math.pow(S.time / 300, 1.4) * 0.6) * DIFF.hpMult * GM.hpMult * coopHpMult
        : hpScale();
      const mult = elite ? 3.1 : 1;
      const e = {
        id: S.nextId++, type, x, y, kx: 0, ky: 0,
        r: T.r * (elite ? 1.28 : 1),
        hp: T.hp * sc * mult, maxHp: T.hp * sc * mult,
        shieldHp: T.shielded ? 36 * sc * mult : 0, maxShieldHp: T.shielded ? 36 * sc * mult : 0,
        speed: T.speed * DIFF.speedMult * (T.boss ? 1 + Math.min(S.time / 600, 0.22) : 1 + Math.min(S.time / 480, 0.62)) * (elite ? 1.1 : 1),
        dmg: T.dmg * dmgScale() * (elite ? 1.28 : 1),
        xp: T.xp * (elite ? 5 : 1),
        color: elite ? '#ffd166' : T.color,
        boss: !!T.boss, bossVariant: T.boss ? ((S.bossCount % 2) + 1) : 0,
        elite: !!elite, ranged: !!T.ranged, split: !!T.split, charger: !!T.charger, shielded: !!T.shielded,
        golden: !!T.golden, fleeTimer: T.golden ? 22 : 0, wanderDir: rand() < 0.5 ? 1 : -1,
        cd: rr(1, 2.5), flash: 0, orbCd: 0, aegisTick: 0, aegisHitCd: 0, dead: false, rot: rr(0, 6.28),
        attackN: 0, charge: 0, windup: 0, cvx: 0, cvy: 0,
        laserWarmup: 0, laserActive: 0, laserAngle: 0,
      };
      if (e.boss && e.bossVariant === 2) e.color = '#c77dff';
      spawnQueue.push(e);
      return e;
    }
    function ringPos(extra) {
      const a = rr(0, Math.PI * 2), d = effSpawnR() + rr(0, extra || 120);
      const alive = S.coop ? livingPlayers() : null;
      const anchor = alive ? alive[(S.nextId + S.enemies.length) % alive.length] : P;
      return [anchor.x + Math.cos(a) * d, anchor.y + Math.sin(a) * d];
    }
    function pickType() {
      const t = S.time;
      const w = [
        ['grunt', 10],
        ['runner', t > 20 ? 6 : 0],
        ['spitter', t > 45 ? 3.5 : 0],
        ['charger', t > 55 ? 3.2 : 0],
        ['splitter', t > 75 ? 4 : 0],
        ['shielder', t > 85 ? 2.8 : 0],
        ['tank', t > 100 ? 2.5 + t / 200 : 0],
      ];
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
    function damage(e, amt, kx, ky, isCrit, src, pl) {
      if (e.dead) return;
      const atkP = pl || P;
      const preTotal = Math.max(0, e.hp) + Math.max(0, e.shieldHp);
      const key = src && S.dmgStats[src] != null ? src : 'main';
      S.dmgStats[key] += Math.min(Math.max(0, amt), preTotal);
      let rem = amt;
      if (e.shieldHp > 0) {
        const ab = Math.min(e.shieldHp, rem);
        e.shieldHp -= ab;
        rem -= ab;
      }
      e.hp -= rem;
      e.flash = 0.08;
      if (!e.boss) {
        const km = e.elite ? 0.45 : atkP.knockMult;
        e.kx += (kx || 0) * km; e.ky += (ky || 0) * km;
      }
      const critColor = isCrit || amt > effDmg(atkP) * 1.4 ? '#ffd166' : (e.shieldHp > 0 && rem <= 0 ? '#38bdf8' : '#ffffff');
      floatText(e.x + rr(-8, 8), e.y - e.r, Math.max(1, Math.round(amt)), critColor, isCrit || amt > effDmg(atkP) * 1.4);
      emit('hit', { x: e.x, y: e.y });
      if (e.hp <= 0) killEnemy(e);
    }
    function dropGem(x, y, v, kind) {
      kind = kind || 'xp';
      v = Number.isFinite(v) ? v : 1;
      if (S.gems.length >= MAX_GEMS) {
        if (kind !== 'xp') {
          let fi = -1, fd = -1;
          for (let i = 0; i < S.gems.length; i++) {
            const g = S.gems[i];
            if (g.kind !== 'xp') continue;
            const d = (g.x - P.x) ** 2 + (g.y - P.y) ** 2;
            if (d > fd) { fd = d; fi = i; }
          }
          if (fi < 0) return;
          const lost = S.gems[fi].v;
          S.gems.splice(fi, 1);
          const near = S.gems.find(g => g.kind === 'xp');
          if (near) near.v += lost;
        } else {
          let fi = -1, fd = -1;
          for (let i = 0; i < S.gems.length; i++) {
            const g = S.gems[i];
            if (g.kind !== 'xp') continue;
            const d = (g.x - P.x) ** 2 + (g.y - P.y) ** 2;
            if (d > fd) { fd = d; fi = i; }
          }
          if (fi < 0) return;
          v += S.gems[fi].v;
          S.gems.splice(fi, 1);
        }
      }
      S.gems.push({ x: x + rr(-10, 10), y: y + rr(-10, 10), v, kind, mag: false, spd: 0, t: rr(0, 6) });
    }
    function killEnemy(e) {
      e.dead = true;
      S.kills++;
      S.combo++; S.comboTimer = 2.8;
      if (S.combo > S.maxCombo) S.maxCombo = S.combo;
      const comboMult = 1 + Math.min(S.combo, 100) * 0.005;
      S.score += Math.round(Math.max(e.xp, 0.5) * 10 * (1 + S.time / 120) * comboMult);
      const ultCut = e.boss ? 6 : e.elite ? 1.5 : 0.22;
      for (const pl of S.players) if (!pl.downed) pl.ultCd = Math.max(0, pl.ultCd - ultCut);
      burst(e.x, e.y, e.color, e.boss ? 120 : e.elite ? 36 : 12, e.boss ? 520 : e.elite ? 360 : 240);

      let v = e.xp > 0 ? Math.max(1, Math.round(e.xp * (1 + S.time / 135 + Math.pow(S.time / 340, 1.3)))) : 0;
      while (v > 0) { const g = v >= 100 ? 100 : v >= 25 ? 25 : v >= 5 ? 5 : 1; dropGem(e.x, e.y, g, 'xp'); v -= g; }
      if (e.elite) {
        dropGem(e.x, e.y, 1, 'chest');
      } else if (!e.boss) {
        const r = rand();
        if (r < 0.011) dropGem(e.x, e.y, 20, 'heart');
        else if (r < 0.0145) dropGem(e.x, e.y, 1, 'magnet_orb');
        else if (r < 0.0185) dropGem(e.x, e.y, 1, 'overdrive');
      }
      if (e.golden) {
        S.goldfishKilled++; S.score += 1500;
        dropGem(e.x, e.y, 1, 'chest');
        dropGem(e.x, e.y, 1, 'overdrive');
        floatText(e.x, e.y - 24, '黄金算力鱼 +1500!', '#fde047', true);
      }
      if (e.split) for (let i = 0; i < 3; i++) spawnEnemy('mini', e.x + rr(-12, 12), e.y + rr(-12, 12));
      if (e.boss) {
        S.boss = null; S.bossesKilled++; S.score += 5000;
        for (const pl of S.players) {
          if (pl.downed) continue;
          pl.hp = Math.min(pl.maxHp, pl.hp + pl.maxHp * 0.5);
          pl.ultCd *= 0.5;
        }
        S.ebullets.length = 0;
        dropGem(e.x, e.y, 1, 'chest');
        S.shake = Math.max(S.shake, 24);
        emit('bossDown', { x: e.x, y: e.y });
      } else emit('kill', { x: e.x, y: e.y, elite: e.elite });
    }
    function hurtPlayer(pl, d) {
      if (typeof pl === 'number') { d = pl; pl = P; }
      if (!pl || pl.downed || pl.iframes > 0 || S.phase !== 'play') return;
      d *= pl.dmgTakenMult * (pl.aegisTimer > 0 ? 0.48 : 1);
      pl.noHitTime = 0;
      const hadShield = pl.shield > 0;
      if (hadShield) {
        const ab = Math.min(pl.shield, d);
        pl.shield -= ab;
        d -= ab;
        if (pl.shield <= 0.01) {
          pl.shield = 0;
          S.novas.push({
            x: pl.x, y: pl.y, r: 10, maxR: 155,
            dmg: effDmg(pl) * 2.6 + pl.maxShield * 0.45, pctHp: 0.16,
            color: '#38bdf8', ownerIdx: pl.id - 1, hit: new Set(),
          });
          emit('nova', {});
        }
        if (d <= 0.01) {
          pl.iframes = 0.45; S.shake = Math.max(S.shake, 5);
          burst(pl.x, pl.y, '#38bdf8', 12, 200);
          emit('hurt', { dmg: 0, shielded: true, playerId: pl.id });
          return;
        }
      }
      pl.hp -= d; pl.iframes = 0.7; S.shake = Math.max(S.shake, 10);
      burst(pl.x, pl.y, '#ff3355', 16, 260);
      emit('hurt', { dmg: d, playerId: pl.id });
      if (pl.hp <= 0) {
        pl.hp = 0;
        if (S.coop) {
          pl.downed = true;
          pl.reviveProgress = 0;
          pl.aegisTimer = 0;
          pl.sanctuaryTimer = 0;
          burst(pl.x, pl.y, HEROES[pl.heroId].color, 44, 340);
          floatText(pl.x, pl.y - 26, `${pl.id}P 破防待救援!`, '#ff4d6d', true);
          emit('downed', { playerId: pl.id, heroId: pl.heroId });
          if (S.players.every(x => x.downed)) {
            S.phase = 'dead';
            burst(pl.x, pl.y, HEROES[S.heroId].color, 160, 600);
            emit('dead', { heroId: S.heroId });
          }
        } else {
          S.phase = 'dead';
          burst(pl.x, pl.y, H.color, 160, 600);
          emit('dead', { heroId: S.heroId });
        }
      }
    }
    function chainLightning(from, jumps, pl) {
      const atkP = pl || P;
      const hit = new Set([from.id]);
      const radius = (atkP.heroId === 'deepseek' ? 245 : 210) + (atkP.evoStorm ? 55 : 0);
      const jumpDmg = effDmg(atkP) * (0.9 + atkP.chain * 0.1);
      let cur = from;
      for (let j = 0; j < jumps; j++) {
        gridQuery(cur.x, cur.y, radius, tmpChain);
        let best = null, bd = radius * radius;
        for (const e of tmpChain) {
          if (hit.has(e.id)) continue;
          const d = (e.x - cur.x) ** 2 + (e.y - cur.y) ** 2;
          if (d < bd) { bd = d; best = e; }
        }
        if (!best) break;
        hit.add(best.id);
        S.bolts.push({ x1: cur.x, y1: cur.y, x2: best.x, y2: best.y, life: 0.18, seed: rand(), color: atkP.heroId === 'deepseek' ? '#38bdf8' : '#c084fc' });
        damage(best, jumpDmg, 0, 0, false, 'chain', atkP);
        cur = best;
      }
      emit('zap', {});
    }
    function nearestEnemy(range, ox, oy) {
      ox = ox == null ? P.x : ox; oy = oy == null ? P.y : oy;
      let best = null, bd = range * range;
      for (const e of S.enemies) {
        if (e.dead) continue;
        const d = (e.x - ox) ** 2 + (e.y - oy) ** 2;
        if (d < bd) { bd = d; best = e; }
      }
      return best;
    }
    function spawnReflectedBolt(ox, oy, evx, evy, twin, pl) {
      const atkP = pl || P;
      const tgt = nearestEnemy(560, ox, oy);
      let a = tgt ? Math.atan2(tgt.y - oy, tgt.x - ox) : Math.atan2(-(evy || 0), -(evx || 1));
      const count = twin ? 2 : 1;
      for (let i = 0; i < count; i++) {
        const ang = a + (twin ? (i === 0 ? -0.14 : 0.14) : 0);
        S.bullets.push({
          x: ox, y: oy, vx: Math.cos(ang) * 760, vy: Math.sin(ang) * 760,
          life: 1.1, pierce: 2, homing: 6.0, dmgMult: 1.7 + atkP.aegisLevel * 0.3, splashR: 0,
          shape: HEROES[atkP.heroId].bulletShape, color: twin ? '#fde047' : '#2dd4bf', reflected: true,
          src: 'aegis', ownerIdx: atkP.id - 1, hit: [],
        });
      }
    }
    function triggerAegis(pl) {
      pl = pl || P;
      pl.aegisCd = pl.aegisCdMax;
      pl.aegisTimer = pl.aegisMax;
      pl.aegisStored = 0;
      const cap = Math.max(pl.maxShield * 1.45, pl.maxHp * 0.75) + pl.aegisLevel * 18;
      pl.shield = Math.min(cap, pl.shield + 36 + Math.round(pl.maxShield * 0.28) + pl.aegisLevel * 12);
      burst(pl.x, pl.y, '#2dd4bf', 28, 280);
      emit('aegis', { playerId: pl.id });
    }
    function triggerUltimate(pl) {
      pl = pl || P;
      pl.ultCd = pl.ultCdMax;
      pl.iframes = Math.max(pl.iframes, 1.0);
      S.shake = Math.max(S.shake, 16);
      emit('ult', { heroId: pl.heroId, playerId: pl.id });
      const baseD = effDmg(pl);
      const oIdx = pl.id - 1;

      if (pl.heroId === 'gemini') {
        const a = pl.aim;
        const len = 900, halfW = 46;
        S.beams.push({ x: pl.x, y: pl.y, a, len, w: halfW, life: 0.55, max: 0.55, color: '#c084fc' });
        const cos = Math.cos(a), sin = Math.sin(a);
        for (const e of S.enemies) {
          if (e.dead) continue;
          const dx = e.x - pl.x, dy = e.y - pl.y;
          const proj = dx * cos + dy * sin;
          const perp = Math.abs(-dx * sin + dy * cos);
          if (proj > -40 && proj < len + e.r && perp < halfW + e.r) {
            damage(e, baseD * 7.5, cos * 220, sin * 220, true, 'ult', pl);
          }
        }
        for (let i = 0; i < 18; i++) {
          const ma = a + (i / 18 - 0.5) * Math.PI * 1.4;
          S.bullets.push({
            x: pl.x, y: pl.y, vx: Math.cos(ma) * 580, vy: Math.sin(ma) * 580,
            life: 1.6, pierce: 1, homing: 6.5, dmgMult: 1.8, splashR: 0,
            shape: 'star', color: i % 2 === 0 ? '#f472b6' : '#fde047', src: 'ult', ownerIdx: oIdx, hit: [],
          });
        }
        compact(S.ebullets, b => (b.x - pl.x) ** 2 + (b.y - pl.y) ** 2 > 240 * 240);
        burst(pl.x, pl.y, '#c084fc', 42, 420);
      } else if (pl.heroId === 'gpt') {
        S.novas.push({ x: pl.x, y: pl.y, r: 10, maxR: 360, dmg: baseD * 8.5, color: '#a78bfa', src: 'ult', ownerIdx: oIdx, hit: new Set() });
        for (let i = 0; i < 8; i++) {
          const a = i / 8 * Math.PI * 2 + 0.2;
          S.bullets.push({
            x: pl.x, y: pl.y, vx: Math.cos(a) * 620, vy: Math.sin(a) * 620,
            life: 0.9, pierce: 3, homing: 0, dmgMult: 2.5, splashR: 36,
            shape: 'code', color: '#fde047', src: 'ult', ownerIdx: oIdx, hit: [],
          });
        }
        compact(S.ebullets, b => (b.x - pl.x) ** 2 + (b.y - pl.y) ** 2 > 340 * 340);
        pl.shield = Math.min(Math.max(pl.maxShield, pl.maxHp * 0.6), pl.shield + 45);
        burst(pl.x, pl.y, '#a78bfa', 54, 460);
      } else if (pl.heroId === 'deepseek') {
        pl.sanctuaryTimer = 4.5;
        pl.sanctuaryTick = 0;
        compact(S.ebullets, b => (b.x - pl.x) ** 2 + (b.y - pl.y) ** 2 > 230 * 230);
        burst(pl.x, pl.y, '#38bdf8', 48, 380);
      } else if (pl.heroId === 'claude') {
        pl.claudeDomainTimer = 5.0;
        pl.claudeDomainTick = 0;
        compact(S.ebullets, b => (b.x - pl.x) ** 2 + (b.y - pl.y) ** 2 > 240 * 240);
        for (const ally of S.players) {
          if (ally.downed) continue;
          if ((ally.x - pl.x) ** 2 + (ally.y - pl.y) ** 2 <= 260 * 260) {
            ally.hp = Math.min(ally.maxHp, ally.hp + ally.maxHp * 0.18);
            const cap = Math.max(ally.maxShield, ally.maxHp * 0.6);
            ally.shield = Math.min(cap, ally.shield + Math.max(18, Math.round(ally.maxShield * 0.35)));
          }
        }
        burst(pl.x, pl.y, '#fb923c', 52, 400);
      }
    }
    function evoEligibleFor(pl, ev) {
      if ((pl.upgradeLevels[ev.id] || 0) > 0) return false;
      for (const [k, v] of Object.entries(ev.req)) if ((pl.upgradeLevels[k] || 0) < v) return false;
      return true;
    }
    function upgradeHintFor(pl, u) {
      const hs = SYNERGY_HINTS[u.id];
      if (!hs) return '';
      for (const h of hs) {
        if ((pl.upgradeLevels[h.evo.id] || 0) > 0) continue;
        return `共鸣「${h.evo.name}」需 ${h.partnerName} Lv.${h.partnerNeed}`;
      }
      return '';
    }
    function rollChoicesFor(pl, chestBonus) {
      pl = pl || P;
      const evos = EVOLUTIONS.filter(ev => evoEligibleFor(pl, ev));
      const avail = UPGRADES.filter(u => (pl.upgradeLevels[u.id] || 0) < u.max);
      for (let i = avail.length - 1; i > 0; i--) { const j = (rand() * (i + 1)) | 0; [avail[i], avail[j]] = [avail[j], avail[i]]; }
      const pick = [];
      if (evos.length) pick.push(evos[(rand() * evos.length) | 0]);
      for (const u of avail) { if (pick.length >= 3) break; pick.push(u); }
      if (pick.length < 3) pick.push(HEAL_UPGRADE);
      for (const oc of OVERCLOCK_UPGRADES) {
        if (pick.length >= 3) break;
        pick.push(oc);
      }
      return pick.map(u => ({
        id: u.id, icon: u.icon, name: u.name, desc: u.desc,
        rarity: u.rarity || (chestBonus ? 'rare' : 'common'),
        hint: u.rarity === 'evo' ? '武器超限觉醒' : (u.rarity === 'overclock' ? '后期超限强化' : upgradeHintFor(pl, u)),
        level: (pl.upgradeLevels[u.id] || 0) + 1,
      }));
    }
    function queueCoopUpgrade(chestBonus) {
      for (const pl of S.players) {
        if (!pl.downed) pl.iframes = Math.max(pl.iframes, 2.0);
        if (!pl.pendingChoices) pl.pendingChoices = rollChoicesFor(pl, chestBonus);
        else pl.pendingLevels++;
      }
      S.choices = P.pendingChoices;
    }
    function checkLevel() {
      if (S.phase === 'play' && S.xp >= S.xpNext) {
        S.xp -= S.xpNext; S.level++;
        S.xpNext = calcXpNext(S.level);
        for (const pl of S.players) {
          if (!pl.downed) {
            pl.maxShield += 3;
            pl.shield = Math.min(Math.max(pl.maxShield, pl.shield), pl.shield + 3);
          }
        }
        if (S.coop) {
          queueCoopUpgrade(false);
          emit('levelup', { level: S.level, coop: true });
        } else {
          S.phase = 'levelup'; S.choices = rollChoicesFor(P, false);
          emit('levelup', { level: S.level });
        }
      }
    }

    // ---------- 主更新 ----------
    function update(dt, input, allyInput) {
      S.events.length = 0;
      if (S.phase !== 'play') { updateFx(dt * (S.phase === 'dead' ? 1 : 0)); return; }
      dt = Math.min(dt, 1 / 20);
      input = input || {};
      const inputs = [input];
      for (let i = 1; i < S.players.length; i++) {
        const pl = S.players[i];
        let ai = null;
        if (Array.isArray(allyInput)) ai = allyInput[i - 1] || null;
        else if (i === 1 && allyInput) ai = allyInput;
        if (!ai && (pl.bot || (S.coop && coopCfg && coopCfg.botAlly && i === 1))) ai = autopilotFor(S, pl);
        inputs.push(ai || {});
      }
      S.time += dt;

      if (S.combo > 0) {
        S.comboTimer -= dt;
        if (S.comboTimer <= 0) S.combo = 0;
      }

      const feverMult = S.combo >= 50 ? 1.1 : 1;

      // 玩家移动 / 冲刺 / 棱镜护盾 / 终极技 / 队友救援
      for (let pi = 0; pi < S.players.length; pi++) {
        const pl = S.players[pi];
        const ph = HEROES[pl.heroId];
        const inp = inputs[pi] || {};
        if (pl.overdrive > 0) pl.overdrive = Math.max(0, pl.overdrive - dt);
        if (pl.dashBuff > 0) pl.dashBuff = Math.max(0, pl.dashBuff - dt);
        pl.dashCd -= dt; pl.iframes -= dt;
        pl.aegisCd = Math.max(0, pl.aegisCd - dt);
        pl.ultCd = Math.max(0, pl.ultCd - dt);

        if (pl.downed) {
          pl.moving = false;
          pl.blades.length = 0;
          pl.aegisPlates.length = 0;
          pl.drones.length = 0;
          let rescuerNear = false;
          for (const other of S.players) {
            if (other === pl || other.downed) continue;
            if ((other.x - pl.x) ** 2 + (other.y - pl.y) ** 2 <= 78 * 78) { rescuerNear = true; break; }
          }
          if (rescuerNear) {
            pl.reviveProgress += dt;
            if (pl.reviveProgress >= 2.5) {
              pl.downed = false;
              pl.reviveProgress = 0;
              pl.hp = Math.round(pl.maxHp * 0.6);
              pl.iframes = 2.0;
              S.novas.push({ x: pl.x, y: pl.y, r: 10, maxR: 155, dmg: effDmg(pl) * 2.5, color: '#5dff9a', src: 'nova', ownerIdx: pi, hit: new Set() });
              burst(pl.x, pl.y, '#5dff9a', 32, 260);
              floatText(pl.x, pl.y - 28, `${pl.id}P 救援复活!`, '#5dff9a', true);
              emit('revive', { playerId: pl.id, heroId: pl.heroId });
            }
          } else {
            pl.reviveProgress = Math.max(0, pl.reviveProgress - dt * 0.35);
          }
          continue;
        }

        const odSpeed = pl.overdrive > 0 ? 1.22 : 1;
        let mx = inp.mx || 0, my = inp.my || 0;
        const ml = Math.hypot(mx, my);
        if (ml > 1) { mx /= ml; my /= ml; }
        pl.moving = ml > 0.05;
        if (pl.moving) { const l = Math.hypot(mx, my); pl.dirX = mx / l; pl.dirY = my / l; }

        if (inp.dash && pl.dashCd <= 0) {
          pl.dashTime = 0.18; pl.dashCd = 1.1; pl.iframes = Math.max(pl.iframes, 0.32);
          if (pl.heroId === 'gemini') pl.dashBuff = 1.5;
          if (pl.heroId === 'gpt') {
            S.novas.push({ x: pl.x, y: pl.y, r: 10, maxR: 120, dmg: effDmg(pl) * 2.8, color: '#a78bfa', src: 'main', ownerIdx: pi, hit: new Set() });
          }
          emit('dash', { playerId: pl.id }); burst(pl.x, pl.y, ph.color, 16, 200);
        }
        if (inp.shield && pl.aegisCd <= 0) triggerAegis(pl);
        if (inp.ult && pl.ultCd <= 0) triggerUltimate(pl);

        const effSpeed = pl.speed * feverMult * odSpeed;
        if (pl.dashTime > 0) {
          pl.dashTime -= dt;
          pl.x += pl.dirX * effSpeed * 3.4 * dt; pl.y += pl.dirY * effSpeed * 3.4 * dt;
          if (S.particles.length < MAX_PARTICLES) S.particles.push({ x: pl.x, y: pl.y, vx: 0, vy: 0, life: 0.3, max: 0.3, color: ph.color, size: 6 });
        } else { pl.x += mx * effSpeed * dt; pl.y += my * effSpeed * dt; }

        if (pl.regen > 0) pl.hp = Math.min(pl.maxHp, pl.hp + pl.regen * dt);
        pl.noHitTime += dt;
        if (pl.maxShield > 0 && pl.shield < pl.maxShield) {
          if (pl.noHitTime >= 3.2) {
            pl.shield = Math.min(pl.maxShield, pl.shield + (8 + pl.maxShield * 0.14) * pl.shieldRegenMult * dt);
          } else if (pl.noHitTime >= 0.75) {
            pl.shield = Math.min(pl.maxShield, pl.shield + (1.8 + pl.maxShield * 0.032) * pl.shieldRegenMult * dt);
          }
        }

        // 棱镜护盾激活状态
        if (pl.aegisTimer > 0) {
          pl.aegisTimer -= dt;
          const domeR = 56 + (pl.evoAegis ? 12 : 0);
          for (const eb of S.ebullets) {
            if (eb.life <= 0) continue;
            const dx = eb.x - pl.x, dy = eb.y - pl.y, rs = domeR + eb.r;
            if (dx * dx + dy * dy <= rs * rs) {
              eb.life = 0;
              pl.aegisStored += 1;
              S.reflectedCount++;
              spawnReflectedBolt(eb.x, eb.y, eb.vx, eb.vy, pl.evoAegis, pl);
              emit('zap', {});
            }
          }
          for (const e of S.enemies) {
            if (e.dead) continue;
            const dx = e.x - pl.x, dy = e.y - pl.y, rs = domeR + e.r;
            const d2 = dx * dx + dy * dy;
            if (d2 <= rs * rs) {
              const d = Math.sqrt(d2) || 1, ux = dx / d, uy = dy / d;
              if (!e.boss) { e.kx += ux * 420 * dt; e.ky += uy * 420 * dt; }
              if (e.aegisTick <= 0) {
                e.aegisTick = 0.2;
                pl.aegisStored += 0.35;
                damage(e, effDmg(pl) * (0.85 + pl.aegisLevel * 0.25), ux * 180, uy * 180, false, 'aegis', pl);
              }
            }
          }
          if (pl.aegisTimer <= 0) {
            pl.aegisTimer = 0;
            S.novas.push({
              x: pl.x, y: pl.y, r: 16,
              maxR: 195 + pl.aegisLevel * 24 + (pl.evoAegis ? 45 : 0),
              dmg: effDmg(pl) * (3.2 + pl.aegisLevel * 0.65 + Math.min(pl.aegisStored, 14) * 0.42) + pl.maxShield * 0.65,
              pctHp: 0.12 + pl.aegisLevel * 0.02,
              color: '#2dd4bf', src: 'aegis', ownerIdx: pi, hit: new Set(),
            });
            emit('aegisBurst', { playerId: pl.id });
          }
        }

        // 炽天圣盾觉醒脉冲
        if (pl.evoAegis) {
          pl.evoAegisPulseCd -= dt;
          if (pl.evoAegisPulseCd <= 0) {
            pl.evoAegisPulseCd = 3.0;
            S.novas.push({ x: pl.x, y: pl.y, r: 12, maxR: 165, dmg: effDmg(pl) * 2.4, color: '#67e8f9', ownerIdx: pi, hit: new Set() });
            emit('nova', {});
          }
        }

        // 鲸鱼娘：深海思维链风暴
        if (pl.sanctuaryTimer > 0) {
          pl.sanctuaryTimer = Math.max(0, pl.sanctuaryTimer - dt);
          pl.sanctuaryTick -= dt;
          compact(S.ebullets, b => (b.x - pl.x) ** 2 + (b.y - pl.y) ** 2 > 230 * 230);
          if (pl.sanctuaryTick <= 0) {
            pl.sanctuaryTick = 0.22;
            let hits = 0;
            for (const e of S.enemies) {
              if (e.dead) continue;
              if ((e.x - pl.x) ** 2 + (e.y - pl.y) ** 2 < 235 * 235) {
                S.bolts.push({ x1: e.x + rr(-18, 18), y1: e.y - 260, x2: e.x, y2: e.y, life: 0.22, seed: rand(), color: '#38bdf8' });
                damage(e, effDmg(pl) * 2.4, 0, 0, true, 'ult', pl);
                if (++hits >= 2) break;
              }
            }
            if (hits > 0) emit('zap', {});
          }
        }

        // Claude娘：Artifact 宪法向日葵花海领域
        if (pl.claudeDomainTimer > 0) {
          pl.claudeDomainTimer = Math.max(0, pl.claudeDomainTimer - dt);
          pl.claudeDomainTick -= dt;
          compact(S.ebullets, b => (b.x - pl.x) ** 2 + (b.y - pl.y) ** 2 > 180 * 180);
          if (pl.claudeDomainTick <= 0) {
            pl.claudeDomainTick = 0.4;
            for (const ally of S.players) {
              if (ally.downed) continue;
              if ((ally.x - pl.x) ** 2 + (ally.y - pl.y) ** 2 <= 240 * 240) {
                ally.hp = Math.min(ally.maxHp, ally.hp + ally.maxHp * 0.04);
                const shCap = Math.max(ally.maxShield, ally.shield);
                ally.shield = Math.min(shCap, ally.shield + Math.max(4, ally.maxShield * 0.065));
              }
            }
            let burns = 0;
            for (const e of S.enemies) {
              if (e.dead) continue;
              if ((e.x - pl.x) ** 2 + (e.y - pl.y) ** 2 <= 240 * 240) {
                damage(e, effDmg(pl) * 1.55, 0, 0, false, 'ult', pl);
                if (++burns >= 14) break;
              }
            }
            if (burns > 0) emit('heal', {});
          }
        }
      }

      // 战中随机奇点事件（信号信标 / 黄金算力鱼 / 星陨流星雨）
      const anchor = targetPlayer(0, 0);
      S.anomalyTimer -= dt;
      if (S.anomalyTimer <= 0) {
        S.anomalyTimer = 48;
        const kinds = ['beacon', 'goldfish', 'meteor_rain'];
        const kind = kinds[S.anomalyIdx % kinds.length];
        S.anomalyIdx++;
        if (kind === 'beacon') {
          const a = rr(0, Math.PI * 2), d = rr(220, 330);
          S.zone = { x: anchor.x + Math.cos(a) * d, y: anchor.y + Math.sin(a) * d, r: 95, progress: 0, need: 6.0, ttl: 24 };
          emit('anomaly', { kind, title: '信号信标已部署', desc: '进入信标圈占领 6 秒，夺取超频与空投！' });
        } else if (kind === 'goldfish') {
          const a = rr(0, Math.PI * 2), d = rr(320, 420);
          spawnEnemy('goldfish', anchor.x + Math.cos(a) * d, anchor.y + Math.sin(a) * d);
          emit('anomaly', { kind, title: '黄金算力鱼出没!', desc: '限时追击，击杀必掉神秘空投与高额 Token!' });
        } else {
          S.meteorRain = { timer: 6.5, tick: 0 };
          emit('anomaly', { kind, title: '算力过载流星雨', desc: '连续全图星陨轰炸支援 6.5 秒！' });
        }
      }
      if (S.zone) {
        S.zone.ttl -= dt;
        let inZone = 0;
        for (const pl of S.players) {
          if (!pl.downed && Math.hypot(pl.x - S.zone.x, pl.y - S.zone.y) <= S.zone.r) inZone++;
        }
        if (inZone > 0) S.zone.progress += dt * (inZone > 1 ? 1.5 : 1);
        if (S.zone.progress >= S.zone.need) {
          S.beaconsDone++;
          S.score += 1200;
          for (const pl of S.players) if (!pl.downed) pl.overdrive = Math.max(pl.overdrive, 6.0);
          dropGem(S.zone.x, S.zone.y, 1, 'chest');
          for (let i = 0; i < 4; i++) dropGem(S.zone.x, S.zone.y, 25, 'xp');
          burst(S.zone.x, S.zone.y, '#2dd4bf', 38, 320);
          floatText(S.zone.x, S.zone.y - 24, '信标同步完成! +1200', '#2dd4bf', true);
          emit('beaconDone', {});
          S.zone = null;
        } else if (S.zone.ttl <= 0) {
          S.zone = null;
        }
      }
      if (S.meteorRain) {
        S.meteorRain.timer -= dt;
        S.meteorRain.tick -= dt;
        if (S.meteorRain.tick <= 0) {
          S.meteorRain.tick = 0.28;
          let tx = anchor.x + rr(-320, 320), ty = anchor.y + rr(-320, 320);
          if (S.enemies.length > 0 && rand() < 0.7) {
            const pick = S.enemies[(rand() * S.enemies.length) | 0];
            if (pick && !pick.dead && (pick.x - anchor.x) ** 2 + (pick.y - anchor.y) ** 2 < 520 * 520) {
              tx = pick.x + rr(-20, 20); ty = pick.y + rr(-20, 20);
            }
          }
          S.strikes.push({
            x: tx, y: ty, r: 105, timer: 0.44, max: 0.44,
            dmg: effDmg(anchor) * 2.8, color: '#38bdf8', src: 'meteor', ownerIdx: anchor.id - 1, done: false,
          });
        }
        if (S.meteorRain.timer <= 0) S.meteorRain = null;
      }

      // 生成敌人
      const rate = Math.min(1.45 + S.time * 0.044, 17.5) * DIFF.spawnMult * GM.spawnMult * coopSpawnMult;
      S.spawnAcc += rate * dt;
      while (S.spawnAcc >= 1) {
        S.spawnAcc -= 1;
        if (S.enemies.length + spawnQueue.length < SPAWN_CAP) { const [x, y] = ringPos(); spawnEnemy(pickType(), x, y); }
      }
      S.swarmTimer -= dt;
      if (S.swarmTimer <= 0) {
        S.swarmTimer = S.time > 240 ? 44 : 52;
        const n = Math.min(48, 16 + Math.floor(S.time / 32) * 3), base = rr(0, 6.28);
        const sr = effSpawnR();
        for (let i = 0; i < n && S.enemies.length + spawnQueue.length < SPAWN_CAP; i++) {
          const a = base + i / n * Math.PI * 2;
          spawnEnemy('runner', anchor.x + Math.cos(a) * sr, anchor.y + Math.sin(a) * sr);
        }
        emit('swarm', {});
      }
      S.eliteTimer -= dt;
      if (S.eliteTimer <= 0) {
        S.eliteTimer = S.time > 240 ? 32 : 40;
        const eliteCount = (S.time >= 210 || difficulty === 'abyss') ? 2 : 1;
        const etypes = S.time > 85 ? ['charger', 'splitter', 'tank'] : ['charger', 'splitter'];
        for (let i = 0; i < eliteCount; i++) {
          const [x, y] = ringPos(40);
          spawnEnemy(etypes[(rand() * etypes.length) | 0], x, y, true);
        }
        emit('elite', {});
      }
      S.bossTimer -= dt;
      if (S.bossTimer <= 0 && !S.boss) {
        S.bossTimer = GM.bossInterval;
        const [x, y] = ringPos(0);
        S.boss = spawnEnemy('boss', x, y); S.bossCount++;
        emit('boss', { variant: S.boss.bossVariant });
      }
      if (spawnQueue.length) { for (const e of spawnQueue) S.enemies.push(e); spawnQueue.length = 0; }

      // 敌人 AI
      for (const e of S.enemies) {
        if (e.dead) continue;
        e.flash -= dt; e.orbCd -= dt; e.aegisTick -= dt; e.aegisHitCd -= dt;
        e.rot += dt * (e.boss ? 0.8 : 2);
        const tgtP = S.coop ? targetPlayer(e.x, e.y) : P;
        const dx = tgtP.x - e.x, dy = tgtP.y - e.y, d = Math.hypot(dx, dy) || 1;
        const ux = dx / d, uy = dy / d;
        let slow = (tgtP.sanctuaryTimer > 0 && d < 230) ? 0.55 : 1;
        if (tgtP.evoAegis && d < 135) slow *= 0.7;
        let vx = ux * e.speed * slow, vy = uy * e.speed * slow;

        if (e.golden) {
          e.fleeTimer -= dt;
          if (e.fleeTimer <= 0 || d > effSpawnR() * 1.8) { e.dead = true; continue; }
          const awayX = d < 460 ? -ux : 0, awayY = d < 460 ? -uy : 0;
          const tanX = -uy * e.wanderDir, tanY = ux * e.wanderDir;
          const mx0 = awayX * 0.75 + tanX * 0.85, my0 = awayY * 0.75 + tanY * 0.85;
          const ml0 = Math.hypot(mx0, my0) || 1;
          vx = mx0 / ml0 * e.speed * slow;
          vy = my0 / ml0 * e.speed * slow;
        }

        if (e.ranged) {
          if (d < 230) { vx = -ux * e.speed * slow; vy = -uy * e.speed * slow; }
          else if (d < 320) { vx = -uy * e.speed * 0.7 * slow; vy = ux * e.speed * 0.7 * slow; }
          e.cd -= dt;
          if (e.cd <= 0 && d < 520) {
            e.cd = rr(1.8, 2.8);
            S.ebullets.push({ x: e.x, y: e.y, vx: ux * 280, vy: uy * 280, r: 6, life: 5, dmg: 12 * dmgScale() });
            emit('spit', {});
          }
        }
        if (e.charger) {
          if (e.windup > 0) {
            e.windup -= dt; vx = 0; vy = 0;
            if (e.windup <= 0) e.charge = 0.45;
          } else if (e.charge > 0) {
            e.charge -= dt; vx = e.cvx * slow; vy = e.cvy * slow;
          } else {
            e.cd -= dt;
            if (e.cd <= 0 && d < 340) { e.cd = 2.6; e.windup = 0.45; e.cvx = ux * 420; e.cvy = uy * 420; }
          }
        }
        if (e.boss) {
          const enraged = e.hp < e.maxHp * 0.5;
          if (e.bossVariant === 2) {
            if (e.laserWarmup > 0) {
              e.laserWarmup -= dt; vx *= 0.25; vy *= 0.25;
              if (e.laserWarmup <= 0) { e.laserActive = 1.6; emit('bossAttack', {}); }
            } else if (e.laserActive > 0) {
              e.laserActive -= dt; e.laserAngle += dt * (enraged ? 0.95 : 0.65);
              vx *= 0.35; vy *= 0.35;
              for (let k = 0; k < 4; k++) {
                const la = e.laserAngle + k * Math.PI * 0.5;
                const lx = Math.cos(la), ly = Math.sin(la);
                for (const pl of S.players) {
                  if (pl.downed) continue;
                  const proj = (pl.x - e.x) * lx + (pl.y - e.y) * ly;
                  const perp = Math.abs(-(pl.x - e.x) * ly + (pl.y - e.y) * lx);
                  if (proj > 0 && proj < 460 && perp < pl.r + 9) hurtPlayer(pl, 16 * dmgScale());
                }
              }
            } else {
              e.cd -= dt;
              if (e.cd <= 0) {
                e.attackN++; e.cd = enraged ? 1.8 : 2.5;
                if (e.attackN % 2 === 0) { e.laserWarmup = 0.85; e.laserAngle = Math.atan2(tgtP.y - e.y, tgtP.x - e.x) + 0.35; emit('bossCharge', {}); }
                else {
                  const baseA = Math.atan2(tgtP.y - e.y, tgtP.x - e.x);
                  const fan = enraged ? 11 : 7;
                  for (let i = 0; i < fan; i++) {
                    const a = baseA + (i - (fan - 1) / 2) * 0.16;
                    S.ebullets.push({ x: e.x, y: e.y, vx: Math.cos(a) * 260, vy: Math.sin(a) * 260, r: 7, life: 5, dmg: 15 * dmgScale() });
                  }
                  emit('bossAttack', {});
                }
              }
            }
          } else {
            e.cd -= dt;
            if (e.cd <= 0) {
              e.attackN++; e.cd = enraged ? 1.6 : 2.3;
              if (e.attackN % 3 === 0) { e.charge = 0.75; e.cvx = ux * 460; e.cvy = uy * 460; emit('bossCharge', {}); }
              else {
                const n = enraged ? 26 : 18, off = e.attackN * 0.37;
                for (let i = 0; i < n; i++) {
                  const a = off + i / n * Math.PI * 2;
                  S.ebullets.push({ x: e.x, y: e.y, vx: Math.cos(a) * 230, vy: Math.sin(a) * 230, r: 7, life: 6, dmg: 14 * dmgScale() });
                }
                if (enraged) for (let i = 0; i < 3; i++) spawnEnemy('mini', e.x + rr(-30, 30), e.y + rr(-30, 30));
                emit('bossAttack', {});
              }
            }
            if (e.charge > 0) { e.charge -= dt; vx = e.cvx; vy = e.cvy; }
          }
        }

        e.x += (vx + e.kx) * dt; e.y += (vy + e.ky) * dt;
        const kd = Math.exp(-dt * 8); e.kx *= kd; e.ky *= kd;
        if (d > effSpawnR() * 1.9 && !e.boss && !e.elite && !e.golden) { const [x, y] = ringPos(); e.x = x; e.y = y; }
      }
      gridBuild();

      // 敌人分离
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
        for (const pl of S.players) {
          if (pl.downed) continue;
          const pdx = e.x - pl.x, pdy = e.y - pl.y, pr = e.r + pl.r - 3;
          if (pdx * pdx + pdy * pdy < pr * pr) hurtPlayer(pl, e.dmg);
        }
      }

      // 每位存活玩家的自动射击 / 浮游僚机 / 光刃 / 圣盾护板 / 脉冲新星 / 算力星陨
      for (let pi = 0; pi < S.players.length; pi++) {
        const pl = S.players[pi];
        if (pl.downed) continue;
        const ph = HEROES[pl.heroId];
        const baseDmg = effDmg(pl);
        const odRate = pl.overdrive > 0 ? 1.45 : 1;
        const rateMult = (pl.dashBuff > 0 ? 1.35 : 1) * feverMult * odRate;

        // 自动射击
        pl.fireCd -= dt * rateMult;
        const target = nearestEnemy(680 * (pl.fovMult || 1), pl.x, pl.y);
        if (target) pl.aim = Math.atan2(target.y - pl.y, target.x - pl.x);
        else if (pl.moving) pl.aim = Math.atan2(pl.dirY, pl.dirX);
        if (pl.fireCd <= 0 && target) {
          pl.fireCd = pl.fireInterval;
          pl.shotCount++;
          const n = pl.multishot, spread = pl.spread;
          for (let i = 0; i < n; i++) {
            const a = pl.aim + (i - (n - 1) / 2) * spread;
            const col = pl.heroId === 'gemini' ? ((pl.shotCount + i) % 2 === 0 ? '#f472b6' : '#fde047') : ph.color;
            S.bullets.push({
              x: pl.x, y: pl.y, vx: Math.cos(a) * pl.bulletSpeed, vy: Math.sin(a) * pl.bulletSpeed,
              life: pl.bulletLife, pierce: pl.pierce, homing: pl.homing, dmgMult: 1, splashR: pl.splashR,
              shape: ph.bulletShape, color: col, ownerIdx: pi, hit: [],
            });
          }
          if (pl.heroId === 'claude' && pl.shotCount % 6 === 0) {
            const ba = pl.aim;
            S.bullets.push({
              x: pl.x, y: pl.y, vx: Math.cos(ba) * pl.bulletSpeed * 1.15, vy: Math.sin(ba) * pl.bulletSpeed * 1.15,
              life: pl.bulletLife * 1.15, pierce: pl.pierce + 2, homing: 3.5, dmgMult: 1.55,
              splashR: Math.max(pl.splashR, 48), shape: 'petal', color: '#fde68a', src: 'main', ownerIdx: pi, hit: [],
            });
          }
          if (pl.evoStorm && pl.shotCount % 5 === 0) {
            S.strikes.push({ x: target.x, y: target.y, r: 90, timer: 0.05, max: 0.25, dmg: baseDmg * 1.9, color: ph.color, src: 'chain', ownerIdx: pi, done: false });
          }
          emit('shoot', {});
        }

        // 浮游 Agent 单元
        pl.drones.length = 0;
        if (pl.droneCount > 0) {
          pl.droneCd -= dt * rateMult;
          const dtgt = nearestEnemy(520 * (pl.fovMult || 1), pl.x, pl.y);
          for (let i = 0; i < pl.droneCount; i++) {
            const a = S.time * 2.1 + i / pl.droneCount * Math.PI * 2;
            const dx = pl.x + Math.cos(a) * 46, dy = pl.y + Math.sin(a) * 46;
            pl.drones.push({ x: dx, y: dy, a: dtgt ? Math.atan2(dtgt.y - dy, dtgt.x - dx) : a });
          }
          if (pl.droneCd <= 0 && dtgt) {
            pl.droneCd = Math.max(0.11, 0.38 / pl.droneCount);
            const d0 = pl.drones[(pl.shotCount + S.kills) % pl.drones.length];
            const a = Math.atan2(dtgt.y - d0.y, dtgt.x - d0.x);
            S.bullets.push({
              x: d0.x, y: d0.y, vx: Math.cos(a) * 720, vy: Math.sin(a) * 720,
              life: 0.9, pierce: 1, homing: 3.5, dmgMult: 0.78, splashR: 0, shape: ph.bulletShape, color: '#a5f3fc', src: 'drone', ownerIdx: pi, hit: [],
            });
          }
        }

        // 环绕光刃
        const bladeSpin = pl.evoBlades ? 5.6 : 3.6;
        const bladeDmg = baseDmg * (pl.evoBlades ? 1.65 : 1.25);
        pl.orbitAngle += dt * bladeSpin;
        pl.blades.length = 0;
        for (let i = 0; i < pl.orbitCount; i++) {
          const a = pl.orbitAngle + i / pl.orbitCount * Math.PI * 2;
          const bx = pl.x + Math.cos(a) * (pl.evoBlades ? 88 : 78), by = pl.y + Math.sin(a) * (pl.evoBlades ? 88 : 78);
          pl.blades.push({ x: bx, y: by, a });
          if (pl.evoBlades) {
            for (const eb of S.ebullets) {
              if ((eb.x - bx) ** 2 + (eb.y - by) ** 2 < 24 * 24) eb.life = 0;
            }
          }
          gridQuery(bx, by, 22 + 48, tmp);
          for (const e of tmp) {
            if (e.orbCd > 0) continue;
            const dx = e.x - bx, dy = e.y - by, rs = e.r + 22;
            if (dx * dx + dy * dy < rs * rs) {
              e.orbCd = 0.22;
              damage(e, bladeDmg, (e.x - pl.x) * 3.2, (e.y - pl.y) * 3.2, false, 'orbit', pl);
            }
          }
        }

        // 旋转圣盾护板
        pl.aegisPlates.length = 0;
        if (pl.aegisLevel > 0 || pl.evoAegis) {
          const nPlates = Math.min(4, 1 + Math.floor(pl.aegisLevel / 2)) + (pl.evoAegis ? 2 : 0);
          const plateR = pl.evoAegis ? 48 : 42;
          pl.aegisOrbAngle += dt * (pl.evoAegis ? 4.0 : 2.6);
          const plateDmg = baseDmg * (1.1 + pl.aegisLevel * 0.28);
          for (let i = 0; i < nPlates; i++) {
            const a = pl.aegisOrbAngle + i / nPlates * Math.PI * 2;
            const px = pl.x + Math.cos(a) * plateR, py = pl.y + Math.sin(a) * plateR;
            pl.aegisPlates.push({ x: px, y: py, a });
            for (const eb of S.ebullets) {
              if (eb.life <= 0) continue;
              if ((eb.x - px) ** 2 + (eb.y - py) ** 2 < (18 + eb.r) ** 2) {
                eb.life = 0;
                S.reflectedCount++;
                spawnReflectedBolt(px, py, eb.vx, eb.vy, pl.evoAegis, pl);
                emit('zap', {});
              }
            }
            gridQuery(px, py, 18 + 48, tmp);
            for (const e of tmp) {
              if (e.aegisHitCd > 0) continue;
              const dx = e.x - px, dy = e.y - py, rs = e.r + 18;
              if (dx * dx + dy * dy < rs * rs) {
                e.aegisHitCd = 0.25;
                const d = Math.hypot(e.x - pl.x, e.y - pl.y) || 1;
                damage(e, plateDmg, (e.x - pl.x) / d * 280, (e.y - pl.y) / d * 280, false, 'aegis', pl);
              }
            }
          }
        }

        // 脉冲新星
        if (pl.novaLevel > 0) {
          pl.novaCd -= dt;
          if (pl.novaCd <= 0) {
            pl.novaCd = Math.max(1.0, 4.6 - pl.novaLevel * 0.65) * (pl.evoNova ? 0.7 : 1);
            S.novas.push({
              x: pl.x, y: pl.y, r: 0,
              maxR: 150 + pl.novaLevel * 35 + (pl.evoNova ? 45 : 0),
              dmg: baseDmg * (1.2 + pl.novaLevel * 0.5) * (pl.evoNova ? 1.3 : 1),
              color: pl.evoNova ? '#f472b6' : '#c77dff',
              src: 'nova', ownerIdx: pi, pull: pl.evoNova, hit: new Set(),
            });
            if (pl.evoNova) {
              for (const g of S.gems) if ((g.x - pl.x) ** 2 + (g.y - pl.y) ** 2 < 300 * 300) g.mag = true;
            }
            emit('nova', {});
          }
        }

        // 算力星陨
        if (pl.meteorLevel > 0) {
          pl.meteorCd -= dt;
          if (pl.meteorCd <= 0) {
            pl.meteorCd = Math.max(1.0, 3.4 - pl.meteorLevel * 0.45);
            const count = 1 + Math.floor(pl.meteorLevel / 2);
            const cands = S.enemies.filter(e => !e.dead && (e.x - pl.x) ** 2 + (e.y - pl.y) ** 2 < 460 * 460);
            for (let i = 0; i < count && cands.length > 0; i++) {
              const pick = cands[(rand() * cands.length) | 0];
              S.strikes.push({
                x: pick.x + rr(-24, 24), y: pick.y + rr(-24, 24), r: 115,
                timer: 0.42, max: 0.42, dmg: baseDmg * (2.4 + pl.meteorLevel * 0.65), color: '#fb923c', src: 'meteor', ownerIdx: pi, done: false,
              });
            }
          }
        }
      }

      // 子弹更新
      for (const b of S.bullets) {
        if (b.homing > 0) {
          const tgt = nearestEnemy(420, b.x, b.y);
          if (tgt) {
            const spd = Math.hypot(b.vx, b.vy) || 1;
            const ta = Math.atan2(tgt.y - b.y, tgt.x - b.x);
            let cur = Math.atan2(b.vy, b.vx);
            let diff = Math.atan2(Math.sin(ta - cur), Math.cos(ta - cur));
            const maxTurn = b.homing * dt;
            cur += Math.max(-maxTurn, Math.min(maxTurn, diff));
            b.vx = Math.cos(cur) * spd; b.vy = Math.sin(cur) * spd;
          }
        }
        b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt;
        if (b.life <= 0) continue;
        const atkP = S.players[b.ownerIdx || 0] || P;
        const atkBaseDmg = effDmg(atkP);
        gridQuery(b.x, b.y, 4 + 48, tmp);
        for (const e of tmp) {
          if (b.hit.indexOf(e.id) >= 0) continue;
          const dx = e.x - b.x, dy = e.y - b.y, rs = e.r + 5;
          if (dx * dx + dy * dy < rs * rs) {
            b.hit.push(e.id);
            const crit = rand() < atkP.critChance;
            const dmgAmt = atkBaseDmg * (b.dmgMult || 1) * (crit ? atkP.critMult : 1);
            const bsrc = b.src || 'main';
            damage(e, dmgAmt, b.vx * 0.12, b.vy * 0.12, crit, bsrc, atkP);
            const zapChance = (atkP.heroId === 'deepseek' ? 0.52 : 0.36) + (atkP.evoStorm ? 0.25 : 0);
            if (atkP.chain > 0 && rand() < zapChance) chainLightning(e, atkP.chain + 2, atkP);
            const isFinal = b.pierce-- <= 0;
            if (b.splashR > 0 && (isFinal || atkP.heroId === 'deepseek')) {
              const sMult = atkP.heroId === 'deepseek' ? 0.50 : 0.45;
              burst(b.x, b.y, b.color || HEROES[atkP.heroId].color, 5, 130);
              gridQuery(b.x, b.y, b.splashR + 48, tmpSplash);
              for (const se of tmpSplash) {
                if (se.id === e.id || se.dead) continue;
                const sd2 = (se.x - b.x) ** 2 + (se.y - b.y) ** 2;
                if (sd2 <= (b.splashR + se.r) ** 2) {
                  damage(se, dmgAmt * sMult, b.vx * 0.06, b.vy * 0.06, false, bsrc, atkP);
                }
              }
            }
            if (isFinal) { b.life = 0; break; }
          }
        }
      }
      compact(S.bullets, b => b.life > 0);

      for (const n of S.novas) {
        n.r += 560 * dt;
        const atkP = S.players[n.ownerIdx || 0] || P;
        gridQuery(n.x, n.y, n.r + 48, tmp);
        for (const e of tmp) {
          if (n.hit.has(e.id)) continue;
          const d = Math.hypot(e.x - n.x, e.y - n.y);
          if (d < n.r + e.r) {
            n.hit.add(e.id);
            const k = (n.pull && !e.boss ? -180 : 260) / (d || 1);
            const pctDmg = n.pctHp ? (e.boss ? Math.min(e.maxHp * n.pctHp * 0.25, 220) : e.maxHp * n.pctHp) : 0;
            damage(e, n.dmg + pctDmg, (e.x - n.x) * k, (e.y - n.y) * k, false, n.src || 'nova', atkP);
          }
        }
      }
      compact(S.novas, n => n.r < n.maxR);

      for (const st of S.strikes) {
        st.timer -= dt;
        if (st.timer <= 0 && !st.done) {
          st.done = true;
          const atkP = S.players[st.ownerIdx || 0] || P;
          burst(st.x, st.y, st.color, 22, 280);
          gridQuery(st.x, st.y, st.r + 48, tmp);
          for (const e of tmp) {
            const d = Math.hypot(e.x - st.x, e.y - st.y);
            if (d < st.r + e.r) damage(e, st.dmg, (e.x - st.x) * 2, (e.y - st.y) * 2, true, st.src || 'meteor', atkP);
          }
          emit('nova', {});
        }
      }
      compact(S.strikes, st => st.timer > -0.22);

      // 敌方子弹
      for (const b of S.ebullets) {
        if (b.life <= 0) continue;
        b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt;
        for (const pl of S.players) {
          if (pl.downed) continue;
          const dx = b.x - pl.x, dy = b.y - pl.y, rs = b.r + pl.r - 4;
          if (dx * dx + dy * dy < rs * rs) { b.life = 0; hurtPlayer(pl, b.dmg || 12); break; }
        }
      }
      compact(S.ebullets, b => b.life > 0);

      // 宝石 / 战术补给
      let chestTrigger = false;
      for (const g of S.gems) {
        g.t += dt;
        const picker = S.coop ? targetPlayer(g.x, g.y) : P;
        const dx = picker.x - g.x, dy = picker.y - g.y, d = Math.hypot(dx, dy) || 1;
        if (!g.mag && d < picker.magnet) g.mag = true;
        if (g.mag) { g.spd = Math.min(g.spd + 1800 * dt, 1100); g.x += dx / d * g.spd * dt; g.y += dy / d * g.spd * dt; }
        if (d < picker.r + 10) {
          g.dead = true;
          if (g.kind === 'heart') {
            picker.hp = Math.min(picker.maxHp, picker.hp + g.v);
            if (S.coop) {
              for (const other of S.players) if (other !== picker && !other.downed) other.hp = Math.min(other.maxHp, other.hp + g.v * 0.5);
            }
            floatText(picker.x, picker.y - 24, '+' + g.v, '#5dff9a', true);
            emit('heal', {});
          } else if (g.kind === 'magnet_orb') {
            for (const o of S.gems) if (!o.dead && o.kind === 'xp') o.mag = true;
            floatText(picker.x, picker.y - 26, '全图上下文磁吸!', '#38bdf8', true);
            emit('heal', {});
          } else if (g.kind === 'overdrive') {
            picker.overdrive = 6.0;
            if (S.coop) for (const other of S.players) if (other !== picker && !other.downed) other.overdrive = Math.max(other.overdrive, 3.0);
            floatText(picker.x, picker.y - 26, 'Token 超频暴走!', '#ffd166', true);
            emit('heal', {});
          } else if (g.kind === 'chest') {
            picker.hp = Math.min(picker.maxHp, picker.hp + picker.maxHp * 0.2);
            S.score += 500;
            chestTrigger = true;
            floatText(picker.x, picker.y - 28, '神秘空投 +500', '#ffd166', true);
            emit('chest', {});
          } else {
            S.xp += g.v * picker.xpGainMult; emit('pickup', { v: g.v });
          }
        }
      }
      compact(S.gems, g => !g.dead);

      compact(S.enemies, e => !e.dead);
      if (spawnQueue.length) { for (const e of spawnQueue) S.enemies.push(e); spawnQueue.length = 0; }
      S.score += dt * 2;
      checkAchievements();
      updateFx(dt);

      if (chestTrigger && S.phase === 'play') {
        if (S.coop) {
          queueCoopUpgrade(true);
          emit('levelup', { level: S.level, chest: true, coop: true });
        } else {
          S.phase = 'levelup';
          S.choices = rollChoicesFor(P, true);
          emit('levelup', { level: S.level, chest: true });
        }
      } else {
        checkLevel();
      }
    }

    function updateFx(dt) {
      for (const p of S.particles) { p.x += p.vx * dt; p.y += p.vy * dt; const f = Math.exp(-dt * 3); p.vx *= f; p.vy *= f; p.life -= dt; }
      compact(S.particles, p => p.life > 0);
      for (const t of S.texts) { t.y -= 40 * dt; t.life -= dt; }
      compact(S.texts, t => t.life > 0);
      for (const b of S.bolts) b.life -= dt;
      compact(S.bolts, b => b.life > 0);
      for (const bm of S.beams) bm.life -= dt;
      compact(S.beams, bm => bm.life > 0);
      S.shake *= Math.exp(-dt * 10);
    }

    function chooseFor(playerIdx, i) {
      const pl = S.players[playerIdx || 0];
      if (!pl) return false;
      const list = S.coop ? pl.pendingChoices : (S.phase === 'levelup' ? S.choices : null);
      if (!list || !list[i]) return false;
      const c = list[i];
      const u = c.id === 'heal'
        ? HEAL_UPGRADE
        : (UPGRADES.find(x => x.id === c.id)
          || EVOLUTIONS.find(x => x.id === c.id)
          || OVERCLOCK_UPGRADES.find(x => x.id === c.id));
      if (!u) return false;
      u.apply(pl);
      pl.upgradeLevels[u.id] = (pl.upgradeLevels[u.id] || 0) + 1;
      if (S.coop) {
        if (pl.pendingLevels > 0) {
          pl.pendingLevels--;
          pl.pendingChoices = rollChoicesFor(pl, false);
        } else {
          pl.pendingChoices = null;
        }
        if (pl === P) S.choices = pl.pendingChoices;
        emit('pick', { id: u.id, evo: u.rarity === 'evo', playerId: pl.id });
        checkAchievements();
        return true;
      }
      S.choices = null; S.phase = 'play';
      emit('pick', { id: u.id, evo: u.rarity === 'evo' });
      checkAchievements();
      checkLevel();
      return true;
    }

    function rerollFor(playerIdx) {
      const pl = S.players[playerIdx || 0];
      if (!pl) return false;
      if (S.coop) {
        if (!pl.pendingChoices || pl.rerolls <= 0) return false;
        pl.rerolls--;
        pl.pendingChoices = rollChoicesFor(pl, false);
        if (pl === P) { S.choices = pl.pendingChoices; S.rerolls = pl.rerolls; }
        emit('reroll', { playerId: pl.id });
        return true;
      }
      if (S.phase !== 'levelup' || S.rerolls <= 0) return false;
      S.rerolls--;
      P.rerolls = S.rerolls;
      S.choices = rollChoicesFor(P, false);
      emit('reroll', {});
      return true;
    }

    function exportSave() {
      const cloneChoices = arr => Array.isArray(arr) ? arr.map(c => Object.assign({}, c)) : null;
      return {
        v: 1,
        rngState: rand.getState(),
        seed: S.seed, heroId: S.heroId, gameMode: S.gameMode, difficulty: S.difficulty,
        spawnRadius: S.spawnRadius, coop: S.coop,
        time: S.time, phase: S.phase, kills: S.kills, score: S.score,
        level: S.level, xp: S.xp, xpNext: S.xpNext,
        combo: S.combo, comboTimer: S.comboTimer, maxCombo: S.maxCombo, rerolls: S.rerolls,
        choices: cloneChoices(S.choices),
        spawnAcc: S.spawnAcc, bossTimer: S.bossTimer, bossCount: S.bossCount,
        swarmTimer: S.swarmTimer, eliteTimer: S.eliteTimer,
        anomalyTimer: S.anomalyTimer, anomalyIdx: S.anomalyIdx,
        zone: S.zone ? Object.assign({}, S.zone) : null,
        meteorRain: S.meteorRain ? Object.assign({}, S.meteorRain) : null,
        dmgStats: Object.assign({}, S.dmgStats),
        reflectedCount: S.reflectedCount, beaconsDone: S.beaconsDone,
        goldfishKilled: S.goldfishKilled, bossesKilled: S.bossesKilled,
        nextId: S.nextId,
        players: S.players.map(pl => Object.assign({}, pl, {
          upgradeLevels: Object.assign({}, pl.upgradeLevels),
          pendingChoices: cloneChoices(pl.pendingChoices),
          blades: (pl.blades || []).map(x => Object.assign({}, x)),
          aegisPlates: (pl.aegisPlates || []).map(x => Object.assign({}, x)),
          drones: (pl.drones || []).map(x => Object.assign({}, x)),
        })),
        enemies: S.enemies.filter(e => !e.dead).map(e => Object.assign({}, e)),
        bullets: S.bullets.filter(b => b.life > 0).map(b => Object.assign({}, b, { hit: Array.isArray(b.hit) ? b.hit.slice() : [] })),
        ebullets: S.ebullets.filter(b => b.life > 0).map(b => Object.assign({}, b)),
        gems: S.gems.filter(g => !g.dead).map(g => Object.assign({}, g)),
        novas: S.novas.map(n => Object.assign({}, n, { hit: Array.from(n.hit || []) })),
        strikes: S.strikes.map(st => Object.assign({}, st)),
        beams: S.beams.map(bm => Object.assign({}, bm)),
        bolts: S.bolts.map(bo => Object.assign({}, bo)),
      };
    }

    function applySaveData(data) {
      if (!data || typeof data !== 'object') return false;
      if (data.rngState != null) rand.setState(data.rngState);
      const scalarKeys = [
        'time', 'phase', 'kills', 'score', 'level', 'xp', 'xpNext',
        'combo', 'comboTimer', 'maxCombo', 'rerolls', 'spawnAcc', 'bossTimer',
        'bossCount', 'swarmTimer', 'eliteTimer', 'anomalyTimer', 'anomalyIdx',
        'reflectedCount', 'beaconsDone', 'goldfishKilled', 'bossesKilled', 'nextId', 'spawnRadius',
      ];
      for (const k of scalarKeys) if (data[k] !== undefined) S[k] = data[k];
      S.choices = Array.isArray(data.choices) ? data.choices.map(c => Object.assign({}, c)) : null;
      S.zone = data.zone ? Object.assign({}, data.zone) : null;
      S.meteorRain = data.meteorRain ? Object.assign({}, data.meteorRain) : null;
      if (data.dmgStats) S.dmgStats = Object.assign({ main: 0, orbit: 0, chain: 0, nova: 0, aegis: 0, meteor: 0, ult: 0, drone: 0 }, data.dmgStats);
      if (Array.isArray(data.players)) {
        for (let i = 0; i < S.players.length && i < data.players.length; i++) {
          const sp = data.players[i];
          const pl = S.players[i];
          Object.assign(pl, sp, {
            upgradeLevels: Object.assign({}, sp.upgradeLevels || {}),
            pendingChoices: Array.isArray(sp.pendingChoices) ? sp.pendingChoices.map(c => Object.assign({}, c)) : null,
            blades: (sp.blades || []).map(x => Object.assign({}, x)),
            aegisPlates: (sp.aegisPlates || []).map(x => Object.assign({}, x)),
            drones: (sp.drones || []).map(x => Object.assign({}, x)),
          });
        }
      }
      S.upgradeLevels = P.upgradeLevels;
      S.rerolls = P.rerolls;
      S.enemies = Array.isArray(data.enemies) ? data.enemies.map(e => Object.assign({ dead: false }, e, { dead: false })) : [];
      S.boss = S.enemies.find(e => e.boss) || null;
      S.bullets = Array.isArray(data.bullets) ? data.bullets.map(b => Object.assign({}, b, { hit: Array.isArray(b.hit) ? b.hit.slice() : [] })) : [];
      S.ebullets = Array.isArray(data.ebullets) ? data.ebullets.map(b => Object.assign({}, b)) : [];
      S.gems = Array.isArray(data.gems) ? data.gems.map(g => Object.assign({ dead: false }, g, { dead: false })) : [];
      S.novas = Array.isArray(data.novas) ? data.novas.map(n => Object.assign({}, n, { hit: new Set(Array.isArray(n.hit) ? n.hit : []) })) : [];
      S.strikes = Array.isArray(data.strikes) ? data.strikes.map(st => Object.assign({}, st)) : [];
      S.beams = Array.isArray(data.beams) ? data.beams.map(bm => Object.assign({}, bm)) : [];
      S.bolts = Array.isArray(data.bolts) ? data.bolts.map(bo => Object.assign({}, bo)) : [];
      S.particles.length = 0;
      S.texts.length = 0;
      return true;
    }
    if (sd) applySaveData(sd);

    const choose = i => chooseFor(0, i);
    const reroll = () => rerollFor(0);

    return { state: S, update, choose, reroll, chooseFor, rerollFor, exportSave, rand };
  }

  // 演示 / 测试 / AI 搭档用自动驾驶
  function autopilotFor(S, pl) {
    pl = pl || S.player;
    if (pl.downed) return { mx: 0, my: 0, dash: false, shield: false, ult: false };
    let fx = 0, fy = 0, danger = false;
    for (const e of S.enemies) {
      const dx = pl.x - e.x, dy = pl.y - e.y, d2 = dx * dx + dy * dy;
      const R = e.boss ? 380 : (e.charger && (e.windup > 0 || e.charge > 0) ? 260 : 200);
      if (d2 < R * R && d2 > 1) {
        const d = Math.sqrt(d2), w = (R - d) / R * (e.boss ? 3 : 1);
        fx += dx / d * w * w * 3; fy += dy / d * w * w * 3;
        if (d < e.r + pl.r + 26) danger = true;
      }
    }
    for (const b of S.ebullets) {
      const dx = pl.x - b.x, dy = pl.y - b.y, d2 = dx * dx + dy * dy;
      if (d2 < 130 * 130 && d2 > 1) { const d = Math.sqrt(d2), w = (130 - d) / 130; fx += dx / d * w * 4; fy += dy / d * w * 4; }
    }
    const downedMate = S.coop && S.players.find(o => o !== pl && o.downed);
    if (downedMate) {
      const d = Math.hypot(downedMate.x - pl.x, downedMate.y - pl.y) || 1;
      fx += (downedMate.x - pl.x) / d * 3.2; fy += (downedMate.y - pl.y) / d * 3.2;
    } else {
      let best = null, bd = 460 * 460;
      for (const g of S.gems) {
        const d = (g.x - pl.x) ** 2 + (g.y - pl.y) ** 2;
        const effD = (g.kind === 'chest' || g.kind === 'overdrive' || g.kind === 'magnet_orb') ? d * 0.25 : d;
        if (effD < bd) { bd = effD; best = g; }
      }
      if (best) {
        const d = Math.hypot(best.x - pl.x, best.y - pl.y) || 1;
        fx += (best.x - pl.x) / d * 0.9; fy += (best.y - pl.y) / d * 0.9;
      }
      if (S.zone && !danger && !S.boss) {
        const d = Math.hypot(S.zone.x - pl.x, S.zone.y - pl.y) || 1;
        fx += (S.zone.x - pl.x) / d * 1.6; fy += (S.zone.y - pl.y) / d * 1.6;
      } else if (!danger && !S.boss) {
        const gf = S.enemies.find(e => e.golden && !e.dead);
        if (gf) {
          const d = Math.hypot(gf.x - pl.x, gf.y - pl.y) || 1;
          if (d < 480) { fx += (gf.x - pl.x) / d * 1.3; fy += (gf.y - pl.y) / d * 1.3; }
        }
      }
    }
    fx += -fy * 0.25; fy += fx * 0.25;
    const L = Math.hypot(fx, fy);
    const shield = pl.aegisCd <= 0 && (danger || !!downedMate || S.ebullets.length >= 6 || S.enemies.length >= 22 || pl.hp < pl.maxHp * 0.75);
    const ult = pl.ultCd <= 0 && (S.enemies.length >= 28 || !!S.boss || pl.hp < pl.maxHp * 0.65);
    return { mx: L > 0.05 ? fx / L : 0, my: L > 0.05 ? fy / L : 0, dash: danger, shield, ult };
  }
  const autopilot = S => autopilotFor(S, S.player);

  function autoChoose(game, playerIdx) {
    playerIdx = playerIdx || 0;
    const S = game.state;
    const prio = [
      'evo_rail', 'evo_storm', 'evo_blades', 'evo_nova', 'evo_aegis',
      'multi', 'rate', 'dmg', 'aegis', 'drone', 'orbit', 'nova', 'shield', 'hp', 'pierce', 'chain', 'meteor', 'crit', 'vision', 'regen', 'magnet', 'speed',
      'overclock_dmg', 'overclock_haste', 'heal',
    ];
    const pl = S.players[playerIdx];
    const cs = S.coop ? (pl && pl.pendingChoices) : S.choices;
    if (!cs || !cs.length) return false;
    let bi = 0, bs = 1e9;
    cs.forEach((c, i) => { const s = prio.indexOf(c.id); if (s >= 0 && s < bs) { bs = s; bi = i; } });
    return S.coop ? game.chooseFor(playerIdx, bi) : game.choose(bi);
  }

  function serializeSnapshot(S) {
    return {
      t: +S.time.toFixed(2), ph: S.phase, k: S.kills, sc: Math.round(S.score),
      lv: S.level, xp: Math.round(S.xp), xn: S.xpNext, cb: S.combo, mc: S.maxCombo,
      diff: S.difficulty,
      bt: +S.bossTimer.toFixed(1), bc: S.bossCount, bk: S.bossesKilled,
      bd: S.beaconsDone, gk: S.goldfishKilled, rc: S.reflectedCount, sh: +S.shake.toFixed(1),
      ds: S.dmgStats,
      ps: S.players.map(p => ({
        id: p.id, hid: p.heroId, bot: p.bot ? 1 : 0, x: +p.x.toFixed(1), y: +p.y.toFixed(1),
        hp: +p.hp.toFixed(1), mhp: Math.round(p.maxHp), sh: +p.shield.toFixed(1), msh: Math.round(p.maxShield),
        aim: +p.aim.toFixed(2), ifr: p.iframes > 0 ? 1 : 0, down: p.downed ? 1 : 0, rvp: +p.reviveProgress.toFixed(2),
        ae: +p.aegisTimer.toFixed(2), aem: p.aegisMax, aec: +p.aegisCd.toFixed(2), aecm: p.aegisCdMax,
        uc: +p.ultCd.toFixed(2), ucm: p.ultCdMax, dc: +p.dashCd.toFixed(2), od: +p.overdrive.toFixed(1),
        sb: p.sanctuaryTimer > 0 ? 1 : 0, cdm: p.claudeDomainTimer > 0 ? +p.claudeDomainTimer.toFixed(2) : 0,
        vis: p.visionLevel || 0, fov: +(p.fovMult || 1).toFixed(2),
        ea: p.evoAegis ? 1 : 0, eb: p.evoBlades ? 1 : 0, oa: +p.orbitAngle.toFixed(2),
        bl: p.blades.map(b => [+b.x.toFixed(1), +b.y.toFixed(1), +b.a.toFixed(2)]),
        pl: p.aegisPlates.map(a => [+a.x.toFixed(1), +a.y.toFixed(1), +a.a.toFixed(2)]),
        dr: p.drones.map(d => [+d.x.toFixed(1), +d.y.toFixed(1), +d.a.toFixed(2)]),
        lvls: p.upgradeLevels, ch: p.pendingChoices, rr: p.rerolls, pend: p.pendingLevels,
      })),
      es: S.enemies.slice(0, 220).map(e => [
        e.id, e.type, +e.x.toFixed(1), +e.y.toFixed(1), Math.round(e.hp), Math.round(e.maxHp),
        Math.round(e.shieldHp), e.elite ? 1 : 0, e.boss ? 1 : 0, e.bossVariant || 0, e.flash > 0 ? 1 : 0,
        +(e.fleeTimer || 0).toFixed(1), +(e.laserWarmup || 0).toFixed(2), +(e.laserActive || 0).toFixed(2),
        +(e.laserAngle || 0).toFixed(2), e.windup > 0 ? 1 : 0, +e.cvx.toFixed(0), +e.cvy.toFixed(0), e.golden ? 1 : 0,
      ]),
      bs: S.bullets.slice(0, 140).map(b => [+b.x.toFixed(1), +b.y.toFixed(1), +b.vx.toFixed(0), +b.vy.toFixed(0), b.shape, b.color]),
      ebs: S.ebullets.slice(0, 160).map(b => [+b.x.toFixed(1), +b.y.toFixed(1), b.r]),
      gs: S.gems.slice(0, 180).map(g => [+g.x.toFixed(1), +g.y.toFixed(1), g.v, g.kind]),
      nvs: S.novas.map(n => [+n.x.toFixed(1), +n.y.toFixed(1), +n.r.toFixed(1), n.maxR, n.color]),
      sts: S.strikes.map(s => [+s.x.toFixed(1), +s.y.toFixed(1), s.r, +s.timer.toFixed(2), s.max, s.color]),
      bms: S.beams.map(bm => [+bm.x.toFixed(1), +bm.y.toFixed(1), +bm.a.toFixed(2), bm.len, bm.w, +bm.life.toFixed(2), bm.max]),
      bls: S.bolts.map(bo => [+bo.x1.toFixed(1), +bo.y1.toFixed(1), +bo.x2.toFixed(1), +bo.y2.toFixed(1), +bo.life.toFixed(2), bo.seed, bo.color]),
      zn: S.zone ? { x: +S.zone.x.toFixed(1), y: +S.zone.y.toFixed(1), r: S.zone.r, p: +S.zone.progress.toFixed(2), n: S.zone.need, ttl: +S.zone.ttl.toFixed(1) } : null,
    };
  }

  function applySnapshot(S, snap) {
    if (!snap || typeof snap !== 'object') return;
    S.time = snap.t; S.phase = snap.ph; S.kills = snap.k; S.score = snap.sc;
    S.level = snap.lv; S.xp = snap.xp; S.xpNext = snap.xn; S.combo = snap.cb; S.maxCombo = snap.mc;
    S.bossTimer = snap.bt; S.bossCount = snap.bc; S.bossesKilled = snap.bk;
    S.beaconsDone = snap.bd; S.goldfishKilled = snap.gk; S.reflectedCount = snap.rc; S.shake = snap.sh || 0;
    if (snap.diff) S.difficulty = snap.diff;
    if (snap.ds) S.dmgStats = snap.ds;

    if (Array.isArray(snap.ps)) {
      snap.ps.forEach((sp, idx) => {
        const pl = S.players[idx];
        if (!pl) return;
        pl.heroId = sp.hid;
        if (sp.bot != null) pl.bot = !!sp.bot;
        pl.tx = sp.x; pl.ty = sp.y;
        if (pl.x == null || Math.hypot(sp.x - pl.x, sp.y - pl.y) > 220) { pl.x = sp.x; pl.y = sp.y; }
        pl.hp = sp.hp; pl.maxHp = sp.mhp; pl.shield = sp.sh; pl.maxShield = sp.msh;
        pl.aim = sp.aim; pl.iframes = sp.ifr ? 0.1 : 0; pl.downed = !!sp.down; pl.reviveProgress = sp.rvp;
        pl.aegisTimer = sp.ae; pl.aegisMax = sp.aem; pl.aegisCd = sp.aec; pl.aegisCdMax = sp.aecm;
        pl.ultCd = sp.uc; pl.ultCdMax = sp.ucm; pl.dashCd = sp.dc; pl.overdrive = sp.od;
        pl.sanctuaryTimer = sp.sb ? 1 : 0;
        pl.claudeDomainTimer = sp.cdm || 0;
        pl.visionLevel = sp.vis != null ? sp.vis : pl.visionLevel;
        pl.fovMult = sp.fov != null ? sp.fov : (pl.fovMult || 1);
        pl.evoAegis = !!sp.ea; pl.evoBlades = !!sp.eb; pl.orbitAngle = sp.oa;
        pl.blades = (sp.bl || []).map(a => ({ x: a[0], y: a[1], a: a[2] }));
        pl.aegisPlates = (sp.pl || []).map(a => ({ x: a[0], y: a[1], a: a[2] }));
        pl.drones = (sp.dr || []).map(a => ({ x: a[0], y: a[1], a: a[2] }));
        pl.upgradeLevels = sp.lvls || pl.upgradeLevels;
        pl.pendingChoices = sp.ch || null;
        pl.rerolls = sp.rr != null ? sp.rr : pl.rerolls;
        pl.pendingLevels = sp.pend || 0;
      });
    }
    S.boss = null;
    S.enemies = (snap.es || []).map(a => {
      const T = ENEMY_TYPES[a[1]] || ENEMY_TYPES.grunt;
      const e = {
        id: a[0], type: a[1], x: a[2], y: a[3], hp: a[4], maxHp: a[5], shieldHp: a[6],
        elite: !!a[7], boss: !!a[8], bossVariant: a[9], flash: a[10] ? 0.08 : 0,
        fleeTimer: a[11], laserWarmup: a[12], laserActive: a[13], laserAngle: a[14],
        windup: a[15] ? 0.2 : 0, cvx: a[16], cvy: a[17], golden: !!a[18],
        r: T.r * (a[7] ? 1.28 : 1), color: a[7] ? '#ffd166' : T.color, rot: S.time * (a[8] ? 0.8 : 2),
        charger: !!T.charger, dead: false,
      };
      if (e.boss) S.boss = e;
      return e;
    });
    S.bullets = (snap.bs || []).map(b => ({ x: b[0], y: b[1], vx: b[2], vy: b[3], shape: b[4], color: b[5] }));
    S.ebullets = (snap.ebs || []).map(b => ({ x: b[0], y: b[1], r: b[2] }));
    S.gems = (snap.gs || []).map(g => ({ x: g[0], y: g[1], v: g[2], kind: g[3], t: S.time }));
    S.novas = (snap.nvs || []).map(n => ({ x: n[0], y: n[1], r: n[2], maxR: n[3], color: n[4] }));
    S.strikes = (snap.sts || []).map(s => ({ x: s[0], y: s[1], r: s[2], timer: s[3], max: s[4], color: s[5] }));
    S.beams = (snap.bms || []).map(bm => ({ x: bm[0], y: bm[1], a: bm[2], len: bm[3], w: bm[4], life: bm[5], max: bm[6] }));
    S.bolts = (snap.bls || []).map(bo => ({ x1: bo[0], y1: bo[1], x2: bo[2], y2: bo[3], life: bo[4], seed: bo[5], color: bo[6] }));
    S.zone = snap.zn ? { x: snap.zn.x, y: snap.zn.y, r: snap.zn.r, progress: snap.zn.p, need: snap.zn.n, ttl: snap.zn.ttl } : null;
  }

  return { createGame, autopilot, autopilotFor, autoChoose, calcTokens, serializeSnapshot, applySnapshot, HEROES, ENEMY_TYPES, UPGRADES, EVOLUTIONS, GAME_MODES, DIFFICULTIES, META_SHOP, ACHIEVEMENTS };
});
