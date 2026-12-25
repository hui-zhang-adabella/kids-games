// 界面和流程：主页、关卡、答题、下棋、故事、收藏、家长区。进度只存在这台设备上。
(function () {
  'use strict';
  const { SUBJECTS, LEVELS } = window.Content, Q = window.MathQuestions, L = window.Lessons, A = window.Art, R = window.Render, SP = window.Speech, X = window.Xiangqi, G = window.Go;
  const app = document.getElementById('app'), modal = document.getElementById('modal'), KEY = 'qimeng-v1', rnd = Math.random;
  const $ = (s, el = app) => el.querySelector(s), $$ = (s, el = app) => [...el.querySelectorAll(s)];
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const wait = ms => new Promise(r => setTimeout(r, ms)), zh = t => ({ t, lang: 'zh' });
  const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  const PRAISE = ['真棒！', '答对啦！', '好厉害！', '你想得真清楚！', '就是它！'], AGAIN = ['没关系，再看看。', '差一点点，再试一次。', '我们一起再想想。'];

  // ---- 进度 ----
  const newKid = (name, theme) => ({ name, theme, stars: 0, items: {}, lv: {}, best: {}, stat: {}, time: {}, got: { paint: [], battle: [] }, duel: {} });
  const fresh = () => ({ v: 1, rev: 2, cur: 'a', kids: { a: newKid('大宝', 'battle'), b: newKid('小宝', 'paint') }, set: { ai: false, limit: 15, rate: 0.85, mute: false } });
  // 读入的存档可能来自家长粘贴的文字，所以逐项核对
  function tidy(o) {
    const f = fresh(); if (!o || o.v !== 1 || !o.kids) return null;
    f.cur = o.cur === 'b' ? 'b' : 'a';
    for (const k of ['a', 'b']) { const x = o.kids[k] || {}, y = f.kids[k];
      if (typeof x.name === 'string' && x.name.trim()) y.name = x.name.trim().slice(0, 8);
      if (['paint', 'battle'].includes(x.theme)) y.theme = x.theme;
      y.stars = Math.max(0, x.stars | 0);
      for (const m of ['items', 'lv', 'best', 'stat', 'time', 'duel']) if (x[m] && typeof x[m] === 'object' && !Array.isArray(x[m])) y[m] = x[m];
      const ids = l => (Array.isArray(l) ? l.filter(n => Number.isInteger(n) && n >= 0 && n < 16) : []);
      if (Array.isArray(x.got)) y.got[y.theme] = ids(x.got); else y.got = { paint: ids(x.got?.paint), battle: ids(x.got?.battle) }; }
    // 第一版把两人的默认玩法设反了。没改过名字和玩法的旧存档只换玩法，各人的进度、星星和收藏都留在原来的名字下
    const { a, b } = f.kids; if (o.rev !== 2 && a.name === '大宝' && b.name === '小宝' && a.theme === 'paint' && b.theme === 'battle') { a.theme = 'battle'; b.theme = 'paint'; }
    const s = o.set || {}; f.set.ai = s.ai === true; f.set.mute = s.mute === true; if ([0, 10, 15, 20, 30].includes(s.limit)) f.set.limit = s.limit; if (s.rate >= 0.6 && s.rate <= 1.1) f.set.rate = s.rate;
    return f;
  }
  let S = fresh();
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} };
  const kid = () => S.kids[S.cur];
  const lvOf = (k, id) => (k.lv[id] ||= { level: 1, recent: [] });
  const starsOf = (k, id) => k.best[id] || 0;
  const recommended = (k, sub) => LEVELS[sub].find(l => starsOf(k, l.id) < 2) || LEVELS[sub][LEVELS[sub].length - 1];
  const GAP = [0, 1, 2, 4, 8, 16]; // 复习间隔（天）
  function record(k, sub, level, q, first) {
    const t = k.lv[level.id] = lvOf(k, level.id); t.recent = [...t.recent, first ? 1 : 0].slice(-6); const up = Q.nextLevel(t.level, t.recent.map(Boolean)); if (up !== t.level) { t.level = up; t.recent = []; }
    const st = (k.stat[level.id] ||= { n: 0, ok: 0 }); st.n++; if (first) st.ok++;
    if (q.item) { const it = (k.items[q.item] ||= { box: 0, due: 0, n: 0, ok: 0 }); it.n++; if (first) it.ok++; it.box = first ? Math.min(5, it.box + 1) : Math.max(0, it.box - 1); it.due = Date.now() + GAP[it.box] * 864e5 - 36e5; }
    save();
  }
  // 只在孩子真的在操作时计时
  let lastTouch = 0;
  addEventListener('pointerdown', () => { lastTouch = Date.now(); }, true);
  setInterval(() => { if (document.hidden || Date.now() - lastTouch > 45000 || view === 'parent') return; const d = today(), k = kid(); k.time[d] = (k.time[d] || 0) + 5; const days = Object.keys(k.time).sort(); while (days.length > 30) delete k.time[days.shift()]; save(); }, 5000);

  // ---- 小工具 ----
  let view = 'home', token = 0; // token 变了，说明已经离开原来的画面
  function screen(name, html) { view = name; token++; SP.stop(); app.innerHTML = html; scrollTo(0, 0); return token; }
  function dialog(html) { modal.innerHTML = `<div class="box" role="dialog" aria-modal="true">${html}</div>`; modal.hidden = false; return modal; }
  const closeDialog = () => { modal.hidden = true; modal.innerHTML = ''; };
  function gate(text) { // 家长确认：按住 2.5 秒
    return new Promise(done => {
      dialog(`<h2>请爸爸妈妈来</h2><p>${text}</p><button class="btn hold" id="hold">按住这里 3 秒</button><button class="btn alt sm" id="no">返回</button>`);
      const b = $('#hold', modal); let t; const end = v => { clearTimeout(t); closeDialog(); done(v); };
      const down = e => { e.preventDefault(); if (e.repeat) return; b.classList.add('on'); clearTimeout(t); t = setTimeout(() => end(true), 2500); }, up = () => { b.classList.remove('on'); clearTimeout(t); };
      b.addEventListener('pointerdown', down); for (const n of ['pointerup', 'pointerleave', 'pointercancel', 'blur']) b.addEventListener(n, up);
      b.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') down(e); }); b.addEventListener('keyup', up); b.addEventListener('contextmenu', e => e.preventDefault());
      $('#no', modal).onclick = () => end(false);
    });
  }
  const hero = k => (k.theme === 'battle' ? A.robot() : A.fox());
  const stars3 = n => [1, 2, 3].map(i => A.star(i <= n)).join('');
  const backBtn = (label = '返回') => `<button class="round" id="back" aria-label="${label}">${A.icon('back')}</button>`;

  // ---- 主页 ----
  function home() {
    const k = kid();
    screen('home', `<main class="home"><header>${A.sky()}<div class="bar"><div class="kids">${['a', 'b'].map(i => `<button data-kid="${i}" aria-pressed="${S.cur === i}">${hero(S.kids[i])}<span>${esc(S.kids[i].name)}</span></button>`).join('')}</div><span class="sp"></span><span class="purse" aria-label="星星">${A.star(true)}${k.stars}</span><button class="round" id="parent" aria-label="家长区">${A.icon('lock')}</button></div><h1>大宝小宝启蒙乐园</h1></header>
      <nav class="isles">${SUBJECTS.map(s => { const got = LEVELS[s.id].reduce((n, l) => n + starsOf(k, l.id), 0); return `<button data-sub="${s.id}">${A.isle(s.id)}<span class="sign">${s.name}${got ? `<small>${A.star(true)}${got}</small>` : ''}</span></button>`; }).join('')}</nav>
      <div class="dock"><button class="a" id="tale"><svg viewBox="0 0 76 76" aria-hidden="true"><path d="M6 18Q24 8 38 20Q52 8 70 18V62Q52 52 38 64Q24 52 6 62Z" fill="#fff3d6"/><path d="M38 20V64" stroke="#c9a96b" stroke-width="3"/><path d="M52 24l3 7 7 1 -5 5 1 8 -6 -4 -6 4 1 -8 -5 -5 7 -1Z" fill="#ffcf3f"/><path d="M14 28h16M14 37h16M14 46h12" stroke="#b9a3e0" stroke-width="4" stroke-linecap="round"/></svg><span>故事屋<small>边听故事边闯关</small></span></button>
      <button class="b" id="coop">${A.monster(3)}<span>双人合作<small>轮流答题，一起赢</small></span></button>
      <button class="c" id="gallery">${k.theme === 'battle' ? A.monster(1, true) : `<svg viewBox="0 0 76 76" aria-hidden="true"><rect x="6" y="12" width="64" height="52" rx="5" fill="#fff3d6"/><rect x="13" y="19" width="50" height="38" fill="#7cc9de"/><path d="M13 57V46L28 32L42 48L50 40L63 52V57Z" fill="#6fb35a"/><circle cx="51" cy="29" r="6" fill="#ffcf3f"/></svg>`}<span>我的收藏<small>${k.theme === 'battle' ? '交到的怪兽朋友' : '画好的画'}</small></span></button></div></main>`);
    $$('[data-kid]').forEach(b => { b.onclick = () => { S.cur = b.dataset.kid; save(); SP.fx('tap'); home(); SP.say(zh('你好，' + kid().name)); }; });
    $$('[data-sub]').forEach(b => { b.onclick = () => { SP.fx('tap'); levels(b.dataset.sub, true); }; });
    $('#parent').onclick = async () => { if (await gate('这里可以看进度、改设置。')) parent(); };
    $('#tale').onclick = () => tales(); $('#coop').onclick = coopMenu; $('#gallery').onclick = gallery;
  }

  function levels(sub, talk) {
    const k = kid(), s = SUBJECTS.find(x => x.id === sub), rec = recommended(k, sub);
    screen('levels', `<main class="page" style="--c:${s.color}"><div class="top">${backBtn()}<h1>${s.name}</h1></div><div class="wrap"><div class="levels">${LEVELS[sub].map((l, i) => `<button data-l="${i}" class="${l === rec ? 'next' : ''}"><span class="n">${i + 1}</span><b>${l.name}</b><span>${l.kind === 'play' ? '和电脑下一盘' : stars3(starsOf(k, l.id))}</span></button>`).join('')}</div></div></main>`);
    $('#back').onclick = home;
    $$('[data-l]').forEach(b => { b.onclick = () => { SP.fx('tap'); start(sub, LEVELS[sub][+b.dataset.l]); }; });
    if (talk) SP.say([zh(s.name + '。'), zh('点有黄色边框的那一关。')]);
  }
  function start(sub, level) {
    if (level.kind === 'play') return sub === 'go' ? goDuel(level) : xqDuel();
    round({ sub, level, plan: plan(kid(), sub, level) });
  }

  // ---- 安排一轮：先学新的，再混进该复习的旧内容 ----
  function plan(k, sub, level, count) {
    const n = count || (level.kind === 'sudoku' || level.kind === 'memory' ? 2 : level.kind === 'robot' || level.kind === 'star' ? 4 : k.theme === 'battle' ? 6 : 8);
    const all = L.items(sub, level), steps = [], ctx = { kid: k.theme === 'battle' ? { id: 'dd', unit: '个', noun: '小怪兽' } : { id: 'jj', unit: '朵', noun: '小花' } };
    if (all.length) {
      const seen = all.filter(i => k.items[i.id]), news = all.filter(i => !k.items[i.id]).slice(0, seen.length ? 2 : 3);
      const old = LEVELS[sub].filter(l => l !== level).flatMap(l => L.items(sub, l)).filter(i => k.items[i.id] && k.items[i.id].due < Date.now());
      const weak = seen.slice().sort((a, b) => k.items[a.id].box - k.items[b.id].box || k.items[a.id].due - k.items[b.id].due);
      if (!count) news.filter(L.hasCard).forEach(i => steps.push({ card: i }));
      let list = [...news, ...news, ...weak].slice(0, n - Math.min(2, old.length)); list.push(...Q.shuffle(rnd, old).slice(0, n - list.length));
      for (let i = 0; list.length < n; i++) list.push(list[i]);
      const pool = [...all, ...old.filter(i => i.type === all[0].type)];
      Q.shuffle(rnd, list).forEach(item => steps.push({ make: lv => { const same = pool.filter(p => p.type === item.type); return L.make(sub, level, rnd, lv, { item, pool: same.length > 3 ? same : all }); } }));
    } else for (let i = 0; i < n; i++) steps.push({ make: lv => L.make(sub, level, rnd, lv, { ...ctx, known: Content.HANZI.flatMap(l => l.chars).filter(c => k.items['hz:' + c[0]]) }) });
    steps.forEach(s => { Object.assign(s, { k, sub, level, lv: () => lvOf(k, level.id).level }); });
    return steps;
  }

  // ---- 答题 ----
  async function round({ sub, level, plan: steps, coop }) {
    const k = kid(), total = steps.filter(s => s.make).length, battle = !!coop || k.theme === 'battle', art = Math.floor(rnd() * (battle ? 8 : A.PICS.length));
    const stage = coop ? `<div class="stage battle">${hero(S.kids.a)}${hero(S.kids.b).replace('class="hero"', 'class="hero two"')}<div class="foe big">${A.monster(art)}</div><div class="hp">${'<i></i>'.repeat(total)}</div>`
      : battle ? `<div class="stage battle">${A.robot()}<div class="foe">${A.monster(art)}</div><div class="hp">${'<i></i>'.repeat(total)}</div>` : `<div class="stage easel">${A.fox()}${A.painting(art, 0)}`;
    const me = screen('round', `<main class="play">${stage}<button class="round quit" id="back" aria-label="退出">${A.icon('back')}</button></div><section class="qa" id="qa"></section></main>`);
    $('#back').onclick = () => (coop ? home() : levels(sub));
    const asked = new Set(); let done = 0, firsts = 0;
    for (const step of steps) {
      if (step.card) { await card(step.card, me); if (me !== token) return; continue; }
      let q; for (let i = 0; i < 12; i++) { q = step.make(step.lv()); if (!asked.has(q.key)) break; } asked.add(q.key);
      const first = await ask(q, step.k, me, coop ? step.k.name : ''); if (me !== token) return;
      record(step.k, step.sub, step.level, q, first); if (first) firsts++; done++;
      battle ? await strike(done, total) : paintPart(done, total);
      if (me !== token) return; await wait(battle ? 350 : 750); if (me !== token) return;
    }
    finish({ sub, level, coop, battle, art, rate: firsts / total });
  }
  async function strike(done, total) {
    const st = $('.stage'), foe = $('.foe'); if (!st) return;
    st.insertAdjacentHTML('beforeend', '<span class="shot"></span>'); SP.fx('shoot'); await wait(400); $('.shot')?.remove(); SP.fx('boom');
    $$('.hp i')[total - done]?.classList.add('off'); foe.classList.remove('hit'); void foe.offsetWidth; foe.classList.add('hit');
  }
  function paintPart(done, total) { SP.fx('paint'); const p = $$('.stage .part'), upto = Math.round(done / total * p.length); p.slice(0, upto).forEach(x => x.classList.add('on')); }

  function finish({ sub, level, coop, battle, art, rate }) {
    const n = rate >= 0.85 ? 3 : rate >= 0.6 ? 2 : 1, who = coop ? [S.kids.a, S.kids.b] : [kid()];
    who.forEach(k => { k.stars += n; const got = k.got[battle ? 'battle' : 'paint']; if ((k.theme === 'battle') === battle && !got.includes(art)) got.push(art); });
    if (!coop) kid().best[level.id] = Math.max(starsOf(kid(), level.id), n);
    save();
    const title = battle ? `${A.MNAMES[art]}变成朋友啦！` : `《${A.PICS[art].name}》画好了！`, talk = coop ? '你们配合得真好，给对方一个拥抱吧！' : kid().theme === 'paint' ? '当一回小老师，讲一讲你刚才是怎么想的。' : '你又交到一个新朋友！';
    const t = screen('done', `<main class="done">${battle ? A.monster(art, true) : A.painting(art, 99)}<h2>${title}</h2><div class="stars">${stars3(n)}</div><p>${talk}</p><div class="row"><button class="btn alt" id="map">回小岛</button>${coop ? '<button class="btn" id="more">再来一次</button>' : '<button class="btn" id="more">再玩一轮</button>'}</div></main>`);
    SP.fx('win'); setTimeout(() => { if (t === token) SP.say([zh(title), zh(talk)]); }, 900);
    $('#map').onclick = () => rest(home); $('#more').onclick = () => rest(() => { if (coop) return coopStart(coop); const next = n >= 2 ? recommended(kid(), sub) : level; start(sub, next.kind === 'play' ? level : next); });
  }
  let nap = ''; // 今天已经由家长同意继续玩
  async function rest(go) {
    const k = kid(), d = today(), lim = S.set.limit;
    if (!lim || (k.time[d] || 0) < lim * 60 || nap === d + S.cur) return go();
    const t = screen('rest', `<main class="done"><h2>眼睛休息一下</h2>${hero(k).replace('class="hero"', 'class="mon"')}<p>今天已经玩了 ${Math.round(k.time[d] / 60)} 分钟。去窗边看看远处，数一数能看到几棵树。</p><div class="row"><button class="btn" id="ok">好的，休息</button><button class="btn alt sm" id="grown">爸爸妈妈同意再玩</button></div></main>`);
    setTimeout(() => { if (t === token) SP.say(zh('眼睛休息一下。去窗边看看远处，数一数能看到几棵树。')); }, 300);
    $('#ok').onclick = home; $('#grown').onclick = async () => { if (await gate('今天的时间到了，要再玩一会儿吗？')) { nap = d + S.cur; go(); } };
  }

  // 学习卡
  function card(it, me) {
    return new Promise(done => {
      const qa = $('#qa'); let parts, body, hw;
      const next = `<button class="go" id="ok">学会了</button>`, sound = `<button class="round" id="hear" aria-label="再听一次">${A.icon('sound')}</button>`;
      if (it.type === 'letter') { const [syl, ch, py, pic] = Content.PY[it.k]; parts = [{ syl, t: ch }, { syl, t: ch }, { syl: Content.toKey(py), t: ch }]; body = `<span class="big">${it.k}</span><div class="side"><span class="pic xl">${pic}</span><span class="py">${py}</span>${A.hz(ch)}</div>`; }
      else if (it.type === 'tone') { parts = [1, 2, 3, 4].map(t => ({ syl: 'ma' + t })); body = `<div class="opts">${[1, 2, 3, 4].map(v => `<button class="opt" data-syl="ma${v}">${R.option({ as: 'tone', syl: 'ma', v })}</button>`).join('')}</div>`; }
      else if (it.type === 'blend') { const b = it.b; parts = [{ syl: Content.PY[b[0]][0] }, { syl: b[3], t: b[4] }, { syl: b[3], t: b[4] }]; body = `<div class="side"><span class="blend"><span class="py">${b[0]}</span><b class="op">+</b><span class="py">${b[1]}</span></span><span class="big" style="font-size:clamp(76px,14vh,120px)">${b[2]}</span></div><div class="side"><span class="pic xl">${b[5]}</span>${A.hz(b[4])}</div>`; }
      else if (it.type === 'hanzi') { const c = it.c, ws = c[3].split(' '); parts = [{ syl: Content.toKey(c[1]), t: c[0] }, ...ws.map(word => ({ word }))];
        body = `<div class="pad"><svg viewBox="0 0 100 100"><path d="M50 3V97M3 50H97M3 3L97 97M97 3L3 97" stroke="#eccfa0" stroke-width=".7" stroke-dasharray="3 2"/></svg><div id="hw"></div></div><div class="side"><span class="py">${c[1]}</span>${c[2] ? `<span class="pic">${c[2]}</span>` : ''}<div class="wordrow">${ws.map(w => `<button data-word="${w}">${[...w].map(x => A.hz(x)).join('')}</button>`).join('')}</div><button class="btn alt sm" id="trace">我来写一写</button></div>`; }
      else { const w = it.w, say = { t: L.wordOf(it), lang: it.lang }; parts = [say, zh(w[3]), say]; body = `<span class="pic xl" style="font-size:clamp(100px,22vh,180px)">${w[0]}</span><div class="side"><span class="big" style="font-size:clamp(44px,8vh,78px)">${esc(L.wordOf(it))}</span><span class="txt">${w[3]}</span></div>`; }
      qa.innerHTML = `<div class="ask"><span class="who">学新的</span>${sound}</div><div class="learn">${body}</div><p class="hint" id="hint"></p>${next}`;
      const talk = () => SP.say(parts); talk(); $('#hear').onclick = talk;
      $$('[data-syl]', qa).forEach(b => { b.onclick = () => SP.say({ syl: b.dataset.syl }); }); $$('[data-word]', qa).forEach(b => { b.onclick = () => SP.say({ word: b.dataset.word }); });
      if (it.type === 'hanzi') {
        const size = $('.pad').clientWidth, data = self.STROKES[it.c[0]];
        hw = window.HanziWriter.create('hw', it.c[0], { width: size, height: size, padding: size * 0.06, strokeColor: '#22313f', radicalColor: null, highlightColor: '#ffcf3f', drawingColor: '#e5383b', drawingWidth: 26, strokeAnimationSpeed: 0.9, delayBetweenStrokes: 220, showHintAfterMisses: 1, charDataLoader: () => data });
        hw.animateCharacter();
        $('#trace').onclick = () => { $('#hint').textContent = '用手指照着写，写对的笔画会留下来。'; SP.say(zh('用手指写一写。')); hw.hideCharacter(); hw.showOutline(); hw.quiz({ leniency: 1.6, onCorrectStroke: () => SP.fx('tap'), onComplete: () => { SP.fx('good'); if (me === token) { $('#hint') && ($('#hint').textContent = '写得真好！'); } } }); };
      }
      $('#ok').onclick = () => { SP.fx('tap'); hw?.cancelQuiz?.(); done(); };
    });
  }

  // 问一题，答对后返回“是不是第一次就答对”
  function ask(q, k, me, who) {
    window.__game.q = q; // 供自动测试读取
    return new Promise(resolve => {
      const qa = $('#qa'), speak = q.speak || [zh(q.say)]; let miss = 0, over = false;
      const isTap = ['choice', 'tapcount', 'flash', 'order'].includes(q.mode);
      qa.innerHTML = `<div class="ask">${who ? `<span class="who">${esc(who)}</span>` : ''}<button class="round" id="hear" aria-label="再听一次">${A.icon('sound')}</button><span>${q.secret || q.say}</span></div><div class="show" id="show">${R.show(q, k)}</div>${isTap ? `<div class="opts">${q.options.map((o, i) => `<button class="opt" data-o="${i}">${R.option(o, k)}</button>`).join('')}</div>` : '<div id="play"></div>'}<p class="hint" id="hint" aria-live="polite"></p>`;
      const talk = () => SP.say(who ? [zh(who), ...speak] : speak); talk();
      const hear = $('#hear'); hear.onclick = talk; $('.ear', qa)?.addEventListener('click', talk);
      $$('[data-syl]', qa).forEach(b => { b.onclick = () => SP.say({ syl: b.dataset.syl }); });
      const hint = (say = true) => { $('#hint').textContent = q.hint; if (say) SP.say([zh(AGAIN[Math.floor(rnd() * 3)]), ...(q.hintSpeak || [zh(q.hint)])]); };
      const right = async () => { if (over) return; over = true; SP.fx('good'); $('#hint').textContent = q.tell || ''; SP.say([zh(q.tell || PRAISE[Math.floor(rnd() * PRAISE.length)])]); await wait(q.tell ? 1900 : 800); if (me === token) resolve(miss === 0); };
      const wrong = () => { miss++; SP.fx('soft'); hint(); };
      const api = { q, right, wrong, hint, qa, me, k, get over() { return over; } };
      if (!isTap) {
        if (q.mode === 'give') { $('#play').remove(); return give(api); }
        return { memory, robot, sudoku, gotap, xqstar }[q.mode](api);
      }
      if (q.mode === 'tapcount') { let c = 0; $$('.tobj', qa).forEach(b => { b.onclick = () => { if (b.classList.contains('on')) return; b.classList.add('on'); b.insertAdjacentHTML('beforeend', `<b>${++c}</b>`); SP.say({ syl: R.SY[c] }); }; }); }
      if (q.mode === 'flash') { const show = $('#show'), run = () => { show.classList.remove('flash-off'); setTimeout(() => show.classList.add('flash-off'), 1700); }; setTimeout(run, 1500); show.classList.add('flash-off'); $('.opts').insertAdjacentHTML('afterend', '<button class="btn alt sm" id="look">再看一眼</button>'); $('#look').onclick = run; }
      if (q.options[0]?.as === 'text') { q.pickSound = true; q.options.forEach(o => { o.text = o.v; o.lang = 'zh'; }); } // 孩子还不识字，文字选项先听再选
      let step = 0, pickd = null; const opts = $$('.opt', qa);
      const choose = (b, o) => {
        if (over || b.classList.contains('no') || b.classList.contains('yes')) return;
        if (q.mode === 'order') { if (o.v === q.answer[step]) { b.classList.add('yes'); step++; SP.fx('tap'); if (R.SY[o.v]) SP.say({ syl: R.SY[o.v] }); if (step === q.answer.length) right(); } else wrong(); return; }
        if (o.v === q.answer) { b.classList.add('yes'); if (q.show.libs || q.libs) $('#show').innerHTML = A.goBoard(q.show.b, q.show.size, { marks: q.libs }); $('#show').classList.remove('flash-off'); return right(); }
        b.classList.add('no'); wrong(); if (q.mode === 'flash') $('#look').click();
        if (q.libs) $('#show').innerHTML = A.goBoard(q.show.b, q.show.size, { marks: q.libs });
        if (miss >= 2 || opts.length === 2) opts[q.options.findIndex(x => x.v === q.answer)].classList.add('tip');
      };
      opts.forEach((b, i) => { b.onclick = () => { const o = q.options[i];
        if (!q.pickSound) return choose(b, o);
        if (pickd === b) return choose(b, o); // 第一次点是听，第二次点是选
        opts.forEach(x => x.classList.toggle('sel', x === b)); pickd = b; $('#hint').textContent = '想选它，就再点一下。'; SP.say({ t: o.text, lang: o.lang }); }; });
    });
  }

  // ---- 特别玩法 ----
  function give({ q, right, wrong, qa }) {
    const objs = $$('.tobj', qa), on = () => objs.filter(b => b.classList.contains('on')).length;
    objs.forEach(b => { b.onclick = () => { b.classList.toggle('on'); SP.say({ syl: R.SY[on()] || 'yi1' }); if (!on()) SP.stop(); }; });
    $('#gave').onclick = () => { if (on() === q.answer) right(); else { wrong(); objs.forEach(b => b.classList.remove('on')); } };
  }
  function memory({ q, right, me }) {
    const n = q.options.length, box = $('#play'); let open = [], left = n / 2, busy = false;
    box.innerHTML = `<div class="cards" style="grid-template-columns:repeat(${n === 12 ? 4 : n / 2},auto)">${q.options.map((o, i) => `<button class="card down" data-i="${i}" aria-label="第 ${i + 1} 张牌">${R.option(o)}</button>`).join('')}</div>`;
    $$('.card', box).forEach((b, i) => { b.onclick = async () => {
      if (busy || !b.classList.contains('down')) return; b.classList.remove('down'); SP.fx('tap'); open.push([b, q.options[i]]); if (open.length < 2) return;
      busy = true; const [x, y] = open; open = [];
      if (x[1].v === y[1].v) { [x, y].forEach(z => z[0].classList.add('done')); SP.fx('good'); const c = Content.HANZI.flatMap(l => l.chars).find(z => z[0] === x[1].v); if (c) SP.say({ syl: Content.toKey(c[1]) }); if (!--left) right(); }
      else { await wait(1000); if (me !== token) return; [x, y].forEach(z => z[0].classList.add('down')); }
      busy = false; }; });
  }
  const ARROW = { U: 'M12 20V5M5 12l7-7 7 7', D: 'M12 4v15M5 12l7 7 7-7', L: 'M20 12H5M12 5l-7 7 7 7', R: 'M4 12h15M12 5l7 7-7 7' }, arrow = d => `<svg viewBox="0 0 24 24"><path d="${ARROW[d]}" fill="none" stroke="currentColor" stroke-width="3.500" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  function robot({ q, right, wrong, me }) {
    const box = $('#play'); let prog = [], at = q.from, trail = [], busy = false;
    const draw = now => {
      box.innerHTML = `<div class="robo"><div class="grid" style="grid-template-columns:repeat(${q.n},auto)">${Array.from({ length: q.n * q.n }, (_, i) => `<div class="cell ${trail.includes(i) ? 'trail' : ''}">${i === at ? A.robot() : i === q.to ? '⭐' : q.rocks.includes(i) ? '🪨' : ''}</div>`).join('')}</div><div class="panel"><div class="prog">${prog.map((d, i) => `<span class="${i === now ? 'now' : ''}">${arrow(d)}</span>`).join('')}</div><div class="keys"><i></i><button class="key" data-d="U" aria-label="上">${arrow('U')}</button><i></i><button class="key" data-d="L" aria-label="左">${arrow('L')}</button><button class="key" data-d="D" aria-label="下">${arrow('D')}</button><button class="key" data-d="R" aria-label="右">${arrow('R')}</button></div><div class="row"><button class="btn alt sm" id="del" aria-label="删掉一步">${A.icon('undo')}</button><button class="go" id="run">开始</button></div></div></div>`;
      $$('[data-d]', box).forEach(b => { b.onclick = () => { if (busy || prog.length >= q.max) return; prog.push(b.dataset.d); SP.fx('tap'); draw(); }; });
      $('#del').onclick = () => { if (!busy) { prog.pop(); draw(); } };
      $('#run').onclick = async () => {
        if (busy || !prog.length) return; busy = true; at = q.from; trail = [at]; draw(0);
        for (let i = 0; i < prog.length; i++) { await wait(420); if (me !== token) return; const t = L.walk(q.n, at, prog[i]); if (t < 0 || q.rocks.includes(t)) break; at = t; trail.push(t); SP.fx('tap'); draw(i); if (at === q.to) return right(); }
        await wait(500); if (me !== token) return; at = q.from; trail = []; busy = false; wrong(); draw();
      };
    };
    draw();
  }
  function sudoku({ q, right, wrong }) {
    const g = q.grid.slice(), box = $('#play'); let sel = g.indexOf(-1), bad = -1;
    const draw = () => {
      box.innerHTML = `<div class="robo"><div class="grid sud" style="grid-template-columns:repeat(4,auto)">${g.map((v, i) => `<button class="cell ${q.grid[i] < 0 ? 'free' : ''} ${i === sel ? 'sel' : ''} ${i === bad ? 'bad' : ''}" data-i="${i}" aria-label="第 ${(i >> 2) + 1} 行第 ${i % 4 + 1} 格">${v < 0 ? '' : q.pics[v]}</button>`).join('')}</div><div class="opts" style="max-width:250px">${q.pics.map((p, v) => `<button class="opt" data-v="${v}" style="min-width:88px;min-height:84px"><span class="pic" style="font-size:46px">${p}</span></button>`).join('')}</div></div>`;
      $$('[data-i]', box).forEach(b => { b.onclick = () => { const i = +b.dataset.i; if (g[i] < 0) { sel = i; bad = -1; draw(); } }; });
      $$('[data-v]', box).forEach(b => { b.onclick = () => { if (sel < 0) return; const v = +b.dataset.v; if (q.answer[sel] === v) { g[sel] = v; bad = -1; SP.fx('good'); sel = g.indexOf(-1); draw(); if (sel < 0) right(); } else { bad = sel; draw(); wrong(); } }; });
    };
    draw();
  }
  function gotap(a) {
    const { q, right, wrong } = a, box = $('#play'); let b = q.b;
    const draw = o => { box.innerHTML = A.goBoard(b, q.size, { ring: b === q.b ? q.target : [], ...o }); $('.board', box).style.height = 'min(46vh,420px)'; $$('[data-i]', box).forEach(c => { c.onclick = () => { if (a.over || b !== q.b) return; const i = +c.dataset.i; if (b[i]) return; if (i === q.answer) { b = G.play(q.b, q.size, i, 1, -1).board; SP.fx('stone'); draw({ last: i }); right(); } else { wrong(); draw({ hint: q.answer }); } }; }); };
    draw({});
  }
  function xqstar(a) {
    const { q, right } = a, box = $('#play'), b = Array(90).fill(''); let at = q.start, stars = q.stars.slice(), steps = 0; b[at] = q.piece;
    const draw = last => { box.innerHTML = `<div class="robo">${A.xqBoard(b, { sel: at, dots: X.reach(b, at), stars, last })}<div class="panel"><button class="btn alt sm" id="redo">${A.icon('again')}回到开头</button></div></div>`; $('.board', box).style.height = 'min(56vh,560px)';
      $('#redo').onclick = () => { if (a.over) return; b[at] = ''; at = q.start; b[at] = q.piece; stars = q.stars.slice(); steps = 0; draw(); };
      $$('[data-i]', box).forEach(c => { c.onclick = () => { const t = +c.dataset.i; if (a.over || t === at) return; if (!X.reach(b, at).includes(t)) { SP.fx('soft'); a.hint(steps % 3 === 0); return; } const from = at; b[at] = ''; at = t; b[at] = q.piece; steps++; SP.fx('stone'); if (stars.includes(t)) { stars = stars.filter(s => s !== t); SP.fx('good'); } draw([from]); if (!stars.length) right(); }; }); };
    draw();
  }

  // ---- 双人合作：两个人轮流，各做适合自己的题 ----
  const COOP = ['math', 'pinyin', 'hanzi', 'logic', 'en', 'no'];
  function coopMenu() {
    screen('coop', `<main class="page" style="--c:#c4482e"><div class="top">${backBtn()}<h1>双人合作</h1></div><div class="wrap"><nav class="isles" style="margin:0;grid-template-columns:repeat(auto-fill,minmax(150px,1fr))">${COOP.map(id => `<button data-sub="${id}">${A.isle(id)}<span class="sign">${SUBJECTS.find(s => s.id === id).name}</span></button>`).join('')}</nav></div></main>`);
    $('#back').onclick = home; $$('[data-sub]').forEach(b => { b.onclick = () => coopStart(b.dataset.sub); });
    SP.say(zh('两个人轮流答题，一起赢！选一个小岛吧。'));
  }
  function coopStart(sub) {
    const one = k => { let l = recommended(k, sub); if (sub === 'logic' && ['memory', 'robot', 'sudoku'].includes(l.kind)) l = LEVELS.logic[Math.floor(rnd() * 3)]; return plan(k, sub, l, 5); };
    const a = one(S.kids.a), b = one(S.kids.b); round({ sub, plan: a.flatMap((x, i) => [x, b[i]]), coop: sub });
  }

  // ---- 围棋对弈 ----
  const RIVAL = [['小鸡', 5], ['小狐', 6], ['大熊', 7]];
  const rivalSeg = lv => `<div class="seg" role="group" aria-label="对手">${RIVAL.map((r, i) => `<button data-lv="${i + 1}" aria-pressed="${lv === i + 1}">${r[0]}</button>`).join('')}</div>`;
  function goDuel(level) {
    const k = kid(), n = level.size; let lv = k.duel[level.id]?.lv || 1, b, ko, got, last, hist, turn, over, msg, hint;
    const me = screen('duel', `<main class="page"><div class="top" style="--c:#37474f">${backBtn()}<h1>${level.name}</h1></div><div class="duel"><div id="bd"></div><div class="panel" id="pn"></div></div></main>`);
    $('#back').onclick = () => levels('go');
    const reset = () => { b = Array(n * n).fill(0); ko = -1; got = [0, 0, 0]; last = null; hist = []; turn = 1; over = false; hint = null; msg = `你下黑棋。先吃到 ${level.goal} 颗白棋就赢！`; draw(); SP.say(zh(msg)); };
    const say = t => { msg = t; SP.say(zh(t)); };
    const danger = () => { const o = []; b.forEach((v, i) => { if (v === 1 && G.group(b, n, i).libs.length === 1) o.push(i); }); return o; };
    function draw() {
      if (me !== token) return;
      $('#bd').innerHTML = A.goBoard(b, n, { last, ring: over ? [] : danger(), hint });
      $('#pn').innerHTML = `${A.monster(RIVAL[lv - 1][1], over === 1)}<p>${msg}</p><div class="score"><span><i class="dot"></i>${got[1]}</span><span><i class="dot w"></i>${got[2]}</span></div>${rivalSeg(lv)}<div class="row"><button class="btn alt sm" id="un">${A.icon('undo')}退一步</button><button class="btn alt sm" id="hi">${A.icon('bulb')}提示</button><button class="btn sm" id="re">${over ? '再来一盘' : '重新开始'}</button></div>`;
      $$('#bd [data-i]').forEach(c => { c.onclick = () => put(+c.dataset.i); });
      $('#un').onclick = () => { if (turn === 1 || over) { const h = hist.pop(); if (h) { [b, ko, got, last] = h; turn = 1; over = false; hint = null; msg = '退回来了，再想想。'; draw(); } } };
      $('#hi').onclick = () => { if (over || turn !== 1) return; hint = G.best(b, n, 1, ko, 3); const p = hint >= 0 && G.play(b, n, hint, 1, ko); say(!p ? '没有地方可以下了。' : p.captured.length ? '下在绿点，可以吃掉白棋！' : danger().length ? '有黑棋只剩一口气，看看绿点。' : '绿点这里不错，气比较多。'); draw(); };
      $('#re').onclick = reset;
      $$('[data-lv]').forEach(x => { x.onclick = () => { lv = +x.dataset.lv; (k.duel[level.id] ||= { lv: 1, win: 0 }).lv = lv; save(); reset(); }; });
    }
    function apply(i, c) { const p = G.play(b, n, i, c, ko); if (!p) return null; b = p.board; ko = p.ko; last = i; got[c] += p.captured.length; SP.fx('stone'); return p; }
    async function put(i) {
      if (over || turn !== 1 || b[i]) return; const snap = [b, ko, got.slice(), last], p = apply(i, 1);
      if (!p) { SP.fx('soft'); say('这里没有气，不能下。'); return draw(); }
      hist.push(snap); hint = null; turn = 2; if (p.captured.length) SP.fx('good'); if (check()) return; draw(); await wait(750); if (me !== token || turn !== 2) return;
      const m = G.best(b, n, 2, ko, lv); if (m < 0) { turn = 1; return end(); }
      const r = apply(m, 2); turn = 1; if (check()) return;
      if (r.captured.length) say(`白棋吃了 ${r.captured.length} 颗。小心红圈的棋。`); else if (danger().length) say('小心！红圈的棋只剩一口气了。'); else if (b.some((v, j) => v === 2 && G.group(b, n, j).libs.length === 1)) say('找一找，有白棋只剩一口气！'); else msg = '轮到你了。';
      if (!G.moves(b, n, 1, ko).length) return end(); draw();
    }
    function check() { if (got[1] >= level.goal || got[2] >= level.goal) { end(); return true; } return false; }
    function end() { over = got[1] > got[2] ? 1 : got[1] < got[2] ? 2 : 3; const d = (k.duel[level.id] ||= { lv, win: 0 }); if (over === 1) { d.win++; k.stars += lv; k.best[level.id] = Math.max(starsOf(k, level.id), lv); SP.fx('win'); } save(); say(over === 1 ? `你赢啦！吃到了 ${got[1]} 颗。${lv < 3 && d.win > 1 ? '试试更厉害的对手吧。' : ''}` : over === 2 ? '这盘对手赢了。点退一步，看看哪里可以换个下法。' : '不分胜负，握握手！'); draw(); }
    reset();
  }

  // ---- 象棋对弈 ----
  function xqDuel() {
    const k = kid(); let lv = k.duel.xq?.lv || 1, b, red, sel, last, hist, over, msg, hint, seen;
    const me = screen('duel', `<main class="page"><div class="top" style="--c:#a5672b">${backBtn()}<h1>跟电脑下象棋</h1></div><div class="duel"><div id="bd"></div><div class="panel" id="pn"></div></div></main>`);
    $('#back').onclick = () => levels('xiangqi');
    const say = t => { msg = t; SP.say(zh(t)); };
    const reset = () => { b = X.parse(X.START); red = true; sel = -1; last = null; hist = []; over = null; hint = null; seen = []; say('你走红棋。点一个棋子，再点蓝色圆点。'); draw(); };
    function draw() {
      if (me !== token) return;
      $('#bd').innerHTML = A.xqBoard(b, { sel, last, hint, dots: sel >= 0 ? X.movesFrom(b, sel) : [] });
      $('#pn').innerHTML = `${A.monster(RIVAL[lv - 1][1], over === 'red')}<p>${msg}</p>${rivalSeg(lv)}<div class="row"><button class="btn alt sm" id="un">${A.icon('undo')}退一步</button><button class="btn alt sm" id="hi">${A.icon('bulb')}提示</button><button class="btn sm" id="re">${over ? '再来一盘' : '重新开始'}</button></div>`;
      $$('#bd [data-i]').forEach(c => { c.onclick = () => tap(+c.dataset.i); });
      $('#un').onclick = () => { if (!red && !over) return; const h = hist.pop(); if (h) { [b, last] = h; red = true; over = null; sel = -1; hint = null; msg = '退回来了，再想想。'; draw(); } };
      $('#hi').onclick = () => { if (over || !red) return; const m = X.best(b, true, 3); hint = m; sel = m[0]; say(b[m[1]] ? `用${X.NAMES[b[m[0]]]}吃掉${X.NAMES[b[m[1]]]}！` : `试试走${X.NAMES[b[m[0]]]}。`); draw(); };
      $('#re').onclick = reset;
      $$('[data-lv]').forEach(x => { x.onclick = () => { lv = +x.dataset.lv; (k.duel.xq ||= { lv: 1, win: 0 }).lv = lv; save(); reset(); }; });
    }
    async function tap(i) {
      if (over || !red) return;
      if (b[i] && X.isRed(b[i])) { sel = i; hint = null; SP.fx('tap'); const info = L.PIECES.find(p => p[3] === b[i]); if (!X.movesFrom(b, i).length) say(`${X.NAMES[b[i]]}现在走不了。`); else msg = `${info[0]}：${info[2]}`; return draw(); }
      if (sel < 0 || !X.movesFrom(b, sel).includes(i)) { if (sel >= 0) { SP.fx('soft'); say(X.reach(b, sel).includes(i) ? '这样走，帅会被吃掉。' : '走不到那里，看看蓝色圆点。'); draw(); } return; }
      hist.push([b, last]); const ate = b[i]; b = X.move(b, [sel, i]); last = [sel, i]; sel = -1; hint = null; red = false; SP.fx('stone'); if (ate) SP.fx('good');
      if (finishIf()) return; msg = X.inCheck(b, false) ? '将军！' : '对手在想……'; if (msg === '将军！') SP.say(zh(msg)); draw(); await wait(750); if (me !== token || red || over) return;
      const m = X.best(b, false, lv, rnd, seen.slice(-6)), eaten = b[m[1]]; b = X.move(b, m); seen.push(b.join(',')); last = m; red = true; SP.fx('stone');
      if (finishIf()) return; if (X.inCheck(b, true)) say('小心，对手将军了！先保护帅。'); else if (eaten) say(`对手吃了${X.NAMES[eaten]}。轮到你了。`); else msg = '轮到你了。'; draw();
    }
    function finishIf() {
      const w = X.winner(b, red), draws = seen.filter(s => s === b.join(',')).length >= 3 || hist.length > 120; if (!w && !draws) return false;
      over = w || 'draw'; const d = (k.duel.xq ||= { lv, win: 0 }); if (w === 'red') { d.win++; k.stars += lv * 2; k.best.xq5 = Math.max(starsOf(k, 'xq5'), lv); SP.fx('win'); } save();
      say(w === 'red' ? '将死啦，你赢了！' : w ? '这盘对手赢了。点退一步，看看能不能换个走法。' : '和棋，握握手！'); draw(); return true;
    }
    reset();
  }

  // ---- 故事屋 ----
  const storyMax = k => { const s = recommended(k, 'math').stage; return s <= 4 ? 5 : s <= 6 ? 10 : 20; };
  const storyChars = k => { const c = Content.HANZI.flatMap(l => l.chars).map(x => x[0]), seen = c.filter(x => k.items['hz:' + x]); return (seen.length >= 4 ? seen : c.slice(10, 19).concat(c.slice(19, 24))).slice(-24); };
  function tales() {
    const aiOn = S.set.ai && window.AI.on;
    const t = screen('tale', `<main class="tale"><div class="top">${backBtn()}<h1>故事屋</h1></div><div class="wrap"><p class="text">今天去哪里冒险？</p><div class="themes">${window.AI.THEMES.map((x, i) => `<button data-t="${i}"><em>${x[0]}</em>${x[1]}</button>`).join('')}</div><p class="note">${aiOn ? '故事由 Claude 现场编写，每次都不一样。' : window.AI.on ? '现在讲的是内置故事。' : '这里不能连接 Claude，讲的是内置故事。'}</p>${!S.set.ai && window.AI.on ? '<button class="btn alt sm" id="on">家长打开 AI 故事</button>' : ''}</div></main>`);
    $('#back').onclick = home; SP.say(zh('今天去哪里冒险？'));
    $('#on')?.addEventListener('click', async () => { if (await gate('打开后，故事由 Claude 现场编写。只会发送算术范围和认过的字，不发送孩子的名字。')) { S.set.ai = true; save(); if (t === token) tales(); } });
    $$('[data-t]').forEach(b => { b.onclick = () => tell(window.AI.THEMES[+b.dataset.t]); });
    window.AI.ready.then(ok => { if (ok && t === token && !aiOn && !$('#on') && !S.set.ai) tales(); });
  }
  async function tell(theme) {
    const k = kid(), max = storyMax(k), chars = storyChars(k); let s = null, note = '';
    const me = screen('tale', `<main class="tale"><div class="top">${backBtn()}<h1>${theme[1]}</h1></div><div class="wrap"><div class="scene">${theme[0]}</div><p class="text">故事正在写，等一等……</p></div></main>`);
    $('#back').onclick = tales;
    if (S.set.ai && window.AI.on) {
      SP.say(zh('故事正在写，等一等。')); const ac = new AbortController(), timer = setTimeout(() => ac.abort(), 60000);
      try { s = await window.AI.story(theme, max, chars, ac.signal); } catch (e) { note = e?.code === 'rate_limited' ? 'AI 用得有点多，先听一个内置故事。' : ''; }
      clearTimeout(timer); if (me !== token) return; if (!s && !note) note = 'AI 故事没有写好，先听一个内置故事。';
    }
    s ||= window.AI.localStory(theme, max, chars, rnd);
    for (let i = 0; i < s.pages.length; i++) {
      const p = s.pages[i];
      await new Promise(next => {
        $('.tale').innerHTML = `<div class="top">${backBtn()}<h1>${esc(s.title)}</h1><span>${i + 1} / ${s.pages.length}</span></div><div class="wrap" id="qa"><div class="scene">${esc(p.scene)}</div><p class="text">${esc(p.text)}</p><div class="row"><button class="round" id="hear" style="color:var(--ink)" aria-label="再听一次">${A.icon('sound')}</button><button class="btn" id="nx">${p.q ? '回答问题' : '翻页'}</button></div>${note && !i ? `<p class="note">${note}</p>` : ''}</div>`;
        $('#back').onclick = tales; const talk = () => SP.say(zh(p.text)); talk(); $('#hear').onclick = talk; $('#nx').onclick = next;
      });
      if (me !== token) return; if (!p.q) continue;
      let q; if (p.q.type === 'math') { const m = p.q, near = Q.shuffle(rnd, [m.ans - 2, m.ans - 1, m.ans + 1, m.ans + 2].filter(v => v >= 0)).slice(0, 2); q = { mode: 'choice', say: m.ask, show: { kind: 'expr', a: m.a, b: m.b, op: m.op === '+' ? '+' : '−', pics: m.a + m.b <= 12 }, options: Q.shuffle(rnd, [m.ans, ...near]).map(v => ({ v, as: 'num' })), answer: m.ans, hint: '数一数图里的东西。' }; }
      else { const lvl = LEVELS.hanzi.find(l => l.chars.some(c => c[0] === p.q.char)), c = lvl.chars.find(x => x[0] === p.q.char), syl = { syl: Content.toKey(c[1]), t: c[0] }; q = { mode: 'choice', say: '找出故事里的这个字。', speak: [zh('找一找，哪个是'), syl], show: { kind: 'ear' }, options: Q.shuffle(rnd, [c, ...Q.shuffle(rnd, lvl.chars.filter(x => x !== c)).slice(0, 2)]).map(x => ({ v: x[0], as: 'hz' })), answer: c[0], hint: c[3].split(' ').join('、'), hintSpeak: [syl, ...c[3].split(' ').map(word => ({ word }))] }; }
      await ask(q, k, me, ''); if (me !== token) return;
    }
    k.stars += 2; save(); screen('tale', `<main class="tale"><div class="top">${backBtn()}<h1>${esc(s.title)}</h1></div><div class="wrap"><div class="scene">${theme[0]}🌙</div><p class="text">故事讲完啦。你最喜欢哪一段？讲给爸爸妈妈听。</p><div class="row"><button class="btn" id="more">再听一个</button></div></div></main>`);
    SP.fx('win'); SP.say(zh('故事讲完啦。你最喜欢哪一段？讲给爸爸妈妈听。')); $('#back').onclick = home; $('#more').onclick = () => rest(tales);
  }

  function gallery() {
    const k = kid(), b = k.theme === 'battle', got = k.got[k.theme], n = b ? 8 : A.PICS.length;
    screen('gallery', `<main class="page" style="--c:#0a4452"><div class="top">${backBtn()}<h1>${b ? '我的怪兽朋友' : '我的画'}</h1></div><div class="wrap"><div class="gal" ${b ? '' : 'style="grid-template-columns:repeat(auto-fill,minmax(min(100%,240px),1fr))"'}>${Array.from({ length: n }, (_, i) => { const has = got.includes(i); return `<figure class="${has ? '' : 'lock'}">${b ? A.monster(i, true) : A.painting(i, has ? 99 : 0)}<figcaption>${has ? (b ? A.MNAMES[i] : A.PICS[i].name) : '还没遇到'}</figcaption></figure>`; }).join('')}</div></div></main>`);
    $('#back').onclick = home; SP.say(zh(got.length ? `你已经收集了 ${got.length} 个。` : '去小岛玩一轮，就能收集第一个。'));
  }

  // ---- 家长区 ----
  function summary(k) { // 发给 AI 的全部内容就是这些
    const levels = [], weak = [];
    for (const s of SUBJECTS) for (const l of LEVELS[s.id]) { const t = k.stat[l.id]; if (t) levels.push({ subject: s.name, level: l.name, n: t.n, right: +(t.ok / t.n).toFixed(2) }); }
    for (const [id, i] of Object.entries(k.items)) if (i.n >= 2 && i.ok / i.n < 0.6) weak.push(id.replace(/^(\w+):/, (_, p) => ({ py: '拼音 ', tone: '声调 ', blend: '拼读 ', hz: '汉字 ', en: '英语 ', no: '挪威语 ' }[p] || '')));
    return { levels, weak: weak.slice(0, 20) };
  }
  function parent() {
    const vo = l => { const v = SP.voice(l); return v ? esc(v.name) : SP.claude ? '设备上没有，改用 Claude 朗读' : '没有找到'; };
    const me = screen('parent', `<main class="page"><div class="top">${backBtn()}<h1>家长区</h1></div><div class="wrap par">
      <section><h2>学习进度</h2><div class="two">${['a', 'b'].map(i => { const k = S.kids[i], sm = summary(k), mins = Math.round((k.time[today()] || 0) / 60), week = Math.round(Object.entries(k.time).filter(([d]) => new Date(d + 'T12:00') > Date.now() - 7 * 864e5).reduce((n, [, v]) => n + v, 0) / 60);
        return `<div class="panelk"><h3 style="font-size:24px">${esc(k.name)}</h3><p>今天 ${mins} 分钟，最近 7 天 ${week} 分钟，共 ${k.stars} 颗星</p>${SUBJECTS.map(s => { const ls = LEVELS[s.id], g = ls.reduce((n, l) => n + starsOf(k, l.id), 0), st = ls.reduce((o, l) => { const t = k.stat[l.id]; if (t) { o.n += t.n; o.ok += t.ok; } return o; }, { n: 0, ok: 0 }); return `<div class="sub"><span>${s.name}</span><span class="bar2"><i style="width:${g / ls.length / 3 * 100}%;--k:${s.color}"></i></span><small>${st.n ? `${st.n} 题 对 ${Math.round(st.ok / st.n * 100)}%` : '还没玩'}</small></div>`; }).join('')}<p style="margin:10px 0 0">${sm.weak.length ? `可以多复习：${sm.weak.slice(0, 8).join('、')}` : '暂时没有总是出错的内容。'}</p></div>`; }).join('')}</div></section>
      <section><h2>AI 学习小结</h2><p>由 Claude 根据答题统计写一段建议。发送的内容只有下面这些，没有名字、年龄和使用时间。</p><details><summary>查看将要发送的内容</summary><pre>${esc(JSON.stringify(summary(kid()), null, 1))}</pre></details><div class="row" style="justify-content:flex-start"><button class="btn sm" id="rep">写${esc(kid().name)}的小结</button></div><div class="out" id="out" hidden></div></section>
      <section><h2>设置</h2><div class="two"><div class="panelk">${['a', 'b'].map((i, n) => `<label class="f">第${n ? '二' : '一'}个孩子的名字<input id="name-${i}" maxlength="8" value="${esc(S.kids[i].name)}"></label><label class="f">喜欢的玩法<select id="theme-${i}"><option value="paint" ${S.kids[i].theme === 'paint' ? 'selected' : ''}>画画：答对就涂上一块颜色</option><option value="battle" ${S.kids[i].theme === 'battle' ? 'selected' : ''}>打怪：答对就发射一次，每轮更短</option></select></label>`).join('')}</div>
      <div class="panelk"><label class="f">每天玩多久后提醒休息<select id="limit">${[[10, '10 分钟'], [15, '15 分钟'], [20, '20 分钟'], [30, '30 分钟'], [0, '不提醒']].map(([v, t]) => `<option value="${v}" ${S.set.limit === v ? 'selected' : ''}>${t}</option>`).join('')}</select></label><label class="f">朗读速度<select id="rate">${[[0.7, '慢'], [0.85, '正常偏慢'], [1, '正常']].map(([v, t]) => `<option value="${v}" ${S.set.rate === v ? 'selected' : ''}>${t}</option>`).join('')}</select></label><label class="f">音效<select id="mute"><option value="0">打开</option><option value="1" ${S.set.mute ? 'selected' : ''}>关闭</option></select></label><label class="f">AI 故事<select id="ai"><option value="0">关闭，只讲内置故事</option><option value="1" ${S.set.ai ? 'selected' : ''}>打开，由 Claude 编写</option></select></label></div></div></section>
      <section><h2>声音检查</h2><p>拼音和汉字用真人录音。题目和外语由设备朗读，请点一下听听是否清楚。</p><div class="row" style="justify-content:flex-start">${[['zh', '你好，我们一起玩吧。', '中文'], ['en', 'Good morning!', '英语'], ['no', 'God morgen! Jeg liker snø.', '挪威语']].map(v => `<button class="btn alt sm" data-v="${v[0]}" data-t="${v[1]}">${A.icon('sound')}${v[2]}</button>`).join('')}</div><p style="margin-top:12px">中文：${vo('zh')}。英语：${vo('en')}。挪威语：${vo('no')}。缺少的声音可以在设备设置的“辅助功能、朗读内容”里下载。</p></section>
      <section><h2>备份和换设备</h2><p>进度只存在这台设备的浏览器里，清除浏览器数据会丢失。换设备时，复制下面的文字，到新设备上粘贴后点恢复。</p><label class="f">进度文字<textarea id="bk" rows="3" spellcheck="false"></textarea></label><div class="row" style="justify-content:flex-start"><button class="btn alt sm" id="copy">复制进度</button><button class="btn alt sm" id="load">恢复进度</button><button class="btn alt sm" id="wipe">清空全部进度</button></div><p id="bkm" aria-live="polite" style="margin-top:10px"></p></section>
      <section><h2>隐私和素材来源</h2><p>游戏不需要注册，不录音，不拍照，也不统计使用情况。答题、复习安排和下棋对手都在设备上运行。只有打开 AI 故事、点击学习小结，或设备缺少某种声音时，相应的文字才会发送给 Claude。</p><p>拼音和词语录音：Audio-CMN，Chen Wang、Yue Tan、Nicolas Vion、Hugo Pierre Lopez，CC BY-SA 4.0，已剪辑音量和静音。笔顺：Hanzi Writer（MIT）和 Arphic 字形数据（Arphic Public License）。字体：站酷快乐体、Playpen Sans（SIL OFL）。</p></section></div></main>`);
    $('#back').onclick = home; const on = (id, f) => { $('#' + id).onchange = e => { f(e.target.value); save(); }; };
    for (const i of ['a', 'b']) { $('#name-' + i).oninput = e => { S.kids[i].name = e.target.value.trim() || (i === 'a' ? '大宝' : '小宝'); save(); }; on('theme-' + i, v => { S.kids[i].theme = v; }); }
    on('limit', v => { S.set.limit = +v; }); on('rate', v => { S.set.rate = SP.opt.rate = +v; }); on('mute', v => { S.set.mute = SP.opt.mute = v === '1'; }); on('ai', v => { S.set.ai = v === '1'; });
    $$('[data-v]').forEach(b => { b.onclick = () => SP.say({ t: b.dataset.t, lang: b.dataset.v }); });
    $('#rep').onclick = async () => { const o = $('#out'); o.hidden = false; const d = summary(kid());
      if (!d.levels.length) { o.textContent = '还没有答题记录。先让孩子玩几轮，再来看小结。'; return; }
      if (!window.AI.on) { o.textContent = '这里不能连接 Claude。请在 claude.ai 里打开这个游戏使用 AI 小结。'; return; }
      $('#rep').disabled = true; o.textContent = '正在写……'; try { const t = await window.AI.report(d, x => { if (me === token) o.textContent = x; }); if (me === token) o.textContent = t; } catch (e) { if (me === token) o.textContent = e?.code === 'rate_limited' ? '今天用得有点多，请过一会儿再试。' : '小结没有写成，请再试一次。'; } if (me === token) $('#rep').disabled = false; };
    const tip = t => { $('#bkm').textContent = t; };
    $('#copy').onclick = async () => { const t = JSON.stringify(S); $('#bk').value = t; try { await navigator.clipboard.writeText(t); tip('已复制。'); } catch { $('#bk').select(); tip('请手动复制上面的文字。'); } };
    $('#load').onclick = () => { let o = null; try { o = tidy(JSON.parse($('#bk').value)); } catch {} if (!o) return tip('这段文字不完整，没有改动现有进度。'); S = o; save(); applySet(); parent(); $('#bkm').textContent = '进度已恢复。'; };
    $('#wipe').onclick = async () => { if (await gate('两个孩子的进度都会清空，不能找回。')) { S = fresh(); save(); applySet(); parent(); } };
  }

  // ---- 启动 ----
  const applySet = () => { SP.opt.rate = S.set.rate; SP.opt.mute = S.set.mute; };
  function boot(state) {
    let o = null; try { o = tidy(JSON.parse(localStorage.getItem(KEY))); } catch {}
    S = o || tidy(state && state.S) || fresh(); applySet(); home();
    window.claude?.use?.('tts').then(t => { if (t) SP.setClaude(t); }).catch(() => {});
  }
  addEventListener('pointerdown', () => SP.unlock(), { once: true });
  window.__game = { get S() { return S; }, set S(v) { S = v; }, start, plan, home, levels, parent, tales, coopStart, ask };
  const hot = window.claude?.hot; hot?.snapshot?.(() => ({ S }));
  if (hot?.ready) hot.ready(boot); else boot(hot?.data);
})();
