// 中国象棋引擎：棋规、吃子合法性、简单的 alpha-beta 对手。纯函数，不碰页面。
// 棋盘是 90 格数组，下标 = 行*9+列，第 0 行是黑方底线。大写是红方，小写是黑方：
// K 将帅  A 士仕  B 象相  N 马  R 车  C 炮  P 兵卒
(function (root) {
  'use strict';
  const START = 'rnbakabnr/9/1c5c1/p1p1p1p1p/9/9/P1P1P1P1P/1C5C1/9/RNBAKABNR';
  const NAMES = { K: '帅', A: '仕', B: '相', N: '马', R: '车', C: '炮', P: '兵', k: '将', a: '士', b: '象', n: '马', r: '车', c: '炮', p: '卒' };
  const parse = fen => { const b = []; for (const c of fen.replaceAll('/', '')) if (c > '0' && c <= '9') for (let i = +c; i--;) b.push(''); else b.push(c); return b; };
  const isRed = p => p !== '' && p < 'a';
  const own = (p, red) => p !== '' && isRed(p) === red;
  const inPalace = (r, c, red) => c >= 3 && c <= 5 && (red ? r >= 7 : r <= 2);
  const DIRS = [[-1, 0], [1, 0], [0, -1], [0, 1]], DIAG = [[-1, -1], [-1, 1], [1, -1], [1, 1]];

  // 一枚棋子按走法能到的格子（不管走后会不会被将军）
  function reach(b, from) {
    const p = b[from], red = isRed(p), r = from / 9 | 0, c = from % 9, out = [];
    const add = (y, x) => { if (y < 0 || y > 9 || x < 0 || x > 8) return; const t = y * 9 + x; if (!own(b[t], red)) out.push(t); };
    switch (p.toUpperCase()) {
      case 'K': for (const [y, x] of DIRS) if (inPalace(r + y, c + x, red)) add(r + y, c + x); break;
      case 'A': for (const [y, x] of DIAG) if (inPalace(r + y, c + x, red)) add(r + y, c + x); break;
      case 'B': for (const [y, x] of DIAG) { const ty = r + 2 * y, tx = c + 2 * x; if (tx < 0 || tx > 8 || (red ? ty < 5 || ty > 9 : ty > 4 || ty < 0)) continue; if (b[(r + y) * 9 + c + x] === '') add(ty, tx); } break;
      case 'N': for (const [y, x] of DIRS) { const ly = r + y, lx = c + x; if (ly < 0 || ly > 9 || lx < 0 || lx > 8 || b[ly * 9 + lx] !== '') continue;
        if (y) { add(r + 2 * y, c - 1); add(r + 2 * y, c + 1); } else { add(r - 1, c + 2 * x); add(r + 1, c + 2 * x); } } break;
      case 'P': { const f = red ? -1 : 1; add(r + f, c); if (red ? r <= 4 : r >= 5) { add(r, c - 1); add(r, c + 1); } break; }
      default: { const cannon = p.toUpperCase() === 'C';
        for (const [y, x] of DIRS) { let ty = r + y, tx = c + x, jumped = false;
          while (ty >= 0 && ty <= 9 && tx >= 0 && tx <= 8) { const t = ty * 9 + tx;
            if (!jumped) { if (b[t] === '') out.push(t); else if (cannon) jumped = true; else { if (!own(b[t], red)) out.push(t); break; } }
            else if (b[t] !== '') { if (!own(b[t], red)) out.push(t); break; }
            ty += y; tx += x; } } }
    }
    return out;
  }
  // red 一方是否正被将军（含两将照面）
  function inCheck(b, red) {
    const k = b.indexOf(red ? 'K' : 'k');
    if (k < 0) return true;
    for (let i = k + (red ? -9 : 9); i >= 0 && i < 90; i += red ? -9 : 9) if (b[i] !== '') { if (b[i] === (red ? 'k' : 'K')) return true; break; }
    for (let i = 0; i < 90; i++) if (own(b[i], !red) && reach(b, i).includes(k)) return true;
    return false;
  }
  function move(b, m) { const n = b.slice(); n[m[1]] = n[m[0]]; n[m[0]] = ''; return n; }
  function movesFrom(b, from) { const red = isRed(b[from]); return reach(b, from).filter(t => !inCheck(move(b, [from, t]), red)); }
  function legal(b, red) { const out = []; for (let i = 0; i < 90; i++) if (own(b[i], red)) for (const t of movesFrom(b, i)) out.push([i, t]); return out; }

  const VAL = { K: 10000, R: 90, C: 45, N: 42, B: 20, A: 20, P: 10 };
  function evaluate(b) { // 正数对红方有利
    let s = 0;
    for (let i = 0; i < 90; i++) { const p = b[i]; if (!p) continue;
      const red = isRed(p), u = p.toUpperCase(), r = i / 9 | 0, c = i % 9, adv = red ? 9 - r : r, mid = 4 - Math.abs(4 - c);
      let v = VAL[u];
      if (u === 'P') v += adv >= 5 ? 8 + mid * 2 : 0; else if (u === 'N') v += mid + Math.min(adv, 6); else if (u === 'R') v += (adv > 0 ? 3 : 0) + mid; else if (u === 'C') v += mid;
      s += red ? v : -v; }
    return s;
  }
  // 搜索里用伪合法走法，吃掉将帅就算赢，速度快很多
  function pseudo(b, red) { const out = []; for (let i = 0; i < 90; i++) if (own(b[i], red)) for (const t of reach(b, i)) out.push([i, t, b[t] ? VAL[b[t].toUpperCase()] * 10 - VAL[b[i].toUpperCase()] : -1e6]); return out.sort((x, y) => y[2] - x[2]); }
  function facing(b) { const k = b.indexOf('k'), K = b.indexOf('K'); if (k < 0 || K < 0 || k % 9 !== K % 9) return false; for (let i = k + 9; i < K; i += 9) if (b[i]) return false; return true; }
  function search(b, red, depth, alpha, beta, box) {
    if (facing(b)) return 9000 + depth; // 对方刚让两将照面，轮到的一方直接赢
    if (depth <= 0 || --box.n < 0) return (red ? 1 : -1) * evaluate(b);
    for (const m of pseudo(b, red)) {
      const cap = b[m[1]];
      if (cap === 'k' || cap === 'K') return 9000 + depth;
      const from = b[m[0]]; b[m[1]] = from; b[m[0]] = '';
      const v = -search(b, !red, depth - 1, -beta, -alpha, box);
      b[m[0]] = from; b[m[1]] = cap;
      if (v > alpha) alpha = v;
      if (alpha >= beta) break;
    }
    return alpha;
  }
  // level 1 常常随便走，2 会吃子和躲子，3 多想一步。avoid 是最近的局面，避免来回重复
  function best(b, red, level, rnd, avoid) {
    rnd = rnd || Math.random;
    const list = legal(b, red);
    if (!list.length) return null;
    if (level === 1 && rnd() < 0.55) return list[Math.floor(rnd() * list.length)];
    const depth = level === 1 ? 1 : level === 2 ? 2 : 3, box = { n: 60000 };
    let top = -1e9, pickd = [];
    for (const m of list) {
      const n = move(b, m);
      let v = -search(n, !red, depth - 1, -1e9, 1e9 , box) + (level === 1 ? rnd() * 30 : rnd() * 2);
      if (avoid && avoid.includes(n.join(','))) v -= 60;
      if (v > top) { top = v; pickd = m; }
    }
    return pickd;
  }
  // 'red' / 'black' 胜，或 null。困毙也算输
  function winner(b, redToMove) { return legal(b, redToMove).length ? null : redToMove ? 'black' : 'red'; }

  const api = { START, NAMES, parse, isRed, reach, inCheck, move, movesFrom, legal, best, winner, evaluate };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Xiangqi = api;
})(typeof window !== 'undefined' ? window : globalThis);
