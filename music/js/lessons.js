// 24 节小课。每节由几个小步骤组成；步骤的玩法写在 app.js 的 STEP 里。
(function () {
  const rnd = n => Math.floor(Math.random() * n), pick = a => a[rnd(a.length)];
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  // 两种答案各出几次，顺序打乱，避免连着猜对
  const mix = (a, n) => shuffle(Array.from({ length: n }, (_, i) => a[i % a.length]));
  // 从一组音里取 n 个，尽量不连着重复
  const some = (a, n) => { const r = []; while (r.length < n) { for (const x of shuffle(a)) if (r.length < n && (x !== r[r.length - 1] || a.length < 2)) r.push(x); } return r; };
  const C = 60, D = 62, E = 64, F = 65, G = 67, A = 69, B = 71, H = 72;

  const show = o => ({ type: 'show', ...o }), press = m => ({ type: 'press', m }), put = m => ({ type: 'put', m });
  const read = (notes, plain, o) => ({ type: 'read', notes, plain, ...o }), rhythm = pat => ({ type: 'rhythm', pat }), song = (id, o) => ({ type: 'song', id, ...o });
  const HL = ['hi', 'lo'], LS = ['long', 'short'], UD = ['up', 'dn'];
  const ear = (q, set, n) => mix(set, n).map(v => ({ type: 'ear', q, set, v }));
  const hear = pairs => pairs.map(p => ({ type: 'hear', opts: shuffle(p), ans: rnd(2) }));

  const LESSONS = [
    // 1 听一听
    ['高和低', () => [show({ say: 'hi_s', art: 'hi', demo: 'hi' }), show({ say: 'lo_b', art: 'lo', demo: 'lo' }), ...ear('q_hl', HL, 6)]],
    ['长和短', () => [show({ say: 'long_s', art: 'long', demo: 'long' }), show({ say: 'short_s', art: 'short', demo: 'short' }), ...ear('q_ls', LS, 6)]],
    ['上楼下楼', () => [show({ say: 'up_s', art: 'up', demo: 'up' }), show({ say: 'dn_s', art: 'dn', demo: 'dn' }), ...ear('q_ud', UD, 6)]],
    // 2 打拍子
    ['跟着心跳', () => [show({ say: 'beat_s', pat: 'qqqq' }), rhythm('qqqq'), rhythm('qqqqqqqq')]],
    ['走一走跑一跑', () => [show({ say: 'ta_s', art: 'q', pat: 'qqqq' }), show({ say: 'titi_s', art: 'e', pat: 'eeee' }), rhythm('qqeq'), rhythm(pick(['eqeq', 'qeqe'])), rhythm(pick(['eeqq', 'qeeq']))]],
    ['慢慢走停一停', () => [show({ say: 'half_s', art: 'h', pat: 'hh' }), rhythm('qqh'), show({ say: 'rest_s', art: 'r', pat: 'qrqr' }), rhythm('qqqr'), rhythm(pick(['eqh', 'heq', 'qreq']))]],
    // 3 认琴键
    ['黑键找朋友', () => [show({ say: 'keys_s', keys: 1, explore: 6 }), show({ say: 'blk_s', keys: 1, groups: 1 }), ...mix([2, 3], 4).map(n => ({ type: 'black', n }))]],
    ['哆的家', () => [show({ say: 'do_s', keys: 1, lit: [C], hint2: 1 }), press(C), { type: 'black', n: 2 }, press(C), { type: 'press', m: H, any: 1 }]],
    ['哆来咪手拉手', () => [show({ say: 'dore_s', keys: 1, lit: [C, D, E] }), press(C), press(D), press(E), ...some([C, D, E], 4).map(press)]],
    // 4 五根电线
    ['数电线', () => [show({ say: 'staff_s', count: 1 }), ...shuffle([1, 2, 3, 4, 5]).map(n => ({ type: 'line', n }))]],
    ['线上和中间', () => [show({ say: 'linesp_s', staff: [E, F, G, A], noclef: 1 }), ...mix([0, 1], 6).map(line => ({ type: 'linesp', line }))]],
    ['往上飞往右走', () => [show({ say: 'step_s', staff: [C, D, E, F, G], keys: 1, lit: [C, D, E, F, G], demo: 'climb' }), ...mix(['higher', 'lower'], 6).map(q => ({ type: 'cmp', q }))]],
    // 5 哆来咪上谱
    ['哆上电线', () => [show({ say: 'clef_s', staff: [] }), show({ say: 'c4_s', staff: [C], keys: 1, lit: [C] }), put(C), read([C]), show({ say: 'e4_s', staff: [E], keys: 1, lit: [E] }), put(E), read([E]), read([C, E, C])]],
    ['来在中间', () => [show({ say: 'd4_s', staff: [D], keys: 1, lit: [D] }), put(D), read([D]), read(some([C, D, E], 3)), read(some([C, D, E], 4)), ...hear([[[C, D, E], [E, D, C]], [[C, C, C], [C, D, E]]])]],
    ['热十字面包', () => [put(pick([C, D, E])), read(some([C, D, E], 4), 1), read([E, D, C]), song('hot')]],
    // 6 发和唆
    ['发来了', () => [show({ say: 'f4_s', staff: [F], keys: 1, lit: [F] }), put(F), read([F]), read([E, F, E]), read(some([C, D, E, F], 4)), read(some([C, E, F], 4), 1)]],
    ['唆来了', () => [show({ say: 'g4_s', staff: [G], keys: 1, lit: [G] }), put(G), read([G]), read(some([C, E, F, G], 4)), ...hear([[[C, E, G], [G, E, C]], [[G, G, G], [E, F, G]]]), read(some([C, D, E, F, G], 5), 1)]],
    ['五个手指', () => [show({ say: 'hand_s', hand: 1 }), ...shuffle([1, 2, 3, 4, 5]).slice(0, 4).map(n => ({ type: 'finger', n })), show({ say: 'pos_s', keys: 1, lit: [C, D, E, F, G], fingers: 1 }), read([C, D, E, F, G], 0, { fingers: 1 }), song('mary')]],
    // 7 拉西高音哆
    ['拉来了', () => [show({ say: 'a4_s', staff: [A], keys: 1, lit: [A] }), put(A), read([A]), read([G, A, G]), read(some([E, F, G, A], 4)), read(some([C, F, G, A], 4), 1), song('duck')]],
    ['西和高音哆', () => [show({ say: 'b4_s', staff: [B], keys: 1, lit: [B] }), put(B), read([B]), show({ say: 'c5_s', staff: [H], keys: 1, lit: [H] }), put(H), read([H]), read([A, B, H]), read(some([G, A, B, H], 4), 1)]],
    ['音阶和小星星', () => [show({ say: 'scale_s', staff: [C, D, E, F, G, A, B, H], keys: 1, lit: [C, D, E, F, G, A, B, H], demo: 'climb' }), read([C, D, E, F, G, A, B, H]), read(some([C, D, E, F, G, A, B, H], 5), 1), song('star')]],
    // 8 左手
    ['低音谱号', () => [show({ say: 'bass_s', staff: [], clef: 'b' }), show({ say: 'lc_s', staff: [48], clef: 'b', keys: 1, lit: [48] }), read([48], 0, { clef: 'b' }), show({ say: 'lg_s', staff: [55], clef: 'b', keys: 1, lit: [55] }), read([55], 0, { clef: 'b' }), read(some([48, 55], 4), 0, { clef: 'b' })]],
    ['左手五个音', () => [show({ say: 'left_s', keys: 1, clef: 'b', lit: [48, 50, 52, 53, 55], fingers: 1 }), read([48, 50, 52, 53, 55], 0, { clef: 'b', fingers: 1 }), read(some([48, 50, 52], 4), 0, { clef: 'b' }), read(some([48, 50, 52, 53, 55], 4), 0, { clef: 'b' }), read(some([48, 50, 52, 53, 55], 4), 1, { clef: 'b' })]],
    ['左手弹面包歌', () => [read([52, 50, 48], 0, { clef: 'b', fingers: 1 }), song('hot', { left: 1 }), read(some([C, D, E, F, G], 4), 1), song('ode')]]
  ].map(([t, make], i) => ({ id: 'L' + (i + 1), t, ch: Math.floor(i / 3), make }));

  // 第 5 章起，开头先复习一个最常弹错的旧音
  const known = i => (i < 15 ? [] : i < 16 ? [C, D, E] : i < 18 ? [C, D, E, F] : i < 19 ? [C, D, E, F, G] : [C, D, E, F, G, A]);
  function steps(i, miss) {
    const k = known(i), s = LESSONS[i].make();
    if (k.length) { const w = shuffle(k).sort((a, b) => (miss[b] || 0) - (miss[a] || 0)); s.unshift(read([w[0], w[1], w[0]], 0)); }
    return s;
  }
  self.LESSON = { LESSONS, steps, rnd, pick, shuffle, some };
})();
