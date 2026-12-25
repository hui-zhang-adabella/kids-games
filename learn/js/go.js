// 围棋吃子棋引擎：气、提子、打劫、对手。棋盘是 size*size 数组：0 空，1 黑，2 白。
(function (root) {
  'use strict';
  const NB = {};
  function near(size) {
    if (NB[size]) return NB[size];
    return NB[size] = Array.from({ length: size * size }, (_, i) => { const r = i / size | 0, c = i % size, o = [];
      if (r) o.push(i - size); if (r < size - 1) o.push(i + size); if (c) o.push(i - 1); if (c < size - 1) o.push(i + 1); return o; });
  }
  // 一块棋：连在一起的子和它的气
  function group(b, size, at) {
    const nb = near(size), color = b[at], stones = [at], seen = new Set([at]), libs = new Set();
    for (let k = 0; k < stones.length; k++) for (const n of nb[stones[k]]) if (b[n] === 0) libs.add(n); else if (b[n] === color && !seen.has(n)) { seen.add(n); stones.push(n); }
    return { stones, libs: [...libs] };
  }
  // 落子，返回 { board, captured, ko } 或 null（不能下）
  function play(b, size, at, color, ko) {
    if (b[at] !== 0 || at === ko) return null;
    const n = b.slice(), foe = 3 - color, captured = [];
    n[at] = color;
    for (const x of near(size)[at]) if (n[x] === foe) { const g = group(n, size, x); if (!g.libs.length) for (const s of g.stones) { n[s] = 0; captured.push(s); } }
    const me = group(n, size, at);
    if (!me.libs.length) return null; // 不能自杀
    return { board: n, captured, ko: captured.length === 1 && me.stones.length === 1 && me.libs.length === 1 ? captured[0] : -1 };
  }
  function moves(b, size, color, ko) { const o = []; for (let i = 0; i < b.length; i++) if (b[i] === 0 && play(b, size, i, color, ko)) o.push(i); return o; }

  // 眼：四周都是自己的棋，填了只会伤自己
  function ownEye(b, size, at, color) { return near(size)[at].every(n => b[n] === color); }
  // 走一步的好坏：吃子、救子、不送吃、紧对方的气
  function value(b, size, at, color, ko) {
    const res = play(b, size, at, color, ko);
    if (!res) return -1e9;
    const foe = 3 - color, me = group(res.board, size, at);
    let v = res.captured.length * 100;
    const saved = new Set();
    for (const n of near(size)[at]) {
      if (b[n] === color) { const g = group(b, size, n); if (g.libs.length === 1 && me.libs.length > 1 && !saved.has(g.stones[0])) { g.stones.forEach(s => saved.add(s)); v += 60 * g.stones.length; } }
      if (res.board[n] === foe) { const l = group(res.board, size, n).libs.length; v += l === 1 ? 25 : l === 2 ? 10 : 3; }
    }
    if (me.libs.length === 1) v -= 80 * me.stones.length; else if (me.libs.length === 2) v -= 6; else v += Math.min(me.libs.length, 5);
    // 走完后自己别处还有被打吃的棋，也要扣分
    const seen = new Set();
    for (let i = 0; i < b.length; i++) if (res.board[i] === color && !seen.has(i)) { const g = group(res.board, size, i); g.stones.forEach(s => seen.add(s)); if (g.libs.length === 1 && !g.stones.includes(at)) v -= 50 * g.stones.length; }
    const r = at / size | 0, c = at % size, edge = Math.min(r, c, size - 1 - r, size - 1 - c);
    v += Math.min(edge, 2) * 2;
    if (ownEye(b, size, at, color) && !res.captured.length) v -= 40;
    return v;
  }
  // level 1 常走错，2 走眼前最好的一步，3 再看对手怎么应
  function best(b, size, color, ko, level, rnd) {
    rnd = rnd || Math.random;
    const list = moves(b, size, color, ko);
    if (!list.length) return -1;
    if (level === 1 && rnd() < 0.5) { const calm = list.filter(m => !play(b, size, m, color, ko).captured.length); return (calm.length ? calm : list)[Math.floor(rnd() * (calm.length || list.length))]; }
    let top = -1e9, at = list[0];
    for (const m of list) {
      let v = value(b, size, m, color, ko) + rnd() * (level === 1 ? 20 : 3);
      if (level === 3) { const p = play(b, size, m, color, ko); let reply = -1e9; for (const x of moves(p.board, size, 3 - color, p.ko)) reply = Math.max(reply, value(p.board, size, x, 3 - color, p.ko)); if (reply > -1e9) v -= reply * 0.8; }
      if (v > top) { top = v; at = m; }
    }
    return at;
  }

  // ---- 出题 ----
  const int = (r, a, b) => a + Math.floor(r() * (b - a + 1));
  function grow(r, size, len) { // 随机长出一小块连着的棋
    const s = [int(r, 0, size * size - 1)];
    while (s.length < len) { const n = near(size)[s[int(r, 0, s.length - 1)]]; const x = n[int(r, 0, n.length - 1)]; if (!s.includes(x)) s.push(x); }
    return s;
  }
  function libPuzzle(r, lv) {
    for (;;) {
      const size = 5, b = Array(25).fill(0), g = grow(r, size, lv === 1 ? 1 : lv === 2 ? int(r, 1, 2) : int(r, 2, 3));
      g.forEach(s => { b[s] = 1; });
      const around = group(b, size, g[0]).libs, w = int(r, 0, Math.max(0, Math.min(lv, around.length - 1)));
      for (let k = 0; k < w; k++) b[around[int(r, 0, around.length - 1)]] = 2;
      const libs = group(b, size, g[0]).libs;
      if (libs.length < 1 || b.some((x, i) => x && !group(b, size, i).libs.length)) continue;
      return { size, b, at: g[0], answer: libs.length, libs };
    }
  }
  function capturePuzzle(r, lv) { // 白棋只剩一口气，找到那口气
    for (;;) {
      const size = lv === 3 ? 7 : 5, b = Array(size * size).fill(0), g = grow(r, size, lv === 1 ? 1 : int(r, 1, lv + 1));
      g.forEach(s => { b[s] = 2; });
      const around = group(b, size, g[0]).libs, keep = around[int(r, 0, around.length - 1)];
      around.forEach(s => { if (s !== keep) b[s] = 1; });
      if (b.some((x, i) => x === 1 && !group(b, size, i).libs.length)) continue;
      const res = play(b, size, keep, 1, -1);
      if (!res || res.captured.length !== g.length) continue;
      const answers = moves(b, size, 1, -1).filter(m => play(b, size, m, 1, -1).captured.length);
      if (answers.length !== 1) continue;
      return { size, b, answer: keep, target: g };
    }
  }
  function savePuzzle(r, lv) { // 黑棋只剩一口气，往外长
    for (;;) {
      const size = lv === 1 ? 5 : 7, b = Array(size * size).fill(0), g = grow(r, size, int(r, 1, lv));
      g.forEach(s => { b[s] = 1; });
      const around = group(b, size, g[0]).libs, keep = around[int(r, 0, around.length - 1)];
      around.forEach(s => { if (s !== keep) b[s] = 2; });
      if (b.some((x, i) => x === 2 && group(b, size, i).libs.length < 2)) continue; // 不留"反吃"这条路，答案唯一
      const res = play(b, size, keep, 1, -1);
      if (!res || group(res.board, size, keep).libs.length < 3) continue;
      return { size, b, answer: keep, target: g };
    }
  }
  const api = { near, group, play, moves, value, best, libPuzzle, capturePuzzle, savePuzzle };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Go = api;
})(typeof window !== 'undefined' ? window : globalThis);
