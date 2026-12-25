// 把一道题的 show 和 options 画成 HTML。文字都来自本地内容文件。
(function () {
  'use strict';
  const A = window.Art, SY = ['', 'yi1', 'er4', 'san1', 'si4', 'wu3', 'liu4', 'qi1', 'ba1', 'jiu3', 'shi2'];
  const num = n => `<b class="num">${n}</b>`, rep = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');
  const dots = (n, cls = '') => `<span class="dots ${cls}">${rep(Math.ceil(n / 5), r => `<i>${rep(Math.min(5, n - r * 5), () => '<u></u>')}</i>`)}</span>`;
  const DICE = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
  function dice(n, scatter, seed) {
    if (!scatter) return `<span class="dice">${rep(9, i => `<u class="${DICE[n].includes(i) ? 'on' : ''}"></u>`)}</span>`;
    const r = window.MathQuestions.rng(seed), p = [];
    while (p.length < n) { const x = 12 + r() * 76, y = 14 + r() * 72; if (p.every(q => Math.hypot(q[0] - x, q[1] - y) > 24)) p.push([x, y]); }
    return `<svg class="scat" viewBox="0 0 100 100">${p.map(q => `<circle cx="${q[0]}" cy="${q[1]}" r="8.500"/>`).join('')}</svg>`;
  }
  function ten(a, b = 0) { const board = (from) => `<span class="ten">${rep(10, i => `<u class="${from + i < a ? 'a' : from + i < a + b ? 'b' : ''}"></u>`)}</span>`; return `<span class="tens">${board(0)}${a + b > 10 ? board(10) : ''}</span>`; }
  // 凑十法：两块十格阵分别放两个加数，看得出第一块还差几个
  const two = (a, b) => `<span class="tens"><span class="ten">${rep(10, i => `<u class="${i < a ? 'a' : ''}"></u>`)}</span><b class="op">+</b><span class="ten">${rep(10, i => `<u class="${i < b ? 'b' : ''}"></u>`)}</span></span>`;
  const rods = n => `<span class="rods">${rep(n / 10 | 0, () => '<i class="bundle"></i>')}<span>${rep(n % 10, () => '<i class="rod"></i>')}</span></span>`;
  const shape = (k, turn = 0) => `<svg class="shape" viewBox="0 0 100 100"><g transform="rotate(${turn} 50 50)">${{ circle: '<circle cx="50" cy="50" r="36" fill="#2f7fd1"/>', triangle: '<path d="M50 14L88 80H12Z" fill="#e9573f"/>', square: '<rect x="20" y="20" width="60" height="60" fill="#2f9e8f"/>', rect: '<rect x="8" y="28" width="84" height="42" fill="#8a4fbf"/>' }[k]}</g></svg>`;
  const BEAD = ['#e5383b', '#2f7fd1', '#ffbf1f', '#2f9e57'];
  const bead = i => `<svg class="bead" viewBox="0 0 60 60"><circle cx="30" cy="30" r="25" fill="${BEAD[i]}"/><ellipse cx="22" cy="20" rx="8" ry="5" fill="#fff" opacity=".55"/></svg>`;
  const pencil = (n, unit = 24) => `<svg class="pencil" width="${n * unit}" height="30" viewBox="0 0 ${n * unit} 30"><path d="M0 4h9v22H0Z" fill="#f08a9b"/><path d="M9 4h${n * unit - 31}v22H9Z" fill="#ffbf1f"/><path d="M9 18h${n * unit - 31}v8H9Z" fill="#dd9a0b"/><path d="M${n * unit - 22} 4L${n * unit} 15L${n * unit - 22} 26Z" fill="#f3d8b0"/><path d="M${n * unit - 8} 11L${n * unit} 15L${n * unit - 8} 19Z" fill="#22313f"/></svg>`;
  const coin = v => `<span class="coin c${v}"><b>${v}</b>元</span>`;
  function clock(h, half) {
    const m = half ? 180 : 0, a = h % 12 * 30 + (half ? 15 : 0);
    return `<svg class="clock" viewBox="0 0 200 200"><circle cx="100" cy="100" r="96" fill="#2f7fd1"/><circle cx="100" cy="100" r="84" fill="#fff"/>${rep(12, i => { const t = (i + 1) * Math.PI / 6; return `<text x="${100 + 66 * Math.sin(t)}" y="${107 - 66 * Math.cos(t)}" text-anchor="middle" font-size="21" font-weight="700" fill="#22313f">${i + 1}</text>`; })}<path d="M100 100V58" stroke="#e5383b" stroke-width="10" stroke-linecap="round" transform="rotate(${a} 100 100)"/><path d="M100 100V34" stroke="#22313f" stroke-width="6" stroke-linecap="round" transform="rotate(${m} 100 100)"/><circle cx="100" cy="100" r="7" fill="#22313f"/></svg>`;
  }
  const ruler = n => `<svg class="ruler" viewBox="0 0 470 110"><g transform="translate(15 8)">${pencil(n, 40).replace('class="pencil"', '')}</g><rect x="0" y="46" width="470" height="60" rx="8" fill="#ffe08a"/>${rep(12, i => `<path d="M${15 + i * 40} 46v18" stroke="#22313f" stroke-width="3"/><text x="${15 + i * 40}" y="92" text-anchor="middle" font-size="21" font-weight="700" fill="#22313f">${i}</text>`)}</svg>`;
  function place(w) {
    const at = { 上面: [110, 28], 下面: [110, 172], 里面: [110, 100], 左边: [30, 112], 右边: [190, 112] }[w], ball = `<circle cx="${at[0]}" cy="${at[1]}" r="21" fill="#e5383b"/><ellipse cx="${at[0] - 7}" cy="${at[1] - 8}" rx="6" ry="4" fill="#fff" opacity=".6"/>`;
    const up = w === '下面' ? 14 : 0;
    return `<svg class="place" viewBox="0 0 220 200"><g transform="translate(0 ${-up - (w === '下面' ? 14 : 0)})"><path d="M62 58H158V150H62Z" fill="#a5672b"/><path d="M72 68H148V140H72Z" fill="#6b4018"/></g>${ball}${w === '里面' ? '<path d="M62 112H158V150H62Z" fill="#c98544"/>' : `<path d="M62 ${112 - up * 2}H158V${150 - up * 2}H62Z" fill="#c98544"/>`}</svg>`;
  }
  const seesaw = p => `<span class="saw ${p.down}"><i><em>${p.l}</em><em>${p.r}</em></i></span>`;
  const obj = kid => (kid.theme === 'battle' ? '👾' : '🌸');
  const objs = (n, kid, big) => `<span class="objs ${big ? 'big' : ''}">${rep(Math.ceil(n / 5), r => `<i>${rep(Math.min(5, n - r * 5), () => `<em>${obj(kid)}</em>`)}</i>`)}</span>`;
  const EAR = `<span class="ear">${A.icon('sound')}</span>`;

  function show(q, kid) {
    const s = q.show;
    switch (s.kind) {
      case 'ear': return EAR + (s.text ? `<b class="cap">${s.text}</b>` : '');
      case 'pic': return `<span class="pic xl">${s.pic}</span>${s.cap ? `<b class="cap">${s.cap}</b>` : ''}`;
      case 'hz': return A.hz(s.c, 'xl');
      case 'gapword': return `<span class="gapw">${[...s.w].map(c => (c === s.c ? '<span class="hole">?</span>' : A.hz(c))).join('')}</span>`;
      case 'blend': return `<span class="blend"><button class="py" data-syl="${s.syl}">${s.a}</button><b class="op">+</b><span class="py">${s.b}</span></span>`;
      case 'picseq': return `<span class="seq">${s.seq.map(p => `<em>${p}</em>`).join('')}<em class="hole">?</em></span>`;
      case 'shadow': return `<span class="pic xl shadow">${s.pic}</span>`;
      case 'balance': return `<span class="saws">${s.pairs.map(seesaw).join('')}</span>`;
      case 'go': return A.goBoard(s.b, s.size);
      case 'objs': return q.mode === 'tapcount' ? `<span class="tapobjs ${s.scatter ? 'sc' : ''}">${rep(s.n, i => `<button class="tobj" data-k="${i}">${obj(kid)}</button>`)}</span>` : objs(s.n, kid, true);
      case 'pile': return `<span class="tapobjs">${rep(s.n, i => `<button class="tobj" data-k="${i}">${obj(kid)}</button>`)}</span><button class="go" id="gave">拿好了</button>`;
      case 'num': return num(s.n);
      case 'dots': return dice(s.n, s.scatter, s.seed);
      case 'ten': return (s.expr || s.ask ? `<span class="expr">${num(s.a)}<b class="op">+</b>${num(s.ask ? '?' : s.b)}<b class="op">=</b>${num(s.ask ? 10 : '?')}</span>` : '') + (s.bare ? '' : s.expr ? two(s.a, s.b) : ten(s.a, s.b));
      case 'seq': return `<span class="seq">${s.seq.map(v => (v === null ? '<b class="num hole">?</b>' : num(v))).join('')}</span>`;
      case 'split': return `<span class="split">${num(s.n)}<svg viewBox="0 0 160 40"><path d="M80 2L36 38M80 2L124 38" stroke="currentColor" stroke-width="5" stroke-linecap="round"/></svg><span>${num(s.a)}${num('?')}</span></span>`;
      case 'expr': { const minus = s.op !== '+'; return `<span class="expr">${num(s.a)}<b class="op">${s.op}</b>${num(s.b)}<b class="op">=</b>${num('?')}</span>${s.pics ? `<span class="exprpics">${minus ? `<span class="objs">${rep(s.a, i => `<em class="${i >= s.a - s.b ? 'gone' : ''}">${obj(kid)}</em>`)}</span>` : objs(s.a, kid) + '<b class="op">+</b>' + objs(s.b, kid)}</span>` : ''}`; }
      case 'rods': return rods(s.n);
      case 'shape': return shape(s.shape, s.turn);
      case 'place': return place(s.where);
      case 'pattern': return `<span class="seq">${s.seq.map(bead).join('')}<em class="hole">?</em></span>`;
      case 'clock': return clock(s.h, s.half);
      case 'coins': return `<span class="coins">${s.list.map(coin).join('')}</span>`;
      case 'shop': return `<span class="shop"><span class="pic">🧸</span><b class="tag">${s.cost} 元</b><span class="op">付</span>${coin(s.pay)}</span>`;
      case 'ruler': return ruler(s.n);
      case 'story': return `<p class="story">${q.say}</p>`;
      case 'plates': return `<span class="plates">${rep(s.g, () => `<i>${rep(s.each, () => '<em>🍪</em>')}</i>`)}</span>`;
      default: return '';
    }
  }
  const TONE = ['', 'M8 8H52', 'M8 26L52 8', 'M8 14L26 30L52 8', 'M8 8L52 30'];
  function option(o, kid) {
    switch (o.as) {
      case 'num': return num(o.v);
      case 'numdots': return num(o.v) + dots(o.v, 'sm');
      case 'dots': return dots(o.v);
      case 'objs': return objs(o.v, kid);
      case 'shape': return shape(o.shape || o.v, o.turn);
      case 'text': return `<span class="txt">${o.v}</span>`;
      case 'bead': return bead(o.v);
      case 'pencil': return pencil(o.v, 22);
      case 'yuan': return `${num(o.v)}<small>元</small>`;
      case 'cm': return `${num(o.v)}<small>厘米</small>`;
      case 'py': return `<span class="py">${o.v}</span>`;
      case 'tone': return `<span class="py">${window.Content.mark(o.syl, o.v)}</span><svg class="tn" viewBox="0 0 60 38"><path d="${TONE[o.v]}" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
      case 'hz': return A.hz(o.v);
      case 'pic': return `<span class="pic">${o.pic}</span>`;
      case 'piece': return A.pieceIcon(o.p);
      case 'word': return `<span class="snd">${A.icon('sound')}</span><span class="txt lat">${o.text}</span>`;
      default: return String(o.v);
    }
  }
  window.Render = { show, option, SY };
})();
