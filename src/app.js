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
    '有些句子问你现在怎么样，有些问你想要什么；按真实感受选就好。',
    '关于你和他人之间的距离，请选最接近的一项。',
    '关于方向、价值和你想留下的痕迹。',
    '关于你能否做自己、表达自己。',
    '关于生活的秩序、可预测性和掌控感。',
    '关于新鲜感、探索，以及让你觉得有意思的东西。',
    '以下描述关于过去两周的情绪与压力，请按实际频率作答。',
    '以下描述关于社交场合的感受，请按真实反应作答。'
  ];
  const LABELS = { 1: '完全不符', 2: '不太符合', 3: '一般', 4: '比较符合', 5: '完全符合' };
  const DIM_SHORT = { D1: '胜任', D2: '自主', D3: '归属', D4: '意义', D5: '身份', D6: '秩序', D7: '新奇' };
  const NEED_RESULT_COPY = {
    D1: '你缺的不是更强的挑战，而是“我做到了”的反馈：能看见自己一点点变强，能把事情做完，并且这份努力被确认。',
    D2: '你缺的不是更多选项，而是选择感和掌控感：能按自己的节奏做决定，而且你的决定真的算数。',
    D3: '你缺的不是热闹，而是稳定的被理解和被需要：能有放心说真话、不用表演的关系。',
    D4: '你缺的不是更满的日程，而是一个“值得”的方向：知道自己为什么投入，以及这件事对你意味着什么。',
    D5: '你缺的不是一个标签，而是能表达“我是谁”的出口：能做自己，并且被看见。',
    D6: '你缺的不是把一切控制死，而是可预期的节奏：生活里有能自己安排、能预测的部分。',
    D7: '你缺的不是更大的压力，而是新鲜感和适度挑战：让日子不再那么重复、可预测。',
    D8: '你缺的不是再撑一会儿，而是能真正松下来、让情绪恢复的空间。',
    D9: '你缺的不是更多社交，而是低压力、可退出的连接：不用费力表演的关系。'
  };
  const PLATFORM_LABELS = { PC: 'PC', PS: 'PS', XB: 'Xbox', NS: 'Switch', NS2: 'Switch 2', Mobile: '手机' };
  const PLATFORM_OPTIONS = [
    { id: 'pc', label: 'PC' },
    { id: 'mobile', label: '手机' },
    { id: 'ns', label: 'Switch' },
    { id: 'ps', label: 'PS' },
    { id: 'xb', label: 'Xbox' }
  ];
  const TIME_OPTIONS = [
    { id: 'unknown', label: '不确定' },
    { id: 'fragmented', label: '很碎：一次 15–30 分钟' },
    { id: 'evening', label: '一小段：一次 1–2 小时' },
    { id: 'long', label: '一大块：一次 3 小时以上' }
  ];
  const WARN_LABELS = {
    horror: '恐怖 / 吓人',
    gore: '血腥 / 暴力',
    competitive: '竞技压力大',
    social: '必须跟人组队',
    gacha: '抽卡 / 内购',
    grind: '需要反复刷',
    heavy: '剧情 / 氛围比较压抑',
    addiction: '容易一玩就停不下来',
    partner: '最好有固定队友'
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
      '优先维护 2–3 个能稳定联系的人，而不是追求很多浅层社交。',
      '如果社交让你紧张，先从有共同任务、不用被评价的场景开始。'
    ],
    D4: [
      '做一件对具体的人有用的小事，意义感往往从“被需要”开始。',
      '为未来三个月设一个能检查有没有做到的目标，而不是寻找“一生的使命”。'
    ],
    D5: [
      '尝试一个与日常角色不同的表达：穿衣、写作、手工、角色扮演。',
      '记录哪些时刻你最像自己，从这些线索里反推你想要的生活。'
    ],
    D6: [
      '先建立一套最简单的生活节奏：固定睡觉、固定开始做事的动作。',
      '把混乱的任务写下来，只决定下一步做什么。'
    ],
    D7: [
      '安排一次低成本的新鲜体验：换路线、逛陌生街区、学一个新手艺。',
      '少刷重复的信息，主动换一点新的声音、画面或路线。'
    ],
    D8: [
      '先处理睡眠、运动、咖啡因和屏幕时间，这四项比“找一款游戏”更基础。',
      '如果焦虑或低落持续两周以上，已经影响生活，考虑找医生或咨询师聊聊。'
    ],
    D9: [
      '把社交拆成小步骤：先在场、再寒暄、再表达观点，不要求一次做到。',
      '选择有明确规则、不用被评价的社交场合，而不是直接进入压力很大的群体。'
    ]
  };

  const state = {
    screen: 'home',
    answers: Array(ITEMS.length).fill(null),
    practical: { platforms: [], time: 'unknown' },
    quizSection: 0,
    startedAt: null,
    completedAt: null,
    result: null,
    matches: [],
    matchInfo: null,
    selectedGameId: null,
    visibleRecs: 10,
    addedFirst: true,
    removedIds: [],
    addedIds: [],
    favorites: [],
    favoriteShare: false,
    resultPlatforms: null,
    resultTime: null,
    favoriteQuery: '',
    resultQuery: '',
    gameOverrides: {},
    libraryQuery: '',
    libraryPlatform: 'all',
    libraryGenre: 'all',
    librarySort: 'default',
    libraryDims: [],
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
  function supplyWord(v) {
    if (v >= 7.5) return '很强';
    if (v >= 5.5) return '中等';
    if (v >= 3.5) return '偏弱';
    return '很弱';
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
    if (v >= 7.5) return '偏累';
    if (v >= 5) return '一般';
    return '轻松';
  }
  function diffWord(v) {
    if (v >= 4.5) return '偏难';
    if (v >= 2.5) return '一般';
    return '偏简单';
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
  function playModeText(game) {
    const modes = game.modes || [];
    if (modes.indexOf('MMO') >= 0) return 'MMO / 多人';
    if (modes.indexOf('合作') >= 0) return '可合作';
    if (modes.indexOf('联机') >= 0) return '可联机';
    return '单人';
  }

  function platformMatches(game, platforms) {
    if (!platforms || !platforms.length) return true;
    const p = game.platforms || [];
    return platforms.some(function (id) {
      if (id === 'pc') return p.indexOf('PC') >= 0;
      if (id === 'ps') return p.indexOf('PS') >= 0;
      if (id === 'xb') return p.indexOf('XB') >= 0;
      if (id === 'ns') return p.indexOf('NS') >= 0 || p.indexOf('NS2') >= 0;
      if (id === 'mobile') return p.indexOf('Mobile') >= 0;
      return false;
    });
  }

  function platformText(platforms) {
    if (!platforms || !platforms.length) return '全部平台';
    const order = PLATFORM_OPTIONS.map(function (o) { return o.id; });
    return platforms.slice().sort(function (a, b) { return order.indexOf(a) - order.indexOf(b); }).map(function (id) {
      const x = PLATFORM_OPTIONS.find(function (o) { return o.id === id; });
      return x ? x.label : id;
    }).join(' / ');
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
      const scored = function (list) {
        return list.map(function (it) {
          const raw = answers[ITEM_INDEX[it.id]];
          return (typeof raw === 'number' && raw >= 1 && raw <= 5) ? scoreItem(it, raw) : null;
        }).filter(function (v) { return v != null; });
      };
      const gScores = scored(gItems);
      const wScores = scored(wItems);
      const gMean = gScores.length ? mean(gScores) : 3;
      const wMean = wItems.length ? (wScores.length ? mean(wScores) : 3) : null;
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

    const values = answers.filter(function (v) { return typeof v === 'number' && v >= 1 && v <= 5; });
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
      timeAdj -= 0.18 * commit;
      if (game.session === '长') timeAdj -= 0.12;
      else if (game.session === '中') timeAdj -= 0.03;
      if (game.length === '超长' || game.length === '无限') timeAdj -= 0.04;
    } else if (practical.time === 'evening') {
      timeAdj -= 0.07 * commit;
      if (game.session === '长') timeAdj -= 0.07;
      if (game.length === '无限') timeAdj -= 0.02;
    } else if (practical.time === 'long') {
      if (game.session === '长' || game.length === '超长' || game.length === '无限') timeAdj += 0.02;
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
      platformOK: platformMatches(game, practical.platforms)
    });
  }

  function buildCaveats(game, p, practical) {
    const out = [];
    const weak = p.top.slice(0, 3).find(function (d) {
      return game.g[DIM_INDEX[d.id]] <= 5;
    });
    if (weak) {
      out.push('「' + weak.name + '」能给你的不多，如果这是你最需要的，建议搭配另一款。');
    }
    if (p.d9 >= 6 && game.g[8] >= 7) out.push('社交压力较高，社交焦虑时可能不适合作为第一步。');
    if (p.d8 >= 7 && game.load >= 7) out.push('情绪负担偏重，压力大时可能不适合。');
    if ((game.warn || []).indexOf('horror') >= 0 && p.d8 >= 6) out.push('含恐怖 / 惊吓内容，可能加重紧张。');
    if ((game.warn || []).indexOf('partner') >= 0) out.push('需要固定搭档，单人无法完整体验。');
    if (practical.time === 'fragmented' && (game.session === '长' || game.session === '中')) out.push('这款游戏一局偏长，时间很碎时可能很难玩完整。');
    if (practical.time === 'evening' && game.session === '长') out.push('这款游戏一局可能需要 1–2 小时以上，只有一小段空档时要考虑能不能随时暂停。');
    return out.slice(0, 3);
  }

  function matchGames(p, practical) {
    const relaxed = [];
    let pool = GAMES.slice();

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

  const RESULT_TIME_OPTIONS = [
    { id: 'any', label: '不限' },
    { id: 'fragmented', label: '15–30 分钟' },
    { id: 'evening', label: '1–2 小时' },
    { id: 'long', label: '3 小时以上' }
  ];

  function ensureResultFilters() {
    if (!Array.isArray(state.resultPlatforms)) state.resultPlatforms = state.practical.platforms.slice();
    if (!state.resultTime) {
      state.resultTime = ({ fragmented: 'fragmented', evening: 'evening', long: 'long' })[state.practical.time] || 'any';
    }
  }

  function timeFitsSession(game, time) {
    if (!time || time === 'any') return true;
    if (time === 'fragmented') return game.session === '短' || game.session === '无固定';
    if (time === 'evening') return game.session !== '长';
    if (time === 'long') return game.session === '中' || game.session === '长' || game.session === '无固定';
    return true;
  }

  function matchesResultFilters(m) {
    return platformMatches(m, state.resultPlatforms) && timeFitsSession(m, state.resultTime);
  }

  function filteredMatches() {
    ensureResultFilters();
    return state.matches.filter(matchesResultFilters);
  }

  function resultPlatformChipsHTML() {
    ensureResultFilters();
    return '<button class="filter-chip ' + (state.resultPlatforms.length === 0 ? 'selected' : '') + '" data-result-platform="all">全部</button>' +
      PLATFORM_OPTIONS.map(function (o) {
        return '<button class="filter-chip ' + (state.resultPlatforms.indexOf(o.id) >= 0 ? 'selected' : '') + '" data-result-platform="' + o.id + '">' + o.label + '</button>';
      }).join('');
  }

  function resultTimeChipsHTML() {
    ensureResultFilters();
    return RESULT_TIME_OPTIONS.map(function (o) {
      return '<button class="filter-chip ' + (state.resultTime === o.id ? 'selected' : '') + '" data-result-time="' + o.id + '">' + o.label + '</button>';
    }).join('');
  }

  function addedMatches() {
    return state.addedIds.map(function (id) {
      return filteredMatches().find(function (m) { return m.id === id; });
    }).filter(function (m) { return m && state.removedIds.indexOf(m.id) < 0; });
  }

  function baseVisibleMatches() {
    const added = state.addedIds;
    return filteredMatches().filter(function (m) {
      return state.removedIds.indexOf(m.id) < 0 && added.indexOf(m.id) < 0;
    }).slice(0, state.visibleRecs);
  }

  function visibleMatches() {
    if (!state.addedFirst) return filteredMatches().filter(function (m) { return state.removedIds.indexOf(m.id) < 0; }).slice(0, state.visibleRecs);
    return addedMatches().concat(baseVisibleMatches());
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

  function favoriteHasLibrary() {
    return state.favorites.some(function (f) { return !!f.id; });
  }

  function favoriteSelectedHTML() {
    if (!state.favorites.length) {
      return '<p class="favorite-empty">不填也可以。可以连续加入很多款，它们只会出现在结果页的参照区，不影响评分。</p>';
    }
    return '<div class="favorite-selected">' +
      '<div class="favorite-selected-head"><b>已加入 ' + state.favorites.length + ' 款</b><button type="button" class="btn tiny ghost" data-action="clear-favorites">全部清空</button></div>' +
      '<div class="favorite-selected-list">' + state.favorites.map(function (f, i) {
        const g = f.id ? getGame(f.id) : null;
        const name = g ? g.name : f.name;
        return '<div class="favorite-selected-item"><div><b>' + esc(name) + '</b><span class="tiny muted">' + (g ? g.year + ' · ' + platformsText(g.platforms) : '库里暂未收录，不能评分') + '</span></div>' +
          '<button type="button" class="btn tiny ghost" data-action="remove-favorite" data-index="' + i + '">移除</button></div>';
      }).join('') + '</div>' +
      (favoriteHasLibrary() ? '<label class="inline-check"><input type="checkbox" id="favorite-share"' + (state.favoriteShare ? ' checked' : '') + '> 分享结果时带上这些游戏（只带库内）</label>' : '') +
      '<p class="tiny muted">只作结果页参照，不改变九维结果，也不改变推荐排序。</p>' +
    '</div>';
  }

  function refreshFavoriteUI() {
    const selected = document.getElementById('favorite-selected');
    if (selected) selected.innerHTML = favoriteSelectedHTML();
    const input = document.getElementById('favorite-search');
    if (input) input.value = '';
    state.favoriteQuery = '';
    const box = document.getElementById('favorite-results');
    if (box) { box.hidden = true; box.innerHTML = ''; }
  }

  function renderFavoriteSearch() {
    const input = document.getElementById('favorite-search');
    const box = document.getElementById('favorite-results');
    if (!input || !box) return;
    const q = input.value.trim().toLowerCase();
    state.favoriteQuery = input.value;
    if (!q) { box.hidden = true; box.innerHTML = ''; return; }
    const results = GAMES.filter(function (g) {
      const hay = [g.name, g.en, (g.genres || []).join(' '), (g.tone || []).join(' '), g.tagline].join(' ').toLowerCase();
      return hay.indexOf(q) >= 0;
    }).slice(0, 8);
    box.hidden = false;
    box.innerHTML = results.map(function (g) {
      const added = state.favorites.some(function (f) { return f.id === g.id; });
      return '<button type="button" class="result-search-item" data-action="pick-favorite" data-game="' + g.id + '"' + (added ? ' disabled' : '') + '>' +
        '<span><b>' + esc(g.name) + '</b><small>' + g.year + ' · ' + platformsText(g.platforms) + ' · ' + (g.genres || []).slice(0, 2).map(esc).join(' / ') + '</small></span>' +
        '<em>' + (added ? '已加入' : '加入') + '</em>' +
      '</button>';
    }).join('') + '<button type="button" class="result-search-item" data-action="pick-favorite-text"><span><b>' + (results.length ? '没找到？' : '库里没有？') + '记下“' + esc(input.value.trim()) + '”</b><small>只作文字参照，不能评分</small></span><em>记下</em></button>';
  }

  /* ---------------- result text ---------------- */

  function orderedNeedDims(p) {
    const core = p.core.slice().sort(function (a, b) { return b.p - a.p || b.G - a.G; });
    const mods = p.mods.slice().sort(function (a, b) { return b.p - a.p || b.G - a.G; });
    return core.concat(mods);
  }

  function needResultText(d) {
    let text = NEED_RESULT_COPY[d.id] || d.playerDesc;
    if (!d.isModerator && d.G - d.W >= 2) text += ' 你可能已经习惯自己扛，想补的意愿没有缺口本身那么强。';
    else if (!d.isModerator && d.W - d.G >= 2) text += ' 你想补的意愿比实际缺口更强，可以先从很小的尝试开始。';
    return text;
  }

  function profileNarrative(p) {
    const ordered = orderedNeedDims(p);
    const names = ordered.slice(0, 3).map(function (d) { return d.name; });
    const first = ordered[0];
    let s = '你现在最需要的是「' + names.join('」「') + '」。其中「' + first.name + '」的需求最明显，想补的意愿也最强。';
    if (p.highBoth.length) {
      s += ' 「' + p.highBoth.map(function (d) { return d.name; }).join('、') + '」既明显又想要，值得先在现实里做一个小的改变；游戏更适合作为补充。';
    }
    if (p.d8 >= 7) s += ' 过去两周你的情绪压力偏高，下面会优先标出压力大时更轻松的选择。';
    if (p.d9 >= 7) s += ' 你对社交评价比较敏感，推荐会优先考虑低社交压力的游戏。';
    return s;
  }

  function buildAdvice(p) {
    const cards = [];
    orderedNeedDims(p).slice(0, 2).forEach(function (d) {
      cards.push({ title: '先补「' + d.name + '」', items: ADVICE[d.id] || [], dim: d });
    });
    if (p.d8 >= 7) cards.push({ title: '先把情绪压力降下来', items: ADVICE.D8, dim: DIM_BY_ID.D8 });
    if (p.d9 >= 7) cards.push({ title: '把社交拆小一点', items: ADVICE.D9, dim: DIM_BY_ID.D9 });
    if (p.highBoth.length) {
      cards.push({
        title: '现实优先',
        dim: p.highBoth[0],
        items: [
          '「' + p.highBoth.map(function (d) { return d.name; }).join('、') + '」的需求很明显、想补的意愿也很强。先做一件现实中的小行动，再决定要不要用游戏补。',
          '如果某个需求持续影响生活，考虑找可信任的人，或医生、咨询师聊聊。'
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
        (state.screen === 'quiz' ? '<button class="nav-btn quiet" data-action="quit-quiz">保存退出</button>' : '') +
      '</nav>' +
    '</header>';
  }

  function footerHTML() {
    return '<footer class="site-footer">' +
      '<span>' + DATA.modeLabel + ' · 数据版本 ' + esc(DATA.generated) + ' · ' + GAMES.length + ' 款游戏 · ' + ITEMS.length + ' 题</span>' +
      '<span>本地运行 · 不上传答案 · 不是医生诊断</span>' +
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
      '<p class="eyebrow">把说不清的感受，整理成能说清楚的需要 · ' + DATA.modeLabel + '</p>' +
      '<h1>你找的不是一款游戏，<br>而是<em>某种体验</em>。</h1>' +
      '<p class="lede">' + ITEMS.length + ' 道题，测出你此刻最需要的 7 种感受；再从 ' + GAMES.length + ' 款游戏里，找出最能补上它们的那几款。不是问你“爱玩什么”，而是问你“最近需要什么”。</p>' +
      '<div class="hero-actions">' +
        '<button class="btn primary" data-action="start">开始问卷 · 约 ' + DATA.minutes + '</button>' +
        '<button class="btn ghost" data-nav="library">先逛游戏库</button>' +
        '<button class="btn ghost" data-action="import-code">有结果码？</button>' +
      '</div>' +
      '<div class="hero-meta"><span>本地运行</span><span>不上传答案</span><span>可离线</span><span>' + GAMES.length + ' 款游戏</span></div>' +
      resume +
    '</section>' +
    '<section class="how-grid">' +
      '<div class="card how-card"><span class="kicker-number">01</span><h3>测需求</h3><p>不是兴趣问卷。它看的是胜任、自主、归属、意义、身份、秩序、新奇这 7 个方面：你现在缺得有多明显，以及你有多想补上。</p></div>' +
      '<div class="card how-card"><span class="kicker-number">02</span><h3>看游戏能给什么</h3><p>' + GAMES.length + ' 款游戏按同一套标准打分；全部在同一个库里，不分成核心库和扩展库。</p></div>' +
      '<div class="card how-card"><span class="kicker-number">03</span><h3>做匹配</h3><p>先看你现在最需要什么、有多想补，再看游戏能不能接住；情绪和社交只做小幅调整。</p></div>' +
    '</section>' +
    '<section class="home-bottom">' +
      '<div class="panel"><p class="eyebrow blue">它不是什么</p><h2>不是医生诊断，<br>也不是“游戏处方”。</h2><p class="muted">它是一面镜子：把你最近说不清的“空”拆成能说清楚的需要，再给你一个更具体的选择起点。游戏是补充，不是替代。</p><ul class="mini-list"><li>不测性格类型，不给你贴标签。</li><li>不鼓励用游戏逃避所有现实问题。</li><li>不把“玩得多”等同于“需求被满足”。</li></ul></div>' +
      '<div class="panel"><p class="eyebrow">你会得到</p><h3>一份需求结果</h3><p class="small muted">9 个方面的需求条、最需要的前三项，以及可以自己增删的推荐列表。</p><h3 style="margin-top:18px">一份游戏清单</h3><p class="small muted">推荐清单、每款的对得上程度和注意事项，以及可以切换的需求图。</p><h3 style="margin-top:18px">一份现实建议</h3><p class="small muted">先回应哪些需要，以及什么时候该先放下游戏。</p></div>' +
    '</section>' +
    '<div class="notice"><span>ⓘ</span><div><strong>隐私：</strong>所有答案只保存在你的浏览器本地，不会上传。你可以随时导出结果图片，或复制结果链接 / 分享码。如果持续低落、焦虑或生活受到影响，请优先找医生或咨询师。</div></div>';
  }

  function practicalHTML() {
    const d = state.practical;
    return '<section class="page page-narrow">' +
      '<p class="eyebrow">开始之前</p>' +
      '<h1 style="font-size:clamp(28px,4.5vw,44px)">两个现实条件，<br>可跳过。</h1>' +
      '<p class="lede">它们不影响你的问卷结果，只用来调整推荐：你玩什么设备，以及一次能坐下来玩多久。</p>' +
      '<div class="panel">' +
        '<div class="field"><div class="field-label"><b>你主要在哪些平台上玩？</b><span>可多选；不选=不限平台，选了就只看这些平台</span></div><div class="choice-row" data-group="platform">' +
          PLATFORM_OPTIONS.map(function (o) {
            return '<button class="choice ' + (d.platforms.indexOf(o.id) >= 0 ? 'selected' : '') + '" data-practical="platform" data-value="' + o.id + '">' + o.label + '</button>';
          }).join('') +
        '</div></div>' +
        '<div class="field" style="margin-bottom:8px"><div class="field-label"><b>你一次坐下来，通常能玩多久？</b><span>不是每周总时长，是这一次能连续玩多久</span></div><div class="choice-row" data-group="time">' +
          TIME_OPTIONS.map(function (o) {
            return '<button class="choice ' + (d.time === o.id ? 'selected' : '') + '" data-practical="time" data-value="' + o.id + '">' + o.label + '</button>';
          }).join('') +
        '</div><div class="field-help">选最接近你平时的情况；不确定也可以跳过。</div></div>' +
        '<div class="field favorite-field"><div class="field-label"><b>最近最喜欢 / 最常玩的游戏？（可多选）</b><span>可跳过；只作结果页参照，不影响评分</span></div>' +
          '<div class="search-wrap"><svg class="search-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"></circle><path d="m20 20-3.5-3.5"></path></svg><input class="search-input" id="favorite-search" type="search" placeholder="搜游戏，加入一款或多款…" value="' + esc(state.favoriteQuery) + '" autocomplete="off"></div>' +
          '<div class="result-search-results" id="favorite-results" hidden></div>' +
          '<div id="favorite-selected">' + favoriteSelectedHTML() + '</div>' +
        '</div>' +
        '<hr class="divider">' +
        '<div class="btn-row"><button class="btn primary" data-action="begin-quiz">进入问卷</button><button class="btn ghost" data-action="skip-practical">跳过，直接开始</button></div>' +
      '</div>' +
      '<div class="notice blue"><span>ⓘ</span><div>这 ' + ITEMS.length + ' 道题大约需要 ' + DATA.minutes + '。请按第一反应选，不用反复想“哪个更像正确答案”。</div></div>' +
    '</section>';
  }

  function questionHTML(item, index) {
    const value = state.answers[index];
    const isNA = value === 'na';
    return '<div class="q-item ' + (value != null ? 'answered' : '') + '" data-index="' + index + '" id="q-' + item.id + '">' +
      '<div class="q-text"><span class="q-num">' + String(index + 1).padStart(2, '0') + '</span><span>' + esc(item.text) + '</span></div>' +
      '<div class="scale" role="radiogroup" aria-label="第 ' + (index + 1) + ' 题">' +
        [1, 2, 3, 4, 5].map(function (v) {
          return '<label class="opt"><input type="radio" name="' + item.id + '" value="' + v + '"' + (value === v ? ' checked' : '') + '>' +
            '<span class="opt-body"><b>' + v + '</b><small>' + LABELS[v] + '</small></span></label>';
        }).join('') +
      '</div>' +
      '<button type="button" class="na-btn ' + (isNA ? 'selected' : '') + '" data-action="mark-na" data-index="' + index + '" aria-pressed="' + (isNA ? 'true' : 'false') + '">不确定 / 不适用</button>' +
      '<p class="na-note"' + (isNA ? '' : ' hidden') + '>这题先跳过，不计入这个方面的平均分；之后可以随时改选。</p>' +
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
        '<p class="tiny muted" style="margin:-4px 0 0">答题时按同一个标准：现状题看过去两周，想要题看真实想法，不用考虑现不现实。</p>' +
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

  function dimPillHTML(d) {
    return '<button type="button" class="dim-pill' + (d.isModerator ? ' mod' : '') + '" data-action="dim-info" data-dim="' + d.id + '" aria-label="查看「' + d.name + '」是什么意思">' +
      '<span class="dim-pill-dot" style="background:' + d.color + '"></span>' +
      '<b>' + d.name + '</b>' +
      '<span class="dim-pill-score">' + fmt1(d.p) + '</span>' +
      (d.isModerator ? '<em>调节</em>' : '') +
    '</button>';
  }

  function dimCardHTML(d, topIds, rank) {
    const isTop = topIds.indexOf(d.id) >= 0;
    const rankText = d.isModerator ? '调节' : String(rank).padStart(2, '0');
    const barLabel = d.isModerator ? '强度' : '需求';
    let bars = '<div class="bar-row"><span>' + barLabel + '</span><div class="bar"><i style="width:' + (d.p * 10) + '%;background:' + d.color + '"></i></div><b>' + fmt1(d.p) + '</b></div>';
    if (d.isModerator) bars += '<div class="mod-note">只做微调，不参与主要排序</div>';
    return '<button type="button" class="dim-card ' + (isTop ? 'top' : '') + '" data-action="dim-info" data-dim="' + d.id + '" style="--dim-color:' + d.color + '" aria-label="查看「' + d.name + '」是什么意思">' +
      '<div class="dim-head"><span class="dim-rank">' + rankText + '</span><span class="dim-dot" style="background:' + d.color + '"></span><b>' + d.name + '</b><span class="sub">' + d.sub + '</span></div>' +
      bars +
    '</button>';
  }

  function radarSVG(p, game) {
    const cx = 170, cy = 150, R = 92;
    const axes = p.core;
    const angles = axes.map(function (_, i) { return -Math.PI / 2 + i * 2 * Math.PI / axes.length; });
    function pt(v, i) { return [cx + R * (v / 10) * Math.cos(angles[i]), cy + R * (v / 10) * Math.sin(angles[i])]; }
    function ring(v) { return axes.map(function (_, i) { return pt(v, i).join(','); }).join(' '); }
    function poly(vals) { return vals.map(function (v, i) { return pt(v, i).join(','); }).join(' '); }
    const need = axes.map(function (d) { return d.p; });
    const supply = axes.map(function (d, i) { return game ? game.g[i] : 0; });
    let s = '<svg viewBox="0 0 340 300" role="img" aria-label="橙色是你的需要，蓝色是这款游戏能给的强度">';
    [2.5, 5, 7.5, 10].forEach(function (v) {
      s += '<polygon points="' + ring(v) + '" fill="none" stroke="#e2d8c8" stroke-width="1"/>';
    });
    axes.forEach(function (_, i) {
      const q = pt(10, i);
      s += '<line x1="' + cx + '" y1="' + cy + '" x2="' + q[0] + '" y2="' + q[1] + '" stroke="#e2d8c8" stroke-width="1"/>';
    });
    s += '<polygon points="' + poly(need) + '" fill="rgba(196,93,6,0.10)" stroke="#c45d06" stroke-width="2" stroke-linejoin="round"/>';
    s += '<polygon points="' + poly(supply) + '" fill="rgba(47,111,143,0.17)" stroke="#2f6f8f" stroke-width="2" stroke-linejoin="round"/>';
    axes.forEach(function (d, i) {
      const np = pt(need[i], i);
      const sp = pt(supply[i], i);
      s += '<circle cx="' + np[0] + '" cy="' + np[1] + '" r="2.4" fill="#c45d06" stroke="#fffdf8" stroke-width="1.2"/>';
      s += '<circle cx="' + sp[0] + '" cy="' + sp[1] + '" r="2.4" fill="#2f6f8f" stroke="#fffdf8" stroke-width="1.2"/>';
    });
    axes.forEach(function (d, i) {
      const lx = cx + (R + 20) * Math.cos(angles[i]);
      const ly = cy + (R + 20) * Math.sin(angles[i]);
      const anchor = lx < cx - 12 ? 'end' : lx > cx + 12 ? 'start' : 'middle';
      const dy = ly < cy - 8 ? -4 : ly > cy + 8 ? 10 : 3;
      s += '<text x="' + lx + '" y="' + (ly + dy) + '" font-size="10.5" font-weight="600" fill="#5f584d" text-anchor="' + anchor + '">' + d.name + '</text>';
    });
    s += '</svg>';
    return s;
  }

  function radarSummaryHTML(p, game) {
    if (!game) return '';
    return '<div class="radar-summary" id="radar-summary">' +
      '<span>你最需要：<b>' + orderedNeedDims(p).slice(0, 3).map(function (d) { return d.name; }).join('、') + '</b></span>' +
    '</div>';
  }

  function recsHTML(list) {
    return list.map(function (m) {
      const needs = m.topDims.map(function (x, i) {
        const v = Math.min(x.g, x.d.p);
        return '<button type="button" class="need-tag ' + (i === 0 ? 'main' : '') + '" data-action="dim-info" data-dim="' + x.d.id + '" style="border-color:' + x.d.color + ';background:' + x.d.color + '14">' +
          '<i style="background:' + x.d.color + '"></i><b>' + x.d.name + '</b><em>' + strengthWord(v) + '</em></button>';
      }).join('');
      const metaTags = '<span class="mini-tag">' + commitmentWord(m) + '</span>';
      return '<article class="rec-card" data-rec-id="' + m.id + '">' +
        '<button class="rec-remove" data-action="remove-result-game" data-game="' + m.id + '" aria-label="从结果中移除 ' + esc(m.name) + '" title="从结果中移除">×</button>' +
        '<div class="rec-top">' +
          '<div class="rec-heading">' +
            '<div class="rec-title"><h3>' + esc(m.name) + '</h3><span class="en">' + esc(m.en) + '</span></div>' +
            '<div class="rec-meta">' + m.year + ' · ' + platformsText(m.platforms) + ' · ' + playModeText(m) + ' · ' + m.genres.map(esc).join(' / ') + '</div>' +
            '<p class="rec-tagline">' + esc(m.tagline) + '</p>' +
          '</div>' +
          '<div class="rec-fit"><b>' + m.display + '</b><span>匹配分</span></div>' +
        '</div>' +
        '<div class="rec-body">' +
          '<div class="rec-needs">' + needs + '</div>' +
          (m.caveats.length ? '<p class="rec-caveat">注意：' + m.caveats[0] + '</p>' : '') +
          '<div class="rec-bottom"><div class="rec-tags">' + metaTags + '</div>' +
            '<div class="rec-actions"><button class="btn tiny ghost" data-action="detail" data-game="' + m.id + '">详情</button></div>' +
          '</div>' +
        '</div>' +
      '</article>';
    }).join('');
  }

  function altHTML(list, note) {
    return '<div class="alt-grid">' + list.map(function (m) {
      return '<div class="alt-card"><b>' + esc(m.name) + '</b><span>' + m.display + ' 分 · ' + note + '</span><p>' + m.reason + '</p></div>';
    }).join('') + '</div>';
  }

  function resultHTML() {
    ensureResult();
    const p = state.result;
    if (!p) {
      return '<section class="page page-narrow"><div class="empty"><b>还没有完成问卷</b><p>先答完 ' + ITEMS.length + ' 道题，才能生成匹配结果。</p><button class="btn primary" data-action="start">开始问卷</button></div></section>';
    }
    const info = state.matchInfo || { relaxed: [], poolSize: GAMES.length };
    const ordered = orderedNeedDims(p);
    const topNeeds = ordered.slice(0, 3);
    const topIds = topNeeds.map(function (d) { return d.id; });
    ensureResultFilters();
    const visible = visibleMatches();
    const filteredPool = filteredMatches();
    const poolCount = filteredPool.length;
    let selected = state.matches.find(function (m) { return m.id === state.selectedGameId; }) || null;
    if (!selected || !visible.some(function (m) { return m.id === selected.id; })) selected = visible[0] || null;
    if (selected) state.selectedGameId = selected.id;
    const radarPool = visible.slice(0, 10);
    if (selected && !radarPool.some(function (m) { return m.id === selected.id; })) radarPool.push(selected);
    const radarOptions = radarPool.map(function (m) {
      return '<option value="' + m.id + '"' + (selected && m.id === selected.id ? ' selected' : '') + '>' + esc(m.name) + '</option>';
    }).join('');

    const notes = [];
    if (p.lowDesire.length) notes.push('「' + p.lowDesire.map(function (d) { return d.name; }).join('、') + '」需求明显，但你想补的意愿不高——系统已经把它看得轻一些。');
    if (p.conflicts.length) notes.push('「' + p.conflicts.map(function (d) { return d.name; }).join('、') + '」现状与想补的意愿差距较大，结果会更谨慎。');
    if (p.flags.straight || p.flags.lowVariance) notes.push('答案比较一致，可能会影响准确度；建议隔几天重测一次。');
    if (p.flags.fast) notes.push('作答时间比较短，建议按第一反应重测一次，结果会更稳。');

    const defaultAvailable = filteredPool.filter(function (m) { return state.removedIds.indexOf(m.id) < 0; }).length;
    const canMore = state.visibleRecs < Math.min(20, defaultAvailable);
    const curated = state.removedIds.length > 0 || state.addedIds.length > 0 || state.visibleRecs > 10;
    const lowPressure = p.d8 >= 7 ? filteredPool.filter(function (m) { return m.load <= 4 && m.rank <= 30 && state.removedIds.indexOf(m.id) < 0; }).slice(0, 3) : [];
    const socialFriendly = p.d9 >= 7 ? filteredPool.filter(function (m) { return m.g[8] <= 4 && m.g[2] >= 5 && m.rank <= 40 && state.removedIds.indexOf(m.id) < 0; }).slice(0, 3) : [];
    const favoriteItems = state.favorites.map(function (f) {
      if (f.id) {
        const m = ensureScoredGame(f.id);
        return m ? { m: m } : { name: (getGame(f.id) || {}).name || '' };
      }
      return { name: f.name };
    }).filter(function (x) { return x.m || x.name; });
    const libraryFavorites = favoriteItems.filter(function (x) { return !!x.m; });
    let favoriteHTML = '';
    if (favoriteItems.length) {
      const cards = favoriteItems.map(function (x) {
        if (!x.m) {
          return '<div class="favorite-card favorite-row"><div><b>' + esc(x.name) + '</b><p class="small muted" style="margin:5px 0 0">库里暂未收录，所以不能评分；它不会进入推荐，也不会改变结果。</p></div></div>';
        }
        const m = x.m;
        const inList = visible.some(function (v) { return v.id === m.id; });
        const needs = m.topDims.map(function (n) {
          return '<span class="need-tag" style="border-color:' + n.d.color + ';background:' + n.d.color + '14"><i style="background:' + n.d.color + '"></i><b>' + n.d.name + '</b><em>' + strengthWord(Math.min(n.g, n.d.p)) + '</em></span>';
        }).join('');
        return '<div class="favorite-card favorite-row">' +
          '<div class="favorite-top"><div><b>' + esc(m.name) + '</b><span class="tiny muted">' + esc(m.en) + ' · ' + m.year + ' · ' + platformsText(m.platforms) + '</span></div><div class="rec-fit"><b>' + m.display + '</b><span>匹配分 · 参照</span></div></div>' +
          '<div class="rec-needs">' + needs + '</div>' +
          '<div class="favorite-actions">' + (inList ? '<span class="chip">已在当前推荐列表</span>' : '<button type="button" class="btn tiny" data-action="add-result-game" data-game="' + m.id + '">加入当前列表</button>') + '</div>' +
        '</div>';
      }).join('');
      favoriteHTML = '<section class="panel favorite-panel" id="favorite-panel">' +
        '<div class="section-head"><h2>你最近喜欢</h2><p>' + favoriteItems.length + ' 款 · 只作参照，不改变需求结果和推荐排序</p></div>' +
        '<div class="favorite-list">' + cards + '</div>' +
        (libraryFavorites.length ? '<div class="favorite-share-row"><label class="inline-check"><input type="checkbox" id="favorite-share"' + (state.favoriteShare ? ' checked' : '') + '> 分享结果时带上这些游戏（只带库内，不含库外名字）</label></div>' : '<p class="tiny muted" style="margin-top:8px">库外游戏不会写进分享码。</p>') +
      '</section>';
    }

    return '<section class="result-hero page">' +
      '<p class="eyebrow">你现在最需要什么</p>' +
      '<h1>' + esc(p.label) + '</h1>' +
      '<p class="lede">' + profileNarrative(p) + '</p>' +
      '<div class="result-badges">' +
        '<span class="chip accent">最需要</span>' +
        topNeeds.map(function (d) { return '<button type="button" class="mini-tag dim-tag" data-action="dim-info" data-dim="' + d.id + '" style="border-color:' + d.color + ';background:' + d.color + '12"><i class="dim-tag-dot" style="background:' + d.color + '"></i>' + d.name + '</button>'; }).join('') +
        '<span class="chip blue">情绪压力：' + pressureWord(p.d8, false) + '</span>' +
        '<span class="chip">社交压力：' + pressureWord(p.d9, true) + '</span>' +
        (p.highBoth.length ? '<span class="chip gold">现实优先：' + p.highBoth.map(function (d) { return d.name; }).join('、') + '</span>' : '') +
      '</div>' +
      '<div class="result-jump"><button type="button" data-scroll="recommendations">先看推荐</button><button type="button" data-scroll="profile-panel">看需求排序</button><button type="button" data-scroll="radar-panel">看需求图</button><button type="button" data-scroll="advice-panel">看建议</button></div>' +
      (state.shareMode ? '<div class="notice blue"><span>ⓘ</span><div>你正在查看一份分享结果。答案和自选列表来自分享码，不会上传到任何服务器。</div></div>' : '') +
    '</section>' +
    '<section class="panel" id="profile-panel">' +
      '<div class="section-head"><h2>你现在最需要什么</h2><p>按需要程度排序：越靠前，越需要先回应 · 点方面名称可以看解释</p></div>' +
      '<div class="profile-summary profile-summary-single">' +
        '<div class="profile-lead profile-lead-wide"><p class="eyebrow">当前最需要</p><div class="top-need-list">' +
          topNeeds.map(function (d, i) {
            return '<button type="button" class="top-need" style="--dim-color:' + d.color + '" data-action="dim-info" data-dim="' + d.id + '">' +
              '<span class="top-need-rank">0' + (i + 1) + '</span>' +
              '<span class="top-need-body"><b>' + d.name + '</b><span class="top-need-result">' + needResultText(d) + '</span></span>' +
              '<span class="top-need-score">' + fmt1(d.p) + '</span>' +
            '</button>';
          }).join('') +
        '</div><p class="small muted" style="margin:14px 0 0">这些不是“缺点”，而是此刻更值得被回应的地方。分数只表示这一项现在的相对强度，不是满分制。</p>' +
        '<div class="dim-strip-wrap"><p class="eyebrow" style="margin-top:16px">其他方面</p><div class="dim-strip">' +
          ordered.filter(function (d) { return topIds.indexOf(d.id) < 0; }).map(dimPillHTML).join('') +
        '</div><p class="tiny muted" style="margin-top:7px">点方面名可以看解释；分数只表示这一项的强度。</p></div></div>' +
      '</div>' +
      (notes.length ? '<div class="notice" style="margin-top:16px"><span>ⓘ</span><div>' + notes.join(' ') + '</div></div>' : '') +
    '</section>' +
    '<section class="panel" id="advice-panel">' +
      '<div class="section-head"><h2>先处理现实，再选游戏</h2><p>按你的前两位需求生成</p></div>' +
      '<div class="advice-grid">' + buildAdvice(p).map(function (c, i) {
        return '<div class="advice-card" style="--dim-color:' + (c.dim ? c.dim.color : 'var(--accent)') + '"><h3><span class="kicker-number">' + (i + 1) + '</span><span class="advice-dot" style="background:' + (c.dim ? c.dim.color : 'var(--accent)') + '"></span>' + c.title + '</h3><ul>' + c.items.map(function (x) { return '<li>' + x + '</li>'; }).join('') + '</ul></div>';
      }).join('') + '</div>' +
      '<div class="notice" style="margin-top:14px"><span>ⓘ</span><div>如果某个需求既很明显、想补的意愿也很强，它通常不只是“想玩”，而是现实中需要被回应。游戏可以给你喘息，但别让它成为唯一的出口。</div></div>' +
    '</section>' +
    '<section class="panel radar-panel" id="radar-panel">' +
      '<div class="radar-head"><div><h2>你的需要，和它能给什么</h2><p class="small muted" style="margin:0">橙色是你的需要，蓝色是这款游戏能给的强度；两张形状越接近，说明越对得上。</p></div>' +
        (selected ? '<select class="select" id="radar-select" aria-label="切换游戏">' + radarOptions + '</select>' : '') +
      '</div>' +
      radarSummaryHTML(p, selected) +
      '<div class="radar-wrap" id="radar-svg-wrap">' + radarSVG(p, selected) + '</div>' +
      '<div class="radar-legend"><span><i class="legend-swatch" style="background:#c45d06"></i>橙色：你的需要</span><span><i class="legend-swatch" style="background:#2f6f8f"></i>蓝色：这款能给</span></div>' +
      '<p class="radar-disclaimer">不是游戏好坏排名</p>' +
      (selected ? '<p class="radar-note">橙色离中心越远，你越需要；蓝色离中心越远，这款越能给。两张形状越接近，说明越对得上。</p>' : '') +
    '</section>' +
    (lowPressure.length ? '<section class="panel"><div class="section-head"><h2>压力大时更轻松的选择</h2><p>给现在压力偏高的你</p></div>' + altHTML(lowPressure, '压力较小') + '</section>' : '') +
    (socialFriendly.length ? '<section class="panel"><div class="section-head"><h2>想连接，但不想被社交压住</h2><p>不用被迫社交，但仍有一点一起做事</p></div>' + altHTML(socialFriendly, '不太用社交') + '</section>' : '') +
    favoriteHTML +
      '<div class="result-actions">' +
        '<button class="btn primary" data-action="export-image">导出结果图片</button>' +
        '<button class="btn" data-action="copy-link">复制结果链接/码</button>' +
        '<button class="btn" data-action="copy-list">只复制清单</button>' +
        '<button class="btn ghost" data-action="restart">重新测一次</button>' +
      '</div>' +
    '<section class="panel" id="recommendations">' +
      '<div class="section-head"><h2>为你推荐</h2><p>平台：' + platformText(state.resultPlatforms) + ' · 共 ' + poolCount + ' 款</p></div>' +
      (poolCount === 0 ? '<div class="notice" style="margin-bottom:12px"><span>ⓘ</span><div>当前平台/时间筛选没有匹配游戏；放宽一个条件试试。</div></div>' : '') +
      '<div class="result-filters">' +
        '<div class="result-filter-row"><span class="filter-label">平台</span><span class="filter-chips">' + resultPlatformChipsHTML() + '</span></div>' +
        '<div class="result-filter-row"><span class="filter-label">一次能玩</span><span class="filter-chips">' + resultTimeChipsHTML() + '</span></div>' +
        '<div class="result-filter-row"><span class="filter-label">自己加入的</span><span class="filter-chips"><button class="filter-chip ' + (state.addedFirst ? 'selected' : '') + '" data-added-order="top">置顶</button><button class="filter-chip ' + (!state.addedFirst ? 'selected' : '') + '" data-added-order="score">按分数</button></span></div>' +
        '<p class="small muted" style="margin:6px 0 0">改筛选会从符合项里重新取前 10 名；自己加入的游戏默认置顶。</p>' +
      '</div>' +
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
    '<div class="notice blue"><span>ⓘ</span><div>游戏卡上的数字是匹配分，只表示它和你当前需要的接近程度，不是游戏好坏。详情里可以看打分依据，也可以自己改。</div></div>';
  }

  function libraryHTML() {
    return '<section class="page">' +
      '<p class="eyebrow">游戏库</p>' +
      '<h1 style="font-size:clamp(30px,4.6vw,46px)">' + GAMES.length + ' 款游戏，<br>各自能补什么。</h1>' +
      '<p class="lede">这里不是“好不好玩”的排名，而是每款游戏最能提供哪些心理体验。分数只表示它在这个方面给得有多强，不是满分，也不是游戏品质。</p>' +
      '<div class="library-controls">' +
        '<div class="search-wrap"><svg class="search-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"></circle><path d="m20 20-3.5-3.5"></path></svg><input class="search-input" id="search-input" type="search" placeholder="搜索游戏名、英文名、类型…" value="' + esc(state.libraryQuery) + '" autocomplete="off"></div>' +
        '<div class="filter-row"><span class="filter-label">平台</span>' +
          [{ id: 'all', label: '全部' }, { id: 'PC', label: 'PC' }, { id: 'Mobile', label: '手机' }, { id: 'NS', label: 'Switch' }, { id: 'PS', label: 'PS' }, { id: 'XB', label: 'Xbox' }].map(function (o) {
            return '<button class="filter-chip ' + (state.libraryPlatform === o.id ? 'selected' : '') + '" data-filter-platform="' + o.id + '">' + o.label + '</button>';
          }).join('') +
        '</div>' +
        '<div class="filter-row"><span class="filter-label">类型</span><span id="genre-chips">' + genreChipsHTML() + '</span></div>' +
        '<div class="filter-row"><span class="filter-label">按方面排行</span><span id="dimension-chips">' + dimensionChipsHTML() + '</span></div>' +
        '<div class="field-help" style="margin-top:-2px">可选多个方面；按选中方面的合计分从高到低排。按方面排行时，下面的“排序”不生效。</div>' +
        '<div class="filter-row"><span class="filter-label">排序</span><select class="select compact-select" id="library-sort" aria-label="游戏排序">' +
          [['default', '默认'], ['new', '最新'], ['short', '单局短'], ['easy', '难度低'], ['name', '名字']].map(function (o) {
            return '<option value="' + o[0] + '"' + (state.librarySort === o[0] ? ' selected' : '') + '>' + o[1] + '</option>';
          }).join('') +
        '</select></div>' +
      '</div>' +
     '<div class="section-head"><p id="library-count" class="small muted"></p><p class="small muted">' + GAMES.length + ' 款统一库；按方面排行可选多个，按合计分排序；详情可看数据把握</p></div>' +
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

  function dimensionChipsHTML() {
    return '<button class="filter-chip dim-filter ' + (state.libraryDims.length === 0 ? 'selected' : '') + '" data-filter-dim="all">清除</button>' +
      DIMS.map(function (d) {
        return '<button class="filter-chip dim-filter ' + (state.libraryDims.indexOf(d.id) >= 0 ? 'selected' : '') + '" data-filter-dim="' + d.id + '" style="--dim:' + d.color + '"><i class="dim-tag-dot" style="background:' + d.color + '"></i>' + d.name + '</button>';
      }).join('');
  }

  function filteredGames() {
    const q = state.libraryQuery.trim().toLowerCase();
    const list = GAMES.filter(function (g) {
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
    if (state.libraryDims.length) {
      const ids = state.libraryDims.map(function (id) { return DIM_INDEX[id]; });
      list.sort(function (a, b) {
        const sa = ids.reduce(function (sum, i) { return sum + a.g[i]; }, 0);
        const sb = ids.reduce(function (sum, i) { return sum + b.g[i]; }, 0);
        return sb - sa;
      });
    } else if (state.librarySort === 'new') list.sort(function (a, b) { return b.year - a.year; });
    else if (state.librarySort === 'short') {
      const rank = { '短': 0, '中': 1, '无固定': 1.5, '长': 2 };
      list.sort(function (a, b) { return (rank[a.session] == null ? 3 : rank[a.session]) - (rank[b.session] == null ? 3 : rank[b.session]); });
    } else if (state.librarySort === 'easy') list.sort(function (a, b) { return a.difficulty - b.difficulty; });
    else if (state.librarySort === 'name') list.sort(function (a, b) { return a.name.localeCompare(b.name, 'zh-CN'); });
    return list;
  }

  function gameCardHTML(g) {
    const top = g.g.slice(0, 7).map(function (v, i) { return { v: v, d: CORE[i] }; })
      .sort(function (a, b) { return b.v - a.v; }).slice(0, 3);
    return '<button class="game-card" data-action="detail" data-game="' + g.id + '">' +
      '<span class="game-title">' + esc(g.name) + '</span><span class="en">' + esc(g.en) + '</span>' +
      '<span class="meta">' + g.year + ' · ' + platformsText(g.platforms) + '</span>' +
      '<span class="top-dims">' + top.map(function (x) { return '<span class="mini-tag dim-tag" role="button" tabindex="0" data-action="dim-info" data-dim="' + x.d.id + '" style="border-color:' + x.d.color + ';background:' + x.d.color + '12"><i class="dim-tag-dot" style="background:' + x.d.color + '"></i>' + x.d.name + '</span>'; }).join('') + '</span>' +
      (state.libraryDims.length ? '<span class="dim-score-row">' + state.libraryDims.map(function (id) {
        const d = DIM_BY_ID[id]; const i = DIM_INDEX[id];
        return '<span class="dim-score" style="border-color:' + d.color + ';background:' + d.color + '12"><i style="background:' + d.color + '"></i>' + d.name + ' <b>' + g.g[i] + '</b></span>';
      }).join('') + '</span>' : '') +
    '</button>';
  }

  function renderLibraryGrid() {
    const grid = document.getElementById('game-grid');
    const count = document.getElementById('library-count');
    if (!grid) return;
    const list = filteredGames();
    grid.innerHTML = list.length ? list.map(gameCardHTML).join('') :
      '<div class="empty" style="grid-column:1/-1"><b>没有找到匹配的游戏</b><p>试试减少筛选条件，或换一个关键词。</p></div>';
    if (count) {
      const dimNames = state.libraryDims.map(function (id) { return DIM_BY_ID[id].name; });
      count.textContent = (dimNames.length ? '按「' + dimNames.join(' + ') + '」排行 · ' : '') + '显示 ' + list.length + ' / ' + GAMES.length + ' 款';
    }
  }

  function aboutHTML() {
    const confA = GAMES.filter(function (g) { return g.confidence === 'A'; }).length;
    const confB = GAMES.filter(function (g) { return g.confidence === 'B'; }).length;
    const confC = GAMES.filter(function (g) { return g.confidence === 'C'; }).length;
    const rows = DIMS.map(function (d) {
      return '<tr><td><b>' + d.name + '</b><br><span class="tiny">' + d.sub + '</span></td><td>' + d.playerDesc + '</td><td>' + d.gameDesc + '</td></tr>';
    }).join('');
    const anchors = [
      ['D1 胜任感', '几乎学不到新东西，也得不到“我做到了”的反馈', '有升级或技能成长，但反馈一般', '能明显感到自己变强，有硬核目标或高难度挑战'],
      ['D2 自主性', '路线固定，基本没有选择', '能选流派或路线，但主线还是固定的', '开放世界、沙盒，做什么、怎么做由你决定'],
      ['D3 归属连接', '基本单机，没有一起玩的人', '可以组队，但合作不是必须的', '合作、公会、团队是核心，有人一起做事'],
      ['D4 意义感', '几乎没有故事或使命', '有基本的故事动机', '有明确使命、重要选择，或能感到“我改变了什么”'],
      ['D5 身份表达', '角色固定，几乎不能改', '能换外观或流派', '能捏人、选职业、建造、创作，能做出属于自己的东西'],
      ['D6 秩序可控', '规则混乱，基本没法计划', '有结构，但随机性明显', '规则清楚、能规划、能预测，掌控感强'],
      ['D7 刺激新奇', '重复、安静、变化少', '有变化，但节奏比较温和', '持续探索、随机变化、画面和声音都很强'],
      ['D8 投入程度', '很容易分心，随时能停', '能投入，但也可以随时中断', '很容易忘记时间，氛围或沉浸感很强'],
      ['D9 必须社交的程度', '完全单机，不需要跟人互动', '可以组队，也可以自己玩', '必须团队合作，或强竞技带来社交压力']
    ].map(function (r) { return '<tr><td><b>' + r[0] + '</b></td><td>' + r[1] + '</td><td>' + r[2] + '</td><td>' + r[3] + '</td></tr>'; }).join('');
    return '<section class="page prose">' +
      '<p class="eyebrow">怎么用 / 方法</p>' +
      '<h1 style="font-size:clamp(30px,5vw,52px)">它不是给你贴标签，<br>而是帮你把“需要什么”说清楚。</h1>' +
      '<p class="lede">你答 72 道题，我们看 9 个方面：胜任、自主、归属、意义、身份、秩序、新奇，以及情绪压力和社交压力。然后把它们和 500 款游戏能给你的东西对一对。</p>' +
      '<div class="notice"><span>ⓘ</span><div><strong>先说清楚：</strong>它不是医生诊断，也不能代替医生或咨询师；结果只是帮你整理“最近更需要什么”，不是给你下结论。你完全可能不喜欢一款“很对得上”的游戏。</div></div>' +
      '<h2>1. 九个方面</h2>' +
      '<p>名字听起来有点抽象，括号里是大白话。前 7 个方面参与主要排序；情绪和社交只做微调。</p>' +
      '<table><thead><tr><th>方面</th><th>你现在需要什么</th><th>游戏能给你什么</th></tr></thead><tbody>' + rows + '</tbody></table>' +
      '<h2>2. 72 道题怎么算</h2>' +
      '<p>每个方面有 4 道“现在怎么样”和 4 道“你想要吗”。有些题是反着问的，选完会自动倒过来算。每个方面取平均，再换算成一个分数；结果页会显示这个分数，但它只表示强度，不是满分制。</p>' +
      '<details class="tech-details"><summary>想看具体算法（可选）</summary>' +
        '<p>G = 现状题平均分，W = 想要题平均分；p = (G + W) / 2；w = G × W ÷ 所有方面 G × W 之和。匹配时先把最重要的 2–3 个方面放大，再算游戏能满足多少。</p>' +
        '<div class="formula">G_i = (现状题平均 − 1) / 4 × 10<br>W_i = (想要题平均 − 1) / 4 × 10<br>p_i = (G_i + W_i) / 2<br>w_i = G_i × W_i / Σ(G × W)</div>' +
      '</details>' +
      '<h2>3. 游戏怎么打分</h2>' +
      '<p>每款游戏按 9 个方面打强度分：分数低表示几乎没有，分数高表示很强。它不是媒体评分，也不是销量；我们看的是“它能给你什么”。</p>' +
      '<details class="tech-details"><summary>想看 0 / 5 / 10 的评分标准</summary>' +
        '<table><thead><tr><th>方面</th><th>0–2</th><th>5 左右</th><th>8–10</th></tr></thead><tbody>' + anchors + '</tbody></table>' +
      '</details>' +
      '<p><strong>数据把握：</strong>A 比较有把握；B 中等；C 新作或资料少。它不是“好 / 坏”等级，也不影响游戏进入推荐。</p>' +
      '<h2>4. 怎么配对</h2>' +
      '<p>先看你最需要的 2–3 个方面，再看游戏在这些方面能给多少；如果游戏完全补不上，会扣一点分。然后根据你的情绪压力、社交压力、时间碎片程度做微调。</p>' +
      '<details class="tech-details"><summary>想看具体计算（可选）</summary>' +
        '<p>先算“核心需要被满足了多少”，再算“整体形状像不像”；前者占 80%，后者占 20%。之后再看情绪、社交、时间和数据把握做小幅修正。</p>' +
        '<div class="formula">needFit = Σ(w_i^1.3 × min(g_i, p_i)) / Σ(w_i^1.3 × p_i)<br>shape = Σ(w_i^1.3 × p_i × g_i) / sqrt(Σ(w_i^1.3 × p_i²) × Σ(w_i^1.3 × g_i²))<br>base = 0.8 × needFit + 0.2 × shape</div>' +
      '</details>' +
      '<p>九个方面不显示数字；游戏卡显示一个匹配分，只表示“和你当前需要有多接近”，不是游戏好坏，也不是概率。</p>' +
      '<h2>5. 数据说明</h2>' +
      '<ul>' +
        '<li>当前版本：' + esc(DATA.generated) + '，' + GAMES.length + ' 款游戏，' + ITEMS.length + ' 道题。</li>' +
        '<li>500 款全部在同一个库里，不再区分核心 / 扩展；其余 350 款已按玩法和模式检查，66 处评分修正。</li>' +
        '<li>数据把握：' + confA + ' 款 A，' + confB + ' 款 B，' + confC + ' 款 C。C 只留给 2026 新作或资料较少的作品。</li>' +
        '<li>分数是专家按玩法打的分，不是很多玩家打分的平均；游戏更新后，分数可能变。</li>' +
      '</ul>' +
      '<h2>6. 隐私与边界</h2>' +
      '<p>所有计算都在你的浏览器里完成，不上传答案，不需要登录。分享码包含你的选项、现实条件和当前列表，不包含身份信息。清除浏览器数据会丢失记录。</p>' +
      '<div class="btn-row"><button class="btn ghost" data-action="clear-local">清除本机数据</button></div>' +
      '<p class="small muted">分享码会包含你的答案和当前列表；如果只想发游戏清单，用结果页的“只复制清单”。</p>' +
      '<p>如果某个方面既很明显、想补的意愿也很强，建议先在现实中做一个小行动；游戏可以让你喘口气，但别让它成为唯一的出口。如果持续低落、焦虑、失眠或生活受影响，请优先找医生或咨询师。</p>' +
      '<h2>7. 想加游戏</h2>' +
      '<p>项目里附了 <code>游戏评分表.csv</code>，字段包括中英文名、年份、平台、模式、类型、9 个方面的分数、玩起来累不累、难度、时长、氛围、口碑、数据把握和一句话介绍。改完运行 <code>build.py</code> 就能重新生成。</p>' +
      '<div class="notice blue"><span>ⓘ</span><div>不想自己跑脚本，也可以把游戏名、平台和分数发给我，我帮你并进去。</div></div>' +
      '<div class="btn-row" style="margin-top:18px"><button class="btn primary" data-action="start">开始问卷</button><button class="btn ghost" data-nav="library">逛游戏库</button></div>' +
    '</section>';
  }

  /* ---------------- result helpers ---------------- */

  function ensureResult() {
    if (!state.result && state.answers.every(function (v) { return v != null; })) {
      state.result = computeProfile(state.answers);
      const info = matchGames(state.result, state.practical);
      state.matches = info.list;
      state.matchInfo = info;
      if (!state.selectedGameId && state.matches[0]) state.selectedGameId = state.matches[0].id;
    }
    state.addedIds.forEach(function (id) { ensureScoredGame(id); });
    state.favorites.forEach(function (f) { if (f.id) ensureScoredGame(f.id); });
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
    const warnings = (g.warn || []).length ? '<div class="notice" style="margin-top:12px"><span>⚠</span><div><strong>注意：</strong>' + (g.warn || []).map(warnText).join('、') + '</div></div>' : '';
    const top = g.g.slice(0, 7).map(function (v, i) { return { v: v, d: CORE[i] }; }).sort(function (a, b) { return b.v - a.v; }).slice(0, 3);
    const dimTags = DIMS.map(function (d, i) {
      return '<span class="dim-mini" style="border-color:' + d.color + '33"><i style="background:' + d.color + '"></i>' + d.name + ' <b>' + g.g[i] + '</b></span>';
    }).join('');
    const calibrated = !!state.gameOverrides[g.id];
    const stores = [];
    const q = encodeURIComponent(g.en);
    if ((g.platforms || []).indexOf('PC') >= 0) stores.push('<a href="https://store.steampowered.com/search/?term=' + q + '" target="_blank" rel="noopener">Steam 查价格</a>');
    if ((g.platforms || []).indexOf('PS') >= 0) stores.push('<a href="https://store.playstation.com/search/' + q + '" target="_blank" rel="noopener">PS Store</a>');
    if ((g.platforms || []).indexOf('XB') >= 0) stores.push('<a href="https://www.xbox.com/en-US/search?q=' + q + '" target="_blank" rel="noopener">Xbox 商店</a>');
    if ((g.platforms || []).indexOf('NS') >= 0 || (g.platforms || []).indexOf('NS2') >= 0) stores.push('<a href="https://www.nintendo.com/us/search/#q=' + q + '" target="_blank" rel="noopener">任天堂商店</a>');
    const storeHTML = stores.length ? '<div class="store-links"><span>查价格 / 会员：</span>' + stores.join('') + '<small>价格与会员以商店为准</small></div>' : '';
    const cal = '<details class="calibrate"><summary>我觉得评分不准？自己改</summary>' +
      '<p class="tiny muted">按你的实际体验调整 9 个方面；这些数字只用来内部排序，不会显示在推荐卡上。只保存在本机，并立即影响推荐。</p>' +
      DIMS.map(function (d, i) {
        return '<label class="cal-row"><span>' + d.name + '</span><input type="range" data-cal="' + i + '" min="0" max="10" step="1" value="' + g.g[i] + '"><b>' + g.g[i] + '</b></label>';
      }).join('') +
      '<div class="btn-row"><button class="btn tiny primary" data-action="save-calibration" data-game="' + g.id + '">保存修改</button><button class="btn tiny ghost" data-action="reset-calibration" data-game="' + g.id + '">恢复默认</button></div>' +
    '</details>';
    return '<div class="modal-backdrop" data-modal-backdrop><div class="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title">' +
      '<div class="modal-head"><div><p class="eyebrow">游戏评分</p><h2 id="modal-title" style="font-size:28px;margin-bottom:2px">' + esc(g.name) + '</h2><p class="muted small" style="margin:0">' + esc(g.en) + ' · ' + g.year + '</p></div><button class="modal-close" data-action="close-modal" aria-label="关闭">×</button></div>' +
      '<p style="margin-top:12px">' + esc(g.tagline) + '</p>' +
      '<div class="detail-meta">' + (g.platforms || []).map(function (p) { return '<span class="chip blue">' + (PLATFORM_LABELS[p] || p) + '</span>'; }).join('') + (g.modes || []).map(function (m) { return '<span class="chip">' + m + '</span>'; }).join('') + (g.genres || []).map(function (x) { return '<span class="chip">' + esc(x) + '</span>'; }).join('') + '<span class="chip gold">口碑 ' + esc(g.reception) + '</span>' + (calibrated ? '<span class="chip gold">已按你的体验改过</span>' : '') + '</div>' +
      '<div class="mode-line"><span>怎么玩：</span><b>' + playModeText(g) + '</b><span class="muted">（' + (g.modes || []).join(' / ') + '）</span></div>' +
      storeHTML +
      '<div class="detail-dims-simple">' +
        '<div class="detail-dims-top"><span class="eyebrow">最补</span>' + top.map(function (x) { return '<button type="button" class="need-tag" data-action="dim-info" data-dim="' + x.d.id + '" style="border-color:' + x.d.color + ';background:' + x.d.color + '14"><i style="background:' + x.d.color + '"></i><b>' + x.d.name + '</b><em>' + supplyWord(x.v) + '</em></button>'; }).join('') + '</div>' +
        '<details class="detail-dims-more"><summary>看完整九维</summary><div class="dim-mini-grid">' + dimTags + '</div></details>' +
      '</div>' +
      '<div class="notice blue" style="margin-top:12px"><span>ⓘ</span><div>打分依据：玩法 + 玩家口碑；不是游戏好坏。数据把握 ' + g.confidence + '；玩起来累不累：' + loadWord(g.load) + '；上手难度：' + diffWord(g.difficulty) + '；要花的时间：' + commitmentWord(g) + '；一局 ' + g.session + '，总时长 ' + g.length + '。觉得不准可以在下面自己改。</div></div>' +
      warnings +
      cal +
      '<div class="btn-row" style="margin-top:16px">' +
        (state.result ? '<button class="btn primary" data-action="compare-game" data-game="' + g.id + '">用我的结果对比</button>' : '') +
        '<button class="btn ghost" data-action="close-modal">关闭</button>' +
      '</div>' +
    '</div></div>';
  }

  let lastFocused = null;

  function openGameModal(id) {
    const g = getGame(id);
    if (!g) return;
    lastFocused = document.activeElement;
    const existing = document.querySelector('.modal-backdrop');
    if (existing) existing.remove();
    document.body.insertAdjacentHTML('beforeend', gameModalHTML(g));
    document.body.style.overflow = 'hidden';
    const close = document.querySelector('.modal-close');
    if (close) close.focus();
  }

  function dimInfoHTML(d) {
    const note = d.isModerator
      ? '这一项只做小幅调整，不参与主要排序。它表示你现在的压力或社交敏感程度。'
      : '它表示你在这个方面现在缺得有多明显。它不是给你贴标签，也不代表你有问题。';
    return '<div class="modal-backdrop" data-modal-backdrop><div class="modal dim-modal" role="dialog" aria-modal="true" aria-labelledby="dim-title">' +
      '<div class="modal-head"><div><p class="eyebrow">这个方面是什么意思</p><h2 id="dim-title">' + d.name + '</h2><p class="small muted" style="margin:0">' + d.sub + '</p></div><button class="modal-close" data-action="close-modal" aria-label="关闭">×</button></div>' +
      '<div class="dim-info-block"><b>它问的是</b><p>' + d.playerDesc + '</p></div>' +
      '<div class="dim-info-block"><b>游戏里看什么</b><p>' + d.gameDesc + '</p></div>' +
      '<p class="small muted" style="margin-top:14px">' + note + '</p>' +
      '<div class="btn-row"><button class="btn primary" data-action="close-modal">知道了</button></div>' +
    '</div></div>';
  }

  function openDimInfo(id) {
    const d = DIM_BY_ID[id];
    if (!d) return;
    lastFocused = document.activeElement;
    const existing = document.querySelector('.modal-backdrop');
    if (existing) existing.remove();
    document.body.insertAdjacentHTML('beforeend', dimInfoHTML(d));
    document.body.style.overflow = 'hidden';
    const close = document.querySelector('.modal-close');
    if (close) close.focus();
  }

  function closeModal() {
    const el = document.querySelector('.modal-backdrop');
    if (el) el.remove();
    document.body.style.overflow = '';
    if (lastFocused && document.contains(lastFocused)) lastFocused.focus();
    lastFocused = null;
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
    const digits = state.answers.map(function (v) { return v === 'na' ? '6' : (v == null ? '0' : String(v)); }).join('');
    const dev = state.practical.platforms.length ? state.practical.platforms.map(function (x) { return ({ pc: 'p', ps: 's', xb: 'x', ns: 'n', mobile: 'm' })[x] || ''; }).join('') : 'a';
    const time = { fragmented: 'f', evening: 'e', long: 'b', unknown: 'u' }[state.practical.time] || 'u';
    const mask = 0;
    const num = function (id) { return String(parseInt(String(id).replace(/^g/, ''), 10)); };
    const removed = state.removedIds.map(num).filter(function (x) { return x !== 'NaN'; }).join(',') || '0';
    const added = state.addedIds.map(num).filter(function (x) { return x !== 'NaN'; }).join(',') || '0';
    const favIds = state.favorites.filter(function (f) { return !!f.id; }).map(function (f) { return String(parseInt(f.id.replace(/^g/, ''), 10)); });
    const favorite = (state.favoriteShare && favIds.length) ? ('f' + favIds.join(',')) : '0';
    return 'v3-' + digits + '-' + dev + '.' + time + '.' + mask.toString(16) + '~' + state.visibleRecs + '~' + removed + '~' + added + '~' + favorite;
  }

  function sanitizePlatforms(list) {
    if (!Array.isArray(list)) return [];
    const valid = PLATFORM_OPTIONS.map(function (o) { return o.id; });
    return list.filter(function (x, i, arr) { return valid.indexOf(x) >= 0 && arr.indexOf(x) === i; });
  }

  function decodePlatforms(chars) {
    const out = [];
    String(chars || '').split('').forEach(function (ch) {
      if (ch === 'a') return;
      if (ch === 'c') { out.push('ps', 'xb', 'ns'); return; }
      const map = { p: 'pc', s: 'ps', x: 'xb', n: 'ns', m: 'mobile' };
      if (map[ch]) out.push(map[ch]);
    });
    return out.filter(function (v, i, arr) { return arr.indexOf(v) === i; });
  }

  function parseCode(code) {
    const raw = String(code || '').trim();
    const v3 = new RegExp('^v3-([0-6]{' + ITEMS.length + '})-([apcmsxnv]+)\\.([feblmhu])\\.([0-9a-f])~(\\d{1,2})~([0-9,]+)~([0-9,]+)(?:~f?([0-9,]+))?$');
    const m3 = raw.match(v3);
    if (m3) {
      const ids = function (s) {
        return String(s).split(',').map(function (x) { return Number(x); }).filter(function (n) { return Number.isFinite(n) && n >= 1 && !!getGame('g' + String(n).padStart(3, '0')); }).map(function (n) { return 'g' + String(n).padStart(3, '0'); });
      };
      return {
        answers: m3[1].split('').map(function (c) { return c === '6' ? 'na' : c === '0' ? null : Number(c); }),
        practical: {
          platforms: decodePlatforms(m3[2]),
          time: { f: 'fragmented', e: 'evening', b: 'long', l: 'fragmented', m: 'evening', h: 'long', u: 'unknown' }[m3[3]] || 'unknown'
        },
        visibleRecs: clamp(Number(m3[5]) || 10, 1, 20),
        removedIds: ids(m3[6]),
        addedIds: ids(m3[7]),
        favoriteIds: (m3[8] ? String(m3[8]).split(',') : []).map(function (n) { return 'g' + String(Number(n)).padStart(3, '0'); }).filter(function (id) { return !!getGame(id); })
      };
    }
    const v2 = new RegExp('^v2-([0-6]{' + ITEMS.length + '})-([apcmsxnv]+)\\.([lmhu])\\.([0-9a-f])$');
    const m = raw.match(v2);
    if (!m) return null;
    return {
      answers: m[1].split('').map(function (c) { return c === '6' ? 'na' : c === '0' ? null : Number(c); }),
      practical: {
        platforms: decodePlatforms(m[2]),
        time: { l: 'fragmented', m: 'evening', h: 'long', u: 'unknown' }[m[3]] || 'unknown'
      },
      visibleRecs: 10,
      removedIds: [],
      addedIds: [],
      favoriteIds: []
    };
  }

  function loadFromCode(code) {
    const parsed = parseCode(code);
    if (!parsed) return false;
    state.answers = parsed.answers;
    state.practical = parsed.practical;
    state.resultPlatforms = null;
    state.resultTime = null;
    state.startedAt = Date.now() - 11 * 60 * 1000;
    state.completedAt = Date.now();
    state.result = null;
    state.matches = [];
    state.matchInfo = null;
    state.selectedGameId = null;
    state.visibleRecs = parsed.visibleRecs || 10;
    state.removedIds = parsed.removedIds || [];
    state.addedIds = parsed.addedIds || [];
    state.favorites = (parsed.favoriteIds || []).filter(function (id) { return !!getGame(id); }).map(function (id) { return { id: id }; });
    state.favoriteShare = state.favorites.length > 0;
    state.favoriteQuery = '';
    state.resultQuery = '';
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
    ctx.fillText('你现在最需要什么', 72, 230);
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
    orderedNeedDims(p).slice(0, 3).forEach(function (d) {
      ctx.fillStyle = d.color;
      ctx.beginPath(); ctx.arc(86, y - 6, 7, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#26221c';
      ctx.font = '600 24px "PingFang SC","Microsoft YaHei",sans-serif';
      ctx.fillText(d.name, 104, y);
      ctx.fillStyle = '#6f675c';
      ctx.font = '400 19px "PingFang SC","Microsoft YaHei",sans-serif';
      ctx.fillText('需求：' + fmt1(d.p), 250, y);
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
      ctx.textAlign = 'right'; ctx.fillText(String(m.display), W - 72, y); ctx.textAlign = 'left';
      ctx.fillStyle = '#6f675c';
      ctx.font = '400 17px "PingFang SC","Microsoft YaHei",sans-serif';
      ctx.fillText(m.year + ' · ' + m.genres.slice(0, 2).join(' / ') + ' · ' + m.reason, 120, y + 30);
      y += 78;
    });

    ctx.fillStyle = '#9a9082';
    ctx.font = '400 15px "PingFang SC","Microsoft YaHei",sans-serif';
    ctx.fillText('本地生成 · 评分表示游戏能提供什么，不是游戏好坏 · 仅供参考', 72, H - 54);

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
    const info = matchGames(state.result, state.practical);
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
    showToast('已保存你的修改；只影响本机，并会马上影响推荐');
  }

  function resetOverride(id) {
    delete state.gameOverrides[id];
    applyOverrides();
    persistOverrides();
    recomputeAfterOverride();
    closeModal();
    render();
    showToast('已恢复这款游戏的默认评分');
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
        addedFirst: state.addedFirst,
        removedIds: state.removedIds,
        addedIds: state.addedIds,
        favorites: state.favorites,
        favoriteShare: state.favoriteShare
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
        if (v === 'na') return 'na';
        const n = Number(v);
        return (v !== null && v !== undefined && v !== '' && Number.isFinite(n) && n >= 1 && n <= 5) ? n : null;
      });
      const sp = s.practical || {};
      state.practical = { platforms: [], time: 'unknown' };
      if (Array.isArray(sp.platforms)) state.practical.platforms = sanitizePlatforms(sp.platforms);
      else if (sp.device && sp.device !== 'any') {
        if (sp.device === 'console') state.practical.platforms = ['ps', 'xb', 'ns'];
        else state.practical.platforms = sanitizePlatforms([sp.device]);
      }
      state.practical.time = ({ fragmented: 'fragmented', low: 'fragmented', mid: 'evening', evening: 'evening', high: 'long', long: 'long', unknown: 'unknown' })[sp.time] || 'unknown';
      state.quizSection = clamp(Number(s.quizSection) || 0, 0, SECTIONS.length - 1);
      state.startedAt = s.startedAt || null;
      state.completedAt = s.completedAt || null;
      state.visibleRecs = clamp(Number(s.visibleRecs) || 10, 1, 20);
      state.addedFirst = s.addedFirst !== false;
      const validId = function (id) { return typeof id === 'string' && /^g\d{3}$/.test(id) && !!getGame(id); };
      state.removedIds = Array.isArray(s.removedIds) ? s.removedIds.filter(validId) : [];
      state.addedIds = Array.isArray(s.addedIds) ? s.addedIds.filter(validId) : [];
      state.favorites = [];
      if (Array.isArray(s.favorites)) {
        s.favorites.forEach(function (f) {
          if (f && validId(f.id) && !state.favorites.some(function (x) { return x.id === f.id; })) state.favorites.push({ id: f.id });
          else if (f && typeof f.name === 'string' && f.name.trim() && !state.favorites.some(function (x) { return !x.id && x.name === f.name.trim().slice(0, 80); })) state.favorites.push({ name: f.name.trim().slice(0, 80) });
        });
      } else if (validId(s.favoriteId)) {
        state.favorites = [{ id: s.favoriteId }];
      } else if (typeof s.favoriteName === 'string' && s.favoriteName.trim()) {
        state.favorites = [{ name: s.favoriteName.trim().slice(0, 80) }];
      }
      state.favoriteShare = !!s.favoriteShare && favoriteHasLibrary();
      state.favoriteQuery = '';
      state.savedLoaded = true;
      return true;
    } catch (e) { return false; }
  }

  function resetAll() {
    try { localStorage.removeItem(STORAGE_KEY); } catch (e) { /* ignore */ }
    state.answers = Array(ITEMS.length).fill(null);
    state.practical = { platforms: [], time: 'unknown' };
    state.resultPlatforms = null;
    state.resultTime = null;
    state.quizSection = 0;
    state.startedAt = null;
    state.completedAt = null;
    state.result = null;
    state.matches = [];
    state.matchInfo = null;
    state.selectedGameId = null;
    state.visibleRecs = 10;
    state.addedFirst = true;
    state.shareMode = false;
    state.screen = 'home';
    clearCuration();
    state.favorites = [];
    state.favoriteShare = false;
    state.favoriteQuery = '';
    render();
    window.scrollTo(0, 0);
  }

  function startNew() {
    state.answers = Array(ITEMS.length).fill(null);
    state.resultPlatforms = null;
    state.resultTime = null;
    state.quizSection = 0;
    state.startedAt = null;
    state.completedAt = null;
    state.result = null;
    state.matches = [];
    state.matchInfo = null;
    state.selectedGameId = null;
    state.visibleRecs = 10;
    state.addedFirst = true;
    state.shareMode = false;
    state.screen = 'practical';
    clearCuration();
    state.favorites = [];
    state.favoriteShare = false;
    state.favoriteQuery = '';
    save();
    render();
    window.scrollTo(0, 0);
  }

  function beginQuiz() {
    state.resultPlatforms = null;
    state.resultTime = null;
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

  function updateQuizProgressUI() {
    const count = answeredCount();
    const fill = document.getElementById('progress-fill');
    if (fill) fill.style.width = (count / ITEMS.length * 100) + '%';
    const countEl = document.getElementById('progress-count');
    if (countEl) countEl.textContent = '已答 ' + count + ' / ' + ITEMS.length;
    const next = document.getElementById('quiz-next');
    if (next && state.quizSection === SECTIONS.length - 1 && count === ITEMS.length) next.textContent = '查看结果';
  }

  /* ---------------- render ---------------- */

  function scrollToInstant(y) {
    const root = document.documentElement;
    const prev = root.style.scrollBehavior;
    root.style.scrollBehavior = 'auto';
    window.scrollTo(0, y);
    root.style.scrollBehavior = prev;
  }

  function render() {
    let body = '';
    if (state.screen === 'home') body = homeHTML();
    else if (state.screen === 'practical') body = practicalHTML();
    else if (state.screen === 'quiz') body = quizHTML();
    else if (state.screen === 'result') body = resultHTML();
    else if (state.screen === 'library') body = libraryHTML();
    else if (state.screen === 'about') body = aboutHTML();
    else body = homeHTML();

    app.innerHTML = '<div class="app-shell"><a class="skip-link" href="#main-content">跳到主要内容</a>' + headerHTML() + '<main id="main-content">' + body + '</main>' + footerHTML() + '</div>';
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
    const scrollEl = e.target.closest('[data-scroll]');
    if (scrollEl) {
      e.preventDefault();
      const target = document.getElementById(scrollEl.getAttribute('data-scroll'));
      if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }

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
      if (action === 'dim-info') {
        e.preventDefault();
        e.stopPropagation();
        openDimInfo(actionEl.getAttribute('data-dim'));
        return;
      }
      if (action === 'mark-na') {
        const item = actionEl.closest('.q-item');
        if (!item) return;
        const idx = Number(item.getAttribute('data-index'));
        state.answers[idx] = 'na';
        item.classList.add('answered');
        item.classList.remove('missing');
        item.querySelectorAll('input[type="radio"]').forEach(function (r) { r.checked = false; });
        const na = item.querySelector('.na-btn');
        if (na) { na.classList.add('selected'); na.setAttribute('aria-pressed', 'true'); }
        const note = item.querySelector('.na-note');
        if (note) note.hidden = false;
        updateQuizProgressUI();
        save();
        return;
      }
      if (action === 'pick-favorite') {
        const g = getGame(actionEl.getAttribute('data-game'));
        if (!g) return;
        if (!state.favorites.some(function (f) { return f.id === g.id; })) state.favorites.push({ id: g.id });
        save();
        refreshFavoriteUI();
        return;
      }
      if (action === 'pick-favorite-text') {
        const input = document.getElementById('favorite-search');
        const name = input ? input.value.trim().slice(0, 80) : '';
        if (!name) return;
        if (!state.favorites.some(function (f) { return !f.id && f.name === name; })) state.favorites.push({ name: name });
        save();
        refreshFavoriteUI();
        return;
      }
      if (action === 'remove-favorite') {
        const i = Number(actionEl.getAttribute('data-index'));
        if (i >= 0 && i < state.favorites.length) state.favorites.splice(i, 1);
        if (!favoriteHasLibrary()) state.favoriteShare = false;
        save();
        refreshFavoriteUI();
        return;
      }
      if (action === 'clear-favorites') {
        state.favorites = [];
        state.favoriteShare = false;
        save();
        refreshFavoriteUI();
        return;
      }
      if (action === 'start') { startNew(); return; }      if (action === 'start') { startNew(); return; }
      if (action === 'resume') { state.screen = answeredCount() === ITEMS.length ? 'result' : 'quiz'; render(); window.scrollTo(0, 0); return; }
      if (action === 'view-saved') { ensureResult(); state.screen = 'result'; render(); window.scrollTo(0, 0); return; }
      if (action === 'begin-quiz' || action === 'skip-practical') { beginQuiz(); return; }
      if (action === 'quiz-next') { goNextSection(); return; }
      if (action === 'quiz-back') { goPrevSection(); return; }
      if (action === 'quit-quiz') {
        if (window.confirm('保存并退出？已答内容会保存在本机，下次可以从首页继续。')) {
          save();
          state.screen = 'home';
          render();
          window.scrollTo(0, 0);
          showToast('已保存，下次可以从首页继续');
        }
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
        const oldPanel = document.getElementById('recommendations');
        const oldTop = oldPanel ? oldPanel.getBoundingClientRect().top : null;
        const oldY = window.scrollY;
        render();
        const newPanel = document.getElementById('recommendations');
        const targetY = oldTop !== null && newPanel ? oldY + (newPanel.getBoundingClientRect().top - oldTop) : oldY;
        scrollToInstant(targetY);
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
        const oldPanel = document.getElementById('recommendations');
        const oldTop = oldPanel ? oldPanel.getBoundingClientRect().top : null;
        const oldY = window.scrollY;
        render();
        const newPanel = document.getElementById('recommendations');
        const targetY = oldTop !== null && newPanel ? oldY + (newPanel.getBoundingClientRect().top - oldTop) : oldY;
        scrollToInstant(targetY);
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
          showToast('这款游戏不在当前筛选结果中，请调整设备条件后再对比');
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
      if (action === 'copy-list') {
        const list = visibleMatches();
        if (!list.length) { showToast('当前列表是空的'); return; }
        const text = '我当前选出的游戏清单：\n' + list.map(function (m, i) { return (i + 1) + '. ' + m.name + '（匹配分 ' + m.display + '）'; }).join('\n');
        copyText(text).then(function () {
          showToast('清单已复制；这条不含问卷答案');
        }).catch(function () {
          window.prompt('复制这份清单', text);
        });
        return;
      }
      if (action === 'clear-local') {
        if (!window.confirm('清除本机保存的答案、自选列表和个人修改？此操作不能撤销。')) return;
        try {
          localStorage.removeItem(STORAGE_KEY);
          localStorage.removeItem(OVERRIDE_KEY);
        } catch (e) { /* ignore */ }
        state.gameOverrides = {};
        applyOverrides();
        try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { /* ignore */ }
        resetAll();
        showToast('本机数据已清除');
        return;
      }
      if (action === 'copy-link') {
        if (answeredCount() !== ITEMS.length) { showToast('答完 ' + ITEMS.length + ' 题后才能分享结果'); return; }
        const code = encodeShare();
        const isFile = location.protocol === 'file:';
        const payload = isFile ? code : (location.href.split('#')[0] + '#r=' + code);
        copyText(payload).then(function () {
          showToast(isFile ? '结果码已复制（含答案、当前列表和你勾选的最近喜欢）；只想发清单可用“只复制清单”' : '链接已复制（含答案、当前列表和你勾选的最近喜欢）；只想发清单可用“只复制清单”');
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
      if (action === 'restart') {
        if (window.confirm('重新开始会清空当前答案，确定吗？')) resetAll();
        return;
      }
    }

    const practicalEl = e.target.closest('[data-practical]');
    if (practicalEl) {
      const group = practicalEl.getAttribute('data-practical');
      const value = practicalEl.getAttribute('data-value');
      if (group === 'platform') {
        const i = state.practical.platforms.indexOf(value);
        if (i >= 0) state.practical.platforms.splice(i, 1);
        else state.practical.platforms.push(value);
        practicalEl.classList.toggle('selected');
        save();
        return;
      }
      state.practical[group] = value;
      const parent = practicalEl.parentElement;
      if (parent) parent.querySelectorAll('[data-practical="' + group + '"]').forEach(function (b) { b.classList.remove('selected'); });
      practicalEl.classList.add('selected');
      save();
      return;
    }

    const addedOrderEl = e.target.closest('[data-added-order]');
    if (addedOrderEl) {
      state.addedFirst = addedOrderEl.getAttribute('data-added-order') === 'top';
      save();
      const oldPanel = document.getElementById('recommendations');
      const oldTop = oldPanel ? oldPanel.getBoundingClientRect().top : null;
      const oldY = window.scrollY;
      render();
      const newPanel = document.getElementById('recommendations');
      scrollToInstant(oldTop !== null && newPanel ? oldY + (newPanel.getBoundingClientRect().top - oldTop) : oldY);
      return;
    }

    const resultPlatformEl = e.target.closest('[data-result-platform]');
    if (resultPlatformEl) {
      const value = resultPlatformEl.getAttribute('data-result-platform');
      if (value === 'all') state.resultPlatforms = [];
      else {
        const i = state.resultPlatforms.indexOf(value);
        if (i >= 0) state.resultPlatforms.splice(i, 1);
        else state.resultPlatforms.push(value);
        if (state.resultPlatforms.length === PLATFORM_OPTIONS.length) state.resultPlatforms = [];
      }
      state.visibleRecs = 10;
      state.removedIds = [];
      state.addedIds = [];
      state.resultQuery = '';
      const oldPanel = document.getElementById('recommendations');
      const oldTop = oldPanel ? oldPanel.getBoundingClientRect().top : null;
      const oldY = window.scrollY;
      render();
      const newPanel = document.getElementById('recommendations');
      scrollToInstant(oldTop !== null && newPanel ? oldY + (newPanel.getBoundingClientRect().top - oldTop) : oldY);
      return;
    }

    const resultTimeEl = e.target.closest('[data-result-time]');
    if (resultTimeEl) {
      state.resultTime = resultTimeEl.getAttribute('data-result-time');
      state.visibleRecs = 10;
      state.removedIds = [];
      state.addedIds = [];
      state.resultQuery = '';
      const oldPanel = document.getElementById('recommendations');
      const oldTop = oldPanel ? oldPanel.getBoundingClientRect().top : null;
      const oldY = window.scrollY;
      render();
      const newPanel = document.getElementById('recommendations');
      scrollToInstant(oldTop !== null && newPanel ? oldY + (newPanel.getBoundingClientRect().top - oldTop) : oldY);
      return;
    }

    const dimFilterEl = e.target.closest('[data-filter-dim]');
    if (dimFilterEl) {
      const value = dimFilterEl.getAttribute('data-filter-dim');
      if (value === 'all') state.libraryDims = [];
      else if (state.libraryDims.indexOf(value) >= 0) state.libraryDims = state.libraryDims.filter(function (x) { return x !== value; });
      else state.libraryDims.push(value);
      render();
      window.scrollTo(0, 0);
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
      const na = item.querySelector('.na-btn');
      if (na) { na.classList.remove('selected'); na.setAttribute('aria-pressed', 'false'); }
      const note = item.querySelector('.na-note');
      if (note) note.hidden = true;
      updateQuizProgressUI();
      save();
      return;
    }

    if (e.target.id === 'favorite-share') {
      state.favoriteShare = e.target.checked && favoriteHasLibrary();
      save();
      return;
    }

    if (e.target.id === 'library-sort') {
      state.librarySort = e.target.value;
      renderLibraryGrid();
      return;
    }

    if (e.target.id === 'radar-select') {
      updateRadarFromSelect(e.target.value);
      return;
    }

  }

  function onDocumentInput(e) {
    const range = e.target.closest('input[data-cal]');
    if (range) {
      const out = range.parentElement.querySelector('b');
      if (out) out.textContent = range.value;
      return;
    }
    if (e.target.id === 'favorite-search') {
      state.favoriteQuery = e.target.value;
      renderFavoriteSearch();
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
    if (e.key === 'Escape') { closeModal(); return; }
    if (e.key === 'Tab') {
      const modal = document.querySelector('.modal');
      if (!modal) return;
      const items = Array.prototype.slice.call(modal.querySelectorAll('a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])')).filter(function (el) { return el.offsetParent !== null; });
      if (!items.length) return;
      const first = items[0], last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      return;
    }
    if (e.key === 'Enter' || e.key === ' ') {
      const dim = e.target.closest('[data-action="dim-info"][role="button"]');
      if (dim) { e.preventDefault(); e.stopPropagation(); openDimInfo(dim.getAttribute('data-dim')); }
    }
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
