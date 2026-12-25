// AI 部分。原则：默认关闭，由家长打开；只发送学习等级和字词，不发送名字、年龄、录音或使用时间；
// Claude 出的题先在本地核对，算式的答案由程序计算，不采用 AI 给的答案。
(function () {
  'use strict';
  let sample = null;
  const ready = (async () => { try { sample = await window.claude?.use?.('sample') || null; } catch { sample = null; } return !!sample; })();
  const THEMES = [['🚀', '太空', '小宇航员'], ['🦕', '恐龙', '小恐龙'], ['🌲', '森林', '小狐狸'], ['⛵', '大海', '小船长'], ['❄️', '雪地', '小雪人'], ['🏰', '城堡', '小公主和小骑士']];
  const clean = (s, n) => (typeof s === 'string' ? s.replace(/[<>{}*_#`]/g, '').trim().slice(0, n) : '');

  // 核对故事，不合规矩的题目丢掉
  function check(raw, max, chars) {
    if (!raw || !Array.isArray(raw.pages)) return null;
    const pages = raw.pages.slice(0, 5).map(p => {
      const page = { text: clean(p?.text, 90), scene: clean(p?.scene, 16) }, q = p?.q;
      if (q?.type === 'math' && Number.isInteger(q.a) && Number.isInteger(q.b) && ['+', '-'].includes(q.op)) {
        const ans = q.op === '+' ? q.a + q.b : q.a - q.b, ask = clean(q.ask, 60);
        const n = (ask.match(/\d+/g) || []).map(Number);
        if (q.a > 0 && q.b > 0 && q.a <= max && ans >= 0 && ans <= max) page.q = { type: 'math', a: q.a, b: q.b, op: q.op, ans, ask: n.length === 2 && n.includes(q.a) && n.includes(q.b) ? ask : `${q.a} ${q.op === '+' ? '加' : '减'} ${q.b} 是几？` };
      } else if (q?.type === 'hanzi' && chars.includes(q.char)) page.q = { type: 'hanzi', char: q.char };
      return page;
    }).filter(p => p.text);
    return pages.length >= 3 && pages.some(p => p.q) ? { title: clean(raw.title, 20) || '小故事', pages } : null;
  }
  function storyPrompt(theme, max, chars) {
    return `你为一个五岁左右、正在学中文的孩子写一个可以玩的睡前小故事。主题：${theme[1]}，主角：${theme[2]}。
要求：
- 正好 4 页，情节连贯，有一个小困难，最后温暖地解决。
- 每页 text 是 2 到 3 个短句，合计不超过 45 个汉字，用口语，不吓人，没有打斗、受伤、陌生人带走孩子的情节。
- 每页 scene 是 2 到 3 个能表现画面的 emoji。
- 第 1、3 页的 q 是算术：{"type":"math","a":整数,"b":整数,"op":"+"或"-","ask":"用故事里的东西问的一句话，必须用阿拉伯数字写出 a 和 b，不说答案"}。所有数和得数都在 0 到 ${max} 之间，a 和 b 都大于 0。
- 第 2、4 页的 q 是认字：{"type":"hanzi","char":"一个字"}，只能从这些字里选，并且这个字要出现在该页 text 里：${chars.join('')}
- 只输出 JSON：{"title":"不超过 8 个字","pages":[{"text":"","scene":"","q":{}}]}`;
  }
  async function story(theme, max, chars, signal) {
    if (!sample) return null;
    const raw = await sample.json(storyPrompt(theme, max, chars), { signal, cache: false });
    return check(raw, max, chars);
  }
  // 不联网时的故事：情节固定，数字每次不同
  function localStory(theme, max, chars, r) {
    const { int, pick } = window.MathQuestions, hero = theme[2], top = Math.min(max, 10), a = int(r, 1, top - 1), b = int(r, 1, top - a), c = int(r, 2, top), d = int(r, 1, c - 1), [x, y] = window.MathQuestions.shuffle(r, chars);
    const thing = pick(r, [['星星', '颗', '⭐'], ['果子', '个', '🍎'], ['贝壳', '个', '🐚'], ['小灯', '盏', '🏮']]);
    return { title: `${hero}找朋友`, local: true, pages: [
      { text: `${hero}出门去找朋友。路上捡到 ${a} ${thing[1]}${thing[0]}，又捡到 ${b} ${thing[1]}。`, scene: theme[0] + thing[2], q: { type: 'math', a, b, op: '+', ans: a + b, ask: `${a} ${thing[1]}加 ${b} ${thing[1]}，一共有几${thing[1]}？` } },
      { text: '前面有一扇门，门上写着一个字。认出它，门就开啦！', scene: '🚪✨', q: { type: 'hanzi', char: x } },
      { text: `门里坐着一只小熊。${hero}有 ${c} ${thing[1]}${thing[0]}，送给小熊 ${d} ${thing[1]}。`, scene: '🐻' + thing[2], q: { type: 'math', a: c, b: d, op: '-', ans: c - d, ask: `${c} ${thing[1]}送出 ${d} ${thing[1]}，还剩几${thing[1]}？` } },
      { text: '小熊好开心，写了一个字送给新朋友。他们一起回家了。', scene: '🐻🏡🌙', q: { type: 'hanzi', char: y || x } }] };
  }
  const reportPrompt = data => `你是一位懂幼儿教育的老师。下面是一个五岁孩子在启蒙游戏里的统计，levels 里 right 是一次答对的比例，n 是题数，weak 是常错的内容。
${JSON.stringify(data)}
请用简体中文写给家长，不超过 220 字，分三段，每段前写小标题：做得好的地方、可以多玩的内容、这周在家玩什么。最后一段给 2 个不用屏幕、5 到 10 分钟、用家里现成东西就能玩的具体游戏。题数少于 10 的科目要说明还看不出来。不下诊断，不和别的孩子比较，不催进度。不用 Markdown 符号。`;
  async function report(data, onText) { return (await sample(reportPrompt(data), { onText: t => onText(t.text) })).text; }

  window.AI = { ready, THEMES, story, localStory, report, check, get on() { return !!sample; } };
})();
