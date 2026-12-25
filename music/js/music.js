// 乐理和曲谱。音高用 MIDI 编号，中央 C（哆）是 60；时值以四分音符为 1。
(function () {
  const SC = [0, 2, 4, 5, 7, 9, 11];
  const dia = m => { const p = SC.indexOf(m % 12); return (Math.floor(m / 12) - 1) * 7 + p; }; // 中央 C 是 28
  const fromDia = d => (Math.floor(d / 7) + 1) * 12 + SC[((d % 7) + 7) % 7];
  const idx = m => SC.indexOf(m % 12);
  const isBlack = m => SC.indexOf(m % 12) < 0;
  const NAMES = ['do', 're', 'mi', 'fa', 'sol', 'la', 'si'];
  const COLORS = ['#e23b3f', '#f5822a', '#eebb00', '#63b63a', '#0f9486', '#5d56b8', '#e0559b'];
  // 朗读编号：高音哆单独一个
  const voice = (m, hi = 72) => (m === hi ? 7 : idx(m));
  const K = { C: 60, D: 62, E: 64, F: 65, G: 67, A: 69, B: 71, H: 72 };
  // 写法："E D C2 F.5 E1.5 | …"，字母后面是拍数，不写就是 1 拍；H 是高音哆；| 只为好读
  const parse = s => s.replace(/\|/g, ' ').trim().split(/\s+/).map(t => ({ m: K[t[0]], d: t.length > 1 ? +t.slice(1) : 1 }));
  const S = (id, art, bpm, s) => ({ id, art, bpm, notes: parse(s) });
  const SONGS = [
    S('hot', 'bread', 92, 'E D C2 | E D C2 | C0.5 C0.5 C0.5 C0.5 D0.5 D0.5 D0.5 D0.5 | E D C2'),
    S('mary', 'ewe', 104, 'E D C D | E E E2 | D D D2 | E E E2 | E D C D | E E E E | D D E D | C4'),
    S('ode', 'sun-with-face', 104, 'E E F G | G F E D | C C D E | E1.5 D0.5 D2 | E E F G | G F E D | C C D E | D1.5 C0.5 C2'),
    S('bell', 'bell', 126, 'E E E2 | E E E2 | E G C1.5 D0.5 | E4 | F F F1.5 F0.5 | F E E E0.5 E0.5 | E D D E | D2 G2 | E E E2 | E E E2 | E G C1.5 D0.5 | E4 | F F F1.5 F0.5 | F E E E0.5 E0.5 | G G F D | C4'),
    S('duck', 'duck', 112, 'C D E F | G2 G2 | A A A A | G4 | A A A A | G4 | F F F F | E2 E2 | G G G G | C4'),
    S('star', 'glowing-star', 100, 'C C G G | A A G2 | F F E E | D D C2 | G G F F | E E D2 | G G F F | E E D2 | C C G G | A A G2 | F F E E | D D C2'),
    S('tiger', 'tiger-face', 112, 'C D E C | C D E C | E F G2 | E F G2 | G0.5 A0.5 G0.5 F0.5 E C | G0.5 A0.5 G0.5 F0.5 E C | C G C2 | C G C2')
  ];
  // 每小节第一拍配一个低音
  const bass = m => ({ 0: 48, 2: 43, 4: 48, 5: 41, 7: 48, 9: 41, 11: 43 })[m % 12];
  self.MUSIC = { dia, fromDia, idx, isBlack, NAMES, COLORS, voice, SONGS, bass, parse };
})();
