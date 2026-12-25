// 同じイベントが収集元ごとに別の名前で入った物を1件にまとめる（2026-12-25）。
// dedup-events.ps1 は名前が同じ物だけを見るので、「第3回」「2027」「｜2027年1月3日…」の違いで残っていた。
//   node scripts/merge-dupes.js          … 何をまとめるか見るだけ
//   node scripts/merge-dupes.js --write  … data/new-events.js を書き、消したページを _redirects で正しいページへ送る
// まとめる条件: 開催日と県が同じで、回数・年・記号を除いた名前が同じ（片方がもう片方を含む物は、会場が食い違わない時だけ）。
// --loose は会場が食い違っても、含む物をまとめる（人が一覧を見て確かめた時だけ使う）。
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const WRITE = process.argv.includes('--write'), LOOSE = process.argv.includes('--loose');
const extra = (process.argv.find(a => a.startsWith('--pairs=')) || '').slice(8).split(',').filter(Boolean).map(p => p.split('=').map(Number));
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8').replace(/^\uFEFF/, '');
const raw = read('data/new-events.js');
const news = JSON.parse(raw.match(/window\.NEW_EVENTS\s*=\s*(\[[\s\S]*?\]);/)[1]);
const legacy = JSON.parse(read('data/legacy-events.json'));
const legacyIds = new Set(legacy.map(e => e.id));
const all = [...legacy, ...news];

const half = s => String(s || '').normalize('NFKC');
const cut = n => half(n).replace(/\|\s*(20\d\d年|\d+月).*$/, '').trim();
const key = n => cut(n).replace(/[(\[【][^)\]】]*[)\]】]/g, '').replace(/(19|20)\d\d(年度|年)?/g, '')
  .replace(/第\s*[\d一二三四五六七八九十]+\s*回/g, '').replace(/vol\.?\s*\d+/ig, '').replace(/[^\p{L}\p{N}]/gu, '').toLowerCase();
const venue = e => {
  const v = half(e.venue);
  if (!v || /未定|未発表|^会場$|投稿者/.test(v)) return '';
  return v.replace(/^(北海道|東京都|大阪府|京都府|.{2,3}県)\s*/, '').replace(/\(.*$/, '').replace(/[^\p{L}\p{N}]/gu, '').toLowerCase();
};
// 名前は同じでも別の場所で同じ日に開く物（1件にしない）
const SEPARATE = /holidaymeeting/;

const parent = new Map(all.map(e => [e.id, e.id]));
const find = x => { while (parent.get(x) !== x) x = parent.get(x); return x; };
const join = (a, b) => { const x = find(a), y = find(b); if (x !== y) parent.set(Math.max(x, y), Math.min(x, y)); };
const groups = {};
all.forEach(e => (groups[e.date + '|' + e.prefecture] ||= []).push(e));
for (const g of Object.values(groups)) for (let i = 0; i < g.length; i++) for (let j = i + 1; j < g.length; j++) {
  const a = g[i], b = g[j], x = key(a.name), y = key(b.name), va = venue(a), vb = venue(b);
  if (/中止|順延|延期/.test(a.name + b.name) || SEPARATE.test(x) || SEPARATE.test(y) || !x || !y) continue;
  const clash = va && vb && !va.includes(vb) && !vb.includes(va);
  if (x === y || (Math.min(x.length, y.length) >= 5 && (x.includes(y) || y.includes(x)) && (!clash || LOOSE))) join(a.id, b.id);
}
extra.forEach(([a, b]) => join(a, b));

const sets = {};
all.forEach(e => (sets[find(e.id)] ||= []).push(e));
const byDetail = { dupcar: 5, careventnavi: 4, racry: 4, minkara: 3, yogcal: 2 };
const gone = new Map();
for (const s of Object.values(sets)) {
  if (s.length < 2) continue;
  s.sort((a, b) => legacyIds.has(b.id) - legacyIds.has(a.id) || a.id - b.id);
  const keep = s[0], rest = s.slice(1).filter(e => !legacyIds.has(e.id));
  if (!rest.length) continue;
  const rich = [...s].sort((a, b) => (byDetail[b.source] || 1) - (byDetail[a.source] || 1));
  if (!legacyIds.has(keep.id)) {
    for (const f of ['time', 'hours', 'fee', 'parking', 'access', 'rain', 'note']) if (!keep[f]) { const h = rich.find(e => e[f]); if (h) keep[f] = h[f]; }
    const v = rich.find(e => venue(e)); if (v) keep.venue = v.venue;
    const d = [...s].sort((a, b) => (b.description || '').length - (a.description || '').length)[0]; if (d.description) keep.description = d.description;
    const u = rich.find(e => e.url && !/infome\.htm|eventmania/.test(e.url)); if (u) keep.url = u.url;
    if (s.some(e => e.endDate > keep.endDate)) keep.endDate = s.map(e => e.endDate || '').sort().pop();
    // 収集元の見出しがおかしい物（「～ … ～」「8月11日(火) …」「…イベン」で切れた物）は、ほかの名前にする
    if (/^[～~]|^\d+月\d+日|イベン$/.test(half(keep.name))) keep.name = cut(rich.find(e => !/^[～~]|^\d+月\d+日|イベン$/.test(half(e.name)))?.name || keep.name);
    // 検索では別の書き方でも探されるので、違う書き方を2つまで残す（ページに「別の書き方」で出す）
    const aka = []; const seen = new Set([key(keep.name)]);
    for (const e of rich) { const n = cut(e.name), k = key(n); if (!seen.has(k) && n.length <= 50) { seen.add(k); aka.push(n); } }
    const list = [...new Set([...(keep.aka || []), ...aka])].slice(0, 2); if (list.length) keep.aka = list;
  }
  rest.forEach(e => gone.set(e.id, keep.id));
  if (!WRITE || rest.length) console.log(`${keep.date} 残す ${keep.id} ${keep.name.slice(0, 30)} ← ${rest.map(e => e.id + ' ' + e.name.slice(0, 26)).join(' / ')}`);
}
console.log(`まとめる: ${gone.size} 件（${news.length} → ${news.length - gone.size}）`);
if (WRITE && gone.size) {
  const kept = news.filter(e => !gone.has(e.id));
  fs.writeFileSync(path.join(ROOT, 'data/new-events.js'), '// 自動更新される。scripts/check-events.ps1 が書き換える\nwindow.NEW_EVENTS = ' + JSON.stringify(kept) + ';\n');
  // 前に送り先にした物が今回消えたら、送り先も付け替える
  let red = read('_redirects').replace(/(\/events\/)(\d+)(\.html 301)/g, (m, a, id, c) => a + (gone.get(+id) ?? id) + c);
  const block = [...gone].map(([a, b]) => `/events/${a}.html /events/${b}.html 301\n/events/${a} /events/${b}.html 301`).join('\n');
  fs.writeFileSync(path.join(ROOT, '_redirects'), red.replace(/\n*$/, '\n') + block + '\n');
}
