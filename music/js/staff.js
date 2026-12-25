// 五线谱：五根电线，小鸟停在上面。小鸟的身体就是音符的符头，位置和真正的乐谱完全一样。
(function () {
  const { dia, idx, COLORS } = self.MUSIC, G = 20, INK = '#2b2350';
  const BOT = { t: 30, b: 18 }; // 最下面一根线的位置：高音谱表是 E4，低音谱表是 G2
  const TOP = 62, LOW = TOP + 4 * G, H = 200;
  const y = (m, clef = 't') => LOW - (dia(m) - BOT[clef]) * G / 2;
  const { treble, bass, rest, flag } = self.GLYPH;
  // 字形坐标：高音谱号的圆心在 y=250，低音谱号两个点的中间在 y=645，一格是 250
  const clefSvg = c => c === 'b'
    ? `<path d="${bass}" fill="${INK}" transform="translate(14 ${TOP + G}) scale(.083 -.083) translate(0 -645)"/>`
    : `<path d="${treble}" fill="${INK}" transform="translate(12 ${LOW - G}) scale(.08 -.08) translate(0 -250)"/>`;
  const restSvg = (x, yy) => `<path d="${rest}" fill="${INK}" transform="translate(${x - 13} ${yy}) scale(.075 -.075) translate(0 -500)"/>`;
  // 小鸟（或黑音符）。d 是拍数，stem 是符干终点
  function note(x, yy, m, d, o = {}) {
    const c = COLORS[idx(m)], hollow = d >= 2, down = o.down, col = o.plain ? INK : c;
    const sx = x + (down ? -11.2 : 11.2), end = o.stemTo ?? (down ? yy + 62 : yy - 62);
    let s = d < 4 ? `<path d="M${sx} ${yy + (down ? 3 : -3)}V${end}" stroke="${col}" stroke-width="3" stroke-linecap="round"/>` : '';
    if (o.flag) s += `<path d="${flag}" fill="${col}" transform="translate(${sx} ${end}) scale(.055 ${down ? '.055' : '-.055'}) translate(0 -1009)"/>`;
    if (!o.plain) s += `<path d="M${x + 8} ${yy - 1}l15 -9 -1 9 5 5 -16 3z" fill="${c}" stroke="${INK}" stroke-width="1.6" stroke-linejoin="round"/><path d="M${x - 12} ${yy + 1}l-10 3 9 5z" fill="#ff9a1f" stroke="${INK}" stroke-width="1.6" stroke-linejoin="round"/>`;
    s += `<ellipse cx="${x}" cy="${yy}" rx="13.2" ry="9.4" transform="rotate(-20 ${x} ${yy})" fill="${hollow ? '#fff' : col}" stroke="${o.plain ? INK : hollow ? c : INK}" stroke-width="${hollow ? 4 : o.plain ? 0 : 1.8}"/>`;
    if (!o.plain) s += `<circle cx="${x - 6}" cy="${yy - 1.5}" r="3.2" fill="#fff"/><circle cx="${x - 6.8}" cy="${yy - 1.5}" r="1.8" fill="${INK}"/>` + (hollow ? '' : `<path d="M${x + 1} ${yy - 1}q5 7 9 -1" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".85"/>`);
    if (d === 1.5 || d === 3) s += `<circle cx="${x + 21}" cy="${yy - (o.plain ? 5 : 11)}" r="3" fill="${INK}"/>`;
    return s;
  }
  const ledger = (x, m, clef) => { let s = ''; const p = dia(m) - BOT[clef]; for (let k = -2; k >= p; k -= 2) s += L(x, k); for (let k = 10; k <= p; k += 2) s += L(x, k); return s; };
  const L = (x, k) => `<path d="M${x - 23} ${LOW - k * G / 2}h46" stroke="${INK}" stroke-width="2.6" stroke-linecap="round"/>`;
  const wires = w => [0, 1, 2, 3, 4].map(k => `<path class="wire" data-w="${5 - k}" d="M0 ${TOP + k * G}H${w}" stroke="${INK}" stroke-width="2.2"/>`).join('');

  // items: [{m,d}]，返回 {svg, xs, w}
  function draw(items, o = {}) {
    const clef = o.clef || 't', x0 = o.noclef ? 36 : 104; let x = x0, t = 0, body = '', bars = ''; const xs = [], pos = [];
    items.forEach(n => {
      const d = n.d || 1;
      if (o.bars && t && t % 4 === 0) { bars += `<path d="M${x - 14} ${TOP}V${LOW}" stroke="${INK}" stroke-width="2.6"/>`; x += 14; }
      x += 12; xs.push(x); pos.push({ x, y: y(n.m, clef), t, down: dia(n.m) >= BOT[clef] + 4 }); x += o.gap || (d < 1 ? 40 : d < 2 ? 56 : d < 4 ? 86 : 126); t += d;
    });
    const beam = {};
    items.forEach((n, i) => { const m = items[i + 1]; if (n.d === .5 && m && m.d === .5 && pos[i].t % 1 === 0 && !beam[i]) { const dn = pos[i].down && pos[i + 1].down, e = dn ? Math.max(pos[i].y, pos[i + 1].y) + 58 : Math.min(pos[i].y, pos[i + 1].y) - 58; beam[i] = beam[i + 1] = { e, dn }; const k = dn ? -11.2 : 11.2; bars += `<path d="M${pos[i].x + k} ${e}H${pos[i + 1].x + k}" stroke="${INK}" stroke-width="8"/>`; } });
    items.forEach((n, i) => { const p = pos[i], b = beam[i]; body += `<g class="nt" data-i="${i}" style="transform-origin:${p.x}px ${p.y}px">${ledger(p.x, n.m, clef)}<circle class="halo" cx="${p.x}" cy="${p.y}" r="25"/>${note(p.x, p.y, n.m, n.d || 1, { plain: o.plain, down: b ? b.dn : p.down, stemTo: b?.e, flag: n.d === .5 && !b })}</g>`; });
    const w = Math.max(x + 10, o.w || 0);
    if (o.bars) bars += `<path d="M${w - 9} ${TOP}V${LOW}" stroke="${INK}" stroke-width="2.6"/><path d="M${w - 2} ${TOP}V${LOW}" stroke="${INK}" stroke-width="6"/>`;
    return { w, xs, svg: `<svg class="staff" viewBox="0 0 ${w} ${H}" style="--ar:${w / H}">${wires(w)}${o.noclef ? '' : clefSvg(clef)}${bars}${body}<g class="ghost"></g></svg>` };
  }
  // 节奏谱：q 四分，e 两个八分，h 二分，r 休止
  const RL = { q: 1, e: 1, h: 2, r: 1 };
  function onsets(pat) { const r = []; let t = 0; for (const c of pat) { if (c === 'q' || c === 'h') r.push(t); if (c === 'e') r.push(t, t + .5); t += RL[c]; } return { on: r, len: t }; }
  function rhythm(pat) {
    let x = 40, s = '', i = 0; const Y = 96, st = (a) => `<path d="M${a + 11.2} ${Y - 3}V${Y - 60}" stroke="${INK}" stroke-width="3.4"/>`, hd = (a, h) => `<ellipse cx="${a}" cy="${Y}" rx="13" ry="9.4" transform="rotate(-20 ${a} ${Y})" fill="${h ? '#fff' : INK}" stroke="${INK}" stroke-width="${h ? 4 : 0}"/>`;
    const g = (a, b) => `<g class="nt" data-i="${i++}" style="transform-origin:${a}px ${Y}px"><circle class="halo" cx="${a}" cy="${Y}" r="25"/>${b}</g>`;
    for (const c of pat) {
      if (c === 'q') s += g(x, st(x) + hd(x)); if (c === 'h') s += g(x, st(x) + hd(x, 1));
      if (c === 'e') { s += `<path d="M${x + 9.6} ${Y - 58}h47" stroke="${INK}" stroke-width="9"/>` + g(x, st(x) + hd(x)) + g(x + 44, st(x + 44) + hd(x + 44)); }
      if (c === 'r') s += restSvg(x, Y - 24);
      x += RL[c] * 88;
    }
    const w = x + 4; return `<svg class="staff" viewBox="0 0 ${w} 140" style="--ar:${w / 140}">${s}</svg>`;
  }
  self.STAFF = { draw, rhythm, onsets, y, note, ledger, clefSvg, wires, TOP, LOW, G, H, BOT, INK };
})();
