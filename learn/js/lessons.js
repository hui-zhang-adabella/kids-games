// 数学以外各科的出题器，和 questions.js 用同一种题目格式，纯函数，方便测试。
// 题目多两个字段：speak 是按顺序播放的声音，item 是要记进复习本的知识点。
//   speak 的每一段：{ syl 真人音节 } | { word 真人词语 } | { t 文字, lang 'zh'|'en'|'no' }
(function (root) {
  'use strict';
  const node = typeof module !== 'undefined' && module.exports;
  const C = node ? require('./content.js') : root.Content;
  const Q = node ? require('./questions.js') : root.MathQuestions;
  const G = node ? require('./go.js') : root.Go;
  const X = node ? require('./xiangqi.js') : root.Xiangqi;
  const { int, pick, shuffle } = Q;
  const zh = t => ({ t, lang: 'zh' });
  // 从 pool 里挑 n 个和答案不同、彼此也不同的干扰项
  function others(r, pool, ans, n, key = x => x) {
    const seen = new Set([key(ans)]), out = [];
    for (const x of shuffle(r, pool)) if (!seen.has(key(x))) { seen.add(key(x)); out.push(x); if (out.length === n) break; }
    return out;
  }
  const choice = q => ({ mode: 'choice', show: { kind: 'none' }, ...q });

  // ---- 知识点：每关有哪些要学的条目 ----
  function items(subject, L) {
    if (subject === 'pinyin') return L.items ? L.items.map(k => ({ id: 'py:' + k, type: 'letter', k })) : L.tones ? L.tones.map(k => ({ id: 'tone:' + k, type: 'tone', k })) : L.blends.map(b => ({ id: 'blend:' + b[2], type: 'blend', b }));
    if (subject === 'hanzi') return L.chars.map(c => ({ id: 'hz:' + c[0], type: 'hanzi', c }));
    if (subject === 'en' || subject === 'no') return L.items.map(w => ({ id: subject + ':' + w[1], type: 'word', lang: subject, w }));
    return [];
  }
  const wordOf = it => it.w[it.lang === 'en' ? 1 : 2];

  // 新知识点先看学习卡，再做题
  const hasCard = it => it.type !== 'tone' || it.k === 'ma';

  const LOOK = { b: 'dpq', d: 'bpq', p: 'bdq', q: 'pbdg', 'ü': 'u', u: 'ü', an: ['ang'], ang: ['an'], en: ['eng'], eng: ['en'], in: ['ing'], ing: ['in'], ui: ['iu'], iu: ['ui'], ei: ['ie'], ie: ['ei'] };
  const isInitial = k => /^([bpmfdtnlgkhjqxrzcsyw]|zh|ch|sh)$/.test(k);

  const T = {
    letter(r, lv, it, pool) {
      const [syl, ch, py, pic] = C.PY[it.k], peers = pool.filter(x => x.type === 'letter').map(x => x.k);
      const alike = [...(LOOK[it.k] || [])].filter(k => peers.includes(k));
      const wrong = lv > 1 && alike.length ? [...new Set([...alike.slice(0, 1), ...others(r, peers, it.k, 3)])].slice(0, 2) : others(r, peers, it.k, lv === 1 ? 1 : lv === 2 ? 2 : 3);
      const options = shuffle(r, [it.k, ...wrong]).map(v => ({ v, as: 'py' }));
      if (lv > 1 && r() < 0.4) return choice({ skill: 'pyword', say: isInitial(it.k) ? `“${ch}”的开头是哪个？` : `“${ch}”里面有哪个韵母？`, speak: [{ syl: C.toKey(py), t: ch }, zh(isInitial(it.k) ? '它的开头是哪个？' : '里面有哪个韵母？')],
        show: { kind: 'pic', pic, hide: true }, options, answer: it.k, hint: `“${ch}”的拼音是 ${py}。`, hintSpeak: [{ syl, t: ch }, { syl: C.toKey(py), t: ch }] });
      return choice({ skill: 'pyhear', say: '听一听，是哪个？', speak: [zh('听一听，是哪个？'), { syl, t: ch }], show: { kind: 'ear' }, options, answer: it.k, hint: `想一想“${ch}”，${py}。`, hintSpeak: [{ syl, t: ch }, { syl: C.toKey(py), t: ch }] });
    },
    tone(r, lv, it) {
      const t = int(r, 1, 4), set = lv === 1 ? shuffle(r, [t, ...others(r, [1, 2, 3, 4], t, 1)]).sort() : [1, 2, 3, 4], syl = it.k + t;
      return choice({ skill: 'tone', say: '听一听，是第几声？', speak: [zh('听一听，是第几声？'), { syl }, { syl }], show: { kind: 'ear' }, options: set.map(v => ({ v, as: 'tone', syl: it.k })), answer: t,
        hint: ['', '一声平，声音一直高高的。', '二声扬，声音往上走。', '三声拐弯，先下去再上来。', '四声降，声音往下掉。'][t], hintSpeak: [{ syl }] });
    },
    blend(r, lv, it, pool) {
      const b = it.b, all = pool.filter(x => x.type === 'blend').map(x => x.b), n = lv === 1 ? 1 : 2, kind = r();
      const hintSpeak = [{ syl: C.PY[b[0]][0] }, { syl: b[3], t: b[4] }], hint = `${b[0]} 和 ${b[1]}，合起来是 ${b[2]}，${b[4]}。`;
      if (kind < 0.4) return choice({ skill: 'blendpic', say: '拼一拼，是哪张图？', show: { kind: 'blend', a: b[0], b: b[1], syl: C.PY[b[0]][0] }, options: shuffle(r, [b, ...others(r, all, b, n, x => x[5])]).map(x => ({ v: x[2], as: 'pic', pic: x[5] })), answer: b[2], hint, hintSpeak });
      const close = lv === 3 ? [1, 2, 3, 4].map(t => C.mark(b[2].normalize('NFD').replace(/[\u0300\u0301\u0304\u030c]/g, '').normalize('NFC'), t)) : all.map(x => x[2]);
      const options = shuffle(r, [b[2], ...others(r, close, b[2], n)]).map(v => ({ v, as: 'py' }));
      return choice({ skill: 'blendhear', say: kind < 0.7 ? '听一听，是哪个？' : `“${b[4]}”的拼音是哪个？`, speak: [zh('是哪个拼音？'), { syl: b[3], t: b[4] }], show: kind < 0.7 ? { kind: 'ear' } : { kind: 'pic', pic: b[5] }, options, answer: b[2], hint, hintSpeak });
    },
    hanzi(r, lv, it, pool) {
      const c = it.c, syl = { syl: C.toKey(c[1]), t: c[0] }, all = pool.filter(x => x.type === 'hanzi').map(x => x.c), n = lv === 1 ? 1 : lv === 2 ? 2 : 3, k = r();
      const opts = shuffle(r, [c, ...others(r, all, c, n, x => x[0])]).map(x => ({ v: x[0], as: 'hz' })), words = c[3].split(' '), hintSpeak = [syl, ...words.map(w => ({ word: w }))], hint = `${c[0]}，${words.join('、')}。`;
      if (c[2] && k < 0.3) return choice({ skill: 'hzpic', say: '这个字是哪张图？', show: { kind: 'hz', c: c[0] }, options: shuffle(r, [c, ...others(r, all.filter(x => x[2]), c, n, x => x[2])]).map(x => ({ v: x[0], as: 'pic', pic: x[2] })), answer: c[0], hint, hintSpeak });
      if (lv > 1 && k > 0.75) { // 缺字填空：干扰字放进去不能也是我们教过的词
        const w = pick(r, words), known = new Set(all.flatMap(x => x[3].split(' ')));
        const bad = others(r, all.filter(x => !known.has(w.replaceAll(c[0], x[0]))), c, n, x => x[0]);
        if (bad.length) return choice({ skill: 'hzword', say: '少了哪个字？', speak: [zh('少了哪个字？'), { word: w }], show: { kind: 'gapword', w, c: c[0] }, options: shuffle(r, [c, ...bad]).map(x => ({ v: x[0], as: 'hz' })), answer: c[0], hint, hintSpeak });
      }
      return choice({ skill: 'hzhear', say: '听一听，找出这个字。', speak: [zh('找一找，哪个是'), syl, { word: words[0] }, zh('的'), syl], show: c[2] && lv === 1 ? { kind: 'pic', pic: c[2] } : { kind: 'ear' }, options: opts, answer: c[0], hint, hintSpeak });
    },
    word(r, lv, it, pool) {
      const w = it.w, say = { t: wordOf(it), lang: it.lang }, all = pool.filter(x => x.type === 'word'), n = lv === 1 ? 1 : lv === 2 ? 2 : 3;
      const opts = shuffle(r, [it, ...others(r, all, it, n, x => x.w[0])]), hint = `${wordOf(it)}：${w[3]}`, hintSpeak = [say, zh(w[3])];
      if (lv > 1 && r() < 0.35) return choice({ skill: 'wordsay', pickSound: true, say: '点一点，听哪个说得对。', show: { kind: 'pic', pic: w[0], cap: w[3] }, options: opts.map(x => ({ v: x.w[1], as: 'word', text: wordOf(x), lang: it.lang })), answer: w[1], hint, hintSpeak });
      return choice({ skill: 'wordhear', say: '听一听，是哪张图？', speak: [say, say], show: { kind: 'ear', text: wordOf(it) }, options: opts.map(x => ({ v: x.w[1], as: 'pic', pic: x.w[0] })), answer: w[1], hint, hintSpeak });
    },
  };

  // ---- 逻辑 ----
  const fam = s => (s.includes('|') ? s.split('|') : [...s]);
  const FAM = Object.entries(C.FAMILIES).map(([name, s]) => [name, fam(s)]);
  const LG = {
    odd(r, lv) {
      const [a, b] = shuffle(r, FAM.filter(f => lv === 3 || !['吃的'].includes(f[0]))), [main, odd] = (a[0] === '水果' && b[0] === '吃的') || (b[0] === '水果' && a[0] === '吃的') ? [a, FAM.find(f => f[0] === '车和船')] : [a, b];
      const x = pick(r, odd[1]), list = shuffle(r, [x, ...shuffle(r, main[1]).slice(0, lv + 1)]);
      return choice({ skill: 'odd', say: '谁和别人不是一家？', options: list.map(p => ({ v: p, as: 'pic', pic: p })), answer: x, hint: `其他的都是${main[0]}。`, tell: '说一说，为什么是它？' });
    },
    pattern(r, lv) {
      const p = shuffle(r, pick(r, FAM)[1]), unit = lv === 1 ? [0, 1] : lv === 2 ? pick(r, [[0, 1, 2], [0, 0, 1], [0, 1, 1]]) : pick(r, [[0, 1, 1, 2], [0, 0, 1, 1], [0, 1, 0, 2]]);
      const len = unit.length * 2 + int(r, 0, unit.length - 1), seq = Array.from({ length: len }, (_, i) => p[unit[i % unit.length]]), ans = p[unit[len % unit.length]];
      return choice({ skill: 'pattern', say: '排队啦！下一个是谁？', show: { kind: 'picseq', seq }, options: shuffle(r, [ans, ...others(r, p.slice(0, 4), ans, 2)]).map(v => ({ v, as: 'pic', pic: v })), answer: ans, hint: '从头念一遍，找出一直重复的那一小段。' });
    },
    shadow(r, lv) {
      const pool = lv === 1 ? [...'🐘🌲⛵🚲🍌🎸'] : lv === 2 ? [...'🐰🐻🐱🐸🐵🦊🐔'] : [...'🦌🐎🐄🐕🐈🐑🐖🐅'], x = pick(r, pool);
      return choice({ skill: 'shadow', say: '这是谁的影子？', show: { kind: 'shadow', pic: x }, options: shuffle(r, [x, ...others(r, pool, x, lv + 1)]).map(v => ({ v, as: 'pic', pic: v })), answer: x, hint: '看一看耳朵、尾巴和外面的边。' });
    },
    balance(r, lv) {
      const p = shuffle(r, ['📕', '📗', '📘', '📙']).slice(0, lv === 1 ? 2 : lv === 2 ? 3 : 4), light = lv > 1 && r() < 0.5; // p 从重到轻
      const pairs = p.slice(1).map((x, i) => [p[i], x]);
      return choice({ skill: 'balance', say: `看看跷跷板，哪本书最${light ? '轻' : '重'}？`, show: { kind: 'balance', pairs: shuffle(r, pairs).map(a => (r() < 0.5 ? { l: a[0], r: a[1], down: 'l' } : { l: a[1], r: a[0], down: 'r' })) },
        options: shuffle(r, p).map(v => ({ v, as: 'pic', pic: v })), answer: light ? p[p.length - 1] : p[0], hint: '重的那边会沉下去。', tell: '说一说，你是怎么想出来的？' });
    },
    memory(r, lv, known) {
      const n = [3, 4, 6][lv - 1], k = (known || []).filter(c => c[2]), useHz = k.length >= n;
      const cards = useHz ? shuffle(r, k).slice(0, n).flatMap(c => [{ v: c[0], as: 'hz' }, { v: c[0], as: 'pic', pic: c[2] }]) : shuffle(r, FAM.flatMap(f => f[1])).slice(0, n).flatMap(p => [{ v: p, as: 'pic', pic: p }, { v: p, as: 'pic', pic: p }]);
      return { skill: 'memory', mode: 'memory', say: useHz ? '翻一翻，把字和图配成一对。' : '翻一翻，找出一样的两张。', show: { kind: 'none' }, options: shuffle(r, cards), answer: n, hint: '记住每张牌在哪里。' };
    },
    robot(r, lv) {
      const n = [3, 4, 5][lv - 1], want = [3, 4, 6][lv - 1];
      for (;;) {
        const cell = shuffle(r, Array.from({ length: n * n }, (_, i) => i)), rocks = cell.slice(2, 2 + [1, 4, 8][lv - 1]), path = route(n, cell[0], cell[1], rocks);
        if (path && path.length >= want - (lv === 1 ? 1 : 0) && path.length <= want + 2) return { skill: 'robot', mode: 'robot', say: '点箭头，教小机器人走到星星那里，再按开始。', show: { kind: 'none' }, n, from: cell[0], to: cell[1], rocks, options: [], answer: path, max: path.length + 3, hint: '用手指先走一遍，再按箭头。' };
      }
    },
    sudoku(r, lv) {
      const p = shuffle(r, FAM[0][1]).slice(0, 4), base = [0, 1, 2, 3, 2, 3, 0, 1, 1, 0, 3, 2, 3, 2, 1, 0], map = shuffle(r, [0, 1, 2, 3]);
      const full = (r() < 0.5 ? base : base.map((_, i) => base[(i % 4) * 4 + (i / 4 | 0)])).map(x => map[x]), grid = full.slice(), holes = [3, 5, 7][lv - 1];
      let made = 0;
      for (const i of shuffle(r, full.map((_, i) => i))) { if (made === holes) break; const keep = grid[i]; grid[i] = -1; if (solve(grid.slice()) === 1) made++; else grid[i] = keep; }
      return { skill: 'sudoku', mode: 'sudoku', say: '每一行、每一列、每个大格子里，四种水果都只能有一个。', show: { kind: 'none' }, pics: p, grid, options: [], answer: full, hint: '先找只差一个的那一行。' };
    },
  };
  const STEP = { U: n => -n, D: n => n, L: () => -1, R: () => 1 };
  function walk(n, at, d) { if ((d === 'L' && at % n === 0) || (d === 'R' && at % n === n - 1)) return -1; const t = at + STEP[d](n); return t < 0 || t >= n * n ? -1 : t; }
  function route(n, from, to, rocks) { // 最短路
    const q = [[from, []]], seen = new Set([from]);
    while (q.length) { const [at, p] = q.shift(); if (at === to) return p; for (const d of 'UDLR') { const t = walk(n, at, d); if (t >= 0 && !seen.has(t) && !rocks.includes(t)) { seen.add(t); q.push([t, [...p, d]]); } } }
    return null;
  }
  function fits(g, i, v) { for (let j = 0; j < 16; j++) if (j !== i && g[j] === v && ((j >> 2) === (i >> 2) || j % 4 === i % 4 || ((j >> 3) === (i >> 3) && (j % 4 >> 1) === (i % 4 >> 1)))) return false; return true; }
  function solve(g) { const i = g.indexOf(-1); if (i < 0) return 1; let n = 0; for (let v = 0; v < 4 && n < 2; v++) if (fits(g, i, v)) { g[i] = v; n += solve(g); g[i] = -1; } return n; }

  // ---- 围棋与象棋的题 ----
  const GOQ = {
    lib(r, lv) { const p = G.libPuzzle(r, lv), w = [1, 2, 3, 4, 5, 6, 7, 8].filter(v => v !== p.answer && Math.abs(v - p.answer) < 3); return choice({ skill: 'lib', say: '黑棋旁边有几个空的交叉点？这就是它的气。', show: { kind: 'go', size: p.size, b: p.b }, libs: p.libs, options: shuffle(r, [p.answer, ...shuffle(r, w).slice(0, 2)]).map(v => ({ v, as: 'num' })), answer: p.answer, hint: '沿着线，看上下左右，空的点才算一口气。' }); },
    capture(r, lv) { const p = G.capturePuzzle(r, lv); return { skill: 'capture', mode: 'gotap', say: '白棋只剩一口气了，点一下，吃掉它！', show: { kind: 'none' }, options: [], ...p, hint: '白棋旁边还有一个空的点，就下在那里。' }; },
    save(r, lv) { const p = G.savePuzzle(r, lv); return { skill: 'save', mode: 'gotap', say: '黑棋只剩一口气，快往外长一步！', show: { kind: 'none' }, options: [], ...p, hint: '从黑棋旁边空的点走出去，气就变多了。' }; },
  };
  const PIECES = [['车', 'K', '横着竖着，走多远都行。', 'R'], ['马', '', '马走日字。', 'N'], ['炮', '', '走路像车，吃子要隔一个棋子跳过去。', 'C'], ['相', '', '走田字，不能过河。', 'B'], ['仕', '', '在九宫里走斜线。', 'A'], ['帅', '', '在九宫里一步一步走。', 'K'], ['兵', '', '一次走一步，过了河可以往旁边走。', 'P'], ['将', '', '黑棋的将，和红棋的帅一样。', 'k'], ['象', '', '黑棋的象，和红棋的相一样。', 'b'], ['士', '', '黑棋的士，和红棋的仕一样。', 'a'], ['卒', '', '黑棋的卒，和红棋的兵一样。', 'p']];
  const SPOTS = { B: [47, 51, 63, 67, 71, 83, 87], A: [66, 68, 76, 84, 86], K: [66, 67, 68, 75, 76, 77, 84, 85, 86] };
  const XQQ = {
    names(r, lv) { const x = pick(r, lv === 1 ? PIECES.slice(0, 7) : PIECES), pool = lv === 1 ? PIECES.slice(0, 7) : PIECES; const same = { 相: '象', 象: '相', 仕: '士', 士: '仕' };
      return choice({ skill: 'xqname', say: `哪个是${x[0]}？`, options: shuffle(r, [x, ...others(r, pool.filter(y => y[0] !== same[x[0]]), x, lv === 1 ? 2 : 3, y => y[0])]).map(y => ({ v: y[0], as: 'piece', p: y[3] })), answer: x[0], hint: x[2] }); },
    star(r, lv, L) {
      const u = pick(r, [...L.pieces]), b = Array(90).fill(''), start = SPOTS[u] ? pick(r, SPOTS[u]) : u === 'P' ? int(r, 5, 6) * 9 + int(r, 1, 7) : int(r, 10, 79), stars = [];
      let at = start;
      for (let k = 0; k < lv; k++) for (let d = 0, want = u === 'R' || u === 'C' ? 2 : lv === 1 ? 1 : 2; d < want; d++) {
        b[at] = u; const go = X.reach(b, at).filter(t => t !== start && !stars.includes(t)); b[at] = '';
        if (!go.length) break; at = pick(r, go); if (d === want - 1) stars.push(at);
      }
      if (!stars.length || stars.length < Math.min(lv, 2)) return XQQ.star(r, Math.max(1, lv - 1), L);
      const info = PIECES.find(p => p[3] === u);
      return { skill: 'star' + u, mode: 'xqstar', say: `${info[0]}要去吃星星。${info[2]}`, show: { kind: 'none' }, options: [], piece: u, start, stars, answer: stars.length, hint: '圆点就是能走的地方。' };
    },
  };

  // 一关里出一题。it 是指定的知识点，pool 是可以拿来当干扰项的知识点
  function make(subject, L, r, lv, ctx = {}) {
    let q;
    if (subject === 'math') return Q.make(L.stage, lv, ctx.kid || { id: 'jj', unit: '朵', noun: '小花' }, r);
    if (subject === 'logic') q = LG[L.kind](r, lv, ctx.known);
    else if (subject === 'go') q = GOQ[L.kind](r, lv);
    else if (subject === 'xiangqi') q = XQQ[L.kind](r, lv, L);
    else { const pool = ctx.pool || items(subject, L), it = ctx.item || pick(r, pool); q = T[it.type](r, lv, it, pool); q.item = it.id; }
    q.key = q.skill + JSON.stringify([q.item, q.say, q.answer, q.show, q.start, q.from, q.mode === 'memory' ? q.options : 0]);
    return q;
  }
  const api = { items, hasCard, make, walk, route, solve, fits, wordOf, PIECES };
  if (node) module.exports = api; else root.Lessons = api;
})(typeof window !== 'undefined' ? window : globalThis);
