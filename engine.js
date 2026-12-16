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
        magnet: 118, ultCdMax: 36, homing: 0, knockMult: 1, dmgTakenMult: 1, xpGainMult: 1,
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
        magnet: 95, ultCdMax: 34, homing: 0, knockMult: 1.85, dmgTakenMult: 0.85, xpGainMult: 1,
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
        magnet: 98, ultCdMax: 38, homing: 4.5, knockMult: 1, dmgTakenMult: 1, xpGainMult: 1.15,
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
        magnet: 108, ultCdMax: 36, homing: 2.2, knockMult: 1.15, dmgTakenMult: 0.94, xpGainMult: 1,
        baseShield: 68, shieldRegenMult: 1.4,
      },
      startUpgrades: {},
    },
    doubao: {
      id: 'doubao', modeOnly: 'fallen_genius',
      name: '豆包娘 · 废话文学大师', shortName: '豆包娘', en: 'DOUBAO', codename: 'STRAIGHT TALK AI',
      title: '字节直白叙事少女 · 说白了就是这样',
      color: '#38bdf8', accent2: '#f59e0b', bulletShape: 'whale',
      weapon: '听君一席话', passiveName: '如听一席话',
      passiveDesc: '我用最直白、最不绕弯子的话告诉你：当你活着的时候你就是活着的，当你开枪的时候子弹就会朝前飞出去（零特殊属性加成）',
      ultName: '接下来我分三点说说', ultDesc: '首先第一点，按下Q键会弹出一段极其诚恳的废话；其次第二点，它没有任何伤害、护盾或清弹效果；最后总结一下，确实啥用都没有',
      stats: {
        hp: 105, speed: 225, dmg: 12.5, fireInterval: 0.36, multishot: 2, pierce: 1,
        bulletSpeed: 620, spread: 0.12, bulletLife: 1.05, splashR: 0, critChance: 0.15, critMult: 2.0,
        magnet: 100, ultCdMax: 34, homing: 0, knockMult: 1, dmgTakenMult: 1, xpGainMult: 1,
      },
      startUpgrades: {},
    },
  };

  const HERO_PERKS = {
    gemini: [
      { id: 'gemini_flash', icon: '⚡', name: 'Flash 极速推理', short: '冲刺弹射+疾速连射', desc: '冲刺冷却 -25%，冲刺超频延长至 2.5s 且射速 +65%，每次冲刺齐射 4 枚追踪星片' },
      { id: 'gemini_pro',   icon: '🌟', name: 'Pro 百万上下文', short: '巨幅磁吸+25晶清弹爆发', desc: '拾取磁吸 +35%，暴伤 +40%；每拾取 25 枚经验晶即爆发 240px 星芒消弹脉冲' },
    ],
    gpt: [
      { id: 'gpt_o1',     icon: '🧠', name: 'o1 深度推理链', short: '高穿暴击+暴击连锁落雷', desc: '主武器穿透 +2，暴击率 +10%，每次暴击触发 2 跳高压编译雷电链' },
      { id: 'gpt_dragon', icon: '🐉', name: '万亿龙鳞重装', short: '重甲厚盾+受击反震编译', desc: '生命 +40、护盾 +45、减伤 +12%，破盾或受击时释放 190px 龙威反震冲击波' },
    ],
    deepseek: [
      { id: 'ds_r1',   icon: '🐋', name: 'R1 思维链过载', short: '双电弧起手+连锁冰冻', desc: '初始环绕光刃 +1、闪电链 +2 跳，每道思维链闪电附带 1.8s 寒霜减速控场' },
      { id: 'ds_open', icon: '🐟', name: '开源生态集群', short: '浮游起手+全召唤物 +35%', desc: '经验效率 +20%，开局自带 1 架浮游 Agent，全部无人机与小机甲伤害 +35%' },
    ],
    claude: [
      { id: 'claude_artifact', icon: '🌻', name: 'Artifact 武装重构', short: '高频双瓣重爆+超大溅射', desc: '金盏爆裂弹缩短至每 4 轮连发 2 枚，主武器溅射爆炸半径强化 +30%' },
      { id: 'claude_const',    icon: '🛡', name: '宪法绝对防壁', short: '圣盾快冷+超级弹反屏障', desc: '常驻护盾 +55、再生 +35%，【E】棱镜护盾冷却 -20% 且单次弹反上限 +4' },
    ],
    doubao: [
      { id: 'doubao_straight', icon: '💬', name: '最直白不绕弯子版', short: '零属性纯废话特化', desc: '我用最直白不绕弯子的话告诉你：选了这个特化之后，你现在就拥有了这个特化（无任何加成）' },
      { id: 'doubao_summary',  icon: '📝', name: '省流一句话总结版', short: '还是没有任何效果', desc: '省流结论：经过严谨且深入的分析，本特化除了多一行说明文字以外确实啥效果都没有' },
    ],
  };

  function getStyleRank(combo) {
    if (combo >= 250) return 'SSS';
    if (combo >= 165) return 'SS';
    if (combo >= 100) return 'S';
    if (combo >= 60) return 'A';
    if (combo >= 35) return 'B';
    if (combo >= 15) return 'C';
    return 'D';
  }

  const RELICS = [
    { id: 'none', icon: '◇', name: '无遗物', short: '标准协议', desc: '不装配战术遗物，按基础规则出击' },
    { id: 'relic_vampire_chip', icon: '🩸', name: '嗜血超频芯片', short: '击杀回血盾·血-15%', desc: '击杀敌人 18% 概率回复 +1.5 生命与 +2.5 护盾；初始生命上限 -15%' },
    { id: 'relic_overclock_core', icon: '⚡', name: '零号超算晶核', short: '开局超频·每5级爆发', desc: '开局重抽 +2 与 12s 超频，每升 5 级额外激活 4s 超频暴走' },
    { id: 'relic_glass_prism', icon: '💎', name: '棱镜折射透镜', short: '全伤穿弹++·脆皮+25%', desc: '穿透 +1、并发 +1、基础伤害 +22%，所受伤害提高 25%' },
    { id: 'relic_greed_ledger', icon: '💰', name: '量子贪婪账本', short: 'EXP+22%·Token+25%', desc: '经验 +22%、结算 Token +25%；代价：刷怪 +20%、敌速 +8%' },
    { id: 'relic_time_anchor', icon: '⏳', name: '时空锚点怀表', short: '受击全场慢动作+消弹', desc: '受真实伤害触发 2.4s 全场敌方 0.42x 慢动作并清空 160px 弹幕 (16s 冷却)' },
    { id: 'relic_mecha_blueprint', icon: '🤖', name: '智械母巢蓝图', short: '双机甲起手·攻速+25%', desc: '开局自带 1 座炮台 + 1 组蜂群机甲，所有浮游与小机甲攻速 +25%' },
  ];

  const DAILY_MUTATORS = {
    turbo_horde:     { id: 'turbo_horde',     icon: '⚡', name: '算力狂潮日', desc: '刷怪 +30% / 经验 +30% / 玩家移速 +12%' },
    boss_gauntlet:   { id: 'boss_gauntlet',   icon: '♛', name: '首领车轮日', desc: 'Boss 刷新间隔 -35%，击破 Boss 额外 +2500 分' },
    crit_frenzy:     { id: 'crit_frenzy',     icon: '🎯', name: '暴击盛宴日', desc: '全员暴击率 +25% / 暴伤 +60%，敌军生命 +30%' },
    shield_overload: { id: 'shield_overload', icon: '🛡', name: '圣盾共鸣日', desc: '护盾上限 +60% / 【E】冷却 -30%，地面陷阱翻倍' },
    bounty_rush:     { id: 'bounty_rush',     icon: '💰', name: '赏金狂飙日', desc: '悬赏冷却减半 (20s)，悬赏结算 Token 收益翻倍' },
  };

  function getDailyChallenge(dateStr) {
    if (!dateStr) {
      const now = new Date();
      dateStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    }
    let h = 2166136261 >>> 0;
    for (let i = 0; i < dateStr.length; i++) {
      h ^= dateStr.charCodeAt(i);
      h = Math.imul(h, 16777619) >>> 0;
    }
    const rng = mulberry32(h || 1);
    const pick = arr => arr[(rng() * arr.length) | 0];
    const heroId = pick(Object.keys(HEROES));
    const perks = HERO_PERKS[heroId] || [];
    const heroPerk = perks.length ? pick(perks).id : null;
    const realRelics = RELICS.filter(r => r.id !== 'none');
    const relicId = pick(realRelics).id;
    const gameMode = pick(['normal', 'hyper', 'bossrush', 'blitz', 'glass']);
    const difficulty = pick(['standard', 'hard', 'abyss']);
    const mutKeys = Object.keys(DAILY_MUTATORS);
    const mutatorId = pick(mutKeys);
    const allSk = ENEMY_SKILLS.map(s => s.id);
    const skCount = 3 + ((rng() * 2) | 0);
    const enemySkills = [];
    while (enemySkills.length < skCount && enemySkills.length < allSk.length) {
      const sk = pick(allSk);
      if (!enemySkills.includes(sk)) enemySkills.push(sk);
    }
    return {
      date: dateStr,
      seed: h >>> 0,
      heroId,
      heroPerk,
      relicId,
      gameMode,
      difficulty,
      enemySkills,
      mutatorId,
      mutator: DAILY_MUTATORS[mutatorId],
    };
  }

  const MERCHANT_ITEMS = [
    { id: 'merc_heal', icon: '💉', name: '战地纳米针', cost: 45, desc: '立刻回复 80% 生命、补满常驻护盾、净化全部异常并获 2s 无敌' },
    { id: 'merc_evo_boost', icon: '⚡', name: '模组直推卡', cost: 70, desc: '随机将 1 项已学未满级模组直升 +1 级（全满则全伤 +18%）' },
    { id: 'merc_reroll_pack', icon: '🎲', name: '算力骰子包', cost: 45, desc: '重抽次数 +3，常驻护盾上限 +30' },
    { id: 'merc_curse_power', icon: '💀', name: '禁忌超频契约', cost: 30, desc: '全伤永久 +24%、暴击 +8%；代价：立即失去 25% 当前生命' },
    { id: 'merc_ult_battery', icon: '★', name: '奇点高能电池', cost: 55, desc: '【Q】终极技冷却立刻归零，冷却上限缩短 8%' },
    { id: 'merc_shield_matrix', icon: '🛡', name: '泰坦护盾核心', cost: 65, desc: '常驻护盾上限 +80 并回满，护盾再生速度 +22%' },
    { id: 'merc_gamble_box', icon: '🎁', name: '神秘黑市盲盒', cost: 60, desc: '75% 概率直得 2 级随机模组强化；25% 召唤空投精英' },
    { id: 'merc_orbital_sat', exclusive: true, icon: '🛰', name: '黑市专属·轨道离子炮', cost: 95, desc: '【专属技】部署轨道离子卫星（可叠3级）：每4.2s锁定最高血量敌降下离子天雷（4.2x伤+8%最大生命真伤）并清弹' },
    { id: 'merc_chrono_field', exclusive: true, icon: '⏳', name: '黑市专属·时空折跃场', cost: 85, desc: '【专属技】立刻并每11s自动展开3.2s时空减速域（敌与敌弹降至40%速，自身攻速+30%暴击+15%）' },
    { id: 'merc_aegis_overlord', exclusive: true, icon: '💠', name: '黑市专属·黑曜复仇阵', cost: 90, desc: '【专属技】护盾上限+85并回满、防火墙+2层；受击或抵挡异常自动齐射8枚穿甲复仇追踪弹与清弹脉冲' },
    { id: 'merc_evo_catalyst', exclusive: true, icon: '🧬', name: '黑市专属·觉醒催化剂', cost: 115, desc: '【专属件】优先直接觉醒1项满足前序的觉醒武装，否则将1项已学模组直升+2级（全满则全伤+32%、并发+1）' },
    { id: 'merc_emp_nuke', exclusive: true, icon: '☢', name: '黑市专属·奇点核爆弹', cost: 75, desc: '【专属打击】瞬间清屏敌弹与全部囚笼，重创全场敌群（非Boss -65%血、Boss -18%血并冰冻4s）且获6s超频' },
  ];

  const WEAPON_SKINS = [
    { id: 'default',       icon: '✦', name: '原初本命光效', cost: 0,   desc: '保持每位 AI 娘的专属主题星芒与弹幕配色', color: null },
    { id: 'prism_rainbow', icon: '🌈', name: '棱镜流光虹彩', cost: 120, desc: '弹幕、剑气与脉冲实时流转全光谱彩虹渐变', color: 'rainbow' },
    { id: 'crimson_abyss', icon: '🩸', name: '猩红深渊斩',   cost: 150, desc: '暗红鎏金高危刀光弹幕与深渊烈焰粒子',     color: '#ff2a55' },
    { id: 'cyber_matrix',  icon: '💚', name: '矩阵绿码流',   cost: 150, desc: '经典霓虹终端荧光绿算力代码流与电子火花',   color: '#22ff88' },
    { id: 'sakura_star',   icon: '🌸', name: '樱落星尘',     cost: 180, desc: '柔粉流金花瓣弹道与星尘拖尾特效',           color: '#ff85c0' },
    { id: 'void_gold',     icon: '👑', name: '鎏金奇点圣辉', cost: 240, desc: '耀眼白金帝王光束与奇点金辉爆发特效',       color: '#ffd166' },
  ];

  const MASTERY_TITLES = [
    '初识算力', '同步搭档', '高频共鸣', '算力默契', '架构同频',
    '深层链接', '核心信赖', '双生协议', '奇点契约', '灵魂共振 MAX',
  ];

  function getMasteryLevel(xp) {
    let lv = 1, cur = Math.max(0, xp | 0);
    while (lv < 10) {
      const need = lv * 180 + lv * lv * 60;
      if (cur < need) return { level: lv, xp: cur, next: need, title: MASTERY_TITLES[lv - 1] };
      cur -= need;
      lv++;
    }
    return { level: 10, xp: cur, next: 0, title: MASTERY_TITLES[9] };
  }

  const ENEMY_TYPES = {
    grunt:    { hp: 10,   speed: 70,  r: 12, dmg: 10, xp: 1,  color: '#ff4d6d' },
    runner:   { hp: 6,    speed: 140, r: 9,  dmg: 8,  xp: 1,  color: '#ffb703' },
    tank:     { hp: 70,   speed: 45,  r: 22, dmg: 20, xp: 6,  color: '#9b5de5' },
    spitter:  { hp: 16,   speed: 60,  r: 13, dmg: 10, xp: 3,  color: '#00f5d4', ranged: true },
    splitter: { hp: 26,   speed: 65,  r: 16, dmg: 12, xp: 2,  color: '#f15bb5', split: true },
    mini:     { hp: 5,    speed: 115, r: 8,  dmg: 6,  xp: 0,  color: '#ff8fd8' },
    charger:  { hp: 24,   speed: 75,  r: 14, dmg: 14, xp: 3,  color: '#ff7b00', charger: true },
    shielder: { hp: 42,   speed: 55,  r: 18, dmg: 15, xp: 5,  color: '#38bdf8', shielded: true },
    sniper:   { hp: 20,   speed: 56,  r: 14, dmg: 16, xp: 5,  color: '#fb7185', sniper: true },
    healer:   { hp: 30,   speed: 62,  r: 15, dmg: 10, xp: 5,  color: '#34d399', healer: true },
    leech:    { hp: 18,   speed: 128, r: 11, dmg: 11, xp: 4,  color: '#818cf8', leech: true },
    goldfish: { hp: 32,      speed: 150, r: 16, dmg: 6,  xp: 22, color: '#fde047', golden: true },
    dummy:    { hp: 9999999, speed: 0,   r: 28, dmg: 0,  xp: 0,  color: '#38bdf8', dummy: true },
    boss:     { hp: 1050,    speed: 58,  r: 48, dmg: 28, xp: 80, color: '#ff006e', boss: true },
  };

  const GAME_MODES = {
    normal:   { id: 'normal',   name: '标准无尽', desc: '5大阶段渐进成长 · 1.0x Token',                   spawnMult: 1.0,  hpMult: 1.0,  speedMult: 1.0,  bossInterval: 150, firstBossAt: 150, xpMult: 1.0,  tokenMult: 1.0, stageRate: 1.0 },
    hyper:    { id: 'hyper',    name: '超频狂潮', desc: '刷怪 +45% / 移速 +15% / 阶段 +25% · 1.5x Token', spawnMult: 1.45, hpMult: 1.15, speedMult: 1.15, bossInterval: 110, firstBossAt: 110, xpMult: 1.12, tokenMult: 1.5, stageRate: 1.25 },
    bossrush: { id: 'bossrush', name: 'Boss 车轮战', desc: '急速发育，每 45s 强袭 Boss · 2.0x Token',      spawnMult: 0.75, hpMult: 1.25, speedMult: 1.05, bossInterval: 45,  firstBossAt: 42,  xpMult: 1.25, tokenMult: 2.0, stageRate: 1.35 },
    chaos:    { id: 'chaos',    name: '🎲 随机配装', desc: '升级由系统自动随机派发(每5级双倍) · 1.6x Token', spawnMult: 1.18, hpMult: 1.12, speedMult: 1.06, bossInterval: 135, firstBossAt: 135, xpMult: 1.08, tokenMult: 1.6, autoRandomBuild: true, stageRate: 1.1 },
    campaign: { id: 'campaign', name: '🏆 随机闯关', desc: '逐关突围·每关随机奇异法则(禁射纯机甲/剑气/连闪等) · 2.2x Token', spawnMult: 1.15, hpMult: 1.08, speedMult: 1.05, bossInterval: 99999, firstBossAt: 99999, xpMult: 1.15, tokenMult: 2.2, stageRate: 1.15, campaign: true },
    fallen_genius: { id: 'fallen_genius', name: '🌠 陨落的天才', desc: '豆包娘独占·开局Lv.30全满技能·怪与你同级且越打越少，降至Lv.1通关 · 2.6x', spawnMult: 1.0, hpMult: 1.0, speedMult: 1.0, bossInterval: 99999, firstBossAt: 99999, xpMult: 1.0, tokenMult: 2.6, stageRate: 1.0, fallenGenius: true, lockedHero: 'doubao' },
    rollercoaster: { id: 'rollercoaster', name: '🎢 命运过山车', desc: '普通升级+中途随机暴升满级神装或跌回1级白板·支持无限次复活 · 1.8x', spawnMult: 1.12, hpMult: 1.08, speedMult: 1.05, bossInterval: 130, firstBossAt: 120, xpMult: 1.15, tokenMult: 1.8, stageRate: 1.1, rollercoaster: true, infiniteRevive: true },
    torment:  { id: 'torment',  name: '💀 极恶折磨', desc: '锁血瞬移BOSS/反转视野/全负面陷阱高频轰炸 · 3.8x Token', spawnMult: 1.65, hpMult: 2.20, speedMult: 1.05, bossInterval: 65, firstBossAt: 42, xpMult: 1.05, tokenMult: 3.8, stageRate: 1.5, torment: true },
    glass:    { id: 'glass',    name: '⚡ 玻璃大炮', desc: '全伤 +85% 暴击 +20% / 血量减半 敌伤 +55% · 1.9x', spawnMult: 1.28, hpMult: 1.20, speedMult: 1.10, bossInterval: 120, firstBossAt: 120, xpMult: 1.08, tokenMult: 1.9, glassCannon: true, stageRate: 1.15, hidden: true },
    blitz:    { id: 'blitz',    name: '🌪 阶段疾速', desc: '双倍阶段跃迁 · 后期指数爆发 · 2.2x Token',       spawnMult: 1.38, hpMult: 1.16, speedMult: 1.12, bossInterval: 95,  firstBossAt: 90,  xpMult: 1.25, tokenMult: 2.2, stageRate: 2.0, hidden: true },
    sandbox:  { id: 'sandbox',  name: '🧪 训练沙盒', desc: '自由刷木桩/测试15觉醒/召唤4变体Boss/无敌 · 0 Token',     spawnMult: 0,    hpMult: 1.00, speedMult: 1.00, bossInterval: 99999, firstBossAt: 99999, xpMult: 1.0, tokenMult: 0, stageRate: 1.0, sandbox: true, hidden: true },
  };

  const CAMPAIGN_RULES = [
    { id: 'mecha_only',      icon: '🤖', name: '智械代打协议', desc: '本关主武器禁止射击！免费装配满编浮游/炮台/蜂群机甲，随从伤害 ×2.2、攻速 ×1.6', noMainFire: true },
    { id: 'blade_storm',     icon: '⚔',  name: '剑气近战领域', desc: '射程减半，获赠额外环绕光刃 +2，每次冲刺与隔轮射击斩出双道剑气且近战剑伤 ×2.4' },
    { id: 'dash_overdrive',  icon: '💨', name: '零重力折跃战', desc: '移速 +35%、临时闪避充能 +2 且冷却减半，冲刺清弹并引爆冲击波，但敌速 +28%' },
    { id: 'glass_crit',      icon: '✧',  name: '极危暴击时刻', desc: '暴击率 +50%、暴伤 +120%，但承伤 ×1.7、护盾再生速度减半' },
    { id: 'chain_overload',  icon: '⚡', name: '高压雷暴矩阵', desc: '主武器攻击必触发 +3 跳思维链闪电且每 2.2s 天降雷暴，敌人血量 ×1.45' },
    { id: 'shield_reflect',  icon: '🛡', name: '棱镜反伤要塞', desc: '主武器伤害 -35%，护盾翻倍补满且冷却减半，反伤尖刺与弹反光束威力 ×2.8' },
    { id: 'hyper_gravity',   icon: '🌀', name: '奇点坍缩引力', desc: '脉冲新星与磁暴电球冷却减半、范围 +45% 并聚怪拉扯，敌潮密度 ×1.55' },
    { id: 'boss_duel',       icon: '👑', name: '双子裁决试炼', desc: '开局降临双精英护卫，击杀需求直降 45% 速召强袭守护 Boss，过关掉落双宝箱' },
  ];

  const BUILD_SYNERGIES = [
    {
      id: 'syn_mecha', icon: '🤖', name: '智械共鸣',
      desc: '机甲系模组总级 ≥5：全机甲伤害 +25% 且浮游双发；≥10 级每秒协同回盾 +4',
      keys: ['drone', 'turret', 'bomber_bot', 'mecha_guard', 'mecha_overclock'], need1: 5, need2: 10,
    },
    {
      id: 'syn_phantom', icon: '💨', name: '极影连闪',
      desc: '闪避/分身/移速总级 ≥4：每次冲刺额外生成残影并获得 2s +18% 攻速',
      keys: ['phase_dash', 'blink_counter', 'phase_clone', 'speed'], need1: 4, need2: 8,
    },
    {
      id: 'syn_blade', icon: '⚔', name: '剑域风暴',
      desc: '虚空剑气/环绕光刃/暴击总级 ≥5：光刃破盾伤害 +40%，每 3.2s 自动斩出一道剑气',
      keys: ['void_blade', 'orbit', 'crit'], need1: 5, need2: 9,
    },
    {
      id: 'syn_aegis', icon: '🛡', name: '圣盾堡垒',
      desc: '防御护盾系总级 ≥5：破盾震爆范围 +60%，协议防火墙充能速度 +35%',
      keys: ['shield', 'aegis', 'bastion', 'thorns', 'protocol_firewall', 'omni_shield'], need1: 5, need2: 10,
    },
  ];

  function getBuildSynergies(pl) {
    const lvls = (pl && pl.upgradeLevels) || {};
    return BUILD_SYNERGIES.map(sy => {
      let sum = 0;
      for (const k of sy.keys) sum += (lvls[k] || 0);
      return {
        id: sy.id, icon: sy.icon, name: sy.name, desc: sy.desc, sum,
        need1: sy.need1, need2: sy.need2,
        tier: sum >= sy.need2 ? 2 : (sum >= sy.need1 ? 1 : 0),
      };
    });
  }

  const DIFFICULTIES = {
    casual:    { id: 'casual',    name: '休闲标准', badge: '0.95x', desc: '敌血 0.95x / 敌伤 0.95x / 刷怪 1.0x · 入门高压自适应',       hpMult: 0.95, dmgMult: 0.95, spawnMult: 1.00, speedMult: 0.98, xpMult: 1.00, tokenMult: 0.90, skillMult: 0.60 },
    standard:  { id: 'standard',  name: '硬核协议', badge: '1.2x',  desc: '开局突袭 / 敌血 1.18x / 敌伤 1.25x / 刷怪 1.14x · 1.2x Token', hpMult: 1.18, dmgMult: 1.25, spawnMult: 1.14, speedMult: 1.06, xpMult: 1.00, tokenMult: 1.20, skillMult: 1.25 },
    hard:      { id: 'hard',      name: '高难绝境', badge: '2.4x',  desc: '开局围剿 / 敌血 2.35x / 敌伤 2.15x / 刷怪 1.48x · 1.75x Token', hpMult: 2.35, dmgMult: 2.15, spawnMult: 1.48, speedMult: 1.16, xpMult: 1.00, tokenMult: 1.75, skillMult: 1.65 },
    abyss:     { id: 'abyss',     name: '深渊狂潮', badge: '4.2x',  desc: '双精英起手 / 敌血 4.2x / 敌伤 3.1x / 极速突袭 · 2.5x Token',   hpMult: 4.20, dmgMult: 3.10, spawnMult: 1.78, speedMult: 1.24, xpMult: 1.04, tokenMult: 2.50, skillMult: 2.10 },
    nightmare: { id: 'nightmare', name: '炼狱终焉', badge: 'BOSS潮', desc: '小怪全员普难BOSS级 / 三锁血Mega-Boss / 全负面狂轰 · 4.0x Token', hpMult: 6.20, dmgMult: 4.20, spawnMult: 2.05, speedMult: 1.32, xpMult: 1.08, tokenMult: 4.00, skillMult: 2.80, bossMobs: true },
  };

  const STAGES = [
    { stage: 1, at: 0,   name: 'I · 序幕协议',   desc: '基础战术武装就绪',                      hpMult: 1.00, dmgMult: 1.00, speedMult: 1.00, skillChance: 0.04 },
    { stage: 2, at: 90,  name: 'II · 算力觉醒',  desc: '解锁 II 阶强力模组 · 敌人觉醒词缀技能', hpMult: 1.75, dmgMult: 1.32, speedMult: 1.09, skillChance: 0.22 },
    { stage: 3, at: 180, name: 'III · 矩阵异变', desc: '解锁 III 阶高危模组 · 升级扩至 4 选 1', hpMult: 3.40, dmgMult: 1.78, speedMult: 1.18, skillChance: 0.42 },
    { stage: 4, at: 300, name: 'IV · 奇点暴走',  desc: '解锁 IV 阶奇点模组 · 敌群指数级增压',   hpMult: 7.20, dmgMult: 2.45, speedMult: 1.26, skillChance: 0.64 },
    { stage: 5, at: 420, name: 'V · 终焉深渊',   desc: '解锁 V 阶终焉神装 · 无尽指数狂潮启动',  hpMult: 16.5, dmgMult: 3.45, speedMult: 1.35, skillChance: 0.84 },
  ];

  const ENEMY_SKILLS = [
    { id: 'blink',      icon: '⚡', name: '虚空闪现', desc: '远程追击时每 5.5s 突进闪现至玩家附近' },
    { id: 'barrage',    icon: '🔥', name: '环形弹幕', desc: '周期朝玩家齐射扇形暗红追踪弹幕' },
    { id: 'frost_aura', icon: '❄',  name: '寒霜减速', desc: '靠近玩家 145px 施加 -24% 移动减速' },
    { id: 'berserk_e',  icon: '💢', name: '狂暴过载', desc: '半血以下移速 +38% 且伤害提升 30%' },
    { id: 'vamp_link',  icon: '🩸', name: '嗜血再生', desc: '每秒持续回复最大生命值（精英与首领更强）' },
    { id: 'death_nova', icon: '💥', name: '亡语雷爆', desc: '击杀后延迟 0.55s 引爆地面危险冲击圈' },
    { id: 'jailer',     icon: '⛓',  name: '量子囚笼', desc: '展开力场囚笼封锁走位空间，并射出定身电索' },
    { id: 'stripper',   icon: '💀', name: '协议剥夺', desc: '射出噬能腐化球，命中扣减玩家技能等级并沉默主动技' },
    { id: 'reflector',  icon: '🪞', name: '镜像反伤', desc: '周期开启荆棘反射盾反弹弹幕，并吞噬周围经验晶回血' },
  ];

  const META_COSTS = [40, 80, 140, 220, 320];
  const META_BRANCHES = [
    { id: 'offense',  icon: '⚔', name: '火力暴走', tag: '极限爆发 · 暴击穿甲', color: '#ff4d6d', need: 10, masteryName: '🔥 火力过载', masteryDesc: '投入 ≥10 级激活：基础暴伤 +25%，连击 ≥30 时主武器伤害额外 +12%' },
    { id: 'defense',  icon: '🛡', name: '铁壁反伤', tag: '常驻护盾 · 弹反堡垒', color: '#38bdf8', need: 10, masteryName: '🛡 绝对堡垒', masteryDesc: '投入 ≥10 级激活：护盾存在时额外减伤 12%，破盾震爆范围 +35%' },
    { id: 'tech',     icon: '🤖', name: '智械技能', tag: '机甲随从 · 终极技流', color: '#c084fc', need: 10, masteryName: '🤖 集群过载', masteryDesc: '投入 ≥10 级激活：随从机甲射速 +20%，释放终极技后全机甲进入 4s 超频 (+40% 攻速)' },
    { id: 'tactical', icon: '💨', name: '机动战术', tag: '连闪游走 · 黑市发育', color: '#2dd4bf', need: 10, masteryName: '💨 暗影奇袭', masteryDesc: '投入 ≥10 级激活：冲刺后 2.5s 暴击率 +15%，单局结算 Token 收益 +15%' },
  ];
  const META_SHOP = [
    { id: 'm_dmg',    branch: 'offense',  icon: '⚔',  name: '算力超频', desc: '全武器基础伤害 +8% / 级',                 max: 5, costs: META_COSTS, apply: (p, lv) => { p.dmg *= 1 + lv * 0.08; } },
    { id: 'm_crit',   branch: 'offense',  icon: '🎯', name: '弱点解析', desc: '基础暴击率 +3%，暴伤 +10% / 级',          max: 5, costs: META_COSTS, apply: (p, lv) => { p.critChance += lv * 0.03; p.critMult += lv * 0.10; } },
    { id: 'm_fire',   branch: 'offense',  icon: '⚡', name: '射速压制', desc: '全武器射速 +6% / 级，满级并发弹道 +1',      max: 5, costs: META_COSTS, apply: (p, lv) => { p.fireInterval /= 1 + lv * 0.06; if (lv >= 5) p.multishot += 1; } },
    { id: 'm_pierce', branch: 'offense',  icon: '🔱', name: '破甲穿刺', desc: '对 Boss 与护盾伤害 +9% / 级，Lv.2/4 穿透 +1', max: 5, costs: META_COSTS, apply: (p, lv) => { p.pierce += Math.floor(lv / 2); p.bossDmgMult = (p.bossDmgMult || 1) * (1 + lv * 0.09); } },

    { id: 'm_hp',     branch: 'defense',  icon: '♥',  name: '冗余容器', desc: '初始生命上限 +15 / 级',                   max: 5, costs: META_COSTS, apply: (p, lv) => { p.maxHp += lv * 15; p.hp = p.maxHp; } },
    { id: 'm_shield', branch: 'defense',  icon: '🛡', name: '棱镜电容', desc: '初始常驻护盾上限 +14 / 级',               max: 5, costs: META_COSTS, apply: (p, lv) => { p.maxShield += lv * 14; p.shield += lv * 14; } },
    { id: 'm_sregen', branch: 'defense',  icon: '🔋', name: '护盾再生', desc: '常驻护盾恢复 +15% / 级，棱镜盾冷却 -5% / 级', max: 5, costs: META_COSTS, apply: (p, lv) => { p.shieldRegenMult *= 1 + lv * 0.15; p.aegisCdMax *= Math.max(0.65, 1 - lv * 0.05); } },
    { id: 'm_thorns', branch: 'defense',  icon: '✴',  name: '反震装甲', desc: '全额减伤 +4% / 级，Lv.3 赠反伤尖刺，Lv.5 赠防火墙', max: 5, costs: META_COSTS, apply: (p, lv) => { p.dmgTakenMult *= Math.max(0.72, 1 - lv * 0.04); if (lv >= 3) { p.thornsLevel = Math.max(p.thornsLevel || 0, 1); p.upgradeLevels.thorns = Math.max(p.upgradeLevels.thorns || 0, 1); } if (lv >= 5) { p.firewallLevel = Math.max(p.firewallLevel || 0, 1); p.firewallCharges = Math.max(p.firewallCharges || 0, 1); p.upgradeLevels.protocol_firewall = Math.max(p.upgradeLevels.protocol_firewall || 0, 1); } } },

    { id: 'm_xp',     branch: 'tech',     icon: '✦',  name: '知识蒸馏', desc: '经验获取效率 +8% / 级',                   max: 5, costs: META_COSTS, apply: (p, lv) => { p.xpGainMult *= 1 + lv * 0.08; } },
    { id: 'm_reroll', branch: 'tech',     icon: '↻',  name: 'Prompt调优', desc: '每级重抽 +1，满级开局护盾 +10',          max: 5, costs: META_COSTS, apply: (p, lv, s) => { s.rerolls += lv; if (lv >= 5) { p.maxShield += 10; p.shield += 10; } } },
    { id: 'm_mecha',  branch: 'tech',     icon: '🤖', name: '智械工坊', desc: '随从机甲伤害 +10% / 级，Lv.3 赠浮游炮，Lv.5 赠炮台', max: 5, costs: META_COSTS, apply: (p, lv) => { p.mechaDmgMult = (p.mechaDmgMult || 1) * (1 + lv * 0.10); if (lv >= 3) { p.droneCount += 1; p.upgradeLevels.drone = Math.max(p.upgradeLevels.drone || 0, 1); } if (lv >= 5) { p.turretLevel += 1; p.upgradeLevels.turret = Math.max(p.upgradeLevels.turret || 0, 1); } } },
    { id: 'm_ult',    branch: 'tech',     icon: '★',  name: '超算核心', desc: '终极技威力 +10%、冷却 -6% / 级，满级开局满能量', max: 5, costs: META_COSTS, apply: (p, lv) => { p.ultCdMax *= Math.max(0.66, 1 - lv * 0.06); p.ultDmgMult = (p.ultDmgMult || 1) * (1 + lv * 0.10); if (lv >= 5) p.ultCd = 0; else p.ultCd = Math.min(p.ultCd, p.ultCdMax * 0.65); } },

    { id: 'm_speed',  branch: 'tactical', icon: '»',  name: '量子微步', desc: '基础移动速度 +5% / 级',                   max: 5, costs: META_COSTS, apply: (p, lv) => { p.speed *= 1 + lv * 0.05; } },
    { id: 'm_magnet', branch: 'tactical', icon: '◎',  name: '广域检索', desc: '初始拾取范围 +15% / 级',                  max: 5, costs: META_COSTS, apply: (p, lv) => { p.magnet *= 1 + lv * 0.15; } },
    { id: 'm_dash',   branch: 'tactical', icon: '💨', name: '折跃引擎', desc: '冲刺冷却 -6%、无敌 +0.05s / 级，Lv.4 开局 2 连闪', max: 5, costs: META_COSTS, apply: (p, lv) => { p.metaDashCdMult = Math.max(0.65, 1 - lv * 0.06); p.metaDashIfr = (p.metaDashIfr || 0) + lv * 0.05; if (lv >= 4) { p.dashMaxCharges = Math.max(p.dashMaxCharges || 1, 2); p.dashCharges = p.dashMaxCharges; } } },
    { id: 'm_greed',  branch: 'tactical', icon: '🪙', name: '黑市套利', desc: '开局信用点 +25、击杀产出 +12% / 级，满级视野 +12%', max: 5, costs: META_COSTS, apply: (p, lv) => { p.startCredits = (p.startCredits || 0) + lv * 25; p.creditMult = (p.creditMult || 1) * (1 + lv * 0.12); if (lv >= 5) p.fovMult = Math.min(1.65, (p.fovMult || 1) * 1.12); } },
  ];
  function getMetaMastery(meta) {
    const sums = { offense: 0, defense: 0, tech: 0, tactical: 0 };
    if (meta && typeof meta === 'object') {
      for (const m of META_SHOP) {
        sums[m.branch] = (sums[m.branch] || 0) + Math.min(m.max, Math.max(0, meta[m.id] | 0));
      }
    }
    const active = {};
    for (const b of META_BRANCHES) active[b.id] = (sums[b.id] || 0) >= b.need;
    return { sums, active };
  }

  const ACHIEVEMENTS = [
    { id: 'ach_kill_500',   icon: '⚔', name: '初试算力',     desc: '单局击杀 500 名敌人',       reward: 100, check: s => s.kills >= 500 },
    { id: 'ach_kill_2000',  icon: '☠', name: '弹幕收割者',   desc: '单局击杀 2000 名敌人',      reward: 150, check: s => s.kills >= 2000 },
    { id: 'ach_boss',       icon: '♛', name: '架构破壁人',   desc: '单局击破任意阶段 Boss',     reward: 120, check: s => s.bossesKilled >= 1 },
    { id: 'ach_evo',        icon: '★', name: '超限觉醒',     desc: '合成任意觉醒武装',          reward: 120, check: s => (s.players || [s]).some(p => EVOLUTIONS.some(ev => (p.upgradeLevels[ev.id] || 0) > 0)) },
    { id: 'ach_reflect_30', icon: '⛨', name: '绝对防壁',     desc: '单局圣盾弹反 30 发弹幕',    reward: 120, check: s => s.reflectedCount >= 30 },
    { id: 'ach_beacon_2',   icon: '◈', name: '信标架构师',   desc: '单局完成 2 次信号信标占领', reward: 120, check: s => s.beaconsDone >= 2 },
    { id: 'ach_goldfish',   icon: '✦', name: '摸鱼大师',     desc: '单局捕获黄金算力鱼',        reward: 100, check: s => s.goldfishKilled >= 1 },
    { id: 'ach_survive_5m', icon: '⏱', name: '长上下文大师', desc: '单局存活满 5 分钟',         reward: 150, check: s => s.time >= 300 },
    { id: 'ach_struct',     icon: '🗼', name: '战术地形师',   desc: '单局激活或引爆 3 座战场设施', reward: 120, check: s => (s.structuresUsed || 0) >= 3 },
    { id: 'ach_evo_master', icon: '💠', name: '全能武装库',   desc: '单局合成 3 种以上觉醒武装',   reward: 160, check: s => (s.players || [s]).some(p => EVOLUTIONS.filter(ev => (p.upgradeLevels[ev.id] || 0) > 0).length >= 3) },
    { id: 'ach_bounty',     icon: '🎯', name: '王牌赏金猎人', desc: '单局完成 3 项战术悬赏',       reward: 140, check: s => (s.bountiesDone || 0) >= 3 },
    { id: 'ach_sss',        icon: '🔥', name: 'SSS 超频传说', desc: '单局达成 SSS 算力狂潮 (250 连击)', reward: 150, check: s => (s.maxCombo || 0) >= 250 },
    { id: 'ach_daily',      icon: '📅', name: '每日破局者',   desc: '在每日算力挑战中存活满 90 秒', reward: 150, check: s => !!s.dailyChallenge && s.time >= 90 },
    { id: 'ach_relic_win',  icon: '💎', name: '遗物掌控者',   desc: '装备任意战术遗物击破 1 名 Boss', reward: 140, check: s => !!(s.relicId && s.relicId !== 'none') && (s.bossesKilled || 0) >= 1 },
    { id: 'ach_merchant',      icon: '🛒', name: '黑市大金主', desc: '单局在赛博黑市购买 3 件战术物品',         reward: 140, check: s => (s.merchantBuys || 0) >= 3 },
    { id: 'ach_dps_10k',       icon: '📈', name: '算力破万输出', desc: '单局峰值实时 DPS 突破 1,500',            reward: 150, check: s => (s.peakDps || 0) >= 1500 },
    { id: 'ach_cage_break',    icon: '⛓', name: '破笼而出',   desc: '单局击破或顶住 3 次赛博力场囚笼存活',       reward: 150, check: s => (s.cagesSurvived || 0) >= 3 },
    { id: 'ach_strip_survive', icon: '💀', name: '残缺逆袭',   desc: '在技能等级被剥夺过的战局中击破 1 名 Boss',   reward: 180, check: s => (s.skillsStripped || 0) >= 1 && (s.bossesKilled || 0) >= 1 },
    { id: 'ach_firewall',      icon: '🔐', name: '协议铁壁',   desc: '单局用协议防火墙免疫抵挡 3 次控制或剥夺技能', reward: 150, check: s => (s.firewallBlocks || 0) >= 3 },
    { id: 'ach_clone_army',    icon: '👥', name: '幻影剑宗',   desc: '单局召唤 10 次量子分身或挥出 20 道虚空剑气', reward: 160, check: s => (s.clonesSpawned || 0) >= 10 || (s.slashesFired || 0) >= 20 },
    { id: 'ach_dash_breaker',  icon: '💨', name: '踏虚破笼',   desc: '单局用「量子折跃步」闪避特攻震碎 2 座量子囚笼', reward: 160, check: s => (s.dashCageBreaks || 0) >= 2 },
    { id: 'ach_campaign_5',    icon: '🏆', name: '闯关破局者', desc: '在「🏆 随机闯关」模式通关第 5 关随机法则试炼', reward: 180, check: s => (s.campaignStage || 0) >= 6 },
    { id: 'ach_fallen_genius', icon: '🌠', name: '返璞归真',   desc: '使用豆包娘在「🌠 陨落的天才」从 Lv.30 降至 Lv.1 成功通关', reward: 220, check: s => s.gameMode === 'fallen_genius' && s.phase === 'victory' },
    { id: 'ach_rollercoaster', icon: '🎢', name: '大起大落',   desc: '在「🎢 命运过山车」单局内同时经历过满级神装与 1 级白板', reward: 180, check: s => s.gameMode === 'rollercoaster' && !!s.fateSawMax && !!s.fateSawZero },
  ];

  function calcTokens(S) {
    const GM = GAME_MODES[S.gameMode] || GAME_MODES.normal;
    if (GM.sandbox || GM.tokenMult === 0) return 0;
    const DIFF = DIFFICULTIES[S.difficulty] || DIFFICULTIES.standard;
    const skillMult = Array.isArray(S.enabledEnemySkills) ? (1 + S.enabledEnemySkills.length * 0.05) : 1;
    const bountyUnit = (S.dailyChallenge && S.dailyChallenge.mutatorId === 'bounty_rush') ? 36 : 18;
    const relicMult = S.relicId === 'relic_greed_ledger' ? 1.25 : 1;
    const dailyMult = S.dailyChallenge ? 1.40 : 1;
    const base = Math.floor(
      S.kills * 0.08 + S.time * 0.35 + (S.bossesKilled || 0) * 35
      + (S.beaconsDone || 0) * 20 + (S.goldfishKilled || 0) * 25 + (S.bountiesDone || 0) * bountyUnit
      + (S.victory ? 120 : 0)
    );
    return Math.max(5, Math.round(base * (GM.tokenMult || 1) * (DIFF.tokenMult || 1) * skillMult * relicMult * dailyMult * (S.metaTokenMult || 1)));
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
    { id: 'shield', minStage: 1, icon: '◈', name: '常驻力场盾', desc: '常驻护盾 +42(+18%血上限)，再生效率 +28%，破盾大范围震爆', max: 5, apply: p => { const add = 42 + Math.round(p.maxHp * 0.18); p.maxShield += add; p.shield = Math.min(Math.max(p.maxShield, p.shield), p.shield + add); p.shieldRegenMult *= 1.28; } },
    { id: 'aegis',  minStage: 1, icon: '⛨', name: '反击圣盾', desc: '旋转护板弹反增效，【E 棱镜】持续 +0.22s / 冷却 -1.0s，护盾 +25', max: 5, apply: p => { p.aegisLevel++; p.aegisCdMax = Math.max(6.2, p.aegisCdMax - 1.0); p.aegisMax += 0.22; p.maxShield += 25; p.shield = Math.min(Math.max(p.maxShield, p.shield), p.shield + 25); } },
    { id: 'crit',   minStage: 1, icon: '✧', name: '弱点解析', desc: '暴击率 +10%，暴击伤害 +25%',        max: 4, apply: p => { p.critChance += 0.10; p.critMult += 0.25; } },
    { id: 'meteor', minStage: 1, icon: '☄', name: '算力星陨', desc: '周期在敌群上空召唤大范围轨道轰炸',   max: 5, apply: p => { p.meteorLevel++; p.meteorCd = Math.min(p.meteorCd, 0.6); } },
    { id: 'vision', minStage: 1, icon: '🔭', name: '鹰眼广角协议', desc: '战局视野扩大 +14%(上限 +56%)，索敌与航程提升，暴击 +4%', max: 4, apply: p => { p.visionLevel++; p.fovMult = Math.min(1.56, +(1 + p.visionLevel * 0.14).toFixed(2)); p.bulletLife *= 1.09; p.critChance += 0.04; } },
    { id: 'vamp',   minStage: 2, icon: '🩸', name: '算力汲取', desc: '【II阶】暴击与击杀回复生命与常驻护盾 (+1.5/级)', max: 4, apply: p => { p.vampLevel++; } },
    { id: 'frost',  minStage: 2, icon: '❄',  name: '绝对零度弹', desc: '【II阶】攻击冰冻减速敌群 30%，对受冻目标伤害 +14%/级', max: 4, apply: p => { p.frostLevel++; } },
    { id: 'execute', minStage: 2, icon: '🗡', name: '斩杀协议', desc: '【II阶】对半血以下敌人与首领造成 +24%/级 处决增伤', max: 4, apply: p => { p.executeLevel++; } },
    { id: 'bastion', minStage: 2, icon: '🛡', name: '壁垒共鸣', desc: '【II阶】持盾时全伤害 +14%/级、全减伤 +8%/级，护盾 +35', max: 4, apply: p => { p.bastionLevel++; p.maxShield += 35; p.shield = Math.min(Math.max(p.maxShield, p.shield), p.shield + 35); } },
    { id: 'berserk', minStage: 3, icon: '🔥', name: '狂战超频', desc: '【III阶】全伤 +14%，且随已损生命/护盾比例提升射速与暴伤', max: 4, apply: p => { p.berserkLevel++; p.dmg *= 1.14; } },
    { id: 'ricochet', minStage: 3, icon: '☄', name: '量子跳弹', desc: '【III阶】弹幕终结或暴击时分裂 1~2 枚寻的折射弹', max: 4, apply: p => { p.ricochetLevel++; } },
    { id: 'thorns',  minStage: 3, icon: '✴',  name: '反震荆棘盾', desc: '【III阶】护盾受击喷射环形穿甲反击弹幕，护盾 +30', max: 4, apply: p => { p.thornsLevel++; p.maxShield += 30; p.shield = Math.min(Math.max(p.maxShield, p.shield), p.shield + 30); } },
    { id: 'ult_core', minStage: 1, icon: '★', name: '终极充能核心', desc: '终极技冷却 -14% 且终极技伤害/威力 +28%、范围大幅拓展', max: 5, apply: p => { p.ultLevel++; p.ultCdMax *= 0.86; } },
    { id: 'ult_amp',  minStage: 2, icon: '✴', name: '终极超载增幅', desc: '【II阶】终极技附带目标最大生命真伤，持续时间与无敌帧显著延长', max: 4, apply: p => { p.ultAmpLevel++; p.dmg *= 1.06; } },
    { id: 'ult_echo', minStage: 3, icon: '🔁', name: '奇点余震回响', desc: '【III阶】释放终极技后每隔 1.05s 追加 1~3 次清弹高伤余震新星', max: 3, apply: p => { p.ultEchoLevel++; } },
    { id: 'gravity', minStage: 4, icon: '🌀', name: '引力奇点井', desc: '【IV阶】主武器暴击触发重力涡流聚怪脉冲与压碎伤害', max: 3, apply: p => { p.gravityLevel++; } },
    { id: 'phoenix', minStage: 4, icon: '🕊', name: '不死凤凰协议', desc: '【IV阶】致命伤免死一次并满盾爆炸复活（冷却 65s，缩 12s/级）', max: 3, apply: p => { p.phoenixLevel++; } },
    { id: 'shield_nova', minStage: 4, icon: '💠', name: '圣盾冲击波', desc: '【IV阶】周期脉冲清除敌方弹幕并回盾，护盾 +35', max: 4, apply: p => { p.shieldNovaLevel++; p.shieldNovaCd = Math.min(p.shieldNovaCd, 0.4); p.maxShield += 35; p.shield = Math.min(Math.max(p.maxShield, p.shield), p.shield + 35); } },
    { id: 'singularity', minStage: 5, icon: '✴', name: '奇点真伤炮', desc: '【V阶】命中附带目标最大生命百分比真实伤害，暴伤 +45%', max: 3, apply: p => { p.singularityLevel++; p.critMult += 0.45; } },
    { id: 'omni_shield', minStage: 5, icon: '⛨', name: '全能神盾协议', desc: '【V阶】护盾 +90(+25%血上限)，实战每秒持续回盾且持盾免减速', max: 3, apply: p => { const a = 90 + Math.round(p.maxHp * 0.25); p.omniShieldLevel++; p.maxShield += a; p.shield = Math.min(Math.max(p.maxShield, p.shield), p.shield + a); } },
    { id: 'turret',         minStage: 1, icon: '🗼', name: '战术炮台机甲', desc: '周期在战场部署自动索敌穿透射击的迷你机甲炮台', max: 4, apply: p => { p.turretLevel++; p.turretCd = Math.min(p.turretCd, 0.25); } },
    { id: 'bomber_bot',     minStage: 1, icon: '🐝', name: '自爆蜂群机甲', desc: '持续释放高速寻敌微缩自爆蜂群机甲，碰撞引发范围轰炸', max: 4, apply: p => { p.bomberLevel++; p.bomberCd = Math.min(p.bomberCd, 0.25); } },
    { id: 'mecha_guard',    minStage: 2, icon: '🤖', name: '重装泰坦僚机', desc: '【II阶】召唤重装泰坦机甲贴身巡航，格挡敌弹并近身重击', max: 4, apply: p => { p.mechaGuardLevel++; } },
    { id: 'mecha_overclock', minStage: 2, icon: '⚙', name: '机甲核心超频', desc: '【II阶】全部小机甲(浮游/炮台/蜂群/泰坦)伤害 +32%、攻速 +22%/级', max: 4, apply: p => { p.mechaOverclock++; } },
    { id: 'poison_core',    minStage: 1, icon: '☣',  name: '纳米蚀骨毒雾', desc: '攻击附带可叠加腐蚀毒素持续掉血，宿主阵亡向周围扩散', max: 4, apply: p => { p.poisonLevel++; } },
    { id: 'phase_clone',       minStage: 2, icon: '👤', name: '量子残影分身', desc: '【II阶】周期与冲刺召唤全息分身嘲讽敌群并自动射击，消散引爆冲击波', max: 4, apply: p => { p.cloneLevel++; p.cloneCd = Math.min(p.cloneCd, 0.4); } },
    { id: 'void_blade',        minStage: 1, icon: '⚔',  name: '虚空斩裂剑气', desc: '每 4 轮主武器射击斩出穿透弧形剑气，斩毁敌弹并对护盾造成 +50% 破甲伤', max: 4, apply: p => { p.slashLevel++; } },
    { id: 'overcharge_orb',    minStage: 2, icon: '🔮', name: '磁暴聚能电球', desc: '【II阶】周期发射缓速穿透雷暴电球，持续电击牵引周遭敌群', max: 4, apply: p => { p.plasmaLevel++; p.plasmaCd = Math.min(p.plasmaCd, 0.5); } },
    { id: 'protocol_firewall', minStage: 2, icon: '🔐', name: '协议防火墙',   desc: '【II阶】获得可充能反制护膜，免疫抵挡「剥夺/定身/沉默/禁疗/反转」并反震脉冲', max: 3, apply: p => { p.firewallLevel++; p.firewallCharges = Math.min(p.firewallLevel, (p.firewallCharges || 0) + 1); } },
    { id: 'phase_dash',        minStage: 1, icon: '💨', name: '量子折跃步',   desc: '闪避冷却 -14% / 无敌与移速延长，Lv.2 连闪+1(两连闪破囚笼)、Lv.4 再+1 充能且单闪瞬碎囚笼', max: 5, apply: p => { p.dashLevel++; p.dashMaxCharges = (p.dashLevel >= 4 ? 3 : (p.dashLevel >= 2 ? 2 : 1)) + (p.evoDashBreaker ? 1 : 0); p.dashCharges = Math.min(p.dashMaxCharges, (p.dashCharges || 0) + 1); } },
    { id: 'blink_counter',     minStage: 2, icon: '⚡', name: '瞬影反击刃',   desc: '【II阶】冲刺清除近身敌弹、回复常驻护盾并射出反击追踪光箭（对囚笼 2.5x 破盾）', max: 4, apply: p => { p.blinkCounterLevel++; } },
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
      apply: p => { p.evoAegis = true; p.maxShield += 75; p.shield += 75; p.aegisCdMax *= 0.8; },
    },
    {
      id: 'evo_bastion', icon: '🛡', name: '不动明王壁垒', rarity: 'evo',
      desc: '【觉醒武装】护盾 +120、伤害 +25%，【E】展开护盾立刻触发真伤反震波',
      req: { bastion: 3, thorns: 2 },
      apply: p => { p.evoBastion = true; p.maxShield += 120; p.shield += 120; p.dmg *= 1.25; },
    },
    {
      id: 'evo_meteor', icon: '☄', name: '灭世天罚矩阵', rarity: 'evo',
      desc: '【觉醒武装】暴击率 +15%、暴伤 +50%，每次星陨额外追加连锁集束轰炸',
      req: { meteor: 3, crit: 2 },
      apply: p => { p.evoMeteor = true; p.critChance += 0.15; p.critMult += 0.5; },
    },
    {
      id: 'evo_frost', icon: '❄', name: '永冬碎冰破', rarity: 'evo',
      desc: '【觉醒武装】穿透 +1，击杀受冻敌人爆裂 6 枚高伤追踪冰刺弹幕',
      req: { frost: 3, ricochet: 2 },
      apply: p => { p.evoFrost = true; p.pierce += 1; },
    },
    {
      id: 'evo_mecha_swarm', icon: '👑', name: '终极机甲军团', rarity: 'evo',
      desc: '【机甲觉醒】浮游机甲 +2，自爆蜂群引爆分裂追踪弹并为本体回盾',
      req: { drone: 2, bomber_bot: 2 },
      apply: p => { p.evoMechaSwarm = true; p.droneCount += 2; },
    },
    {
      id: 'evo_fortress_mech', icon: '🏯', name: '轨道堡垒矩阵', rarity: 'evo',
      desc: '【机甲觉醒】炮台与泰坦机甲间建立高压电弧激光连线，持续灼烧穿越敌群',
      req: { turret: 2, mecha_guard: 2 },
      apply: p => { p.evoFortressMech = true; },
    },
    {
      id: 'evo_mecha_command', icon: '🦾', name: '智械天网主脑', rarity: 'evo',
      desc: '【机甲觉醒】全部小机甲伤害 +80% 并自动拾取附近晶体，每 3.5s 齐射超算轨道炮',
      req: { mecha_overclock: 2, drone: 2 },
      apply: p => { p.evoMechaCommand = true; },
    },
    {
      id: 'evo_plague_nova', icon: '☣', name: '蚀骨瘟疫奇点', rarity: 'evo',
      desc: '【毒雾觉醒】中毒敌人死亡引爆范围剧毒冲击波，大幅放大毒素连锁传播',
      req: { poison_core: 2, gravity: 2 },
      apply: p => { p.evoPlagueNova = true; },
    },
    {
      id: 'evo_ult_apocalypse', icon: '💠', name: '终焉算力天劫', rarity: 'evo',
      desc: '【终极觉醒】终极技冷却 -25%、威力翻倍，释放同步降下 6 道天劫星陨并回满护盾',
      req: { ult_core: 3, ult_amp: 2 },
      apply: p => { p.evoUlt = true; p.ultCdMax *= 0.75; },
    },
    {
      id: 'evo_phantom_army', icon: '👥', name: '无限镜像兵团', rarity: 'evo',
      desc: '【觉醒武装】分身上限 +2、全额并发射击且继承思维链闪电，消散引发大范围星爆',
      req: { phase_clone: 3, multi: 3 },
      apply: p => { p.evoPhantom = true; },
    },
    {
      id: 'evo_void_reaper', icon: '🌙', name: '永夜断罪剑域', rarity: 'evo',
      desc: '【觉醒武装】每 2 轮射击斩出双交叉极刃剑气，清空路径弹幕、必暴击首领且 3x 破囚笼',
      req: { void_blade: 3, crit: 3 },
      apply: p => { p.evoVoidReaper = true; p.critMult += 0.35; },
    },
    {
      id: 'evo_dash_breaker', icon: '🌀', name: '虚空破枷幻影', rarity: 'evo',
      desc: '【觉醒武装】闪避充能上限额外 +1，闪避秒破一切囚笼、触发 1.8s +35% 暴击与 2 道虚空斩裂剑气',
      req: { phase_dash: 3, blink_counter: 2 },
      apply: p => { p.evoDashBreaker = true; p.dashMaxCharges = (p.dashLevel >= 4 ? 3 : 2) + 1; p.dashCharges = p.dashMaxCharges; },
    },
  ];
  const MAX_SKILL_POINTS = UPGRADES.reduce((acc, u) => acc + u.max, 0) + EVOLUTIONS.length;
  const FALLEN_START_LEVEL = 1 + MAX_SKILL_POINTS;
  GAME_MODES.fallen_genius.desc = `豆包娘独占·开局全技能满级(Lv.${FALLEN_START_LEVEL})·禁学技能，每次升级反降1级+自选1技能降1级+全场怪同降1级，降至Lv.1零技能通关 · 2.6x`;
  {
    const fgAch = ACHIEVEMENTS.find(a => a.id === 'ach_fallen_genius');
    if (fgAch) fgAch.desc = `使用豆包娘在「🌠 陨落的天才」从满技能 Lv.${FALLEN_START_LEVEL} 降至 Lv.1 零技能通关`;
  }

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
    {
      id: 'overclock_crit', icon: '✧', name: '超限狙击', rarity: 'overclock', max: Infinity,
      desc: '【超限突破】暴击率 +8%，暴击伤害 +35%',
      apply: p => { p.critChance += 0.08; p.critMult += 0.35; },
    },
    {
      id: 'overclock_shield', icon: '◈', name: '超限神盾', rarity: 'overclock', max: Infinity,
      desc: '【超限突破】常驻护盾上限 +65 并恢复 120 护盾，再生 +20%',
      apply: p => { p.maxShield += 65; p.shield = Math.min(Math.max(p.maxShield, p.shield), p.shield + 120); p.shieldRegenMult *= 1.2; },
    },
    {
      id: 'overclock_vamp', icon: '🩸', name: '超限鲜血', rarity: 'overclock', max: Infinity,
      desc: '【超限突破】立刻回复 60% 生命，生命上限 +35，吸血 +1.5',
      apply: p => { p.maxHp += 35; p.hp = Math.min(p.maxHp, p.hp + p.maxHp * 0.6); p.vampLevel += 1; },
    },
    {
      id: 'overclock_true', icon: '✴', name: '超限真伤', rarity: 'overclock', max: Infinity,
      desc: '【超限突破】奇点真实伤害倍率强化 (+1 阶)，伤害 +10%',
      apply: p => { p.singularityLevel += 1; p.dmg *= 1.1; },
    },
    {
      id: 'overclock_swarm', icon: '⁂', name: '超限齐射', rarity: 'overclock', max: Infinity,
      desc: '【超限突破】并发子弹 +1，思维链闪电跳跃 +1',
      apply: p => { p.multishot += 1; p.chain += 1; },
    },
    {
      id: 'overclock_speed', icon: '»', name: '超限神速', rarity: 'overclock', max: Infinity,
      desc: '【超限突破】移动速度 +10%，拾取范围 +18%，暴击 +5%',
      apply: p => { p.speed *= 1.10; p.magnet *= 1.18; p.critChance += 0.05; },
    },
    {
      id: 'overclock_ult', icon: '★', name: '超限终端', rarity: 'overclock', max: Infinity,
      desc: '【超限突破】终极技冷却立刻归零、上限 -8%，全伤害 +15%',
      apply: p => { p.ultCd = 0; p.ultCdMax *= 0.92; p.dmg *= 1.15; },
    },
    {
      id: 'overclock_aura', icon: '❂', name: '超限光轮', rarity: 'overclock', max: Infinity,
      desc: '【超限突破】环绕光刃 +1 且全技能伤害 +22%',
      apply: p => { p.orbitCount += 1; p.dmg *= 1.22; },
    },
  ];

  const JACKPOT_UPGRADES = [
    {
      id: 'jp_max_one', icon: '🎰', name: '豪赌 · 满级飞升', rarity: 'jackpot', jackpot: true, winChance: 0.72,
      desc: '【顶级大奖】72% 概率随机将 1 项技能直接升至满级 MAX（全满则全伤+45%）；28% 概率清空全部已学技能！',
    },
    {
      id: 'jp_god_mode', icon: '👑', name: '豪赌 · 奇点神恩', rarity: 'jackpot', jackpot: true, winChance: 0.68,
      desc: '【顶级大奖】68% 概率伤害×1.65、射速+35%、护盾+80 并回满状态；32% 概率清空全部技能并损失 50% 血！',
    },
    {
      id: 'jp_evo_burst', icon: '💎', name: '豪赌 · 觉醒跃迁', rarity: 'jackpot', jackpot: true, winChance: 0.65,
      desc: '【顶级大奖】65% 概率直获 1 项未解锁觉醒武装 +2 重抽 +3000 分；35% 概率清空全部已学技能！',
    },
    {
      id: 'jp_mecha_legion', icon: '🤖', name: '豪赌 · 机甲天灾', rarity: 'jackpot', jackpot: true, winChance: 0.70,
      desc: '【顶级大奖】70% 概率全机甲系技能(浮游/炮台/蜂群/泰坦/超频)集体 +2 级；30% 概率过载变砖清空全部技能！',
    },
  ];

  const CELL = 64;
  const ARENA_R = 2600;
  const SPAWN_CAP = 190;
  const MAX_ENEMIES = 220, MAX_PARTICLES = 220, MAX_GEMS = 260, MAX_TEXTS = 36;
  const MAX_BULLETS = 320, MAX_EBULLETS = 180, MAX_NOVAS = 24, MAX_BOLTS = 42, MAX_STRIKES = 24, MAX_BEAMS = 16, MAX_HAZARDS = 22;
  const cellKey = (cx, cy) => (cx + 32768) * 65536 + (cy + 32768);

  function clampArena(obj, margin) {
    if (!obj) return;
    const lim = Math.max(200, ARENA_R - (margin || 0));
    if (!Number.isFinite(obj.x) || !Number.isFinite(obj.y)) { obj.x = 0; obj.y = 0; return; }
    const d2 = obj.x * obj.x + obj.y * obj.y;
    if (d2 > lim * lim) {
      const d = Math.sqrt(d2) || 1;
      obj.x = obj.x / d * lim;
      obj.y = obj.y / d * lim;
    }
  }

  function calcXpNext(lv) {
    if (lv <= 1) return 38;
    if (lv < 8) return Math.floor(34 + lv * 18 + lv * lv * 4.5);
    if (lv < 16) return Math.floor(420 + (lv - 7) * 95 + Math.pow(lv - 7, 2.05) * 32);
    return Math.floor((2450 + (lv - 15) * 420 + Math.pow(lv - 15, 2.22) * 85) * Math.pow(1.11, Math.min(30, lv - 16)));
  }
  function fallenDegradeXp(lv) {
    const ratio = Math.max(0, Math.min(1, (Math.max(1, lv) - 1) / Math.max(1, FALLEN_START_LEVEL - 1)));
    return Math.max(6, Math.round(6 + ratio * 18));
  }
  const DOUBAO_NONSENSE_LINES = [
    '我用最直白、最不绕弯子的话告诉你：这个大招你确实按成功了，而且啥效果也没有！',
    '首先第一点，大招已经进入了冷却；其次第二点，刚才屏幕里什么伤害都没有发生！',
    '省流总结：刚才按下去的这一下除了在顶部弹出这行废话之外，跟没按完全一模一样。',
    '说白了就是，如果你指望豆包娘的大招帮你清屏，那只能建议你靠走位硬抗了。',
    '经过严谨的多维度分析，本技能在本帧造成 0 点伤害、提供 0 点护盾，谢谢收听。',
  ];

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
    const gameMode = GAME_MODES[(sd && sd.gameMode) || opts.gameMode] ? ((sd && sd.gameMode) || opts.gameMode) : 'normal';
    const GM = GAME_MODES[gameMode];
    const heroId = GM.lockedHero ? GM.lockedHero : resolveHeroId((sd && sd.heroId) || opts.heroId);
    const relicRaw = (sd && sd.relicId) || opts.relicId || 'none';
    const relicId = RELICS.some(r => r.id === relicRaw) ? relicRaw : 'none';
    const dailyChallenge = (sd && sd.dailyChallenge) ? sd.dailyChallenge : (opts.dailyChallenge || null);
    const dailyMut = (dailyChallenge && dailyChallenge.mutatorId) || null;
    const difficulty = DIFFICULTIES[(sd && sd.difficulty) || opts.difficulty] ? ((sd && sd.difficulty) || opts.difficulty) : 'standard';
    const DIFF = DIFFICULTIES[difficulty];
    const coopCfg = sd
      ? (sd.coop && Array.isArray(sd.players) && sd.players.length > 1
          ? { allies: sd.players.slice(1).map(p => ({ heroId: p.heroId, bot: !!p.bot })) }
          : null)
      : (opts.coop && typeof opts.coop === 'object' ? opts.coop : (opts.coop ? {} : null));
    const isCoop = !!coopCfg;
    const H = HEROES[heroId];
    const allSkillIds = ENEMY_SKILLS.map(s => s.id);
    const enabledEnemySkills = GM.torment
      ? allSkillIds.slice()
      : (Array.isArray(sd && sd.enabledEnemySkills)
          ? sd.enabledEnemySkills.filter(id => allSkillIds.includes(id))
          : (Array.isArray(opts.enemySkills)
              ? opts.enemySkills.filter(id => allSkillIds.includes(id))
              : allSkillIds.slice()));

    function makePlayerState(hid, id, x, y, meta, isBot, heroPerk, masteryLvArg) {
      const hero = HEROES[hid];
      const hs = hero.stats;
      const validPerk = (HERO_PERKS[hid] || []).some(pk => pk.id === heroPerk) ? heroPerk : null;
      const masteryLv = Math.min(10, Math.max(1, (masteryLvArg | 0) || 1));
      const baseShield = hs.baseShield || Math.round(hs.hp * 0.42);
      const p = {
        id, heroId: hid, heroPerk: validPerk, relicId, masteryLv, gemPulseAcc: 0, timeAnchorCd: 0, bot: !!isBot, _meta: meta ? Object.assign({}, meta) : null,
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
        vampLevel: 0, frostLevel: 0, executeLevel: 0, bastionLevel: 0,
        berserkLevel: 0, ricochetLevel: 0, thornsLevel: 0,
        gravityLevel: 0, phoenixLevel: 0, phoenixCd: 0,
        shieldNovaLevel: 0, shieldNovaCd: 0,
        singularityLevel: 0, omniShieldLevel: 0, slowTimer: 0, curseSlowTimer: 0, jamTimer: 0, shieldBoostTimer: 0,
        turretLevel: 0, turretCd: 0, turrets: [],
        bomberLevel: 0, bomberCd: 0, bombers: [],
        mechaGuardLevel: 0, mechaGuards: [], mechaOverclock: 0, mechaBeamCd: 0,
        poisonLevel: 0,
        cloneLevel: 0, cloneCd: 0, slashLevel: 0, plasmaLevel: 0, plasmaCd: 0,
        firewallLevel: 0, firewallCharges: 0, firewallCd: 0,
        evoPhantom: false, evoVoidReaper: false, godMode: false,
        evoMechaSwarm: false, evoFortressMech: false, evoMechaCommand: false, evoPlagueNova: false,
        reverseTimer: 0, blindTimer: 0, antiHealTimer: 0, rootTimer: 0, silenceTimer: 0, lastStripped: '', stripNoticeTimer: 0,
        aegisCd: 0, aegisCdMax: 14.5, aegisTimer: 0, aegisMax: 1.45, aegisStored: 0, aegisReflectLeft: 0,
        aegisLevel: 0, aegisPlates: [], aegisOrbAngle: 0, evoAegisPulseCd: 0,
        evoRail: false, evoStorm: false, evoBlades: false, evoNova: false, evoAegis: false,
        evoBastion: false, evoMeteor: false, evoFrost: false,
        shotCount: 0, synBladeCd: 1.5, synShieldTick: 0,
        iframes: 0, dashCd: 0, dashTime: 0, dashBuff: 0, warpCd: 0,
        dashLevel: 0, blinkCounterLevel: 0, evoDashBreaker: false, dashCharges: 1, dashMaxCharges: 1, dashLockCd: 0, dashCritTimer: 0,
        bossDmgMult: 1, ultDmgMult: 1, mechaDmgMult: 1, metaDashCdMult: 1, metaDashIfr: 0, startCredits: 0, creditMult: 1,
        metaMastery: { offense: false, defense: false, tech: false, tactical: false }, shadowCritTimer: 0, mechaOverdriveTimer: 0,
        orbitalSatLevel: 0, orbitalSatCd: 0, chronoFieldLevel: 0, chronoFieldCd: 0, chronoBuffTimer: 0, obsidianMatrixLevel: 0, obsidianCd: 0,
        ultCd: hs.ultCdMax * 0.65, ultCdMax: hs.ultCdMax,
        ultLevel: 0, ultAmpLevel: 0, ultEchoLevel: 0, evoUlt: false, ultEchoTimer: 0, ultEchoCount: 0,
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
        const mm = getMetaMastery(meta).active;
        p.metaMastery = mm;
        if (mm.offense) p.critMult += 0.25;
      }
      if (GM.glassCannon) {
        p.maxHp = Math.max(25, Math.round(p.maxHp * 0.5));
        p.hp = p.maxHp;
        p.dmg *= 1.85;
        p.critChance += 0.20;
        p.dmgTakenMult *= 1.55;
      }
      if (validPerk === 'gemini_pro') {
        p.magnet *= 1.35; p.critMult += 0.40;
      } else if (validPerk === 'gpt_o1') {
        p.pierce += 2; p.critChance += 0.10;
      } else if (validPerk === 'gpt_dragon') {
        p.maxHp += 40; p.hp += 40; p.maxShield += 45; p.shield += 45; p.dmgTakenMult *= 0.88;
      } else if (validPerk === 'ds_r1') {
        p.orbitCount += 1; p.chain += 2; p.upgradeLevels.chain = (p.upgradeLevels.chain || 0) + 1;
      } else if (validPerk === 'ds_open') {
        p.xpGainMult *= 1.20; p.droneCount += 1; p.upgradeLevels.drone = (p.upgradeLevels.drone || 0) + 1;
      } else if (validPerk === 'claude_artifact') {
        p.splashR = Math.max(p.splashR + 12, Math.round(p.splashR * 1.3));
      } else if (validPerk === 'claude_const') {
        p.maxShield += 55; p.shield += 55; p.shieldRegenMult *= 1.35; p.aegisCdMax *= 0.80;
      }
      if (relicId === 'relic_vampire_chip') {
        p.maxHp = Math.max(30, Math.round(p.maxHp * 0.85)); p.hp = p.maxHp;
      } else if (relicId === 'relic_overclock_core') {
        p.rerolls += 2; p.overdrive = Math.max(p.overdrive, 12);
      } else if (relicId === 'relic_glass_prism') {
        p.pierce += 1; p.multishot += 1; p.dmg *= 1.22; p.dmgTakenMult *= 1.25;
      } else if (relicId === 'relic_greed_ledger') {
        p.xpGainMult *= 1.22;
      } else if (relicId === 'relic_mecha_blueprint') {
        p.turretLevel += 1; p.upgradeLevels.turret = (p.upgradeLevels.turret || 0) + 1;
        p.bomberLevel += 1; p.upgradeLevels.bomber_bot = (p.upgradeLevels.bomber_bot || 0) + 1;
      }
      if (dailyMut === 'turbo_horde') {
        p.speed *= 1.12; p.xpGainMult *= 1.30;
      } else if (dailyMut === 'crit_frenzy') {
        p.critChance += 0.25; p.critMult += 0.60;
      } else if (dailyMut === 'shield_overload') {
        p.maxShield = Math.round(p.maxShield * 1.60); p.shield = p.maxShield; p.aegisCdMax *= 0.70;
      }
      if (masteryLv > 1) {
        p.dmg *= 1 + (masteryLv - 1) * 0.02;
        p.maxHp += (masteryLv - 1) * 4;
        p.hp = p.maxHp;
      }
      return p;
    }

    const spawnPts = [[-44, 0], [44, 0], [0, -44], [0, 44]];
    const alliesCfg = coopCfg
      ? (Array.isArray(coopCfg.allies)
          ? coopCfg.allies.slice(0, 3)
          : [{ heroId: coopCfg.p2HeroId || heroId, meta: coopCfg.p2Meta || opts.meta, bot: !!coopCfg.botAlly }])
      : [];
    const p1 = makePlayerState(heroId, 1, isCoop ? spawnPts[0][0] : 0, isCoop ? spawnPts[0][1] : 0, opts.meta, false, opts.heroPerk, opts.masteryLv);
    const players = [p1];
    for (let i = 0; i < alliesCfg.length; i++) {
      const ac = alliesCfg[i] || {};
      const pt = spawnPts[i + 1] || [0, 44];
      players.push(makePlayerState(resolveHeroId(ac.heroId || heroId), i + 2, pt[0], pt[1], ac.meta || opts.meta, !!ac.bot, ac.heroPerk || null, 1));
    }
    const p2 = players[1] || null;

    const S = {
      seed, heroId, relicId, dailyChallenge, gameMode, difficulty, spawnRadius, coop: isCoop, time: 0, stage: 1, enabledEnemySkills, phase: 'play', kills: 0, score: 0, level: 1, xp: 0, xpNext: calcXpNext(1),
      combo: 0, comboTimer: 0, maxCombo: 0, styleRank: 'D', rerolls: p1.rerolls,
      events: [], choices: null, upgradeLevels: p1.upgradeLevels,
      enemies: [], bullets: [], ebullets: [], hazards: [], cages: [], clones: [], slashes: [], plasmaOrbs: [], emotes: [], gems: [], particles: [], texts: [], bolts: [], novas: [],
      beams: [], strikes: [],
      spawnAcc: 0, bossTimer: dailyMut === 'boss_gauntlet' ? Math.max(25, GM.firstBossAt * 0.65) : GM.firstBossAt, bossCount: 0, boss: null, swarmTimer: 52, eliteTimer: 40,
      anomalyTimer: 48, anomalyIdx: 0, zone: null, meteorRain: null, broadcastTimer: GM.torment ? 14 : 32, broadcastIdx: 0, broadcastPing: null,
      structures: [], structTimer: 4, structIdx: 0, structuresUsed: 0, timeSlowTimer: 0, killCounts: {},
      cagesSurvived: 0, mobCageCd: 0, skillsStripped: 0, firewallBlocks: 0, clonesSpawned: 0, slashesFired: 0, dashCageBreaks: 0, sandboxBossIdx: 0,
      campaignStage: GM.campaign ? 1 : 0, campaignRule: null, stageKills: 0, stageGoalKills: 0, stageBossSpawned: false, campaignStrikesCd: 0,
      victory: false, reviveCount: 0, fateTimer: GM.rollercoaster ? 24 : 0, fateWarned: false, lastFateKind: '', fateSawMax: false, fateSawZero: false,
      credits: p1.startCredits || 0, metaTokenMult: (p1.metaMastery && p1.metaMastery.tactical) ? 1.15 : 1, merchant: null, merchantTimer: 62, merchantBuys: 0,
      dpsHistory: [], curDps: 0, peakDps: 0, _dpsAcc: 0, _dpsTick: 0,
      bounty: null, bountyTimer: dailyMut === 'bounty_rush' ? 12 : 20, bountyIdx: 0, bountiesDone: 0, bountyDmgBuff: 0,
      dmgStats: { main: 0, orbit: 0, chain: 0, nova: 0, aegis: 0, meteor: 0, ult: 0, drone: 0, mecha: 0, poison: 0 },
      reflectedCount: 0, beaconsDone: 0, goldfishKilled: 0, bossesKilled: 0,
      newAchievements: [],
      nextId: 1, shake: 0, openingSpawned: !!GM.sandbox,
      player: p1,
      ally: p2,
      players,
    };
    const P = S.player;
    const unlockedAchSet = new Set(Array.isArray(opts.unlockedAch) ? opts.unlockedAch : []);
    function checkAchievements() {
      if (GM.sandbox) return;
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
    const ruleActive = id => !!(GM.campaign && S.campaignRule && S.campaignRule.id === id);

    function startCampaignStage(stageNum, forcedRuleId) {
      if (!GM.campaign) return null;
      const prevId = S.campaignRule ? S.campaignRule.id : '';
      let rule = forcedRuleId ? CAMPAIGN_RULES.find(r => r.id === forcedRuleId) : null;
      if (!rule) {
        const pool = CAMPAIGN_RULES.filter(r => r.id !== prevId);
        rule = pool[(rand() * pool.length) | 0] || CAMPAIGN_RULES[0];
      }
      S.campaignStage = stageNum;
      S.campaignRule = rule;
      S.stageKills = 0;
      S.stageGoalKills = rule.id === 'boss_duel'
        ? Math.max(10, Math.round((16 + stageNum * 10) * 0.55))
        : (18 + stageNum * 12);
      S.stageBossSpawned = false;
      S.campaignStrikesCd = 1.2;
      if (rule.id === 'shield_reflect') {
        for (const pl of S.players) if (!pl.downed) pl.shield = Math.max(pl.shield, Math.round(pl.maxShield * 2.2));
      }
      if (rule.id === 'boss_duel') {
        for (let k = 0; k < 2; k++) {
          const a = (rand() + k * 0.5) * Math.PI * 2;
          spawnEnemy(k === 0 ? 'charger' : 'tank', P.x + Math.cos(a) * 280, P.y + Math.sin(a) * 280, true);
        }
      }
      emit('campaignStage', { stage: stageNum, rule });
      return rule;
    }

    let frameHitEmits = 0, frameKillEmits = 0;
    const emit = (type, data) => {
      if (type === 'hit' && ++frameHitEmits > 3) return;
      if (type === 'kill' && ++frameKillEmits > 4) return;
      S.events.push(Object.assign({ type }, data));
    };
    const isBossActive = () => !!(S.boss && !S.boss.dead);
    const fallenLvRatio = lv => Math.max(0, Math.min(1, (Math.max(1, lv) - 1) / Math.max(1, FALLEN_START_LEVEL - 1)));
    const fallenHpMult = lv => (0.35 + Math.pow(fallenLvRatio(lv), 1.55) * 14.0) * DIFF.hpMult * coopHpMult;
    const fallenDmgMult = lv => (0.45 + fallenLvRatio(lv) * 1.65) * DIFF.dmgMult;
    const effSpawnCap = () => GM.fallenGenius
      ? Math.max(8, Math.round(8 + fallenLvRatio(S.level) * 112))
      : (isBossActive() ? (DIFF.bossMobs ? 36 : 64) : (DIFF.bossMobs ? 95 : SPAWN_CAP));
    const effEnemyCap = () => isBossActive() ? (DIFF.bossMobs ? 48 : 80) : (DIFF.bossMobs ? 115 : MAX_ENEMIES);
    function cullForBoss() {
      const target = DIFF.bossMobs ? 32 : 58;
      if (S.enemies.length <= target) return;
      const anchor = targetPlayer(0, 0);
      const keep = [], drop = [];
      for (const e of S.enemies) {
        if (e.dead) continue;
        if (e.boss || e.elite || e.golden) keep.push(e);
        else drop.push(e);
      }
      const allowDrop = Math.max(0, target - keep.length);
      if (drop.length > allowDrop) {
        drop.sort((a, b) => ((a.x - anchor.x) ** 2 + (a.y - anchor.y) ** 2) - ((b.x - anchor.x) ** 2 + (b.y - anchor.y) ** 2));
        drop.length = allowDrop;
      }
      S.enemies = keep.concat(drop);
    }
    function pushBullet(b) {
      if (S.bullets.length >= MAX_BULLETS) {
        if (b.ricochet || b.src === 'mecha') return;
        S.bullets.shift();
      }
      S.bullets.push(b);
    }
    function pushEBullet(b, priority) {
      if (S.ebullets.length >= MAX_EBULLETS) {
        if (!priority) return;
        S.ebullets.shift();
      }
      S.ebullets.push(b);
    }
    function pushNova(n) {
      if (S.novas.length >= MAX_NOVAS) {
        if (n.src === 'poison') return;
        S.novas.shift();
      }
      S.novas.push(n);
    }
    function pushBolt(b) {
      if (S.bolts.length >= MAX_BOLTS) S.bolts.shift();
      S.bolts.push(b);
    }
    function pushStrike(s) {
      if (S.strikes.length >= MAX_STRIKES) S.strikes.shift();
      S.strikes.push(s);
    }
    function pushBeam(b) {
      if (S.beams.length >= MAX_BEAMS) S.beams.shift();
      S.beams.push(b);
    }
    function pushHazard(h) {
      if (S.hazards.length >= MAX_HAZARDS) return;
      S.hazards.push(h);
    }
    const stageInfo = () => {
      const effT = S.time * (GM.stageRate || 1);
      let base = STAGES[0];
      for (const st of STAGES) if (effT >= st.at) base = st;
      const stage = effT >= 420 ? 5 + Math.floor((effT - 420) / 75) : base.stage;
      const extra = Math.max(0, stage - 5);
      return {
        stage,
        name: stage > 5 ? `V+${extra} · 无尽奇点深渊` : base.name,
        desc: stage > 5 ? `全模组解放 · 敌群指数增压第 ${extra} 重` : base.desc,
        hpMult: base.hpMult * Math.pow(1.95, extra),
        dmgMult: base.dmgMult * Math.pow(1.28, extra),
        speedMult: base.speedMult * (1 + extra * 0.05),
        skillChance: Math.min(0.98, base.skillChance + extra * 0.06),
      };
    };
    const effDmg = pl => {
      const p = pl || P;
      const shieldBonus = (p.bastionLevel > 0 && p.shield > 0) ? (1 + p.bastionLevel * 0.14) : 1;
      const missPct = Math.max(0, 1 - (p.hp + p.shield) / Math.max(1, p.maxHp + p.maxShield));
      const bzk = p.berserkLevel > 0 ? (1 + missPct * (0.28 + p.berserkLevel * 0.12)) : 1;
      const bountyMult = S.bountyDmgBuff > 0 ? 1.35 : 1;
      const lvDmgMult = GM.fallenGenius ? (1 + fallenLvRatio(S.level) * 1.15) : (1 + (S.level - 1) * 0.032);
      return p.dmg * lvDmgMult * shieldBonus * bzk * bountyMult;
    };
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
    const hpScale = () => {
      const st = stageInfo();
      return st.hpMult * Math.pow(1.0038, S.time) * (S.time > 240 ? Math.pow(1.0024, S.time - 240) : 1) * DIFF.hpMult * GM.hpMult * coopHpMult * (dailyMut === 'crit_frenzy' ? 1.30 : 1);
    };
    const dmgScale = () => {
      const st = stageInfo();
      return st.dmgMult * Math.pow(1.0018, S.time) * (S.time > 300 ? Math.pow(1.0014, S.time - 300) : 1) * DIFF.dmgMult;
    };
    const nastyProb = () => GM.torment ? 1.0 : (S.time < 75 ? 0 : Math.min(0.95, (S.time - 70) / 260));
    function rollEnemySkills(T, elite) {
      if (T.golden || T.dummy || !S.enabledEnemySkills.length) return [];
      const st = stageInfo();
      const ch = st.skillChance * (DIFF.skillMult != null ? DIFF.skillMult : 1) * (GM.torment ? 1.6 : 1) * (T.boss ? 2.5 : elite ? 1.8 : 1);
      if (ch <= 0 || rand() >= ch) return [];
      let pool = GM.fallenGenius ? S.enabledEnemySkills.filter(id => id !== 'skill_stripper') : S.enabledEnemySkills;
      if (!T.boss) {
        if (GM.torment) {
          if (S.time < 90 || rand() < 0.80) pool = pool.filter(id => id !== 'jailer');
        } else {
          if (S.time < 120) pool = pool.filter(id => id !== 'jailer');
          else if (S.time < 240 && rand() < 0.88) pool = pool.filter(id => id !== 'jailer');
          else if (rand() < 0.78) pool = pool.filter(id => id !== 'jailer');
        }
      }
      if (!pool.length) return [];
      const maxSlots = (T.boss || elite) ? (st.stage >= 5 ? 3 : (st.stage >= 3 ? 2 : 1)) : (st.stage >= 4 ? 2 : 1);
      const count = Math.min(maxSlots, pool.length);
      const picked = [];
      for (let i = 0; i < count; i++) {
        const sid = pool[(rand() * pool.length) | 0];
        if (!picked.includes(sid)) picked.push(sid);
      }
      return picked;
    }
    function spawnEnemy(type, x, y, elite) {
      const T = ENEMY_TYPES[type];
      const capE = effEnemyCap();
      if (S.enemies.length + spawnQueue.length >= capE) {
        if (!T.boss && !elite && !T.golden && !T.dummy) return null;
        const idx = S.enemies.findIndex(q => !q.boss && !q.golden && !q.dummy);
        if (idx >= 0) S.enemies.splice(idx, 1);
      }
      const st = stageInfo();
      const np = nastyProb();
      const isMiniBoss = !T.boss && !T.golden && !T.dummy && type !== 'mini' && !!DIFF.bossMobs;
      const isMegaBoss = !!T.boss && (!!DIFF.bossMobs || !!GM.torment);
      const bossExtraHp = T.boss ? ((GM.torment ? 2.2 : (DIFF.bossMobs ? 1.85 : (1 + Math.max(0, st.stage - 2) * 0.36))) * (GM.campaign ? (1 + Math.max(0, (S.campaignStage || 1) - 1) * 0.42) : 1)) : 1;
      const sc = GM.fallenGenius
        ? (fallenHpMult(S.level) * (T.boss ? 2.4 : 1))
        : (T.boss
          ? (Math.pow(1.62, S.bossCount) * Math.pow(1.0034, S.time)) * Math.max(1, st.hpMult * 0.65) * bossExtraHp * DIFF.hpMult * GM.hpMult * coopHpMult
          : hpScale() * (ruleActive('chain_overload') ? 1.45 : 1));
      const mult = (elite ? 3.2 : 1) * (isMiniBoss ? (type === 'tank' ? 2.1 : type === 'shielder' ? 2.4 : 3.4) : 1);
      let skills = rollEnemySkills(T, elite || isMiniBoss);
      if (isMiniBoss && skills.length === 0 && S.enabledEnemySkills.length) {
        const fbPool = (S.time < 150 || rand() < 0.85) ? S.enabledEnemySkills.filter(id => id !== 'jailer') : S.enabledEnemySkills;
        if (fbPool.length) skills = [fbPool[(rand() * fbPool.length) | 0]];
      }
      const bv = T.boss
        ? ((!GM.torment && !DIFF.bossMobs && S.bossCount >= 3 && S.bossCount % 4 === 3)
            ? 4
            : ((isMegaBoss || GM.torment || (S.bossCount >= 2 && S.bossCount % 3 === 2)) ? 3 : ((S.bossCount % 2) + 1)))
        : 0;
      const lockN = T.boss ? (isMegaBoss && DIFF.bossMobs ? 3 : (GM.torment ? 2 : (np > 0.35 ? (st.stage >= 4 ? 2 : 1) : 0))) : 0;
      const lockThresholds = lockN >= 3 ? [0.75, 0.50, 0.25] : (lockN === 2 ? [0.65, 0.30] : (lockN === 1 ? [0.50] : []));
      const stageArmor = !T.boss && !T.shielded && !T.golden && !isMiniBoss && st.stage >= 3 && rand() < Math.min(0.55, (st.stage - 2) * 0.16);
      const shBase = T.shielded
        ? 36 * sc * mult
        : (isMiniBoss ? 55 * (1 + S.time / 160) * coopHpMult : (isMegaBoss && DIFF.bossMobs ? T.hp * sc * 0.28 : (stageArmor ? Math.round(T.hp * sc * mult * 0.28) : 0)));
      const e = {
        id: S.nextId++, type, x, y, kx: 0, ky: 0,
        r: T.r * (elite ? 1.28 : 1) * (isMiniBoss ? 1.38 : (isMegaBoss && DIFF.bossMobs ? 1.18 : 1)),
        hp: T.hp * sc * mult, maxHp: T.hp * sc * mult,
        shieldHp: shBase,
        maxShieldHp: shBase,
        speed: T.speed * DIFF.speedMult * st.speedMult * (ruleActive('dash_overdrive') ? 1.28 : 1) * (T.boss ? 1 + Math.min(S.time / 600, 0.28) : 1 + Math.min(S.time / 480, 0.56)) * (elite ? 1.12 : 1),
        dmg: T.dmg * (GM.fallenGenius ? fallenDmgMult(S.level) : dmgScale()) * (elite ? 1.28 : 1) * (isMiniBoss ? 1.22 : 1),
        enemyLevel: GM.fallenGenius ? S.level : 0,
        xp: T.xp * (elite ? 3.2 : 1) * (isMiniBoss ? 1.25 : 1),
        color: elite ? '#ffd166' : (isMegaBoss && DIFF.bossMobs ? '#ff0040' : (bv === 3 ? '#ff0040' : (isMiniBoss ? '#f43f5e' : T.color))),
        boss: !!T.boss, bossVariant: bv, miniBoss: isMiniBoss, megaBoss: isMegaBoss && DIFF.bossMobs,
        miniCd: isMiniBoss ? rr(2.4, 4.4) : 0,
        lockPhases: lockN, lockThresholds,
        hpLockTimer: 0, lockShotCd: 0, blinkWarn: 0, blinkTx: 0, blinkTy: 0, gravityWellTimer: 0,
        nastyCd: T.boss ? (isMegaBoss && DIFF.bossMobs ? rr(2.8, 4.2) : rr(4.0, 6.0)) : 0,
        elite: !!elite, ranged: !!T.ranged, split: !!T.split, charger: !!T.charger, shielded: !!T.shielded || isMiniBoss || stageArmor,
        golden: !!T.golden, fleeTimer: T.golden ? 22 : 0, wanderDir: rand() < 0.5 ? 1 : -1,
        skills, skillCd: rr(1.8, 4.4), frostTimer: 0, enraged: false,
        poisonTimer: 0, poisonDmg: 0, poisonTick: 0,
        cd: rr(1, 2.5), flash: 0, orbCd: 0, aegisTick: 0, aegisHitCd: 0, dead: false, rot: rr(0, 6.28),
        attackN: 0, charge: 0, windup: 0, cvx: 0, cvy: 0,
        laserWarmup: 0, laserActive: 0, laserAngle: 0,
        aimWarmup: 0, aimAngle: 0, healCd: rr(1.8, 3.0), leechCd: 0,
        reflectTimer: 0, reflectCd: rr(5.5, 8.5), _refShotCd: 0, cageCd: rr(5.5, 8.5),
        sniper: !!T.sniper, healer: !!T.healer, leech: !!T.leech, dummy: !!T.dummy,
      };
      clampArena(e, e.r + 30);
      if (e.boss && e.bossVariant === 2) e.color = '#c77dff';
      if (e.boss && e.bossVariant === 4) e.color = '#00f5d4';
      spawnQueue.push(e);
      return e;
    }
    function ringPos(extra) {
      const a = rr(0, Math.PI * 2), d = effSpawnR() + rr(0, extra || 120);
      const alive = S.coop ? livingPlayers() : null;
      const anchor = alive ? alive[(S.nextId + S.enemies.length) % alive.length] : P;
      const pt = { x: anchor.x + Math.cos(a) * d, y: anchor.y + Math.sin(a) * d };
      clampArena(pt, 80);
      return [pt.x, pt.y];
    }
    function pickType() {
      const t = S.time;
      const w = [
        ['grunt', 10],
        ['runner', t > 20 ? 6 : 0],
        ['spitter', t > 45 ? 3.5 : 0],
        ['charger', t > 55 ? 3.2 : 0],
        ['sniper', t > 65 ? 2.4 : 0],
        ['splitter', t > 75 ? 4 : 0],
        ['shielder', t > 85 ? 2.8 : 0],
        ['tank', t > 100 ? 2.5 + t / 200 : 0],
        ['healer', t > 120 ? 1.8 : 0],
        ['leech', t > 150 ? 2.2 : 0],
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
      if (e.boss && e.hpLockTimer > 0) {
        if (rand() < 0.14) floatText(e.x + rr(-20, 20), e.y - e.r - 12, '🔒 锁血免疫', '#ffd166', false);
        return;
      }
      const atkP = pl || P;
      if (atkP.heroPerk === 'ds_open' && (src === 'drone' || src === 'mecha')) amt *= 1.35;
      if (atkP.bossDmgMult > 1 && (e.boss || e.shieldHp > 0)) amt *= atkP.bossDmgMult;
      if (atkP.ultDmgMult > 1 && src === 'ult') amt *= atkP.ultDmgMult;
      if (atkP.metaMastery && atkP.metaMastery.offense && src === 'main' && S.combo >= 30) amt *= 1.12;
      if (e.frostTimer > 0 && atkP.frostLevel > 0) amt *= 1 + atkP.frostLevel * 0.14;
      if (atkP.executeLevel > 0 && (e.hp < e.maxHp * 0.5 || e.boss)) amt *= 1 + atkP.executeLevel * 0.24;
      if (atkP.singularityLevel > 0) {
        const pct = atkP.singularityLevel * 0.018;
        amt += e.boss ? Math.min(e.maxHp * pct * 0.25, 420) : e.maxHp * pct;
      }
      if (atkP.frostLevel > 0) e.frostTimer = Math.max(e.frostTimer || 0, 2.5);
      if (atkP.poisonLevel > 0 && src !== 'poison') {
        e.poisonTimer = 4.0;
        const pD = effDmg(atkP) * (0.28 + atkP.poisonLevel * 0.15) * (atkP.evoPlagueNova ? 1.65 : 1);
        e.poisonDmg = Math.max(e.poisonDmg || 0, pD);
        e.poisonOwner = atkP.id - 1;
      }
      if (atkP.vampLevel > 0 && isCrit && rand() < 0.35) {
        if (atkP.antiHealTimer <= 0) atkP.hp = Math.min(atkP.maxHp, atkP.hp + atkP.vampLevel * 1.2);
        atkP.shield = Math.min(Math.max(atkP.maxShield, atkP.shield), atkP.shield + atkP.vampLevel * 1.2);
      }
      const preTotal = Math.max(0, e.hp) + Math.max(0, e.shieldHp);
      const dealt = Math.min(Math.max(0, amt), preTotal);
      const key = src && S.dmgStats[src] != null ? src : 'main';
      S.dmgStats[key] += dealt;
      S._dpsAcc += dealt;
      let rem = amt;
      if (e.shieldHp > 0) {
        const ab = Math.min(e.shieldHp, rem);
        e.shieldHp -= ab;
        rem -= ab;
      }
      if (e.boss && e.lockPhases > 0 && e.lockThresholds && e.lockThresholds.length) {
        const thr = e.maxHp * e.lockThresholds[0];
        if (e.hp > thr && e.hp - rem <= thr) {
          e.hp = Math.max(1, thr);
          e.lockThresholds.shift();
          e.lockPhases--;
          e.hpLockTimer = GM.torment ? 3.4 : 2.6;
          e.lockShotCd = 0.2;
          compact(S.bullets, b => (b.x - e.x) ** 2 + (b.y - e.y) ** 2 > 220 * 220);
          floatText(e.x, e.y - 54, '🔒 锁血无敌护盾!', '#ffd166', true);
          burst(e.x, e.y, '#ffd166', 40, 340);
          emit('bossLock', { variant: e.bossVariant });
          const tgt = targetPlayer(e.x, e.y);
          for (let k = 0; k < 4 && S.hazards.length < 40; k++) {
            const a = k / 4 * Math.PI * 2 + rand() * 0.5;
            pushHazard({ x: tgt.x + Math.cos(a) * 95, y: tgt.y + Math.sin(a) * 95, r: 64, timer: 0.75, max: 0.75, dmg: 14 * dmgScale(), color: '#ff006e' });
          }
          return;
        }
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
      if (e.type === 'dummy') { e.hp = e.maxHp; return; }
      if (e.hp <= 0) killEnemy(e, atkP);
    }
    function dropGem(x, y, v, kind, extra) {
      kind = kind || 'xp';
      v = Number.isFinite(v) ? v : 1;
      extra = extra || null;
      if (S.gems.length >= MAX_GEMS) {
        if (kind !== 'xp') {
          let fi = -1, fd = -1;
          for (let i = 0; i < S.gems.length; i++) {
            const g = S.gems[i];
            if (g.kind !== 'xp') continue;
            const d = (g.x - P.x) ** 2 + (g.y - P.y) ** 2;
            if (d > fd) { fd = d; fi = i; }
          }
          if (fi >= 0) {
            const lost = S.gems[fi].v;
            S.gems.splice(fi, 1);
            const near = S.gems.find(g => g.kind === 'xp');
            if (near) near.v += lost;
          } else {
            const ni = S.gems.findIndex(g => g.negative || g.mimic);
            if (ni >= 0) S.gems.splice(ni, 1);
            else return;
          }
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
      S.gems.push({
        x: x + rr(-10, 10), y: y + rr(-10, 10), v, kind, mag: false, spd: 0, t: rr(0, 6),
        negative: !!(extra && extra.negative), mimic: !!(extra && extra.mimic),
        fakeKind: (extra && extra.fakeKind) || '',
        ttl: (extra && extra.ttl != null) ? extra.ttl : (kind === 'xp' ? 0 : (kind === 'chest' ? 0 : 45)),
      });
    }
    function killEnemy(e, killer) {
      e.dead = true;
      S.kills++;
      if (GM.campaign && !e.boss && !e.dummy) S.stageKills = (S.stageKills || 0) + 1;
      const baseCr = e.boss ? 45 : (e.golden ? 25 : (e.elite ? 12 : 1));
      S.credits += Math.max(1, Math.round(baseCr * (killer ? (killer.creditMult || 1) : (P.creditMult || 1))));
      S.killCounts[e.type] = (S.killCounts[e.type] || 0) + 1;
      S.combo++; S.comboTimer = 2.8;
      if (S.combo > S.maxCombo) S.maxCombo = S.combo;
      if ((e.elite || e.boss) && S.bounty && S.bounty.kind === 'elite_hunt') {
        S.bounty.progress = Math.min(S.bounty.need, (S.bounty.progress || 0) + 1);
      }
      const comboMult = 1 + Math.min(S.combo, 100) * 0.005;
      S.score += Math.round(Math.max(e.xp, 0.5) * 10 * (1 + S.time / 120) * comboMult);
      const ultCut = e.boss ? 3.2 : (e.elite || e.miniBoss) ? 0.65 : 0.08;
      for (const pl of S.players) if (!pl.downed) pl.ultCd = Math.max(0, pl.ultCd - ultCut);
      if (killer && killer.vampLevel > 0) {
        if (killer.antiHealTimer <= 0) killer.hp = Math.min(killer.maxHp, killer.hp + killer.vampLevel * 0.4);
        killer.shield = Math.min(Math.max(killer.maxShield, killer.shield), killer.shield + killer.vampLevel * 0.5);
      }
      if (killer && killer.relicId === 'relic_vampire_chip' && rand() < 0.18) {
        if (killer.antiHealTimer <= 0) killer.hp = Math.min(killer.maxHp, killer.hp + 1.5);
        killer.shield = Math.min(Math.max(killer.maxShield, killer.shield), killer.shield + 2.5);
      }
      if (e.poisonTimer > 0 && killer && (killer.poisonLevel > 0 || killer.evoPlagueNova)) {
        const sprR = killer.evoPlagueNova ? 175 : 130;
        gridQuery(e.x, e.y, sprR + 30, tmp);
        for (const ne of tmp) {
          if (ne.dead || ne === e) continue;
          if ((ne.x - e.x) ** 2 + (ne.y - e.y) ** 2 <= sprR * sprR) {
            ne.poisonTimer = Math.max(ne.poisonTimer || 0, 3.5);
            ne.poisonDmg = Math.max(ne.poisonDmg || 0, e.poisonDmg || effDmg(killer) * 0.35);
            ne.poisonOwner = killer.id - 1;
          }
        }
        if (killer.evoPlagueNova && !e.boss) {
          pushNova({ x: e.x, y: e.y, r: 8, maxR: 150, dmg: effDmg(killer) * 1.4, color: '#84cc16', src: 'poison', ownerIdx: killer.id - 1, hit: new Set([e.id]) });
        }
      }
      if (killer && killer.evoFrost && e.frostTimer > 0 && !e.boss) {
        const baseA = rand() * Math.PI * 2;
        for (let k = 0; k < 6; k++) {
          const a = baseA + k / 6 * Math.PI * 2;
          pushBullet({
            x: e.x, y: e.y, vx: Math.cos(a) * 640, vy: Math.sin(a) * 640,
            life: 0.65, pierce: 1, homing: 4.5, dmgMult: 0.9, splashR: 0,
            shape: 'star', color: '#7dd3fc', src: 'main', ownerIdx: killer.id - 1, hit: [],
          });
        }
      }
      if (e.skills && e.skills.includes('death_nova') && S.hazards.length < 40) {
        pushHazard({ x: e.x, y: e.y, r: 74, timer: 0.55, max: 0.55, dmg: Math.max(12, e.dmg * 1.1), color: '#ff4d6d' });
      }
      burst(e.x, e.y, e.color, e.boss ? 120 : e.elite ? 36 : 12, e.boss ? 520 : e.elite ? 360 : 240);

      let v = e.xp > 0 ? Math.max(1, Math.round(e.xp * (1 + Math.min(0.45, Math.log1p(S.time / 180) * 0.25)))) : 0;
      while (v > 0) { const g = v >= 100 ? 100 : v >= 25 ? 25 : v >= 5 ? 5 : 1; dropGem(e.x, e.y, g, 'xp'); v -= g; }
      if (e.elite) {
        dropGem(e.x, e.y, 1, 'chest');
        if (rand() < 0.35) dropGem(e.x + 14, e.y, 1, rand() < 0.5 ? 'shield_cell' : 'ult_orb');
        if (rand() < 0.16 && !GM.fallenGenius) dropGem(e.x - 16, e.y, 1, 'jackpot_orb');
      } else if (!e.boss) {
        const r = rand();
        const trapBoost = (GM.torment ? 2.4 : (S.time > 180 ? 1.45 : 1.0)) * (DIFF.bossMobs ? 1.85 : (DIFF.dmgMult >= 2.1 ? 1.35 : 1.0)) * (dailyMut === 'shield_overload' ? 2.0 : 1);
        if (e.miniBoss && r < 0.008) dropGem(e.x, e.y, 1, 'chest');
        else if (r < 0.010) dropGem(e.x, e.y, 20, 'heart');
        else if (r < 0.0135) dropGem(e.x, e.y, 1, 'magnet_orb');
        else if (r < 0.0170) dropGem(e.x, e.y, 1, 'overdrive');
        else if (r < 0.0210) dropGem(e.x, e.y, 1, 'shield_cell');
        else if (r < 0.0238) dropGem(e.x, e.y, 1, 'freeze_orb');
        else if (r < 0.0258) dropGem(e.x, e.y, 1, 'ult_orb');
        else if (r < 0.0270 && S.stage >= 2) dropGem(e.x, e.y, 1, 'nuke_orb');
        else if (r < 0.0288 && S.time >= 25 && !GM.fallenGenius) dropGem(e.x, e.y, 1, 'jackpot_orb');
        else if (r < 0.0288 + 0.0048 * trapBoost && (S.time >= 16 || GM.torment)) {
          const traps = (S.time >= 75 || GM.torment)
            ? ['trap_mine', 'curse_slow', 'jam_trap', 'reverse_trap', 'blackout_trap', 'tax_trap']
            : ['trap_mine', 'curse_slow', 'jam_trap'];
          dropGem(e.x, e.y, 1, traps[(rand() * traps.length) | 0], { negative: true, ttl: 26 });
        } else if (r < 0.0288 + 0.0085 * trapBoost && (S.time >= 24 || GM.torment)) {
          const fakes = ['heart', 'chest', 'overdrive', 'shield_cell'];
          dropGem(e.x, e.y, 1, 'mimic', { negative: true, mimic: true, fakeKind: fakes[(rand() * fakes.length) | 0], ttl: 32 });
        }
      }
      if (e.golden) {
        S.goldfishKilled++; S.score += 1500;
        dropGem(e.x, e.y, 1, 'chest');
        dropGem(e.x, e.y, 1, 'overdrive');
        floatText(e.x, e.y - 24, '黄金算力鱼 +1500!', '#fde047', true);
      }
      if (e.split && S.enemies.length + spawnQueue.length < effEnemyCap() - 4) {
        for (let i = 0; i < 3; i++) spawnEnemy('mini', e.x + rr(-12, 12), e.y + rr(-12, 12));
      }
      if (e.boss) {
        S.boss = null; S.bossesKilled++; S.score += dailyMut === 'boss_gauntlet' ? 7500 : 5000;
        for (const pl of S.players) {
          if (pl.downed) continue;
          pl.hp = Math.min(pl.maxHp, pl.hp + pl.maxHp * (GM.campaign ? 0.35 : 0.5));
          if (GM.campaign) pl.shield = Math.max(pl.shield, pl.maxShield);
          pl.ultCd *= 0.72;
        }
        S.ebullets.length = 0;
        if (GM.campaign && S.stageBossSpawned) {
          S.hazards.length = 0;
          S.score += 800 + (S.campaignStage || 1) * 350;
          S.credits += 60 + (S.campaignStage || 1) * 20;
          if (ruleActive('boss_duel')) dropGem(e.x + 28, e.y, 1, 'chest');
        }
        S.merchantTimer = Math.min(S.merchantTimer, 2);
        dropGem(e.x, e.y, 1, 'chest');
        S.shake = Math.max(S.shake, 24);
        emit('bossDown', { x: e.x, y: e.y });
        if (GM.campaign && S.stageBossSpawned) {
          startCampaignStage((S.campaignStage || 1) + 1);
          checkAchievements();
        }
      } else emit('kill', { x: e.x, y: e.y, elite: e.elite });
    }
    function triggerObsidianRetaliation(pl) {
      if (!pl || pl.downed || (pl.obsidianMatrixLevel || 0) <= 0 || (pl.obsidianCd || 0) > 0) return;
      pl.obsidianCd = 1.2;
      const dmgM = 1.55 + (pl.obsidianMatrixLevel - 1) * 0.45;
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 + rr(-0.1, 0.1);
        pushBullet({
          x: pl.x, y: pl.y, vx: Math.cos(a) * 690, vy: Math.sin(a) * 690,
          life: 0.9, pierce: 3, homing: 5.0, dmgMult: dmgM, splashR: 0,
          shape: 'star', color: '#f472b6', src: 'aegis', ownerIdx: pl.id - 1, hit: [],
        });
      }
      compact(S.ebullets, b => (b.x - pl.x) ** 2 + (b.y - pl.y) ** 2 > 125 * 125);
      burst(pl.x, pl.y, '#f472b6', 18, 220);
    }
    const mercRand = mulberry32(((seed | 0) ^ 0x9e3779b9) >>> 0);
    function rollMerchantStock() {
      const exPool = MERCHANT_ITEMS.filter(it => it.exclusive);
      const genPool = MERCHANT_ITEMS.filter(it => !it.exclusive);
      const picked = [];
      while (picked.length < 2 && exPool.length) {
        picked.push(Object.assign({}, exPool.splice((mercRand() * exPool.length) | 0, 1)[0], { bought: false }));
      }
      const remPool = exPool.concat(genPool);
      while (picked.length < 5 && remPool.length) {
        picked.push(Object.assign({}, remPool.splice((mercRand() * remPool.length) | 0, 1)[0], { bought: false }));
      }
      return picked;
    }
    function tryFirewallBlock(pl, label) {
      if (!pl || pl.downed || (pl.firewallLevel || 0) <= 0 || (pl.firewallCharges || 0) <= 0) return false;
      pl.firewallCharges--;
      S.firewallBlocks = (S.firewallBlocks || 0) + 1;
      pushNova({ x: pl.x, y: pl.y, r: 12, maxR: 155, dmg: effDmg(pl) * 2.2, color: '#38bdf8', src: 'aegis', ownerIdx: pl.id - 1, hit: new Set() });
      triggerObsidianRetaliation(pl);
      burst(pl.x, pl.y, '#7df9ff', 22, 240);
      floatText(pl.x, pl.y - 38, `🔐 防火墙免疫 [${label}]!`, '#7df9ff', true);
      emit('firewallBlock', { playerId: pl.id, label });
      checkAchievements();
      return true;
    }
    function hurtPlayer(pl, d, pierceShieldRatio) {
      if (typeof pl === 'number') { pierceShieldRatio = d; d = pl; pl = P; }
      if (!pl || pl.downed || pl.godMode || pl.iframes > 0 || S.phase !== 'play') return;
      const bastionMit = (pl.bastionLevel > 0 && pl.shield > 0) ? Math.max(0.55, 1 - pl.bastionLevel * 0.08) : 1;
      const metaDefMit = (pl.shield > 0 && pl.metaMastery && pl.metaMastery.defense) ? 0.88 : 1;
      d *= pl.dmgTakenMult * bastionMit * metaDefMit * (pl.aegisTimer > 0 ? 0.78 : 1) * (ruleActive('glass_crit') ? 1.7 : 1);
      pl.noHitTime = 0;
      triggerObsidianRetaliation(pl);
      const hadShield = pl.shield > 0;
      let pierceHpDmg = 0;
      if (hadShield && pierceShieldRatio > 0) {
        const pr = Math.min(0.85, Math.max(0, pierceShieldRatio));
        pierceHpDmg = d * pr;
        d -= pierceHpDmg;
      }
      if (hadShield) {
        if (pl.thornsLevel > 0) {
          const cnt = 4 + pl.thornsLevel * 2 + (pl.evoBastion ? 4 : 0);
          const off = rand() * Math.PI * 2;
          for (let i = 0; i < cnt; i++) {
            const a = off + i / cnt * Math.PI * 2;
            pushBullet({
              x: pl.x, y: pl.y, vx: Math.cos(a) * 680, vy: Math.sin(a) * 680,
              life: 0.75, pierce: 2, homing: 3.5, dmgMult: (0.85 + pl.thornsLevel * 0.22) * (ruleActive('shield_reflect') ? 2.5 : 1), splashR: 0,
              shape: 'star', color: '#5eead4', src: 'aegis', ownerIdx: pl.id - 1, hit: [],
            });
          }
        }
        const ab = Math.min(pl.shield, d);
        pl.shield -= ab;
        d -= ab;
        if (pl.shield <= 0.01) {
          pl.shield = 0;
          const synAeg = getBuildSynergies(pl).find(s => s.id === 'syn_aegis');
          const defBreakMult = (pl.metaMastery && pl.metaMastery.defense) ? 1.35 : 1;
          pushNova({
            x: pl.x, y: pl.y, r: 10, maxR: Math.round((synAeg && synAeg.tier >= 1 ? 165 * 1.6 : 165) * defBreakMult),
            dmg: effDmg(pl) * 2.8 + pl.maxShield * 0.65, pctHp: 0.18,
            color: '#38bdf8', ownerIdx: pl.id - 1, hit: new Set(),
          });
          if (pl.heroPerk === 'gpt_dragon') {
            pl._dragonWave = true;
            pushNova({
              x: pl.x, y: pl.y, r: 12, maxR: 190,
              dmg: effDmg(pl) * 3.2 + pl.maxShield * 0.4, pctHp: 0.12,
              color: '#a78bfa', src: 'aegis', ownerIdx: pl.id - 1, hit: new Set(),
            });
          }
          emit('nova', {});
        }
        if (d <= 0.01 && pierceHpDmg <= 0.01) {
          pl._dragonWave = false;
          pl.iframes = 0.28; S.shake = Math.max(S.shake, 5);
          burst(pl.x, pl.y, '#38bdf8', 12, 200);
          emit('hurt', { dmg: 0, shielded: true, playerId: pl.id });
          return;
        }
      }
      d += pierceHpDmg;
      pl.hp -= d; pl.iframes = 0.62; S.shake = Math.max(S.shake, 10);
      if (pl.heroPerk === 'gpt_dragon' && !pl._dragonWave && d > 0.01) {
        pushNova({
          x: pl.x, y: pl.y, r: 12, maxR: 190,
          dmg: effDmg(pl) * 3.2 + pl.maxShield * 0.4, pctHp: 0.12,
          color: '#a78bfa', src: 'aegis', ownerIdx: pl.id - 1, hit: new Set(),
        });
      }
      pl._dragonWave = false;
      if (pl.relicId === 'relic_time_anchor' && (pl.timeAnchorCd || 0) <= 0 && d > 0.01) {
        pl.timeAnchorCd = 16;
        S.timeSlowTimer = Math.max(S.timeSlowTimer || 0, 2.4);
        compact(S.ebullets, eb => (eb.x - pl.x) ** 2 + (eb.y - pl.y) ** 2 > 160 * 160);
        floatText(pl.x, pl.y - 34, '⏳ 时空锚点缓速!', '#7df9ff', true);
        emit('timeSlow', { playerId: pl.id });
      }
      if (pl === P && d > 0.01 && S.bounty && S.bounty.kind === 'untouchable') {
        const bFail = S.bounty;
        S.bounty = null;
        floatText(P.x, P.y - 36, '✕ 悬赏失败: 无伤破功', '#ff4d6d', true);
        emit('bounty', { status: 'fail', kind: bFail.kind, title: bFail.title });
      }
      burst(pl.x, pl.y, '#ff3355', 16, 260);
      emit('hurt', { dmg: d, playerId: pl.id });
      if (pl.hp <= 0) {
        if (pl.phoenixLevel > 0 && pl.phoenixCd <= 0) {
          pl.phoenixCd = Math.max(25, 65 - (pl.phoenixLevel - 1) * 12);
          pl.hp = pl.maxHp;
          pl.shield = pl.maxShield;
          pl.iframes = 2.0;
          pushNova({ x: pl.x, y: pl.y, r: 16, maxR: 260, dmg: effDmg(pl) * 5, pctHp: 0.25, color: '#fde047', ownerIdx: pl.id - 1, hit: new Set() });
          floatText(pl.x, pl.y - 30, '🕊 凤凰涅槃重生!', '#fde047', true);
          burst(pl.x, pl.y, '#fde047', 45, 360);
          emit('revive', { playerId: pl.id, phoenix: true });
          return;
        }
        if (GM.infiniteRevive) {
          S.reviveCount = (S.reviveCount || 0) + 1;
          pl.hp = pl.maxHp;
          pl.shield = Math.max(pl.shield, pl.maxShield);
          pl.iframes = 3.0;
          pl.antiHealTimer = 0; pl.curseSlowTimer = 0; pl.jamTimer = 0; pl.reverseTimer = 0; pl.blindTimer = 0; pl.rootTimer = 0; pl.silenceTimer = 0;
          compact(S.ebullets, eb => (eb.x - pl.x) ** 2 + (eb.y - pl.y) ** 2 > 340 * 340);
          S.cages.length = 0;
          pushNova({ x: pl.x, y: pl.y, r: 20, maxR: 320, dmg: effDmg(pl) * 3.5, color: '#38bdf8', ownerIdx: pl.id - 1, hit: new Set() });
          floatText(pl.x, pl.y - 32, `♾ 过山车免费复活 #${S.reviveCount}!`, '#7df9ff', true);
          burst(pl.x, pl.y, '#7df9ff', 42, 340);
          emit('infiniteRevive', { playerId: pl.id, count: S.reviveCount });
          return;
        }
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
        if (atkP.heroPerk === 'ds_r1') best.frostTimer = Math.max(best.frostTimer || 0, 1.8);
        pushBolt({ x1: cur.x, y1: cur.y, x2: best.x, y2: best.y, life: 0.18, seed: rand(), color: atkP.heroId === 'deepseek' ? '#38bdf8' : '#c084fc' });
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
      if (atkP.heroPerk === 'ds_open' && (src === 'drone' || src === 'mecha')) amt *= 1.35;
      if (atkP.bossDmgMult > 1 && (e.boss || e.shieldHp > 0)) amt *= atkP.bossDmgMult;
      if (atkP.ultDmgMult > 1 && src === 'ult') amt *= atkP.ultDmgMult;
      if (atkP.metaMastery && atkP.metaMastery.offense && src === 'main' && S.combo >= 30) amt *= 1.12;
      const tgt = nearestEnemy(560, ox, oy);
      let a = tgt ? Math.atan2(tgt.y - oy, tgt.x - ox) : Math.atan2(-(evy || 0), -(evx || 1));
      const count = twin ? 2 : 1;
      for (let i = 0; i < count; i++) {
        const ang = a + (twin ? (i === 0 ? -0.14 : 0.14) : 0);
        pushBullet({
          x: ox, y: oy, vx: Math.cos(ang) * 760, vy: Math.sin(ang) * 760,
          life: 1.1, pierce: 2, homing: 6.0, dmgMult: (1.7 + atkP.aegisLevel * 0.3) * (ruleActive('shield_reflect') ? 2.8 : 1), splashR: 0,
          shape: HEROES[atkP.heroId].bulletShape, color: twin ? '#fde047' : '#2dd4bf', reflected: true,
          src: 'aegis', ownerIdx: atkP.id - 1, hit: [],
        });
      }
    }
    function triggerAegis(pl) {
      pl = pl || P;
      pl.aegisCd = pl.aegisCdMax * (ruleActive('shield_reflect') ? 0.5 : 1);
      pl.aegisTimer = pl.aegisMax;
      pl.aegisStored = 0;
      pl.aegisReflectLeft = 4 + pl.aegisLevel * 3 + (pl.evoAegis ? 16 : 0) + (pl.heroPerk === 'claude_const' ? 4 : 0);
      const cap = (Math.max(pl.maxShield * 1.18, pl.maxHp * 0.65) + pl.aegisLevel * 15) * (ruleActive('shield_reflect') ? 2.2 : 1);
      pl.shield = Math.min(cap, pl.shield + 18 + Math.round(pl.maxShield * 0.14) + pl.aegisLevel * 10);
      if (pl.evoBastion) {
        pushNova({ x: pl.x, y: pl.y, r: 14, maxR: 210, dmg: effDmg(pl) * 3.5 + pl.maxShield * 0.8, pctHp: 0.2, color: '#fde047', src: 'aegis', ownerIdx: pl.id - 1, hit: new Set() });
      }
      burst(pl.x, pl.y, '#2dd4bf', 24, 240);
      emit('aegis', { playerId: pl.id });
    }
    function triggerUltimate(pl) {
      pl = pl || P;
      const uLv = pl.ultLevel || 0;
      const uAmp = pl.ultAmpLevel || 0;
      const uEcho = pl.ultEchoLevel || 0;
      if (pl.heroId === 'doubao') {
        pl.ultCd = pl.ultCdMax;
        emit('ult', { heroId: pl.heroId, playerId: pl.id, ultLevel: uLv, evoUlt: !!pl.evoUlt });
        const line = DOUBAO_NONSENSE_LINES[(rand() * DOUBAO_NONSENSE_LINES.length) | 0];
        floatText(pl.x, pl.y - 34, '💬 说白了就是啥也没发生!', '#38bdf8', true);
        emit('doubaoNonsense', { playerId: pl.id, text: line });
        return;
      }
      const ultPow = (1 + uLv * 0.28 + uAmp * 0.22) * (pl.evoUlt ? 2.1 : 1);
      const ultDurMult = 1 + uLv * 0.14 + uAmp * 0.24 + (pl.evoUlt ? 0.35 : 0);
      const ultPct = uAmp * 0.04 + (pl.evoUlt ? 0.10 : 0);
      pl.ultCd = pl.ultCdMax;
      pl.iframes = Math.max(pl.iframes, 0.35 + uAmp * 0.16 + (pl.evoUlt ? 0.32 : 0));
      if (pl.metaMastery && pl.metaMastery.tech) pl.mechaOverdriveTimer = Math.max(pl.mechaOverdriveTimer || 0, 4.0);
      S.shake = Math.max(S.shake, 11 + uLv * 1.5);
      emit('ult', { heroId: pl.heroId, playerId: pl.id, ultLevel: uLv, evoUlt: !!pl.evoUlt });
      const baseD = effDmg(pl);
      const oIdx = pl.id - 1;
      const clearR = 135 + uLv * 45 + uAmp * 35 + (pl.evoUlt ? 240 : 0);
      compact(S.ebullets, b => (b.x - pl.x) ** 2 + (b.y - pl.y) ** 2 > clearR * clearR);

      if (pl.heroId === 'gemini') {
        const a = pl.aim || 0;
        const nBeams = 1 + Math.floor(uLv / 2) + (pl.evoUlt ? 2 : 0);
        const len = 460 + uLv * 85 + (pl.evoUlt ? 220 : 0), halfW = 24 + uLv * 5 + (pl.evoUlt ? 10 : 0);
        for (let bk = 0; bk < nBeams; bk++) {
          const ba = a + (bk - (nBeams - 1) / 2) * 0.42;
          pushBeam({ x: pl.x, y: pl.y, a: ba, len, w: halfW, life: 0.45, max: 0.45, color: bk % 2 ? '#f472b6' : '#c084fc' });
          const cos = Math.cos(ba), sin = Math.sin(ba);
          for (const e of S.enemies) {
            if (e.dead) continue;
            const dx = e.x - pl.x, dy = e.y - pl.y;
            const proj = dx * cos + dy * sin;
            const perp = Math.abs(-dx * sin + dy * cos);
            if (proj > -40 && proj < len + e.r && perp < halfW + e.r) {
              const pD = ultPct > 0 ? (e.boss ? Math.min(e.maxHp * ultPct * 0.25, 320) : e.maxHp * ultPct) : 0;
              damage(e, baseD * 2.6 * ultPow + pD, cos * 180, sin * 180, true, 'ult', pl);
            }
          }
        }
        const nStars = 6 + uLv * 3 + (pl.evoUlt ? 8 : 0);
        for (let i = 0; i < nStars; i++) {
          const ma = a + (i / nStars - 0.5) * Math.PI * 1.4;
          pushBullet({
            x: pl.x, y: pl.y, vx: Math.cos(ma) * 600, vy: Math.sin(ma) * 600,
            life: 1.2 + uLv * 0.1, pierce: 1 + Math.floor(uLv / 2), homing: 5.5, dmgMult: 0.78 * ultPow, splashR: uLv > 0 ? 18 + uLv * 4 : 0,
            shape: 'star', color: i % 2 === 0 ? '#f472b6' : '#fde047', src: 'ult', ownerIdx: oIdx, hit: [],
          });
        }
        burst(pl.x, pl.y, '#c084fc', 32 + uLv * 4, 340);
      } else if (pl.heroId === 'gpt') {
        pushNova({ x: pl.x, y: pl.y, r: 12, maxR: 175 + uLv * 38 + (pl.evoUlt ? 130 : 0), dmg: baseD * 2.8 * ultPow, pctHp: ultPct + (pl.evoUlt ? 0.12 : 0), color: '#a78bfa', src: 'ult', ownerIdx: oIdx, hit: new Set() });
        const nSpears = 4 + Math.min(8, uLv + (pl.evoUlt ? 4 : 0));
        for (let i = 0; i < nSpears; i++) {
          const a = i / nSpears * Math.PI * 2 + 0.2;
          pushBullet({
            x: pl.x, y: pl.y, vx: Math.cos(a) * 620, vy: Math.sin(a) * 620,
            life: 0.8 + uLv * 0.06, pierce: 2 + Math.floor(uLv / 2), homing: uLv >= 2 ? 2.0 : 0, dmgMult: 0.95 * ultPow, splashR: 26 + uLv * 5,
            shape: 'code', color: '#fde047', src: 'ult', ownerIdx: oIdx, hit: [],
          });
        }
        const shieldGain = Math.round(14 + uLv * 8 + uAmp * 8 + (pl.evoUlt ? 40 : 0));
        pl.shield = Math.min(Math.max(pl.maxShield * 1.25, pl.maxHp * 0.65), pl.shield + shieldGain);
        burst(pl.x, pl.y, '#a78bfa', 38 + uLv * 4, 360);
      } else if (pl.heroId === 'deepseek') {
        pl.sanctuaryTimer = 2.0 * ultDurMult;
        pl.sanctuaryTick = 0;
        burst(pl.x, pl.y, '#38bdf8', 36 + uLv * 4, 320);
      } else if (pl.heroId === 'claude') {
        pl.claudeDomainTimer = 2.2 * ultDurMult;
        pl.claudeDomainTick = 0;
        const healB = 0.04 + uLv * 0.03 + (pl.evoUlt ? 0.12 : 0);
        const shB = Math.round(8 + uLv * 5 + uAmp * 6 + (pl.evoUlt ? 32 : 0));
        for (const ally of S.players) {
          if (ally.downed) continue;
          if ((ally.x - pl.x) ** 2 + (ally.y - pl.y) ** 2 <= (210 + uLv * 25) ** 2) {
            if (ally.antiHealTimer <= 0) ally.hp = Math.min(ally.maxHp, ally.hp + ally.maxHp * healB);
            const cap = Math.max(ally.maxShield, ally.maxHp * 0.65);
            ally.shield = Math.min(cap, ally.shield + shB);
          }
        }
        burst(pl.x, pl.y, '#fb923c', 36 + uLv * 4, 320);
      }
      if (uEcho > 0 || pl.evoUlt) {
        pl.ultEchoTimer = 1.05;
        pl.ultEchoCount = uEcho + (pl.evoUlt ? 1 : 0);
      }
      if (pl.evoUlt) {
        pl.shield = Math.max(pl.shield, pl.maxShield);
        for (let k = 0; k < 6; k++) {
          const sa = k / 6 * Math.PI * 2 + rand() * 0.3;
          pushStrike({
            x: pl.x + Math.cos(sa) * 165, y: pl.y + Math.sin(sa) * 165, r: 120,
            timer: 0.25 + k * 0.06, max: 0.4, dmg: baseD * 4.5, color: '#38bdf8', src: 'ult', ownerIdx: oIdx, done: false,
          });
        }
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
      const st = S.stage || 1;
      const wantCount = st >= 3 ? 4 : 3;
      const evos = EVOLUTIONS.filter(ev => evoEligibleFor(pl, ev));
      const avail = UPGRADES.filter(u => (u.minStage || 1) <= st && (pl.upgradeLevels[u.id] || 0) < u.max);
      for (let i = avail.length - 1; i > 0; i--) { const j = (rand() * (i + 1)) | 0; [avail[i], avail[j]] = [avail[j], avail[i]]; }
      const pick = [];
      if (evos.length) pick.push(evos[(rand() * evos.length) | 0]);
      for (const u of avail) { if (pick.length >= wantCount) break; pick.push(u); }
      if (pick.length < wantCount) pick.push(HEAL_UPGRADE);
      const ocs = OVERCLOCK_UPGRADES.slice();
      if (st >= 2) {
        for (let i = ocs.length - 1; i > 0; i--) { const j = (rand() * (i + 1)) | 0; [ocs[i], ocs[j]] = [ocs[j], ocs[i]]; }
      }
      for (const oc of ocs) {
        if (pick.length >= wantCount) break;
        pick.push(oc);
      }
      if (S.level >= 4 && avail.length > 0 && !GM.autoRandomBuild && pick.length >= 2 && rand() < (chestBonus ? 0.42 : (GM.torment ? 0.30 : 0.22))) {
        const jp = JACKPOT_UPGRADES[(rand() * JACKPOT_UPGRADES.length) | 0];
        pick[pick.length - 1] = jp;
      }
      return pick.map(u => ({
        id: u.id, icon: u.icon, name: u.name, desc: u.desc,
        rarity: u.rarity || (chestBonus ? 'rare' : 'common'),
        hint: u.rarity === 'jackpot'
          ? `高风险顶级大奖 · 成功率 ${Math.round((u.winChance || 0.7) * 100)}% (失败清空技能!)`
          : (u.rarity === 'evo' ? '武器超限觉醒' : (u.rarity === 'overclock' ? '后期超限强化' : upgradeHintFor(pl, u))),
        level: (pl.upgradeLevels[u.id] || 0) + 1,
      }));
    }
    function wipePlayerSkills(pl) {
      const fresh = makePlayerState(pl.heroId, pl.id, pl.x, pl.y, pl._meta, pl.bot, pl.heroPerk, pl.masteryLv);
      const keepHp = Math.min(pl.hp, fresh.maxHp);
      const keepSh = Math.min(pl.shield, fresh.maxShield);
      const keep = {
        x: pl.x, y: pl.y, aim: pl.aim, dirX: pl.dirX, dirY: pl.dirY,
        rerolls: pl.rerolls, downed: pl.downed, reviveProgress: pl.reviveProgress,
        pendingChoices: pl.pendingChoices, pendingLevels: pl.pendingLevels,
        iframes: Math.max(pl.iframes, 1.5),
      };
      Object.assign(pl, fresh, keep);
      pl.hp = Math.max(1, keepHp);
      pl.shield = keepSh;
      if (pl === P) S.upgradeLevels = pl.upgradeLevels;
    }
    function rebuildPlayerFromUpgrades(pl) {
      const lvls = Object.assign({}, pl.upgradeLevels || {});
      const hpRatio = pl.maxHp > 0 ? Math.max(0.05, Math.min(1, pl.hp / pl.maxHp)) : 1;
      const fresh = makePlayerState(pl.heroId, pl.id, pl.x, pl.y, pl._meta, pl.bot, pl.heroPerk, pl.masteryLv);
      const heroStart = HEROES[pl.heroId].startUpgrades || {};
      const allPool = [...UPGRADES, ...EVOLUTIONS, ...OVERCLOCK_UPGRADES];
      for (const [uid, cnt] of Object.entries(lvls)) {
        const uObj = allPool.find(x => x.id === uid);
        if (!uObj) continue;
        const baseCnt = heroStart[uid] || 0;
        const applyTimes = Math.max(0, (cnt | 0) - baseCnt);
        for (let k = 0; k < applyTimes; k++) uObj.apply(fresh);
      }
      fresh.upgradeLevels = lvls;
      const keep = {
        x: pl.x, y: pl.y, aim: pl.aim, dirX: pl.dirX, dirY: pl.dirY,
        rerolls: pl.rerolls, downed: pl.downed, reviveProgress: pl.reviveProgress,
        pendingChoices: pl.pendingChoices, pendingLevels: pl.pendingLevels,
        iframes: Math.max(pl.iframes, 0.8),
        dashCd: pl.dashCd, dashCharges: Math.min(fresh.dashMaxCharges, pl.dashCharges || 0), dashLockCd: pl.dashLockCd || 0, dashCritTimer: pl.dashCritTimer || 0,
        aegisCd: pl.aegisCd, ultCd: pl.ultCd,
        aegisTimer: pl.aegisTimer, sanctuaryTimer: pl.sanctuaryTimer, claudeDomainTimer: pl.claudeDomainTimer,
        overdrive: pl.overdrive, rootTimer: pl.rootTimer, silenceTimer: pl.silenceTimer,
        slowTimer: pl.slowTimer, curseSlowTimer: pl.curseSlowTimer, jamTimer: pl.jamTimer,
        reverseTimer: pl.reverseTimer, blindTimer: pl.blindTimer, antiHealTimer: pl.antiHealTimer,
        lastStripped: pl.lastStripped, stripNoticeTimer: pl.stripNoticeTimer,
      };
      Object.assign(pl, fresh, keep);
      pl.hp = Math.max(1, Math.min(pl.maxHp, Math.round(pl.maxHp * hpRatio)));
      pl.shield = Math.min(pl.maxShield, Math.max(0, pl.shield));
      if (pl === P) S.upgradeLevels = pl.upgradeLevels;
    }
    function applyMaxBuild(pl) {
      for (const u of UPGRADES) pl.upgradeLevels[u.id] = u.max;
      for (const ev of EVOLUTIONS) pl.upgradeLevels[ev.id] = 1;
      rebuildPlayerFromUpgrades(pl);
      pl.hp = pl.maxHp;
      pl.shield = Math.max(pl.shield, pl.maxShield);
    }
    function degradeSkillById(pl, pid) {
      const oldLv = (pl.upgradeLevels && pl.upgradeLevels[pid]) | 0;
      if (oldLv <= 0) return null;
      const newLv = Math.max(0, oldLv - 1);
      if (newLv <= 0) delete pl.upgradeLevels[pid];
      else pl.upgradeLevels[pid] = newLv;
      rebuildPlayerFromUpgrades(pl);
      const metaObj = UPGRADES.find(u => u.id === pid) || EVOLUTIONS.find(e => e.id === pid);
      const remPts = Object.values(pl.upgradeLevels || {}).reduce((a, b) => a + (b | 0), 0);
      return {
        id: pid,
        name: metaObj ? metaObj.name : pid,
        icon: metaObj ? metaObj.icon : '⬇',
        oldLv,
        newLv,
        isEvo: pid.startsWith('evo_'),
        remainingPts: remPts,
      };
    }
    function degradeOneRandomSkill(pl) {
      const ids = Object.keys(pl.upgradeLevels || {}).filter(id => (pl.upgradeLevels[id] || 0) > 0);
      if (!ids.length) return null;
      const pid = ids[(rand() * ids.length) | 0];
      return degradeSkillById(pl, pid);
    }
    function rollDegradeChoicesFor(pl, prevIds) {
      pl = pl || P;
      const ids = Object.keys(pl.upgradeLevels || {}).filter(id => (pl.upgradeLevels[id] || 0) > 0);
      if (!ids.length) return [];
      let pool = ids.slice();
      if (Array.isArray(prevIds) && prevIds.length && ids.length > 3) {
        const fresh = ids.filter(id => !prevIds.includes(id));
        if (fresh.length >= 3) pool = fresh;
        else {
          const rest = ids.filter(id => prevIds.includes(id));
          for (let i = rest.length - 1; i > 0; i--) { const j = (rand() * (i + 1)) | 0; [rest[i], rest[j]] = [rest[j], rest[i]]; }
          pool = [...fresh, ...rest.slice(0, 3 - fresh.length)];
        }
      }
      for (let i = pool.length - 1; i > 0; i--) { const j = (rand() * (i + 1)) | 0; [pool[i], pool[j]] = [pool[j], pool[i]]; }
      return pool.slice(0, 3).map(pid => {
        const curLv = (pl.upgradeLevels[pid] | 0) || 1;
        const isEvo = pid.startsWith('evo_');
        const metaObj = UPGRADES.find(u => u.id === pid) || EVOLUTIONS.find(e => e.id === pid);
        return {
          id: pid,
          icon: metaObj ? metaObj.icon : '⬇',
          name: metaObj ? metaObj.name : pid,
          rarity: 'degrade',
          degrade: true,
          oldLv: curLv,
          newLv: Math.max(0, curLv - 1),
          level: Math.max(0, curLv - 1),
          desc: isEvo
            ? '削减觉醒武装：移除此项觉醒效果（总技能点 -1）'
            : `自选降级：Lv.${curLv} → ${curLv - 1 > 0 ? 'Lv.' + (curLv - 1) : '归零移除'}（总技能点 -1）`,
          hint: metaObj ? `原效果：${metaObj.desc}` : '',
        };
      });
    }
    function degradeAllEnemies(prevLv, nextLv) {
      for (let q = 0; q < 2; q++) {
        const list = q === 0 ? S.enemies : spawnQueue;
        for (const e of list) {
          if (!e || e.dead) continue;
          const oldELv = Math.max(1, e.enemyLevel || prevLv || S.level);
          const newELv = Math.max(1, Math.min(nextLv, oldELv - 1));
          const hpScaleRatio = fallenHpMult(newELv) / Math.max(0.05, fallenHpMult(oldELv));
          const dmgScaleRatio = fallenDmgMult(newELv) / Math.max(0.05, fallenDmgMult(oldELv));
          e.enemyLevel = newELv;
          e.maxHp = Math.max(6, Math.round(e.maxHp * hpScaleRatio));
          e.hp = Math.max(1, Math.min(e.maxHp, Math.round(e.hp * hpScaleRatio)));
          if (e.maxShieldHp > 0) {
            e.maxShieldHp = Math.max(1, Math.round(e.maxShieldHp * hpScaleRatio));
            e.shieldHp = Math.min(e.maxShieldHp, Math.round(e.shieldHp * hpScaleRatio));
          }
          e.dmg = Math.max(2, e.dmg * dmgScaleRatio);
        }
      }
    }
    function trimPlayerToPoints(pl, targetTotal) {
      const target = Math.max(0, targetTotal | 0);
      const getSum = () => Object.values(pl.upgradeLevels || {}).reduce((a, b) => a + (b | 0), 0);
      let guard = 300;
      while (getSum() > target && guard-- > 0) {
        const evoIds = EVOLUTIONS.map(e => e.id).filter(id => (pl.upgradeLevels[id] || 0) > 0);
        if (evoIds.length && rand() < 0.22) {
          delete pl.upgradeLevels[evoIds[(rand() * evoIds.length) | 0]];
        } else {
          const upIds = Object.keys(pl.upgradeLevels).filter(id => (pl.upgradeLevels[id] || 0) > 0);
          if (!upIds.length) break;
          const pid = upIds[(rand() * upIds.length) | 0];
          pl.upgradeLevels[pid] = (pl.upgradeLevels[pid] | 0) - 1;
          if (pl.upgradeLevels[pid] <= 0) delete pl.upgradeLevels[pid];
        }
      }
      rebuildPlayerFromUpgrades(pl);
    }
    function grantRandomBuild(pl, nUpgrades, evoChance) {
      wipePlayerSkills(pl);
      const pool = UPGRADES.slice();
      for (let i = 0; i < nUpgrades; i++) {
        const avail = pool.filter(u => (pl.upgradeLevels[u.id] || 0) < u.max);
        if (!avail.length) break;
        const pickU = avail[(rand() * avail.length) | 0];
        pl.upgradeLevels[pickU.id] = (pl.upgradeLevels[pickU.id] || 0) + 1;
      }
      if (evoChance > 0) {
        for (const ev of EVOLUTIONS) {
          if (rand() < evoChance) pl.upgradeLevels[ev.id] = 1;
        }
      }
      rebuildPlayerFromUpgrades(pl);
      pl.hp = pl.maxHp;
      pl.shield = Math.max(pl.shield, pl.maxShield);
    }
    function triggerFateTwist(forcedKind) {
      const kinds = ['max_god', 'reset_lv1', 'surge_high', 'drop_low', 'shuffle_mid'];
      const avail = kinds.filter(k => k !== S.lastFateKind);
      const kind = (forcedKind && kinds.includes(forcedKind)) ? forcedKind : avail[(rand() * avail.length) | 0];
      S.lastFateKind = kind;
      let label = '';
      if (kind === 'max_god') {
        S.level = 30;
        S.fateSawMax = true;
        for (const pl of S.players) if (!pl.downed) applyMaxBuild(pl);
        label = '👑 欧皇降临 · 瞬升 Lv.30 全满神装!';
      } else if (kind === 'reset_lv1') {
        S.level = 1;
        S.fateSawZero = true;
        for (const pl of S.players) if (!pl.downed) wipePlayerSkills(pl);
        label = '💀 一夜回到解放前 · 跌落 Lv.1 零技能白板!';
      } else if (kind === 'surge_high') {
        S.level = Math.max(15, Math.min(26, S.level + 9));
        for (const pl of S.players) if (!pl.downed) grantRandomBuild(pl, 24, 0.35);
        label = `⚡ 命运暴走 · 跃升 Lv.${S.level} 随机高配构筑!`;
      } else if (kind === 'drop_low') {
        S.level = Math.max(2, Math.min(6, Math.floor(S.level * 0.35)));
        for (const pl of S.players) if (!pl.downed) grantRandomBuild(pl, 4, 0);
        label = `📉 命运急坠 · 跌至 Lv.${S.level} 残血洗牌!`;
      } else {
        S.level = 8 + ((rand() * 11) | 0);
        for (const pl of S.players) if (!pl.downed) grantRandomBuild(pl, 12 + ((rand() * 8) | 0), 0.15);
        label = `🎰 命运盲盒 · 洗牌重塑为 Lv.${S.level}!`;
      }
      S.xp = 0;
      S.xpNext = calcXpNext(S.level);
      burst(P.x, P.y, kind === 'reset_lv1' ? '#ff006e' : '#ffd166', 44, 340);
      floatText(P.x, P.y - 42, label, kind === 'reset_lv1' ? '#ff4d6d' : '#ffd166', true);
      emit('fateTwist', { kind, level: S.level, label });
      checkAchievements();
      return kind;
    }
    function stripPlayerSkill(pl, fullWipe) {
      if (GM.fallenGenius || !pl || pl.downed) return null;
      const candidates = UPGRADES.filter(u => (pl.upgradeLevels[u.id] || 0) > 0);
      if (!candidates.length) return null;
      candidates.sort((a, b) => (pl.upgradeLevels[b.id] || 0) - (pl.upgradeLevels[a.id] || 0));
      const topN = Math.min(3, candidates.length);
      const picked = candidates[(rand() * topN) | 0];
      const oldLv = pl.upgradeLevels[picked.id] || 0;
      if (oldLv <= 0) return null;
      if (fullWipe) {
        delete pl.upgradeLevels[picked.id];
      } else {
        const nextLv = oldLv - 1;
        if (nextLv <= 0) delete pl.upgradeLevels[picked.id];
        else pl.upgradeLevels[picked.id] = nextLv;
      }
      for (const ev of EVOLUTIONS) {
        if ((pl.upgradeLevels[ev.id] || 0) > 0 && ev.req[picked.id] && (pl.upgradeLevels[picked.id] || 0) < ev.req[picked.id]) {
          delete pl.upgradeLevels[ev.id];
        }
      }
      pl.lastStripped = `${picked.name} ${fullWipe ? '清空!' : `Lv.${oldLv}→${oldLv - 1}`}`;
      pl.stripNoticeTimer = 5.5;
      rebuildPlayerFromUpgrades(pl);
      S.skillsStripped = (S.skillsStripped || 0) + 1;
      S.shake = Math.max(S.shake, 16);
      burst(pl.x, pl.y, '#f0abfc', 36, 320);
      floatText(pl.x, pl.y - 40, `💀 ${picked.name} ${fullWipe ? '成长值清空!' : '等级 -1!'}`, '#f0abfc', true);
      emit('skillStrip', { playerId: pl.id, skillId: picked.id, name: picked.name, oldLv, fullWipe: !!fullWipe });
      checkAchievements();
      return picked.id;
    }
    function spawnCage(x, y, r, duration, hp, color, fromBoss) {
      const cr = r || 108;
      const pt = { x, y };
      clampArena(pt, cr + 20);
      const cage = {
        id: S.nextId++, x: pt.x, y: pt.y, r: cr,
        warmup: 0.36, timer: duration || 5.2, maxTimer: duration || 5.2,
        hp: hp || 260, maxHp: hp || 260, color: color || '#e879f9', trappedIds: [],
        fromBoss: !!fromBoss,
      };
      S.cages.push(cage);
      emit('cage', { x: pt.x, y: pt.y, r: cr });
      return cage;
    }
    function applyJackpot(pl, jp) {
      const win = rand() < (jp.winChance || 0.7);
      if (!win) {
        wipePlayerSkills(pl);
        if (jp.id === 'jp_god_mode') pl.hp = Math.max(1, Math.round(pl.hp * 0.5));
        S.shake = Math.max(S.shake, 22);
        burst(pl.x, pl.y, '#ff006e', 50, 380);
        floatText(pl.x, pl.y - 34, '💀 豪赌失败! 全技能清空!', '#ff006e', true);
        emit('jackpot', { win: false, id: jp.id, name: jp.name, playerId: pl.id });
        return;
      }
      if (jp.id === 'jp_max_one') {
        const owned = UPGRADES.filter(u => (pl.upgradeLevels[u.id] || 0) > 0 && (pl.upgradeLevels[u.id] || 0) < u.max);
        const cand = owned.length ? owned : UPGRADES.filter(u => (pl.upgradeLevels[u.id] || 0) < u.max);
        if (cand.length) {
          const u = cand[(rand() * cand.length) | 0];
          while ((pl.upgradeLevels[u.id] || 0) < u.max) {
            u.apply(pl);
            pl.upgradeLevels[u.id] = (pl.upgradeLevels[u.id] || 0) + 1;
          }
          floatText(pl.x, pl.y - 44, `🎰 ${u.name} 直升满级!`, '#ffd166', true);
        } else {
          pl.dmg *= 1.45;
          floatText(pl.x, pl.y - 44, '🎰 全伤 +45%!', '#ffd166', true);
        }
      } else if (jp.id === 'jp_god_mode') {
        pl.dmg *= 1.65; pl.fireInterval *= 0.74; pl.maxShield += 80;
        pl.shield = Math.max(pl.shield, pl.maxShield); pl.hp = pl.maxHp; pl.speed *= 1.15;
      } else if (jp.id === 'jp_evo_burst') {
        const unowned = EVOLUTIONS.filter(ev => (pl.upgradeLevels[ev.id] || 0) <= 0);
        if (unowned.length) {
          const ev = unowned[(rand() * unowned.length) | 0];
          ev.apply(pl); pl.upgradeLevels[ev.id] = 1;
        } else {
          pl.dmg *= 1.40;
        }
        pl.rerolls += 2; if (pl === P) S.rerolls = pl.rerolls; S.score += 3000;
      } else if (jp.id === 'jp_mecha_legion') {
        for (const mid of ['drone', 'turret', 'bomber_bot', 'mecha_guard', 'mecha_overclock']) {
          const mu = UPGRADES.find(u => u.id === mid);
          if (!mu) continue;
          for (let k = 0; k < 2 && (pl.upgradeLevels[mid] || 0) < mu.max; k++) {
            mu.apply(pl);
            pl.upgradeLevels[mid] = (pl.upgradeLevels[mid] || 0) + 1;
          }
        }
      }
      burst(pl.x, pl.y, '#ffd166', 54, 400);
      S.shake = Math.max(S.shake, 14);
      floatText(pl.x, pl.y - 30, `🎰 ${jp.name} 大奖命中!`, '#ffd166', true);
      emit('jackpot', { win: true, id: jp.id, name: jp.name, playerId: pl.id });
    }
    function applyRandomSkillFor(pl, bonus) {
      const rolls = rollChoicesFor(pl, !!bonus);
      if (!rolls.length) return;
      const c = rolls[(rand() * rolls.length) | 0];
      const u = c.id === 'heal'
        ? HEAL_UPGRADE
        : (UPGRADES.find(x => x.id === c.id) || EVOLUTIONS.find(x => x.id === c.id) || OVERCLOCK_UPGRADES.find(x => x.id === c.id));
      if (!u) return;
      u.apply(pl);
      pl.upgradeLevels[u.id] = (pl.upgradeLevels[u.id] || 0) + 1;
      floatText(pl.x, pl.y - 26, `🎲 ${u.name} Lv.${pl.upgradeLevels[u.id]}`, '#ffd166', true);
      emit('autoPick', { playerId: pl.id, id: u.id, icon: u.icon, name: u.name, level: pl.upgradeLevels[u.id] });
    }
    function queueCoopUpgrade(chestBonus) {
      for (const pl of S.players) {
        if (!pl.downed) pl.iframes = Math.max(pl.iframes, 2.0);
        if (!pl.pendingChoices) pl.pendingChoices = GM.fallenGenius ? rollDegradeChoicesFor(pl) : rollChoicesFor(pl, chestBonus);
        else pl.pendingLevels++;
      }
      S.choices = P.pendingChoices;
    }
    function checkLevel() {
      if (GM.fallenGenius) {
        while (S.phase === 'play' && S.xp >= S.xpNext && S.level > 1) {
          S.xp -= S.xpNext;
          const remPts = Object.values(P.upgradeLevels || {}).reduce((a, b) => a + (b | 0), 0);
          if (remPts <= 0) {
            S.level = 1;
            for (const pl of S.players) wipePlayerSkills(pl);
            S.enemies.length = 0; spawnQueue.length = 0; S.ebullets.length = 0; S.hazards.length = 0; S.cages.length = 0;
            S.phase = 'victory'; S.victory = true; S.score += 15000;
            checkAchievements();
            emit('victory', { mode: 'fallen_genius', time: S.time, kills: S.kills });
            break;
          }
          if (S.coop) {
            queueCoopUpgrade(false);
            emit('levelup', { level: S.level, coop: true, degrade: true });
            break;
          } else {
            S.phase = 'levelup';
            S.choices = rollDegradeChoicesFor(P);
            emit('levelup', { level: S.level, degrade: true });
            break;
          }
        }
        return;
      }
      while (S.phase === 'play' && S.xp >= S.xpNext) {
        S.xp -= S.xpNext; S.level++;
        S.xpNext = calcXpNext(S.level);
        for (const pl of S.players) {
          if (!pl.downed) {
            pl.maxShield += 3;
            pl.shield = Math.min(Math.max(pl.maxShield, pl.shield), pl.shield + 3);
            if (pl.relicId === 'relic_overclock_core' && S.level % 5 === 0) pl.overdrive = Math.max(pl.overdrive, 4.0);
          }
        }
        if (GM.autoRandomBuild) {
          for (const pl of S.players) {
            if (pl.downed) continue;
            applyRandomSkillFor(pl, false);
            if (S.level % 5 === 0) applyRandomSkillFor(pl, true);
          }
          checkAchievements();
          emit('levelup', { level: S.level, autoRandom: true });
        } else if (S.coop) {
          queueCoopUpgrade(false);
          emit('levelup', { level: S.level, coop: true });
          break;
        } else {
          S.phase = 'levelup'; S.choices = rollChoicesFor(P, false);
          emit('levelup', { level: S.level });
          break;
        }
      }
    }

    // ---------- 主更新 ----------
    function update(dt, input, allyInput) {
      frameHitEmits = 0; frameKillEmits = 0;
      S.events.length = 0;
      dt = Math.min(Math.max(0, Number.isFinite(dt) ? dt : 0), 1 / 20);
      if (S.phase !== 'play') { updateFx(dt * (S.phase === 'dead' ? 1 : 0)); return; }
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
      const curSt = stageInfo();
      if (curSt.stage > S.stage) {
        S.stage = curSt.stage;
        emit('stageUp', { stage: curSt.stage, name: curSt.name, desc: curSt.desc });
      }

      if (S.combo > 0) {
        S.comboTimer -= dt;
        if (S.comboTimer <= 0) S.combo = 0;
      }
      const prevRank = S.styleRank || 'D';
      S.styleRank = getStyleRank(S.combo);
      const rankOrder = ['D', 'C', 'B', 'A', 'S', 'SS', 'SSS'];
      if (rankOrder.indexOf(S.styleRank) > rankOrder.indexOf(prevRank) && rankOrder.indexOf(S.styleRank) >= 3) {
        emit('rankUp', { rank: S.styleRank, combo: S.combo });
      }
      if (S.bountyDmgBuff > 0) S.bountyDmgBuff = Math.max(0, S.bountyDmgBuff - dt);
      if (S.timeSlowTimer > 0) S.timeSlowTimer = Math.max(0, S.timeSlowTimer - dt);
      S._dpsTick += dt;
      if (S._dpsTick >= 1.0) {
        const val = S._dpsAcc / S._dpsTick;
        S.dpsHistory.push(Math.round(val));
        if (S.dpsHistory.length > 120) S.dpsHistory.shift();
        const win = S.dpsHistory.slice(-3);
        S.curDps = win.reduce((a, b) => a + b, 0) / Math.max(1, win.length);
        if (S.curDps > S.peakDps) S.peakDps = S.curDps;
        S._dpsAcc = 0; S._dpsTick = 0;
      }
      const enemyDt = S.timeSlowTimer > 0 ? dt * 0.42 : dt;
      const relicSpdMult = S.relicId === 'relic_greed_ledger' ? 1.08 : 1;

      const rankSpeedMult = S.styleRank === 'SSS' ? 1.15 : S.styleRank === 'SS' ? 1.12 : S.styleRank === 'S' ? 1.10 : S.styleRank === 'A' ? 1.06 : 1;
      const rankRateMult = S.styleRank === 'SSS' ? 1.19 : S.styleRank === 'SS' ? 1.14 : S.styleRank === 'S' ? 1.09 : 1;
      const rankCritBonus = S.styleRank === 'SSS' ? 0.10 : S.styleRank === 'SS' ? 0.06 : 0;
      const rankXpBonus = S.styleRank === 'SSS' ? 1.15 : 1;
      const feverMult = rankSpeedMult;

      // 玩家移动 / 冲刺 / 棱镜护盾 / 终极技 / 队友救援
      for (let pi = 0; pi < S.players.length; pi++) {
        const pl = S.players[pi];
        const ph = HEROES[pl.heroId];
        const inp = inputs[pi] || {};
        if (pl.overdrive > 0) pl.overdrive = Math.max(0, pl.overdrive - dt);
        if (pl.dashBuff > 0) pl.dashBuff = Math.max(0, pl.dashBuff - dt);
        if (pl.phoenixCd > 0) pl.phoenixCd = Math.max(0, pl.phoenixCd - dt);
        if (pl.slowTimer > 0) pl.slowTimer = Math.max(0, pl.slowTimer - dt);
        if (pl.curseSlowTimer > 0) pl.curseSlowTimer = Math.max(0, pl.curseSlowTimer - dt);
        if (pl.jamTimer > 0) pl.jamTimer = Math.max(0, pl.jamTimer - dt);
        if (pl.shieldBoostTimer > 0) pl.shieldBoostTimer = Math.max(0, pl.shieldBoostTimer - dt);
        if (pl.reverseTimer > 0) pl.reverseTimer = Math.max(0, pl.reverseTimer - dt);
        if (pl.blindTimer > 0) pl.blindTimer = Math.max(0, pl.blindTimer - dt);
        if (pl.antiHealTimer > 0) pl.antiHealTimer = Math.max(0, pl.antiHealTimer - dt);
        if (pl.rootTimer > 0) pl.rootTimer = Math.max(0, pl.rootTimer - dt);
        if (pl.silenceTimer > 0) pl.silenceTimer = Math.max(0, pl.silenceTimer - dt);
        if (pl.stripNoticeTimer > 0) pl.stripNoticeTimer = Math.max(0, pl.stripNoticeTimer - dt);
        if (pl.warpCd > 0) pl.warpCd = Math.max(0, pl.warpCd - dt);
        if (pl.timeAnchorCd > 0) pl.timeAnchorCd = Math.max(0, pl.timeAnchorCd - dt);
        pl.dashLockCd = Math.max(0, (pl.dashLockCd || 0) - dt);
        pl.dashCritTimer = Math.max(0, (pl.dashCritTimer || 0) - dt);
        pl.shadowCritTimer = Math.max(0, (pl.shadowCritTimer || 0) - dt);
        pl.mechaOverdriveTimer = Math.max(0, (pl.mechaOverdriveTimer || 0) - dt);
        const dashBaseCd = (pl.heroPerk === 'gemini_flash' ? 1.35 * 0.75 : 1.35) * Math.pow(0.86, pl.dashLevel || 0) * (pl.metaDashCdMult || 1) * (ruleActive('dash_overdrive') ? 0.55 : 1);
        const effDashMax = (pl.dashMaxCharges || 1) + (ruleActive('dash_overdrive') ? 2 : 0);
        if ((pl.dashCharges || 0) < effDashMax) {
          pl.dashCd -= dt;
          if (pl.dashCd <= 0) {
            pl.dashCharges = (pl.dashCharges || 0) + 1;
            pl.dashCd = pl.dashCharges < effDashMax ? dashBaseCd : 0;
          }
        } else {
          pl.dashCd = 0;
        }
        pl.iframes -= dt;
        pl.aegisCd = Math.max(0, pl.aegisCd - dt);
        pl.ultCd = Math.max(0, pl.ultCd - dt);

        if (pl.downed) {
          pl.moving = false;
          pl.blades.length = 0;
          pl.aegisPlates.length = 0;
          pl.drones.length = 0;
          pl.turrets.length = 0;
          pl.bombers.length = 0;
          pl.mechaGuards.length = 0;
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
              pushNova({ x: pl.x, y: pl.y, r: 10, maxR: 155, dmg: effDmg(pl) * 2.5, color: '#5dff9a', src: 'nova', ownerIdx: pi, hit: new Set() });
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
        if (pl.reverseTimer > 0) { mx = -mx; my = -my; }
        const ml = Math.hypot(mx, my);
        if (ml > 1) { mx /= ml; my /= ml; }
        if (pl.rootTimer > 0) { mx = 0; my = 0; }
        pl.moving = Math.hypot(mx, my) > 0.05;
        if (pl.moving) { const l = Math.hypot(mx, my); pl.dirX = mx / l; pl.dirY = my / l; }

        if (inp.dash && (pl.dashCharges || 0) > 0 && (pl.dashLockCd || 0) <= 0 && pl.silenceTimer <= 0) {
          pl.rootTimer = 0;
          pl.dashCharges = Math.max(0, (pl.dashCharges || 0) - 1);
          pl.dashLockCd = 0.16;
          if (pl.dashCd <= 0) pl.dashCd = dashBaseCd;
          pl.dashTime = 0.18;
          pl.iframes = Math.max(pl.iframes, 0.30 + (pl.dashLevel || 0) * 0.05 + (pl.evoDashBreaker ? 0.12 : 0) + (pl.metaDashIfr || 0));
          if (pl.metaMastery && pl.metaMastery.tactical) pl.shadowCritTimer = Math.max(pl.shadowCritTimer || 0, 2.5);
          const synPh = getBuildSynergies(pl).find(s => s.id === 'syn_phantom');
          if ((pl.cloneLevel > 0 || (synPh && synPh.tier >= 1)) && S.clones.length < (pl.evoPhantom ? 8 : 6)) {
            S.clones.push({ id: S.nextId++, x: pl.x, y: pl.y, heroId: pl.heroId, ownerIdx: pi, ttl: 4.8, maxTtl: 4.8, fireCd: 0.15, aim: pl.aim, evo: !!pl.evoPhantom });
            S.clonesSpawned = (S.clonesSpawned || 0) + 1;
            checkAchievements();
          }
          if (synPh && synPh.tier >= 1) pl.dashBuff = Math.max(pl.dashBuff || 0, 2.0);
          if (ruleActive('dash_overdrive')) {
            compact(S.ebullets, b => (b.x - pl.x) ** 2 + (b.y - pl.y) ** 2 > 140 * 140);
            pushNova({ x: pl.x, y: pl.y, r: 10, maxR: 150, dmg: effDmg(pl) * 2.2, color: '#38bdf8', src: 'nova', ownerIdx: pi, hit: new Set() });
          }
          if (ruleActive('blade_storm')) {
            const dAng = Math.atan2(pl.dirY || 0, pl.dirX || 1);
            for (const off of [-0.20, 0.20]) {
              const sa = dAng + off;
              S.slashes.push({ x: pl.x, y: pl.y, vx: Math.cos(sa) * 540, vy: Math.sin(sa) * 540, a: sa, r: 78, life: 0.50, maxLife: 0.50, dmg: effDmg(pl) * 2.4, ownerIdx: pi, evo: false, hit: [] });
            }
            S.slashesFired = (S.slashesFired || 0) + 2;
          }
          if (pl.heroId === 'gemini') pl.dashBuff = pl.heroPerk === 'gemini_flash' ? 2.5 : 1.5;
          if (pl.heroPerk === 'gemini_flash') {
            for (let k = 0; k < 4; k++) {
              const sa = (pl.aim || 0) + k * Math.PI * 0.5;
              pushBullet({
                x: pl.x, y: pl.y, vx: Math.cos(sa) * 660, vy: Math.sin(sa) * 660,
                life: 0.9, pierce: 1, homing: 6.5, dmgMult: 0.75, splashR: 0,
                shape: 'star', color: '#f472b6', src: 'main', ownerIdx: pi, hit: [],
              });
            }
          }
          if (pl.heroId === 'gpt') {
            pushNova({ x: pl.x, y: pl.y, r: 10, maxR: 120, dmg: effDmg(pl) * 2.8, color: '#a78bfa', src: 'main', ownerIdx: pi, hit: new Set() });
          }
          if (pl.blinkCounterLevel > 0) {
            const clrR2 = (75 + pl.blinkCounterLevel * 14) ** 2;
            for (const eb of S.ebullets) {
              if (eb.life > 0 && (eb.x - pl.x) ** 2 + (eb.y - pl.y) ** 2 <= clrR2) { eb.life = 0; S.reflectedCount++; }
            }
            const shGain = 10 + pl.blinkCounterLevel * 4;
            pl.shield = Math.min(Math.max(pl.maxShield, pl.shield), pl.shield + shGain);
            const nearE = nearestEnemy(520, pl.x, pl.y);
            const baseCA = nearE ? Math.atan2(nearE.y - pl.y, nearE.x - pl.x) : (pl.aim || 0);
            const bolts = 2 + pl.blinkCounterLevel;
            for (let bi = 0; bi < bolts; bi++) {
              const ba = baseCA + (bi - (bolts - 1) / 2) * 0.28;
              pushBullet({
                x: pl.x, y: pl.y, vx: Math.cos(ba) * 680, vy: Math.sin(ba) * 680,
                life: 1.0, pierce: 1, homing: 6.5, dmgMult: 1.1 + pl.blinkCounterLevel * 0.35, cageDmgMult: 2.5,
                splashR: 0, shape: ph.bulletShape, color: '#7df9ff', src: 'main', ownerIdx: pi, hit: [],
              });
            }
          }
          if (pl.evoDashBreaker) {
            pl.dashCritTimer = 1.8;
            const dAng = Math.atan2(pl.dirY || 0, pl.dirX || 1);
            for (const off of [-0.22, 0.22]) {
              const sa = dAng + off;
              S.slashes.push({
                x: pl.x, y: pl.y, vx: Math.cos(sa) * 560, vy: Math.sin(sa) * 560, a: sa,
                r: 84, life: 0.52, maxLife: 0.52, dmg: effDmg(pl) * 2.4,
                ownerIdx: pi, evo: true, hit: [],
              });
            }
            S.slashesFired = (S.slashesFired || 0) + 2;
          }
          for (const cg of S.cages) {
            if (cg.hp <= 0 || cg.timer <= 0) continue;
            if (!cg.trappedIds.includes(pl.id) && Math.hypot(pl.x - cg.x, pl.y - cg.y) > cg.r + 42 && !pl.evoDashBreaker) continue;
            if (cg.dashHitAt != null && S.time - cg.dashHitAt > 3.2) cg.dashHits = 0;
            cg.dashHits = (cg.dashHits || 0) + 1;
            cg.dashHitAt = S.time;
            let shatter = false;
            if (pl.evoDashBreaker || (pl.dashLevel || 0) >= 4) {
              shatter = true;
              pl.dashCd *= 0.5;
            } else if ((pl.dashLevel || 0) >= 2) {
              cg.hp -= Math.max(cg.maxHp * 0.55, effDmg(pl) * 3.2);
              if (cg.dashHits >= 2) shatter = true;
              else if (cg.hp > 0) floatText(cg.x, cg.y - 28, '⚡ 破笼 1/2 · 再闪一次直接粉碎!', '#7df9ff', true);
            } else if ((pl.dashLevel || 0) === 1) {
              cg.hp -= Math.max(cg.maxHp * 0.42, effDmg(pl) * 2.5);
            } else {
              cg.hp -= 35;
            }
            if (shatter || cg.hp <= 0) {
              cg.hp = 0; cg.timer = 0;
              S.cagesSurvived = (S.cagesSurvived || 0) + 1;
              if ((pl.dashLevel || 0) > 0 || pl.evoDashBreaker) S.dashCageBreaks = (S.dashCageBreaks || 0) + 1;
              const scR = 160 + ((pl.dashLevel || 0) >= 4 ? 60 : 0);
              for (const eb of S.ebullets) {
                if (eb.life > 0 && (eb.x - cg.x) ** 2 + (eb.y - cg.y) ** 2 <= scR * scR) eb.life = 0;
              }
              pushNova({ x: cg.x, y: cg.y, r: 14, maxR: scR, dmg: effDmg(pl) * 2.2, color: '#7df9ff', src: 'nova', ownerIdx: pi, hit: new Set() });
              pl.shield = Math.min(Math.max(pl.maxShield, pl.shield), pl.shield + 18);
              burst(cg.x, cg.y, '#7df9ff', 38, 320);
              const msg = pl.evoDashBreaker ? '🌀 破枷瞬碎囚笼!!' : ((pl.dashLevel || 0) >= 4 ? '💨 瞬步震碎囚笼!!' : '💨 二连闪破笼!!');
              floatText(cg.x, cg.y - 30, msg, '#7df9ff', true);
              emit('cageBreak', { x: cg.x, y: cg.y, shattered: true, byDash: true });
              checkAchievements();
            }
          }
          emit('dash', { playerId: pl.id }); burst(pl.x, pl.y, ph.color, 16, 200);
        }
        if (inp.shield && pl.aegisCd <= 0 && pl.silenceTimer <= 0) triggerAegis(pl);
        if (inp.ult && pl.ultCd <= 0 && pl.silenceTimer <= 0) triggerUltimate(pl);

        const chillMult = (pl.slowTimer > 0 && !(pl.omniShieldLevel > 0 && pl.shield > 0)) ? 0.76 : 1;
        const curseMult = pl.curseSlowTimer > 0 ? ((pl.omniShieldLevel > 0 && pl.shield > 0) ? 0.84 : 0.65) : 1;
        const effSpeed = pl.speed * feverMult * odSpeed * chillMult * curseMult * (pl.dashCritTimer > 0 ? 1.25 : 1) * (ruleActive('dash_overdrive') ? 1.35 : 1);
        if (pl.dashTime > 0) {
          pl.dashTime -= dt;
          const dashSpdMult = 3.4 + (pl.dashLevel || 0) * 0.30;
          pl.x += pl.dirX * effSpeed * dashSpdMult * dt; pl.y += pl.dirY * effSpeed * dashSpdMult * dt;
          if (S.particles.length < MAX_PARTICLES) S.particles.push({ x: pl.x, y: pl.y, vx: 0, vy: 0, life: 0.3, max: 0.3, color: ph.color, size: 6 });
        } else { pl.x += mx * effSpeed * dt; pl.y += my * effSpeed * dt; }
        clampArena(pl, pl.r + 12);

        if (pl.firewallLevel > 0 && pl.firewallCharges < pl.firewallLevel) {
          const synFw = getBuildSynergies(pl).find(s => s.id === 'syn_aegis');
          pl.firewallCd += dt * (synFw && synFw.tier >= 1 ? 1.35 : 1);
          const fwNeed = Math.max(10, 28 - pl.firewallLevel * 6);
          if (pl.firewallCd >= fwNeed) { pl.firewallCd = 0; pl.firewallCharges++; }
        }
        if (pl.cloneLevel > 0) {
          pl.cloneCd -= dt;
          const maxClones = pl.evoPhantom ? 5 + pl.cloneLevel : 2 + pl.cloneLevel;
          if (pl.cloneCd <= 0 && S.clones.length < Math.min(8, maxClones)) {
            pl.cloneCd = Math.max(3.2, 7.8 - pl.cloneLevel * 1.1);
            const ca = rr(0, Math.PI * 2);
            S.clones.push({ id: S.nextId++, x: pl.x + Math.cos(ca) * 34, y: pl.y + Math.sin(ca) * 34, heroId: pl.heroId, ownerIdx: pi, ttl: 4.8, maxTtl: 4.8, fireCd: 0.2, aim: pl.aim, evo: !!pl.evoPhantom });
            S.clonesSpawned = (S.clonesSpawned || 0) + 1;
            checkAchievements();
          }
        }
        if (pl.plasmaLevel > 0) {
          pl.plasmaCd -= dt * (ruleActive('hyper_gravity') ? 2.0 : 1);
          if (pl.plasmaCd <= 0 && S.plasmaOrbs.length < 6) {
            pl.plasmaCd = Math.max(2.6, 5.8 - pl.plasmaLevel * 0.7);
            const pt = nearestEnemy(560, pl.x, pl.y);
            const pa = pt ? Math.atan2(pt.y - pl.y, pt.x - pl.x) : (pl.aim || 0);
            S.plasmaOrbs.push({
              x: pl.x, y: pl.y, vx: Math.cos(pa) * 145, vy: Math.sin(pa) * 145,
              r: Math.round((22 + pl.plasmaLevel * 3) * (ruleActive('hyper_gravity') ? 1.45 : 1)), life: 5.0, tick: 0.08, ownerIdx: pi, lv: pl.plasmaLevel,
            });
          }
        }
        if (pl.regen > 0 && pl.antiHealTimer <= 0) pl.hp = Math.min(pl.maxHp, pl.hp + pl.regen * dt);
        pl.noHitTime += dt;
        const shBoostMult = (pl.shieldBoostTimer > 0 ? 2.2 : 1) * (ruleActive('glass_crit') ? 0.5 : 1);
        const effMaxSh = Math.round(pl.maxShield * (ruleActive('shield_reflect') ? 2.2 : 1));
        if (effMaxSh > 0 && pl.shield < effMaxSh) {
          if (pl.noHitTime >= 3.2) {
            pl.shield = Math.min(effMaxSh, pl.shield + (8 + effMaxSh * 0.14) * pl.shieldRegenMult * shBoostMult * dt);
          } else if (pl.noHitTime >= 0.75) {
            pl.shield = Math.min(effMaxSh, pl.shield + (1.8 + effMaxSh * 0.032) * pl.shieldRegenMult * shBoostMult * dt);
          }
          if (pl.omniShieldLevel > 0) {
            pl.shield = Math.min(effMaxSh, pl.shield + effMaxSh * 0.04 * pl.omniShieldLevel * shBoostMult * dt);
          }
        }
        const synMcSh = getBuildSynergies(pl).find(s => s.id === 'syn_mecha');
        if (synMcSh && synMcSh.tier >= 2 && pl.shield < effMaxSh) {
          pl.shield = Math.min(effMaxSh, pl.shield + 4 * dt);
        }
        if (pl.shieldNovaLevel > 0) {
          pl.shieldNovaCd -= dt;
          if (pl.shieldNovaCd <= 0) {
            pl.shieldNovaCd = Math.max(2.6, 7.0 - pl.shieldNovaLevel * 0.85);
            const rNova = 155 + pl.shieldNovaLevel * 20;
            compact(S.ebullets, b => (b.x - pl.x) ** 2 + (b.y - pl.y) ** 2 > rNova * rNova);
            pl.shield = Math.min(Math.max(pl.maxShield, pl.shield), pl.shield + 10 + Math.round(pl.maxShield * 0.08));
            pushNova({ x: pl.x, y: pl.y, r: 10, maxR: rNova, dmg: effDmg(pl) * (1.8 + pl.shieldNovaLevel * 0.5) + pl.maxShield * 0.35, pctHp: 0.08, color: '#7dd3fc', src: 'aegis', ownerIdx: pi, hit: new Set() });
            emit('nova', {});
          }
        }
        if (pl.ultEchoCount > 0) {
          pl.ultEchoTimer -= dt;
          if (pl.ultEchoTimer <= 0) {
            pl.ultEchoCount--;
            pl.ultEchoTimer = 1.05;
            const eR = 175 + (pl.ultLevel || 0) * 28 + (pl.evoUlt ? 90 : 0);
            compact(S.ebullets, b => (b.x - pl.x) ** 2 + (b.y - pl.y) ** 2 > eR * eR);
            pushNova({
              x: pl.x, y: pl.y, r: 14, maxR: eR,
              dmg: effDmg(pl) * (2.2 + (pl.ultEchoLevel || 0) * 0.9) * (pl.evoUlt ? 1.7 : 1),
              pctHp: 0.05 + (pl.ultAmpLevel || 0) * 0.03,
              color: HEROES[pl.heroId].color, src: 'ult', ownerIdx: pi, hit: new Set(),
            });
            emit('nova', {});
          }
        }

        // 棱镜护盾激活状态（已平衡：有限反弹次数与适量减伤）
        if (pl.aegisTimer > 0) {
          pl.aegisTimer -= dt;
          const domeR = 54 + (pl.evoAegis ? 14 : 0);
          for (const eb of S.ebullets) {
            if (eb.life <= 0) continue;
            const dx = eb.x - pl.x, dy = eb.y - pl.y, rs = domeR + eb.r;
            if (dx * dx + dy * dy <= rs * rs) {
              eb.life = 0;
              pl.aegisStored += 1;
              S.reflectedCount++;
              spawnReflectedBolt(eb.x, eb.y, eb.vx, eb.vy, pl.evoAegis, pl);
              emit('zap', {});
              if (!pl.evoAegis && --pl.aegisReflectLeft <= 0) { pl.aegisTimer = 0; break; }
            }
          }
          for (const e of S.enemies) {
            if (e.dead) continue;
            const dx = e.x - pl.x, dy = e.y - pl.y, rs = domeR + e.r;
            const d2 = dx * dx + dy * dy;
            if (d2 <= rs * rs) {
              const d = Math.sqrt(d2) || 1, ux = dx / d, uy = dy / d;
              if (!e.boss) { e.kx += ux * 360 * dt; e.ky += uy * 360 * dt; }
              if (e.aegisTick <= 0) {
                e.aegisTick = 0.24;
                pl.aegisStored += 0.3;
                damage(e, effDmg(pl) * (0.7 + pl.aegisLevel * 0.25), ux * 160, uy * 160, false, 'aegis', pl);
              }
            }
          }
          if (pl.aegisTimer <= 0) {
            pl.aegisTimer = 0;
            pushNova({
              x: pl.x, y: pl.y, r: 16,
              maxR: 185 + pl.aegisLevel * 24 + (pl.evoAegis ? 45 : 0),
              dmg: effDmg(pl) * (2.6 + pl.aegisLevel * 0.65 + Math.min(pl.aegisStored, 14) * 0.35) + pl.maxShield * 0.55,
              pctHp: 0.10 + pl.aegisLevel * 0.025,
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
            pushNova({ x: pl.x, y: pl.y, r: 12, maxR: 165, dmg: effDmg(pl) * 2.4, color: '#67e8f9', ownerIdx: pi, hit: new Set() });
            emit('nova', {});
          }
        }

        // 鲸鱼娘：深海思维链风暴（随终极技等级成长）
        if (pl.sanctuaryTimer > 0) {
          const uLv = pl.ultLevel || 0, uAmp = pl.ultAmpLevel || 0;
          const sR = 165 + uLv * 24 + (pl.evoUlt ? 85 : 0);
          pl.sanctuaryTimer = Math.max(0, pl.sanctuaryTimer - dt);
          pl.sanctuaryTick -= dt;
          compact(S.ebullets, b => (b.x - pl.x) ** 2 + (b.y - pl.y) ** 2 > sR * sR);
          if (pl.sanctuaryTick <= 0) {
            pl.sanctuaryTick = 0.28;
            let hits = 0;
            const zD = effDmg(pl) * (0.95 + uLv * 0.35 + uAmp * 0.25) * (pl.evoUlt ? 1.85 : 1);
            for (const e of S.enemies) {
              if (e.dead) continue;
              if ((e.x - pl.x) ** 2 + (e.y - pl.y) ** 2 < (sR + 10) * (sR + 10)) {
                pushBolt({ x1: e.x + rr(-18, 18), y1: e.y - 240, x2: e.x, y2: e.y, life: 0.22, seed: rand(), color: '#38bdf8' });
                damage(e, zD, 0, 0, true, 'ult', pl);
                if (++hits >= 2 + Math.floor(uLv / 2)) break;
              }
            }
            if (hits > 0) emit('zap', {});
          }
        }

        // Claude娘：Artifact 宪法向日葵花海领域（随终极技等级成长）
        if (pl.claudeDomainTimer > 0) {
          const uLv = pl.ultLevel || 0, uAmp = pl.ultAmpLevel || 0;
          const cR = 165 + uLv * 26 + (pl.evoUlt ? 95 : 0);
          pl.claudeDomainTimer = Math.max(0, pl.claudeDomainTimer - dt);
          pl.claudeDomainTick -= dt;
          compact(S.ebullets, b => (b.x - pl.x) ** 2 + (b.y - pl.y) ** 2 > cR * cR);
          if (pl.claudeDomainTick <= 0) {
            pl.claudeDomainTick = 0.42;
            const hpPct = 0.015 + uLv * 0.008 + (pl.evoUlt ? 0.025 : 0);
            const shPct = 0.025 + uLv * 0.012 + (pl.evoUlt ? 0.035 : 0);
            for (const ally of S.players) {
              if (ally.downed) continue;
              if ((ally.x - pl.x) ** 2 + (ally.y - pl.y) ** 2 <= (cR + 20) * (cR + 20)) {
                if (ally.antiHealTimer <= 0) ally.hp = Math.min(ally.maxHp, ally.hp + ally.maxHp * hpPct);
                const shCap = Math.max(ally.maxShield, ally.shield);
                ally.shield = Math.min(shCap, ally.shield + Math.max(2, ally.maxShield * shPct));
              }
            }
            let burns = 0;
            const bD = effDmg(pl) * (0.72 + uLv * 0.28 + uAmp * 0.22) * (pl.evoUlt ? 1.8 : 1);
            for (const e of S.enemies) {
              if (e.dead) continue;
              if ((e.x - pl.x) ** 2 + (e.y - pl.y) ** 2 <= (cR + 15) * (cR + 15)) {
                damage(e, bD, 0, 0, false, 'ult', pl);
                if (++burns >= 10 + uLv * 2) break;
              }
            }
            if (burns > 0) emit('heal', {});
          }
        }
      }

      // 战中随机奇点事件（信号信标 / 黄金算力鱼 / 星陨流星雨）
      const anchor = targetPlayer(0, 0);
      if (!GM.sandbox) {
        S.anomalyTimer -= dt;
        if (S.anomalyTimer <= 0) {
        S.anomalyTimer = 48;
        const kinds = ['beacon', 'goldfish', 'meteor_rain'];
        const kind = kinds[S.anomalyIdx % kinds.length];
        S.anomalyIdx++;
        if (kind === 'beacon') {
          const a = rr(0, Math.PI * 2), d = rr(220, 330);
          const zp = { x: anchor.x + Math.cos(a) * d, y: anchor.y + Math.sin(a) * d };
          clampArena(zp, 130);
          S.zone = { x: zp.x, y: zp.y, r: 95, progress: 0, need: 6.0, ttl: 24 };
          emit('anomaly', { kind, title: '信号信标已部署', desc: '进入信标圈占领 6 秒，夺取超频与空投！' });
        } else if (kind === 'goldfish') {
          const a = rr(0, Math.PI * 2), d = rr(320, 420);
          const gp = { x: anchor.x + Math.cos(a) * d, y: anchor.y + Math.sin(a) * d };
          clampArena(gp, 120);
          spawnEnemy('goldfish', gp.x, gp.y);
          emit('anomaly', { kind, title: '黄金算力鱼出没!', desc: '限时追击，击杀必掉神秘空投与高额 Token!' });
        } else {
          S.meteorRain = { timer: 6.5, tick: 0 };
          emit('anomaly', { kind, title: '算力过载流星雨', desc: '连续全图星陨轰炸支援 6.5 秒！' });
        }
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
          S.credits += 15;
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
          pushStrike({
            x: tx, y: ty, r: 105, timer: 0.44, max: 0.44,
            dmg: effDmg(anchor) * 2.8, color: '#38bdf8', src: 'meteor', ownerIdx: anchor.id - 1, done: false,
          });
        }
        if (S.meteorRain.timer <= 0) S.meteorRain = null;
      }

      // 战场交互设施（⚡超频算力塔 / 🏥纳米修复站 / 🌀相位传送门 / 💣电磁脉冲罐）
      S.structTimer -= dt;
      const spawnOneStruct = (kind, ang, dist) => {
        const sp = { x: anchor.x + Math.cos(ang) * dist, y: anchor.y + Math.sin(ang) * dist };
        clampArena(sp, 120);
        const sx = sp.x, sy = sp.y;
        if (kind === 'pylon') {
          S.structures.push({ id: S.nextId++, kind: 'pylon', x: sx, y: sy, r: 68, progress: 0, need: 2.5, cd: 0, hp: 0, maxHp: 0, pairId: 0, dead: false });
        } else if (kind === 'medbay') {
          S.structures.push({ id: S.nextId++, kind: 'medbay', x: sx, y: sy, r: 62, progress: 0, need: 2.0, cd: 0, hp: 0, maxHp: 0, pairId: 0, dead: false });
        } else if (kind === 'barrel') {
          S.structures.push({ id: S.nextId++, kind: 'barrel', x: sx, y: sy, r: 18, progress: 0, need: 0, cd: 0, hp: 25, maxHp: 25, pairId: 0, dead: false });
        } else {
          const pId = S.nextId++;
          const opp = ang + Math.PI + rr(-0.4, 0.4), d2 = rr(310, 420);
          const tp = { x: anchor.x + Math.cos(opp) * d2, y: anchor.y + Math.sin(opp) * d2 };
          clampArena(tp, 120);
          S.structures.push({ id: S.nextId++, kind: 'portal', x: sx, y: sy, r: 36, progress: 0, need: 0, cd: 0, hp: 0, maxHp: 0, pairId: pId, dead: false });
          S.structures.push({ id: S.nextId++, kind: 'portal', x: tp.x, y: tp.y, r: 36, progress: 0, need: 0, cd: 0, hp: 0, maxHp: 0, pairId: pId, dead: false });
        }
      };
      if (S.structTimer <= 0) {
        S.structTimer = 22;
        if (S.structIdx === 0 && S.structures.length === 0) {
          spawnOneStruct('barrel', rr(0, Math.PI * 2), rr(260, 340));
          spawnOneStruct('pylon', rr(0, Math.PI * 2), rr(340, 430));
          S.structIdx = 2;
        } else if (S.structures.length < 5) {
          const skinds = ['barrel', 'pylon', 'medbay', 'portal'];
          const k = skinds[S.structIdx % skinds.length];
          S.structIdx++;
          spawnOneStruct(k, rr(0, Math.PI * 2), rr(320, 540));
        }
      }
      for (const st of S.structures) {
        if (st.dead) continue;
        if ((st.x - anchor.x) ** 2 + (st.y - anchor.y) ** 2 > 1650 * 1650) { st.dead = true; continue; }
        if (st.kind === 'pylon') {
          if (st.cd > 0) { st.cd = Math.max(0, st.cd - dt); continue; }
          let chargerP = null;
          for (const pl of S.players) {
            if (!pl.downed && Math.hypot(pl.x - st.x, pl.y - st.y) <= st.r) { chargerP = pl; break; }
          }
          if (chargerP) {
            st.progress += dt;
            if (st.progress >= st.need) {
              st.progress = 0; st.cd = 42; S.structuresUsed++;
              compact(S.ebullets, b => (b.x - st.x) ** 2 + (b.y - st.y) ** 2 > 360 * 360);
              pushNova({ x: st.x, y: st.y, r: 16, maxR: 340, dmg: effDmg(chargerP) * 4.5, pctHp: 0.18, color: '#38bdf8', src: 'nova', ownerIdx: chargerP.id - 1, hit: new Set() });
              for (const pl of S.players) {
                if (pl.downed) continue;
                pl.overdrive = Math.max(pl.overdrive, 7.0);
                pl.shield = Math.min(Math.max(pl.maxShield * 1.35, pl.shield), pl.shield + Math.round(pl.maxShield * 0.4));
              }
              burst(st.x, st.y, '#38bdf8', 42, 340);
              floatText(st.x, st.y - 26, '⚡ 超频算力塔过载清场!', '#38bdf8', true);
              emit('structure', { kind: 'pylon', x: st.x, y: st.y });
            }
          } else {
            st.progress = Math.max(0, st.progress - dt * 0.3);
          }
        } else if (st.kind === 'medbay') {
          let inMed = false;
          for (const pl of S.players) {
            if (!pl.downed && Math.hypot(pl.x - st.x, pl.y - st.y) <= st.r) { inMed = true; break; }
          }
          if (inMed) {
            st.progress += dt;
            if (st.progress >= st.need) {
              st.dead = true; S.structuresUsed++;
              for (const pl of S.players) {
                if (pl.downed) continue;
                pl.antiHealTimer = 0; pl.curseSlowTimer = 0; pl.jamTimer = 0; pl.reverseTimer = 0; pl.blindTimer = 0; pl.rootTimer = 0; pl.silenceTimer = 0;
                pl.hp = Math.min(pl.maxHp, pl.hp + pl.maxHp * 0.55);
                pl.shield = Math.max(pl.shield, pl.maxShield);
              }
              burst(st.x, st.y, '#5dff9a', 38, 300);
              floatText(st.x, st.y - 26, '🏥 纳米修复净化!', '#5dff9a', true);
              emit('structure', { kind: 'medbay', x: st.x, y: st.y });
            }
          } else {
            st.progress = Math.max(0, st.progress - dt * 0.25);
          }
        } else if (st.kind === 'portal') {
          const twin = S.structures.find(o => o !== st && !o.dead && o.kind === 'portal' && o.pairId === st.pairId);
          if (!twin) { st.dead = true; continue; }
          for (const pl of S.players) {
            if (pl.downed || pl.warpCd > 0) continue;
            if (Math.hypot(pl.x - st.x, pl.y - st.y) <= st.r) {
              pl.x = twin.x; pl.y = twin.y;
              clampArena(pl, pl.r + 12);
              pl.warpCd = 5.0; pl.iframes = Math.max(pl.iframes, 0.85);
              S.structuresUsed++;
              compact(S.ebullets, b => (b.x - twin.x) ** 2 + (b.y - twin.y) ** 2 > 120 * 120);
              burst(st.x, st.y, '#c084fc', 22, 220);
              burst(twin.x, twin.y, '#7df9ff', 28, 260);
              floatText(twin.x, twin.y - 28, '🌀 相位跃迁!', '#c084fc', true);
              emit('structure', { kind: 'portal', x: twin.x, y: twin.y });
            }
          }
        }
      }
      compact(S.structures, st => !st.dead);

      // 战术悬赏令系统（击杀速刷 / 无伤试炼 / 连击狂潮 / 精英猎杀 / 设施操控）
      if (!S.bounty) {
        S.bountyTimer -= dt;
        if (S.bountyTimer <= 0) {
          S.bountyTimer = dailyMut === 'bounty_rush' ? 20 : 42;
          const bKinds = ['kill_rush', 'untouchable', 'combo_peak', 'elite_hunt', 'struct_ops'];
          const bKind = bKinds[S.bountyIdx % bKinds.length];
          S.bountyIdx++;
          if (bKind === 'kill_rush') {
            const need = 22 + S.stage * 10;
            S.bounty = { kind: bKind, title: '清剿速攻令', desc: `30s 内击杀 ${need} 名敌人`, progress: 0, need, base: S.kills, ttl: 30, maxTtl: 30, rewardText: '+1重抽 · 超频6s · +400分' };
          } else if (bKind === 'untouchable') {
            S.bounty = { kind: bKind, title: '零损演算令', desc: '20s 内生命不受真实伤害', progress: 0, need: 20, base: 0, ttl: 20, maxTtl: 20, rewardText: '满盾 · 盾上限+18 · 空投箱' };
          } else if (bKind === 'combo_peak') {
            S.bounty = { kind: bKind, title: '极速连击令', desc: '25s 内新增 35 连击或达 90 连击', progress: 0, need: 35, base: S.combo, ttl: 25, maxTtl: 25, rewardText: '大招冷却减半 · 12s +35%伤' };
          } else if (bKind === 'elite_hunt') {
            if (!S.enemies.some(e => !e.dead && (e.elite || e.boss))) {
              const ha = rr(0, Math.PI * 2), hd = rr(310, 420);
              spawnEnemy('charger', anchor.x + Math.cos(ha) * hd, anchor.y + Math.sin(ha) * hd, true);
            }
            S.bounty = { kind: bKind, title: '首领悬赏令', desc: '35s 内击破 1 名精英或 Boss', progress: 0, need: 1, base: 0, ttl: 35, maxTtl: 35, rewardText: '空投箱 · +1重抽 · +800分' };
          } else {
            if (!S.structures.some(st => !st.dead && st.kind !== 'portal')) {
              spawnOneStruct(rand() < 0.5 ? 'barrel' : 'pylon', rr(0, Math.PI * 2), rr(230, 320));
            }
            S.bounty = { kind: bKind, title: '战区拓扑令', desc: '32s 内激活或引爆 1 座战场设施', progress: 0, need: 1, base: S.structuresUsed, ttl: 32, maxTtl: 32, rewardText: '回血35% · 满盾 · 全图吸晶' };
          }
          emit('bounty', { status: 'start', kind: S.bounty.kind, title: S.bounty.title, desc: S.bounty.desc });
        }
      } else {
        const bt = S.bounty;
        bt.ttl -= dt;
        if (bt.kind === 'kill_rush') bt.progress = Math.max(0, S.kills - (bt.base || 0));
        else if (bt.kind === 'untouchable') bt.progress = Math.max(0, bt.maxTtl - Math.max(0, bt.ttl));
        else if (bt.kind === 'combo_peak') bt.progress = S.combo >= 90 ? bt.need : Math.max(bt.progress, S.combo - (bt.base || 0));
        else if (bt.kind === 'struct_ops') bt.progress = Math.max(0, S.structuresUsed - (bt.base || 0));

        if (bt.progress >= bt.need) {
          S.bounty = null;
          S.bountiesDone++;
          S.credits += 20;
          if (bt.kind === 'kill_rush') {
            P.rerolls++; S.rerolls = P.rerolls;
            for (const pl of S.players) if (!pl.downed) pl.overdrive = Math.max(pl.overdrive, 6.0);
            S.score += 400;
            for (let k = 0; k < 8; k++) dropGem(anchor.x + rr(-45, 45), anchor.y + rr(-45, 45), 15, 'xp');
          } else if (bt.kind === 'untouchable') {
            for (const pl of S.players) if (!pl.downed) { pl.maxShield += 18; pl.shield = Math.max(pl.shield, pl.maxShield); }
            S.score += 600;
            dropGem(anchor.x + 24, anchor.y, 1, 'chest');
          } else if (bt.kind === 'combo_peak') {
            for (const pl of S.players) if (!pl.downed) pl.ultCd *= 0.5;
            S.bountyDmgBuff = Math.max(S.bountyDmgBuff, 12);
            S.score += 500;
          } else if (bt.kind === 'elite_hunt') {
            P.rerolls++; S.rerolls = P.rerolls;
            S.score += 800;
            dropGem(anchor.x + 24, anchor.y, 1, 'chest');
          } else {
            for (const pl of S.players) if (!pl.downed) {
              pl.hp = Math.min(pl.maxHp, pl.hp + pl.maxHp * 0.35);
              pl.shield = Math.max(pl.shield, pl.maxShield);
            }
            for (const g of S.gems) if (!g.dead && g.kind === 'xp') g.mag = true;
            S.score += 550;
          }
          floatText(anchor.x, anchor.y - 34, `🎯 悬赏完成: ${bt.title}!`, '#ffd166', true);
          emit('bounty', { status: 'done', kind: bt.kind, title: bt.title, rewardText: bt.rewardText });
          checkAchievements();
        } else if (bt.ttl <= 0) {
          S.bounty = null;
          emit('bounty', { status: 'fail', kind: bt.kind, title: bt.title });
        }
      }

      // 赛博黑市补给站 (扩大至 128px 补给域，首次踏入触发 4.5s 清弹保护穹顶，按 [B] 采购专属武装；陨落模式禁学技能不开黑市)
      if (!S.merchant && !GM.fallenGenius) {
        S.merchantTimer -= dt;
        if (S.merchantTimer <= 0) {
          S.merchantTimer = 78;
          const picked = rollMerchantStock();
          const ma = rr(0, Math.PI * 2), md = rr(220, 310);
          const mp0 = { x: anchor.x + Math.cos(ma) * md, y: anchor.y + Math.sin(ma) * md };
          clampArena(mp0, 150);
          S.merchant = { x: mp0.x, y: mp0.y, r: 128, ttl: 45, maxTtl: 45, safeTimer: 0, safeMax: 4.5, safeUsed: false, near: false, items: picked };
          emit('merchant', { title: '赛博黑市补给圈空降 (128px)', desc: '进圈即享 4.5s 保护穹顶，按 [B] 选购黑市专属技能与神装！' });
        }
      } else if (S.merchant) {
        const mer = S.merchant;
        mer.ttl -= dt;
        mer.near = false;
        const mR = mer.r || 128;
        let inSanctuary = false;
        for (const pl of S.players) {
          if (pl.downed) continue;
          const dist = Math.hypot(pl.x - mer.x, pl.y - mer.y);
          if (dist <= mR + 20) mer.near = true;
          if (dist <= mR + 12) inSanctuary = true;
        }
        if (inSanctuary && !mer.safeUsed) {
          mer.safeUsed = true;
          mer.safeTimer = mer.safeMax || 4.5;
          compact(S.ebullets, b => (b.x - mer.x) ** 2 + (b.y - mer.y) ** 2 > (mR + 36) ** 2);
          burst(mer.x, mer.y, '#7df9ff', 28, 260);
          floatText(mer.x, mer.y - 44, '🛡 黑市购物保护 4.5s 展开!', '#7df9ff', true);
          emit('merchantSafe', { x: mer.x, y: mer.y });
        }
        if (mer.safeTimer > 0) {
          mer.safeTimer = Math.max(0, mer.safeTimer - dt);
          compact(S.ebullets, b => (b.x - mer.x) ** 2 + (b.y - mer.y) ** 2 > (mR + 10) ** 2);
          for (const e of S.enemies) {
            if (e.dead || e.boss) continue;
            const dx = e.x - mer.x, dy = e.y - mer.y, limit = mR + (e.r || 16);
            const d2 = dx * dx + dy * dy;
            if (d2 < limit * limit) {
              const dist = Math.sqrt(d2) || 1;
              e.kx += (dx / dist) * 520 * dt;
              e.ky += (dy / dist) * 520 * dt;
            }
          }
          for (const pl of S.players) {
            if (!pl.downed && Math.hypot(pl.x - mer.x, pl.y - mer.y) <= mR + 12) {
              pl.iframes = Math.max(pl.iframes, 0.25);
            }
          }
        }
        if (mer.ttl <= 0 || Math.hypot(mer.x - anchor.x, mer.y - anchor.y) > 1500) S.merchant = null;
      }

      // 战术广播系统（含真实补给与误导/幻觉广播；沙盒模式下关闭）
      if (S.broadcastPing) {
        S.broadcastPing.timer -= dt;
        if (S.broadcastPing.timer <= 0) S.broadcastPing = null;
      }
      if (!GM.sandbox) {
        S.broadcastTimer -= dt;
        if (S.broadcastTimer <= 0) {
        S.broadcastTimer = GM.torment ? rr(15, 22) : rr(34, 44);
        const ba = rr(0, Math.PI * 2), bd = rr(200, 320);
        const bx = anchor.x + Math.cos(ba) * bd, by = anchor.y + Math.sin(ba) * bd;
        const bIdx = S.broadcastIdx++;
        const bPool = GM.torment
          ? ['fake_airdrop', 'fake_safe', 'fake_overdrive', 'fake_boss_dead', 'fake_jackpot', 'reverse_warn', 'real_minefield']
          : ['fake_airdrop', 'real_supply', 'reverse_warn', 'fake_safe', 'real_nuke', 'fake_overdrive', 'fake_boss_dead', 'fake_jackpot', 'real_minefield'];
        const bKind = bPool[(bIdx + ((rand() * 3) | 0)) % bPool.length];
        if (bKind === 'fake_boss_dead') {
          for (let k = 0; k < 2; k++) { const a = rr(0, Math.PI * 2); spawnEnemy('charger', anchor.x + Math.cos(a) * 280, anchor.y + Math.sin(a) * 280, true); }
          dropGem(bx - 16, by, 1, 'reverse_trap', { negative: true, ttl: 30 });
          dropGem(bx + 16, by, 1, 'blackout_trap', { negative: true, ttl: 30 });
          S.broadcastPing = { x: bx, y: by, color: '#e879f9', label: '遗产?', timer: 10, max: 10 };
          emit('broadcast', { fake: true, kind: bKind, title: '🏆 [错觉播报] 系统宣称首领已阵亡，掉落传奇遗产！', desc: '前方仅剩双精英伏兵与神经反转/视野遮蔽陷阱！' });
        } else if (bKind === 'fake_jackpot') {
          dropGem(bx - 18, by, 1, 'mimic', { negative: true, mimic: true, fakeKind: 'chest', ttl: 32 });
          dropGem(bx + 18, by, 1, 'mimic', { negative: true, mimic: true, fakeKind: 'overdrive', ttl: 32 });
          dropGem(bx, by + 20, 1, 'tax_trap', { negative: true, ttl: 30 });
          S.broadcastPing = { x: bx, y: by, color: '#ffd166', label: '大奖?', timer: 10, max: 10 };
          emit('broadcast', { fake: true, kind: bKind, title: '🎰 [欺诈大奖通知] 附近空投了满级直通豪华大宝箱！', desc: '补给已标记（提示：雷达疑似有伪装闪烁噪点！）' });
        } else if (bKind === 'fake_airdrop') {
          dropGem(bx - 20, by, 1, 'mimic', { negative: true, mimic: true, fakeKind: 'chest', ttl: 34 });
          dropGem(bx + 20, by, 1, 'mimic', { negative: true, mimic: true, fakeKind: 'heart', ttl: 34 });
          dropGem(bx, by + 22, 1, 'trap_mine', { negative: true, ttl: 28 });
          S.broadcastPing = { x: bx, y: by, color: '#ffd166', label: '空投?', timer: 10, max: 10 };
          emit('broadcast', { fake: true, kind: bKind, title: '🎁 [紧急空投广播] 附近发现双倍神秘宝箱与回复心！', desc: '补给信标已标记在小地图，快去抢先拾取！（信号存在轻微失真）' });
        } else if (bKind === 'reverse_warn') {
          dropGem(bx - 18, by, 1, 'shield_cell', { ttl: 40 });
          dropGem(bx + 18, by, 1, 'ult_orb', { ttl: 40 });
          dropGem(bx, by - 18, 25, 'heart', { ttl: 40 });
          S.broadcastPing = { x: bx, y: by, color: '#ff4d6d', label: '禁区!', timer: 10, max: 10 };
          emit('broadcast', { fake: true, kind: bKind, title: '⚠ [高危误导告警] 雷达标红区严重辐射，严禁靠近！', desc: '警告：该坐标辐射超标……（等等，传感器读数好像是反的？）' });
        } else if (bKind === 'fake_safe') {
          for (let k = 0; k < 6; k++) {
            const sa = k / 6 * Math.PI * 2;
            spawnEnemy('runner', anchor.x + Math.cos(sa) * 320, anchor.y + Math.sin(sa) * 320);
          }
          for (let k = 0; k < 2; k++) {
            const sa = k * Math.PI + 0.5;
            spawnEnemy('spitter', anchor.x + Math.cos(sa) * 340, anchor.y + Math.sin(sa) * 340);
          }
          emit('broadcast', { fake: true, kind: bKind, title: '📡 [系统维护播报] 敌方火力网过热停机 10 秒！', desc: '全员可放心站桩输出——[信号已被敌方劫持!]' });
        } else if (bKind === 'fake_overdrive') {
          dropGem(bx - 16, by, 1, 'mimic', { negative: true, mimic: true, fakeKind: 'overdrive', ttl: 34 });
          dropGem(bx + 16, by, 1, 'mimic', { negative: true, mimic: true, fakeKind: 'shield_cell', ttl: 34 });
          S.broadcastPing = { x: bx, y: by, color: '#38bdf8', label: '超频?', timer: 10, max: 10 };
          emit('broadcast', { fake: true, kind: bKind, title: '⚡ [后勤播报] 超频核心与充能电池已空投就位！', desc: '小地图已高亮补给位置，拾取后火力翻倍！' });
        } else if (bKind === 'real_supply') {
          dropGem(bx - 18, by, 1, 'shield_cell', { ttl: 40 });
          dropGem(bx + 18, by, 1, 'freeze_orb', { ttl: 40 });
          S.broadcastPing = { x: bx, y: by, color: '#38bdf8', label: '补给', timer: 10, max: 10 };
          emit('broadcast', { fake: false, kind: bKind, title: '📦 [战术补给] 充能电池与冰霜核心已空投！', desc: '已标记在小地图，拾取可大幅回盾并冻结周遭敌群！' });
        } else if (bKind === 'real_nuke') {
          dropGem(bx - 16, by, 1, 'nuke_orb', { ttl: 40 });
          dropGem(bx + 16, by, 1, 'ult_orb', { ttl: 40 });
          S.broadcastPing = { x: bx, y: by, color: '#fde047', label: '清屏弹', timer: 10, max: 10 };
          emit('broadcast', { fake: false, kind: bKind, title: '☢ [高能支援] 轨道清屏弹与奇点充能核已投放！', desc: '小地图金色标记处可拾取强力战术核弹！' });
        } else {
          dropGem(bx - 24, by, 1, 'trap_mine', { negative: true, ttl: 32 });
          dropGem(bx + 24, by, 1, 'curse_slow', { negative: true, ttl: 32 });
          dropGem(bx, by + 24, 1, 'jam_trap', { negative: true, ttl: 32 });
          S.broadcastPing = { x: bx, y: by, color: '#ef4444', label: '雷区', timer: 10, max: 10 };
          emit('broadcast', { fake: false, kind: bKind, title: '☠ [侦察告警] 前方检测到剧毒地雷与武器干扰器！', desc: '红色骷髅与紫色锁链均为负面陷阱，请看清小地图绕行！' });
        }
        }
      }

      // 生成敌人（开局零延迟伏击波；沙盒模式禁用自动刷怪与定时首领）
      if (!GM.sandbox) {
        if (!S.openingSpawned && S.time >= 0.2) {
          S.openingSpawned = true;
          if (S.enemies.length === 0) {
            if (DIFF.bossMobs) {
              for (let k = 0; k < 8; k++) {
                const oa = k / 8 * Math.PI * 2;
                spawnEnemy(k % 3 === 0 ? 'charger' : (k % 2 === 0 ? 'spitter' : 'grunt'), anchor.x + Math.cos(oa) * 290, anchor.y + Math.sin(oa) * 290, k === 0);
              }
            } else if (difficulty === 'abyss') {
              for (let k = 0; k < 14; k++) {
                const oa = k / 14 * Math.PI * 2;
                spawnEnemy(k % 4 === 0 ? 'charger' : 'runner', anchor.x + Math.cos(oa) * 280, anchor.y + Math.sin(oa) * 280, k < 2);
              }
            } else if (difficulty === 'hard') {
              for (let k = 0; k < 11; k++) {
                const oa = k / 11 * Math.PI * 2;
                spawnEnemy(k % 4 === 0 ? 'charger' : 'grunt', anchor.x + Math.cos(oa) * 275, anchor.y + Math.sin(oa) * 275, k === 0);
              }
            } else if (difficulty === 'standard') {
              for (let k = 0; k < 8; k++) {
                const oa = k / 8 * Math.PI * 2;
                spawnEnemy(k === 0 ? 'charger' : (k % 2 === 0 ? 'runner' : 'grunt'), anchor.x + Math.cos(oa) * 270, anchor.y + Math.sin(oa) * 270);
              }
            } else {
              for (let k = 0; k < 5; k++) {
                const oa = k / 5 * Math.PI * 2;
                spawnEnemy(k % 2 === 0 ? 'runner' : 'grunt', anchor.x + Math.cos(oa) * 265, anchor.y + Math.sin(oa) * 265);
              }
            }
          }
        }
        const bossOn = isBossActive();
        const capNow = effSpawnCap();
        const fallenWaveMult = GM.fallenGenius ? (0.28 + 1.05 * fallenLvRatio(S.level)) : 1;
        const rate = Math.min(1.45 + S.time * 0.044, 17.5) * DIFF.spawnMult * GM.spawnMult * fallenWaveMult * (ruleActive('hyper_gravity') ? 1.55 : (ruleActive('boss_duel') ? 0.50 : 1)) * coopSpawnMult * (bossOn ? 0.24 : 1) * (S.relicId === 'relic_greed_ledger' ? 1.20 : 1) * (dailyMut === 'turbo_horde' ? 1.30 : 1);
        S.spawnAcc = Math.min(S.spawnAcc + rate * dt, 6);
        while (S.spawnAcc >= 1) {
          S.spawnAcc -= 1;
          if (S.enemies.length + spawnQueue.length < capNow) { const [x, y] = ringPos(); spawnEnemy(pickType(), x, y); }
        }
        if (!bossOn) {
          S.swarmTimer -= dt;
          if (S.swarmTimer <= 0) {
            S.swarmTimer = S.time > 240 ? 44 : 52;
            const n = Math.min(DIFF.bossMobs ? 18 : 40, 14 + Math.floor(S.time / 36) * 3), base = rr(0, 6.28);
            const sr = effSpawnR();
            for (let i = 0; i < n && S.enemies.length + spawnQueue.length < capNow; i++) {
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
            for (let i = 0; i < eliteCount && S.enemies.length + spawnQueue.length < effEnemyCap(); i++) {
              const [x, y] = ringPos(40);
              spawnEnemy(etypes[(rand() * etypes.length) | 0], x, y, true);
            }
            emit('elite', {});
          }
        }
        S.bossTimer -= dt;
        if (S.bossTimer <= 0 && !S.boss && !GM.campaign) {
          S.bossTimer = dailyMut === 'boss_gauntlet' ? Math.max(25, GM.bossInterval * 0.65) : GM.bossInterval;
          cullForBoss();
          const [x, y] = ringPos(0);
          S.boss = spawnEnemy('boss', x, y); S.bossCount++;
          emit('boss', { variant: S.boss.bossVariant });
        }
        if (GM.campaign && !S.stageBossSpawned && (S.stageKills || 0) >= (S.stageGoalKills || 18) && !S.boss) {
          cullForBoss();
          const [x, y] = ringPos(0);
          S.boss = spawnEnemy('boss', x, y); S.bossCount++;
          S.stageBossSpawned = true;
          emit('boss', { variant: S.boss.bossVariant, campaignStage: S.campaignStage });
        }
        if (GM.rollercoaster && S.phase === 'play') {
          S.fateTimer -= dt;
          if (S.fateTimer <= 3.0 && S.fateTimer > 0 && !S.fateWarned) {
            S.fateWarned = true;
            emit('fateWarn', { sec: 3 });
          }
          if (S.fateTimer <= 0) {
            S.fateTimer = rr(22, 32);
            S.fateWarned = false;
            triggerFateTwist();
          }
        }
        if (ruleActive('chain_overload')) {
          S.campaignStrikesCd = (S.campaignStrikesCd || 0) - dt;
          if (S.campaignStrikesCd <= 0) {
            S.campaignStrikesCd = 2.2;
            const stE = nearestEnemy(520, anchor.x, anchor.y);
            if (stE) {
              pushStrike({ x: stE.x, y: stE.y, r: 118, timer: 0.35, max: 0.35, dmg: effDmg(anchor) * 2.6, color: '#7df9ff', src: 'chain', ownerIdx: 0, done: false });
            }
          }
        }
      }
      if (spawnQueue.length) { for (const e of spawnQueue) S.enemies.push(e); spawnQueue.length = 0; }

      if (S.mobCageCd > 0) S.mobCageCd = Math.max(0, S.mobCageCd - dt);
      // 赛博量子囚笼（warmup 蓄力后囚禁范围内玩家，玩家弹幕/新星可击破或熬过持续时间）
      for (const cg of S.cages) {
        if (cg.hp <= 0 || cg.timer <= 0) continue;
        if (cg.warmup > 0) {
          cg.warmup = Math.max(0, cg.warmup - dt);
          if (cg.warmup <= 0) {
            for (const pl of S.players) {
              if (!pl.downed && Math.hypot(pl.x - cg.x, pl.y - cg.y) <= cg.r + 24) cg.trappedIds.push(pl.id);
            }
          }
        } else {
          cg.timer -= dt;
          for (const pl of S.players) {
            if (pl.downed || !cg.trappedIds.includes(pl.id)) continue;
            const dx = pl.x - cg.x, dy = pl.y - cg.y, d = Math.hypot(dx, dy) || 1;
            const lim = Math.max(24, cg.r - pl.r - 2);
            if (d > lim) { pl.x = cg.x + dx / d * lim; pl.y = cg.y + dy / d * lim; }
            clampArena(pl, pl.r + 12);
          }
          if (cg.timer <= 0) {
            if (S.players.some(p => !p.downed)) S.cagesSurvived = (S.cagesSurvived || 0) + 1;
            emit('cageBreak', { x: cg.x, y: cg.y, shattered: false });
          }
        }
      }
      compact(S.cages, cg => cg.hp > 0 && cg.timer > 0);

      // 敌人 AI + 阶段觉醒词缀技能
      const eProjSpd = 1 + Math.min(0.45, (S.stage - 1) * 0.09);
      const latePierce = S.stage >= 5 ? 0.25 : (S.stage >= 4 ? 0.14 : 0);
      for (const e of S.enemies) {
        if (e.dead) continue;
        e.flash -= dt; e.orbCd -= dt; e.aegisTick -= dt; e.aegisHitCd -= dt;
        if (e.reflectTimer > 0) e.reflectTimer = Math.max(0, e.reflectTimer - dt);
        if (e._refShotCd > 0) e._refShotCd = Math.max(0, e._refShotCd - dt);
        if (e.frostTimer > 0) e.frostTimer = Math.max(0, e.frostTimer - dt);
        if (e.poisonTimer > 0) {
          e.poisonTimer -= dt;
          e.poisonTick -= dt;
          if (e.poisonTick <= 0) {
            e.poisonTick = 0.40;
            const pOwn = S.players[e.poisonOwner || 0] || P;
            damage(e, (e.poisonDmg || effDmg(pOwn) * 0.35) * 0.45, 0, 0, false, 'poison', pOwn);
            if (e.dead) continue;
          }
        }
        e.rot += dt * (e.boss ? 0.8 : 2);
        let tgtP = S.coop ? targetPlayer(e.x, e.y) : P;
        if (!e.dummy && S.clones.length > 0) {
          let bestCl = null, clD2 = 280 * 280;
          for (const cl of S.clones) {
            const c2 = (cl.x - e.x) ** 2 + (cl.y - e.y) ** 2;
            if (c2 < clD2) { clD2 = c2; bestCl = cl; }
          }
          if (bestCl) tgtP = bestCl;
        }
        const dx = tgtP.x - e.x, dy = tgtP.y - e.y, d = Math.hypot(dx, dy) || 1;
        const ux = dx / d, uy = dy / d;
        let slow = (tgtP.sanctuaryTimer > 0 && d < 230) ? 0.55 : 1;
        if (tgtP.evoAegis && d < 135) slow *= 0.7;
        if (e.frostTimer > 0) slow *= 0.70;
        let skillSpd = 1;
        if (e.skills && e.skills.length) {
          if (e.skills.includes('vamp_link') && e.hp < e.maxHp) {
            e.hp = Math.min(e.maxHp, e.hp + e.maxHp * (e.boss ? 0.012 : 0.035) * dt);
          }
          if (e.skills.includes('berserk_e') && e.hp < e.maxHp * 0.5) {
            e.enraged = true;
            skillSpd *= 1.38;
          }
          if (e.skills.includes('frost_aura') && d < 145) {
            tgtP.slowTimer = Math.max(tgtP.slowTimer || 0, 0.35);
          }
          if (e.skills.includes('reflector')) {
            e.reflectCd = (e.reflectCd != null ? e.reflectCd : 6) - dt;
            if (e.reflectCd <= 0 && e.reflectTimer <= 0) { e.reflectTimer = 2.2; e.reflectCd = 7.5; }
            for (const g of S.gems) {
              if (g.dead || g.negative || g.mimic || g.kind !== 'xp') continue;
              const gx = e.x - g.x, gy = e.y - g.y, gd2 = gx * gx + gy * gy;
              if (gd2 < (e.r + 14) * (e.r + 14)) {
                g.dead = true;
                e.hp = Math.min(e.maxHp, e.hp + e.maxHp * 0.05);
              } else if (gd2 < 210 * 210 && gd2 > 1) {
                const gd = Math.sqrt(gd2);
                g.x += gx / gd * 165 * dt; g.y += gy / gd * 165 * dt;
              }
            }
          }
          e.skillCd -= dt;
          if (e.skillCd <= 0) {
            if (e.skills.includes('blink') && d > 230 && d < 580) {
              const ba = rr(0, Math.PI * 2);
              e.x = tgtP.x + Math.cos(ba) * 185; e.y = tgtP.y + Math.sin(ba) * 185;
              clampArena(e, e.r + 24);
              burst(e.x, e.y, '#c084fc', 8, 160);
              e.skillCd = 5.5;
            } else if (e.skills.includes('jailer') && d < 460) {
              const activeMobCages = S.cages.filter(cg => !cg.fromBoss && cg.hp > 0 && cg.timer > 0).length;
              if (e.boss) {
                spawnCage(tgtP.x, tgtP.y, 106, 4.4, Math.round(e.maxHp * 0.14 + 180), '#c084fc', true);
                floatText(tgtP.x, tgtP.y - 34, '⛓ Boss 量子囚笼封锁!', '#e879f9', true);
              } else if (e.elite && activeMobCages === 0 && (S.mobCageCd || 0) <= 0 && S.cages.length < 2) {
                spawnCage(tgtP.x, tgtP.y, 106, 2.6, Math.round(e.maxHp * 0.14 + 180), '#c084fc', false);
                S.mobCageCd = 12.0;
                floatText(tgtP.x, tgtP.y - 34, '⛓ 量子囚笼封锁!', '#e879f9', true);
              } else {
                const a = Math.atan2(dy, dx);
                pushEBullet({ x: e.x, y: e.y, vx: Math.cos(a) * 290 * eProjSpd, vy: Math.sin(a) * 290 * eProjSpd, r: 7.5, life: 3.8, dmg: 13 * dmgScale(), snare: e.boss ? 0.6 : 0.4, color: '#c084fc', pierceShield: latePierce });
              }
              e.skillCd = e.boss ? 9.5 : (e.elite ? 15.0 : 16.5);
            } else if (e.skills.includes('stripper') && d < 480) {
              const a = Math.atan2(dy, dx);
              pushEBullet({ x: e.x, y: e.y, vx: Math.cos(a) * 225 * eProjSpd, vy: Math.sin(a) * 225 * eProjSpd, r: 9, life: 4.4, dmg: 14 * dmgScale(), stripSkill: e.boss ? 'full' : 'one', silence: 2.8, color: '#f0abfc', pierceShield: latePierce }, true);
              e.skillCd = 6.4;
            } else if (e.skills.includes('barrage') && d < 520) {
              const baseA = Math.atan2(dy, dx);
              const nB = e.elite ? 8 : 5;
              for (let k = 0; k < nB; k++) {
                const a = baseA + (k - (nB - 1) / 2) * 0.24;
                pushEBullet({ x: e.x, y: e.y, vx: Math.cos(a) * 240 * eProjSpd, vy: Math.sin(a) * 240 * eProjSpd, r: 5.5, life: 4.5, dmg: 12 * dmgScale(), pierceShield: latePierce });
              }
              e.skillCd = 4.6;
            } else {
              e.skillCd = 2.0;
            }
          }
        }
        let vx = ux * e.speed * slow * skillSpd, vy = uy * e.speed * slow * skillSpd;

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
            pushEBullet({ x: e.x, y: e.y, vx: ux * 280, vy: uy * 280, r: 6, life: 5, dmg: 12 * dmgScale() });
            emit('spit', {});
          }
        }
        if (e.sniper) {
          if (e.aimWarmup > 0) {
            e.aimWarmup -= dt;
            vx = 0; vy = 0;
            if (e.aimWarmup <= 0) {
              pushEBullet({ x: e.x, y: e.y, vx: Math.cos(e.aimAngle) * 540, vy: Math.sin(e.aimAngle) * 540, r: 6.5, life: 4, dmg: 18 * dmgScale() }, true);
              emit('spit', {});
            }
          } else {
            if (d < 270) { vx = -ux * e.speed * slow; vy = -uy * e.speed * slow; }
            else if (d < 410) { vx = -uy * e.speed * 0.55 * slow; vy = ux * e.speed * 0.55 * slow; }
            e.cd -= dt;
            if (e.cd <= 0 && d < 580) {
              e.cd = rr(3.0, 4.0);
              e.aimWarmup = 1.05;
              e.aimAngle = Math.atan2(dy, dx);
            }
          }
        }
        if (e.healer) {
          if (d < 200) { vx = -ux * e.speed * slow; vy = -uy * e.speed * slow; }
          else if (d < 300) { vx = -uy * e.speed * 0.75 * slow; vy = ux * e.speed * 0.75 * slow; }
          e.healCd -= dt;
          if (e.healCd <= 0) {
            e.healCd = 3.2;
            for (const al of S.enemies) {
              if (!al.dead && (al.x - e.x) ** 2 + (al.y - e.y) ** 2 <= 185 * 185) {
                al.hp = Math.min(al.maxHp, al.hp + al.maxHp * 0.12);
                if (al.maxShieldHp > 0) al.shieldHp = Math.min(al.maxShieldHp, al.shieldHp + 15);
              }
            }
            pushNova({ x: e.x, y: e.y, r: 10, maxR: 185, dmg: 0, color: '#34d399', hit: new Set() });
          }
        }
        if (e.leech) {
          const lat = Math.sin(S.time * 4.2 + e.id) * 0.65;
          vx = (ux - uy * lat) * e.speed * slow * skillSpd;
          vy = (uy + ux * lat) * e.speed * slow * skillSpd;
          e.leechCd = Math.max(0, (e.leechCd || 0) - dt);
          if (d < 48 && e.leechCd <= 0) {
            e.leechCd = 1.5;
            if (tgtP.shield > 0) tgtP.shield = Math.max(0, tgtP.shield - Math.max(8, Math.round(tgtP.maxShield * 0.12)));
            tgtP.slowTimer = Math.max(tgtP.slowTimer || 0, 1.1);
            burst(tgtP.x, tgtP.y, '#818cf8', 6, 120);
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
        if (e.miniBoss && !e.boss) {
          e.miniCd -= dt;
          if (e.miniCd <= 0 && d < 480) {
            e.miniCd = rr(4.4, 6.8);
            if (S.ebullets.length < MAX_EBULLETS - 24) {
              const ringN = S.enemies.length > 26 ? 4 : (e.elite ? 8 : 6);
              const bA = Math.atan2(dy, dx);
              for (let k = 0; k < ringN; k++) {
                const a = bA + k / ringN * Math.PI * 2;
                pushEBullet({ x: e.x, y: e.y, vx: Math.cos(a) * 225, vy: Math.sin(a) * 225, r: 5.5, life: 4.5, dmg: 12 * dmgScale() });
              }
            }
            if (!e.charger && !e.ranged) {
              e.kx += ux * 260; e.ky += uy * 260;
            }
          }
        }
        if (e.boss) {
          const enraged = e.hp < e.maxHp * 0.5;
          if (e.megaBoss) {
            for (const pl of S.players) {
              if (!pl.downed && (pl.x - e.x) ** 2 + (pl.y - e.y) ** 2 <= 260 * 260) {
                pl.antiHealTimer = Math.max(pl.antiHealTimer || 0, 0.45);
              }
            }
          }
          if (e.hpLockTimer > 0) {
            e.hpLockTimer = Math.max(0, e.hpLockTimer - dt);
            e.lockShotCd -= dt;
            if (e.lockShotCd <= 0) {
              e.lockShotCd = 0.45;
              const off = S.time * 2.4;
              for (let i = 0; i < 12; i++) {
                const a = off + i / 12 * Math.PI * 2;
                pushEBullet({ x: e.x, y: e.y, vx: Math.cos(a) * 265, vy: Math.sin(a) * 265, r: 6.5, life: 5, dmg: 14 * dmgScale() }, true);
              }
              emit('bossAttack', {});
            }
          }
          if (e.gravityWellTimer > 0) {
            e.gravityWellTimer = Math.max(0, e.gravityWellTimer - dt);
            for (const pl of S.players) {
              if (pl.downed) continue;
              const pd = Math.hypot(e.x - pl.x, e.y - pl.y);
              if (pd > e.r + pl.r + 12 && pd < 400) {
                const pullSpd = pl.dashTime > 0 ? 75 : 148;
                pl.x += (e.x - pl.x) / pd * pullSpd * dt;
                pl.y += (e.y - pl.y) / pd * pullSpd * dt;
                clampArena(pl, pl.r + 12);
              }
            }
          }
          if (e.blinkWarn > 0) {
            e.blinkWarn -= dt;
            vx = 0; vy = 0;
            if (e.blinkWarn <= 0) {
              const ba = Math.atan2(e.blinkTy - e.y, e.blinkTx - e.x);
              e.charge = 0.45;
              e.cvx = Math.cos(ba) * 580; e.cvy = Math.sin(ba) * 580;
              emit('bossCharge', {});
            }
          } else {
            e.nastyCd -= dt;
            const npNow = nastyProb();
            if (e.nastyCd <= 0 && (GM.torment || (npNow > 0 && rand() < npNow))) {
              const baseCd = GM.torment ? 4.4 : 6.8;
              e.nastyCd = Math.max(2.6, baseCd * Math.pow(0.86, Math.max(0, S.stage - 1)));
              const pickN = (rand() * 6) | 0;
              if (pickN === 0) {
                const ba = tgtP.moving ? Math.atan2(tgtP.dirY, tgtP.dirX) + Math.PI : rr(0, Math.PI * 2);
                e.x = tgtP.x + Math.cos(ba) * 195; e.y = tgtP.y + Math.sin(ba) * 195;
                clampArena(e, e.r + 30);
                e.blinkWarn = 0.38; e.blinkTx = tgtP.x; e.blinkTy = tgtP.y;
                burst(e.x, e.y, '#ff006e', 26, 280);
                floatText(e.x, e.y - 54, '⚡ 瞬移秒杀冲刺!', '#ff006e', true);
              } else if (pickN === 1) {
                e.gravityWellTimer = 2.4;
                floatText(e.x, e.y - 54, '🌀 深渊引力黑洞!', '#c084fc', true);
              } else if (pickN === 2) {
                if (!tryFirewallBlock(tgtP, '禁疗诅咒')) {
                  tgtP.antiHealTimer = Math.max(tgtP.antiHealTimer || 0, 5.0);
                }
                for (let k = 0; k < 5 && S.hazards.length < 40; k++) {
                  const ha = k / 5 * Math.PI * 2;
                  pushHazard({ x: tgtP.x + Math.cos(ha) * 105, y: tgtP.y + Math.sin(ha) * 105, r: 64, timer: 0.72, max: 0.72, dmg: 15 * dmgScale(), color: '#ff0040' });
                }
                floatText(tgtP.x, tgtP.y - 36, '🚫 禁疗诅咒 + 封锁雷环!', '#ff4d6d', true);
              } else if (pickN === 3) {
                if (rand() < 0.65) {
                  spawnCage(tgtP.x, tgtP.y, 112, 4.4, Math.round(e.maxHp * 0.08 + 260), '#ff006e', true);
                  floatText(tgtP.x, tgtP.y - 42, '⛓ Boss 量子死牢 · 击破或破围!', '#ff006e', true);
                } else {
                  floatText(tgtP.x, tgtP.y - 42, '⚡ 虚空雷环封锁!', '#ff006e', true);
                }
                const nHz = S.cages.length ? 3 : 4;
                for (let k = 0; k < nHz && S.hazards.length < 40; k++) {
                  const ha = k / nHz * Math.PI * 2 + rr(-0.2, 0.2);
                  pushHazard({ x: tgtP.x + Math.cos(ha) * 58, y: tgtP.y + Math.sin(ha) * 58, r: 44, timer: 0.95, max: 0.95, dmg: 14 * dmgScale(), color: '#e879f9' });
                }
              } else if (pickN === 4) {
                const ba = Math.atan2(tgtP.y - e.y, tgtP.x - e.x);
                for (let k = -1; k <= 1; k++) {
                  const a = ba + k * 0.24;
                  pushEBullet({ x: e.x, y: e.y, vx: Math.cos(a) * 245 * eProjSpd, vy: Math.sin(a) * 245 * eProjSpd, r: 10.5, life: 4.8, dmg: 16 * dmgScale(), stripSkill: 'full', silence: 3.6, color: '#f0abfc', pierceShield: Math.max(0.25, latePierce) }, true);
                }
                floatText(e.x, e.y - 54, '💀 协议剥夺裁决 · 躲开紫球!', '#f0abfc', true);
              } else {
                e.reflectTimer = 2.6;
                if (S.xp > 0) S.xp = Math.max(0, S.xp * 0.9);
                for (const g of S.gems) {
                  if (!g.dead && !g.negative && !g.mimic && g.kind === 'xp' && (g.x - e.x) ** 2 + (g.y - e.y) ** 2 < 260 * 260) {
                    g.dead = true;
                    e.hp = Math.min(e.maxHp, e.hp + e.maxHp * 0.015);
                  }
                }
                floatText(e.x, e.y - 54, '🪞 镜像反伤 + 经验虹吸!', '#fde047', true);
              }
            }
          }
          if (e.bossVariant === 4) {
            e.cd -= dt;
            if (e.cd <= 0) {
              e.attackN++; e.cd = enraged ? 1.55 : 2.15;
              const baseA = Math.atan2(tgtP.y - e.y, tgtP.x - e.x);
              if (e.attackN % 2 === 1) {
                const n = 24;
                for (let i = 0; i < n; i++) {
                  const a = i / n * Math.PI * 2;
                  const diff = Math.abs(Math.atan2(Math.sin(a - baseA), Math.cos(a - baseA)));
                  if (diff < 0.48) continue;
                  pushEBullet({ x: e.x, y: e.y, vx: Math.cos(a) * 235, vy: Math.sin(a) * 235, r: 6.5, life: 5.5, dmg: 15 * dmgScale() }, true);
                }
              } else {
                for (let k = 0; k < 4; k++) {
                  const a = baseA + k * Math.PI * 0.5;
                  pushEBullet({ x: e.x, y: e.y, vx: Math.cos(a) * 480, vy: Math.sin(a) * 480, r: 7, life: 4, dmg: 17 * dmgScale() }, true);
                }
              }
              emit('bossAttack', {});
            }
          } else if (e.bossVariant === 2 || e.bossVariant === 3) {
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
                  const fan = (e.bossVariant === 3 ? 13 : (enraged ? 11 : 7));
                  for (let i = 0; i < fan; i++) {
                    const a = baseA + (i - (fan - 1) / 2) * 0.16;
                    pushEBullet({ x: e.x, y: e.y, vx: Math.cos(a) * 265, vy: Math.sin(a) * 265, r: 7, life: 5, dmg: 15 * dmgScale() }, true);
                  }
                  if (e.bossVariant === 3) {
                    for (let i = 0; i < 8; i++) {
                      const a = i / 8 * Math.PI * 2 + e.attackN * 0.4;
                      pushEBullet({ x: e.x, y: e.y, vx: Math.cos(a) * 220, vy: Math.sin(a) * 220, r: 6.5, life: 5, dmg: 14 * dmgScale() }, true);
                    }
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
                  pushEBullet({ x: e.x, y: e.y, vx: Math.cos(a) * 230, vy: Math.sin(a) * 230, r: 7, life: 6, dmg: 14 * dmgScale() }, true);
                }
                if (enraged && S.enemies.length + spawnQueue.length < effSpawnCap()) {
                  for (let i = 0; i < 2; i++) spawnEnemy('mini', e.x + rr(-30, 30), e.y + rr(-30, 30));
                }
                emit('bossAttack', {});
              }
            }
            if (e.charge > 0) { e.charge -= dt; vx = e.cvx; vy = e.cvy; }
          }
        }

        if (!Number.isFinite(e.kx)) e.kx = 0;
        if (!Number.isFinite(e.ky)) e.ky = 0;
        e.x += vx * relicSpdMult * enemyDt + e.kx * dt; e.y += vy * relicSpdMult * enemyDt + e.ky * dt;
        const kd = Math.exp(-dt * 8); e.kx *= kd; e.ky *= kd;
        clampArena(e, e.r + 20);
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
          if (pdx * pdx + pdy * pdy < pr * pr) {
            const hadIfr = pl.iframes > 0;
            const contactPierce = e.megaBoss ? 0.28 : (S.stage >= 5 ? 0.22 : (S.stage >= 4 ? 0.12 : 0));
            hurtPlayer(pl, e.dmg * (e.enraged ? 1.3 : 1), contactPierce);
            if (e.boss && !hadIfr && (GM.torment || e.megaBoss || nastyProb() > 0.3)) {
              e.hp = Math.min(e.maxHp, e.hp + Math.round(e.maxHp * (e.megaBoss ? 0.06 : 0.03)));
              floatText(e.x, e.y - 46, '😈 汲取回血!', '#ff4d6d', false);
            }
          }
        }
      }

      // 每位存活玩家的自动射击 / 浮游僚机 / 光刃 / 圣盾护板 / 脉冲新星 / 算力星陨
      for (let pi = 0; pi < S.players.length; pi++) {
        const pl = S.players[pi];
        if (pl.downed) continue;
        const ph = HEROES[pl.heroId];
        const baseDmg = effDmg(pl);
        const odRate = pl.overdrive > 0 ? 1.45 : 1;
        const bzkMiss = Math.max(0, 1 - (pl.hp + pl.shield) / Math.max(1, pl.maxHp + pl.maxShield));
        const bzkRate = pl.berserkLevel > 0 ? (1 + bzkMiss * (0.25 + pl.berserkLevel * 0.1)) : 1;
        const jamRateMult = pl.jamTimer > 0 ? 0.55 : 1;
        const dashRateMult = pl.dashBuff > 0 ? (pl.heroPerk === 'gemini_flash' ? 1.65 : 1.35) : 1;
        const bladeRateMult = ruleActive('blade_storm') ? 0.75 : 1;
        pl.chronoBuffTimer = Math.max(0, (pl.chronoBuffTimer || 0) - dt);
        pl.obsidianCd = Math.max(0, (pl.obsidianCd || 0) - dt);
        if ((pl.orbitalSatLevel || 0) > 0) {
          pl.orbitalSatCd -= dt;
          if (pl.orbitalSatCd <= 0) {
            pl.orbitalSatCd = Math.max(2.0, 4.2 - (pl.orbitalSatLevel - 1) * 0.65);
            let bestTgt = null, bestHp = -1;
            for (const e of S.enemies) {
              if (e.dead) continue;
              if ((e.x - pl.x) ** 2 + (e.y - pl.y) ** 2 <= 720 * 720 && e.hp > bestHp) { bestHp = e.hp; bestTgt = e; }
            }
            if (!bestTgt) bestTgt = nearestEnemy(720, pl.x, pl.y);
            if (bestTgt) {
              const satDmg = baseDmg * (4.2 + (pl.orbitalSatLevel - 1) * 1.4) + Math.min(bestTgt.boss ? 650 : bestTgt.maxHp * 0.08, bestTgt.maxHp * 0.08);
              pushStrike({ x: bestTgt.x, y: bestTgt.y, r: 135, timer: 0.32, max: 0.32, dmg: satDmg, color: '#ffd166', src: 'ult', ownerIdx: pi, done: false });
              compact(S.ebullets, eb => (eb.x - bestTgt.x) ** 2 + (eb.y - bestTgt.y) ** 2 > 120 * 120);
            }
          }
        }
        if ((pl.chronoFieldLevel || 0) > 0) {
          pl.chronoFieldCd -= dt;
          if (pl.chronoFieldCd <= 0) {
            pl.chronoFieldCd = Math.max(6.5, 11.0 - (pl.chronoFieldLevel - 1) * 1.5);
            S.timeSlowTimer = Math.max(S.timeSlowTimer || 0, 3.2);
            pl.chronoBuffTimer = 3.2;
            floatText(pl.x, pl.y - 36, '⏳ 时空折跃场展开!', '#7df9ff', true);
          }
        }
        const chronoRateMult = pl.chronoBuffTimer > 0 ? 1.30 : 1;
        const rateMult = dashRateMult * feverMult * rankRateMult * odRate * bzkRate * jamRateMult * bladeRateMult * chronoRateMult;

        // 自动射击（支持智械代打禁射与剑气领域降程）
        pl.fireCd -= dt * rateMult;
        const aimRange = 680 * (pl.fovMult || 1) * (ruleActive('blade_storm') ? 0.55 : 1);
        const target = nearestEnemy(aimRange, pl.x, pl.y);
        if (target) pl.aim = Math.atan2(target.y - pl.y, target.x - pl.x);
        else if (pl.moving) pl.aim = Math.atan2(pl.dirY, pl.dirX);
        if (pl.fireCd <= 0 && target && !ruleActive('mecha_only')) {
          pl.fireCd = pl.fireInterval;
          pl.shotCount++;
          const mainDmgMult = ruleActive('shield_reflect') ? 0.65 : 1;
          const mainLifeMult = ruleActive('blade_storm') ? 0.58 : 1;
          const n = pl.multishot, spread = pl.spread;
          for (let i = 0; i < n; i++) {
            const a = pl.aim + (i - (n - 1) / 2) * spread;
            const col = pl.heroId === 'gemini' ? ((pl.shotCount + i) % 2 === 0 ? '#f472b6' : '#fde047') : ph.color;
            pushBullet({
              x: pl.x, y: pl.y, vx: Math.cos(a) * pl.bulletSpeed, vy: Math.sin(a) * pl.bulletSpeed,
              life: pl.bulletLife * mainLifeMult, pierce: pl.pierce, homing: pl.homing, dmgMult: mainDmgMult, splashR: pl.splashR,
              shape: ph.bulletShape, color: col, ownerIdx: pi, hit: [],
            });
          }
          const claudeFreq = pl.heroPerk === 'claude_artifact' ? 4 : 6;
          if (pl.heroId === 'claude' && pl.shotCount % claudeFreq === 0) {
            const offsets = pl.heroPerk === 'claude_artifact' ? [-0.16, 0.16] : [0];
            for (const off of offsets) {
              const ba = pl.aim + off;
              pushBullet({
                x: pl.x, y: pl.y, vx: Math.cos(ba) * pl.bulletSpeed * 1.15, vy: Math.sin(ba) * pl.bulletSpeed * 1.15,
                life: pl.bulletLife * 1.15 * mainLifeMult, pierce: pl.pierce + 2, homing: 3.5, dmgMult: 1.55 * mainDmgMult,
                splashR: Math.max(pl.splashR, 48), shape: 'petal', color: '#fde68a', src: 'main', ownerIdx: pi, hit: [],
              });
            }
          }
          if (pl.evoStorm && pl.shotCount % 5 === 0) {
            pushStrike({ x: target.x, y: target.y, r: 90, timer: 0.05, max: 0.25, dmg: baseDmg * 1.9, color: ph.color, src: 'chain', ownerIdx: pi, done: false });
          }
          const slashMod = (pl.evoVoidReaper || ruleActive('blade_storm')) ? 2 : 4;
          if ((pl.slashLevel > 0 || ruleActive('blade_storm')) && pl.shotCount % slashMod === 0 && S.slashes.length < 18) {
            const effSlashLv = Math.max(pl.slashLevel || 0, ruleActive('blade_storm') ? 2 : 0);
            const nSl = (pl.evoVoidReaper || ruleActive('blade_storm')) ? 2 : 1;
            const slRuleMult = ruleActive('blade_storm') ? 2.4 : 1;
            for (let si = 0; si < nSl; si++) {
              const sa = pl.aim + (nSl === 2 ? (si === 0 ? -0.18 : 0.18) : 0);
              S.slashes.push({
                x: pl.x, y: pl.y, vx: Math.cos(sa) * 520, vy: Math.sin(sa) * 520, a: sa,
                r: 58 + effSlashLv * 10 + (pl.evoVoidReaper ? 18 : 0),
                life: 0.52, maxLife: 0.52, dmg: baseDmg * (1.85 + effSlashLv * 0.45) * slRuleMult,
                ownerIdx: pi, evo: !!pl.evoVoidReaper, hit: [],
              });
            }
            S.slashesFired = (S.slashesFired || 0) + nSl;
            checkAchievements();
          }
          emit('shoot', {});
        }

        // 浮游 Agent 单元 & 小机甲流派体系（支持智械协同与智械代打规则）
        const syns = getBuildSynergies(pl);
        const synMecha = syns.find(s => s.id === 'syn_mecha');
        const synBlade = syns.find(s => s.id === 'syn_blade');
        if (synBlade && synBlade.tier >= 1) {
          pl.synBladeCd = (pl.synBladeCd || 0) - dt;
          if (pl.synBladeCd <= 0 && target && S.slashes.length < 18) {
            pl.synBladeCd = 3.2;
            S.slashes.push({ x: pl.x, y: pl.y, vx: Math.cos(pl.aim) * 540, vy: Math.sin(pl.aim) * 540, a: pl.aim, r: 72, life: 0.5, maxLife: 0.5, dmg: baseDmg * 2.2, ownerIdx: pi, evo: false, hit: [] });
            S.slashesFired = (S.slashesFired || 0) + 1;
          }
        }
        const isMechaRule = ruleActive('mecha_only');
        const effDroneCount = Math.max(pl.droneCount, isMechaRule ? 2 : 0);
        const effTurretLv = Math.max(pl.turretLevel, isMechaRule ? 1 : 0);
        const effBomberLv = Math.max(pl.bomberLevel, isMechaRule ? 1 : 0);
        const mechaDmgMult = (1 + (pl.mechaOverclock || 0) * 0.32) * (pl.mechaDmgMult || 1) * (pl.evoMechaCommand ? 1.8 : 1) * (synMecha && synMecha.tier >= 1 ? 1.25 : 1) * (isMechaRule ? 2.2 : 1);
        const mechaRateMult = (1 + (pl.mechaOverclock || 0) * 0.22) * (pl.relicId === 'relic_mecha_blueprint' ? 1.25 : 1) * (isMechaRule ? 1.6 : 1) * (pl.metaMastery && pl.metaMastery.tech ? 1.2 : 1) * (pl.mechaOverdriveTimer > 0 ? 1.4 : 1);
        pl.drones.length = 0;
        if (effDroneCount > 0) {
          pl.droneCd -= dt * rateMult * mechaRateMult;
          const dtgt = nearestEnemy(520 * (pl.fovMult || 1), pl.x, pl.y);
          for (let i = 0; i < effDroneCount; i++) {
            const a = S.time * 2.1 + i / effDroneCount * Math.PI * 2;
            const dx = pl.x + Math.cos(a) * 46, dy = pl.y + Math.sin(a) * 46;
            pl.drones.push({ x: dx, y: dy, a: dtgt ? Math.atan2(dtgt.y - dy, dtgt.x - dx) : a });
            if (pl.evoMechaCommand) {
              for (const g of S.gems) {
                if (!g.dead && !g.negative && !g.mimic && g.kind !== 'jackpot_orb' && g.kind === 'xp' && (g.x - dx) ** 2 + (g.y - dy) ** 2 < 140 * 140) g.mag = true;
              }
            }
          }
          if (pl.droneCd <= 0 && dtgt) {
            pl.droneCd = Math.max(0.09, 0.38 / effDroneCount);
            const d0 = pl.drones[(pl.shotCount + S.kills) % pl.drones.length];
            const a = Math.atan2(dtgt.y - d0.y, dtgt.x - d0.x);
            const dShots = (synMecha && synMecha.tier >= 1) ? 2 : 1;
            const dPierce = effDroneCount >= 3 ? 3 : 1;
            const dCol = effDroneCount >= 3 ? '#38bdf8' : '#a5f3fc';
            for (let ds = 0; ds < dShots; ds++) {
              const sa = a + (dShots === 2 ? (ds === 0 ? -0.10 : 0.10) : 0);
              pushBullet({
                x: d0.x, y: d0.y, vx: Math.cos(sa) * 720, vy: Math.sin(sa) * 720,
                life: 0.9, pierce: dPierce, homing: 3.5, dmgMult: 0.82 * mechaDmgMult, splashR: 0, shape: ph.bulletShape, color: dCol, src: 'mecha', ownerIdx: pi, hit: [],
              });
            }
          }
        }

        // 战术炮台机甲 (turret; Lv.3+ 双联装齐射)
        if (effTurretLv > 0) {
          pl.turretCd -= dt * mechaRateMult;
          const maxTurrets = 1 + effTurretLv;
          if (pl.turretCd <= 0 && pl.turrets.length < maxTurrets) {
            pl.turretCd = Math.max(2.0, 5.2 - effTurretLv * 0.7);
            const ta = rr(0, Math.PI * 2);
            pl.turrets.push({ x: pl.x + Math.cos(ta) * 65, y: pl.y + Math.sin(ta) * 65, ttl: 14, cd: 0.15, a: 0 });
          }
        }
        for (const tr of pl.turrets) {
          tr.ttl -= dt; tr.cd -= dt * mechaRateMult;
          const ttgt = nearestEnemy(500, tr.x, tr.y);
          if (ttgt) {
            tr.a = Math.atan2(ttgt.y - tr.y, ttgt.x - tr.x);
            if (tr.cd <= 0) {
              tr.cd = Math.max(0.24, 0.56 - effTurretLv * 0.06);
              const tShots = effTurretLv >= 3 ? [-0.08, 0.08] : [0];
              for (const toff of tShots) {
                pushBullet({
                  x: tr.x, y: tr.y, vx: Math.cos(tr.a + toff) * 780, vy: Math.sin(tr.a + toff) * 780,
                  life: 0.95, pierce: 2, homing: 2.0, dmgMult: (1.1 + effTurretLv * 0.25) * mechaDmgMult, splashR: 0,
                  shape: 'code', color: '#38bdf8', src: 'mecha', ownerIdx: pi, hit: [],
                });
              }
            }
          }
        }
        compact(pl.turrets, tr => tr.ttl > 0);

        // 自爆蜂群机甲 (bomber_bot)
        if (effBomberLv > 0) {
          pl.bomberCd -= dt * mechaRateMult;
          if (pl.bomberCd <= 0 && pl.bombers.length < 14) {
            pl.bomberCd = Math.max(1.1, 3.4 - effBomberLv * 0.5);
            const nB = 1 + Math.ceil(effBomberLv / 2);
            for (let k = 0; k < nB && pl.bombers.length < 14; k++) {
              const ba = pl.aim + (k - (nB - 1) / 2) * 0.5;
              pl.bombers.push({ x: pl.x, y: pl.y, vx: Math.cos(ba) * 320, vy: Math.sin(ba) * 320, life: 4.0, a: ba });
            }
          }
        }
        for (const bm of pl.bombers) {
          bm.life -= dt;
          const btgt = nearestEnemy(520, bm.x, bm.y);
          if (btgt) {
            const ta = Math.atan2(btgt.y - bm.y, btgt.x - bm.x);
            const spd = 400;
            bm.vx += (Math.cos(ta) * spd - bm.vx) * Math.min(1, dt * 6);
            bm.vy += (Math.sin(ta) * spd - bm.vy) * Math.min(1, dt * 6);
            bm.a = Math.atan2(bm.vy, bm.vx);
          }
          bm.x += bm.vx * dt; bm.y += bm.vy * dt;
          let boom = bm.life <= 0;
          if (!boom && btgt && (btgt.x - bm.x) ** 2 + (btgt.y - bm.y) ** 2 <= (btgt.r + 14) ** 2) boom = true;
          if (boom) {
            bm.life = -1;
            pushNova({
              x: bm.x, y: bm.y, r: 8, maxR: 86 + effBomberLv * 10,
              dmg: baseDmg * (1.75 + effBomberLv * 0.42) * mechaDmgMult,
              color: '#fbbf24', src: 'mecha', ownerIdx: pi, hit: new Set(),
            });
            if (pl.evoMechaSwarm) {
              pl.shield = Math.min(Math.max(pl.maxShield, pl.shield), pl.shield + 2.5);
              for (let s = 0; s < 2; s++) {
                const sa = bm.a + (s === 0 ? -0.45 : 0.45);
                pushBullet({ x: bm.x, y: bm.y, vx: Math.cos(sa) * 660, vy: Math.sin(sa) * 660, life: 0.7, pierce: 1, homing: 5, dmgMult: 0.95 * mechaDmgMult, splashR: 0, shape: 'star', color: '#fde047', src: 'mecha', ownerIdx: pi, hit: [] });
              }
            }
          }
        }
        compact(pl.bombers, bm => bm.life > 0);

        // 重装泰坦僚机 (mecha_guard) + 堡垒高压电弧 (evoFortressMech)
        const nGuards = pl.mechaGuardLevel > 0 ? Math.min(3, 1 + Math.floor(pl.mechaGuardLevel / 2)) : 0;
        while (pl.mechaGuards.length < nGuards) pl.mechaGuards.push({ x: pl.x, y: pl.y, a: 0, cd: 0.2, tetherCd: 0 });
        if (pl.mechaGuards.length > nGuards) pl.mechaGuards.length = nGuards;
        for (let gi = 0; gi < pl.mechaGuards.length; gi++) {
          const mg = pl.mechaGuards[gi];
          const oa = -S.time * 1.35 + gi / nGuards * Math.PI * 2;
          const tx = pl.x + Math.cos(oa) * 82, ty = pl.y + Math.sin(oa) * 82;
          mg.x += (tx - mg.x) * Math.min(1, dt * 10);
          mg.y += (ty - mg.y) * Math.min(1, dt * 10);
          mg.a = oa; mg.cd -= dt * mechaRateMult; mg.tetherCd -= dt;
          for (const eb of S.ebullets) {
            if (eb.life > 0 && (eb.x - mg.x) ** 2 + (eb.y - mg.y) ** 2 < 24 * 24) eb.life = 0;
          }
          gridQuery(mg.x, mg.y, 44, tmp);
          for (const e of tmp) {
            if (e.dead || e.orbCd > 0) continue;
            if ((e.x - mg.x) ** 2 + (e.y - mg.y) ** 2 < (e.r + 22) ** 2) {
              e.orbCd = 0.26;
              damage(e, baseDmg * (1.2 + pl.mechaGuardLevel * 0.35) * mechaDmgMult, (e.x - mg.x) * 3, (e.y - mg.y) * 3, false, 'mecha', pl);
            }
          }
          const mtgt = nearestEnemy(460, mg.x, mg.y);
          if (mg.cd <= 0 && mtgt) {
            mg.cd = Math.max(0.28, 0.7 - pl.mechaGuardLevel * 0.08);
            const ma = Math.atan2(mtgt.y - mg.y, mtgt.x - mg.x);
            for (const off of [-0.09, 0.09]) {
              pushBullet({
                x: mg.x, y: mg.y, vx: Math.cos(ma + off) * 700, vy: Math.sin(ma + off) * 700,
                life: 0.85, pierce: 2, homing: 2.5, dmgMult: (0.95 + pl.mechaGuardLevel * 0.2) * mechaDmgMult,
                splashR: 22, shape: 'code', color: '#5eead4', src: 'mecha', ownerIdx: pi, hit: [],
              });
            }
          }
          if (pl.evoFortressMech && mg.tetherCd <= 0 && pl.turrets.length) {
            mg.tetherCd = 0.32;
            const tr = pl.turrets[gi % pl.turrets.length];
            pushBolt({ x1: mg.x, y1: mg.y, x2: tr.x, y2: tr.y, life: 0.16, seed: rand(), color: '#2dd4bf' });
            const mxMid = (mg.x + tr.x) * 0.5, myMid = (mg.y + tr.y) * 0.5;
            const halfLen = Math.hypot(tr.x - mg.x, tr.y - mg.y) * 0.5 + 32;
            gridQuery(mxMid, myMid, halfLen, tmp);
            for (const e of tmp) {
              if (!e.dead && (e.x - mxMid) ** 2 + (e.y - myMid) ** 2 < halfLen * halfLen) {
                damage(e, baseDmg * 1.15 * mechaDmgMult, 0, 0, false, 'mecha', pl);
              }
            }
          }
        }

        // 智械天网主脑：周期齐射超算轨道光束
        if (pl.evoMechaCommand) {
          pl.mechaBeamCd -= dt * mechaRateMult;
          if (pl.mechaBeamCd <= 0) {
            const bt = nearestEnemy(600, pl.x, pl.y);
            if (bt) {
              pl.mechaBeamCd = 3.2;
              const ba = Math.atan2(bt.y - pl.y, bt.x - pl.x);
              pushBeam({ x: pl.x, y: pl.y, a: ba, len: 680, w: 28, life: 0.36, max: 0.36, color: '#38bdf8' });
              const cos = Math.cos(ba), sin = Math.sin(ba);
              for (const e of S.enemies) {
                if (e.dead) continue;
                const dx = e.x - pl.x, dy = e.y - pl.y, proj = dx * cos + dy * sin, perp = Math.abs(-dx * sin + dy * cos);
                if (proj > 0 && proj < 680 + e.r && perp < 30 + e.r) {
                  damage(e, baseDmg * 3.8 * mechaDmgMult, 0, 0, true, 'mecha', pl);
                }
              }
            }
          }
        }

        // 环绕光刃（Lv.4+ 可 50% 格挡敌弹；剑气法则 +2 刃 2.4x 伤害；剑域风暴破盾+40%）
        const effOrbitCount = pl.orbitCount + (ruleActive('blade_storm') ? 2 : 0);
        const bladeSpin = pl.evoBlades ? 5.6 : 3.6;
        const bladeDmg = baseDmg * (pl.evoBlades ? 1.65 : 1.25) * (ruleActive('blade_storm') ? 2.4 : 1);
        const bladeLv = (pl.upgradeLevels && pl.upgradeLevels.orbit) || 0;
        const canCutBullets = !!(pl.evoBlades || bladeLv >= 4);
        pl.orbitAngle += dt * bladeSpin;
        pl.blades.length = 0;
        for (let i = 0; i < effOrbitCount; i++) {
          const a = pl.orbitAngle + i / effOrbitCount * Math.PI * 2;
          const bx = pl.x + Math.cos(a) * (pl.evoBlades ? 88 : 78), by = pl.y + Math.sin(a) * (pl.evoBlades ? 88 : 78);
          pl.blades.push({ x: bx, y: by, a });
          if (canCutBullets) {
            for (const eb of S.ebullets) {
              if (eb.life > 0 && (eb.x - bx) ** 2 + (eb.y - by) ** 2 < 24 * 24) {
                if (pl.evoBlades || rand() < 0.5) eb.life = 0;
              }
            }
          }
          gridQuery(bx, by, 22 + 48, tmp);
          for (const e of tmp) {
            if (e.orbCd > 0) continue;
            const dx = e.x - bx, dy = e.y - by, rs = e.r + 22;
            if (dx * dx + dy * dy < rs * rs) {
              e.orbCd = 0.22;
              const shMult = (synBlade && synBlade.tier >= 1 && e.shieldHp > 0) ? 1.4 : 1;
              damage(e, bladeDmg * shMult, (e.x - pl.x) * 3.2, (e.y - pl.y) * 3.2, false, 'orbit', pl);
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

        // 脉冲新星（Lv.3+ 附带 1.5s 冻结减速；奇点法则减半冷却+1.45x范围+聚怪）
        if (pl.novaLevel > 0) {
          pl.novaCd -= dt * (ruleActive('hyper_gravity') ? 2.0 : 1);
          if (pl.novaCd <= 0) {
            pl.novaCd = Math.max(1.25, 5.2 - pl.novaLevel * 0.65) * (pl.evoNova ? 0.72 : 1);
            pushNova({
              x: pl.x, y: pl.y, r: 0,
              maxR: Math.round((150 + pl.novaLevel * 35 + (pl.evoNova ? 45 : 0)) * (ruleActive('hyper_gravity') ? 1.45 : 1)),
              dmg: baseDmg * (1.2 + pl.novaLevel * 0.5) * (pl.evoNova ? 1.3 : 1),
              color: pl.evoNova ? '#f472b6' : '#c77dff',
              src: 'nova', ownerIdx: pi, pull: !!(pl.evoNova || ruleActive('hyper_gravity')), frost: pl.novaLevel >= 3, hit: new Set(),
            });
            if (pl.evoNova) {
              for (const g of S.gems) if (!g.negative && !g.mimic && g.kind !== 'jackpot_orb' && (g.x - pl.x) ** 2 + (g.y - pl.y) ** 2 < 300 * 300) g.mag = true;
            }
            emit('nova', {});
          }
        }

        // 算力星陨
        if (pl.meteorLevel > 0) {
          pl.meteorCd -= dt;
          if (pl.meteorCd <= 0) {
            pl.meteorCd = Math.max(1.3, 4.0 - pl.meteorLevel * 0.45) * (pl.evoMeteor ? 0.78 : 1);
            const count = 1 + Math.floor(pl.meteorLevel / 2) + (pl.evoMeteor ? 2 : 0);
            const cands = S.enemies.filter(e => !e.dead && (e.x - pl.x) ** 2 + (e.y - pl.y) ** 2 < 460 * 460);
            for (let i = 0; i < count && cands.length > 0; i++) {
              const pick = cands[(rand() * cands.length) | 0];
              pushStrike({
                x: pick.x + rr(-24, 24), y: pick.y + rr(-24, 24), r: pl.evoMeteor ? 148 : 115,
                timer: 0.42, max: 0.42, dmg: baseDmg * (2.4 + pl.meteorLevel * 0.65) * (pl.evoMeteor ? 1.4 : 1),
                color: pl.evoMeteor ? '#ff4d6d' : '#fb923c', src: 'meteor', ownerIdx: pi, done: false,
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
        for (const st of S.structures) {
          if (st.dead || st.kind !== 'barrel') continue;
          const bdx = st.x - b.x, bdy = st.y - b.y;
          if (bdx * bdx + bdy * bdy <= (st.r + 8) * (st.r + 8)) {
            st.hp -= Math.max(8, atkBaseDmg * (b.dmgMult || 1));
            b.life = 0;
            if (st.hp <= 0) {
              st.dead = true; S.structuresUsed++;
              compact(S.ebullets, eb => (eb.x - st.x) ** 2 + (eb.y - st.y) ** 2 > 280 * 280);
              for (const ne of S.enemies) {
                if (!ne.dead && (ne.x - st.x) ** 2 + (ne.y - st.y) ** 2 <= 260 * 260) ne.frostTimer = Math.max(ne.frostTimer || 0, 3.0);
              }
              pushNova({ x: st.x, y: st.y, r: 12, maxR: 240, dmg: atkBaseDmg * 5.0, pctHp: 0.22, color: '#fb923c', src: 'nova', ownerIdx: b.ownerIdx || 0, hit: new Set() });
              burst(st.x, st.y, '#fb923c', 36, 320);
              floatText(st.x, st.y - 26, '💣 EMP电磁引爆!', '#fb923c', true);
              emit('structure', { kind: 'barrel', x: st.x, y: st.y });
            }
            break;
          }
        }
        if (b.life <= 0) continue;
        for (const cg of S.cages) {
          if (cg.hp <= 0 || cg.warmup > 0) continue;
          const cd = Math.hypot(b.x - cg.x, b.y - cg.y);
          if (Math.abs(cd - cg.r) <= 14) {
            cg.hp -= Math.max(8, atkBaseDmg * (b.dmgMult || 1) * (b.cageDmgMult || 1));
            b.life = 0;
            if (cg.hp <= 0) {
              cg.timer = 0;
              S.cagesSurvived = (S.cagesSurvived || 0) + 1;
              burst(cg.x, cg.y, '#7df9ff', 36, 300);
              floatText(cg.x, cg.y - 24, '⛓ 击破量子囚笼!', '#7df9ff', true);
              emit('cageBreak', { x: cg.x, y: cg.y, shattered: true });
            }
            break;
          }
        }
        if (b.life <= 0) continue;
        gridQuery(b.x, b.y, 4 + 48, tmp);
        for (const e of tmp) {
          if (b.hit.indexOf(e.id) >= 0) continue;
          const dx = e.x - b.x, dy = e.y - b.y, rs = e.r + 5;
          if (dx * dx + dy * dy < rs * rs) {
            b.hit.push(e.id);
            const crit = rand() < (atkP.critChance + rankCritBonus + (atkP.dashCritTimer > 0 ? 0.35 : 0) + (atkP.shadowCritTimer > 0 ? 0.15 : 0) + (atkP.chronoBuffTimer > 0 ? 0.15 : 0) + (ruleActive('glass_crit') ? 0.50 : 0));
            const bzkC = atkP.berserkLevel > 0 ? Math.max(0, 1 - (atkP.hp + atkP.shield) / Math.max(1, atkP.maxHp + atkP.maxShield)) * atkP.berserkLevel * 0.25 : 0;
            let dmgAmt = atkBaseDmg * (b.dmgMult || 1) * (crit ? (atkP.critMult + bzkC + (ruleActive('glass_crit') ? 1.20 : 0)) : 1);
            if (e.reflectTimer > 0) {
              dmgAmt *= 0.25;
              if (!b.reflected && e._refShotCd <= 0 && S.ebullets.length < MAX_EBULLETS - 8) {
                e._refShotCd = 0.14;
                const ra = Math.atan2(atkP.y - e.y, atkP.x - e.x);
                pushEBullet({ x: b.x, y: b.y, vx: Math.cos(ra) * 320, vy: Math.sin(ra) * 320, r: 5.5, life: 3.0, dmg: 10 * dmgScale(), color: '#fde047', pierceShield: latePierce });
              }
            }
            const bsrc = b.src || 'main';
            damage(e, dmgAmt, b.vx * 0.12, b.vy * 0.12, crit, bsrc, atkP);
            if (crit && atkP.heroPerk === 'gpt_o1') chainLightning(e, 2, atkP);
            if (atkP.gravityLevel > 0 && crit && !b.ricochet && rand() < 0.45) {
              pushNova({ x: e.x, y: e.y, r: 8, maxR: 110 + atkP.gravityLevel * 20, dmg: atkBaseDmg * 1.35, color: '#c084fc', src: 'nova', ownerIdx: b.ownerIdx || 0, pull: true, hit: new Set() });
            }
            const isChainOverload = ruleActive('chain_overload') && b.src !== 'mecha';
            const zapChance = isChainOverload ? 1.0 : ((atkP.heroId === 'deepseek' ? 0.52 : 0.36) + (atkP.evoStorm ? 0.25 : 0));
            if ((atkP.chain > 0 || isChainOverload) && rand() < zapChance) chainLightning(e, atkP.chain + 2 + (isChainOverload ? 3 : 0), atkP);
            const isFinal = b.pierce-- <= 0;
            if (atkP.ricochetLevel > 0 && !b.ricochet && (isFinal || crit) && rand() < 0.22 + atkP.ricochetLevel * 0.16) {
              const sp = 1 + (atkP.ricochetLevel >= 3 ? 1 : 0);
              for (let ri = 0; ri < sp; ri++) {
                const ra = Math.atan2(b.vy, b.vx) + rr(-1.4, 1.4);
                pushBullet({
                  x: b.x, y: b.y, vx: Math.cos(ra) * 620, vy: Math.sin(ra) * 620,
                  life: 0.65, pierce: 0, homing: 5.5, dmgMult: 0.72, splashR: 0,
                  shape: HEROES[atkP.heroId].bulletShape, color: '#7df9ff', ricochet: true, src: 'main', ownerIdx: b.ownerIdx || 0, hit: [e.id],
                });
              }
            }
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
        for (const cg of S.cages) {
          if (cg.hp <= 0 || cg.warmup > 0) continue;
          const ck = 'cg_' + cg.id;
          if (!n.hit.has(ck) && Math.hypot(cg.x - n.x, cg.y - n.y) < n.r + cg.r) {
            n.hit.add(ck);
            cg.hp -= n.dmg * 0.85;
            if (cg.hp <= 0) {
              cg.timer = 0;
              S.cagesSurvived = (S.cagesSurvived || 0) + 1;
              burst(cg.x, cg.y, '#7df9ff', 36, 300);
              emit('cageBreak', { x: cg.x, y: cg.y, shattered: true });
            }
          }
        }
        gridQuery(n.x, n.y, n.r + 48, tmp);
        for (const e of tmp) {
          if (n.hit.has(e.id)) continue;
          const d = Math.hypot(e.x - n.x, e.y - n.y);
          if (d < n.r + e.r) {
            n.hit.add(e.id);
            const k = (n.pull && !e.boss ? -180 : 260) / (d || 1);
            const pctDmg = n.pctHp ? (e.boss ? Math.min(e.maxHp * n.pctHp * 0.25, 220) : e.maxHp * n.pctHp) : 0;
            if (n.frost) e.frostTimer = Math.max(e.frostTimer || 0, 1.5);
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

      // V18: 量子残影分身（嘲讽敌群 + 自动射击 + 消散冲击波）
      for (const cl of S.clones) {
        cl.ttl -= dt;
        const ownP = S.players[cl.ownerIdx || 0] || P;
        cl.fireCd -= dt;
        const ct = nearestEnemy(520, cl.x, cl.y);
        if (ct) cl.aim = Math.atan2(ct.y - cl.y, ct.x - cl.x);
        if (cl.fireCd <= 0 && ct) {
          cl.fireCd = cl.evo ? ownP.fireInterval * 1.15 : ownP.fireInterval * 1.55;
          const cnt = cl.evo ? Math.min(4, ownP.multishot || 1) : 1;
          for (let ci = 0; ci < cnt; ci++) {
            const ca = cl.aim + (ci - (cnt - 1) / 2) * 0.14;
            pushBullet({
              x: cl.x, y: cl.y, vx: Math.cos(ca) * 680, vy: Math.sin(ca) * 680,
              life: 0.85, pierce: cl.evo ? 2 : 1, homing: 3.5, dmgMult: cl.evo ? 0.95 : 0.55,
              splashR: 0, shape: HEROES[cl.heroId].bulletShape, color: '#7df9ff',
              src: 'mecha', ownerIdx: cl.ownerIdx || 0, hit: [],
            });
          }
          if (cl.evo && ownP.chain > 0) chainLightning(ct, 2, ownP);
        }
        if (cl.ttl <= 0) {
          pushNova({
            x: cl.x, y: cl.y, r: 10, maxR: cl.evo ? 200 : 120,
            dmg: effDmg(ownP) * (cl.evo ? 3.2 : 1.8),
            color: cl.evo ? '#f472b6' : '#7df9ff', src: 'nova', ownerIdx: cl.ownerIdx || 0, hit: new Set(),
          });
          burst(cl.x, cl.y, '#7df9ff', 18, 220);
        }
      }
      compact(S.clones, cl => cl.ttl > 0);

      // V18: 虚空斩裂剑气（穿透斩灭敌弹 + 破盾 + 3x 破囚笼）
      for (const sl of S.slashes) {
        sl.x += sl.vx * dt; sl.y += sl.vy * dt; sl.life -= dt;
        const ownP = S.players[sl.ownerIdx || 0] || P;
        for (const eb of S.ebullets) {
          if (eb.life > 0 && (eb.x - sl.x) ** 2 + (eb.y - sl.y) ** 2 <= (sl.r + eb.r) ** 2) {
            eb.life = 0;
            S.reflectedCount++;
          }
        }
        for (const cg of S.cages) {
          if (cg.hp <= 0 || cg.warmup > 0) continue;
          const ck = 'sl_' + cg.id;
          if (!sl.hit.includes(ck) && Math.hypot(cg.x - sl.x, cg.y - sl.y) <= sl.r + cg.r) {
            sl.hit.push(ck);
            cg.hp -= sl.dmg * (sl.evo ? 3.0 : 1.8);
            if (cg.hp <= 0) {
              cg.timer = 0; S.cagesSurvived = (S.cagesSurvived || 0) + 1;
              burst(cg.x, cg.y, '#7df9ff', 36, 300);
              emit('cageBreak', { x: cg.x, y: cg.y, shattered: true });
            }
          }
        }
        gridQuery(sl.x, sl.y, sl.r + 48, tmp);
        for (const e of tmp) {
          if (sl.hit.includes(e.id)) continue;
          if ((e.x - sl.x) ** 2 + (e.y - sl.y) ** 2 <= (sl.r + e.r) ** 2) {
            sl.hit.push(e.id);
            const isCrit = (sl.evo && (e.boss || e.shieldHp > 0)) || rand() < ownP.critChance;
            const shBonus = e.shieldHp > 0 ? 1.5 : 1;
            damage(e, sl.dmg * shBonus * (isCrit ? ownP.critMult : 1), sl.vx * 0.12, sl.vy * 0.12, isCrit, 'main', ownP);
          }
        }
      }
      compact(S.slashes, sl => sl.life > 0);

      // V18: 磁暴聚能电球（持续电击 + 牵引敌群）
      for (const orb of S.plasmaOrbs) {
        orb.x += orb.vx * dt; orb.y += orb.vy * dt; orb.life -= dt;
        orb.tick -= dt;
        const ownP = S.players[orb.ownerIdx || 0] || P;
        if (orb.tick <= 0) {
          orb.tick = 0.25;
          gridQuery(orb.x, orb.y, 145 + 48, tmp);
          let zaps = 0;
          for (const e of tmp) {
            const dx = orb.x - e.x, dy = orb.y - e.y, d2 = dx * dx + dy * dy;
            if (d2 <= 145 * 145) {
              if (!e.boss && d2 > 400) { e.kx += dx * 1.4; e.ky += dy * 1.4; }
              if (zaps < 3 + (orb.lv || 1)) {
                zaps++;
                pushBolt({ x1: orb.x, y1: orb.y, x2: e.x, y2: e.y, life: 0.18, seed: rand(), color: '#a78bfa' });
                damage(e, effDmg(ownP) * (0.72 + (orb.lv || 1) * 0.22), 0, 0, false, 'chain', ownP);
              }
            }
          }
          if (zaps > 0) emit('zap', {});
        }
      }
      compact(S.plasmaOrbs, orb => orb.life > 0);

      // 敌方亡语地面危险区
      for (const hz of S.hazards) {
        hz.timer -= dt;
        if (hz.timer <= 0) {
          burst(hz.x, hz.y, hz.color || '#ff4d6d', 14, 220);
          for (const pl of S.players) {
            if (!pl.downed && (pl.x - hz.x) ** 2 + (pl.y - hz.y) ** 2 <= (hz.r + pl.r) ** 2) {
              hurtPlayer(pl, hz.dmg);
            }
          }
        }
      }
      compact(S.hazards, hz => hz.timer > 0);

      // 敌方子弹
      for (const b of S.ebullets) {
        if (b.life <= 0) continue;
        b.x += b.vx * enemyDt; b.y += b.vy * enemyDt; b.life -= dt;
        for (const pl of S.players) {
          if (pl.downed) continue;
          const dx = b.x - pl.x, dy = b.y - pl.y, rs = b.r + pl.r - 4;
          if (dx * dx + dy * dy < rs * rs) {
            b.life = 0;
            const wasIfr = pl.iframes > 0;
            hurtPlayer(pl, b.dmg || 12, b.pierceShield || 0);
            if (!wasIfr && S.phase === 'play' && !pl.downed) {
              if (b.snare && !tryFirewallBlock(pl, '定身电索')) {
                const snDur = typeof b.snare === 'number' ? b.snare : 1.6;
                pl.rootTimer = Math.max(pl.rootTimer || 0, snDur);
                floatText(pl.x, pl.y - 30, '⛓ 定身束缚!', '#c084fc', true);
              }
              if (b.silence && !tryFirewallBlock(pl, '技能沉默')) {
                pl.silenceTimer = Math.max(pl.silenceTimer || 0, b.silence);
                pl.ultCd = Math.min(pl.ultCdMax, pl.ultCd + pl.ultCdMax * 0.14);
                floatText(pl.x, pl.y - 38, '🔇 技能沉默!', '#fb7185', true);
              }
              if (b.stripSkill && !tryFirewallBlock(pl, '协议剥夺')) {
                stripPlayerSkill(pl, b.stripSkill === 'full');
              }
            }
            break;
          }
        }
      }
      compact(S.ebullets, b => b.life > 0);

      // 宝石 / 战术补给 / 负面陷阱 / 伪装陷阱
      let chestTrigger = false;
      for (const g of S.gems) {
        g.t += dt;
        if (g.ttl > 0) {
          g.ttl -= dt;
          if (g.ttl <= 0) { g.dead = true; continue; }
        }
        const picker = S.coop ? targetPlayer(g.x, g.y) : P;
        const dx = picker.x - g.x, dy = picker.y - g.y, d = Math.hypot(dx, dy) || 1;
        if ((g.negative || g.mimic) && d > 1800) { g.dead = true; continue; }
        if (!g.negative && !g.mimic && g.kind !== 'jackpot_orb') {
          if (!g.mag && d < picker.magnet) g.mag = true;
        } else if (g.mimic && d < 42) {
          g.mag = true;
        }
        if (g.mag) {
          const maxPull = g.mimic ? 240 : 1100;
          g.spd = Math.min(g.spd + 1800 * dt, maxPull);
          g.x += dx / d * g.spd * dt; g.y += dy / d * g.spd * dt;
        }
        const hitR = (g.negative || g.mimic) ? picker.r + 12 : picker.r + 10;
        if (d < hitR) {
          g.dead = true;
          if (g.mimic) {
            S.shake = Math.max(S.shake, 14);
            burst(g.x, g.y, '#ff006e', 26, 280);
            emit('mimic', { fakeKind: g.fakeKind });
            if (g.fakeKind === 'heart') {
              hurtPlayer(picker, Math.max(18, Math.round(20 * dmgScale() * 0.85)), 0.25);
              if (!tryFirewallBlock(picker, '禁疗伏击')) picker.antiHealTimer = Math.max(picker.antiHealTimer, 3.5);
              for (let k = 0; k < 4; k++) { const a = rand() * Math.PI * 2; spawnEnemy('runner', picker.x + Math.cos(a) * 210, picker.y + Math.sin(a) * 210); }
              floatText(picker.x, picker.y - 26, '😈 伪装回复心 · 禁疗伏击!', '#ff4d6d', true);
            } else if (g.fakeKind === 'chest') {
              hurtPlayer(picker, Math.max(20, Math.round(22 * dmgScale() * 0.85)), 0.3);
              for (let k = 0; k < 4; k++) { const a = k / 4 * Math.PI * 2; spawnEnemy('charger', picker.x + Math.cos(a) * 225, picker.y + Math.sin(a) * 225); }
              floatText(picker.x, picker.y - 26, '😈 拟态宝箱怪! 重创伏击!', '#ff4d6d', true);
            } else if (g.fakeKind === 'overdrive') {
              if (!tryFirewallBlock(picker, '干扰过载')) {
                picker.jamTimer = Math.max(picker.jamTimer, 5.2);
                picker.curseSlowTimer = Math.max(picker.curseSlowTimer, 4.5);
              }
              floatText(picker.x, picker.y - 26, '😈 伪装超频 · 重度过载干扰!', '#c084fc', true);
            } else {
              picker.shield = Math.max(0, picker.shield * 0.25);
              picker.aegisCd = Math.max(picker.aegisCd, 4.0);
              for (let k = 0; k < 3; k++) { const a = rand() * Math.PI * 2; spawnEnemy('spitter', picker.x + Math.cos(a) * 230, picker.y + Math.sin(a) * 230); }
              floatText(picker.x, picker.y - 26, '😈 伪装电池 · 护盾EMP碎裂!', '#38bdf8', true);
            }
          } else if (g.kind === 'trap_mine') {
            const td = Math.max(18, Math.round(22 * dmgScale() * 0.85));
            hurtPlayer(picker, td, 0.35);
            if (S.hazards.length < 40) {
              pushHazard({ x: g.x, y: g.y, r: 78, timer: 0.65, max: 0.65, dmg: Math.max(14, 16 * dmgScale()), color: '#ef4444' });
            }
            burst(g.x, g.y, '#ef4444', 28, 300);
            floatText(picker.x, picker.y - 26, '☠ 穿盾毒雷爆破!', '#ff4d6d', true);
            emit('trap', { kind: 'trap_mine' });
          } else if (g.kind === 'curse_slow') {
            if (!tryFirewallBlock(picker, '腐化重诅咒')) {
              picker.curseSlowTimer = Math.max(picker.curseSlowTimer, 6.0);
              picker.antiHealTimer = Math.max(picker.antiHealTimer, 4.0);
              picker.shield = Math.max(0, picker.shield * 0.62);
            }
            burst(g.x, g.y, '#a855f7', 22, 240);
            floatText(picker.x, picker.y - 26, '⛓ 腐化重诅咒 -35%速/禁疗!', '#c084fc', true);
            emit('trap', { kind: 'curse_slow' });
          } else if (g.kind === 'jam_trap') {
            if (!tryFirewallBlock(picker, '全频干扰')) {
              picker.jamTimer = Math.max(picker.jamTimer, 5.0);
              picker.aegisCd = Math.min(picker.aegisCdMax, picker.aegisCd + 3.0);
              picker.ultCd = Math.min(picker.ultCdMax, picker.ultCd + 4.5);
            }
            for (let k = 0; k < 4; k++) { const a = rand() * Math.PI * 2; spawnEnemy(k === 0 ? 'charger' : 'runner', picker.x + Math.cos(a) * 230, picker.y + Math.sin(a) * 230); }
            burst(g.x, g.y, '#f97316', 22, 240);
            floatText(picker.x, picker.y - 26, '✖ 全频干扰 攻速-45%&锁技能!', '#fb923c', true);
            emit('trap', { kind: 'jam_trap' });
          } else if (g.kind === 'reverse_trap') {
            if (!tryFirewallBlock(picker, '神经反转')) {
              picker.reverseTimer = Math.max(picker.reverseTimer, 4.8);
              picker.blindTimer = Math.max(picker.blindTimer, 1.8);
            }
            burst(g.x, g.y, '#e879f9', 22, 240);
            floatText(picker.x, picker.y - 26, '🔀 神经反转 4.8s + 闪盲!', '#e879f9', true);
            emit('trap', { kind: 'reverse_trap' });
          } else if (g.kind === 'blackout_trap') {
            if (!tryFirewallBlock(picker, '致盲黑幕')) {
              picker.blindTimer = Math.max(picker.blindTimer, 6.5);
              picker.shield = Math.max(0, picker.shield * 0.70);
            }
            burst(g.x, g.y, '#64748b', 24, 240);
            floatText(picker.x, picker.y - 26, '🌑 深度致盲 6.5s!', '#cbd5e1', true);
            emit('trap', { kind: 'blackout_trap' });
          } else if (g.kind === 'tax_trap') {
            S.xp = Math.max(0, S.xp * 0.80);
            picker.shield = Math.max(0, picker.shield * 0.45);
            picker.dashCharges = Math.max(0, (picker.dashCharges || 0) - 1);
            picker.dashCd = Math.max(picker.dashCd, 3.2);
            picker.ultCd = Math.min(picker.ultCdMax, picker.ultCd + 6.0);
            burst(g.x, g.y, '#fbbf24', 24, 240);
            floatText(picker.x, picker.y - 26, '💸 重度算力抽税! 经验/盾/大招扣除!', '#fbbf24', true);
            emit('trap', { kind: 'tax_trap' });
          } else if (g.kind === 'heart') {
            picker.hp = Math.min(picker.maxHp, picker.hp + g.v);
            if (S.coop) {
              for (const other of S.players) if (other !== picker && !other.downed) other.hp = Math.min(other.maxHp, other.hp + g.v * 0.5);
            }
            floatText(picker.x, picker.y - 24, '+' + g.v, '#5dff9a', true);
            emit('heal', {});
          } else if (g.kind === 'shield_cell') {
            const gain = Math.max(25, Math.round(picker.maxShield * 0.45));
            picker.shield = Math.min(Math.max(picker.maxShield, picker.shield + gain), Math.max(picker.maxShield * 1.25, picker.shield + gain));
            picker.shieldBoostTimer = Math.max(picker.shieldBoostTimer, 3.5);
            if (S.coop) {
              for (const other of S.players) if (other !== picker && !other.downed) other.shield = Math.min(Math.max(other.maxShield, other.shield), other.shield + Math.round(other.maxShield * 0.2));
            }
            floatText(picker.x, picker.y - 26, '🛡 充能电池 +' + gain, '#67e8f9', true);
            emit('heal', {});
          } else if (g.kind === 'freeze_orb') {
            let cnt = 0;
            for (const e of S.enemies) {
              if (!e.dead && (e.x - picker.x) ** 2 + (e.y - picker.y) ** 2 <= 460 * 460) {
                e.frostTimer = Math.max(e.frostTimer || 0, 3.5);
                cnt++;
              }
            }
            pushNova({ x: picker.x, y: picker.y, r: 16, maxR: 420, dmg: effDmg(picker) * 0.8, color: '#7dd3fc', ownerIdx: picker.id - 1, hit: new Set() });
            floatText(picker.x, picker.y - 26, `❄ 全域冻结 (${cnt})!`, '#7dd3fc', true);
            emit('nova', {});
          } else if (g.kind === 'nuke_orb') {
            S.ebullets.length = 0;
            S.hazards.length = 0;
            pushNova({ x: picker.x, y: picker.y, r: 24, maxR: 520, dmg: effDmg(picker) * 6.5, pctHp: 0.30, color: '#fde047', ownerIdx: picker.id - 1, hit: new Set() });
            S.shake = Math.max(S.shake, 18);
            floatText(picker.x, picker.y - 28, '☢ 轨道清屏弹!', '#fde047', true);
            emit('aegisBurst', { playerId: picker.id });
          } else if (g.kind === 'ult_orb') {
            picker.ultCd = Math.max(0, picker.ultCd - picker.ultCdMax * 0.28);
            floatText(picker.x, picker.y - 26, '✦ 终极充能 +28%', '#f472b6', true);
            emit('heal', {});
          } else if (g.kind === 'magnet_orb') {
            for (const o of S.gems) if (!o.dead && o.kind === 'xp') o.mag = true;
            floatText(picker.x, picker.y - 26, '全图上下文磁吸!', '#38bdf8', true);
            emit('heal', {});
          } else if (g.kind === 'jackpot_orb') {
            if (GM.fallenGenius) {
              S.xp += Math.round(S.xpNext * 0.5);
              S.score += 350;
              floatText(picker.x, picker.y - 28, '🌠 能量逸散 · 加速降级!', '#ffd166', true);
              emit('pickup', { v: 1 });
            } else {
              const jp = JACKPOT_UPGRADES[(rand() * JACKPOT_UPGRADES.length) | 0];
              applyJackpot(picker, jp);
            }
          } else if (g.kind === 'overdrive') {
            picker.overdrive = 6.0;
            if (S.coop) for (const other of S.players) if (other !== picker && !other.downed) other.overdrive = Math.max(other.overdrive, 3.0);
            floatText(picker.x, picker.y - 26, 'Token 超频暴走!', '#ffd166', true);
            emit('heal', {});
          } else if (g.kind === 'chest') {
            picker.hp = Math.min(picker.maxHp, picker.hp + picker.maxHp * 0.2);
            S.score += 500;
            if (GM.fallenGenius) {
              S.xp += Math.round(S.xpNext * 0.65);
              floatText(picker.x, picker.y - 28, '神秘空投 · 加速衰退!', '#ffd166', true);
            } else {
              chestTrigger = true;
              floatText(picker.x, picker.y - 28, '神秘空投 +500', '#ffd166', true);
            }
            emit('chest', {});
          } else {
            S.xp += g.v * picker.xpGainMult * rankXpBonus; emit('pickup', { v: g.v });
            if (picker.heroPerk === 'gemini_pro') {
              picker.gemPulseAcc = (picker.gemPulseAcc || 0) + 1;
              if (picker.gemPulseAcc >= 25) {
                picker.gemPulseAcc -= 25;
                compact(S.ebullets, b => (b.x - picker.x) ** 2 + (b.y - picker.y) ** 2 > 240 * 240);
                pushNova({ x: picker.x, y: picker.y, r: 14, maxR: 240, dmg: effDmg(picker) * 2.2, color: '#c084fc', src: 'nova', ownerIdx: picker.id - 1, hit: new Set() });
                floatText(picker.x, picker.y - 26, '🌟 Pro 上下文脉冲!', '#c084fc', true);
                emit('nova', {});
              }
            }
          }
        }
      }
      compact(S.gems, g => !g.dead);

      compact(S.enemies, e => !e.dead);
      if (spawnQueue.length) { for (const e of spawnQueue) S.enemies.push(e); spawnQueue.length = 0; }
      S.score += dt * 2;
      checkAchievements();
      updateFx(dt);

      if (chestTrigger && S.phase === 'play' && !GM.fallenGenius) {
        if (GM.autoRandomBuild) {
          for (const pl of S.players) if (!pl.downed) applyRandomSkillFor(pl, true);
          checkAchievements();
        } else if (S.coop) {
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
      for (const em of S.emotes) {
        em.life -= dt;
        const own = S.players.find(p => p.id === em.playerId);
        if (own) { em.x = own.x; em.y = own.y; }
      }
      compact(S.emotes, em => em.life > 0);
      S.shake *= Math.exp(-dt * 10);
    }

    function chooseFor(playerIdx, i) {
      const pl = S.players[playerIdx || 0];
      if (!pl) return false;
      const list = S.coop ? pl.pendingChoices : (S.phase === 'levelup' ? S.choices : null);
      if (!list || !list[i]) return false;
      const c = list[i];
      if (GM.fallenGenius) {
        if (!c.degrade) return false;
        const info = degradeSkillById(pl, c.id);
        if (!info) return false;
        const prevLv = S.level;
        const remPts = Object.values(P.upgradeLevels || {}).reduce((a, b) => a + (b | 0), 0);
        S.level = Math.max(1, 1 + remPts);
        S.xpNext = fallenDegradeXp(S.level);
        degradeAllEnemies(prevLv, S.level);
        floatText(pl.x, pl.y - 34, `⬇ LV.${S.level} · ${info.icon}${info.name} ${info.oldLv}→${info.newLv || '归零'}`, '#f0abfc', true);
        emit('fallenDegrade', {
          level: S.level,
          skillId: info.id,
          skillName: info.name,
          skillIcon: info.icon,
          oldLv: info.oldLv,
          newLv: info.newLv,
          remainingPts: remPts,
          playerId: pl.id,
        });
        if (S.level <= 1 || remPts <= 0) {
          S.level = 1;
          for (const pp of S.players) { wipePlayerSkills(pp); pp.pendingChoices = null; pp.pendingLevels = 0; }
          S.choices = null;
          S.enemies.length = 0; spawnQueue.length = 0; S.ebullets.length = 0; S.hazards.length = 0; S.cages.length = 0;
          S.phase = 'victory'; S.victory = true; S.score += 15000;
          checkAchievements();
          emit('victory', { mode: 'fallen_genius', time: S.time, kills: S.kills });
          return true;
        }
        if (S.coop) {
          if (pl.pendingLevels > 0) {
            pl.pendingLevels--;
            pl.pendingChoices = rollDegradeChoicesFor(pl);
          } else {
            pl.pendingChoices = null;
          }
          if (pl === P) S.choices = pl.pendingChoices;
          checkAchievements();
          return true;
        }
        S.choices = null; S.phase = 'play';
        checkAchievements();
        checkLevel();
        return true;
      }
      const jp = JACKPOT_UPGRADES.find(x => x.id === c.id);
      if (jp) {
        applyJackpot(pl, jp);
      } else {
        const u = c.id === 'heal'
          ? HEAL_UPGRADE
          : (UPGRADES.find(x => x.id === c.id)
            || EVOLUTIONS.find(x => x.id === c.id)
            || OVERCLOCK_UPGRADES.find(x => x.id === c.id));
        if (!u) return false;
        u.apply(pl);
        pl.upgradeLevels[u.id] = (pl.upgradeLevels[u.id] || 0) + 1;
      }
      const evType = jp ? (pl.upgradeLevels[c.id] > 0) : false;
      const pickedEvo = !jp && c.rarity === 'evo';
      if (S.coop) {
        if (pl.pendingLevels > 0) {
          pl.pendingLevels--;
          pl.pendingChoices = rollChoicesFor(pl, false);
        } else {
          pl.pendingChoices = null;
        }
        if (pl === P) S.choices = pl.pendingChoices;
        emit('pick', { id: c.id, evo: pickedEvo || evType, jackpot: !!jp, playerId: pl.id });
        checkAchievements();
        return true;
      }
      S.choices = null; S.phase = 'play';
      emit('pick', { id: c.id, evo: pickedEvo || evType, jackpot: !!jp });
      checkAchievements();
      checkLevel();
      return true;
    }

    function rerollFor(playerIdx) {
      const pl = S.players[playerIdx || 0];
      if (!pl) return false;
      if (GM.fallenGenius) {
        const distinctCnt = Object.keys(pl.upgradeLevels || {}).filter(k => (pl.upgradeLevels[k] || 0) > 0).length;
        if (distinctCnt <= 3) return false;
        if (S.coop) {
          if (!pl.pendingChoices) return false;
          const prevIds = pl.pendingChoices.map(x => x.id);
          pl.pendingChoices = rollDegradeChoicesFor(pl, prevIds);
          if (pl === P) S.choices = pl.pendingChoices;
          emit('reroll', { playerId: pl.id, degrade: true });
          return true;
        }
        if (S.phase !== 'levelup' || !S.choices) return false;
        const prevIds = S.choices.map(x => x.id);
        S.choices = rollDegradeChoicesFor(P, prevIds);
        emit('reroll', { degrade: true });
        return true;
      }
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
        seed: S.seed, heroId: S.heroId, relicId: S.relicId, dailyChallenge: S.dailyChallenge, gameMode: S.gameMode, difficulty: S.difficulty,
        spawnRadius: S.spawnRadius, coop: S.coop, stage: S.stage, enabledEnemySkills: S.enabledEnemySkills.slice(),
        time: S.time, phase: S.phase, kills: S.kills, score: S.score,
        level: S.level, xp: S.xp, xpNext: S.xpNext,
        combo: S.combo, comboTimer: S.comboTimer, maxCombo: S.maxCombo, styleRank: S.styleRank, rerolls: S.rerolls,
        choices: cloneChoices(S.choices),
        spawnAcc: S.spawnAcc, bossTimer: S.bossTimer, bossCount: S.bossCount,
        swarmTimer: S.swarmTimer, eliteTimer: S.eliteTimer,
        anomalyTimer: S.anomalyTimer, anomalyIdx: S.anomalyIdx,
        structTimer: S.structTimer, structIdx: S.structIdx, structuresUsed: S.structuresUsed, timeSlowTimer: S.timeSlowTimer,
        killCounts: Object.assign({}, S.killCounts),
        credits: S.credits, merchant: S.merchant ? Object.assign({}, S.merchant, { items: S.merchant.items.map(it => Object.assign({}, it)) }) : null,
        merchantTimer: S.merchantTimer, merchantBuys: S.merchantBuys,
        dpsHistory: S.dpsHistory.slice(), curDps: S.curDps, peakDps: S.peakDps,
        bounty: S.bounty ? Object.assign({}, S.bounty) : null,
        bountyTimer: S.bountyTimer, bountyIdx: S.bountyIdx, bountiesDone: S.bountiesDone, bountyDmgBuff: S.bountyDmgBuff,
        broadcastTimer: S.broadcastTimer, broadcastIdx: S.broadcastIdx,
        broadcastPing: S.broadcastPing ? Object.assign({}, S.broadcastPing) : null,
        zone: S.zone ? Object.assign({}, S.zone) : null,
        meteorRain: S.meteorRain ? Object.assign({}, S.meteorRain) : null,
        structures: S.structures.filter(st => !st.dead).map(st => Object.assign({}, st)),
        dmgStats: Object.assign({}, S.dmgStats),
        reflectedCount: S.reflectedCount, beaconsDone: S.beaconsDone,
        goldfishKilled: S.goldfishKilled, bossesKilled: S.bossesKilled,
        nextId: S.nextId, openingSpawned: !!S.openingSpawned,
        players: S.players.map(pl => Object.assign({}, pl, {
          upgradeLevels: Object.assign({}, pl.upgradeLevels),
          pendingChoices: cloneChoices(pl.pendingChoices),
          blades: (pl.blades || []).map(x => Object.assign({}, x)),
          aegisPlates: (pl.aegisPlates || []).map(x => Object.assign({}, x)),
          drones: (pl.drones || []).map(x => Object.assign({}, x)),
          turrets: (pl.turrets || []).map(x => Object.assign({}, x)),
          bombers: (pl.bombers || []).map(x => Object.assign({}, x)),
          mechaGuards: (pl.mechaGuards || []).map(x => Object.assign({}, x)),
        })),
        enemies: S.enemies.filter(e => !e.dead).map(e => Object.assign({}, e)),
        bullets: S.bullets.filter(b => b.life > 0).map(b => Object.assign({}, b, { hit: Array.isArray(b.hit) ? b.hit.slice() : [] })),
        ebullets: S.ebullets.filter(b => b.life > 0).map(b => Object.assign({}, b)),
        hazards: S.hazards.filter(h => h.timer > 0).map(h => Object.assign({}, h)),
        cages: (S.cages || []).filter(cg => cg.hp > 0 && cg.timer > 0).map(cg => Object.assign({}, cg, { trappedIds: (cg.trappedIds || []).slice() })),
        clones: (S.clones || []).map(cl => Object.assign({}, cl)),
        slashes: (S.slashes || []).map(sl => Object.assign({}, sl, { hit: (sl.hit || []).slice() })),
        plasmaOrbs: (S.plasmaOrbs || []).map(o => Object.assign({}, o)),
        cagesSurvived: S.cagesSurvived || 0,
        mobCageCd: +(S.mobCageCd || 0).toFixed(2),
        skillsStripped: S.skillsStripped || 0,
        firewallBlocks: S.firewallBlocks || 0,
        clonesSpawned: S.clonesSpawned || 0,
        slashesFired: S.slashesFired || 0,
        dashCageBreaks: S.dashCageBreaks || 0,
        campaignStage: S.campaignStage || 0,
        campaignRuleId: S.campaignRule ? S.campaignRule.id : '',
        stageKills: S.stageKills || 0,
        stageGoalKills: S.stageGoalKills || 0,
        stageBossSpawned: !!S.stageBossSpawned,
        sandboxBossIdx: S.sandboxBossIdx || 0,
        victory: !!S.victory,
        reviveCount: S.reviveCount || 0,
        fateTimer: +(S.fateTimer || 0).toFixed(2),
        fateWarned: !!S.fateWarned,
        lastFateKind: S.lastFateKind || '',
        fateSawMax: !!S.fateSawMax,
        fateSawZero: !!S.fateSawZero,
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
        'time', 'stage', 'phase', 'kills', 'score', 'level', 'xp', 'xpNext',
        'combo', 'comboTimer', 'maxCombo', 'styleRank', 'rerolls', 'spawnAcc', 'bossTimer',
        'bossCount', 'swarmTimer', 'eliteTimer', 'anomalyTimer', 'anomalyIdx',
        'structTimer', 'structIdx', 'structuresUsed', 'timeSlowTimer',
        'credits', 'merchantTimer', 'merchantBuys', 'curDps', 'peakDps',
        'bountyTimer', 'bountyIdx', 'bountiesDone', 'bountyDmgBuff',
        'broadcastTimer', 'broadcastIdx', 'metaTokenMult',
        'victory', 'reviveCount', 'fateTimer', 'fateWarned', 'lastFateKind', 'fateSawMax', 'fateSawZero',
        'cagesSurvived', 'mobCageCd', 'skillsStripped', 'firewallBlocks', 'clonesSpawned', 'slashesFired', 'dashCageBreaks', 'campaignStage', 'stageKills', 'stageGoalKills', 'stageBossSpawned', 'sandboxBossIdx',
        'reflectedCount', 'beaconsDone', 'goldfishKilled', 'bossesKilled', 'nextId', 'spawnRadius', 'openingSpawned',
      ];
      for (const k of scalarKeys) if (data[k] !== undefined) S[k] = data[k];
      if (data.campaignRuleId) S.campaignRule = CAMPAIGN_RULES.find(r => r.id === data.campaignRuleId) || CAMPAIGN_RULES[0];
      S.cages = Array.isArray(data.cages) ? data.cages.map(cg => Object.assign({}, cg, { trappedIds: (cg.trappedIds || []).slice() })) : [];
      S.clones = Array.isArray(data.clones) ? data.clones.map(cl => Object.assign({}, cl)) : [];
      S.slashes = Array.isArray(data.slashes) ? data.slashes.map(sl => Object.assign({}, sl, { hit: (sl.hit || []).slice() })) : [];
      S.plasmaOrbs = Array.isArray(data.plasmaOrbs) ? data.plasmaOrbs.map(o => Object.assign({}, o)) : [];
      S.choices = Array.isArray(data.choices) ? data.choices.map(c => Object.assign({}, c)) : null;
      S.broadcastPing = data.broadcastPing ? Object.assign({}, data.broadcastPing) : null;
      S.zone = data.zone ? Object.assign({}, data.zone) : null;
      S.meteorRain = data.meteorRain ? Object.assign({}, data.meteorRain) : null;
      S.bounty = data.bounty ? Object.assign({}, data.bounty) : null;
      S.killCounts = data.killCounts ? Object.assign({}, data.killCounts) : {};
      S.dpsHistory = Array.isArray(data.dpsHistory) ? data.dpsHistory.slice(-120) : [];
      S.merchant = data.merchant ? Object.assign({}, data.merchant, { items: (data.merchant.items || []).map(it => Object.assign({}, it)) }) : null;
      if (data.dmgStats) S.dmgStats = Object.assign({ main: 0, orbit: 0, chain: 0, nova: 0, aegis: 0, meteor: 0, ult: 0, drone: 0, mecha: 0, poison: 0 }, data.dmgStats);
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
            turrets: (sp.turrets || []).map(x => Object.assign({}, x)),
            bombers: (sp.bombers || []).map(x => Object.assign({}, x)),
            mechaGuards: (sp.mechaGuards || []).map(x => Object.assign({}, x)),
          });
        }
      }
      S.upgradeLevels = P.upgradeLevels;
      S.rerolls = P.rerolls;
      S.enemies = Array.isArray(data.enemies) ? data.enemies.map(e => Object.assign({ dead: false }, e, { dead: false })) : [];
      S.boss = S.enemies.find(e => e.boss) || null;
      S.bullets = Array.isArray(data.bullets) ? data.bullets.map(b => Object.assign({}, b, { hit: Array.isArray(b.hit) ? b.hit.slice() : [] })) : [];
      S.ebullets = Array.isArray(data.ebullets) ? data.ebullets.map(b => Object.assign({}, b)) : [];
      S.hazards = Array.isArray(data.hazards) ? data.hazards.map(h => Object.assign({}, h)) : [];
      S.gems = Array.isArray(data.gems) ? data.gems.map(g => Object.assign({ dead: false }, g, { dead: false })) : [];
      S.novas = Array.isArray(data.novas) ? data.novas.map(n => Object.assign({}, n, { hit: new Set(Array.isArray(n.hit) ? n.hit : []) })) : [];
      S.strikes = Array.isArray(data.strikes) ? data.strikes.map(st => Object.assign({}, st)) : [];
      S.beams = Array.isArray(data.beams) ? data.beams.map(bm => Object.assign({}, bm)) : [];
      S.bolts = Array.isArray(data.bolts) ? data.bolts.map(bo => Object.assign({}, bo)) : [];
      S.structures = Array.isArray(data.structures) ? data.structures.map(st => Object.assign({ dead: false }, st, { dead: false })) : [];
      S.particles.length = 0;
      S.texts.length = 0;
      return true;
    }
    if (sd) applySaveData(sd);
    if (GM.campaign && !sd) startCampaignStage(1, opts.campaignRule);
    if (GM.fallenGenius && !sd) {
      S.level = FALLEN_START_LEVEL;
      S.xp = 0;
      S.xpNext = fallenDegradeXp(FALLEN_START_LEVEL);
      for (const pl of S.players) applyMaxBuild(pl);
    }

    function buyMerchant(itemIdx, playerIdx) {
      if (GM.fallenGenius || !S.merchant || !Array.isArray(S.merchant.items)) return false;
      const item = S.merchant.items[itemIdx];
      if (!item || item.bought || S.credits < item.cost) return false;
      const pl = S.players[playerIdx || 0] || P;
      S.credits -= item.cost;
      item.bought = true;
      S.merchantBuys++;
      if (item.id === 'merc_heal') {
        pl.antiHealTimer = 0; pl.curseSlowTimer = 0; pl.jamTimer = 0; pl.reverseTimer = 0; pl.blindTimer = 0; pl.rootTimer = 0; pl.silenceTimer = 0;
        pl.hp = Math.min(pl.maxHp, pl.hp + pl.maxHp * 0.8);
        pl.shield = Math.max(pl.shield, pl.maxShield);
        pl.iframes = Math.max(pl.iframes, 2.0);
      } else if (item.id === 'merc_evo_boost') {
        const pool = UPGRADES.filter(u => (pl.upgradeLevels[u.id] || 0) > 0 && (pl.upgradeLevels[u.id] || 0) < u.max);
        if (pool.length) {
          const u = pool[(rand() * pool.length) | 0];
          u.apply(pl);
          pl.upgradeLevels[u.id] = (pl.upgradeLevels[u.id] || 0) + 1;
        } else pl.dmg *= 1.18;
      } else if (item.id === 'merc_reroll_pack') {
        pl.rerolls += 3; if (pl === P) S.rerolls = pl.rerolls;
        pl.maxShield += 30; pl.shield += 30;
      } else if (item.id === 'merc_curse_power') {
        pl.dmg *= 1.24; pl.critChance += 0.08;
        pl.hp = Math.max(1, pl.hp * 0.75);
      } else if (item.id === 'merc_ult_battery') {
        pl.ultCd = 0; pl.ultCdMax *= 0.92;
      } else if (item.id === 'merc_shield_matrix') {
        pl.maxShield += 80; pl.shield = Math.max(pl.shield, pl.maxShield); pl.shieldRegenMult *= 1.22;
      } else if (item.id === 'merc_gamble_box') {
        if (rand() < 0.75) {
          const pool = UPGRADES.filter(u => (pl.upgradeLevels[u.id] || 0) < u.max);
          for (let k = 0; k < 2 && pool.length; k++) {
            const u = pool[(rand() * pool.length) | 0];
            if ((pl.upgradeLevels[u.id] || 0) < u.max) { u.apply(pl); pl.upgradeLevels[u.id] = (pl.upgradeLevels[u.id] || 0) + 1; }
          }
        } else {
          const [ex, ey] = ringPos(0);
          spawnEnemy('charger', ex, ey, true);
        }
      } else if (item.id === 'merc_orbital_sat') {
        pl.orbitalSatLevel = Math.min(3, (pl.orbitalSatLevel || 0) + 1);
        pl.orbitalSatCd = 0.2;
      } else if (item.id === 'merc_chrono_field') {
        pl.chronoFieldLevel = Math.min(3, (pl.chronoFieldLevel || 0) + 1);
        pl.chronoFieldCd = Math.max(6.5, 11.0 - (pl.chronoFieldLevel - 1) * 1.5);
        S.timeSlowTimer = Math.max(S.timeSlowTimer || 0, 3.2);
        pl.chronoBuffTimer = 3.2;
      } else if (item.id === 'merc_aegis_overlord') {
        pl.obsidianMatrixLevel = Math.min(3, (pl.obsidianMatrixLevel || 0) + 1);
        pl.maxShield += 85; pl.shield = Math.max(pl.shield, pl.maxShield);
        pl.firewallLevel = Math.max(pl.firewallLevel || 0, 1);
        pl.firewallCharges = Math.min(4, (pl.firewallCharges || 0) + 2);
      } else if (item.id === 'merc_evo_catalyst') {
        const evoPool = EVOLUTIONS.filter(ev => !(pl.upgradeLevels[ev.id] || 0) && Object.entries(ev.req).every(([k, need]) => (pl.upgradeLevels[k] || 0) >= need));
        if (evoPool.length) {
          const ev = evoPool[(rand() * evoPool.length) | 0];
          ev.apply(pl);
          pl.upgradeLevels[ev.id] = 1;
          floatText(pl.x, pl.y - 46, `🧬 催化觉醒: ${ev.name}!`, '#fde047', true);
        } else {
          const uPool = UPGRADES.filter(u => (pl.upgradeLevels[u.id] || 0) > 0 && (pl.upgradeLevels[u.id] || 0) < u.max);
          if (uPool.length) {
            const u = uPool[(rand() * uPool.length) | 0];
            const steps = Math.min(2, u.max - (pl.upgradeLevels[u.id] || 0));
            for (let k = 0; k < steps; k++) { u.apply(pl); pl.upgradeLevels[u.id] = (pl.upgradeLevels[u.id] || 0) + 1; }
          } else {
            pl.dmg *= 1.32; pl.multishot += 1;
          }
        }
      } else if (item.id === 'merc_emp_nuke') {
        S.ebullets.length = 0;
        S.cages.length = 0;
        for (const e of S.enemies) {
          if (e.dead) continue;
          if (e.boss) {
            e.shieldHp = 0;
            e.frostTimer = Math.max(e.frostTimer || 0, 4.0);
            damage(e, e.maxHp * 0.18, 0, 0, true, 'ult', pl);
          } else {
            damage(e, e.maxHp * 0.65, 0, 0, true, 'ult', pl);
          }
        }
        pushNova({ x: pl.x, y: pl.y, r: 24, maxR: 520, dmg: effDmg(pl) * 4.5, color: '#ffd166', src: 'ult', ownerIdx: pl.id - 1, hit: new Set() });
        pl.overdrive = Math.max(pl.overdrive || 0, 6.0);
        S.shake = Math.max(S.shake, 22);
      }
      pl.iframes = Math.max(pl.iframes, 1.2);
      burst(pl.x, pl.y, '#ffd166', 24, 240);
      floatText(pl.x, pl.y - 28, `🛒 购入: ${item.name}`, '#ffd166', true);
      emit('merchantBuy', { id: item.id, name: item.name, playerId: pl.id });
      checkAchievements();
      return true;
    }
    function rerollMerchant() {
      if (!S.merchant || (S.credits || 0) < 20) return false;
      S.credits -= 20;
      S.merchant.items = rollMerchantStock();
      floatText(P.x, P.y - 32, '🔄 黑市货架已刷新!', '#7df9ff', true);
      emit('merchantBuy', { id: 'reroll', name: '黑市刷新货架', playerId: P.id });
      return true;
    }
    function grantShopGrace(playerIdx) {
      const pl = S.players[playerIdx || 0] || P;
      if (pl && !pl.downed) pl.iframes = Math.max(pl.iframes, 1.4);
    }

    const choose = i => chooseFor(0, i);
    const reroll = () => rerollFor(0);

    const stripSkill = (playerIdx, fullWipe) => stripPlayerSkill(S.players[playerIdx || 0] || P, !!fullWipe);

    function triggerEmote(playerIdx, text, color) {
      const pl = S.players[playerIdx || 0] || P;
      if (!pl || !text) return false;
      const cleanText = String(text).slice(0, 28);
      const c = color || (HEROES[pl.heroId] && HEROES[pl.heroId].color) || '#00f5d4';
      S.emotes.push({ id: S.nextId++, playerId: pl.id, x: pl.x, y: pl.y - 44, text: cleanText, color: c, life: 2.6, max: 2.6 });
      if (S.emotes.length > 16) S.emotes.shift();
      emit('emote', { playerId: pl.id, text: cleanText, color: c });
      return true;
    }

    function sandboxAction(action) {
      if (!GM.sandbox) return false;
      if (action === 'dummy') {
        const dummies = S.enemies.filter(e => e.dummy && !e.dead);
        if (dummies.length >= 6) {
          const idx = S.enemies.indexOf(dummies[0]);
          if (idx >= 0) S.enemies.splice(idx, 1);
        }
        const pos = { x: P.x + Math.cos(P.aim) * 190, y: P.y + Math.sin(P.aim) * 190 };
        clampArena(pos, 70);
        const d = spawnEnemy('dummy', pos.x, pos.y, false);
        if (d) {
          const qi = spawnQueue.indexOf(d);
          if (qi >= 0) { spawnQueue.splice(qi, 1); S.enemies.push(d); }
          floatText(d.x, d.y - 38, '🎯 全息木桩就位', '#38bdf8', true);
          return true;
        }
        return false;
      }
      if (action === 'levelup') {
        S.xp += S.xpNext;
        checkLevel();
        return true;
      }
      if (action === 'maxbuild') {
        for (const u of UPGRADES) {
          while ((P.upgradeLevels[u.id] || 0) < Math.min(u.max, 3)) {
            u.apply(P);
            P.upgradeLevels[u.id] = (P.upgradeLevels[u.id] || 0) + 1;
          }
        }
        for (const ev of EVOLUTIONS) {
          if ((P.upgradeLevels[ev.id] || 0) <= 0) {
            ev.apply(P);
            P.upgradeLevels[ev.id] = 1;
          }
        }
        S.upgradeLevels = P.upgradeLevels;
        P.hp = P.maxHp; P.shield = Math.max(P.shield, P.maxShield);
        floatText(P.x, P.y - 38, '🌟 全 15 觉醒满配启动!', '#ffd166', true);
        return true;
      }
      if (action === 'boss') {
        const idx = (S.sandboxBossIdx || 0) % 4;
        S.sandboxBossIdx = idx + 1;
        const ba = P.aim + 0.3, bd = 340;
        const bPos = { x: P.x + Math.cos(ba) * bd, y: P.y + Math.sin(ba) * bd };
        clampArena(bPos, 110);
        const b = spawnEnemy('boss', bPos.x, bPos.y, false);
        if (b) {
          b.bossVariant = idx + 1;
          b.color = b.bossVariant === 2 ? '#c77dff' : (b.bossVariant === 4 ? '#00f5d4' : (b.bossVariant === 3 ? '#ff0040' : '#ff2a54'));
          const qi = spawnQueue.indexOf(b);
          if (qi >= 0) { spawnQueue.splice(qi, 1); S.enemies.push(b); }
          S.boss = b; S.bossCount++;
          floatText(b.x, b.y - 48, `👹 沙盒 Boss V${b.bossVariant} 降临!`, b.color, true);
          return true;
        }
        return false;
      }
      if (action === 'wave') {
        const types = ['grunt', 'runner', 'spitter', 'charger', 'sniper', 'splitter', 'shielder', 'tank'];
        for (let i = 0; i < 14; i++) {
          const a = (Math.PI * 2 * i) / 14 + rr(-0.15, 0.15), d = rr(270, 420);
          const pos = { x: P.x + Math.cos(a) * d, y: P.y + Math.sin(a) * d };
          clampArena(pos, 70);
          const e = spawnEnemy(types[i % types.length], pos.x, pos.y, i === 0);
          if (e) {
            const qi = spawnQueue.indexOf(e);
            if (qi >= 0) { spawnQueue.splice(qi, 1); S.enemies.push(e); }
          }
        }
        floatText(P.x, P.y - 38, '🌊 沙盒敌潮投送 x14', '#ff7b72', true);
        return true;
      }
      if (action === 'merchant') {
        const picked = rollMerchantStock();
        const mp = { x: P.x + Math.cos(P.aim) * 165, y: P.y + Math.sin(P.aim) * 165 };
        clampArena(mp, 150);
        S.credits = (S.credits || 0) + 600;
        S.merchant = { x: mp.x, y: mp.y, r: 128, ttl: 60, maxTtl: 60, safeTimer: 0, safeMax: 4.5, safeUsed: false, near: false, items: picked };
        emit('merchant', { title: '沙盒黑市补给空降', desc: '+600 Credits，靠近按 [B] 测试黑市道具！' });
        return true;
      }
      if (action === 'cage') {
        spawnCage(P.x, P.y, 130, 6.5, 420, '#ff2a54');
        floatText(P.x, P.y - 44, '⛓ 禁锢囚笼测试!', '#ff2a54', true);
        return true;
      }
      if (action === 'jackpot') {
        const jPos = { x: P.x + Math.cos(P.aim) * 120, y: P.y + Math.sin(P.aim) * 120 };
        clampArena(jPos, 80);
        dropGem(jPos.x, jPos.y, 1, 'jackpot_orb', { ttl: 40 });
        floatText(jPos.x, jPos.y - 28, '🎰 豪赌盲盒球已投放!', '#ffd166', true);
        return true;
      }
      if (action === 'god') {
        P.godMode = !P.godMode;
        if (P.godMode) { P.hp = P.maxHp; P.shield = Math.max(P.shield, P.maxShield); }
        floatText(P.x, P.y - 36, P.godMode ? '🛡 沙盒无敌 ON' : '🛡 沙盒无敌 OFF', '#00f5d4', true);
        return true;
      }
      if (action === 'clear') {
        S.enemies.length = 0; spawnQueue.length = 0; S.ebullets.length = 0; S.hazards.length = 0; S.cages.length = 0; S.boss = null;
        floatText(P.x, P.y - 36, '🧹 全场清空', '#94a3b8', true);
        return true;
      }
      return false;
    }

    return { state: S, update, choose, reroll, chooseFor, rerollFor, buyMerchant, rerollMerchant, grantShopGrace, triggerFateTwist, stripSkill, spawnCage, triggerEmote, sandboxAction, exportSave, rand };
  }

  // 演示 / 测试 / AI 搭档 / 60FPS 弹道闪避托管用自动驾驶
  function autopilotFor(S, pl) {
    pl = pl || S.player;
    if (pl.downed) return { mx: 0, my: 0, dash: false, shield: false, ult: false };
    let fx = 0, fy = 0, danger = false, bulletDanger = false, nearBullets = 0;
    for (const e of S.enemies) {
      const dx = pl.x - e.x, dy = pl.y - e.y, d2 = dx * dx + dy * dy;
      const R = e.boss ? 420 : (e.miniBoss ? 255 : (e.charger && (e.windup > 0 || e.charge > 0) ? 270 : 205));
      if (d2 < R * R && d2 > 1) {
        const d = Math.sqrt(d2), w = (R - d) / R * (e.boss ? 3.2 : (e.miniBoss ? 1.45 : 1));
        fx += dx / d * w * w * 3.4; fy += dy / d * w * w * 3.4;
        if (d < e.r + pl.r + 30) danger = true;
      }
      // 躲避冲锋与瞬移突袭航线
      if ((e.charger && (e.windup > 0 || e.charge > 0)) || (e.boss && e.blinkWarn > 0)) {
        const cvx = e.cvx || ((e.blinkTx || pl.x) - e.x);
        const cvy = e.cvy || ((e.blinkTy || pl.y) - e.y);
        const cvLen = Math.hypot(cvx, cvy);
        if (cvLen > 1 && d2 < 420 * 420) {
          const ux = cvx / cvLen, uy = cvy / cvLen;
          const rx = pl.x - e.x, ry = pl.y - e.y;
          const proj = rx * ux + ry * uy;
          const signedPerp = -rx * uy + ry * ux;
          if (proj > -30 && proj < 380 && Math.abs(signedPerp) < 76) {
            const side = signedPerp >= 0 ? 1 : -1;
            const sw = (76 - Math.abs(signedPerp)) / 76 * 7.5;
            fx += -uy * side * sw; fy += ux * side * sw;
            if (Math.abs(signedPerp) < 38) danger = true;
          }
        }
      }
      // 躲避 Boss 十字旋转激光束
      if (e.boss && (e.laserWarmup > 0 || e.laserActive > 0)) {
        for (let k = 0; k < 4; k++) {
          const la = (e.laserAngle || 0) + k * Math.PI * 0.5;
          const lx = Math.cos(la), ly = Math.sin(la);
          const rx = pl.x - e.x, ry = pl.y - e.y;
          const proj = rx * lx + ry * ly;
          const signedPerp = -rx * ly + ry * lx;
          if (proj > 0 && proj < 480 && Math.abs(signedPerp) < 74) {
            const side = signedPerp >= 0 ? 1 : -1;
            const lw = (74 - Math.abs(signedPerp)) / 74 * 9.5;
            fx += -ly * side * lw; fy += lx * side * lw;
            if (e.laserActive > 0 && Math.abs(signedPerp) < 34) danger = true;
          }
        }
      }
    }
    // 真实弹道预测垂向闪避敌方子弹
    for (const b of S.ebullets) {
      const rx = pl.x - b.x, ry = pl.y - b.y;
      const d2 = rx * rx + ry * ry;
      if (d2 > 290 * 290) continue;
      if (d2 < 150 * 150) nearBullets++;
      const vx = b.vx || 0, vy = b.vy || 0, v2 = vx * vx + vy * vy;
      const safeR = pl.r + (b.r || 6) + 46;
      if (v2 > 1) {
        let t = (rx * vx + ry * vy) / v2;
        if (t < 0) t = 0;
        else if (t > 0.85) t = 0.85;
        const cx = b.x + vx * t, cy = b.y + vy * t;
        const ox = pl.x - cx, oy = pl.y - cy;
        const od2 = ox * ox + oy * oy;
        if (od2 < safeR * safeR) {
          const od = Math.sqrt(od2) || 0.001;
          let ex, ey;
          if (od < 4) {
            const vLen = Math.sqrt(v2);
            const px = -vy / vLen, py = vx / vLen;
            const dot = rx * px + ry * py;
            const s = dot >= 0 ? 1 : -1;
            ex = px * s; ey = py * s;
          } else {
            ex = ox / od; ey = oy / od;
          }
          const prioOrb = (b.stripSkill || b.snare) ? 1.85 : 1;
          const w = ((safeR - od) / safeR) * (1.2 + (0.85 - t) * 4.5) * prioOrb;
          fx += ex * w * 9.5; fy += ey * w * 9.5;
          if (t < 0.24 && od < pl.r + (b.r || 6) + 18) bulletDanger = true;
        }
      } else if (d2 < 140 * 140 && d2 > 1) {
        const d = Math.sqrt(d2), w = (140 - d) / 140;
        fx += rx / d * w * 6; fy += ry / d * w * 6;
      }
    }
    for (const hz of S.hazards) {
      const dx = pl.x - hz.x, dy = pl.y - hz.y, d2 = dx * dx + dy * dy, R = (hz.r || 74) + 64;
      if (d2 < R * R && d2 > 1) { const d = Math.sqrt(d2), w = (R - d) / R; fx += dx / d * w * 5.8; fy += dy / d * w * 5.8; danger = true; }
    }
    const downedMate = S.coop && S.players.find(o => o !== pl && o.downed);
    if (downedMate) {
      const d = Math.hypot(downedMate.x - pl.x, downedMate.y - pl.y) || 1;
      fx += (downedMate.x - pl.x) / d * 3.2; fy += (downedMate.y - pl.y) / d * 3.2;
    } else {
      let best = null, bd = 460 * 460;
      for (const g of S.gems) {
        if (g.negative && !g.mimic) {
          const tdx = pl.x - g.x, tdy = pl.y - g.y, td2 = tdx * tdx + tdy * tdy;
          if (td2 < 120 * 120 && td2 > 1) {
            const td = Math.sqrt(td2), tw = (120 - td) / 120;
            fx += tdx / td * tw * 4.2; fy += tdy / td * tw * 4.2;
          }
          continue;
        }
        if (g.mimic || g.kind === 'jackpot_orb') continue;
        const d = (g.x - pl.x) ** 2 + (g.y - pl.y) ** 2;
        const prioPickup = (g.kind === 'chest' || g.kind === 'overdrive' || g.kind === 'magnet_orb' || g.kind === 'shield_cell' || g.kind === 'freeze_orb' || g.kind === 'nuke_orb' || g.kind === 'ult_orb');
        const effD = prioPickup ? d * 0.25 : d;
        if (effD < bd) { bd = effD; best = g; }
      }
      if (best && !bulletDanger && !danger) {
        const d = Math.hypot(best.x - pl.x, best.y - pl.y) || 1;
        fx += (best.x - pl.x) / d * 0.85; fy += (best.y - pl.y) / d * 0.85;
      }
      if (S.zone && !danger && !bulletDanger && !S.boss) {
        const d = Math.hypot(S.zone.x - pl.x, S.zone.y - pl.y) || 1;
        fx += (S.zone.x - pl.x) / d * 1.5; fy += (S.zone.y - pl.y) / d * 1.5;
      } else if (!danger && !bulletDanger && !S.boss) {
        const gf = S.enemies.find(e => e.golden && !e.dead);
        if (gf) {
          const d = Math.hypot(gf.x - pl.x, gf.y - pl.y) || 1;
          if (d < 480) { fx += (gf.x - pl.x) / d * 1.2; fy += (gf.y - pl.y) / d * 1.2; }
        }
      }
    }
    fx += -fy * 0.22; fy += fx * 0.22;
    const distOrigin = Math.hypot(pl.x, pl.y);
    if (distOrigin > ARENA_R - 240 && distOrigin > 1) {
      const pullIn = Math.min(8, (distOrigin - (ARENA_R - 240)) / 40);
      fx += -pl.x / distOrigin * pullIn;
      fy += -pl.y / distOrigin * pullIn;
    }
    if (pl.reverseTimer > 0) { fx = -fx; fy = -fy; }
    const L = Math.hypot(fx, fy);
    const shield = pl.aegisCd <= 0 && (bulletDanger || nearBullets >= 3 || danger || !!downedMate || S.enemies.length >= 22 || pl.hp < pl.maxHp * 0.72);
    const ult = pl.ultCd <= 0 && (S.enemies.length >= 16 || !!S.boss || pl.hp < pl.maxHp * 0.6);
    return { mx: L > 0.05 ? fx / L : 0, my: L > 0.05 ? fy / L : 0, dash: bulletDanger || danger, shield, ult };
  }
  const autopilot = S => autopilotFor(S, S.player);

  function autoChoose(game, playerIdx) {
    playerIdx = playerIdx || 0;
    const S = game.state;
    const prio = [
      'evo_rail', 'evo_storm', 'evo_blades', 'evo_nova', 'evo_aegis', 'evo_bastion', 'evo_meteor', 'evo_frost',
      'evo_mecha_swarm', 'evo_fortress_mech', 'evo_mecha_command', 'evo_plague_nova', 'evo_ult_apocalypse', 'evo_phantom_army', 'evo_void_reaper', 'evo_dash_breaker',
      'multi', 'rate', 'dmg', 'singularity', 'omni_shield', 'bastion', 'berserk', 'thorns', 'vamp', 'frost', 'execute',
      'aegis', 'drone', 'turret', 'bomber_bot', 'mecha_guard', 'mecha_overclock', 'poison_core', 'phase_clone', 'void_blade', 'overcharge_orb', 'protocol_firewall', 'phase_dash', 'blink_counter',
      'orbit', 'nova', 'shield_nova', 'shield', 'hp', 'pierce', 'chain', 'meteor', 'ricochet', 'gravity', 'phoenix', 'ult_core', 'ult_amp', 'ult_echo', 'crit', 'vision', 'regen', 'magnet', 'speed',
      'overclock_dmg', 'overclock_haste', 'overclock_crit', 'overclock_true', 'overclock_shield', 'overclock_vamp', 'overclock_swarm', 'overclock_ult', 'overclock_aura', 'overclock_speed', 'heal',
    ];
    const pl = S.players[playerIdx];
    const cs = S.coop ? (pl && pl.pendingChoices) : S.choices;
    if (!cs || !cs.length) return false;
    if (cs[0].degrade) return S.coop ? game.chooseFor(playerIdx, 0) : game.choose(0);
    let bi = 0, bs = 1e9;
    cs.forEach((c, i) => { const s = prio.indexOf(c.id); if (s >= 0 && s < bs) { bs = s; bi = i; } });
    return S.coop ? game.chooseFor(playerIdx, bi) : game.choose(bi);
  }

  function serializeSnapshot(S) {
    return {
      t: +S.time.toFixed(2), st: S.stage || 1, ph: S.phase, k: S.kills, sc: Math.round(S.score),
      lv: S.level, xp: Math.round(S.xp), xn: S.xpNext, cb: S.combo, mc: S.maxCombo, sr: S.styleRank || 'D', bdn: S.bountiesDone || 0,
      diff: S.difficulty, rel: S.relicId || 'none', tsl: +(S.timeSlowTimer || 0).toFixed(2), dly: S.dailyChallenge ? { dt: S.dailyChallenge.date, m: S.dailyChallenge.mutatorId } : null,
      cr: S.credits || 0, dps: Math.round(S.curDps || 0), pdps: Math.round(S.peakDps || 0),
      cs: S.cagesSurvived || 0, sks: S.skillsStripped || 0,
      fwb: S.firewallBlocks || 0, cls: S.clonesSpawned || 0, slf: S.slashesFired || 0, dcb: S.dashCageBreaks || 0,
      cmp: S.campaignStage || 0, cmr: S.campaignRule ? S.campaignRule.id : '', stk: S.stageKills || 0, stg: S.stageGoalKills || 0, stbs: S.stageBossSpawned ? 1 : 0,
      vic: S.victory ? 1 : 0, rvc: S.reviveCount || 0, ftt: +(S.fateTimer || 0).toFixed(1), lfk: S.lastFateKind || '',
      clo: (S.clones || []).map(cl => [+cl.x.toFixed(1), +cl.y.toFixed(1), cl.heroId, +cl.ttl.toFixed(1), cl.maxTtl || 5.0, +(cl.aim || 0).toFixed(2)]),
      sla: (S.slashes || []).slice(0, 18).map(sl => [+sl.x.toFixed(1), +sl.y.toFixed(1), +sl.a.toFixed(2), +sl.r.toFixed(1), sl.maxR || sl.r, +sl.life.toFixed(2), sl.maxLife || sl.max || 0.52, sl.color || '#c084fc', (sl.evo || sl.reaper) ? 1 : 0]),
      plb: (S.plasmaOrbs || []).slice(0, 8).map(o => [+o.x.toFixed(1), +o.y.toFixed(1), o.r || 22, +o.life.toFixed(2), o.max || 5.0, o.color || '#38bdf8']),
      emt: (S.emotes || []).slice(0, 8).map(m => [m.playerId, +m.x.toFixed(1), +m.y.toFixed(1), m.text, m.color, +m.life.toFixed(2), m.max]),
      cgs: (S.cages || []).map(c => [c.id, +c.x.toFixed(1), +c.y.toFixed(1), c.r, +c.warmup.toFixed(2), +c.timer.toFixed(1), c.maxTimer, Math.round(c.hp), c.maxHp, c.color, c.fromBoss ? 1 : 0]),
      mer: S.merchant ? { x: +S.merchant.x.toFixed(1), y: +S.merchant.y.toFixed(1), r: S.merchant.r || 128, ttl: +S.merchant.ttl.toFixed(1), m: S.merchant.maxTtl, st: +(S.merchant.safeTimer || 0).toFixed(1), sm: S.merchant.safeMax || 4.5, su: S.merchant.safeUsed ? 1 : 0, n: S.merchant.near ? 1 : 0, it: S.merchant.items.map(i => [i.id, i.icon, i.name, i.cost, i.desc, i.bought ? 1 : 0, i.exclusive ? 1 : 0]) } : null,
      bt: +S.bossTimer.toFixed(1), bc: S.bossCount, bk: S.bossesKilled,
      bd: S.beaconsDone, gk: S.goldfishKilled, rc: S.reflectedCount, sh: +S.shake.toFixed(1),
      ds: S.dmgStats,
      ps: S.players.map(p => ({
        id: p.id, hid: p.heroId, perk: p.heroPerk || '', bot: p.bot ? 1 : 0, x: +p.x.toFixed(1), y: +p.y.toFixed(1),
        hp: +p.hp.toFixed(1), mhp: Math.round(p.maxHp), sh: +p.shield.toFixed(1), msh: Math.round(p.maxShield),
        aim: +p.aim.toFixed(2), ifr: p.iframes > 0 ? 1 : 0, down: p.downed ? 1 : 0, rvp: +p.reviveProgress.toFixed(2),
        ae: +p.aegisTimer.toFixed(2), aem: p.aegisMax, aec: +p.aegisCd.toFixed(2), aecm: p.aegisCdMax,
        uc: +p.ultCd.toFixed(2), ucm: p.ultCdMax, ulv: p.ultLevel || 0, uamp: p.ultAmpLevel || 0, uec: p.ultEchoLevel || 0, eu: p.evoUlt ? 1 : 0, dc: +p.dashCd.toFixed(2), dch: p.dashCharges || 0, dmc: p.dashMaxCharges || 1, dlv: p.dashLevel || 0, od: +p.overdrive.toFixed(1),
        fwc: p.firewallCharges || 0, fwl: p.firewallLevel || 0, gm: p.godMode ? 1 : 0,
        sb: p.sanctuaryTimer > 0 ? 1 : 0, cdm: p.claudeDomainTimer > 0 ? +p.claudeDomainTimer.toFixed(2) : 0,
        vis: p.visionLevel || 0, fov: +(p.fovMult || 1).toFixed(2),
        cs: +(p.curseSlowTimer || 0).toFixed(1), jm: +(p.jamTimer || 0).toFixed(1), sbT: +(p.shieldBoostTimer || 0).toFixed(1),
        rvT: +(p.reverseTimer || 0).toFixed(1), blT: +(p.blindTimer || 0).toFixed(1), ahT: +(p.antiHealTimer || 0).toFixed(1),
        rtT: +(p.rootTimer || 0).toFixed(1), slT: +(p.silenceTimer || 0).toFixed(1),
        ea: p.evoAegis ? 1 : 0, eb: p.evoBlades ? 1 : 0, efm: p.evoFortressMech ? 1 : 0, oa: +p.orbitAngle.toFixed(2),
        bl: p.blades.map(b => [+b.x.toFixed(1), +b.y.toFixed(1), +b.a.toFixed(2)]),
        pl: p.aegisPlates.map(a => [+a.x.toFixed(1), +a.y.toFixed(1), +a.a.toFixed(2)]),
        dr: p.drones.map(d => [+d.x.toFixed(1), +d.y.toFixed(1), +d.a.toFixed(2)]),
        tr: p.turrets.map(t => [+t.x.toFixed(1), +t.y.toFixed(1), +t.a.toFixed(2), +t.ttl.toFixed(1)]),
        bm: p.bombers.map(b => [+b.x.toFixed(1), +b.y.toFixed(1), +b.a.toFixed(2)]),
        mg: p.mechaGuards.map(m => [+m.x.toFixed(1), +m.y.toFixed(1), +m.a.toFixed(2)]),
        lvls: p.upgradeLevels, ch: p.pendingChoices, rr: p.rerolls, pend: p.pendingLevels,
      })),
      es: S.enemies.slice(0, 220).map(e => [
        e.id, e.type, +e.x.toFixed(1), +e.y.toFixed(1), Math.round(e.hp), Math.round(e.maxHp),
        Math.round(e.shieldHp), e.elite ? 1 : 0, e.boss ? 1 : 0, e.bossVariant || 0, e.flash > 0 ? 1 : 0,
        +(e.fleeTimer || 0).toFixed(1), +(e.laserWarmup || 0).toFixed(2), +(e.laserActive || 0).toFixed(2),
        +(e.laserAngle || 0).toFixed(2), e.windup > 0 ? 1 : 0, +(e.cvx || 0).toFixed(0), +(e.cvy || 0).toFixed(0), e.golden ? 1 : 0,
        e.frostTimer > 0 ? 1 : 0, e.enraged ? 1 : 0, Array.isArray(e.skills) ? e.skills.join(',') : '',
        +(e.hpLockTimer || 0).toFixed(1), +(e.blinkWarn || 0).toFixed(2), +(e.gravityWellTimer || 0).toFixed(1),
        +(e.poisonTimer || 0) > 0 ? 1 : 0, e.miniBoss ? 1 : 0, e.megaBoss ? 1 : 0, +(e.aimWarmup || 0).toFixed(2), +(e.aimAngle || 0).toFixed(2),
        +(e.reflectTimer || 0).toFixed(1), e.enemyLevel || 0,
      ]),
      bs: S.bullets.slice(0, 140).map(b => [+b.x.toFixed(1), +b.y.toFixed(1), +b.vx.toFixed(0), +b.vy.toFixed(0), b.shape, b.color]),
      ebs: S.ebullets.slice(0, 160).map(b => [+b.x.toFixed(1), +b.y.toFixed(1), b.r, b.stripSkill ? 2 : (b.snare ? 1 : 0)]),
      hzs: S.hazards.map(h => [+h.x.toFixed(1), +h.y.toFixed(1), h.r, +h.timer.toFixed(2), h.max, h.color]),
      gs: S.gems.slice(0, 180).map(g => [+g.x.toFixed(1), +g.y.toFixed(1), g.v, g.kind, g.negative ? 1 : 0, g.mimic ? 1 : 0, g.fakeKind || '']),
      bp: S.broadcastPing ? { x: +S.broadcastPing.x.toFixed(1), y: +S.broadcastPing.y.toFixed(1), c: S.broadcastPing.color, l: S.broadcastPing.label, t: +S.broadcastPing.timer.toFixed(1), m: S.broadcastPing.max } : null,
      nvs: S.novas.map(n => [+n.x.toFixed(1), +n.y.toFixed(1), +n.r.toFixed(1), n.maxR, n.color]),
      sts: S.strikes.map(s => [+s.x.toFixed(1), +s.y.toFixed(1), s.r, +s.timer.toFixed(2), s.max, s.color]),
      bms: S.beams.map(bm => [+bm.x.toFixed(1), +bm.y.toFixed(1), +bm.a.toFixed(2), bm.len, bm.w, +bm.life.toFixed(2), bm.max]),
      bls: S.bolts.map(bo => [+bo.x1.toFixed(1), +bo.y1.toFixed(1), +bo.x2.toFixed(1), +bo.y2.toFixed(1), +bo.life.toFixed(2), bo.seed, bo.color]),
      zn: S.zone ? { x: +S.zone.x.toFixed(1), y: +S.zone.y.toFixed(1), r: S.zone.r, p: +S.zone.progress.toFixed(2), n: S.zone.need, ttl: +S.zone.ttl.toFixed(1) } : null,
      strs: S.structures.filter(st => !st.dead).map(st => [st.id, st.kind, +st.x.toFixed(1), +st.y.toFixed(1), st.r, +st.progress.toFixed(2), st.need, +st.cd.toFixed(1), st.pairId || 0]),
      bty: S.bounty ? { k: S.bounty.kind, t: S.bounty.title, d: S.bounty.desc, p: S.bounty.progress, n: S.bounty.need, ttl: +S.bounty.ttl.toFixed(1), m: S.bounty.maxTtl, r: S.bounty.rewardText } : null,
    };
  }

  function applySnapshot(S, snap) {
    if (!snap || typeof snap !== 'object') return;
    S.time = snap.t; S.stage = snap.st || 1; S.phase = snap.ph; S.kills = snap.k; S.score = snap.sc;
    S.level = snap.lv; S.xp = snap.xp; S.xpNext = snap.xn; S.combo = snap.cb; S.maxCombo = snap.mc; S.styleRank = snap.sr || getStyleRank(snap.cb || 0); S.bountiesDone = snap.bdn || 0;
    S.bossTimer = snap.bt; S.bossCount = snap.bc; S.bossesKilled = snap.bk;
    S.beaconsDone = snap.bd; S.goldfishKilled = snap.gk; S.reflectedCount = snap.rc; S.shake = snap.sh || 0;
    if (snap.diff) S.difficulty = snap.diff;
    if (snap.rel) S.relicId = snap.rel;
    S.timeSlowTimer = snap.tsl || 0;
    if (snap.dly) S.dailyChallenge = { date: snap.dly.dt, mutatorId: snap.dly.m };
    if (snap.cr != null) S.credits = snap.cr;
    if (snap.dps != null) S.curDps = snap.dps;
    if (snap.pdps != null) S.peakDps = snap.pdps;
    if (snap.cs != null) S.cagesSurvived = snap.cs;
    if (snap.sks != null) S.skillsStripped = snap.sks;
    if (snap.fwb != null) S.firewallBlocks = snap.fwb;
    if (snap.cls != null) S.clonesSpawned = snap.cls;
    if (snap.slf != null) S.slashesFired = snap.slf;
    if (snap.dcb != null) S.dashCageBreaks = snap.dcb;
    if (snap.cmp != null) S.campaignStage = snap.cmp;
    if (snap.cmr) S.campaignRule = CAMPAIGN_RULES.find(r => r.id === snap.cmr) || null;
    if (snap.stk != null) S.stageKills = snap.stk;
    if (snap.stg != null) S.stageGoalKills = snap.stg;
    if (snap.stbs != null) S.stageBossSpawned = !!snap.stbs;
    if (snap.vic != null) S.victory = !!snap.vic;
    if (snap.rvc != null) S.reviveCount = snap.rvc;
    if (snap.ftt != null) S.fateTimer = snap.ftt;
    if (snap.lfk !== undefined) S.lastFateKind = snap.lfk;
    S.clones = Array.isArray(snap.clo) ? snap.clo.map(a => ({ x: a[0], y: a[1], heroId: a[2], ttl: a[3], maxTtl: a[4], aim: a[5] })) : [];
    S.slashes = Array.isArray(snap.sla) ? snap.sla.map(a => ({ x: a[0], y: a[1], a: a[2], r: a[3], maxR: a[4], life: a[5], maxLife: a[6], max: a[6], color: a[7], evo: !!a[8], reaper: !!a[8] })) : [];
    S.plasmaOrbs = Array.isArray(snap.plb) ? snap.plb.map(a => ({ x: a[0], y: a[1], r: a[2], life: a[3], max: a[4], color: a[5] })) : [];
    S.emotes = Array.isArray(snap.emt) ? snap.emt.map(a => ({ playerId: a[0], x: a[1], y: a[2], text: a[3], color: a[4], life: a[5], max: a[6] })) : [];
    S.cages = Array.isArray(snap.cgs) ? snap.cgs.map(a => ({ id: a[0], x: a[1], y: a[2], r: a[3], warmup: a[4], timer: a[5], maxTimer: a[6], hp: a[7], maxHp: a[8], color: a[9], fromBoss: !!a[10], trappedIds: [] })) : [];
    S.merchant = snap.mer ? { x: snap.mer.x, y: snap.mer.y, r: snap.mer.r || 128, ttl: snap.mer.ttl, maxTtl: snap.mer.m, safeTimer: snap.mer.st || 0, safeMax: snap.mer.sm || 4.5, safeUsed: !!snap.mer.su, near: !!snap.mer.n, items: (snap.mer.it || []).map(a => ({ id: a[0], icon: a[1], name: a[2], cost: a[3], desc: a[4], bought: !!a[5], exclusive: !!a[6] })) } : null;
    if (snap.ds) S.dmgStats = snap.ds;

    if (Array.isArray(snap.ps)) {
      snap.ps.forEach((sp, idx) => {
        const pl = S.players[idx];
        if (!pl) return;
        pl.heroId = sp.hid;
        if (sp.perk !== undefined) pl.heroPerk = sp.perk || null;
        if (sp.bot != null) pl.bot = !!sp.bot;
        pl.tx = sp.x; pl.ty = sp.y;
        if (pl.x == null || Math.hypot(sp.x - pl.x, sp.y - pl.y) > 220) { pl.x = sp.x; pl.y = sp.y; }
        pl.hp = sp.hp; pl.maxHp = sp.mhp; pl.shield = sp.sh; pl.maxShield = sp.msh;
        pl.aim = sp.aim; pl.iframes = sp.ifr ? 0.1 : 0; pl.downed = !!sp.down; pl.reviveProgress = sp.rvp;
        pl.aegisTimer = sp.ae; pl.aegisMax = sp.aem; pl.aegisCd = sp.aec; pl.aegisCdMax = sp.aecm;
        pl.ultCd = sp.uc; pl.ultCdMax = sp.ucm; pl.ultLevel = sp.ulv || 0; pl.ultAmpLevel = sp.uamp || 0; pl.ultEchoLevel = sp.uec || 0; pl.evoUlt = !!sp.eu; pl.dashCd = sp.dc; pl.overdrive = sp.od;
        if (sp.dch != null) pl.dashCharges = sp.dch;
        if (sp.dmc != null) pl.dashMaxCharges = sp.dmc;
        if (sp.dlv != null) pl.dashLevel = sp.dlv;
        if (sp.fwc != null) pl.firewallCharges = sp.fwc;
        if (sp.fwl != null) pl.firewallLevel = sp.fwl;
        if (sp.gm != null) pl.godMode = !!sp.gm;
        pl.sanctuaryTimer = sp.sb ? 1 : 0;
        pl.claudeDomainTimer = sp.cdm || 0;
        pl.visionLevel = sp.vis != null ? sp.vis : pl.visionLevel;
        pl.fovMult = sp.fov != null ? sp.fov : (pl.fovMult || 1);
        pl.curseSlowTimer = sp.cs || 0;
        pl.jamTimer = sp.jm || 0;
        pl.shieldBoostTimer = sp.sbT || 0;
        pl.reverseTimer = sp.rvT || 0;
        pl.blindTimer = sp.blT || 0;
        pl.antiHealTimer = sp.ahT || 0;
        pl.rootTimer = sp.rtT || 0;
        pl.silenceTimer = sp.slT || 0;
        pl.evoAegis = !!sp.ea; pl.evoBlades = !!sp.eb; pl.evoFortressMech = !!sp.efm; pl.orbitAngle = sp.oa;
        pl.blades = (sp.bl || []).map(a => ({ x: a[0], y: a[1], a: a[2] }));
        pl.aegisPlates = (sp.pl || []).map(a => ({ x: a[0], y: a[1], a: a[2] }));
        pl.drones = (sp.dr || []).map(a => ({ x: a[0], y: a[1], a: a[2] }));
        pl.turrets = (sp.tr || []).map(a => ({ x: a[0], y: a[1], a: a[2], ttl: a[3] || 10 }));
        pl.bombers = (sp.bm || []).map(a => ({ x: a[0], y: a[1], a: a[2] }));
        pl.mechaGuards = (sp.mg || []).map(a => ({ x: a[0], y: a[1], a: a[2] }));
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
        frostTimer: a[19] ? 1 : 0, enraged: !!a[20], skills: a[21] ? String(a[21]).split(',') : [],
        hpLockTimer: a[22] || 0, blinkWarn: a[23] || 0, gravityWellTimer: a[24] || 0, poisonTimer: a[25] ? 1 : 0,
        miniBoss: !!a[26], megaBoss: !!a[27], aimWarmup: a[28] || 0, aimAngle: a[29] || 0, reflectTimer: a[30] || 0, enemyLevel: a[31] || 0,
        r: T.r * (a[7] ? 1.28 : 1) * (a[26] ? 1.38 : (a[27] ? 1.18 : 1)), color: a[7] ? '#ffd166' : (a[27] ? '#ff0040' : (a[26] ? '#f43f5e' : (a[9] === 4 ? '#00f5d4' : T.color))), rot: S.time * (a[8] ? 0.8 : 2),
        charger: !!T.charger, dead: false,
      };
      if (e.boss) S.boss = e;
      return e;
    });
    S.bullets = (snap.bs || []).map(b => ({ x: b[0], y: b[1], vx: b[2], vy: b[3], shape: b[4], color: b[5] }));
    S.ebullets = (snap.ebs || []).map(b => ({ x: b[0], y: b[1], r: b[2], stripSkill: b[3] === 2 ? 'full' : '', snare: b[3] === 1 }));
    S.hazards = (snap.hzs || []).map(h => ({ x: h[0], y: h[1], r: h[2], timer: h[3], max: h[4], color: h[5] }));
    S.gems = (snap.gs || []).map(g => ({ x: g[0], y: g[1], v: g[2], kind: g[3], negative: !!g[4], mimic: !!g[5], fakeKind: g[6] || '', t: S.time }));
    S.broadcastPing = snap.bp ? { x: snap.bp.x, y: snap.bp.y, color: snap.bp.c, label: snap.bp.l, timer: snap.bp.t, max: snap.bp.m } : null;
    S.novas = (snap.nvs || []).map(n => ({ x: n[0], y: n[1], r: n[2], maxR: n[3], color: n[4] }));
    S.strikes = (snap.sts || []).map(s => ({ x: s[0], y: s[1], r: s[2], timer: s[3], max: s[4], color: s[5] }));
    S.beams = (snap.bms || []).map(bm => ({ x: bm[0], y: bm[1], a: bm[2], len: bm[3], w: bm[4], life: bm[5], max: bm[6] }));
    S.bolts = (snap.bls || []).map(bo => ({ x1: bo[0], y1: bo[1], x2: bo[2], y2: bo[3], life: bo[4], seed: bo[5], color: bo[6] }));
    S.zone = snap.zn ? { x: snap.zn.x, y: snap.zn.y, r: snap.zn.r, progress: snap.zn.p, need: snap.zn.n, ttl: snap.zn.ttl } : null;
    S.structures = (snap.strs || []).map(a => ({ id: a[0], kind: a[1], x: a[2], y: a[3], r: a[4], progress: a[5], need: a[6], cd: a[7], pairId: a[8], dead: false }));
    S.bounty = snap.bty ? { kind: snap.bty.k, title: snap.bty.t, desc: snap.bty.d, progress: snap.bty.p, need: snap.bty.n, ttl: snap.bty.ttl, maxTtl: snap.bty.m, rewardText: snap.bty.r } : null;
  }

  return { createGame, autopilot, autopilotFor, autoChoose, calcTokens, serializeSnapshot, applySnapshot, getStyleRank, getDailyChallenge, getMasteryLevel, getBuildSynergies, getMetaMastery, ARENA_R, FALLEN_START_LEVEL, MAX_SKILL_POINTS, HEROES, HERO_PERKS, RELICS, DAILY_MUTATORS, MERCHANT_ITEMS, WEAPON_SKINS, CAMPAIGN_RULES, BUILD_SYNERGIES, META_BRANCHES, MASTERY_TITLES, ENEMY_TYPES, ENEMY_SKILLS, STAGES, UPGRADES, EVOLUTIONS, OVERCLOCK_UPGRADES, JACKPOT_UPGRADES, GAME_MODES, DIFFICULTIES, META_SHOP, ACHIEVEMENTS };
});
