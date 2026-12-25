(function () {
  'use strict';
  const M = self.MUSIC, SF = self.STAFF, A = self.SND, LS = self.LESSON, T = self.LINES, { rnd, pick, shuffle } = LS;
  const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)], app = $('#app');
  const SPEED = self.__fast ? .05 : 1; // 自动测试时加快

  // ---------- 存档：只在这台设备的浏览器里 ----------
  const KEY = 'xiaoniaoqin1', fresh = () => ({ cur: 0, unlock: false, p: [{ name: '大宝', kind: 'cloud', done: {}, miss: {}, songs: {}, tune: [] }, { name: '小宝', kind: 'flower', done: {}, miss: {}, songs: {}, tune: [] }] });
  let db = fresh(); try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && s.p?.length === 2) db = { ...db, ...s }; } catch { }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch { } };
  const me = () => db.p[db.cur];

  // ---------- 换页面时，旧页面没做完的事全部作废 ----------
  let tok = 0; const never = new Promise(() => { });
  const wait = ms => { const t = tok; return new Promise(r => setTimeout(() => t === tok && r(), ms * SPEED)); };
  const say = async (...k) => { const t = tok; await A.say(...k); return t === tok ? undefined : never; };
  const cheer = () => A.say('good' + (1 + rnd(5)));

  // ---------- 图标 ----------
  const I = {
    back: '<path d="M27 9 13 22l14 13"/>', say: '<path d="M8 17v10h7l10 8V9L15 17zM31 16q4 6 0 12M36 11q8 11 0 22"/>', next: '<path d="M16 9l14 13-14 13"/>', play: '<path d="M14 8l21 14-21 14z" fill="currentColor"/>',
    ear: '<path d="M14 20a9 9 0 1 1 18 0c0 7-7 7-7 13 0 5-7 6-9 1M19 20a4 4 0 1 1 8 0"/>', home: '<path d="M8 21 22 9l14 12M12 19v16h20V19"/>', bin: '<path d="M10 13h24M18 13V8h8v5M13 13l2 23h14l2-23"/>', hand: '<path d="M14 24V13a3 3 0 0 1 6 0v8-13a3 3 0 0 1 6 0v13-9a3 3 0 0 1 6 0v14q0 11-10 11-6 0-10-7l-5-8q3-4 7 0z"/>',
    undo: '<path d="M14 10 7 17l7 7M8 17h17a8 8 0 0 1 0 17h-8"/>', two: '<circle cx="14" cy="14" r="6"/><circle cx="31" cy="14" r="6"/><path d="M4 36q0-12 10-12t10 12M24 28q3-4 7-4 10 0 10 12"/>'
  };
  const ic = k => `<svg class="ic" viewBox="0 0 44 44" aria-hidden="true">${I[k]}</svg>`;
  const btn = (id, icon, label, cls = '') => `<button id="${id}" class="rb ${cls}" aria-label="${label}">${ic(icon)}</button>`;
  const art = k => `<svg class="art" viewBox="0 0 32 32" aria-hidden="true">${self.ART[k]}</svg>`;
  // 站着的小鸟，c 是颜色
  const bird = (c, x = '') => `<svg class="bird ${x}" viewBox="0 0 120 110" aria-hidden="true"><path d="M52 92v14M68 92v14" stroke="#ff9a1f" stroke-width="5" stroke-linecap="round"/><path d="M92 62l26-16-3 17 5 9-24 5z" fill="${c}" stroke="#2b2350" stroke-width="4" stroke-linejoin="round"/><ellipse cx="60" cy="58" rx="44" ry="37" transform="rotate(-10 60 58)" fill="${c}" stroke="#2b2350" stroke-width="4"/><ellipse cx="50" cy="72" rx="23" ry="17" fill="#fff" opacity=".55"/><path d="M62 54q14 25 30 0" fill="#fff" fill-opacity=".35" stroke="#2b2350" stroke-width="4" stroke-linecap="round"/><path d="M20 48 3 55l18 9z" fill="#ff9a1f" stroke="#2b2350" stroke-width="4" stroke-linejoin="round"/><circle cx="36" cy="44" r="10" fill="#fff"/><circle cx="33" cy="45" r="5.5" fill="#2b2350"/><path d="M56 22q2-14 12-15-2 8 2 13" fill="${c}" stroke="#2b2350" stroke-width="4" stroke-linejoin="round"/></svg>`;
  const stairs = up => `<svg class="art" viewBox="0 0 120 100"><path d="${up ? 'M4 96V80h28V60h28V40h28V20h28v76z' : 'M4 96V20h28v20h28v20h28v20h28v16z'}" fill="#fff" stroke="#2b2350" stroke-width="4" stroke-linejoin="round"/><path d="${up ? 'M14 62 70 12M52 12h18v18' : 'M50 12l56 50M106 44v18H88'}" fill="none" stroke="#e23b3f" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  const ARTS = { hi: () => bird(M.COLORS[4]), lo: () => art('bear'), long: () => art('locomotive'), short: () => art('frog'), up: () => stairs(1), dn: () => stairs(0), q: () => art('cat'), e: () => art('rabbit-face'), h: () => art('elephant'), r: () => art('sleeping-face') };
  const ANAME = { hi: '小鸟', lo: '大熊', long: '火车', short: '青蛙', up: '上楼', dn: '下楼' };
  function sound(k) { // 返回大概多长
    const t = A.now() + .05, seq = (a, d, len) => (a.forEach((m, i) => A.play(m, { at: t + i * d, len })), a.length * d * 1000 + 300);
    return { hi: () => seq([84, 88, 91, 88], .26, .4), lo: () => seq([40, 43, 36], .5, .8), long: () => seq([67], 2.6, 2.6), short: () => seq([67], .5, .09), up: () => seq([60, 62, 64, 65, 67], .32, .4), dn: () => seq([67, 65, 64, 62, 60], .32, .4) }[k]();
  }

  // ---------- 钢琴 ----------
  function Piano(el, o = {}) {
    const lo = o.lo ?? 60, hi = o.hi ?? 72, whites = []; for (let m = lo; m <= hi; m++) if (!M.isBlack(m)) whites.push(m);
    const w = 100 / whites.length, keys = {};
    el.className = 'pn'; el.innerHTML = '<div class="kb"></div>'; const kb = el.firstChild;
    whites.forEach((m, i) => { kb.insertAdjacentHTML('beforeend', `<div class="k wk" role="button" aria-label="${M.NAMES[M.idx(m)]}" data-m="${m}" style="left:${i * w}%;width:${w}%;--c:${M.COLORS[M.idx(m)]}"><i>${o.names === false ? '' : M.NAMES[M.idx(m)]}</i><b></b></div>`); });
    whites.forEach((m, i) => { if (M.isBlack(m + 1) && m + 1 <= hi) kb.insertAdjacentHTML('beforeend', `<div class="k bk" role="button" aria-label="黑键" data-m="${m + 1}" style="left:${(i + 1) * w - w * .3}%;width:${w * .6}%"></div>`); });
    $$('.k', kb).forEach(k => keys[k.dataset.m] = k);
    const api = {
      on: null, keys, lo, hi,
      light: (m, c = 'lit') => keys[m]?.classList.add(c), dark: (c = 'lit') => $$('.' + c, kb).forEach(k => k.classList.remove(c)),
      fingers: (ms, left) => { $$('.k b', kb).forEach(b => b.textContent = ''); ms.forEach((m, i) => { const b = $('b', keys[m]); if (b) b.textContent = left ? 5 - i : i + 1; }); },
      dots: v => el.classList.toggle('dots', v),
      flash: (m, ms = 350) => { const k = keys[m]; if (!k) return; k.classList.add('dn'); setTimeout(() => k.classList.remove('dn'), ms); },
      press: (m, silent) => { if (!silent) A.play(m); api.on?.(m, api); }
    };
    const down = new Map();
    kb.addEventListener('pointerdown', e => { const k = e.target.closest('.k'); if (!k) return; e.preventDefault(); A.unlock(); try { k.releasePointerCapture(e.pointerId); } catch { } down.set(e.pointerId, k); k.classList.add('dn'); api.press(+k.dataset.m); });
    // 手指在自由弹奏时可以滑过琴键
    kb.addEventListener('pointermove', e => { if (!o.slide || !down.has(e.pointerId)) return; const k = document.elementFromPoint(e.clientX, e.clientY)?.closest?.('.k'); const p = down.get(e.pointerId); if (k && k !== p && kb.contains(k)) { p.classList.remove('dn'); k.classList.add('dn'); down.set(e.pointerId, k); api.press(+k.dataset.m); } });
    const up = e => { down.get(e.pointerId)?.classList.remove('dn'); down.delete(e.pointerId); };
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(n => kb.addEventListener(n, up));
    return api;
  }

  // ---------- 进度小伙伴：乌云怪（打怪版）或七色花（画画版） ----------
  function buddy(kind, p) {
    if (kind === 'cloud') {
      const s = 1 - .45 * p, happy = p >= 1, c = happy ? '#fff' : '#6f7391';
      return `<svg viewBox="0 0 120 90"><g style="transform-origin:60px 50px;transform:scale(${s + (happy ? .3 : 0)});transition:transform .3s"><path d="M28 74a19 19 0 0 1-3-37 24 24 0 0 1 44-13 20 20 0 0 1 27 17 17 17 0 0 1-3 33z" fill="${c}" stroke="#2b2350" stroke-width="4"/><circle cx="48" cy="46" r="5" fill="#2b2350"/><circle cx="74" cy="46" r="5" fill="#2b2350"/><path d="${happy ? 'M50 57q11 11 22 0' : 'M51 63q10-8 20 0M40 34l12 5M82 34l-12 5'}" fill="none" stroke="#2b2350" stroke-width="4" stroke-linecap="round"/></g></svg>`;
    }
    const n = Math.round(p * 7); return `<svg viewBox="0 0 120 90"><path d="M60 50v38" stroke="#63b63a" stroke-width="6" stroke-linecap="round"/>${M.COLORS.map((c, i) => `<ellipse cx="60" cy="19" rx="11" ry="16" transform="rotate(${i * 360 / 7} 60 44)" fill="${i < n ? c : '#fff'}" stroke="#2b2350" stroke-width="3.5"/>`).join('')}<circle cx="60" cy="44" r="11" fill="#ffd84d" stroke="#2b2350" stroke-width="3.5"/></svg>`;
  }

  // ---------- 页面骨架 ----------
  function page(cls, top, piano) {
    tok++; A.hush(); A.cut(); self.__t = null; helper = null;
    app.className = cls; app.innerHTML = `<header>${top}</header><main id="st"></main>${piano ? '<div id="pn"></div>' : ''}`;
  }
  let helper = null, replay = null;
  const topPlay = () => btn('back', 'back', '返回') + `<div class="bar"><i id="fill"></i></div><div id="bud"></div>` + btn('again', 'say', '再听一遍');
  function setP(p) { $('#fill').style.width = p * 100 + '%'; $('#bud').innerHTML = buddy(me().kind, p); }
  function hit(from) { // 答对时飞出一个音符，飞向小伙伴
    const b = $('#bud'); if (!b) return; const r = b.getBoundingClientRect(), f = from?.getBoundingClientRect?.() || { left: innerWidth / 2, top: innerHeight / 2, width: 0, height: 0 };
    const e = document.createElement('div'); e.className = 'fly'; e.innerHTML = `<svg viewBox="0 0 40 50"><path d="M25 38V6l11 9" fill="none" stroke="${pick(M.COLORS)}" stroke-width="5"/><ellipse cx="16" cy="39" rx="10" ry="8" fill="#2b2350"/></svg>`; document.body.append(e);
    const x0 = f.left + f.width / 2 - 20, y0 = f.top - 10, x1 = r.left + r.width / 2 - 20, y1 = r.top + r.height / 2 - 25;
    if (e.animate) e.animate([{ transform: `translate(${x0}px,${y0}px)` }, { transform: `translate(${(x0 + x1) / 2}px,${Math.min(y0, y1) - 20}px) scale(1.3)`, offset: .55 }, { transform: `translate(${x1}px,${y1}px) scale(.5)` }], { duration: 480, easing: 'ease-in' }).onfinish = () => { e.remove(); b.classList.remove('hit'); void b.offsetWidth; b.classList.add('hit'); }; else e.remove();
  }

  // ---------- 开始页 ----------
  function start() {
    page('start', '', 0);
    $('#st').innerHTML = `<h1>小鸟琴</h1><div class="who">${db.p.map((p, i) => `<button data-i="${i}">${bird(M.COLORS[i ? 6 : 4])}<span>${p.name}</span></button>`).join('')}<svg class="wl" viewBox="0 0 100 10" preserveAspectRatio="none"><path d="M0 2Q50 9 100 2" vector-effect="non-scaling-stroke"/></svg></div>`;
    $$('.who button').forEach(b => b.onclick = async () => { b.disabled = true; db.cur = +b.dataset.i; save(); const t = tok; await Promise.race([A.unlock(), new Promise(r => setTimeout(r, 4000))]); if (t === tok) home(); });
  }

  // ---------- 首页：课程本身就是一张乐谱 ----------
  const nextL = () => { const i = LS.LESSONS.findIndex(l => !me().done[l.id]); return i < 0 ? LS.LESSONS.length : i; };
  const YS = [60, 62, 64, 65, 67, 69, 71, 72, 71, 69, 67, 65];
  function home() {
    page('home', `<button id="who" class="who1" aria-label="换人">${bird(M.COLORS[db.cur ? 6 : 4])}<span>${me().name}</span></button><span class="grow"></span><span class="cnt">${bird('#eebb00')}<b>${Object.keys(me().done).length}</b></span>` + btn('again', 'say', '听一听'), 0);
    const cur = nextL(), step = 124; let x = 150, s = '';
    LS.LESSONS.forEach((l, i) => {
      if (i % 3 === 0) { s += `<g><path d="M${x} 30V${SF.H + 14}" stroke="#7b4a2b" stroke-width="9" stroke-linecap="round"/><path d="M${x - 17} 44h34" stroke="#7b4a2b" stroke-width="7" stroke-linecap="round"/><text x="${x + 24}" y="34" class="cht">${T['ch' + l.ch]}</text></g>`; x += 74; }
      const m = YS[i % YS.length], y = SF.y(m), done = me().done[l.id], open = db.unlock || i <= cur;
      s += `<g class="les ${done ? 'done' : ''} ${i === cur ? 'cur' : ''} ${open ? '' : 'shut'}" data-i="${i}" tabindex="0" role="button" aria-label="${l.t}"><rect x="${x - 58}" y="26" width="116" height="196" fill="transparent"/>${SF.ledger(x, m, 't')}<g class="bb" style="transform-origin:${x}px ${y}px">${done || i === cur ? `<g transform="translate(${x} ${y}) scale(1.5)">${SF.note(0, 0, m, 1, { down: SF.y(m) <= SF.y(71), stemTo: SF.y(m) <= SF.y(71) ? 34 : -34 })}</g>` : `<ellipse cx="${x}" cy="${y}" rx="17" ry="14" fill="${open ? '#fff' : '#d9e3dc'}" stroke="${SF.INK}" stroke-width="2.5"/>`}</g><text x="${x}" y="${SF.H + 14}" class="lt">${l.t}</text></g>`; x += step;
    });
    const w = x + 30;
    $('#st').innerHTML = `<div class="map"><svg viewBox="0 10 ${w} ${SF.H + 14}" style="--ar:${w / (SF.H + 14)}">${SF.wires(w)}${SF.clefSvg('t')}${s}</svg></div><nav class="pn"><div class="kb nav">${[['songs', 'musical', '弹曲子', 0], ['free', 'keys', '自由弹', 2], ['tune', 'pen', '写曲子', 4], ['par', 'par', '家长', 5]].map(([id, k, t, c]) => `<button id="${id}" style="--c:${M.COLORS[c]}"><span class="ni">${NAV[k]}</span>${t}</button>`).join('')}</div></nav>`;
    const map = $('.map'), g = $(`.les[data-i="${Math.min(cur, 23)}"]`); const c = () => { const r = g.getBoundingClientRect(); map.scrollLeft += r.left + r.width / 2 - innerWidth * .45; }; c(); requestAnimationFrame(c);
    $$('.les').forEach(e => { const go = () => { const i = +e.dataset.i; if (e.classList.contains('shut')) { A.soft(); A.say('locked'); return; } lesson(i); }; e.onclick = go; e.onkeydown = v => { if (v.key === 'Enter' || v.key === ' ') go(); }; });
    $('#who').onclick = start; $('#songs').onclick = songs; $('#free').onclick = free; $('#tune').onclick = tune; $('#par').onclick = gate;
    $('#again').onclick = () => A.say('home'); if (!home.said || !cur) { home.said = 1; A.say('home'); }
  }
  const NAV = {
    musical: `<svg viewBox="0 0 60 50">${SF.note(18, 38, 60, 1, { stemTo: 8 })}${SF.note(42, 34, 67, 1, { stemTo: 8 })}<path d="M29 9h25" stroke="#2b2350" stroke-width="7"/></svg>`,
    keys: '<svg viewBox="0 0 60 50"><path d="M4 6h52v38H4z" fill="#fff" stroke="#2b2350" stroke-width="3.5" stroke-linejoin="round"/><path d="M17 6v38M30 6v38M43 6v38" stroke="#2b2350" stroke-width="3"/><path d="M12 6h9v21h-9zM26 6h9v21h-9z" fill="#2b2350"/></svg>',
    pen: '<svg viewBox="0 0 60 50"><path d="M4 14h52M4 26h52M4 38h52" stroke="#2b2350" stroke-width="2.5"/><path d="M24 38l4-13L46 5l8 7-18 20z" fill="#eebb00" stroke="#2b2350" stroke-width="3.5" stroke-linejoin="round"/><ellipse cx="14" cy="38" rx="8" ry="6" fill="#e23b3f" stroke="#2b2350" stroke-width="2.5"/></svg>',
    par: '<svg viewBox="0 0 60 50"><path d="M6 44V22L30 5l24 17v22z" fill="#fff" stroke="#2b2350" stroke-width="3.5" stroke-linejoin="round"/><path d="M24 44V30h12v14" fill="#5d56b8" stroke="#2b2350" stroke-width="3.5" stroke-linejoin="round"/></svg>'
  };

  // ---------- 一节课 ----------
  async function lesson(i) {
    const l = LS.LESSONS[i], steps = LS.steps(i, me().miss); page('play', topPlay(), 0); const t = tok;
    $('#back').onclick = home; $('#again').onclick = () => replay?.(); setP(0);
    for (let k = 0; k < steps.length; k++) {
      app.classList.remove('haspn'); $('#pn')?.remove(); replay = null; $('#st').className = ''; $('#st').innerHTML = '';
      await STEP[steps[k].type](steps[k]); if (t !== tok) return;
      setP((k + 1) / steps.length); await wait(k === steps.length - 1 ? 500 : 250);
    }
    const first = !me().done[l.id]; me().done[l.id] = 1; save(); A.spark();
    finish(first && nextL() >= LS.LESSONS.length ? 'alldone' : 'done', M.COLORS[M.idx(YS[i % YS.length])], i + 1 < LS.LESSONS.length ? () => lesson(i + 1) : null);
  }
  function finish(line, c, next) {
    page('fin', '', 0);
    $('#st').innerHTML = `<div class="conf">${Array.from({ length: 16 }, (_, k) => `<i style="left:${4 + k * 6}%;background:${M.COLORS[k % 7]};animation-delay:${(k * 37 % 90) / 100}s"></i>`).join('')}</div><div class="perch">${bird(c, 'in')}<svg class="wl" viewBox="0 0 100 10" preserveAspectRatio="none"><path d="M0 2Q50 9 100 2" vector-effect="non-scaling-stroke"/></svg></div><div class="row">${btn('hm', 'home', '回首页', 'big')}${next ? btn('nx', 'next', '下一个', 'big go') : ''}</div>`;
    $('#hm').onclick = home; if (next) $('#nx').onclick = next; self.__t = { type: 'finish' }; A.say(line);
  }

  // ---------- 小步骤 ----------
  const setSay = (...k) => { replay = () => A.say(...k); return A.say(...k); };
  function addPiano(o = {}) { app.classList.add('haspn'); const e = document.createElement('div'); e.id = 'pn'; app.append(e); return Piano(e, o); }
  const range = clef => clef === 'b' ? { lo: 48, hi: 60 } : { lo: 60, hi: 72 };
  const miss = m => { const k = m < 60 ? m + 12 : m; me().miss[k] = (me().miss[k] || 0) + 1; }, learnt = m => { const k = m < 60 ? m + 12 : m; if (me().miss[k]) me().miss[k] = Math.max(0, me().miss[k] - .5); save(); };
  // 选择题：答错两次后把答案亮出来
  function choose(html, ans, ask, onpick) {
    return new Promise(ok => {
      const st = $('#st'); st.insertAdjacentHTML('beforeend', `<div class="opts">${html.map((h, i) => `<button class="op" data-i="${i}">${h}</button>`).join('')}</div>`); let bad = 0, over = 0; self.__t = { type: 'choose', ans };
      $$('.op').forEach(b => b.onclick = async () => {
        if (over) return; const i = +b.dataset.i; onpick?.(i);
        if (i === ans) { over = 1; b.classList.add('yes'); hit(b); await wait(onpick ? 700 : 100); await Promise.race([cheer(), wait(1500)]); await wait(200); ok(bad); }
        else { b.classList.remove('no'); void b.offsetWidth; b.classList.add('no'); A.soft(); if (++bad >= 2) { $$('.op')[ans].classList.add('tip'); await wait(200); A.say('help'); } else { await say('again' + (1 + rnd(2))); ask?.(); } }
      });
    });
  }
  // 乐谱上的一串音，跟着琴键一个一个弹
  function follow(pn, notes, o) {
    return new Promise(ok => {
      let i = 0, bad = 0, idle; const nts = () => $$('.nt', $('#st'));
      const cur = () => { nts().forEach((g, k) => { g.classList.toggle('ok', k < i); g.classList.toggle('cur', k === i); }); pn.dark(); clearTimeout(idle); if (i < notes.length) { if (o.hint) pn.light(notes[i].m); else idle = setTimeout(() => i < notes.length && pn.light(notes[i].m), 7000); } self.__t = { type: 'key', m: notes[i]?.m, i }; o.onCur?.(i); };
      const t = tok; pn.on = m => {
        if (t !== tok || i >= notes.length) return; const want = notes[i].m;
        if (m === want) { if (!bad) learnt(m); bad = 0; o.onHit?.(i, pn.keys[m]); if (o.hold?.(i)) return; adv(); }
        else { if (!bad) miss(want); if (++bad >= 2) pn.light(want); const g = nts()[i]; g?.classList.remove('sh'); g?.getBoundingClientRect(); g?.classList.add('sh'); o.onBad?.(bad); }
      };
      const adv = () => { i++; cur(); if (i >= notes.length) { pn.on = null; clearTimeout(idle); setTimeout(() => t === tok && ok(), 350 * SPEED); } };
      o.api && (o.api.adv = adv); o.api && (o.api.i = () => i); cur();
    });
  }
  async function demoRhythm(on, len, bpm, cb) { const b = 60 / bpm, t0 = A.now() + .25; on.forEach((x, i) => { A.drum(t0 + x * b); cb && setTimeout(cb, (.25 + x * b) * 1000, i); }); for (let k = 0; k < len; k++) A.tick(t0 + k * b, k % 4 === 0); await wait((.25 + len * b) * 1000 + 250); }
  const blip = i => { const g = $$('.nt', $('#st'))[i]; if (!g) return; g.classList.add('cur'); setTimeout(() => g.classList.remove('cur'), 260); };
  const BPM = 76;

  const STEP = {
    async show(s) {
      const st = $('#st'), clef = s.clef || 't'; st.className = 'show'; let h = '', pn = null;
      if (s.art) h += `<div class="hero">${ARTS[s.art]()}</div>`;
      if (s.staff) h += SF.draw(s.staff.map(m => ({ m })), { clef, noclef: s.noclef, w: 260 }).svg;
      if (s.pat) h += SF.rhythm(s.pat); if (s.count) h += countStaff(); if (s.hand) h += hand();
      st.innerHTML = h + btn('nx', 'next', '继续', 'go big');
      if (s.keys) { pn = addPiano(range(clef)); pn.dots(!!s.lit || !!s.explore); if (s.fingers) pn.fingers(s.lit, clef === 'b'); if (s.hint2) [61, 63].forEach(m => pn.light(m, 'grp')); }
      self.__t = { type: 'show' };
      const next = new Promise(ok => { $('#nx').onclick = () => { A.hush(); A.cut(); ok(); }; });
      const run = async () => {
        await say(s.say);
        if (s.demo === 'climb' || (s.lit && !s.demo)) for (let i = 0; i < s.lit.length; i++) { A.play(s.lit[i], { len: .8 }); pn.dark(); pn.light(s.lit[i]); blip(i); if (s.lit.length < 6) await wait(300), await say('n' + M.voice(s.lit[i])), await wait(120); else await wait(480); }
        else if (s.demo) await wait(sound(s.demo)); else if (s.staff?.length) for (let i = 0; i < s.staff.length; i++) { A.play(s.staff[i], { len: .6 }); blip(i); await wait(600); }
        if (s.pat) { const { on, len } = SF.onsets(s.pat); await demoRhythm(on, len, BPM, blip); }
        if (s.count) for (let k = 1; k < 6; k++) { $$('.wire').forEach(w => w.classList.toggle('on', +w.dataset.w === k)); A.play([64, 67, 71, 74, 77][k - 1], { len: .4 }); await wait(420); }
        if (s.groups) for (const g of [[61, 63], [66, 68, 70]]) { pn.dark('grp'); g.forEach(m => { pn.light(m, 'grp'); A.play(m, { len: .7, vol: .6 }); }); await wait(1100); }
        if (s.hand) for (let k = 0; k < 5; k++) { $$('.fg').forEach(f => f.classList.toggle('on', +f.dataset.n === k + 1)); await wait(450); }
        $('#nx')?.classList.add('tip');
      };
      replay = run; run(); await next; await wait(80);
    },
    async ear(s) {
      const st = $('#st'), play = async () => { await say(s.q); await wait(120); $('.ask')?.classList.add('on'); await wait(sound(s.v)); $('.ask')?.classList.remove('on'); }; replay = play;
      st.className = 'pick'; st.innerHTML = `<button class="ask" aria-label="再听一遍">${ic('ear')}</button>`; $('.ask').onclick = () => sound(s.v); play();
      await choose(s.set.map(k => ARTS[k]() + `<span>${ANAME[k]}</span>`), s.set.indexOf(s.v), () => sound(s.v));
    },
    async hear(s) {
      const st = $('#st'), snd = i => { const a = s.opts[i], t = A.now() + .05; a.forEach((m, k) => A.play(m, { at: t + k * .5, len: .5 })); return 1700; }, play = async () => { await say('q_hear'); snd(s.ans); }; replay = play;
      st.className = 'pick wide'; st.innerHTML = `<button class="ask" aria-label="再听一遍">${ic('ear')}</button>`; $('.ask').onclick = () => snd(s.ans); play();
      await choose(s.opts.map(a => SF.draw(a.map(m => ({ m }))).svg), s.ans, () => snd(s.ans), i => snd(i));
    },
    async cmp(s) {
      const a = pick([60, 62, 64]), b = pick([65, 67, 69]), ms = shuffle([a, b]), ans = ms.indexOf(s.q === 'higher' ? b : a); $('#st').className = 'pick wide';
      setSay('q_' + s.q); await choose(ms.map(m => SF.draw([{ m }], { noclef: 1, w: 120 }).svg), ans, null, i => A.play(ms[i], { len: 1 }));
    },
    async linesp(s) {
      const m = s.line ? pick([64, 67, 71]) : pick([65, 69, 72]); $('#st').className = 'pick'; $('#st').innerHTML = SF.draw([{ m }], { noclef: 1, w: 150 }).svg; setSay('q_linesp'); A.play(m, { vol: .6, len: .8 });
      const mini = on => `<svg class="art" viewBox="0 0 120 90">${on ? '<path d="M4 45h112" stroke="#2b2350" stroke-width="5"/>' : '<path d="M4 20h112M4 70h112" stroke="#2b2350" stroke-width="5"/>'}<ellipse cx="60" cy="45" rx="29" ry="21" transform="rotate(-20 60 45)" fill="${on ? '#e23b3f' : '#0f9486'}" stroke="#2b2350" stroke-width="4"/>${on ? '<path d="M4 45h112" stroke="#2b2350" stroke-width="5" opacity=".5"/>' : ''}</svg>`;
      await choose([mini(1) + '<span>线上</span>', mini(0) + '<span>中间</span>'], s.line ? 0 : 1);
    },
    async rhythm(s) {
      const st = $('#st'), { on, len } = SF.onsets(s.pat), b = 60 / BPM; st.className = 'rhy'; st.innerHTML = SF.rhythm(s.pat) + `<div class="cnt4"></div><button class="drum" aria-label="大鼓">${art('drum')}</button>`;
      let rec = null; const dr = $('.drum'); dr.onpointerdown = e => { e.preventDefault(); A.unlock(); A.drum(); dr.classList.remove('hit'); void dr.offsetWidth; dr.classList.add('hit'); rec?.push(A.now()); };
      let busy = 0; const play = async () => { if (busy) return; busy = 1; await say('q_rhy'); await demoRhythm(on, len, BPM, blip); busy = 0; };
      await (busy = 1, say('q_rhy')); await demoRhythm(on, len, BPM, blip); busy = 0;
      for (let n = 0; ; n++) {
        replay = null; await say('yourturn');
        const t0 = A.now() + .2 + 4 * b; rec = []; dr.classList.add('now');
        for (let k = 0; k < 4 + len; k++) { A.tick(t0 + (k - 4) * b, k % 4 === 0); if (k < 4) setTimeout(t => t === tok && ($('.cnt4').textContent = k + 1), (.2 + k * b) * 1000 * SPEED, tok); }
        setTimeout(t => t === tok && ($('.cnt4').textContent = ''), (.2 + 4 * b) * 1000 * SPEED, tok);
        on.forEach((x, i) => setTimeout(t => t === tok && blip(i), (.2 + (4 + x) * b) * 1000 * SPEED, tok)); self.__t = { type: 'rhythm', t0, on: on.map(x => t0 + x * b) };
        await wait((.2 + (4 + len) * b) * 1000 + 250); dr.classList.remove('now');
        const res = judge(rec, on.map(x => t0 + x * b), (A.ctx?.outputLatency || 0)); rec = null; self.__t = { type: 'wait', res };
        if (res.ok) { hit(dr); await Promise.race([say('rhy_ok'), wait(1800)]); return; }
        if (n >= 2) { await say('good1'); return; }
        await say('rhy_more'); await demoRhythm(on, len, BPM, blip);
      }
    },
    async black(s) {
      $('#st').className = 'ask1'; $('#st').innerHTML = `<svg class="grpart" viewBox="0 0 160 100">${Array.from({ length: s.n }, (_, i) => `<rect x="${80 - s.n * 22 + i * 44 + 6}" y="8" width="32" height="84" rx="7" fill="#2b2350"/>`).join('')}</svg>`;
      const pn = addPiano({ lo: 60, hi: 71, names: false }), want = s.n === 2 ? [61, 63] : [66, 68, 70]; setSay('q_b' + s.n); self.__t = { type: 'black', want };
      await new Promise(ok => { const got = new Set(); let bad = 0; pn.on = async m => { if (want.includes(m)) { got.add(m); pn.light(m, 'grp'); if (got.size === want.length) { pn.on = null; hit(pn.keys[m]); await Promise.race([cheer(), wait(1400)]); await wait(200); ok(); } } else if (++bad >= 2) { want.forEach(k => pn.light(k)); A.say('help'); } else A.say('again2'); }; });
    },
    async press(s) {
      $('#st').className = 'ask1'; const i = M.voice(s.m); $('#st').innerHTML = `<div class="nm" style="--c:${M.COLORS[M.idx(s.m)]}">${bird(M.COLORS[M.idx(s.m)])}<b>${M.NAMES[M.idx(s.m)]}</b></div>`;
      const pn = addPiano({ names: false }); setSay('find' + i); self.__t = { type: 'key', m: s.m };
      await new Promise(ok => { let bad = 0; pn.on = async m => { if (m === s.m) { if (!bad) learnt(m); pn.on = null; pn.light(m, 'yes'); hit(pn.keys[m]); await wait(250); await Promise.race([cheer(), wait(1400)]); await wait(150); ok(); } else { miss(s.m); if (++bad >= 2) { pn.light(s.m); A.say('help'); } else A.say('again2'); } }; });
    },
    async line(s) {
      const st = $('#st'); st.className = 'tapst'; st.innerHTML = countStaff(); setSay('line' + s.n); const svg = $('.staff'); self.__t = { type: 'line', n: s.n };
      await new Promise(ok => { let bad = 0, over = 0; svg.onpointerdown = async e => { if (over) return; const k = Math.max(1, Math.min(5, 5 - Math.round((sy(svg, e) - SF.TOP) / SF.G))), w = $(`.wire[data-w="${k}"]`); A.play([64, 67, 71, 74, 77][k - 1], { len: .7 }); $$('.wire').forEach(x => x.classList.toggle('on', x === w)); if (k === s.n) { over = 1; hit(w); await Promise.race([cheer(), wait(1400)]); await wait(200); ok(); } else if (++bad >= 2) { $(`.wire[data-w="${s.n}"]`).classList.add('tip'); A.say('help'); } else A.say('again2'); }; });
    },
    async put(s) {
      const st = $('#st'), clef = 't'; st.className = 'tapst'; const c = M.COLORS[M.idx(s.m)]; st.innerHTML = `<div class="nm sm" style="--c:${c}">${bird(c)}<b>${M.NAMES[M.idx(s.m)]}</b></div>` + SF.draw([], { w: 330 }).svg; setSay('put' + M.voice(s.m)); const svg = $('.staff'), gh = $('.ghost'); self.__t = { type: 'put', m: s.m };
      const at = e => M.fromDia(Math.max(28, Math.min(35, SF.BOT.t + Math.round((SF.LOW - sy(svg, e)) / (SF.G / 2))))), dr = (m, x = '') => gh.innerHTML = `<g class="${x}">${SF.ledger(215, m, clef)}${SF.note(215, SF.y(m), m, 1, { down: M.dia(m) >= 34 })}</g>`;
      await new Promise(ok => { let bad = 0, cur = null, on = false, over = 0; const mv = e => { const m = at(e); if (m !== cur) { cur = m; A.play(m, { len: .5 }); dr(m); } };
        svg.onpointerdown = e => { if (over) return; e.preventDefault(); A.unlock(); on = true; cur = null; try { svg.setPointerCapture(e.pointerId); } catch { } mv(e); }; svg.onpointermove = e => on && mv(e); svg.onpointercancel = () => on = false;
        svg.onpointerup = async () => { if (!on) return; on = false; if (cur === s.m) { over = 1; if (!bad) learnt(s.m); hit(gh); await wait(300); await Promise.race([cheer(), wait(1400)]); await wait(200); ok(); } else { miss(s.m); if (++bad >= 2) { dr(s.m, 'tipn'); A.say('help'); } else A.say('again2'); } };
      });
    },
    async read(s) {
      const st = $('#st'), clef = s.clef || 't'; st.className = 'rd'; st.innerHTML = SF.draw(s.notes.map(m => ({ m })), { clef, plain: s.plain, w: 300 }).svg;
      const pn = addPiano({ ...range(clef), names: !s.plain }); pn.dots(!s.plain); if (s.fingers) pn.fingers(clef === 'b' ? [48, 50, 52, 53, 55] : [60, 62, 64, 65, 67], clef === 'b'); setSay(s.plain ? 'q_read2' : 'q_read');
      await follow(pn, s.notes.map(m => ({ m })), { onHit: (i, k) => { A.hush(); if (i === s.notes.length - 1) hit(k); }, onBad: n => n === 2 && A.say('help') }); if (s.notes.length > 1) await Promise.race([cheer(), wait(1400)]);
    },
    async finger(s) {
      $('#st').className = 'tapst'; $('#st').innerHTML = hand(); setSay('fin' + s.n); self.__t = { type: 'finger', n: s.n };
      await new Promise(ok => { let bad = 0, over = 0; $$('.fg').forEach(f => f.onclick = async () => { if (over) return; const n = +f.dataset.n; A.play([60, 62, 64, 65, 67][n - 1], { len: .6 }); if (n === s.n) { over = 1; $$('.fg').forEach(x => x.classList.remove('tip')); f.classList.add('on'); hit(f); await Promise.race([cheer(), wait(1400)]); await wait(200); ok(); } else if (++bad >= 2) { $(`.fg[data-n="${s.n}"]`).classList.add('tip'); A.say('help'); } else A.say('again2'); }); });
    },
    async song(s) { const song = M.SONGS.find(x => x.id === s.id); await say('s_' + s.id); await playSong(song, { left: s.left, inLesson: 1 }); await Promise.race([say('song_end'), wait(3000)]); }
  };
  const sy = (svg, e) => { const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; return p.matrixTransform(svg.getScreenCTM().inverse()).y; };
  const countStaff = () => `<svg class="staff cnts" viewBox="0 0 330 ${SF.H}" style="--ar:${330 / SF.H}">${SF.wires(330)}${[1, 2, 3, 4, 5].map(k => `<circle cx="22" cy="${SF.LOW - (k - 1) * SF.G}" r="9.5" fill="#2b2350"/><text x="22" y="${SF.LOW - (k - 1) * SF.G + 5}" class="num">${k}</text>`).join('')}</svg>`;
  // 右手，手心向下
  const hand = () => { const F = [[1, 62, 150, 22, 104], [2, 98, 112, 84, 36], [3, 126, 106, 126, 18], [4, 154, 112, 166, 34], [5, 178, 128, 206, 70]]; return `<svg class="hand" viewBox="0 0 230 230"><g stroke-linecap="round">${F.map(([n, a, b, c, d]) => `<g class="fg" data-n="${n}" role="button" aria-label="${n}号手指"><path d="M${a} ${b}L${c} ${d}" stroke="#2b2350" stroke-width="37"/><path class="fl" d="M${a} ${b}L${c} ${d}" stroke-width="30"/><text x="${c}" y="${d + 7}">${n}</text></g>`).join('')}</g><path d="M80 118Q130 92 186 122q12 40-6 74-8 26-46 26-34 0-50-26Q62 172 52 150q8-14 28-32z" fill="#ffd9b8"/><path d="M52 150q10 22 32 46 16 26 50 26 38 0 46-26 18-34 9-68" fill="none" stroke="#2b2350" stroke-width="4" stroke-linecap="round"/></svg>`; };
  // 打拍子评分：先扣掉设备延迟和孩子整体偏早偏晚，再看每个音有没有敲到
  function judge(taps, exp, lat) {
    const near = t => exp.reduce((a, e) => Math.abs(t - e) < Math.abs(t - a) ? e : a, exp[0]), dev = taps.map(t => t - near(t)).filter(d => Math.abs(d) < .3).sort((a, b) => a - b), mid = dev.length ? dev[dev.length >> 1] : 0, off = Math.max(-.12, Math.min(.18, mid || lat));
    const left = taps.map(t => t - off); let hits = 0; exp.forEach(e => { let b = -1; left.forEach((t, i) => { if (Math.abs(t - e) < .19 && (b < 0 || Math.abs(t - e) < Math.abs(left[b] - e))) b = i; }); if (b >= 0) { hits++; left.splice(b, 1); } });
    return { hits, n: exp.length, extra: left.length, ok: hits >= Math.ceil(exp.length * .6) && left.length <= exp.length * .5 + 1 };
  }

  // ---------- 弹曲子 ----------
  let songMode = 0; // 小鸟或黑音符
  function songs() {
    page('songs', btn('back', 'back', '返回') + '<h2>弹曲子</h2>' + btn('again', 'say', '听一听'), 0); $('#back').onclick = home; $('#again').onclick = () => A.say('song_q');
    $('#st').innerHTML = `<div class="grid">${M.SONGS.map(s => `<button data-id="${s.id}">${art(s.art)}<span>${T['s_' + s.id]}</span><em>${[0, 1, 2].map(k => `<i class="${(me().songs[s.id] || 0) > k ? 'on' : ''}"></i>`).join('')}</em></button>`).join('')}</div>`;
    $$('.grid button').forEach(b => b.onclick = () => song(M.SONGS.find(s => s.id === b.dataset.id))); A.say('song_q');
  }
  async function song(s, o = {}) {
    page('play song', btn('back', 'back', '返回') + `<div class="bar"><i id="fill"></i></div><div id="bud"></div>`, 0); const t = tok; setP(0);
    $('#back').onclick = songs; const five = s.notes.every(n => n.m <= 67);
    const tools = `<div class="tools">${btn('demo', 'play', '听一遍')}<button id="look" class="rb" aria-label="换成${songMode ? '小鸟' : '黑音符'}"><svg viewBox="0 0 60 44">${SF.note(30, 32, 67, 1, { plain: !songMode, stemTo: 5 })}</svg></button>${five ? `<button id="left" class="rb ${o.left ? 'on' : ''}" aria-label="左手弹">${ic('hand')}</button>` : ''}${btn('duo', 'two', '两个人一起弹', o.duet ? 'on' : '')}</div>`;
    const bind = () => { $('#demo').onclick = () => song(s, { ...o, demo: 1 }); $('#look').onclick = () => { songMode ^= 1; song(s, { ...o, demo: 0, quiet: 1 }); }; if (five) $('#left').onclick = () => song(s, { ...o, left: !o.left, demo: 0 }); $('#duo').onclick = () => song(s, { ...o, duet: !o.duet, demo: 0 }); };
    if (o.demo) { await playSong(s, { ...o, tools, bind }); if (t === tok) song(s, { ...o, demo: 0, quiet: 1 }); return; }
    if (!o.quiet) A.say('s_' + s.id, o.duet ? 'duet' : o.left ? 'left' : 'song_play');
    await playSong(s, { ...o, tools, bind }); if (t !== tok) return;
    me().songs[s.id] = (me().songs[s.id] || 0) + 1; save(); A.spark(); finish('song_end', M.COLORS[M.SONGS.indexOf(s)], () => song(s, { ...o, quiet: 1 }));
  }
  async function playSong(s, o) {
    const notes = s.notes.map(n => ({ ...n, m: n.m - (o.left ? 12 : 0) })), clef = o.left ? 'b' : 't', st = $('#st'), plain = !o.inLesson && songMode; let acc = 0; const at = notes.map(n => { const a = acc; acc += n.d; return a; });
    st.className = 'sg' + (o.duet ? ' duet' : ''); const d = SF.draw(notes, { clef, plain, bars: 1 }); st.innerHTML = `<div class="roll">${d.svg}</div>${o.tools || ''}`; o.bind?.();
    $('#pn')?.remove(); const pn = addPiano(range(clef)), roll = $('.roll'), svg = $('.staff'); pn.dots(!plain); if (notes.every(n => n.m <= (o.left ? 55 : 67))) pn.fingers(o.left ? [48, 50, 52, 53, 55] : [60, 62, 64, 65, 67], o.left);
    const go = i => { const k = svg.getBoundingClientRect().width / d.w, x = i ? d.xs[Math.min(i, notes.length - 1)] * k - roll.clientWidth * .34 : 0; roll.scrollTo({ left: Math.max(0, x), behavior: 'smooth' }); };
    if (!o.inLesson) replay = null; else replay = () => A.say('song_play');
    if (o.demo) { self.__t = { type: 'demo' }; const b = 60 / s.bpm; for (let i = 0; i < notes.length; i++) { go(i); $$('.nt').forEach((g, k) => g.classList.toggle('cur', k === i)); A.play(notes[i].m, { len: notes[i].d * b * .95 }); if (at[i] % 4 === 0) A.play(M.bass(notes[i].m), { vol: .45, len: b * 3 }); pn.flash(notes[i].m, notes[i].d * b * 800); await wait(notes[i].d * b * 1000); } await wait(400); return; }
    let need = null, drumOk = false; const api = {}, big = i => at[i] % 4 === 0;
    if (o.duet) { const b = document.createElement('button'); b.className = 'drum side'; b.setAttribute('aria-label', '大鼓'); b.innerHTML = art('drum'); $('#pn').prepend(b);
      b.onpointerdown = e => { e.preventDefault(); A.unlock(); const i = api.i(); A.drum(); b.classList.remove('hit'); void b.offsetWidth; b.classList.add('hit'); if (i < notes.length && big(i) && !drumOk) { drumOk = true; A.play(M.bass(notes[i].m), { vol: .7 }); b.classList.remove('now'); if (need === i) { need = null; api.adv(); } } }; }
    const easy = !(me().songs[s.id] > 0) && !plain;
    await follow(pn, notes, { api, hint: easy, onHit: (i, k) => { A.hush(); if (big(i) && !o.duet) A.play(M.bass(notes[i].m), { vol: .4 }); if ((i + 1) % 8 === 0) hit(k); }, hold: i => { if (o.duet && big(i) && !drumOk) { need = i; self.__t = { type: 'drum' }; return true; } return false; }, onCur: i => { drumOk = false; go(i); if (!o.inLesson) setP(i / notes.length); const b = $('.drum.side'); if (b) b.classList.toggle('now', i < notes.length && big(i)); } });
  }

  // ---------- 自由弹 ----------
  function free() {
    page('play freep', btn('back', 'back', '返回') + '<h2>自由弹</h2><span class="grow"></span>' + btn('rp', 'play', '回放刚才弹的') + btn('clr', 'bin', '清空'), 0); $('#back').onclick = home;
    const wide = innerWidth > 860, pn = addPiano({ lo: wide ? 48 : 60, hi: 72, slide: 1 }); pn.dots(1); let log = [], timer; const st = $('#st'); st.className = 'rd';
    const paint = () => { const n = Math.max(4, Math.floor((st.clientWidth / st.clientHeight * SF.H - 120) / 62)), a = log.filter(x => !M.isBlack(x.m)).slice(-n).map(x => ({ m: x.m < 60 ? x.m + 12 : x.m })); st.innerHTML = SF.draw(a, { w: 420 }).svg; }; paint();
    pn.on = m => { const last = log[log.length - 1], t = performance.now(); log.push({ m, t, gap: last ? Math.min(1500, t - last.t) : 0 }); if (log.length > 200) log.shift(); paint(); };
    $('#clr').onclick = () => { log = []; paint(); }; $('#rp').onclick = async () => { const a = log.slice(-80); if (!a.length) return A.say('free'); const id = timer = {}; for (let i = 0; i < a.length; i++) { if (i) await wait(a[i].gap); if (id !== timer) return; A.play(a[i].m); pn.flash(a[i].m); } }; A.say('free');
  }

  // ---------- 写曲子 ----------
  function tune() {
    page('play tune', btn('back', 'back', '返回') + '<h2>写曲子</h2><span class="grow"></span>' + btn('un', 'undo', '擦掉最后一个') + btn('clr', 'bin', '全部擦掉') + btn('rp', 'play', '听一听', 'go'), 0); $('#back').onclick = home; const st = $('#st'); st.className = 'tapst comp';
    const N = innerWidth > innerHeight ? 12 : 8, gap = 58, x0 = 134, W = x0 + N * gap; let a = (me().tune || []).slice(0, N), run = 0; while (a.length < N) a.push(null);
    const paint = () => { st.innerHTML = `<svg class="staff" viewBox="0 0 ${W} ${SF.H}" style="--ar:${W / SF.H}">${a.map((_, i) => i % 2 ? '' : `<rect x="${x0 + i * gap - gap / 2}" y="20" width="${gap}" height="${SF.H - 30}" rx="14" fill="#fff" opacity=".45"/>`).join('')}${SF.wires(W)}${SF.clefSvg('t')}${a.map((m, i) => m ? `<g class="nt" data-i="${i}" style="transform-origin:${x0 + i * gap}px ${SF.y(m)}px">${SF.ledger(x0 + i * gap, m, 't')}<circle class="halo" cx="${x0 + i * gap}" cy="${SF.y(m)}" r="25"/>${SF.note(x0 + i * gap, SF.y(m), m, 1, { down: M.dia(m) >= 34 })}</g>` : '').join('')}</svg>`; bind(); };
    const keep = () => { me().tune = a.slice(); save(); };
    const bind = () => { const svg = $('.staff'); let drag = -1, moved = 0, was = null; const loc = e => { const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; const q = p.matrixTransform(svg.getScreenCTM().inverse()); return [Math.max(0, Math.min(N - 1, Math.round((q.x - x0) / gap))), M.fromDia(Math.max(28, Math.min(35, 30 + Math.round((SF.LOW - q.y) / 10))))]; };
      const put = m => { a[drag] = m; A.play(m, { len: .6 }); const svgs = st.scrollLeft; paint2(); st.scrollLeft = svgs; };
      const paint2 = () => { const tmp = document.createElement('div'); const old = svg; const h = st.innerHTML; void h; $$('.nt', old).forEach(g => +g.dataset.i === drag && g.remove()); tmp.innerHTML = `<svg><g class="nt" data-i="${drag}" style="transform-origin:${x0 + drag * gap}px ${SF.y(a[drag])}px">${SF.ledger(x0 + drag * gap, a[drag], 't')}<circle class="halo" cx="${x0 + drag * gap}" cy="${SF.y(a[drag])}" r="25"/>${SF.note(x0 + drag * gap, SF.y(a[drag]), a[drag], 1, { down: M.dia(a[drag]) >= 34 })}</g></svg>`; old.append(tmp.querySelector('.nt')); };
      svg.onpointerdown = e => { e.preventDefault(); A.unlock(); run++; const [i, m] = loc(e); drag = i; was = a[i]; moved = 0; try { svg.setPointerCapture(e.pointerId); } catch { } if (was !== m) { moved = 1; put(m); } };
      svg.onpointermove = e => { if (drag < 0) return; const m = loc(e)[1]; if (m !== a[drag]) { moved = 1; put(m); } };
      svg.onpointerup = svg.onpointercancel = () => { if (drag < 0) return; if (!moved) { a[drag] = null; A.soft(); } drag = -1; keep(); paint(); }; };
    paint(); $('#clr').onclick = () => { run++; a.fill(null); keep(); paint(); }; $('#un').onclick = () => { run++; for (let i = N - 1; i >= 0; i--) if (a[i]) { a[i] = null; break; } keep(); paint(); };
    $('#rp').onclick = async () => { const id = ++run; A.cut(); const last = a.reduce((x, m, i) => m ? i : x, -1); if (last < 0) return A.say('compose'); for (let i = 0; i <= last; i++) { if (id !== run) return; if (a[i]) { A.play(a[i], { len: .9 }); const g = $(`.nt[data-i="${i}"]`); g?.classList.add('cur'); setTimeout(() => g?.classList.remove('cur'), 380); } if (i % 4 === 0 && a[i]) A.play(M.bass(a[i]), { vol: .4 }); await wait(480); } };
    A.say('compose');
  }

  // ---------- 家长页 ----------
  function gate() { page('gate', btn('back', 'back', '返回'), 0); $('#back').onclick = home; const a = 3 + rnd(6), b = 4 + rnd(5), r = a * b, o = shuffle([r, r + a, r - b]); $('#st').innerHTML = `<p>请家长回答：${a} × ${b} = ?</p><div class="row">${o.map(v => `<button class="tx" data-v="${v}">${v}</button>`).join('')}</div>`; $$('.tx').forEach(x => x.onclick = () => +x.dataset.v === r ? parents() : home()); self.__t = { type: 'gate', r }; }
  function parents() {
    page('par', btn('back', 'back', '返回') + '<h2>家长</h2>', 0); $('#back').onclick = home;
    const row = p => `<tr><th>${p.name}</th><td>${Object.keys(p.done).length} / 24 节</td><td>${Object.values(p.songs).reduce((a, b) => a + b, 0)} 遍</td><td>${Object.entries(p.miss).filter(x => x[1] >= 1).sort((a, b) => b[1] - a[1]).slice(0, 2).map(x => +x[0] === 72 ? '高音 do' : M.NAMES[M.idx(+x[0])]).join('、') || '暂无'}</td></tr>`;
    $('#st').innerHTML = `<div class="txt"><table><tr><th></th><td>小课</td><td>弹曲子</td><td>还不熟的音</td></tr>${db.p.map(row).join('')}</table>
