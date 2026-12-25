// 声音：真人录音优先，其次是设备自带的朗读，最后才用 Claude 的朗读。
(function () {
  'use strict';
  let ctx = null, turn = 0, node = null, claudeTts = null;
  const cache = new Map();
  const TAG = { zh: ['zh-CN', 'zh'], en: ['en-GB', 'en-US', 'en'], no: ['nb-NO', 'no-NO', 'nb', 'no'] };
  const opt = { rate: 0.85, voices: {} };
  const synth = window.speechSynthesis;
  const list = () => (synth ? synth.getVoices() : []);
  if (synth) synth.addEventListener?.('voiceschanged', () => window.dispatchEvent(new Event('voices')));

  function audio() { if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)(); if (ctx.state === 'suspended') ctx.resume(); return ctx; }
  // 同一种语言优先用装在设备上的声音，这样文字不会离开设备
  function voice(lang) {
    for (const t of TAG[lang]) {
      const v = list().filter(x => x.lang.replace('_', '-').toLowerCase().startsWith(t.toLowerCase()));
      const local = v.filter(x => x.localService);
      if (local.length) return local.find(x => /premium|enhanced|siri|高/i.test(x.name)) || local[0];
    }
    return null;
  }
  async function clip(key) {
    if (cache.has(key)) return cache.get(key);
    const raw = atob(self.AUDIO[key]), u8 = new Uint8Array(raw.length);
    for (let i = 0; i < raw.length; i++) u8[i] = raw.charCodeAt(i);
    const buf = await audio().decodeAudioData(u8.buffer);
    cache.set(key, buf); return buf;
  }
  function playClip(buf, me) {
    return new Promise(done => { if (me !== turn) return done(); const s = audio().createBufferSource(); s.buffer = buf; s.connect(audio().destination); s.onended = done; node = s; s.start(); setTimeout(done, buf.duration * 1000 + 400); });
  }
  async function sayText(text, lang, me) {
    const v = voice(lang);
    if (v) return new Promise(done => {
      const u = new SpeechSynthesisUtterance(text); u.voice = v; u.lang = v.lang; u.rate = lang === 'zh' ? opt.rate : opt.rate * 0.92; u.onend = u.onerror = done;
      synth.speak(u); setTimeout(done, 2500 + text.length * 420);
      const w = setInterval(() => { if (me !== turn) { clearInterval(w); done(); } }, 120); u.addEventListener('end', () => clearInterval(w));
    });
    if (claudeTts) await claudeTts.speak(text, { rate: Math.max(0.7, opt.rate), language: { zh: 'zh-CN', en: 'en', no: 'nb-NO' }[lang] }).catch(() => {});
  }
  function stop() { turn++; try { node?.stop(); } catch {} synth?.cancel(); claudeTts?.stop?.(); }
  // 依次播放一串声音；新的一串会打断旧的
  async function say(parts) {
    stop(); const me = turn;
    for (const p of [].concat(parts)) {
      if (me !== turn) return;
      try {
        const key = p.syl || p.word;
        if (key && self.AUDIO[key]) await playClip(await clip(key), me);
        else if (p.t || p.word) await sayText(p.t || p.word, p.lang || 'zh', me);
      } catch (e) { console.warn('声音没有播出来', e); }
      if (me === turn) await new Promise(r => setTimeout(r, 130));
    }
  }
  // 合成的小音效，不需要文件
  function fx(kind) {
    if (opt.mute) return;
    let c; try { c = audio(); } catch { return; }
    const t = c.currentTime, tone = (f, at, len, type = 'sine', to = f, vol = 0.14) => { const o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f, t + at); o.frequency.exponentialRampToValueAtTime(to, t + at + len); g.gain.setValueAtTime(vol, t + at); g.gain.exponentialRampToValueAtTime(0.001, t + at + len); o.connect(g).connect(c.destination); o.start(t + at); o.stop(t + at + len); };
    ({ good: () => { tone(660, 0, 0.14); tone(990, 0.1, 0.25); }, soft: () => tone(300, 0, 0.18, 'sine', 230, 0.09), tap: () => tone(520, 0, 0.07, 'triangle', 620, 0.09), shoot: () => tone(880, 0, 0.22, 'square', 160, 0.05), boom: () => { tone(170, 0, 0.3, 'sawtooth', 45, 0.12); tone(90, 0, 0.35, 'triangle', 40, 0.2); }, paint: () => { tone(420, 0, 0.16, 'triangle', 840, 0.1); tone(840, 0.1, 0.16, 'sine', 1260, 0.08); }, win: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.13, 0.32, 'triangle', f, 0.13)), stone: () => tone(1100, 0, 0.06, 'triangle', 380, 0.2) })[kind]?.();
  }
  window.Speech = { say, stop, fx, opt, voice, unlock: audio, setClaude: t => { claudeTts = t; }, get claude() { return !!claudeTts; } };
})();
