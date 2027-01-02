// 世界ページの地図 data/world-map.js を作る（1回きり。地図を変える時だけ動かす）
// 元: Natural Earth 1:50m（公有）を world-atlas 2.0.2 から。図法は Natural Earth。南極と小さすぎる島は省く
const fs = require('fs'), path = require('path');
const W = 1000, rad = Math.PI / 180;
const raw = (lo, la) => { const l = lo * rad, p = la * rad, p2 = p * p, p4 = p2 * p2;
  return [l * (0.8707 - 0.131979 * p2 + p4 * (-0.013791 + p4 * (0.003971 * p2 - 0.001529 * p4))), p * (1.007226 + p2 * (0.015085 + p4 * (-0.044475 + 0.028874 * p2 - 0.005916 * p4)))]; };
const K = W / (2 * raw(180, 0)[0]), TOP = raw(0, 79)[1], proj = ([lo, la]) => { const [x, y] = raw(lo, la); return [W / 2 + x * K, (TOP - y) * K]; };
(async () => {
  const t = await (await fetch('https://cdn.jsdelivr.net/npm/world-atlas@2.0.2/countries-50m.json')).json();
  const { scale: s, translate: o } = t.transform;
  const arcs = t.arcs.map(a => { let x = 0, y = 0; return a.map(d => { x += d[0]; y += d[1]; return [x * s[0] + o[0], y * s[1] + o[1]]; }); });
  const ring = r => r.flatMap((i, k) => { const a = i < 0 ? [...arcs[~i]].reverse() : arcs[i]; return k ? a.slice(1) : a; });
  const area = p => Math.abs(p.reduce((n, q, i) => { const r = p[(i + 1) % p.length]; return n + q[0] * r[1] - r[0] * q[1]; }, 0) / 2);
  const out = {};
  for (const g of t.objects.countries.geometries) {
    if (g.id === '010' || !g.arcs) continue;
    const polys = (g.type === 'Polygon' ? [g.arcs] : g.arcs).map(p => { const r = ring(p[0]); return (r.some((q, i) => i && Math.abs(q[0] - r[i - 1][0]) > 180) ? r.map(q => q[0] < 0 ? [q[0] + 360, q[1]] : q) : r).map(proj); }); // 日付変更線をまたぐ形は右へつなげる
    const big = Math.max(...polys.map(area)); let d = '';
    for (const p of polys) {
      if (area(p) < 0.25 && area(p) < big) continue;
      const q = []; for (const v of p) { const r = [Math.round(v[0] * 5) / 5, Math.round(v[1] * 5) / 5], l = q[q.length - 1]; if (!l || Math.abs(l[0] - r[0]) + Math.abs(l[1] - r[1]) >= 0.4) q.push(r); }
      if (q.length < 3) continue;
      let c = q[0]; d += 'M' + c.map(n => +n.toFixed(1)).join(' ') + 'l' + q.slice(1).map(v => { const e = [v[0] - c[0], v[1] - c[1]]; c = v; return e.map(n => String(+n.toFixed(1)).replace('0.', '.')).join(' ').replace(/ -/g, '-'); }).join(' ') + 'z';
    }
    if (d) out[(g.id || g.properties.name) + ''] = (out[g.id] || '') + d;
  }
  const js = '// 世界ページの地図（scripts/gen-world-map.js が作る。元は公有の Natural Earth）\nwindow.WORLD_MAP = ' + JSON.stringify({ k: K, top: TOP, paths: out }).replace(/","/g, '",\n"') + ';\n';
  fs.writeFileSync(path.join(__dirname, '../data/world-map.js'), js); console.log(Object.keys(out).length, '国', js.length, '文字', 'ケニアなど', !!out['404'], !!out['702'], !!out['048'], !!out['492'], !!out['344']);
})();
