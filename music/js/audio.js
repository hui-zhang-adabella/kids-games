// 声音：真钢琴录音、大鼓、语音台词，全部自带，不联网。
(function () {
  const S = { ctx: null, muteVoice: false }; let out, ready = null, vTok = 0, vNode = null, el = null;
  const piano = {}, clips = new Map();
  const bytes = b64 => { const r = atob(b64), u = new Uint8Array(r.length); for (let i = 0; i < r.length; i++) u[i] = r.charCodeAt(i); return u.buffer; };
  const decode = b => new Promise((ok, no) => S.ctx.decodeAudioData(b, ok, no));
  // MP3 解码后开头有一小段空白，找到真正出声的位置，按键才跟手
  const lead = b => { const d = b.getChannelData(0); let i = 0; while (i < d.length && Math.abs(d[i]) < .006) i++; return Math.max(0, i / b.sampleRate - .003); };
  function unlock() { // 必须在点屏幕时调用，iPad 才允许出声
    if (!S.ctx) {
      S.ctx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' });
      // iPad 开了静音模式也能出声：新系统用 audioSession，旧系统循环放一段无声音频
      try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; else if (/iP(ad|hone|od)|Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1) { el = new Audio(silence()); el.loop = true; el.setAttribute('playsinline', ''); } } catch { }
      const c = S.ctx.createDynamicsCompressor(); c.threshold.value = -14; c.ratio.value = 4; out = S.ctx.createGain(); out.gain.value = .95; out.connect(c).connect(S.ctx.destination);
      ready = Promise.all(Object.entries(self.AUDIO.piano).map(async ([m, b]) => { const buf = await decode(bytes(b)); piano[m] = { buf, off: lead(buf) }; }));
    }
    if (S.ctx.state !== 'running') S.ctx.resume().catch(() => { });
    if (el && el.paused) el.play().catch(() => { });
    return ready;
  }
  function silence() { const n = 4000, u = new Uint8Array(44 + n).fill(128), v = new DataView(u.buffer), w = (o, s) => [...s].forEach((c, i) => u[o + i] = c.charCodeAt(0)); w(0, 'RIFF'); v.setUint32(4, 36 + n, true); w(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, 8000, true); v.setUint32(28, 8000, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true); w(36, 'data'); v.setUint32(40, n, true); return URL.createObjectURL(new Blob([u], { type: 'audio/wav' })); }
  document.addEventListener('visibilitychange', () => { if (!S.ctx) return; if (document.hidden) { hush(); el?.pause(); S.ctx.suspend(); } else { S.ctx.resume().catch(() => { }); el?.play().catch(() => { }); } });
  const now = () => S.ctx ? S.ctx.currentTime : 0;
  // 弹一个音。len 是秒数，不写就自然衰减
  function play(m, { at = 0, len = 2.4, vol = 1 } = {}) {
    if (!S.ctx) return; let best = null; for (const k in piano) if (best === null || Math.abs(k - m) < Math.abs(best - m)) best = +k; if (best === null) return;
    const t = Math.max(now(), at || now()), s = S.ctx.createBufferSource(), g = S.ctx.createGain(), p = piano[best]; s.buffer = p.buf; s.playbackRate.value = 2 ** ((m - best) / 12);
    g.gain.setValueAtTime(vol, t); g.gain.setValueAtTime(vol, t + len); g.gain.exponentialRampToValueAtTime(.001, t + len + .28); s.connect(g).connect(out); s.start(t, p.off); s.stop(t + len + .3); live.add(s); s.onended = () => live.delete(s); return s;
  }
  const live = new Set(), cut = () => { live.forEach(s => { try { s.stop(); } catch { } }); live.clear(); };
  function tone(f, to, t, len, vol, type = 'sine') { const o = S.ctx.createOscillator(), g = S.ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + len); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + len); o.connect(g).connect(out); o.start(t); o.stop(t + len); live.add(o); o.onended = () => live.delete(o); }
  const drum = (at = 0, vol = 1) => { if (!S.ctx) return; const t = Math.max(now(), at || now()); tone(190, 52, t, .3, .9 * vol); tone(420, 90, t, .06, .3 * vol, 'triangle'); };
  const tick = (at = 0, hi) => { if (!S.ctx) return; const t = Math.max(now(), at || now()); tone(hi ? 1500 : 1050, hi ? 1300 : 900, t, .05, .22, 'triangle'); };
  const soft = () => S.ctx && tone(300, 220, now(), .18, .12);
  const spark = () => S.ctx && [84, 88, 91, 96].forEach((m, i) => play(m, { at: now() + i * .07, len: .3, vol: .3 }));
  // 说一串台词；新的一串会打断旧的
  function hush() { vTok++; try { vNode?.stop(); } catch { } vNode = null; self.speechSynthesis?.cancel(); }
  async function say(...keys) {
    hush(); const me = vTok; if (!S.ctx || S.muteVoice) return;
    for (const k of keys.flat()) {
      if (me !== vTok) return;
      const b = self.AUDIO.voice[k];
      try {
        if (b) {
          if (!clips.has(k)) clips.set(k, await decode(bytes(b))); if (me !== vTok) return; const buf = clips.get(k);
          await new Promise(done => { const s = S.ctx.createBufferSource(); s.buffer = buf; s.connect(out); s.onended = done; vNode = s; s.start(); setTimeout(done, buf.duration * 1000 + 300); });
        } else if (self.speechSynthesis && self.LINES[k]) await new Promise(done => { const u = new SpeechSynthesisUtterance(self.LINES[k]); u.lang = 'zh-CN'; u.rate = .9; u.onend = u.onerror = done; speechSynthesis.speak(u); setTimeout(done, 1500 + self.LINES[k].length * 350); });
      } catch (e) { console.warn('台词没有播出来', k, e); }
    }
  }
  self.SND = Object.assign(S, { unlock, play, cut, drum, tick, soft, spark, say, hush, now });
})();
