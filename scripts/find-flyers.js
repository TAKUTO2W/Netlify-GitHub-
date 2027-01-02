// 新しく載ったイベントの公式ページから「シェア用の画像」のアドレスを探し、data/flyers.js に足す（毎朝 daily-run.ps1 から）
// 機械だけで決めるので、確かな物だけ: ページの題名にイベント名が入っていて、ロゴや市役所の共通画像でない物
// 調べ済みの番号は data/flyers-checked.json（14日たったらもう一度見る）。画像は写さず、アドレスだけを持つ
//   node scripts/find-flyers.js [--dry]
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), OUT = path.join(ROOT, 'data/flyers.js'), CHK = path.join(ROOT, 'data/flyers-checked.json');
const DRY = process.argv.includes('--dry'), MAX = 60, AGAIN = 14;
global.window = {};
eval(fs.readFileSync(path.join(ROOT, 'data/new-events.js'), 'utf8'));
const src = fs.readFileSync(OUT, 'utf8'); eval(src);
const F = window.EVENT_FLYERS, today = new Date(Date.now() + 9 * 36e5).toISOString().slice(0, 10);
let C = {}; try { C = JSON.parse(fs.readFileSync(CHK, 'utf8')); } catch {}
const AGG = /dupcar-event|careventnavi/;
const OWN = /minkara\.carview\.co\.jp\/calendar|jimdofree|suzukacircuit/;
const SKIP = /modelcarz|twitter\.com|\/\/x\.com|instagram|facebook|youtu\.?be|lin\.ee|line\.me|tiktok|google|goo\.gl|amazon|amzn|a8\.net|hatena|threads|bsky|apple\.com|forms\.gle|rakuten|valuecommerce|\.(css|js|jpe?g|png|webp|pdf|ico)(\?|$)/i;
const COMMON = /logo|ogimage|og[-_]image\.(png|gif|jpg)|noimage|no_image|default|favicon|icon/i;
const PUBLIC = /\.lg\.jp|\/\/(www\.)?(city|town|pref|police)\./;
const get = async u => {
  const r = await fetch(u, { signal: AbortSignal.timeout(10000), headers: { 'user-agent': 'Mozilla/5.0' } });
  if (!r.ok) throw new Error(r.status);
  const b = Buffer.from(await r.arrayBuffer()); let t = b.toString('utf8');
  const m = t.match(/charset=["']?(shift_jis|euc-jp)/i); if (m) t = new TextDecoder(m[1]).decode(b);
  return [t, r.url];
};
const meta = (t, p) => { const m = t.match(new RegExp(`<meta[^>]*(?:property|name)=["']${p}["'][^>]*>`, 'i')); const c = m && m[0].match(/content=(["'])([\s\S]*?)\1/i); return c ? c[2].replace(/&amp;/g, '&').trim() : ''; };
const key = s => s.normalize('NFKC').split(/[｜|]/)[0].replace(/[(（【［\[][^)）】］\]]*[)）】］\]]/g, '').replace(/(19|20)\d\d(年度|年)?|第\s*\d+\s*回/g, '').replace(/[^\p{L}\p{N}]/gu, '').toLowerCase();
const day = (a, b) => (Date.parse(a) - Date.parse(b)) / 864e5;
(async () => {
  const list = window.NEW_EVENTS.filter(e => (e.endDate || e.date) >= today && e.url && !F[e.id] && (AGG.test(e.url) || OWN.test(e.url)) && !(C[e.id] && day(today, C[e.id]) < AGAIN))
    .sort((a, b) => a.date < b.date ? -1 : 1).slice(0, MAX);
  let i = 0, add = 0;
  const work = async () => {
    while (i < list.length) {
      const e = list[i++];
      try {
        let pages = [e.url];
        if (AGG.test(e.url)) {
          const [t] = await get(e.url), main = (t.match(/<(article|main)[\s\S]*?<\/\1>/i) || [t])[0];
          pages = [...new Set([...main.matchAll(/href=["'](https?:\/\/[^"']+)/g)].map(m => m[1].replace(/&amp;|&#038;/g, '&')).filter(x => !AGG.test(x) && !SKIP.test(x)))].slice(0, 3);
        }
        for (const p of pages) {
          if (PUBLIC.test(p)) continue;
          const [t, u] = await get(p).catch(() => ['', '']); if (!t) continue;
          const title = key((t.match(/<title[^>]*>([^<]*)/i) || [])[1] || ''), og = key(meta(t, 'og:title')), k = key(e.name), img = meta(t, 'og:image');
          if (!img || COMMON.test(img) || k.length < 4 || !(title.includes(k) || og.includes(k))) continue;
          const full = new URL(img, u).href.replace(/^http:/, 'https:')
            .replace(/(jimcdn\.com.*\/transf\/)(none|dimension=\d+x\d+)(:format=\w+)?/, '$1dimension=960x960:format=jpg'); // 元が数MBあるので小さい版
          const r = await fetch(full, { signal: AbortSignal.timeout(10000), headers: { referer: 'https://carjam-usdm.netlify.app/', 'user-agent': 'Mozilla/5.0' } });
          if (!r.ok || !/^image\//.test(r.headers.get('content-type') || '')) continue;
          F[e.id] = { img: full, page: u }; add++; console.log('画像', e.id, e.name.slice(0, 30), full); break;
        }
      } catch (x) { console.log('読めず', e.id, String(x).slice(0, 60)); }
      C[e.id] = today;
    }
  };
  await Promise.all([work(), work(), work()]);
  const ids = new Set(window.NEW_EVENTS.filter(e => (e.endDate || e.date) >= today).map(e => String(e.id)));
  for (const k in C) if (!ids.has(k)) delete C[k];
  console.log(`調べた ${list.length}件・足した ${add}件・全部で ${Object.values(F).filter(x => x.img).length}件`);
  if (DRY) return;
  fs.writeFileSync(OUT, src.slice(0, src.indexOf('window.')) + 'window.EVENT_FLYERS = ' + JSON.stringify(F).replace(/\},"/g, '},\n"') + ';\n');
  fs.writeFileSync(CHK, JSON.stringify(C) + '\n');
})();
