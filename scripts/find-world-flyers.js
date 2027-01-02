// 世界ページのイベントの公式ページから「シェア用の画像」のアドレスを集め、data/world-flyers.js に書く（画像は写さない）
//   node scripts/find-world-flyers.js   … まだ調べていないアドレスだけ。--all で全部やり直す
// 形は { 公式ページのアドレス: 画像のアドレス }。"" は調べたが使える物が無かった印。手で "" にすればその画像を外せる
const fs = require('fs'), path = require('path');
const OUT = path.join(__dirname, '../data/world-flyers.js');
global.window = {}; eval(fs.readFileSync(path.join(__dirname, '../data/world-events.js'), 'utf8'));
let F = {}; if (fs.existsSync(OUT) && !process.argv.includes('--all')) { eval(fs.readFileSync(OUT, 'utf8')); F = window.WORLD_FLYERS; }
const UA = { 'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/142 Safari/537.36', 'accept-language': 'en,ja;q=0.8' };
const meta = (t, p) => { for (const m of t.match(/<meta[^>]*>/gi) || []) if (new RegExp(`(?:property|name)=["']?${p}["'\\s>]`, 'i').test(m)) { const c = m.match(/content=(["'])([\s\S]*?)\1/i); if (c) return c[2].replace(/&amp;/g, '&').trim(); } return ''; };
const BAD = /logo|favicon|icon[-_.]|placeholder|default|no[-_]?image|blank|\.svg/i;
// 幅と高さを頭の部分から読む（小さい物・極端に細長い物を外すため）
const size = b => {
  if (b[0] === 0x89) return [b.readUInt32BE(16), b.readUInt32BE(20)];
  if (b.toString('latin1', 0, 3) === 'GIF') return [b.readUInt16LE(6), b.readUInt16LE(8)];
  if (b.toString('latin1', 8, 12) === 'WEBP') { const k = b.toString('latin1', 12, 16); return k === 'VP8X' ? [1 + b.readUIntLE(24, 3), 1 + b.readUIntLE(27, 3)] : k === 'VP8 ' ? [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff] : [800, 450]; }
  if (b[0] === 0xff) for (let i = 2; i < b.length - 9;) { if (b[i] !== 0xff) { i++; continue; } const m = b[i + 1]; if (m >= 0xc0 && m <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(m)) return [b.readUInt16BE(i + 7), b.readUInt16BE(i + 5)]; i += 2 + b.readUInt16BE(i + 2); }
  return [0, 0];
};
(async () => {
  const list = [...new Set(window.WORLD_EVENTS.slice().sort((a, b) => a.date < b.date ? 1 : -1).map(e => e.url))].filter(u => u && !(u in F) && !/web\.archive\.org|wikipedia\.org|classicshowsuk|semanalclasico|agenda-automobile/.test(u)); /* 後ろの5つは催しごとの画像が無い */ let i = 0, ok = 0, ng = {};
  const save = () => fs.writeFileSync(OUT, '// 世界ページの画像（公式ページのシェア用画像のアドレス。scripts/find-world-flyers.js が書く）\nwindow.WORLD_FLYERS = ' + JSON.stringify(F).replace(/","/g, '",\n"') + ';\n');
  const work = async () => { while (i < list.length) {
    const u = list[i++]; F[u] = '';
    try {
      const r = await fetch(u, { signal: AbortSignal.timeout(15000), headers: UA }); if (!r.ok) throw r.status;
      const t = await r.text(), im = meta(t, 'og:image:secure_url') || meta(t, 'og:image') || meta(t, 'twitter:image'); if (!im) throw 'なし'; if (BAD.test(im.split('/').pop())) throw 'ロゴ';
      const full = new URL(im, r.url).href.replace(/^http:/, 'https:');
      const g = await fetch(full, { signal: AbortSignal.timeout(15000), headers: { ...UA, referer: 'https://carjam-usdm.netlify.app/' } });
      if (!g.ok || !/^image\//.test(g.headers.get('content-type') || '')) throw '画像が出ない';
      const b = Buffer.from(await g.arrayBuffer()), [w, h] = size(b); if (w < 400 || h < 200 || w / h > 3.2 || h / w > 1.8) throw `大きさ`; if (b.length > 3e6) throw '重い';
      F[u] = full; ok++;
    } catch (x) { const k = typeof x === 'object' ? 'つながらない' : x; ng[k] = (ng[k] || 0) + 1; }
    if (i % 50 === 0) { save(); console.log(i, ok); }
  } };
  await Promise.all(Array.from({ length: 10 }, work)); save(); console.log(`調べた ${list.length}・画像あり ${ok}`, JSON.stringify(ng));
})();
