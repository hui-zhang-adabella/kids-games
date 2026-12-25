// 出题器：纯函数，不碰页面，方便测试。make(阶段, 难度 1–3, 孩子, 随机函数) 返回一道题。
// 题目：{ skill, mode, say, show, options, answer, hint, key }
//   mode: choice 选一个 | tapcount 逐个点数后再选 | flash 看一眼就藏起来 | give 拿出指定数量 | order 从小到大点
//   options 里每一项：{ v 答案值, as 显示方式 }；answer 与某一项的 v 相等。
(function (root) {
  'use strict';

  // 可重复的随机数，练习纸用它保证同一个编号印出同一份题。
  function rng(seed) {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const int = (r, a, b) => a + Math.floor(r() * (b - a + 1));
  const pick = (r, list) => list[Math.floor(r() * list.length)];
  function shuffle(r, list) {
    const a = list.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(r() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  // 答案附近的干扰项，都在 [min, max] 内且互不相同。
  function near(r, ans, min, max, count) {
    const pool = [];
    for (let d = 1; pool.length < count + 1 && d <= max - min; d++) {
      for (const v of shuffle(r, [ans - d, ans + d])) if (v >= min && v <= max) pool.push(v);
    }
    return shuffle(r, pool.slice(0, count + 1)).slice(0, count);
  }
  const numbers = (r, ans, min, max, as) =>
    shuffle(r, [ans, ...near(r, ans, min, max, 2)]).map(v => ({ v, as: as || 'num' }));

  const SHAPES = { circle: '圆形', triangle: '三角形', square: '正方形', rect: '长方形' };
  const HOURS = ['', '一', '两', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二'];
  const timeText = (h, half) => HOURS[h] + '点' + (half ? '半' : '');

  // ---- 每种技能一个出题函数，(r, 难度, 孩子) => 题目 ----
  const S = {
    count(r, lv, k) {
      const n = int(r, lv === 1 ? 1 : 2, [3, 5, 5][lv - 1]);
      return { mode: 'tapcount', say: `一个一个点，数一数有几${k.unit}${k.noun}？`,
        show: { kind: 'objs', n, scatter: lv === 3 }, options: numbers(r, n, 1, 5, 'numdots'), answer: n,
        hint: '手指点一个，数一个。最后数到几，一共就是几。' };
    },
    give(r, lv, k) {
      const n = int(r, lv === 1 ? 1 : 2, [3, 5, 5][lv - 1]);
      return { mode: 'give', say: `请拿出 ${n} ${k.unit}${k.noun}。`, show: { kind: 'pile', n: n + int(r, 2, 3), want: n },
        options: [], answer: n, hint: `一边点一边数，数到 ${n} 就停。` };
    },
    hear(r, lv) {
      const max = lv === 1 ? 5 : 10, n = int(r, lv === 3 ? 6 : 1, max);
      return { mode: 'choice', say: `哪个是数字 ${n}？`, secret: '听一听，找出这个数字', show: { kind: 'none' },
        options: numbers(r, n, 1, max), answer: n, hint: `伸出 ${n} 根手指，再找数字 ${n}。` };
    },
    match(r, lv, k) {
      const max = lv === 1 ? 5 : 10, n = int(r, lv === 3 ? 5 : 1, max);
      return { mode: 'choice', say: `有几${k.unit}${k.noun}？找出数字。`, show: { kind: 'objs', n },
        options: numbers(r, n, 1, max), answer: n, hint: '一个一个点着数。' };
    },
    quantity(r, lv) {
      const max = lv === 1 ? 5 : 10, n = int(r, 1, max);
      return { mode: 'choice', say: `哪一张有 ${n} 个点？`, show: { kind: 'num', n },
        options: numbers(r, n, 1, max, 'dots'), answer: n, hint: '点着数一数每张卡上的点。' };
    },
    flash(r, lv) {
      const n = int(r, 1, [3, 5, 5][lv - 1]);
      return { mode: 'flash', say: '看一眼，有几个点？', show: { kind: 'dots', n, scatter: lv === 3, seed: int(r, 1, 9999) },
        options: numbers(r, n, 1, 5), answer: n, hint: '再看一次。能不能先看到 2 个，再看到剩下的？' };
    },
    flashten(r, lv) {
      const n = int(r, lv === 1 ? 4 : 6, [7, 9, 10][lv - 1]);
      return { mode: 'flash', say: '看一眼十格阵，有几个？', show: { kind: 'ten', a: n, b: 0 },
        options: numbers(r, n, 1, 10), answer: n, hint: '上面一排满了就是 5，再看下面几个。' };
    },
    more(r, lv, k) {
      const max = [5, 8, 10][lv - 1], a = int(r, 1, max);
      let b; do b = int(r, 1, max); while (a === b || (lv === 1 && Math.abs(a - b) < 2) || (lv === 3 && Math.abs(a - b) > 2));
      const less = lv > 1 && r() < 0.35;
      return { mode: 'choice', say: `哪一边的${k.noun}${less ? '少' : '多'}？`, show: { kind: 'none' },
        options: [a, b].map(v => ({ v, as: 'objs' })), answer: less ? Math.min(a, b) : Math.max(a, b),
        hint: '一个对一个，看哪边有剩下的。' };
    },
    bigger(r, lv) {
      const max = lv === 1 ? 5 : 10, a = int(r, 1, max);
      let b; do b = int(r, 1, max); while (a === b);
      return { mode: 'choice', say: '哪个数字大？', show: { kind: 'none' }, options: [a, b].map(v => ({ v, as: 'num' })),
        answer: Math.max(a, b), hint: '从 1 开始数，后数到的那个大。' };
    },
    order(r, lv) {
      const len = lv === 1 ? 3 : lv === 2 ? 4 : 5, start = int(r, 1, 10 - len + 1);
      const list = Array.from({ length: len }, (_, i) => start + i);
      let mixed; do mixed = shuffle(r, list); while (mixed.every((v, i) => v === list[i]));
      return { mode: 'order', say: '从小到大，一个一个点。', show: { kind: 'none' }, options: mixed.map(v => ({ v, as: 'num' })),
        answer: list, hint: '先找最小的，再找下一个。' };
    },
    missing(r, lv) { return gap(r, 1, 10, lv); },

    split(r, lv) {
      const n = lv === 1 ? int(r, 3, 5) : lv === 2 ? 5 : int(r, 6, 9), a = int(r, 1, n - 1);
      return { mode: 'choice', say: `${n} 可以分成 ${a} 和几？`, show: { kind: 'split', n, a },
        options: numbers(r, n - a, 0, 9), answer: n - a, hint: `一共 ${n} 个，从 ${a} 接着数到 ${n}。` };
    },
    add(r, lv) {
      const max = lv === 3 ? 10 : 5, a = int(r, 1, max - 1), b = int(r, 1, max - a);
      return { mode: 'choice', say: `${a} 加 ${b}，一共几？`, show: { kind: 'expr', a, b, op: '+', pics: lv < 3 },
        options: numbers(r, a + b, 0, 10), answer: a + b, hint: '把大的数记在心里，再接着往上数。' };
    },
    sub(r, lv) {
      const max = lv === 3 ? 10 : 5, a = int(r, 2, max), b = int(r, 1, a);
      return { mode: 'choice', say: `${a} 减 ${b}，还剩几？`, show: { kind: 'expr', a, b, op: '−', pics: lv < 3 },
        options: numbers(r, a - b, 0, 10), answer: a - b, hint: '先看一共有几个，再拿走，数剩下的。' };
    },
    maketen(r, lv) {
      const a = lv === 1 ? int(r, 6, 9) : int(r, 1, 9);
      return { mode: 'choice', say: `${a} 加几等于 10？`, show: { kind: 'ten', a, b: 0, ask: true, bare: lv === 3 },
        options: numbers(r, 10 - a, 1, 9), answer: 10 - a, hint: '数一数十格阵里还空着几格。' };
    },

    teen(r, lv) {
      const n = int(r, 11, lv === 1 ? 15 : 20);
      return { mode: 'choice', say: `哪个是 ${n}？`, secret: '看小棒，听一听，找出这个数', show: { kind: 'rods', n },
        options: numbers(r, n, 10, 20), answer: n, hint: '一捆是 10，再接着数散的。' };
    },
    tensones(r, lv) {
      const n = int(r, 11, lv === 1 ? 15 : 19);
      return { mode: 'choice', say: `${n} 是 1 个十和几个一？`, show: { kind: lv === 3 ? 'num' : 'rods', n },
        options: numbers(r, n - 10, 0, 9), answer: n - 10, hint: '一捆是 1 个十，数一数散的有几根。' };
    },
    teengap(r, lv) { return gap(r, lv === 1 ? 6 : 10, 20, lv); },
    tenplus(r, lv) {
      const b = int(r, 1, 9), back = lv > 1 && r() < 0.5;
      return back
        ? { mode: 'choice', say: `${10 + b} 减 ${b}，还剩几？`, show: { kind: 'expr', a: 10 + b, b, op: '−' }, options: numbers(r, 10, 0, 20), answer: 10, hint: `${10 + b} 是 10 和 ${b}，拿走 ${b}。` }
        : { mode: 'choice', say: `10 加 ${b} 是几？`, show: { kind: 'ten', a: 10, b }, options: numbers(r, 10 + b, 10, 20), answer: 10 + b, hint: '一板满了是 10，再接着数。' };
    },

    bridge(r, lv) {
      const a = lv === 1 ? 9 : int(r, 7, 9), b = int(r, 11 - a, 9);
      return { mode: 'choice', say: `${a} 加 ${b} 是几？`, show: { kind: 'ten', a, b, expr: true, bare: lv === 3 },
        options: numbers(r, a + b, 10, 18), answer: a + b,
        hint: `${a} 差 ${10 - a} 个满 10。从 ${b} 里拿 ${10 - a} 个过去，变成 10 加 ${b - (10 - a)}。` };
    },
    doubles(r, lv) {
      const a = int(r, lv === 1 ? 2 : 5, lv === 1 ? 6 : 9), b = lv === 3 && a < 9 ? a + 1 : a;
      return { mode: 'choice', say: `${a} 加 ${b} 是几？`, show: { kind: 'expr', a, b, op: '+' },
        options: numbers(r, a + b, 2, 20), answer: a + b, hint: a === b ? '两个一样的数，用积木摆两排。' : `先想 ${a} 加 ${a}，再多 1。` };
    },
    subteen(r, lv) {
      const a = int(r, 11, 18), ones = a - 10, b = lv === 1 ? int(r, 1, ones) : int(r, Math.min(ones + 1, 9), 9);
      return { mode: 'choice', say: `${a} 减 ${b}，还剩几？`, show: { kind: 'expr', a, b, op: '−' },
        options: numbers(r, a - b, 0, 18), answer: a - b,
        hint: b > ones ? `先减 ${ones} 到 10，再减 ${b - ones}。` : `10 不用动，只看 ${ones} 减 ${b}。` };
    },

    shape(r, lv) {
      const key = pick(r, Object.keys(SHAPES));
      return { mode: 'choice', say: `哪个是${SHAPES[key]}？`, show: { kind: 'none' },
        options: shuffle(r, Object.keys(SHAPES)).map(v => ({ v, as: 'shape', turn: lv === 1 ? 0 : int(r, 0, 11) * 15 })),
        answer: key, hint: { circle: '圆形没有角，会滚。', triangle: '三角形有 3 条边。', square: '正方形的 4 条边一样长。', rect: '长方形对着的两条边一样长，有长有短。' }[key] };
    },
    sides(r) {
      const key = pick(r, ['triangle', 'square', 'rect']), n = key === 'triangle' ? 3 : 4;
      return { mode: 'choice', say: `${SHAPES[key]}有几条边？`, show: { kind: 'shape', shape: key, turn: int(r, 0, 11) * 15 },
        options: numbers(r, n, 2, 6), answer: n, hint: '用手指沿着每一条边走一遍。' };
    },
    place(r, lv) {
      const all = ['上面', '下面', '里面', '左边', '右边'], where = pick(r, lv === 1 ? all.slice(0, 3) : all);
      const rest = shuffle(r, (lv === 1 ? all.slice(0, 3) : all).filter(x => x !== where)).slice(0, 2);
      return { mode: 'choice', say: '球在盒子的哪里？', show: { kind: 'place', where },
        options: shuffle(r, [where, ...rest]).map(v => ({ v, as: 'text' })), answer: where, hint: '拿一个球和盒子，照着摆一摆。' };
    },

    pattern(r, lv) {
      const c = shuffle(r, [0, 1, 2, 3]);
      const unit = lv === 1 ? [c[0], c[1]] : lv === 2 ? pick(r, [[c[0], c[0], c[1]], [c[0], c[1], c[1]]]) : [c[0], c[1], c[2]];
      const len = unit.length * 2 + int(r, 0, unit.length - 1), seq = Array.from({ length: len }, (_, i) => unit[i % unit.length]);
      const ans = unit[len % unit.length];
      return { mode: 'choice', say: '下一个应该是哪个？', show: { kind: 'pattern', seq },
        options: shuffle(r, [ans, ...c.filter(x => x !== ans).slice(0, 2)]).map(v => ({ v, as: 'bead' })), answer: ans,
        hint: '从头念一遍，找出不断重复的一小段。' };
    },
    odd(r, lv) {
      const main = pick(r, Object.keys(SHAPES)), odd = pick(r, Object.keys(SHAPES).filter(x => x !== main));
      const n = lv === 1 ? 3 : 4, at = int(r, 0, n - 1);
      return { mode: 'choice', say: '哪一个和别的不一样？', show: { kind: 'none' },
        options: Array.from({ length: n }, (_, i) => ({ v: i === at ? 'odd' : 'same' + i, as: 'shape', shape: i === at ? odd : main, turn: lv === 3 && main !== 'circle' ? i * 30 : 0 })),
        answer: 'odd', hint: '看一看边和角。' };
    },
    longest(r, lv) {
      const base = int(r, 3, 5), gapSize = lv === 3 ? 1 : 2, list = shuffle(r, [base, base + gapSize, base + 2 * gapSize]), short = lv > 1 && r() < 0.5;
      return { mode: 'choice', say: `哪支铅笔最${short ? '短' : '长'}？`, show: { kind: 'none' },
        options: list.map(v => ({ v, as: 'pencil' })), answer: short ? Math.min(...list) : Math.max(...list), hint: '左边已经对齐，看右边谁伸得远。' };
    },

    clock(r, lv) {
      const h = int(r, 1, 12), half = lv === 1 ? false : lv === 2 ? r() < 0.5 : true, next = h % 12 + 1, prev = (h + 10) % 12 + 1;
      const wrong = half ? [[next, true], [h, false]] : [[next, false], [prev, false]];
      return { mode: 'choice', say: '钟上是几点？', show: { kind: 'clock', h, half },
        options: shuffle(r, [[h, half], ...wrong]).map(([x, y]) => ({ v: timeText(x, y), as: 'text' })), answer: timeText(h, half),
        hint: half ? '长针指 6 是半点。短针刚走过几，就是几点半。' : '长针指 12 是整点。短针指着几，就是几点。' };
    },
    coins(r, lv) {
      const kinds = lv === 1 ? [1, 5] : [1, 5, 10], list = [];
      if (lv > 1) list.push(pick(r, kinds.slice(1)));
      if (lv === 1 && r() < 0.6) list.push(5);
      for (let i = int(r, 1, 4); i > 0; i--) list.push(1);
      if (lv === 3 && r() < 0.5) list.push(5);
      list.sort((a, b) => b - a);
      const sum = list.reduce((a, b) => a + b, 0);
      return { mode: 'choice', say: '一共有几元？', show: { kind: 'coins', list }, options: numbers(r, sum, 1, 25, 'yuan'), answer: sum,
        hint: '先看最大的，再一元一元接着数。' };
    },
    change(r, lv) {
      const pay = lv === 1 ? 5 : 10, cost = int(r, 1, pay - 1);
      return { mode: 'choice', say: `东西 ${cost} 元，付了 ${pay} 元，找回几元？`, show: { kind: 'shop', cost, pay },
        options: numbers(r, pay - cost, 0, 10, 'yuan'), answer: pay - cost, hint: `从 ${cost} 接着数到 ${pay}，数了几下？` };
    },

    ruler(r, lv) {
      const n = int(r, 2, [6, 8, 10][lv - 1]);
      return { mode: 'choice', say: '铅笔长几厘米？', show: { kind: 'ruler', n }, options: numbers(r, n, 1, 11, 'cm'), answer: n,
        hint: '一头对着 0，看另一头对着几。' };
    },
    story(r, lv, k) {
      const max = [6, 10, 15][lv - 1], type = pick(r, lv === 1 ? ['join', 'away'] : ['join', 'away', 'diff', 'need']);
      const total = int(r, 4, max), a = int(r, 1, total - 1), b = total - a, hero = k.id === 'dd' ? '机器人' : '小兔子';
      const q = {
        join: [`${hero}有 ${a} 颗星星，又找到 ${b} 颗，现在有几颗？`, total, '变多了，把两部分合起来。'],
        away: [`${hero}有 ${total} 颗糖，送给朋友 ${a} 颗，还剩几颗？`, b, '变少了，从一共的里面拿走。'],
        diff: [`${hero}有 ${total} 个气球，你有 ${a} 个，${hero}比你多几个？`, b, '一个对一个，数一数多出来的。'],
        need: [`${hero}要搭 ${total} 块积木，已经搭了 ${a} 块，还差几块？`, b, `从 ${a} 接着数到 ${total}。`],
      }[type];
      return { mode: 'choice', say: q[0], show: { kind: 'story', type, a, b, total }, options: numbers(r, q[1], 0, 20), answer: q[1], hint: q[2] };
    },
    groups(r, lv) {
      const g = int(r, 2, lv === 1 ? 3 : 4), each = lv === 3 ? pick(r, [2, 3, 5]) : 2;
      return { mode: 'choice', say: `有 ${g} 个盘子，每盘 ${each} 块饼干，一共几块？`, show: { kind: 'plates', g, each },
        options: numbers(r, g * each, 1, 24), answer: g * each, hint: `${each} 个 ${each} 个地数。` };
    },

    hundred(r, lv) {
      const n = lv === 1 ? int(r, 2, 9) * 10 : int(r, 2, 9) * 10 + int(r, 1, 9), t = Math.floor(n / 10), o = n % 10;
      const wrong = [...new Set([o * 10 + t, n + 10, n - 10, n + 1])].filter(v => v !== n && v >= 10 && v < 100);
      return { mode: 'choice', say: '这些小棒一共几根？', show: { kind: 'rods', n },
        options: shuffle(r, [n, ...wrong.slice(0, 2)]).map(v => ({ v, as: 'num' })), answer: n, hint: '先十个十个数整捆，再接着数散的。' };
    },
    next(r, lv) {
      const t = int(r, 2, 9) * 10, n = lv === 1 ? t + int(r, 1, 7) : lv === 2 ? t + int(r, 5, 9) : t + 9, back = lv > 1 && n % 10 !== 9 && r() < 0.4;
      const ans = back ? n - 1 : n + 1;
      return { mode: 'choice', say: `${n} 的${back ? '前' : '后'}面一个数是几？`, show: { kind: 'num', n },
        options: numbers(r, ans, 10, 101), answer: ans, hint: n % 10 === 9 && !back ? '九后面要换一个新的整十。' : '从前面的数接着念一念。' };
    },
    compare100(r, lv) {
      let t, o; do { t = int(r, 1, 9); o = int(r, 1, 9); } while (t === o);
      const a = t * 10 + o; let b = lv === 3 ? o * 10 + t : lv === 2 ? t * 10 + (o % 9) + 1 : int(r, 11, 99);
      if (a === b) b = a + 1;
      return { mode: 'choice', say: '哪个数大？', show: { kind: 'none' }, options: [a, b].map(v => ({ v, as: 'num' })), answer: Math.max(a, b),
        hint: '先比有几个十。一样多，再比几个一。' };
    },
  };

  function gap(r, min, max, lv) {
    const len = lv === 1 ? 4 : 5, start = int(r, min, max - len + 1), at = lv === 1 ? int(r, 1, len - 2) : int(r, 0, len - 1);
    const seq = Array.from({ length: len }, (_, i) => (i === at ? null : start + i));
    return { mode: 'choice', say: '少了哪个数字？', show: { kind: 'seq', seq }, options: numbers(r, start + at, Math.max(1, min - 1), max + 1),
      answer: start + at, hint: '从第一个数字开始，一个一个往后念。' };
  }

  const NAMES = {
    count: '点数', give: '按数取物', hear: '听数认字', match: '看物选数字', quantity: '数字配数量', flash: '一眼识数', flashten: '十格阵识数',
    more: '比多少', bigger: '比数字', order: '从小到大', missing: '找缺的数', split: '分与合', add: '加法', sub: '减法', maketen: '凑成 10',
    teen: '认 11–20', tensones: '几个十几个一', teengap: '20 以内数序', tenplus: '10 加几', bridge: '凑十加法', doubles: '双胞胎数', subteen: '十几减几',
    shape: '认图形', sides: '数边', place: '方位', pattern: '接规律', odd: '找不同', longest: '比长短', clock: '看钟', coins: '数钱', change: '找零',
    ruler: '用尺量', story: '小故事', groups: '一份一份数', hundred: '几十几', next: '前后的数', compare100: '比两位数',
  };
  const BY_STAGE = {
    1: ['count', 'give'], 2: ['hear', 'match', 'quantity'], 3: ['flash', 'flashten'], 4: ['more', 'bigger', 'order', 'missing'],
    5: ['split', 'add', 'sub', 'maketen'], 6: ['teen', 'tensones', 'teengap', 'tenplus'], 7: ['bridge', 'doubles', 'subteen'],
    8: ['shape', 'sides', 'place'], 9: ['pattern', 'odd', 'longest'], 10: ['clock', 'coins', 'change'], 11: ['ruler', 'story', 'groups'],
    12: ['hundred', 'next', 'compare100'],
  };

  function makeSkill(skill, level, kid, r) {
    const q = S[skill](r, Math.max(1, Math.min(3, level)), kid);
    q.skill = skill;
    q.key = skill + JSON.stringify([q.say, q.show]);
    return q;
  }
  const make = (stage, level, kid, r) => makeSkill(pick(r, BY_STAGE[stage]), level, kid, r);

  // 难度：最近 3 题都一次答对就升一级；最近 3 题有 2 题没一次答对就降一级。
  function nextLevel(level, recent) {
    const last = recent.slice(-3);
    if (last.length < 3) return level;
    const right = last.filter(Boolean).length;
    if (right === 3) return Math.min(3, level + 1);
    return right <= 1 ? Math.max(1, level - 1) : level;
  }

  const api = { rng, int, pick, shuffle, make, makeSkill, nextLevel, BY_STAGE, NAMES, SHAPES, timeText };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.MathQuestions = api;
})(typeof window !== 'undefined' ? window : globalThis);