<h3>怎么用</h3><p>每次 10 分钟左右，学一两节小课，再弹一首喜欢的曲子。小课按顺序打开，不计时，答错不扣分；连错两次会亮出答案。</p>
<p>小鸟停的位置和真正的五线谱完全一样。先看彩色小鸟，再换成黑音符。弹曲子时，点音符按钮可以随时切换。</p>
<h3>学什么</h3><ol>${Array.from({ length: 8 }, (_, c) => `<li><b>${T['ch' + c]}</b>：${LS.LESSONS.filter(l => l.ch === c).map(l => l.t).join('、')}</li>`).join('')}</ol>
<h3>家里有钢琴或电子琴</h3><p>把平板放在谱架上，在屏幕上听一遍，再到真琴上弹。中间的 do 在琴的正中附近，两个黑键的左边。屏幕琴键练不到手指力度和手型，想认真学琴，需要真琴和老师。</p>
<h3>没有声音</h3><p>先调高音量，再点一下屏幕。蓝牙耳机和音箱会让声音慢半拍，打拍子时请用平板自带的喇叭。</p>
<div class="row l"><button id="ul" class="tx">${db.unlock ? '恢复按顺序打开' : '打开全部小课'}</button><button id="rs" class="tx">清空${me().name}的进度</button></div>
<h3>素材</h3><p class="sm">钢琴声：Salamander Grand Piano V3，Alexander Holm，CC BY 3.0，经剪短和压缩。唱名录音：Audio-CMN，Chen Wang、Yue Tan 等，CC BY-SA 4.0，经剪辑，处理后的录音按同一协议提供。其他语音：由 Kokoro 语音模型生成（Apache 2.0）。图画：Fluent Emoji，微软，MIT。谱号：Noto Music，SIL OFL 1.1。字体：站酷快乐体，SIL OFL 1.1。曲子都是传统儿歌或公有领域作品，有简化。</p><p class="sm">进度只存在这台设备的浏览器里，不上传。</p></div>`;
    $('#ul').onclick = () => { db.unlock = !db.unlock; save(); parents(); }; let sure = 0; $('#rs').onclick = e => { if (!sure) { sure = 1; e.target.textContent = '再点一次，确认清空'; return; } Object.assign(me(), { done: {}, miss: {}, songs: {}, tune: [] }); save(); parents(); };
  }

  // ---------- 每 15 分钟提醒休息 ----------
  let used = 0; setInterval(() => { if (!document.hidden && A.ctx && !$('.rest')) { used += 5; if (used >= 900 && !/play/.test(app.className)) { used = 0; A.say('rest'); const e = document.createElement('div'); e.className = 'rest'; e.innerHTML = `${bird('#5d56b8')}<p>${T.rest}</p>${btn('ok', 'next', '继续', 'big go')}`; document.body.append(e); $('#ok', e).onclick = () => { A.hush(); e.remove(); }; } } }, 5000);
  document.addEventListener('contextmenu', e => e.preventDefault());
  document.addEventListener('pointerdown', () => A.ctx && A.ctx.state !== 'running' && A.unlock(), true);
  self.__app = { home, lesson, song, songs, free, tune, parents, start, judge, db: () => db };
  start();
})();
