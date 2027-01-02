// 新しく載ったイベントのお知らせ（X @carjam_usdm 用）の文を作る。投稿は予約 carjam-6baitai-local が Chrome で行う（APIは使わない＝0円）
//   node scripts/x-new-events.js          → 文を出す。新しい物が無い・今日もう投稿した時は NONE
//   node scripts/x-new-events.js done URL → 投稿できた後に呼ぶ。次からは、その後に増えた物だけになる
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), ST = 'C:/Users/user/Documents/car-jam-note/x-new-events-state.json';
global.window = {}; eval(fs.readFileSync(path.join(ROOT, 'data/new-events.js'), 'utf8'));
const today = new Date(Date.now() + 9 * 36e5).toISOString().slice(0, 10);
const max = Math.max(...window.NEW_EVENTS.map(e => e.id));
let s = { last: 2838, day: '', shown: 0 }; try { s = JSON.parse(fs.readFileSync(ST, 'utf8')); } catch {}
if (process.argv[2] === 'done') {
  s.log = [...(s.log || []), { day: today, upto: s.shown || max, url: process.argv[3] || '' }].slice(-60);
  s.last = s.shown || max; s.day = today;
  fs.writeFileSync(ST, JSON.stringify(s, null, 1)); console.log('控えました', s.last); process.exit();
}
const w = t => [...t.normalize('NFC')].reduce((n, c) => n + (c.codePointAt(0) <= 0x10FF ? 1 : 2), 0); // X の数え方（全角2・上限280、URLは23）
const name = e => e.name.split(/[｜|]/)[0].trim();
const list = window.NEW_EVENTS.filter(e => e.id > s.last && (e.endDate || e.date) >= today && !/中止|ガイド一覧|消防|警察/.test(e.name)).sort((a, b) => (a.date < today) - (b.date < today) || (a.date < b.date ? -1 : 1)); // 前から続く展示は後ろへ
if (!list.length || s.day === today) { console.log('NONE'); process.exit(); }
const d = e => { const x = new Date(e.date + 'T00:00:00Z'); return `${x.getUTCMonth() + 1}/${x.getUTCDate()}(${'日月火水木金土'[x.getUTCDay()]})`; };
const url = list.length === 1 ? `https://carjam-usdm.netlify.app/events/${list[0].id}.html` : 'https://carjam-usdm.netlify.app/?utm_source=x&utm_medium=social&utm_campaign=new_events';
const cut = (t, n) => t.length <= n ? t : t.slice(0, n - 1) + '…';
const prefs = [...new Set(list.map(e => e.prefecture))];
let text;
for (let n = Math.min(5, list.length); n > 0; n--) {
  const more = list.length - n;
  text = [`【新着】カーイベント${list.length}件を追加しました`, '', ...list.slice(0, n).map(e => `${d(e)} ${cut(name(e), 24)}（${e.prefecture}）`), ...(more ? [`ほか${more}件`] : []), '', '日程・会場・地図はこちら', url, '#カーイベント #車好きと繋がりたい'].join('\n');
  if (w(text.replace(url, '')) + 23 <= 270) break;
}
s.shown = max; fs.writeFileSync(ST, JSON.stringify(s, null, 1));
console.log(text);
