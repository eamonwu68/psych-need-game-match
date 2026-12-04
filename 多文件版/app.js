(function () {
  'use strict';

  const DATA = window.APP_DATA;
  const app = document.getElementById('app');
  if (!DATA) {
    app.innerHTML = '<div class="app-shell"><div class="panel"><h1>数据加载失败</h1><p>请确认 data.js 与 index.html 在同一个文件夹中。</p></div></div>';
    return;
  }

  const Q = DATA.questions;
  const BASE_SCORES = Object.fromEntries(DATA.games.map(function (g) { return [g.id, g.g.slice()]; }));
  const GAMES = DATA.games.map(function (g) { return Object.assign({}, g, { g: g.g.slice() }); });
  const DIMS = Q.dimensions;
  const ITEMS = Q.items;
  const CORE = DIMS.slice(0, 7);
  const DIM_BY_ID = Object.fromEntries(DIMS.map(function (d) { return [d.id, d]; }));
  const DIM_INDEX = Object.fromEntries(DIMS.map(function (d, i) { return [d.id, i]; }));
  const ITEM_INDEX = Object.fromEntries(ITEMS.map(function (it, i) { return [it.id, i]; }));
  const SECTIONS = DIMS.map(function (d) {
    return { dim: d, items: ITEMS.filter(function (it) { return it.dim === d.id; }) };
  });

  const STORAGE_KEY = 'psych-game-match-v3-' + DATA.mode;
  const OVERRIDE_KEY = 'psych-game-match-overrides-v1';
  const SECTION_TITLES = ['日常状态', '选择与节奏', '与他人的距离', '方向与价值', '关于你自己', '生活的秩序', '新鲜与刺激', '压力与恢复', '社交中的感受'];
  const SECTION_PROMPTS = [
    '请回想过去两周，按真实感受作答。没有对错，也不用考虑别人怎么看你。',
    '以下句子有些关于现状，有些关于你内心的渴望；请分别按真实感受选择。',
    '关于你和他人之间的距离，请选最接近的一项。',
    '关于方向、价值和你想留下的痕迹。',
    '关于你能否做自己、表达自己。',
    '关于生活的秩序、可预测性和掌控感。',
    '关于新鲜感、探索和感官刺激。',
    '以下描述关于过去两周的情绪与压力，请按实际频率作答。',
    '以下描述关于社交场合的感受，请按真实反应作答。'
  ];
  const LABELS = { 1: '完全不符', 2: '不太符合', 3: '一般', 4: '比较符合', 5: '完全符合' };
  const DIM_SHORT = { D1: '胜任', D2: '自主', D3: '归属', D4: '意义', D5: '身份', D6: '秩序', D7: '新奇' };
  const PLATFORM_LABELS = { PC: 'PC', PS: 'PS', XB: 'Xbox', NS: 'Switch', NS2: 'Switch 2', Mobile: '手机', VR: 'VR' };
  const DEVICE_OPTIONS = [
    { id: 'any', label: '不限' },
    { id: 'pc', label: 'PC' },
    { id: 'console', label: '主机' },
    { id: 'mobile', label: '手机' }
  ];
  const TIME_OPTIONS = [
    { id: 'unknown', label: '不确定' },
    { id: 'fragmented', label: '时间很碎，单次很短' },
    { id: 'low', label: '每周少于 3 小时' },
    { id: 'mid', label: '每周 3–10 小时' },
    { id: 'high', label: '每周 10 小时以上' }
  ];
  const AVOID_OPTIONS = [
    { id: 'horror', label: '恐怖 / 血腥' },
    { id: 'competitive', label: '强竞技' },
    { id: 'social', label: '强社交' },
    { id: 'gacha', label: '抽卡内购' }
  ];
  const WARN_LABELS = {
    horror: '恐怖 / 惊吓',
    gore: '血腥 / 暴力',
    competitive: '强竞技',
    social: '强社交',
    gacha: '抽卡 / 内购',
    grind: '重复刷取',
    heavy: '情绪沉重',
    addiction: '容易长时间沉浸',
    motion: 'VR 晕动',
    partner: '需要固定搭档'
  };
  const SOOTHE_TONES = ['治愈', '温馨', '轻松', '舒缓', '健康', '鼓励'];

  const ADVICE = {
    D1: [
      '把一个大目标拆成两周内能完成的小任务，记录每一次进展。',
      '找一件能立刻得到反馈的小事（运动、手工、烹饪、代码），先恢复“我能做到”的感觉。'
    ],
    D2: [
      '在生活里划出一个完全由你决定的小领域，哪怕只是每天半小时。',
      '练习在小事上说“不”，把选择权一点点拿回来。'
    ],
    D3: [
      '优先维护 2–3 个能稳定联系的人，而不是追求更多泛社交。',
      '如果社交焦虑高，先从有共同任务、低评价压力的场景开始。'
    ],
    D4: [
      '做一件对具体的人有用的小事，意义感往往从“被需要”开始。',
      '为未来三个月设一个可验证的目标，而不是寻找“一生的使命”。'
    ],
    D5: [
      '尝试一个与日常角色不同的表达：穿衣、写作、手工、角色扮演。',
      '记录哪些时刻你最像自己，从这些线索里反推你想要的生活。'
    ],
    D6: [
      '建立一套最小可执行的日常结构：固定睡眠、固定开始工作的仪式。',
      '把混乱的任务写下来，只决定下一步做什么。'
    ],
    D7: [
      '安排一次低成本的新鲜体验：换路线、逛陌生街区、学一个新手艺。',
      '限制重复的信息输入，主动给感官换一点新的东西。'
    ],
    D8: [
      '先处理睡眠、运动、咖啡因和屏幕时间，这四项比“找一款游戏”更基础。',
      '如果焦虑或低落持续两周以上并影响生活，考虑寻求专业帮助。'
    ],
    D9: [
      '把社交拆成小步骤：先在场、再寒暄、再表达观点，不要求一次做到。',
      '选择结构化、低评价压力的社交场景，而不是直接进入高强度群体。'
    ]
  };

  const state = {
    screen: 'home',
    answers: Array(ITEMS.length).fill(null),
    practical: { device: 'any', time: 'unknown', avoid: [] },
    quizSection: 0,
    startedAt: null,
    completedAt: null,
    result: null,
    matches: [],
    matchInfo: null,
    selectedGameId: null,
    visibleRecs: 10,
    coreOnly: false,
    removedIds: [],
    addedIds: [],
    resultQuery: '',
    gameOverrides: {},
    libraryQuery: '',
    libraryPlatform: 'all',
    libraryGenre: 'all',
    shareMode: false,
    savedLoaded: false
  };

  /* ---------------- utilities ---------------- */

  function esc(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function clamp(n, min, max) { return Math.min(max, Math.max(min, n)); }
  function fmt1(n) { return Number(n || 0).toFixed(1); }
  function needWord(v) {
    if (v >= 7.5) return '很明显';
    if (v >= 5.5) return '有一些';
    if (v >= 3.5) return '较轻';
    return '不明显';
  }
  function supplyWord(v) {
    if (v >= 7.5) return '很强';
    if (v >= 5.5) return '中等';
    if (v >= 3.5) return '偏弱';
    return '很弱';
  }
  function fitWord(v) {
    if (v >= 0.82) return '很契合';
    if (v >= 0.66) return '较契合';
    if (v >= 0.48) return '可以试试';
    return '不太契合';
  }
  function strengthWord(v) {
    if (v >= 7.5) return '很补';
    if (v >= 5.5) return '较补';
    return '可补';
  }
  function pressureWord(v, social) {
    if (v >= 7) return social ? '敏感' : '偏高';
    if (v >= 4.5) return social ? '一般' : '中等';
    return social ? '不敏感' : '偏低';
  }
  function loadWord(v) {
    if (v >= 7.5) return '偏重';
    if (v >= 5) return '中等';
    return '较轻';
  }
  function diffWord(v) {
    if (v >= 4.5) return '偏高';
    if (v >= 2.5) return '中等';
    return '偏低';
  }
  function commitmentScore(g) {
    const L = { '短': 0.15, '中': 0.35, '长': 0.65, '超长': 0.85, '无限': 1 }[g.length];
    const S = { '短': 0.1, '中': 0.35, '长': 0.75, '无固定': 0.7 }[g.session];
    return clamp(0.5 * (L == null ? 0.45 : L) + 0.25 * (S == null ? 0.4 : S) + 0.15 * ((g.difficulty || 3) / 5) + 0.1 * ((g.load || 4) / 10), 0, 1);
  }
  function commitmentWord(g) {
    const c = commitmentScore(g);
    if (c >= 0.72) return '需要长期投入';
    if (c >= 0.52) return '需要整块时间';
    if (c >= 0.32) return '中等投入';
    return '轻量';
  }
  function sum(arr) { return arr.reduce(function (a, b) { return a + b; }, 0); }
  function mean(arr) { return arr.length ? sum(arr) / arr.length : 0; }
  function std(arr) {
    if (!arr.length) return 0;
    const m = mean(arr);
    return Math.sqrt(mean(arr.map(function (v) { return (v - m) * (v - m); })));
  }
  function normalize(arr) {
    const s = sum(arr);
    if (!s) return arr.map(function () { return 1 / arr.length; });
    return arr.map(function (v) { return v / s; });
  }
  function getGame(id) { return GAMES.find(function (g) { return g.id === id; }); }
  function platformsText(list) {
    return (list || []).map(function (p) { return PLATFORM_LABELS[p] || p; }).join(' / ');
  }
  function deviceMatches(game, device) {
    if (!device || device === 'any') return true;
    const p = game.platforms || [];
    if (device === 'pc') return p.indexOf('PC') >= 0;
    if (device === 'console') return p.some(function (x) { return ['PS', 'XB', 'NS', 'NS2'].indexOf(x) >= 0; });
    if (device === 'mobile') return p.indexOf('Mobile') >= 0;
    return true;
  }
  function timeText(id) {
    const t = TIME_OPTIONS.find(function (x) { return x.id === id; });
    return t ? t.label : '不确定';
  }
  function warnText(code) { return WARN_LABELS[code] || code; }

  function scoreItem(item, value) {
    const v = Number(value);
    if (!Number.isFinite(v) || v < 1 || v > 5) return 3;
    return item.reverse ? 6 - v : v;
  }
  function to10(m) { return clamp(((m - 1) / 4) * 10, 0, 10); }

  /* ---------------- scoring ---------------- */

  function computeProfile(answers) {
    const dims = DIMS.map(function (dim) {
      const items = ITEMS.filter(function (it) { return it.dim === dim.id; });
      const gItems = items.filter(function (it) { return it.type === 'G'; });
      const wItems = items.filter(function (it) { return it.type === 'W'; });
      const gMean = mean(gItems.map(function (it) { return scoreItem(it, answers[ITEM_INDEX[it.id]]); }));
      const wMean = wItems.length ? mean(wItems.map(function (it) { return scoreItem(it, answers[ITEM_INDEX[it.id]]); })) : null;
      const G = to10(gMean);
      const W = wMean === null ? null : to10(wMean);
      const p = W === null ? G : (G + W) / 2;
      const raw = W === null ? 0 : G * W;
      return Object.assign({}, dim, { G: G, W: W, p: p, raw: raw, w: 0, wMatch: 0, isModerator: W === null });
    });

    const core = dims.filter(function (d) { return !d.isModerator; });
    const mods = dims.filter(function (d) { return d.isModerator; });
    const sumRaw = sum(core.map(function (d) { return d.raw; }));
    core.forEach(function (d) { d.w = sumRaw > 0 ? d.raw / sumRaw : 1 / core.length; });
    const powSum = sum(core.map(function (d) { return Math.pow(d.w, 1.3); }));
    core.forEach(function (d) { d.wMatch = powSum > 0 ? Math.pow(d.w, 1.3) / powSum : 1 / core.length; });

    const top = core.slice().sort(function (a, b) { return b.w - a.w || b.p - a.p; });
    const overall = sum(core.map(function (d) { return d.w * d.p; }));
    const d8 = (mods.find(function (d) { return d.id === 'D8'; }) || { G: 0 }).G;
    const d9 = (mods.find(function (d) { return d.id === 'D9'; }) || { G: 0 }).G;
    const highBoth = core.filter(function (d) { return d.G >= 7 && d.W >= 7; });
    const conflicts = core.filter(function (d) { return Math.abs(d.G - d.W) >= 4; });
    const lowDesire = core.filter(function (d) { return d.G >= 7 && d.W <= 4; });

    const values = answers.filter(function (v) { return v != null; });
    const freq = {};
    values.forEach(function (v) { freq[v] = (freq[v] || 0) + 1; });
    const maxFreq = Math.max.apply(null, [0].concat(Object.keys(freq).map(function (k) { return freq[k]; })));
    const straight = values.length >= 30 && maxFreq / values.length > 0.75;
    const variance = values.length ? std(values) : 0;
    const duration = state.startedAt && state.completedAt ? (state.completedAt - state.startedAt) / 1000 : 0;

    return {
      dims: dims,
      core: core,
      mods: mods,
      top: top,
      top3: top.slice(0, 3),
      overall: overall,
      d8: d8,
      d9: d9,
      highBoth: highBoth,
      conflicts: conflicts,
      lowDesire: lowDesire,
      flags: { straight: straight, lowVariance: variance < 0.45, fast: duration > 0 && duration < 180, duration: duration },
      label: top[0].name + ' × ' + top[1].name
    };
  }

  /* ---------------- matching ---------------- */

  function scoreGame(game, p, practical) {
    const g7 = game.g.slice(0, 7);
    const wm = p.core.map(function (d) { return d.wMatch; });
    const pv = p.core.map(function (d) { return d.p; });
    const den = sum(wm.map(function (w, i) { return w * pv[i]; })) || 1;
    const needFit = sum(wm.map(function (w, i) { return w * Math.min(g7[i], pv[i]); })) / den;
    const num = sum(wm.map(function (w, i) { return w * pv[i] * g7[i]; }));
    const da = Math.sqrt(sum(wm.map(function (w, i) { return w * pv[i] * pv[i]; }))) || 1e-9;
    const db = Math.sqrt(sum(wm.map(function (w, i) { return w * g7[i] * g7[i]; }))) || 1e-9;
    const shape = num / (da * db);
    const base = 0.8 * needFit + 0.2 * shape;

    const top = p.top.slice(0, 3);
    const topW = sum(top.map(function (d) { return d.w; })) || 1;
    let penalty = 1;
    top.forEach(function (d) {
      const i = DIM_INDEX[d.id];
      const ratio = g7[i] / Math.max(d.p, 0.1);
      if (ratio < 0.75) penalty -= 0.25 * (d.w / topW) * ((0.75 - ratio) / 0.75);
    });
    penalty = clamp(penalty, 0.8, 1);

    const d8 = p.d8 / 10;
    const d9 = p.d9 / 10;
    let imm = 1 + 0.08 * d8 * (game.g[7] / 10) - 0.10 * d8 * (game.load / 10);
    if ((game.tone || []).some(function (t) { return SOOTHE_TONES.indexOf(t) >= 0; })) imm += 0.02 * d8;
    imm = clamp(imm, 0.82, 1.08);

    const socialDesire = p.core[2].W / 10;
    let soc;
    if (p.d9 > 5) {
      const pressure = Math.max(0, game.g[8] - 4) / 6;
      soc = 1 - 0.35 * d9 * pressure * (1 - 0.45 * socialDesire);
      if (game.g[8] >= 2 && game.g[8] <= 5) soc += 0.03 * d9 * socialDesire;
    } else {
      soc = 1 + 0.06 * (1 - d9) * socialDesire * (game.g[8] / 10);
    }
    soc = clamp(soc, 0.65, 1.08);

    const commit = commitmentScore(game);
    let timeAdj = 1;
    if (practical.time === 'fragmented') {
      timeAdj -= 0.22 * commit;
      if (game.session === '长') timeAdj -= 0.04;
    } else if (practical.time === 'low') {
      timeAdj -= 0.16 * commit;
    } else if (practical.time === 'mid') {
      timeAdj -= 0.06 * commit;
    } else if (practical.time === 'high') {
      timeAdj += 0.01 * commit;
    }
    timeAdj = clamp(timeAdj, 0.72, 1.03);

    const monet = game.monetization || [];
    let monetAdj = 1;
    if (monet.indexOf('gacha') >= 0) monetAdj *= 0.92;
    if (monet.indexOf('iap') >= 0) monetAdj *= 0.96;

    const confAdj = game.confidence === 'A' ? 1 : game.confidence === 'B' ? 0.98 : 0.94;
    const final = base * imm * soc * penalty * timeAdj * confAdj * monetAdj;
    const display = Math.min(99, Math.round((final / 1.08) * 100));
    const contributions = p.core.map(function (d, i) {
      return { d: d, g: g7[i], value: wm[i] * Math.min(g7[i], d.p) };
    }).sort(function (a, b) { return b.value - a.value; });
    const topDims = contributions.slice(0, 3);
    const reason = topDims.map(function (x, i) {
      return (i === 0 ? '最补' : '也补') + '「' + x.d.name + '」';
    }).join('，') + '。';
    const caveats = buildCaveats(game, p, practical);

    return Object.assign({}, game, {
      needFit: needFit,
      shape: shape,
      base: base,
      imm: imm,
      soc: soc,
      penalty: penalty,
      commitment: commit,
      timeAdj: timeAdj,
      monetAdj: monetAdj,
      final: final,
      display: display,
      needPct: Math.round(needFit * 100),
      topDims: topDims,
      reason: reason,
      caveats: caveats,
      platformOK: deviceMatches(game, practical.device)
    });
  }

  function buildCaveats(game, p, practical) {
    const out = [];
    const weak = p.top.slice(0, 3).find(function (d) {
      return game.g[DIM_INDEX[d.id]] <= 5;
    });
    if (weak) {
      out.push('「' + weak.name + '」供给偏弱，若这是你最需要的，建议搭配另一款。');
    }
    if (p.d9 >= 6 && game.g[8] >= 7) out.push('社交压力较高，社交焦虑时可能不适合作为第一步。');
    if (p.d8 >= 7 && game.load >= 7) out.push('情绪负担偏重，压力大时可能不适合。');
    if ((game.warn || []).indexOf('horror') >= 0 && p.d8 >= 6) out.push('含恐怖 / 惊吓内容，可能加重紧张。');
    if ((game.warn || []).indexOf('partner') >= 0) out.push('需要固定搭档，单人无法完整体验。');
    if ((game.platforms || []).indexOf('VR') >= 0) out.push('支持 VR，需要相应头显才能体验完整形态。');
    if ((practical.time === 'low' || practical.time === 'fragmented') && (game.session === '长' || game.length === '超长' || game.length === '无限')) out.push('需要整块或长期投入，时间少时较难获得完整体验。');
    if (practical.device !== 'any' && !deviceMatches(game, practical.device)) out.push('不在你选择的设备上。');
    return out.slice(0, 3);
  }

  function matchGames(p, practical, coreOnly) {
    const avoid = practical.avoid || [];
    const hardCodes = [];
    if (avoid.indexOf('horror') >= 0) hardCodes.push('horror', 'gore');
    if (avoid.indexOf('gacha') >= 0) hardCodes.push('gacha');
    const avoidCompetitive = avoid.indexOf('competitive') >= 0;
    const avoidStrongSocial = avoid.indexOf('social') >= 0;
    function passes(g, soft) {
      if (hardCodes.some(function (w) { return (g.warn || []).indexOf(w) >= 0; })) return false;
      if (avoid.indexOf('gacha') >= 0 && (g.monetization || []).indexOf('gacha') >= 0) return false;
      if (!soft && avoidCompetitive && (g.warn || []).indexOf('competitive') >= 0) return false;
      if (!soft && avoidStrongSocial && g.g[8] >= 7) return false;
      return true;
    }
    const relaxed = [];
    let pool = GAMES.filter(function (g) { return (!coreOnly || g.core !== false) && passes(g, false); });
    if (pool.length < 12) {
      pool = GAMES.filter(function (g) { return (!coreOnly || g.core !== false) && passes(g, true); });
      relaxed.push('竞技/强社交条件');
    }
    if (practical.device !== 'any') {
      const p2 = pool.filter(function (g) { return deviceMatches(g, practical.device); });
      if (p2.length >= 12) pool = p2;
      else relaxed.push('设备');
    }
    if (!pool.length) pool = GAMES.slice();

    const list = pool.map(function (g) { return scoreGame(g, p, practical); })
      .sort(function (a, b) { return b.final - a.final; });
    const n = list.length;
    list.forEach(function (m, i) {
      m.rank = i + 1;
      m.percentile = Math.max(1, Math.round(100 * (1 - i / Math.max(1, n - 1))));
      m.topPercent = Math.max(1, Math.round(100 * (i + 1) / n));
    });
    return { list: list, relaxed: relaxed, poolSize: pool.length };
  }

  function baseVisibleMatches() {
    return state.matches.filter(function (m) { return state.removedIds.indexOf(m.id) < 0; }).slice(0, state.visibleRecs);
  }

  function visibleMatches() {
    const base = baseVisibleMatches();
    const out = base.slice();
    state.addedIds.forEach(function (id) {
      const m = state.matches.find(function (x) { return x.id === id; });
      if (m && !out.some(function (x) { return x.id === id; })) out.push(m);
    });
    return out;
  }

  function clearCuration() {
    state.removedIds = [];
    state.addedIds = [];
    state.resultQuery = '';
    state.visibleRecs = 10;
  }

  function ensureScoredGame(id) {
    let m = state.matches.find(function (x) { return x.id === id; });
    if (m) return m;
    const g = getGame(id);
    if (!g || !state.result) return null;
    m = scoreGame(g, state.result, state.practical);
    m.rank = state.matches.length + 1;
    state.matches.push(m);
    return m;
  }

  function renderResultSearch() {
    const input = document.getElementById('result-search');
    const box = document.getElementById('result-search-results');
    if (!input || !box) return;
    state.resultQuery = input.value;
    const q = state.resultQuery.trim().toLowerCase();
    if (!q) {
      box.hidden = true;
      box.innerHTML = '';
      return;
    }
    const shown = visibleMatches().map(function (m) { return m.id; });
    const results = GAMES.filter(function (g) {
      const hay = [g.name, g.en, (g.genres || []).join(' '), (g.tone || []).join(' '), g.tagline].join(' ').toLowerCase();
      return hay.indexOf(q) >= 0;
    }).slice(0, 6);
    box.hidden = false;
    box.innerHTML = results.length ? results.map(function (g) {
      const already = shown.indexOf(g.id) >= 0;
      const removed = state.removedIds.indexOf(g.id) >= 0;
      return '<button class="result-search-item" data-action="add-result-game" data-game="' + g.id + '"' + (already ? ' disabled' : '') + '>' +
        '<span><b>' + esc(g.name) + '</b><small>' + g.year + ' · ' + (g.genres || []).slice(0, 2).map(esc).join(' / ') + '</small></span>' +
        '<em>' + (already ? '已在列表' : removed ? '重新加入' : '加入') + '</em>' +
      '</button>';
    }).join('') : '<p class="small muted" style="padding:10px 2px">没有找到；试试英文名或类型。</p>';
  }

  /* ---------------- result text ---------------- */

  function profileNarrative(p) {
    const names = p.top.slice(0, 3).map(function (d) { return d.name; });
    const first = p.top[0];
    let s = '你现在最需要的是「' + names.join('」「') + '」。其中「' + first.name + '」的需求最明显，想补的意愿也最强。';
    if (p.highBoth.length) {
      s += ' 「' + p.highBoth.map(function (d) { return d.name; }).join('、') + '」既明显又想要，值得先在现实里做一个小的改变；游戏更适合作为补充。';
    }
    if (p.d8 >= 7) s += ' 过去两周你的情绪负荷偏高，下面会优先标出低情绪负担的选择。';
    if (p.d9 >= 7) s += ' 你对社交评价比较敏感，推荐会避开强制组队。';
    return s;
  }

  function buildAdvice(p) {
    const cards = [];
    p.top.slice(0, 2).forEach(function (d) {
      cards.push({ title: '先补「' + d.name + '」', items: ADVICE[d.id] || [] });
    });
    if (p.d8 >= 7) cards.push({ title: '先把情绪负荷降下来', items: ADVICE.D8 });
    if (p.d9 >= 7) cards.push({ title: '把社交拆小一点', items: ADVICE.D9 });
    if (p.highBoth.length) {
      cards.push({
        title: '现实优先',
        items: [
          '「' + p.highBoth.map(function (d) { return d.name; }).join('、') + '」的需求很明显、想补的意愿也很强。先做一件现实中的小行动，再决定要不要用游戏补。',
          '如果某个需求持续影响生活，考虑找可信任的人或专业人士聊聊。'
        ]
      });
    }
    return cards.slice(0, 4);
  }

  /* ---------------- html helpers ---------------- */

  function headerHTML() {
    const nav = [
      { id: 'home', label: '首页' },
      { id: 'library', label: '游戏库' },
      { id: 'about', label: '方法' }
    ];
    return '<header class="site-header">' +
      '<button class="brand" data-nav="home" aria-label="回到首页">' +
        '<span class="brand-mark" aria-hidden="true"></span>' +
        '<span class="brand-text"><b>需求 × 游戏</b><small>NEED / PLAY</small></span>' +
      '</button>' +
      '<nav class="site-nav" aria-label="主导航">' +
        nav.map(function (n) {
          return '<button class="nav-btn ' + (state.screen === n.id ? 'active' : '') + '" data-nav="' + n.id + '">' + n.label + '</button>';
        }).join('') +
        (state.screen === 'quiz' ? '<button class="nav-btn quiet" data-action="quit-quiz">退出</button>' : '') +
      '</nav>' +
    '</header>';
  }

  function footerHTML() {
    return '<footer class="site-footer">' +
      '<span>' + DATA.modeLabel + ' · 数据版本 ' + esc(DATA.generated) + ' · ' + GAMES.length + ' 款游戏 · ' + ITEMS.length + ' 题</span>' +
      '<span>本地运行 · 不上传答案 · 不构成心理诊断</span>' +
    '</footer>';
  }

  function homeHTML() {
    const answered = state.answers.filter(function (v) { return v != null; }).length;
    const complete = answered === ITEMS.length;
    let resume = '';
    if (answered > 0) {
      resume = '<div class="home-resume">' +
        '<div><b>上次答到 ' + answered + ' / ' + ITEMS.length + ' 题</b><div class="small muted">' + (complete ? '已经可以看结果了。' : '答案只保存在这台设备的浏览器里。') + '</div></div>' +
        '<div class="btn-row">' +
          (complete
            ? '<button class="btn primary" data-action="view-saved">查看上次结果</button>'
            : '<button class="btn primary" data-action="resume">继续答题</button>') +
          '<button class="btn ghost" data-action="start">重新开始</button>' +
        '</div>' +
      '</div>';
    }

    return '<section class="hero page">' +
      '<p class="eyebrow">A GAME MATCHING TOOL FOR INNER NEEDS · ' + DATA.modeLabel + '</p>' +
      '<h1>你找的不是一款游戏，<br>而是<em>某种体验</em>。</h1>' +
      '<p class="lede">' + ITEMS.length + ' 道题，测出你此刻最需要的 7 种心理体验；再从 ' + GAMES.length + ' 款游戏里，找出最能补上它们的那几款。不是问你“爱玩什么”，而是问你“最近需要什么”。</p>' +
      '<div class="hero-actions">' +
        '<button class="btn primary" data-action="start">开始问卷 · 约 ' + DATA.minutes + '</button>' +
        '<button class="btn ghost" data-nav="library">先逛游戏库</button>' +
        '<button class="btn ghost" data-action="import-code">有结果码？</button>' +
      '</div>' +
      '<div class="hero-meta"><span>本地运行</span><span>不上传答案</span><span>可离线</span><span>' + GAMES.length + ' 款游戏</span></div>' +
      resume +
    '</section>' +
    '<section class="how-grid">' +
      '<div class="card how-card"><span class="kicker-number">01</span><h3>测需求</h3><p>不是兴趣问卷。它测的是胜任、自主、归属、意义、身份、秩序、新奇这 7 种体验的未满足程度，以及你有多想补上它们。</p></div>' +
      '<div class="card how-card"><span class="kicker-number">02</span><h3>看供给</h3><p>' + GAMES.length + ' 款游戏按同一套 0–10 锚点评分；默认全部参与匹配，也可切换为仅看 ' + GAMES.filter(function (g) { return g.core; }).length + ' 款核心库。</p></div>' +
      '<div class="card how-card"><span class="kicker-number">03</span><h3>做匹配</h3><p>用“需求 × 想补的意愿”加权，先看核心需求是否被接住，再用情绪调节与社交压力做修正。</p></div>' +
    '</section>' +
    '<section class="home-bottom">' +
      '<div class="panel"><p class="eyebrow blue">它不是什么</p><h2>不是心理诊断，<br>也不是“游戏处方”。</h2><p class="muted">它是一面镜子：把你最近说不清的“空”拆成可以命名的维度，再给你一个更具体的选择起点。游戏是补充，不是替代。</p><ul class="mini-list"><li>不测性格类型，不给你贴标签。</li><li>不鼓励用游戏逃避所有现实问题。</li><li>不把“玩得多”等同于“需求被满足”。</li></ul></div>' +
      '<div class="panel"><p class="eyebrow">你会得到</p><h3>一份需求画像</h3><p class="small muted">9 维需求条、核心需求排序、可自选的结果列表。</p><h3 style="margin-top:18px">一份游戏清单</h3><p class="small muted">Top 10 推荐、每款的匹配理由与门槛、可切换的雷达图。</p><h3 style="margin-top:18px">一份现实建议</h3><p class="small muted">优先回应哪些需求，以及什么时候该先放下游戏。</p></div>' +
    '</section>' +
    '<div class="notice"><span>ⓘ</span><div><strong>隐私：</strong>所有答案只保存在你的浏览器本地，不会上传。你可以随时导出结果图片，或复制结果链接 / 分享码。若正在经历持续的情绪困扰，请优先寻求现实中的专业支持。</div></div>';
  }

  function practicalHTML() {
    const d = state.practical;
    return '<section class="page page-narrow">' +
      '<p class="eyebrow">开始之前</p>' +
      '<h1 style="font-size:clamp(28px,4.5vw,44px)">三个现实条件，<br>可跳过。</h1>' +
      '<p class="lede">它们不参与心理评分，只用来过滤掉你玩不到、或不想碰的游戏。问卷本身只问需求与想补的意愿。</p>' +
      '<div class="panel">' +
        '<div class="field"><div class="field-label"><b>你主要在什么设备上玩？</b><span>用于过滤平台</span></div><div class="choice-row" data-group="device">' +
          DEVICE_OPTIONS.map(function (o) {
            return '<button class="choice ' + (d.device === o.id ? 'selected' : '') + '" data-practical="device" data-value="' + o.id + '">' + o.label + '</button>';
          }).join('') +
        '</div></div>' +
        '<div class="field"><div class="field-label"><b>每周大概能投入多少时间？</b><span>用于调整长/短游戏</span></div><div class="choice-row" data-group="time">' +
          TIME_OPTIONS.map(function (o) {
            return '<button class="choice ' + (d.time === o.id ? 'selected' : '') + '" data-practical="time" data-value="' + o.id + '">' + o.label + '</button>';
          }).join('') +
        '</div></div>' +
        '<div class="field" style="margin-bottom:8px"><div class="field-label"><b>有什么想避开的？</b><span>可多选</span></div><div class="choice-row" data-group="avoid">' +
          AVOID_OPTIONS.map(function (o) {
            return '<button class="choice multi ' + (d.avoid.indexOf(o.id) >= 0 ? 'selected' : '') + '" data-practical="avoid" data-value="' + o.id + '">' + o.label + '</button>';
          }).join('') +
        '</div><div class="field-help">如果都不介意，可以一个都不选。</div></div>' +
        '<hr class="divider">' +
        '<div class="btn-row"><button class="btn primary" data-action="begin-quiz">进入问卷</button><button class="btn ghost" data-action="skip-practical">跳过，直接开始</button></div>' +
      '</div>' +
      '<div class="notice blue"><span>ⓘ</span><div>这 ' + ITEMS.length + ' 道题大约需要 ' + DATA.minutes + '。请按第一反应作答，不要反复推敲“哪个更像正确答案”。</div></div>' +
    '</section>';
  }

  function questionHTML(item, index) {
    const value = state.answers[index];
    return '<div class="q-item ' + (value != null ? 'answered' : '') + '" data-index="' + index + '" id="q-' + item.id + '">' +
      '<div class="q-text"><span class="q-num">' + String(index + 1).padStart(2, '0') + '</span><span>' + esc(item.text) + '</span></div>' +
      '<div class="scale" role="radiogroup" aria-label="第 ' + (index + 1) + ' 题">' +
        [1, 2, 3, 4, 5].map(function (v) {
          return '<label class="opt"><input type="radio" name="' + item.id + '" value="' + v + '"' + (value === v ? ' checked' : '') + '>' +
            '<span class="opt-body"><b>' + v + '</b><small>' + LABELS[v] + '</small></span></label>';
        }).join('') +
      '</div>' +
    '</div>';
  }

  function quizHTML() {
    const section = SECTIONS[state.quizSection];
    const answered = state.answers.filter(function (v) { return v != null; }).length;
    const pct = (answered / ITEMS.length) * 100;
    const isLast = state.quizSection === SECTIONS.length - 1;
    return '<section class="quiz-shell">' +
      '<div class="quiz-progress">' +
        '<div class="progress-track"><div class="progress-fill" id="progress-fill" style="width:' + pct + '%"></div></div>' +
        '<div class="progress-meta"><span id="progress-count">已答 ' + answered + ' / ' + ITEMS.length + '</span><span>第 ' + (state.quizSection + 1) + ' / ' + SECTIONS.length + ' 部分</span></div>' +
      '</div>' +
      '<div class="quiz-head">' +
        '<p class="eyebrow">第 ' + (state.quizSection + 1) + ' 部分</p>' +
        '<h2>' + SECTION_TITLES[state.quizSection] + '</h2>' +
        '<p class="quiz-prompt">' + SECTION_PROMPTS[state.quizSection] + '</p>' +
        '<p class="tiny muted" style="margin:-4px 0 0">统一口径：现状题按过去两周；渴望题按真实愿望，不必考虑是否现实。</p>' +
      '</div>' +
      '<div class="quiz-legend"><span>完全不符</span><span>不太符合</span><span>一般</span><span>比较符合</span><span>完全符合</span></div>' +
      '<div class="q-list" id="q-list">' +
        section.items.map(function (item) { return questionHTML(item, ITEM_INDEX[item.id]); }).join('') +
      '</div>' +
      '<div class="quiz-footer">' +
        '<button class="btn ghost" data-action="quiz-back">上一部分</button>' +
        '<span class="progress-mini">本部分 ' + section.items.length + ' 题</span>' +
        '<button class="btn primary" id="quiz-next" data-action="quiz-next">' + (isLast ? '查看结果' : '下一部分') + '</button>' +
      '</div>' +
    '</section>';
  }

  function dimCardHTML(d, topIds) {
    const isTop = topIds.indexOf(d.id) >= 0;
    const weight = d.isModerator ? '调节' : (isTop ? '核心需求' : '');
    const barLabel = d.isModerator ? '强度' : '需求';
    let bars = '<div class="bar-row"><span>' + barLabel + '</span><div class="bar"><i style="width:' + (d.p * 10) + '%;background:' + d.color + '"></i></div><b>' + needWord(d.p) + '</b></div>';
    if (d.isModerator) bars += '<div class="mod-note">调节项，不参与主匹配</div>';
    return '<div class="dim-card ' + (isTop ? 'top' : '') + '" style="--dim-color:' + d.color + '">' +
      '<div class="dim-head"><span class="dim-dot" style="background:' + d.color + '"></span><b>' + d.name + '</b><span class="sub">' + d.sub + '</span><span class="weight">' + weight + '</span></div>' +
      bars +
    '</div>';
  }

  function radarSVG(p, game) {
    const cx = 200, cy = 178, R = 112;
    const axes = p.core;
    const angles = axes.map(function (_, i) { return -Math.PI / 2 + i * 2 * Math.PI / axes.length; });
    function pt(v, i) { return [cx + R * (v / 10) * Math.cos(angles[i]), cy + R * (v / 10) * Math.sin(angles[i])]; }
    function ring(v) { return axes.map(function (_, i) { return pt(v, i).join(','); }).join(' '); }
    function poly(vals) { return vals.map(function (v, i) { return pt(v, i).join(','); }).join(' '); }
    const covered = axes.map(function (d, i) { return game ? Math.min(game.g[i], d.p) : 0; });
    let s = '<svg viewBox="0 0 400 356" role="img" aria-label="这款游戏能补上多少需求">';
    [2.5, 5, 7.5, 10].forEach(function (v) {
      s += '<polygon points="' + ring(v) + '" fill="none" stroke="#e2d8c8" stroke-width="1"/>';
    });
    axes.forEach(function (_, i) {
      const q = pt(10, i);
      s += '<line x1="' + cx + '" y1="' + cy + '" x2="' + q[0] + '" y2="' + q[1] + '" stroke="#e2d8c8" stroke-width="1"/>';
    });
    s += '<polygon points="' + poly(covered) + '" fill="rgba(47,111,143,0.16)" stroke="#2f6f8f" stroke-width="2" stroke-linejoin="round"/>';
    axes.forEach(function (d, i) {
      const needPt = pt(d.p, i);
      s += '<line x1="' + cx + '" y1="' + cy + '" x2="' + needPt[0] + '" y2="' + needPt[1] + '" stroke="' + d.color + '" stroke-width="3" stroke-linecap="round" opacity="0.62"/>';
      s += '<circle cx="' + needPt[0] + '" cy="' + needPt[1] + '" r="4.4" fill="' + d.color + '" stroke="#fffdf8" stroke-width="1.5"/>';
    });
    axes.forEach(function (d, i) {
      const pp = pt(covered[i], i);
      s += '<circle cx="' + pp[0] + '" cy="' + pp[1] + '" r="3.2" fill="#2f6f8f"/>';
      const lx = cx + (R + 26) * Math.cos(angles[i]);
      const ly = cy + (R + 26) * Math.sin(angles[i]);
      const anchor = lx < cx - 12 ? 'end' : lx > cx + 12 ? 'start' : 'middle';
      const dy = ly < cy - 8 ? -4 : ly > cy + 8 ? 10 : 3;
      s += '<text x="' + lx + '" y="' + (ly + dy) + '" font-size="12" font-weight="600" fill="#26221c" text-anchor="' + anchor + '">' + d.name + '</text>';
      s += '<text x="' + lx + '" y="' + (ly + dy + 13) + '" font-size="10" fill="' + d.color + '" text-anchor="' + anchor + '">' + needWord(d.p) + '</text>';
    });
    s += '</svg>';
    return s;
  }

  function radarSummaryHTML(p, game) {
    if (!game) return '';
    const covered = p.core.map(function (d, i) {
      return { d: d, c: Math.min(game.g[i], d.p) };
    }).sort(function (a, b) { return b.c - a.c; }).slice(0, 3);
    return '<div class="radar-summary" id="radar-summary">' +
      '<div><span class="eyebrow">你最需要</span><p>' + p.top3.map(function (d) { return d.name; }).join('、') + '</p></div>' +
      '<div><span class="eyebrow blue">这款最补</span><p>' + covered.map(function (x) { return x.d.name; }).join('、') + '</p></div>' +
    '</div>';
  }

  function recsHTML(list) {
    return list.map(function (m) {
      const needs = m.topDims.map(function (x, i) {
        const v = Math.min(x.g, x.d.p);
        return '<span class="need-tag ' + (i === 0 ? 'main' : '') + '" style="border-color:' + x.d.color + ';background:' + x.d.color + '14">' +
          '<i style="background:' + x.d.color + '"></i><b>' + x.d.name + '</b><em>' + strengthWord(v) + '</em></span>';
      }).join('');
      const metaTags = '<span class="mini-tag">' + m.confidence + ' 级</span><span class="mini-tag">' + commitmentWord(m) + '</span>';
      return '<article class="rec-card" data-rec-id="' + m.id + '">' +
        '<button class="rec-remove" data-action="remove-result-game" data-game="' + m.id + '" aria-label="从结果中移除 ' + esc(m.name) + '" title="从结果中移除">×</button>' +
        '<div class="rec-top">' +
          '<div class="rec-heading">' +
            '<div class="rec-title"><h3>' + esc(m.name) + '</h3><span class="en">' + esc(m.en) + '</span></div>' +
            '<div class="rec-meta">' + m.year + ' · ' + platformsText(m.platforms) + ' · ' + m.genres.map(esc).join(' / ') + '</div>' +
          '</div>' +
          '<div class="rec-fit"><b>' + fitWord(m.needFit) + '</b><span>契合度</span></div>' +
        '</div>' +
        '<div class="rec-body">' +
          '<div class="rec-needs">' + needs + '</div>' +
          (m.caveats.length ? '<p class="rec-caveat">注意：' + m.caveats[0] + '</p>' : '') +
          '<div class="rec-bottom"><div class="rec-tags">' + metaTags + '</div>' +
            '<div class="rec-actions"><button class="btn tiny" data-action="radar" data-game="' + m.id + '">需求图</button><button class="btn tiny ghost" data-action="detail" data-game="' + m.id + '">详情</button></div>' +
          '</div>' +
        '</div>' +
      '</article>';
    }).join('');
  }

  function altHTML(list, note) {
    return '<div class="alt-grid">' + list.map(function (m) {
      return '<div class="alt-card"><b>' + esc(m.name) + '</b><span>' + fitWord(m.needFit) + ' · ' + note + '</span><p>' + m.reason + '</p></div>';
    }).join('') + '</div>';
  }

  function resultHTML() {
    ensureResult();
    const p = state.result;
    if (!p) {
      return '<section class="page page-narrow"><div class="empty"><b>还没有完成问卷</b><p>先答完 ' + ITEMS.length + ' 道题，才能生成匹配结果。</p><button class="btn primary" data-action="start">开始问卷</button></div></section>';
    }
    const info = state.matchInfo || { relaxed: [], poolSize: GAMES.length };
    const coreCount = GAMES.filter(function (g) { return g.core; }).length;
    const topIds = p.top.slice(0, 3).map(function (d) { return d.id; });
    const visible = visibleMatches();
    let selected = state.matches.find(function (m) { return m.id === state.selectedGameId; }) || null;
    if (!selected || !visible.some(function (m) { return m.id === selected.id; })) selected = visible[0] || null;
    if (selected) state.selectedGameId = selected.id;
    const radarPool = visible.slice(0, 10);
    if (selected && !radarPool.some(function (m) { return m.id === selected.id; })) radarPool.push(selected);
    const radarOptions = radarPool.map(function (m) {
      return '<option value="' + m.id + '"' + (selected && m.id === selected.id ? ' selected' : '') + '>' + esc(m.name) + '</option>';
    }).join('');

    const notes = [];
    if (p.lowDesire.length) notes.push('「' + p.lowDesire.map(function (d) { return d.name; }).join('、') + '」需求明显，但你想补的意愿不高——系统已降低它的权重。');
    if (p.conflicts.length) notes.push('「' + p.conflicts.map(function (d) { return d.name; }).join('、') + '」现状与想补的意愿差距较大，结果会偏保守。');
    if (p.flags.straight || p.flags.lowVariance) notes.push('答案一致性较高，可能影响精度；建议隔几天重测一次。');
    if (p.flags.fast) notes.push('作答用时较短，建议按第一反应重测一次，结果会更稳。');

    const defaultAvailable = state.matches.filter(function (m) { return state.removedIds.indexOf(m.id) < 0; }).length;
    const canMore = state.visibleRecs < Math.min(20, defaultAvailable);
    const curated = state.removedIds.length > 0 || state.addedIds.length > 0 || state.visibleRecs > 10;
    const lowPressure = p.d8 >= 7 ? state.matches.filter(function (m) { return m.load <= 4 && m.rank <= 30 && state.removedIds.indexOf(m.id) < 0; }).slice(0, 3) : [];
    const socialFriendly = p.d9 >= 7 ? state.matches.filter(function (m) { return m.g[8] <= 4 && m.g[2] >= 5 && m.rank <= 40 && state.removedIds.indexOf(m.id) < 0; }).slice(0, 3) : [];

    return '<section class="result-hero page">' +
      '<p class="eyebrow">你的需求画像</p>' +
      '<h1>' + esc(p.label) + '</h1>' +
      '<p class="lede">' + profileNarrative(p) + '</p>' +
      '<div class="result-badges">' +
        '<span class="chip accent">最需要</span>' +
        p.top3.map(function (d) { return '<span class="mini-tag dim-tag" style="border-color:' + d.color + ';background:' + d.color + '12"><i class="dim-tag-dot" style="background:' + d.color + '"></i>' + d.name + '</span>'; }).join('') +
        '<span class="chip blue">情绪负荷：' + pressureWord(p.d8, false) + '</span>' +
        '<span class="chip">社交压力：' + pressureWord(p.d9, true) + '</span>' +
        (p.highBoth.length ? '<span class="chip gold">现实优先：' + p.highBoth.map(function (d) { return d.name; }).join('、') + '</span>' : '') +
      '</div>' +
      '<div class="result-actions">' +
        '<button class="btn primary" data-action="export-image">导出结果图片</button>' +
        '<button class="btn" data-action="copy-link">复制结果链接/码</button>' +
        '<button class="btn ghost" data-action="print">打印 / 存 PDF</button>' +
        '<button class="btn ghost" data-action="restart">重新测一次</button>' +
      '</div>' +
      (state.shareMode ? '<div class="notice blue"><span>ⓘ</span><div>你正在查看一份分享结果。答案和自选列表来自分享码，不会上传到任何服务器。</div></div>' : '') +
    '</section>' +
    '<section class="panel" id="profile-panel">' +
      '<div class="section-head"><h2>你的需求排序</h2><p>越靠前，越值得优先回应</p></div>' +
      '<div class="profile-summary">' +
        '<div class="profile-lead"><p class="eyebrow">当前最需要</p><div class="chip-row">' +
          p.top3.map(function (d) { return '<span class="need-tag" style="border-color:' + d.color + ';background:' + d.color + '14"><i style="background:' + d.color + '"></i><b>' + d.name + '</b></span>'; }).join('') +
        '</div><p class="small muted" style="margin:14px 0 0">这些不是“缺点”，而是此刻更值得被回应的地方。界面只显示强弱词，不显示分数。</p></div>' +
        '<div class="dim-grid">' + p.dims.map(function (d) { return dimCardHTML(d, topIds); }).join('') + '</div>' +
      '</div>' +
      (notes.length ? '<div class="notice" style="margin-top:16px"><span>ⓘ</span><div>' + notes.join(' ') + '</div></div>' : '') +
    '</section>' +
    '<section class="panel radar-panel" id="radar-panel">' +
      '<div class="radar-head"><div><h2>你的需求，它补多少</h2><p class="small muted" style="margin:0">面积越大，这款游戏越能补上你当前的需求；不是拿游戏和你的需求比高低。</p></div>' +
        (selected ? '<select class="select" id="radar-select" aria-label="切换游戏">' + radarOptions + '</select>' : '') +
      '</div>' +
      radarSummaryHTML(p, selected) +
      '<div class="radar-wrap" id="radar-svg-wrap">' + radarSVG(p, selected) + '</div>' +
      '<div class="radar-legend"><span><i class="legend-swatch" style="background:#2f6f8f"></i>蓝色面积：补足程度</span><span><i class="legend-dot-multi"></i>彩色点/线：你的需求强度</span><span>不是游戏品质排名</span></div>' +
      (selected ? '<p class="radar-note">颜色对应维度；点/线离中心越远，表示你在这维的需求越强；蓝色面积表示这款游戏能补上的部分。</p>' : '') +
    '</section>' +
    '<section class="panel" id="advice-panel">' +
      '<div class="section-head"><h2>先处理现实，再选游戏</h2><p>按你的前两位需求生成</p></div>' +
      '<div class="advice-grid">' + buildAdvice(p).map(function (c, i) {
        return '<div class="advice-card"><h3><span class="kicker-number">' + (i + 1) + '</span>' + c.title + '</h3><ul>' + c.items.map(function (x) { return '<li>' + x + '</li>'; }).join('') + '</ul></div>';
      }).join('') + '</div>' +
      '<div class="notice" style="margin-top:14px"><span>ⓘ</span><div>如果某个需求既很明显、想补的意愿也很强，它通常不只是“想玩”，而是现实中需要被回应。游戏可以给你喘息，但别让它成为唯一的出口。</div></div>' +
    '</section>' +
    (lowPressure.length ? '<section class="panel"><div class="section-head"><h2>低情绪负担的选择</h2><p>给压力偏高的你</p></div>' + altHTML(lowPressure, '低负荷') + '</section>' : '') +
    (socialFriendly.length ? '<section class="panel"><div class="section-head"><h2>想连接，但不想被社交压住</h2><p>低强制社交，仍保留一些共同做事</p></div>' + altHTML(socialFriendly, '低社交压力') + '</section>' : '') +
    '<section class="panel" id="recommendations">' +
      '<div class="section-head"><h2>为你推荐</h2><p>默认使用全部 ' + GAMES.length + ' 款 · <label class="inline-check"><input type="checkbox" id="core-only"' + (state.coreOnly ? ' checked' : '') + '> 仅看 ' + coreCount + ' 款核心库</label></p></div>' +
      '<div class="result-tools">' +
        '<div class="search-wrap"><svg class="search-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"></circle><path d="m20 20-3.5-3.5"></path></svg><input class="search-input" id="result-search" type="search" placeholder="搜索并加入一款你喜欢的游戏…" value="' + esc(state.resultQuery) + '" autocomplete="off"></div>' +
        '<div class="result-search-results" id="result-search-results" hidden></div>' +
        '<p class="small muted result-tools-note">不喜欢可以点右上角移除；复制结果链接时，会以你当前这份列表为准。</p>' +
      '</div>' +
      (info.relaxed.length ? '<div class="notice" style="margin-bottom:12px"><span>ⓘ</span><div>符合全部条件的游戏不足，已放宽：' + info.relaxed.join('、') + '。你仍可以在游戏库里按平台和类型手动筛选。</div></div>' : '') +
      '<div class="rec-list" id="rec-list">' + (visible.length ? recsHTML(visible) : '<div class="empty"><b>列表空了</b><p>用上方搜索加入一款你喜欢的游戏，或点“恢复默认列表”。</p></div>') + '</div>' +
      '<div class="rec-more-row">' +
        (canMore ? '<button class="btn" data-action="more-recs">再看 10 款</button>' : '') +
        (curated ? '<button class="btn ghost" data-action="reset-curation">恢复默认列表</button>' : '') +
      '</div>' +
    '</section>' +
    '<div class="notice blue"><span>ⓘ</span><div>界面只显示“强 / 中 / 弱”和匹配理由，不显示数字分数，避免把“高”误读成“好”。游戏详情里可以看评分依据，也可以按你的实际体验手动校正。</div></div>';
  }

  function libraryHTML() {
    return '<section class="page">' +
      '<p class="eyebrow">游戏库</p>' +
      '<h1 style="font-size:clamp(30px,4.6vw,46px)">' + GAMES.length + ' 款游戏，<br>各自能补什么。</h1>' +
      '<p class="lede">这里不是“好不好玩”的排名，而是每款游戏最能提供哪些心理体验。界面只显示强弱词，不显示分数，避免把“高”误读成“好”。</p>' +
      '<div class="library-controls">' +
        '<div class="search-wrap"><svg class="search-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"></circle><path d="m20 20-3.5-3.5"></path></svg><input class="search-input" id="search-input" type="search" placeholder="搜索游戏名、英文名、类型…" value="' + esc(state.libraryQuery) + '" autocomplete="off"></div>' +
        '<div class="filter-row"><span class="filter-label">平台</span>' +
          [{ id: 'all', label: '全部' }, { id: 'PC', label: 'PC' }, { id: 'PS', label: 'PS' }, { id: 'XB', label: 'Xbox' }, { id: 'NS', label: 'Switch' }, { id: 'Mobile', label: '手机' }].map(function (o) {
            return '<button class="filter-chip ' + (state.libraryPlatform === o.id ? 'selected' : '') + '" data-filter-platform="' + o.id + '">' + o.label + '</button>';
          }).join('') +
        '</div>' +
        '<div class="filter-row"><span class="filter-label">类型</span><span id="genre-chips">' + genreChipsHTML() + '</span></div>' +
      '</div>' +
     '<div class="section-head"><p id="library-count" class="small muted"></p><p class="small muted">默认全部参与匹配；核心 = 已复核，扩展 = 置信度较低；详情看 A/B/C 置信度</p></div>' +
      '<div class="game-grid" id="game-grid"></div>' +
    '</section>';
  }

  function genreChipsHTML() {
    const counts = {};
    GAMES.forEach(function (g) {
      (g.genres || []).forEach(function (x) { counts[x] = (counts[x] || 0) + 1; });
    });
    const genres = Object.keys(counts).sort(function (a, b) { return counts[b] - counts[a]; }).slice(0, 12);
    return '<button class="filter-chip ' + (state.libraryGenre === 'all' ? 'selected' : '') + '" data-filter-genre="all">全部</button>' +
      genres.map(function (g) {
        return '<button class="filter-chip ' + (state.libraryGenre === g ? 'selected' : '') + '" data-filter-genre="' + esc(g) + '">' + esc(g) + '</button>';
      }).join('');
  }

  function filteredGames() {
    const q = state.libraryQuery.trim().toLowerCase();
    return GAMES.filter(function (g) {
      if (state.libraryPlatform !== 'all') {
        const plats = g.platforms || [];
        const ok = plats.indexOf(state.libraryPlatform) >= 0 || (state.libraryPlatform === 'NS' && plats.indexOf('NS2') >= 0);
        if (!ok) return false;
      }
      if (state.libraryGenre !== 'all' && (g.genres || []).indexOf(state.libraryGenre) < 0) return false;
      if (!q) return true;
      const hay = [g.name, g.en, g.year, (g.genres || []).join(' '), (g.tone || []).join(' '), g.tagline].join(' ').toLowerCase();
      return hay.indexOf(q) >= 0;
    });
  }

  function gameCardHTML(g) {
    const top = g.g.slice(0, 7).map(function (v, i) { return { v: v, d: CORE[i] }; })
      .sort(function (a, b) { return b.v - a.v; }).slice(0, 3);
    return '<button class="game-card" data-action="detail" data-game="' + g.id + '">' +
      '<span class="score-badge">' + (g.core ? '核心' : '扩展') + '</span>' +
      '<span class="game-title">' + esc(g.name) + '</span><span class="en">' + esc(g.en) + '</span>' +
      '<span class="meta">' + g.year + ' · ' + platformsText(g.platforms) + '</span>' +
      '<span class="top-dims">' + top.map(function (x) { return '<span class="mini-tag dim-tag" style="border-color:' + x.d.color + ';background:' + x.d.color + '12"><i class="dim-tag-dot" style="background:' + x.d.color + '"></i>' + x.d.name + '</span>'; }).join('') + '</span>' +
    '</button>';
  }

  function renderLibraryGrid() {
    const grid = document.getElementById('game-grid');
    const count = document.getElementById('library-count');
    if (!grid) return;
    const list = filteredGames();
    grid.innerHTML = list.length ? list.map(gameCardHTML).join('') :
      '<div class="empty" style="grid-column:1/-1"><b>没有找到匹配的游戏</b><p>试试减少筛选条件，或换一个关键词。</p></div>';
    if (count) count.textContent = '显示 ' + list.length + ' / ' + GAMES.length + ' 款';
  }

  function aboutHTML() {
    const confA = GAMES.filter(function (g) { return g.confidence === 'A'; }).length;
    const confB = GAMES.filter(function (g) { return g.confidence === 'B'; }).length;
    const confC = GAMES.filter(function (g) { return g.confidence === 'C'; }).length;
    const coreCount = GAMES.filter(function (g) { return g.core; }).length;
    const extendedCount = GAMES.length - coreCount;
    const rows = DIMS.map(function (d) {
      return '<tr><td><b>' + d.name + '</b><br><span class="tiny">' + d.id + '</span></td><td>' + d.playerDesc + '</td><td>' + d.gameDesc + '</td></tr>';
    }).join('');
    const anchors = [
      ['D1 胜任感', '几乎无成长/反馈', '有等级或技能成长，反馈一般', '深 build、硬核掌握、天梯/终局，成长反馈极强'],
      ['D2 自主性', '线性、固定路线', '有 build/路线选择，但主线固定', '开放世界/沙盒/多解，目标与路线自定'],
      ['D3 归属连接', '纯单机，无社交层', '可选合作或轻度社区', '合作/公会/团队是核心，社群强'],
      ['D4 意义感', '抽象、无叙事使命', '类型化故事，有基本动机', '史诗叙事、道德选择、世界影响强'],
      ['D5 身份表达', '固定角色，几乎无定制', '有外观/流派选择', '捏人、build、住房、创作，表达空间大'],
      ['D6 秩序可控', '混乱、规则不透明', '有结构但存在明显随机性', '规则清晰、可规划、可预测，掌控感强'],
      ['D7 刺激新奇', '静态、重复、低刺激', '有变化但节奏温和', '持续探索/随机/强视听，新鲜感强'],
      ['D8 沉浸/心流', '浅、易分心', '能投入，但可随时中断', '深度沉浸、忘记时间，VR/强氛围'],
      ['D9 社交强制', '纯单机，无社交要求', '可选组队/社区', '强制团队、竞技身份压力大']
    ].map(function (r) { return '<tr><td><b>' + r[0] + '</b></td><td>' + r[1] + '</td><td>' + r[2] + '</td><td>' + r[3] + '</td></tr>'; }).join('');

    return '<section class="page prose">' +
      '<p class="eyebrow">方法说明</p>' +
      '<h1 style="font-size:clamp(30px,5vw,52px)">它不是“你适合玩什么”，<br>而是“你现在需要什么”。</h1>' +
      '<p class="lede">这套工具把“我想玩游戏”拆成 9 个可以命名的体验维度，再用同一套维度给游戏打分。它不预测你会不会喜欢某款游戏，而是估计：这款游戏能不能接住你当前最需要的那几种体验。</p>' +
      '<div class="notice"><span>ⓘ</span><div><strong>先说清楚：</strong>它不是心理诊断，不替代专业评估；游戏评分是专家编码，不是品质排名。你完全可能不喜欢一款“匹配度高”的游戏——匹配度只描述需求与供给的结构关系。</div></div>' +
      '<h2>1. 九个维度</h2>' +
      '<p>前 7 维参与主匹配；D8 情绪调节、D9 社交压力只做排序修正。这样设计是为了避免把“焦虑”或“社恐”直接当成一种游戏类型。</p>' +
      '<table><thead><tr><th>维度</th><th>玩家侧：需求</th><th>游戏侧：供给</th></tr></thead><tbody>' + rows + '</tbody></table>' +
      '<h2>2. ' + ITEMS.length + ' 题怎么计分</h2>' +
      '<p>每个核心维度有 ' + DATA.gPerDim + ' 道“现状 G”和 ' + DATA.wPerDim + ' 道“愿望 W”，正反向题各半；D8、D9 各有 8 道。每题 1–5 分，反向题按 6−x 计分。子量表均值线性映射到 0–10。</p>' +
      '<div class="formula">G_i = (mean(G题) − 1) / 4 × 10<br>W_i = (mean(W题) − 1) / 4 × 10<br>p_i = (G_i + W_i) / 2<br>w_i = G_i × W_i / Σ(G × W)</div>' +
      '<p><strong>为什么用 G×W：</strong>只看现状，会把“很孤独但排斥网游”的人推给 MMO；只看愿望，会把“想玩但当前并不缺少”的人推给错误方向。G×W 同时要求“确实缺”和“愿意补”。</p>' +
      '<p><strong>匹配时再加一次权：</strong>显示权重仍是 G×W；实际计算时用 w<sup>1.3</sup> 归一化，把最核心的 2–3 个需求再放大，避免“什么都缺一点”把真正的核心稀释掉。</p>' +
      '<h2>3. 游戏怎么评分</h2>' +
      '<p>每款游戏按同一套 0–10 行为锚点逐维编码。评分依据包括：玩法结构、成长/选择/社交系统的实际强度、玩家常见体验与公开口碑。每款标一个置信度：A 高、B 中、C 低（新作或争议作）。</p>' +
      '<table><thead><tr><th>维度</th><th>0–2</th><th>5 左右</th><th>8–10</th></tr></thead><tbody>' + anchors + '</tbody></table>' +
      '<p>分数不是“媒体均分”，也不是“销量”。一款 9 分的游戏可能在 D4 只有 3 分；一款小体量游戏也可能在 D6 拿 9 分。我们关心的是<strong>供给结构</strong>。</p>' +
      '<h2>4. 匹配怎么算</h2>' +
      '<div class="formula">needFit = Σ(w_i^1.3 × min(g_i, p_i)) / Σ(w_i^1.3 × p_i)<br>shape = Σ(w_i^1.3 × p_i × g_i) / sqrt(Σ(w_i^1.3 × p_i²) × Σ(w_i^1.3 × g_i²))<br>base = 0.8 × needFit + 0.2 × shape<br>final = base × 情绪调节 × 社交调节 × 核心需求缺口惩罚 × 时长/商业化修正</div>' +
      '<p><strong>needFit</strong> 回答“你的核心需求被满足了多少”；<strong>shape</strong> 是交接方案里的加权余弦，用来避免“供给很高但结构完全不对”。两者 8:2 混合，让“补上核心需求”优先于“整体形状相似”。</p>' +
      '<p><strong>情绪调节：</strong>D8 高时，沉浸度高的游戏轻微加分，情绪负担重的游戏轻微减分。<strong>社交调节：</strong>D9 高时，强制社交的游戏降权；如果 D3 的渴望也高，降权会放缓，因为“想连接但怕评价”不该被直接推去单机。</p>' +
      '<p><strong>核心需求缺口惩罚：</strong>如果一款游戏在你最重要的 3 个维度中有一维供给低于需求的 75%，会被温和扣分，避免“某一维需求很强但游戏完全不给”却因其他维高分排到前面。</p>' +
      '<p>页面不显示数字匹配指数，只显示“很契合 / 较契合 / 可以试试”这类强弱词；分数只用于内部排序，不是概率，也不是“你会喜欢”的百分比。</p>' +
      '<h2>5. 数据与可信度</h2>' +
      '<ul>' +
        '<li>当前版本：' + esc(DATA.generated) + '，' + GAMES.length + ' 款游戏，' + ITEMS.length + ' 道题。</li>' +
        '<li>选品偏向全球影响力 + 国内可玩性，覆盖单机、合作、MMO、竞技、手游与独立游戏。</li>' +
        '<li>推荐默认使用全部 ' + GAMES.length + ' 款；可勾选仅看 ' + coreCount + ' 款核心库。' + extendedCount + ' 款扩展库参与排序，但置信度较低时会被轻微降权。</li>' +
        '<li>评分是编辑编码，不是众包均值。' + confA + ' 款为 A 级置信度，' + confB + ' 款为 B，' + confC + ' 款为 C（新作或数据不足）。</li>' +
        '<li>新作、资料片与赛季更新可能改变供给结构；建议每 6–12 个月校对一次。</li>' +
      '</ul>' +
      '<h2>6. 隐私与边界</h2>' +
      '<p>所有计算在浏览器本地完成，不上传答案，不需要登录。分享链接只编码你的 ' + ITEMS.length + ' 个选项、3 个现实条件和当前自选列表，不包含任何身份信息。清除浏览器数据会丢失记录。</p>' +
      '<p>如果你正处于持续的低落、焦虑、失眠或功能受损状态，请优先寻求专业帮助。这个工具最多帮你把“我到底需要什么”说得更清楚一点，不能替代治疗、咨询或现实中的关系。</p>' +
      '<h2>7. 如何扩充游戏库</h2>' +
      '<p>项目里附了 <code>游戏评分表.csv</code>，字段包括中英文名、年份、平台、模式、类型、9 维分数、情绪负担、难度、单局/总时长、基调、口碑、置信度、一句话介绍与内容警告。新增一行后，用同目录的 <code>build.py</code> 重新生成单文件版即可。</p>' +
      '<div class="notice blue"><span>ⓘ</span><div>如果你不打算自己跑脚本，也可以把新增游戏按同样格式发给我，我帮你并入库并重新打包。</div></div>' +
      '<div class="btn-row" style="margin-top:18px"><button class="btn primary" data-action="start">开始问卷</button><button class="btn ghost" data-nav="library">逛游戏库</button></div>' +
    '</section>';
  }

  /* ---------------- result helpers ---------------- */

  function ensureResult() {
    if (!state.result && state.answers.every(function (v) { return v != null; })) {
      state.result = computeProfile(state.answers);
      const info = matchGames(state.result, state.practical, state.coreOnly);
      state.matches = info.list;
      state.matchInfo = info;
      if (!state.selectedGameId && state.matches[0]) state.selectedGameId = state.matches[0].id;
    }
    state.addedIds.forEach(function (id) { ensureScoredGame(id); });
    if (!state.selectedGameId || !visibleMatches().some(function (m) { return m.id === state.selectedGameId; })) {
      state.selectedGameId = visibleMatches()[0] ? visibleMatches()[0].id : null;
    }
  }

  function selectRadarGame(id) {
    if (!state.result) return;
    const game = state.matches.find(function (m) { return m.id === id; });
    if (!game) return;
    state.selectedGameId = id;
    const sel = document.getElementById('radar-select');
    if (sel) {
      if (!sel.querySelector('option[value="' + id + '"]')) {
        const opt = document.createElement('option');
        opt.value = id;
        opt.textContent = game.name;
        sel.appendChild(opt);
      }
      sel.value = id;
    }
    const wrap = document.getElementById('radar-svg-wrap');
    if (wrap) wrap.innerHTML = radarSVG(state.result, game);
    const summary = document.getElementById('radar-summary');
    if (summary) summary.outerHTML = radarSummaryHTML(state.result, game);
    const panel = document.getElementById('radar-panel');
    if (panel) panel.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function updateRadarFromSelect(value) {
    if (!state.result) return;
    const game = state.matches.find(function (m) { return m.id === value; });
    if (!game) return;
    state.selectedGameId = value;
    const wrap = document.getElementById('radar-svg-wrap');
    if (wrap) wrap.innerHTML = radarSVG(state.result, game);
    const summary = document.getElementById('radar-summary');
    if (summary) summary.outerHTML = radarSummaryHTML(state.result, game);
  }

  /* ---------------- modal ---------------- */

  function gameModalHTML(g) {
    const rows = DIMS.map(function (d, i) {
      return '<div class="detail-row"><span>' + d.name + '</span><div class="detail-bar"><i style="width:' + (g.g[i] * 10) + '%;background:' + d.color + '"></i></div><b class="qual">' + supplyWord(g.g[i]) + '</b></div>';
    }).join('');
    const warnings = (g.warn || []).length ? '<div class="notice" style="margin-top:12px"><span>⚠</span><div><strong>注意：</strong>' + (g.warn || []).map(warnText).join('、') + '</div></div>' : '';
    const top = g.g.slice(0, 7).map(function (v, i) { return { v: v, d: CORE[i] }; }).sort(function (a, b) { return b.v - a.v; }).slice(0, 3);
    const calibrated = !!state.gameOverrides[g.id];
    const cal = '<details class="calibrate"><summary>我觉得评分不准？手动校正</summary>' +
      '<p class="tiny muted">按你的实际体验调整 9 个维度；数值只用于内部计算，不会显示在推荐卡上。只保存在本机，并立即影响匹配。</p>' +
      DIMS.map(function (d, i) {
        return '<label class="cal-row"><span>' + d.name + '</span><input type="range" data-cal="' + i + '" min="0" max="10" step="1" value="' + g.g[i] + '"><b>' + g.g[i] + '</b></label>';
      }).join('') +
      '<div class="btn-row"><button class="btn tiny primary" data-action="save-calibration" data-game="' + g.id + '">保存校正</button><button class="btn tiny ghost" data-action="reset-calibration" data-game="' + g.id + '">恢复默认</button></div>' +
    '</details>';
    return '<div class="modal-backdrop" data-modal-backdrop><div class="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title">' +
      '<div class="modal-head"><div><p class="eyebrow">游戏评分</p><h2 id="modal-title" style="font-size:28px;margin-bottom:2px">' + esc(g.name) + '</h2><p class="muted small" style="margin:0">' + esc(g.en) + ' · ' + g.year + '</p></div><button class="modal-close" data-action="close-modal" aria-label="关闭">×</button></div>' +
      '<p style="margin-top:12px">' + esc(g.tagline) + '</p>' +
      '<div class="detail-meta">' + (g.platforms || []).map(function (p) { return '<span class="chip blue">' + (PLATFORM_LABELS[p] || p) + '</span>'; }).join('') + (g.modes || []).map(function (m) { return '<span class="chip">' + m + '</span>'; }).join('') + (g.genres || []).map(function (x) { return '<span class="chip">' + esc(x) + '</span>'; }).join('') + '<span class="chip ' + (g.core ? 'accent' : 'gold') + '">' + (g.core ? '核心库' : '扩展库') + '</span><span class="chip gold">口碑 ' + esc(g.reception) + '</span>' + (calibrated ? '<span class="chip gold">已个人校正</span>' : '') + '</div>' +
      '<div class="detail-bars">' + rows + '</div>' +
      '<div class="chip-row">' + top.map(function (x) { return '<span class="need-tag" style="border-color:' + x.d.color + ';background:' + x.d.color + '14"><i style="background:' + x.d.color + '"></i><b>' + x.d.name + '</b><em>' + supplyWord(x.v) + '</em></span>'; }).join('') + '</div>' +
      '<div class="notice blue" style="margin-top:12px"><span>ⓘ</span><div>评分依据：玩法结构 + 公开口碑；不是品质评分。置信度 ' + g.confidence + '；情绪负担 ' + loadWord(g.load) + '；难度 ' + diffWord(g.difficulty) + '；投入 ' + commitmentWord(g) + '；' + g.session + '单局 · ' + g.length + '总时长。玩过后可在下方手动校正。</div></div>' +
      warnings +
      cal +
      '<div class="btn-row" style="margin-top:16px">' +
        (state.result ? '<button class="btn primary" data-action="compare-game" data-game="' + g.id + '">用我的结果对比</button>' : '') +
        '<button class="btn ghost" data-action="close-modal">关闭</button>' +
      '</div>' +
    '</div></div>';
  }

  function openGameModal(id) {
    const g = getGame(id);
    if (!g) return;
    const existing = document.querySelector('.modal-backdrop');
    if (existing) existing.remove();
    document.body.insertAdjacentHTML('beforeend', gameModalHTML(g));
    document.body.style.overflow = 'hidden';
    const close = document.querySelector('.modal-close');
    if (close) close.focus();
  }

  function closeModal() {
    const el = document.querySelector('.modal-backdrop');
    if (el) el.remove();
    document.body.style.overflow = '';
  }

  /* ---------------- export ---------------- */

  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text);
    }
    return new Promise(function (resolve, reject) {
      try {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.focus();
        ta.select();
        const ok = document.execCommand('copy');
        ta.remove();
        ok ? resolve() : reject(new Error('copy failed'));
      } catch (e) { reject(e); }
    });
  }

  function encodeShare() {
    const digits = state.answers.map(function (v) { return v == null ? '0' : String(v); }).join('');
    const dev = { any: 'a', pc: 'p', console: 'c', mobile: 'm' }[state.practical.device] || 'a';
    const time = { fragmented: 'f', low: 'l', mid: 'm', high: 'h', unknown: 'u' }[state.practical.time] || 'u';
    const mask = (state.practical.avoid || []).reduce(function (m, x) {
      return m | ({ horror: 1, competitive: 2, social: 4, gacha: 8 }[x] || 0);
    }, 0);
    const num = function (id) { return String(parseInt(String(id).replace(/^g/, ''), 10)); };
    const removed = state.removedIds.map(num).filter(function (x) { return x !== 'NaN'; }).join(',') || '0';
    const added = state.addedIds.map(num).filter(function (x) { return x !== 'NaN'; }).join(',') || '0';
    return 'v3-' + digits + '-' + dev + '.' + time + '.' + mask.toString(16) + '~' + state.visibleRecs + '~' + removed + '~' + added;
  }

  function parseCode(code) {
    const raw = String(code || '').trim();
    const v3 = new RegExp('^v3-([1-5]{' + ITEMS.length + '})-([apcm])\\.([flmhu])\\.([0-9a-f])~(\\d{1,2})~([0-9,]+)~([0-9,]+)$');
    const m3 = raw.match(v3);
    if (m3) {
      const ids = function (s) {
        return String(s).split(',').map(function (x) { return Number(x); }).filter(function (n) { return Number.isFinite(n) && n >= 1 && n <= GAMES.length; }).map(function (n) { return 'g' + String(n).padStart(3, '0'); });
      };
      return {
        answers: m3[1].split('').map(function (c) { return Number(c); }),
        practical: {
          device: { a: 'any', p: 'pc', c: 'console', m: 'mobile' }[m3[2]] || 'any',
          time: { f: 'fragmented', l: 'low', m: 'mid', h: 'high', u: 'unknown' }[m3[3]] || 'unknown',
          avoid: avoidFromMask(parseInt(m3[4], 16))
        },
        visibleRecs: clamp(Number(m3[5]) || 10, 1, 20),
        removedIds: ids(m3[6]),
        addedIds: ids(m3[7])
      };
    }
    const v2 = new RegExp('^v2-([1-5]{' + ITEMS.length + '})-([apcm])\\.([lmhu])\\.([0-9a-f])$');
    const m = raw.match(v2);
    if (!m) return null;
    return {
      answers: m[1].split('').map(function (c) { return Number(c); }),
      practical: {
        device: { a: 'any', p: 'pc', c: 'console', m: 'mobile' }[m[2]] || 'any',
        time: { l: 'low', m: 'mid', h: 'high', u: 'unknown' }[m[3]] || 'unknown',
        avoid: avoidFromMask(parseInt(m[4], 16))
      },
      visibleRecs: 10,
      removedIds: [],
      addedIds: []
    };
  }

  function avoidFromMask(mask) {
    const avoid = [];
    if (mask & 1) avoid.push('horror');
    if (mask & 2) avoid.push('competitive');
    if (mask & 4) avoid.push('social');
    if (mask & 8) avoid.push('gacha');
    return avoid;
  }

  function loadFromCode(code) {
    const parsed = parseCode(code);
    if (!parsed) return false;
    state.answers = parsed.answers;
    state.practical = parsed.practical;
    state.startedAt = Date.now() - 11 * 60 * 1000;
    state.completedAt = Date.now();
    state.result = null;
    state.matches = [];
    state.matchInfo = null;
    state.selectedGameId = null;
    state.visibleRecs = parsed.visibleRecs || 10;
    state.removedIds = parsed.removedIds || [];
    state.addedIds = parsed.addedIds || [];
    state.resultQuery = '';
    state.coreOnly = false;
    state.screen = 'result';
    state.shareMode = true;
    ensureResult();
    state.addedIds.forEach(function (id) { ensureScoredGame(id); });
    if (!state.selectedGameId) state.selectedGameId = visibleMatches()[0] ? visibleMatches()[0].id : null;
    return true;
  }

  function wrapText(ctx, text, x, y, maxWidth, lineHeight, maxLines) {
    const chars = String(text).split('');
    let line = '';
    let lines = 0;
    for (let i = 0; i < chars.length; i++) {
      const test = line + chars[i];
      if (ctx.measureText(test).width > maxWidth && line) {
        ctx.fillText(line, x, y);
        y += lineHeight;
        lines++;
        line = chars[i];
        if (lines >= maxLines - 1) break;
      } else {
        line = test;
      }
    }
    if (line) ctx.fillText(line, x, y);
    return y;
  }

  function exportImage() {
    ensureResult();
    if (!state.result) return;
    const p = state.result;
    const top = visibleMatches().slice(0, 5);
    const W = 1080, H = 1350;
    const canvas = document.createElement('canvas');
    canvas.width = W; canvas.height = H;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#f7f3ea'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#c45d3c'; ctx.fillRect(0, 0, W, 14);

    ctx.fillStyle = '#26221c';
    ctx.font = '700 52px "PingFang SC","Microsoft YaHei",sans-serif';
    ctx.fillText('心理需求 × 游戏匹配', 72, 110);
    ctx.font = '400 24px "PingFang SC","Microsoft YaHei",sans-serif';
    ctx.fillStyle = '#6f675c';
    ctx.fillText('一份关于“我现在需要什么体验”的答案', 72, 152);
    ctx.textAlign = 'right';
    ctx.font = '400 20px "PingFang SC","Microsoft YaHei",sans-serif';
    ctx.fillText(new Date().toLocaleDateString('zh-CN'), W - 72, 110);
    ctx.textAlign = 'left';

    ctx.fillStyle = '#c45d3c';
    ctx.font = '700 22px "PingFang SC","Microsoft YaHei",sans-serif';
    ctx.fillText('你的需求画像', 72, 230);
    ctx.fillStyle = '#26221c';
    ctx.font = '700 44px "PingFang SC","Microsoft YaHei",sans-serif';
    ctx.fillText(p.label, 72, 284);
    ctx.font = '400 21px "PingFang SC","Microsoft YaHei",sans-serif';
    ctx.fillStyle = '#6f675c';
    wrapText(ctx, profileNarrative(p), 72, 330, W - 144, 32, 3);

    let y = 450;
    ctx.fillStyle = '#26221c';
    ctx.font = '700 22px "PingFang SC","Microsoft YaHei",sans-serif';
    ctx.fillText('核心需求', 72, y);
    y += 38;
    p.top.slice(0, 3).forEach(function (d) {
      ctx.fillStyle = d.color;
      ctx.beginPath(); ctx.arc(86, y - 6, 7, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#26221c';
      ctx.font = '600 24px "PingFang SC","Microsoft YaHei",sans-serif';
      ctx.fillText(d.name, 104, y);
      ctx.fillStyle = '#6f675c';
      ctx.font = '400 19px "PingFang SC","Microsoft YaHei",sans-serif';
      ctx.fillText('需求：' + needWord(d.p), 250, y);
      ctx.fillStyle = '#e2d8c8'; ctx.fillRect(540, y - 14, 400, 10);
      ctx.fillStyle = d.color; ctx.fillRect(540, y - 14, 400 * (d.p / 10), 10);
      y += 44;
    });

    y += 30;
    ctx.fillStyle = '#26221c';
    ctx.font = '700 28px "PingFang SC","Microsoft YaHei",sans-serif';
    ctx.fillText('推荐 5 款', 72, y);
    y += 44;
    top.forEach(function (m, i) {
      ctx.fillStyle = i === 0 ? '#c45d3c' : '#2f6f8f';
      ctx.beginPath(); ctx.arc(92, y - 8, 8, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#26221c';
      ctx.font = '600 23px "PingFang SC","Microsoft YaHei",sans-serif';
      ctx.fillText(m.name, 120, y);
      ctx.fillStyle = '#2f6f8f';
      ctx.font = '600 18px "PingFang SC","Microsoft YaHei",sans-serif';
      ctx.textAlign = 'right'; ctx.fillText(fitWord(m.needFit), W - 72, y); ctx.textAlign = 'left';
      ctx.fillStyle = '#6f675c';
      ctx.font = '400 17px "PingFang SC","Microsoft YaHei",sans-serif';
      ctx.fillText(m.year + ' · ' + m.genres.slice(0, 2).join(' / ') + ' · ' + m.reason, 120, y + 30);
      y += 78;
    });

    ctx.fillStyle = '#9a9082';
    ctx.font = '400 15px "PingFang SC","Microsoft YaHei",sans-serif';
    ctx.fillText('本地生成 · 评分是体验供给编码，不是品质评分 · 仅供参考', 72, H - 54);

    canvas.toBlob(function (blob) {
      if (!blob) { showToast('图片生成失败，请重试'); return; }
      const url = URL.createObjectURL(blob);
      const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent);
      if (isIOS) {
        showImageModal(url);
      } else {
        const a = document.createElement('a');
        a.href = url;
        a.download = '心理需求游戏匹配.png';
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(function () { URL.revokeObjectURL(url); }, 2000);
        showToast('图片已导出');
      }
    }, 'image/png');
  }

  function showImageModal(url) {
    const el = document.createElement('div');
    el.className = 'modal-backdrop';
    el.setAttribute('data-modal-backdrop', '');
    el.innerHTML = '<div class="modal" role="dialog" aria-modal="true" aria-label="结果图片"><div class="modal-head"><div><h2 style="font-size:24px;margin:0">结果图片</h2><p class="small muted" style="margin:4px 0 0">长按图片保存到相册</p></div><button class="modal-close" data-action="close-modal" aria-label="关闭">×</button></div><img src="' + url + '" alt="心理需求游戏匹配结果" style="width:100%;border-radius:12px;margin-top:12px"></div>';
    document.body.appendChild(el);
    document.body.style.overflow = 'hidden';
  }

  /* ---------------- toast ---------------- */

  let toastTimer = null;
  function showToast(msg) {
    let el = document.querySelector('.toast');
    if (!el) {
      el = document.createElement('div');
      el.className = 'toast';
      el.setAttribute('role', 'status');
      el.setAttribute('aria-live', 'polite');
      document.body.appendChild(el);
    }
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('show'); }, 2600);
  }

  /* ---------------- navigation / state ---------------- */

  function applyOverrides() {
    GAMES.forEach(function (g) {
      const o = state.gameOverrides[g.id];
      g.g = (Array.isArray(o) && o.length === 9 ? o : BASE_SCORES[g.id]).slice();
    });
  }

  function loadOverrides() {
    try {
      const raw = localStorage.getItem(OVERRIDE_KEY);
      const obj = raw ? JSON.parse(raw) : {};
      if (obj && typeof obj === 'object') {
        Object.keys(obj).forEach(function (id) {
          const arr = obj[id];
          if (Array.isArray(arr) && arr.length === 9) {
            state.gameOverrides[id] = arr.map(function (v) { return clamp(Number(v) || 0, 0, 10); });
          }
        });
      }
    } catch (e) { /* ignore */ }
    applyOverrides();
  }

  function persistOverrides() {
    try { localStorage.setItem(OVERRIDE_KEY, JSON.stringify(state.gameOverrides)); } catch (e) { /* ignore */ }
  }

  function recomputeAfterOverride() {
    if (!state.result) return;
    const info = matchGames(state.result, state.practical, state.coreOnly);
    state.matches = info.list;
    state.matchInfo = info;
    state.selectedGameId = state.matches[0] ? state.matches[0].id : null;
    state.visibleRecs = 10;
  }

  function saveOverride(id, values) {
    state.gameOverrides[id] = values.map(function (v) { return clamp(Number(v) || 0, 0, 10); });
    applyOverrides();
    persistOverrides();
    recomputeAfterOverride();
    closeModal();
    render();
    showToast('已保存个人校正；只影响本机，并立即参与匹配');
  }

  function resetOverride(id) {
    delete state.gameOverrides[id];
    applyOverrides();
    persistOverrides();
    recomputeAfterOverride();
    closeModal();
    render();
    showToast('已恢复该游戏的默认评分');
  }

  function save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        v: 1,
        mode: DATA.mode,
        answers: state.answers,
        practical: state.practical,
        quizSection: state.quizSection,
        startedAt: state.startedAt,
        completedAt: state.completedAt,
        visibleRecs: state.visibleRecs,
        coreOnly: state.coreOnly,
        removedIds: state.removedIds,
        addedIds: state.addedIds
      }));
    } catch (e) { /* localStorage can be unavailable under file:// */ }
  }

  function loadSaved() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return false;
      const s = JSON.parse(raw);
      if (!s || !Array.isArray(s.answers) || s.answers.length !== ITEMS.length) return false;
      if (s.mode && s.mode !== DATA.mode) return false;
      state.answers = s.answers.map(function (v) {
        const n = Number(v);
        return (v !== null && v !== undefined && v !== '' && Number.isFinite(n) && n >= 1 && n <= 5) ? n : null;
      });
      state.practical = Object.assign({ device: 'any', time: 'unknown', avoid: [] }, s.practical || {});
      if (!Array.isArray(state.practical.avoid)) state.practical.avoid = [];
      state.quizSection = clamp(Number(s.quizSection) || 0, 0, SECTIONS.length - 1);
      state.startedAt = s.startedAt || null;
      state.completedAt = s.completedAt || null;
      state.visibleRecs = clamp(Number(s.visibleRecs) || 10, 1, 20);
      state.coreOnly = !!s.coreOnly;
      const validId = function (id) { return typeof id === 'string' && /^g\d{3}$/.test(id) && !!getGame(id); };
      state.removedIds = Array.isArray(s.removedIds) ? s.removedIds.filter(validId) : [];
      state.addedIds = Array.isArray(s.addedIds) ? s.addedIds.filter(validId) : [];
      state.savedLoaded = true;
      return true;
    } catch (e) { return false; }
  }

  function resetAll() {
    try { localStorage.removeItem(STORAGE_KEY); } catch (e) { /* ignore */ }
    state.answers = Array(ITEMS.length).fill(null);
    state.practical = { device: 'any', time: 'unknown', avoid: [] };
    state.quizSection = 0;
    state.startedAt = null;
    state.completedAt = null;
    state.result = null;
    state.matches = [];
    state.matchInfo = null;
    state.selectedGameId = null;
    state.visibleRecs = 10;
    state.coreOnly = false;
    state.shareMode = false;
    state.screen = 'home';
    clearCuration();
    render();
    window.scrollTo(0, 0);
  }

  function startNew() {
    state.answers = Array(ITEMS.length).fill(null);
    state.quizSection = 0;
    state.startedAt = null;
    state.completedAt = null;
    state.result = null;
    state.matches = [];
    state.matchInfo = null;
    state.selectedGameId = null;
    state.visibleRecs = 10;
    state.coreOnly = false;
    state.shareMode = false;
    state.screen = 'practical';
    clearCuration();
    save();
    render();
    window.scrollTo(0, 0);
  }

  function beginQuiz() {
    if (!state.startedAt) state.startedAt = Date.now();
    state.screen = 'quiz';
    save();
    render();
    window.scrollTo(0, 0);
  }

  function finishQuiz() {
    state.completedAt = Date.now();
    state.result = computeProfile(state.answers);
    const info = matchGames(state.result, state.practical);
    state.matches = info.list;
    state.matchInfo = info;
    state.selectedGameId = state.matches[0] ? state.matches[0].id : null;
    state.visibleRecs = 10;
    state.coreOnly = false;
    state.screen = 'result';
    clearCuration();
    save();
    render();
    window.scrollTo(0, 0);
  }

  function currentSectionComplete() {
    return SECTIONS[state.quizSection].items.every(function (it) {
      return state.answers[ITEM_INDEX[it.id]] != null;
    });
  }

  function goNextSection() {
    if (!currentSectionComplete()) {
      let missing = 0;
      SECTIONS[state.quizSection].items.forEach(function (it) {
        const idx = ITEM_INDEX[it.id];
        if (state.answers[idx] == null) {
          missing++;
          const el = document.getElementById('q-' + it.id);
          if (el) el.classList.add('missing');
        }
      });
      const first = document.querySelector('.q-item.missing');
      if (first) first.scrollIntoView({ behavior: 'smooth', block: 'center' });
      showToast('还有 ' + missing + ' 题没有回答');
      return;
    }
    if (state.quizSection >= SECTIONS.length - 1) {
      finishQuiz();
      return;
    }
    state.quizSection++;
    save();
    render();
    window.scrollTo(0, 0);
  }

  function goPrevSection() {
    if (state.quizSection <= 0) {
      state.screen = 'practical';
      render();
      return;
    }
    state.quizSection--;
    save();
    render();
    window.scrollTo(0, 0);
  }

  function answeredCount() {
    return state.answers.filter(function (v) { return v != null; }).length;
  }

  /* ---------------- render ---------------- */

  function render() {
    let body = '';
    if (state.screen === 'home') body = homeHTML();
    else if (state.screen === 'practical') body = practicalHTML();
    else if (state.screen === 'quiz') body = quizHTML();
    else if (state.screen === 'result') body = resultHTML();
    else if (state.screen === 'library') body = libraryHTML();
    else if (state.screen === 'about') body = aboutHTML();
    else body = homeHTML();

    app.innerHTML = '<div class="app-shell">' + headerHTML() + '<main>' + body + '</main>' + footerHTML() + '</div>';
    if (state.screen === 'library') renderLibraryGrid();
    if (state.screen === 'result') renderResultSearch();
    if (state.screen === 'quiz') {
      const count = answeredCount();
      const fill = document.getElementById('progress-fill');
      if (fill) fill.style.width = (count / ITEMS.length * 100) + '%';
    }
  }

  /* ---------------- events ---------------- */

  function onDocumentClick(e) {
    const nav = e.target.closest('[data-nav]');
    if (nav) {
      const target = nav.getAttribute('data-nav');
      if (state.screen === 'quiz' && answeredCount() > 0 && answeredCount() < ITEMS.length) {
        if (!window.confirm('退出问卷？已答内容会保存在本机，下次可以继续。')) return;
      }
      state.screen = target;
      render();
      window.scrollTo(0, 0);
      return;
    }

    const actionEl = e.target.closest('[data-action]');
    if (actionEl) {
      const action = actionEl.getAttribute('data-action');
      if (action === 'start') { startNew(); return; }
      if (action === 'resume') { state.screen = answeredCount() === ITEMS.length ? 'result' : 'quiz'; render(); window.scrollTo(0, 0); return; }
      if (action === 'view-saved') { ensureResult(); state.screen = 'result'; render(); window.scrollTo(0, 0); return; }
      if (action === 'begin-quiz' || action === 'skip-practical') { beginQuiz(); return; }
      if (action === 'quiz-next') { goNextSection(); return; }
      if (action === 'quiz-back') { goPrevSection(); return; }
      if (action === 'quit-quiz') {
        if (window.confirm('退出问卷？已答内容会保存在本机，下次可以继续。')) { state.screen = 'home'; render(); }
        return;
      }
      if (action === 'more-recs') {
        state.visibleRecs = Math.min(20, state.visibleRecs + 10);
        save();
        render();
        const panel = document.getElementById('recommendations');
        if (panel) panel.scrollIntoView({ behavior: 'smooth', block: 'start' });
        return;
      }
      if (action === 'remove-result-game') {
        const id = actionEl.getAttribute('data-game');
        if (state.removedIds.indexOf(id) < 0) state.removedIds.push(id);
        state.addedIds = state.addedIds.filter(function (x) { return x !== id; });
        if (state.selectedGameId === id) state.selectedGameId = null;
        save();
        render();
        const panel = document.getElementById('recommendations');
        if (panel) panel.scrollIntoView({ behavior: 'smooth', block: 'start' });
        showToast('已从当前结果中移除');
        return;
      }
      if (action === 'add-result-game') {
        const id = actionEl.getAttribute('data-game');
        const m = ensureScoredGame(id);
        if (!m) { showToast('这款游戏暂时无法加入'); return; }
        state.removedIds = state.removedIds.filter(function (x) { return x !== id; });
        if (visibleMatches().some(function (x) { return x.id === id; })) {
          showToast('已经在当前列表里了');
          return;
        }
        if (state.addedIds.indexOf(id) < 0) state.addedIds.push(id);
        state.resultQuery = '';
        save();
        render();
        const panel = document.getElementById('recommendations');
        if (panel) panel.scrollIntoView({ behavior: 'smooth', block: 'start' });
        showToast('已加入当前结果');
        return;
      }
      if (action === 'reset-curation') {
        clearCuration();
        save();
        render();
        const panel = document.getElementById('recommendations');
        if (panel) panel.scrollIntoView({ behavior: 'smooth', block: 'start' });
        showToast('已恢复默认列表');
        return;
      }
      if (action === 'radar') { selectRadarGame(actionEl.getAttribute('data-game')); return; }
      if (action === 'detail') { openGameModal(actionEl.getAttribute('data-game')); return; }
      if (action === 'save-calibration') {
        const id = actionEl.getAttribute('data-game');
        const values = Array.prototype.map.call(document.querySelectorAll('input[data-cal]'), function (x) { return Number(x.value); });
        saveOverride(id, values);
        return;
      }
      if (action === 'reset-calibration') {
        resetOverride(actionEl.getAttribute('data-game'));
        return;
      }
      if (action === 'close-modal') { closeModal(); return; }
      if (action === 'compare-game') {
        const id = actionEl.getAttribute('data-game');
        closeModal();
        if (!state.result) { showToast('先完成问卷，才能用结果对比'); return; }
        if (!state.matches.some(function (m) { return m.id === id; })) {
          showToast('这款游戏不在当前筛选结果中，请调整设备 / 避雷条件后再对比');
          return;
        }
        state.selectedGameId = id;
        state.screen = 'result';
        render();
        setTimeout(function () {
          const panel = document.getElementById('radar-panel');
          if (panel) panel.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 60);
        return;
      }
      if (action === 'copy-link') {
        if (answeredCount() !== ITEMS.length) { showToast('答完 ' + ITEMS.length + ' 题后才能分享结果'); return; }
        const code = encodeShare();
        const isFile = location.protocol === 'file:';
        const payload = isFile ? code : (location.href.split('#')[0] + '#r=' + code);
        copyText(payload).then(function () {
          showToast(isFile ? '结果码已复制（包含你当前的列表）；让对方在首页粘贴' : '链接已复制（包含你当前的列表）');
        }).catch(function () {
          window.prompt(isFile ? '复制这个结果码' : '复制这个结果链接', payload);
        });
        return;
      }
      if (action === 'import-code') {
        const code = window.prompt('粘贴结果码（v2- 或 v3- 开头）');
        if (!code) return;
        if (loadFromCode(code)) { render(); window.scrollTo(0, 0); }
        else showToast('结果码无效，请检查是否完整');
        return;
      }
      if (action === 'export-image') { exportImage(); return; }
      if (action === 'print') { window.print(); return; }
      if (action === 'restart') {
        if (window.confirm('重新开始会清空当前答案，确定吗？')) resetAll();
        return;
      }
    }

    const practicalEl = e.target.closest('[data-practical]');
    if (practicalEl) {
      const group = practicalEl.getAttribute('data-practical');
      const value = practicalEl.getAttribute('data-value');
      if (group === 'avoid') {
        const idx = state.practical.avoid.indexOf(value);
        if (idx >= 0) state.practical.avoid.splice(idx, 1);
        else state.practical.avoid.push(value);
        practicalEl.classList.toggle('selected');
      } else {
        state.practical[group] = value;
        const parent = practicalEl.parentElement;
        if (parent) parent.querySelectorAll('[data-practical="' + group + '"]').forEach(function (b) { b.classList.remove('selected'); });
        practicalEl.classList.add('selected');
      }
      save();
      return;
    }

    const platformEl = e.target.closest('[data-filter-platform]');
    if (platformEl) {
      state.libraryPlatform = platformEl.getAttribute('data-filter-platform');
      render();
      window.scrollTo(0, 0);
      return;
    }
    const genreEl = e.target.closest('[data-filter-genre]');
    if (genreEl) {
      state.libraryGenre = genreEl.getAttribute('data-filter-genre');
      render();
      window.scrollTo(0, 0);
      return;
    }

    if (e.target.matches('[data-modal-backdrop]')) closeModal();
  }

  function onDocumentChange(e) {
    const radio = e.target.closest('.opt input[type="radio"]');
    if (radio) {
      const item = radio.closest('.q-item');
      if (!item) return;
      const idx = Number(item.getAttribute('data-index'));
      state.answers[idx] = Number(radio.value);
      item.classList.add('answered');
      item.classList.remove('missing');
      const count = answeredCount();
      const fill = document.getElementById('progress-fill');
      if (fill) fill.style.width = (count / ITEMS.length * 100) + '%';
      const countEl = document.getElementById('progress-count');
      if (countEl) countEl.textContent = '已答 ' + count + ' / ' + ITEMS.length;
      const next = document.getElementById('quiz-next');
      if (next && state.quizSection === SECTIONS.length - 1 && count === ITEMS.length) next.textContent = '查看结果';
      save();
      return;
    }

    if (e.target.id === 'radar-select') {
      updateRadarFromSelect(e.target.value);
      return;
    }

    if (e.target.id === 'core-only') {
      state.coreOnly = e.target.checked;
      clearCuration();
      if (state.result) {
        const info = matchGames(state.result, state.practical, state.coreOnly);
        state.matches = info.list;
        state.matchInfo = info;
        state.selectedGameId = state.matches[0] ? state.matches[0].id : null;
        save();
        render();
        const panel = document.getElementById('recommendations');
        if (panel) panel.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }
  }

  function onDocumentInput(e) {
    const range = e.target.closest('input[data-cal]');
    if (range) {
      const out = range.parentElement.querySelector('b');
      if (out) out.textContent = range.value;
      return;
    }
    if (e.target.id === 'result-search') {
      state.resultQuery = e.target.value;
      renderResultSearch();
      return;
    }
    if (e.target.id === 'search-input') {
      state.libraryQuery = e.target.value;
      renderLibraryGrid();
    }
  }

  function onDocumentKey(e) {
    if (e.key === 'Escape') closeModal();
  }

  /* ---------------- boot ---------------- */

  function loadHash() {
    if (!location.hash || location.hash.indexOf('#r=') !== 0) return false;
    const code = decodeURIComponent(location.hash.slice(3));
    if (!loadFromCode(code)) return false;
    return true;
  }

  function init() {
    loadSaved();
    loadOverrides();
    if (!loadHash()) state.screen = 'home';
    render();
    document.addEventListener('click', onDocumentClick);
    document.addEventListener('change', onDocumentChange);
    document.addEventListener('input', onDocumentInput);
    document.addEventListener('keydown', onDocumentKey);
  }

  init();
})();
