// 世界ページ。データは data/world-events.js（日本の一覧とは完全に別）
(function () {
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const pad = n => String(n).padStart(2, '0');
  const n = new Date(), today = `${n.getFullYear()}-${pad(n.getMonth() + 1)}-${pad(n.getDate())}`;
  const every = (window.WORLD_EVENTS || []).slice().sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : 0);
  const years = [...new Set(every.map(e => e.endDate.slice(0, 4)))].sort().reverse();
  // はじめは、これから開催の分がいちばん近い年を出す
  const next = every.find(e => e.endDate >= today) || every[every.length - 1];
  let page = 1, year = next ? next.endDate.slice(0, 4) : '', all = [];
  const st = { region: '', country: '', area: '', month: '', cat: '', q: '' };
  const $ = id => document.getElementById(id);

  // 国ごとの [地域, 地図の番号（ISO）, 印を置く経度, 緯度]
  const C = {
    US: ['北米', 840, -98, 39], CA: ['北米', 124, -106, 57],
    MX: ['中南米', 484, -102, 23.5], CR: ['中南米', 188, -84, 10], CO: ['中南米', 170, -73, 4], PE: ['中南米', 604, -75, -10], BR: ['中南米', 76, -52, -10], PY: ['中南米', 600, -58, -23], CL: ['中南米', 152, -71, -33], AR: ['中南米', 32, -65, -37],
    GB: ['イギリス・アイルランド', 826, -1.5, 53], IE: ['イギリス・アイルランド', 372, -8, 53.2],
    DE: ['西ヨーロッパ', 276, 10.3, 51], FR: ['西ヨーロッパ', 250, 2.3, 46.8], BE: ['西ヨーロッパ', 56, 4.5, 50.3], NL: ['西ヨーロッパ', 528, 5.6, 52.6], LU: ['西ヨーロッパ', 442, 6.1, 49.7], CH: ['西ヨーロッパ', 756, 8, 46.8], AT: ['西ヨーロッパ', 40, 14.5, 47.5], MC: ['西ヨーロッパ', 492, 7.4, 43.7],
    SE: ['北ヨーロッパ', 752, 15.5, 62], NO: ['北ヨーロッパ', 578, 9, 61.5], FI: ['北ヨーロッパ', 246, 26, 63.5], DK: ['北ヨーロッパ', 208, 9.3, 56], IS: ['北ヨーロッパ', 352, -18.5, 65], EE: ['北ヨーロッパ', 233, 25.8, 58.8], LV: ['北ヨーロッパ', 428, 25.5, 56.9], LT: ['北ヨーロッパ', 440, 24, 55.3],
    IT: ['南ヨーロッパ', 380, 12, 43], ES: ['南ヨーロッパ', 724, -3.7, 40], PT: ['南ヨーロッパ', 620, -8.3, 39.6], GR: ['南ヨーロッパ', 300, 22, 39.3], SM: ['南ヨーロッパ', 674, 12.5, 43.9], TR: ['南ヨーロッパ', 792, 34, 39],
    PL: ['東ヨーロッパ', 616, 19.3, 52], CZ: ['東ヨーロッパ', 203, 15.3, 49.8], HU: ['東ヨーロッパ', 348, 19.3, 47.1], HR: ['東ヨーロッパ', 191, 16, 45.4], RS: ['東ヨーロッパ', 688, 20.8, 44],
    AE: ['中東', 784, 54.5, 23.7], SA: ['中東', 682, 44.5, 24], QA: ['中東', 634, 51.2, 25.3], BH: ['中東', 48, 50.5, 26.1], KW: ['中東', 414, 47.6, 29.3], OM: ['中東', 512, 57, 21], JO: ['中東', 400, 36.5, 31.2],
    ZA: ['アフリカ', 710, 24, -29.5], MA: ['アフリカ', 504, -6.5, 32], KE: ['アフリカ', 404, 37.8, 0.5], EG: ['アフリカ', 818, 29.5, 26.5],
    CN: ['東アジア', 156, 104, 35], KR: ['東アジア', 410, 127.8, 36.3], TW: ['東アジア', 158, 121, 23.7], HK: ['東アジア', 344, 114.2, 22.3], MO: ['東アジア', 446, 113.5, 22.2], KZ: ['東アジア', 398, 67, 48],
    TH: ['東南アジア', 764, 101, 15.5], MY: ['東南アジア', 458, 102.3, 4], SG: ['東南アジア', 702, 103.8, 1.3], ID: ['東南アジア', 360, 113, -1], PH: ['東南アジア', 608, 122, 13], VN: ['東南アジア', 704, 108, 14],
    IN: ['南アジア', 356, 78.5, 22], PK: ['南アジア', 586, 69, 30], LK: ['南アジア', 144, 80.7, 7.8],
    AU: ['オセアニア', 36, 134, -25], NZ: ['オセアニア', 554, 172.5, -42],
    // 2027-01-03 に足した国（イベントが無い国は出ないだけ）
    GT: ['中南米', 320, -90.3, 15.6], PA: ['中南米', 591, -80, 8.5], DO: ['中南米', 214, -70.5, 18.9], PR: ['中南米', 630, -66.4, 18.2], JM: ['中南米', 388, -77.3, 18.1], TT: ['中南米', 780, -61.3, 10.4], EC: ['中南米', 218, -78.3, -1.5], UY: ['中南米', 858, -56, -33], BO: ['中南米', 68, -64.7, -17], SV: ['中南米', 222, -88.9, 13.7], HN: ['中南米', 340, -86.6, 14.8], NI: ['中南米', 558, -85, 12.8], CU: ['中南米', 192, -79, 22], BB: ['中南米', 52, -59.5, 13.2], VE: ['中南米', 862, -66, 7], AW: ['中南米', 533, -70, 12.5], CW: ['中南米', 531, -69, 12.2], GY: ['中南米', 328, -59, 5], SR: ['中南米', 740, -56, 4], BS: ['中南米', 44, -77.4, 25], KY: ['中南米', 136, -81.2, 19.3], BZ: ['中南米', 84, -88.6, 17.2], GP: ['中南米', 312, -61.5, 16.2], MQ: ['中南米', 474, -61, 14.6],
    FO: ['北ヨーロッパ', 234, -7, 62],
    MT: ['南ヨーロッパ', 470, 14.4, 35.9], CY: ['南ヨーロッパ', 196, 33.2, 35], AD: ['南ヨーロッパ', 20, 1.6, 42.5],
    BG: ['東ヨーロッパ', 100, 25.2, 42.7], RO: ['東ヨーロッパ', 642, 25, 45.9], SK: ['東ヨーロッパ', 703, 19.5, 48.7], SI: ['東ヨーロッパ', 705, 14.8, 46.1], BA: ['東ヨーロッパ', 70, 17.8, 44.2], ME: ['東ヨーロッパ', 499, 19.3, 42.8], MK: ['東ヨーロッパ', 807, 21.7, 41.6], AL: ['東ヨーロッパ', 8, 20, 41], UA: ['東ヨーロッパ', 804, 31.5, 49], MD: ['東ヨーロッパ', 498, 28.5, 47], GE: ['東ヨーロッパ', 268, 43.5, 42.1], AM: ['東ヨーロッパ', 51, 45, 40.2], AZ: ['東ヨーロッパ', 31, 47.7, 40.3], BY: ['東ヨーロッパ', 112, 28, 53.5], XK: ['東ヨーロッパ', 383, 20.9, 42.6],
    LI: ['西ヨーロッパ', 438, 9.55, 47.15], JE: ['西ヨーロッパ', 832, -2.1, 49.2],
    IL: ['中東', 376, 35, 31.3], LB: ['中東', 422, 35.9, 33.9], IQ: ['中東', 368, 43.7, 33], IR: ['中東', 364, 54, 32.5], SY: ['中東', 760, 38.5, 35], PS: ['中東', 275, 35.2, 31.9], YE: ['中東', 887, 47.5, 15.8],
    UG: ['アフリカ', 800, 32.4, 1.3], NG: ['アフリカ', 566, 8, 9.5], GH: ['アフリカ', 288, -1.2, 7.9], NA: ['アフリカ', 516, 17.2, -22], BW: ['アフリカ', 72, 24, -22.2], TZ: ['アフリカ', 834, 35, -6.3], RW: ['アフリカ', 646, 29.9, -2], SN: ['アフリカ', 686, -14.5, 14.5], TN: ['アフリカ', 788, 9.5, 34], DZ: ['アフリカ', 12, 2.6, 28], ET: ['アフリカ', 231, 39.5, 8.6], ZW: ['アフリカ', 716, 29.8, -19], ZM: ['アフリカ', 894, 27.8, -13.5], MZ: ['アフリカ', 508, 37.5, -14], AO: ['アフリカ', 24, 17.5, -12.3], CI: ['アフリカ', 384, -5.5, 7.5], CM: ['アフリカ', 120, 12.7, 5.7], MU: ['アフリカ', 480, 57.5, -20.2], MG: ['アフリカ', 450, 46.7, -19.4], MW: ['アフリカ', 454, 34.2, -13.2], MR: ['アフリカ', 478, -10.5, 20], LY: ['アフリカ', 434, 17.3, 27], SZ: ['アフリカ', 748, 31.5, -26.5], LS: ['アフリカ', 426, 28.2, -29.6], BI: ['アフリカ', 108, 29.9, -3.4], SC: ['アフリカ', 690, 55.5, -4.7], RE: ['アフリカ', 638, 55.5, -21.1],
    MN: ['東アジア', 496, 103.5, 46.8], UZ: ['東アジア', 860, 63.5, 41.7], KG: ['東アジア', 417, 74.6, 41.4],
    KH: ['東南アジア', 116, 105, 12.7], LA: ['東南アジア', 418, 103, 18.5], MM: ['東南アジア', 104, 96.5, 21], BN: ['東南アジア', 96, 114.7, 4.6], TL: ['東南アジア', 626, 125.8, -8.8],
    BD: ['南アジア', 50, 90.3, 24], NP: ['南アジア', 524, 84, 28.2], BT: ['南アジア', 64, 90.4, 27.4], MV: ['南アジア', 462, 73.4, 3.5],
    GU: ['オセアニア', 316, 144.8, 13.5], FJ: ['オセアニア', 242, 178, -17.8], PG: ['オセアニア', 598, 144, -6.5], NC: ['オセアニア', 540, 165.5, -21.3], PF: ['オセアニア', 258, -149.5, -17.6], MP: ['オセアニア', 580, 145.7, 15.2], VU: ['オセアニア', 548, 167, -16], WS: ['オセアニア', 882, -172, -13.7], TO: ['オセアニア', 776, -175, -21.1],
  };
  // 地域ごとに地図で見せる範囲 [西, 北, 東, 南]
  const BOX = { '北米': [-135, 62, -60, 22], '中南米': [-112, 30, -36, -54], 'イギリス・アイルランド': [-16, 60, 7, 49], '西ヨーロッパ': [-9, 55.5, 21, 42.5], '北ヨーロッパ': [-22, 70, 38, 53.5], '南ヨーロッパ': [-12, 47.5, 42, 35], '東ヨーロッパ': [8, 55.5, 33, 41.5], '中東': [30, 36, 64, 14], 'アフリカ': [-24, 37, 56, -36], '東アジア': [62, 54, 146, 16], '東南アジア': [90, 24, 140, -11], '南アジア': [58, 37, 98, 5], 'オセアニア': [108, -8, 180, -48] };
  const REG = Object.keys(BOX), reg = e => (C[e.cc] || ['その他'])[0], M = window.WORLD_MAP || { k: 1, top: 1, paths: {} }, ISO = {};
  Object.keys(C).forEach(c => ISO[String(C[c][1]).padStart(3, '0')] = c);
  const nameOf = {}; every.forEach(e => nameOf[e.cc] = e.country);
  // 経度・緯度 → 地図の場所（scripts/gen-world-map.js と同じ図法）
  const px = (lo, la) => {
    const l = lo * Math.PI / 180, p = la * Math.PI / 180, a = p * p, b = a * a;
    return [500 + M.k * l * (0.8707 - 0.131979 * a + b * (-0.013791 + b * (0.003971 * a - 0.001529 * b))), (M.top - p * (1.007226 + a * (0.015085 + b * (-0.044475 + 0.028874 * a - 0.005916 * b)))) * M.k];
  };
  const WORLD = [40, 0, 945, 445];
  function view() {
    const b = BOX[st.region]; if (!b) return WORLD;
    const ps = [[b[0], b[1]], [b[2], b[1]], [b[0], b[3]], [b[2], b[3]], [(b[0] + b[2]) / 2, b[1]], [(b[0] + b[2]) / 2, b[3]]].map(v => px(...v));
    let x0 = Math.min(...ps.map(p => p[0])), x1 = Math.max(...ps.map(p => p[0])), y0 = Math.min(...ps.map(p => p[1])), y1 = Math.max(...ps.map(p => p[1]));
    const r = WORLD[2] / WORLD[3], w = Math.max(x1 - x0, (y1 - y0) * r), h = w / r;
    return [(x0 + x1 - w) / 2, (y0 + y1 - h) / 2, w, h];
  }
  const flag = (cc, big) => `<span class="fi fi-${esc(cc.toLowerCase())}${big ? ' w-bigflag' : ''}"></span>`;
  let openAll = false;

  function pick(cc) { st.country = st.country === nameOf[cc] ? '' : nameOf[cc]; if (st.country) st.region = C[cc][0]; st.area = ''; draw(); }

  function drawRegions() {
    const per = {}; all.forEach(e => per[e.cc] = (per[e.cc] || 0) + 1);
    const v = view(), z = v[2] / WORLD[2], sel = st.country && Object.keys(nameOf).find(c => nameOf[c] === st.country);
    const phone = window.innerWidth < 700 ? 1.9 : 1, R = 11 * z * phone;
    // 国の色は件数で3段階
    const lv = n => !n ? '' : n >= 20 ? ' l3' : n >= 6 ? ' l2' : ' l1';
    const land = Object.keys(M.paths).map(id => {
      const c = ISO[id], n = c && per[c];
      return n ? `<path class="has${lv(n)}${sel === c ? ' active' : ''}" data-c="${c}" d="${M.paths[id]}"><title>${esc(nameOf[c])}（${n}件）</title></path>` : `<path d="${M.paths[id]}"/>`;
    }).join('');
    // 件数の印は多い国から置き、重なる物は置かない（地域で拡大すると全部出る）
    const put = [], pins = Object.keys(per).filter(c => C[c]).sort((a, b) => (b === sel) - (a === sel) || per[b] - per[a]).map(c => {
      const [x, y] = px(C[c][2], C[c][3]);
      if (put.some(q => Math.hypot(q[0] - x, q[1] - y) < R * 1.9)) return '';
      put.push([x, y]);
      const name = st.region === C[c][0] ? `<text class="w-pname" x="${x}" y="${y + R * 2.1}" font-size="${R * .95}" stroke-width="${R * .22}">${esc(nameOf[c])}</text>` : '';
      return `<g class="w-pin${sel === c ? ' active' : ''}" data-c="${c}"><circle cx="${x}" cy="${y}" r="${R}"/><text x="${x}" y="${y}" dy=".35em" font-size="${R * (per[c] > 99 ? .92 : 1.1)}">${per[c]}</text>${name}</g>`;
    }).join('');
    $('map').innerHTML = `<svg viewBox="${v.map(n => n.toFixed(1)).join(' ')}" role="img" aria-label="国を選ぶ世界地図"><g stroke-width="${.6 * z}">${land}</g>${pins}</svg>` + (st.region ? '<button class="w-back" type="button">← 世界全体に戻る</button>' : '<span class="w-hint">国か数字を押すと、その国のイベントだけになります</span>');
    $('map').querySelectorAll('[data-c]').forEach(g => g.onclick = () => pick(g.dataset.c));
    const back = $('map').querySelector('.w-back'); if (back) back.onclick = () => { st.region = st.country = st.area = ''; draw(); };

    const num = r => all.filter(e => reg(e) === r).length;
    $('regions').innerHTML = ['', ...REG].filter(r => !r || num(r)).map(r => `<button data-r="${r}" class="${st.region === r ? 'active' : ''}">${r || 'すべて'}<b>${r ? num(r) : all.length}</b></button>`).join('');
    $('regions').querySelectorAll('button').forEach(el => el.onclick = () => { st.region = st.region === el.dataset.r ? '' : el.dataset.r; st.country = st.area = ''; draw(); });

    const cs = Object.keys(per).filter(c => !st.region || (C[c] || [])[0] === st.region).sort((a, b) => per[b] - per[a]), cut = !st.region && !openAll && cs.length > 16;
    $('countries').innerHTML = (cut ? cs.slice(0, 16) : cs).map(c => `<button data-c="${c}" class="${sel === c ? 'active' : ''}">${flag(c)}${esc(nameOf[c])}<b>${per[c]}</b></button>`).join('')
      + (!st.region && cs.length > 16 ? `<button class="w-more">${cut ? `ほかの${cs.length - 16}か国も見る` : '閉じる'}</button>` : '');
    $('countries').querySelectorAll('[data-c]').forEach(g => g.onclick = () => pick(g.dataset.c));
    const more = $('countries').querySelector('.w-more'); if (more) more.onclick = () => { openAll = !openAll; draw(true); };

    // アメリカは広いので4つに分ける
    const us = st.country === 'アメリカ' ? all.filter(e => e.cc === 'US') : [];
    $('areas').innerHTML = us.length ? Object.keys(US).map(a => [a, us.filter(e => usArea(e) === a).length]).filter(a => a[1]).map(([a, n]) => `<button data-a="${a}" class="${st.area === a ? 'active' : ''}">${a}<b>${n}</b></button>`).join('') : '';
    $('areas').querySelectorAll('button').forEach(b => b.onclick = () => { st.area = st.area === b.dataset.a ? '' : b.dataset.a; draw(); });
  }
  const US = {
    '西海岸・ハワイ': /カリフォルニア|ワシントン州|オレゴン|ハワイ|アラスカ|ロングビーチ|ポモナ|ジョンソンバレー|サンペドロ|ロサンゼルス|ペブルビーチ|モントレー|カーメル|エバーグリーン/,
    '西部・山岳': /アリゾナ|ネバダ|ユタ|アイダホ|モンタナ|ワイオミング|ニューメキシコ|コロラド|スコッツデール|モアブ|ラスベガス/,
    '中西部': /インディアナ|ミシガン|カンザス|ダコタ|イリノイ|オハイオ|ミネソタ|ミズーリ|ネブラスカ|アイオワ|ウィスコンシン|シカゴ|デトロイト|サウスヘブン/,
    '南部': /フロリダ|テキサス|アラバマ|アーカンソー|ルイジアナ|カロライナ|ジョージア|ミシシッピ|テネシー|ケンタッキー|オクラホマ|バージニア|キシミー|デイトナ|コンロー|アメリアアイランド|オーランド|ボウリンググリーン|ブレーゼルトン/,
    '北東部': /./,
  };
  const usArea = e => Object.keys(US).find(a => US[a].test(e.city));

  // 画像は公式ページのシェア用画像。無い物・出せない物は国旗
  const photo = e => (window.WORLD_PHOTOS || []).find(p => new RegExp(p.pat).test(e.name));
  const img = e => (window.WORLD_FLYERS || {})[e.url] || (photo(e) || {}).img || '';
  const credit = e => (window.WORLD_FLYERS || {})[e.url] || !photo(e) ? '画像：' + host(e.url) : '写真：' + photo(e).credit;
  const host = u => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return ''; } };
  // 主催者の公式ではなく、各国のイベントカレンダーや百科事典に飛ぶ物
  const guide = u => /wikipedia\.org|carevents\.com|classicshowsuk|agenda-automobile|semanalclasico|eventosmotor|web\.archive\.org|musclecarmag|autoblog\.nl/.test(host(u));
  window.wNoImg = el => { const b = el.closest('[data-cc]'); b.classList.add('noimg'); b.querySelectorAll('img').forEach(i => i.remove()); b.insertAdjacentHTML('afterbegin', flag(b.dataset.cc, 1)); };
  const pic = e => img(e) ? `<div class="big-img" data-cc="${esc(e.cc)}"><img class="big-blur" src="${esc(img(e))}" alt="" aria-hidden="true" loading="lazy"><img src="${esc(img(e))}" alt="${esc(e.name)}の画像" loading="lazy" onerror="wNoImg(this)">` : `<div class="big-img noimg" data-cc="${esc(e.cc)}">${flag(e.cc, 1)}`;

  // 注目の大型イベント。上にある物ほど優先し、画像がある物から20件を日付順に出す
  const BIG = [/^SEMA Show/, /Goodwood Festival of Speed/, /24 Hours of Le Mans/, /^Detroit Auto Show/, /Pebble Beach Concours/, /Indianapolis 500/, /^DAYTONA 500/, /Formula 1 Monaco/, /^Dakar Rally/, /^Summernats \d/, /24h N.rburgring/, /^Essen Motor Show/, /Grand National Roadster/, /IAA MOBILITY/, /New York International Auto/, /^R.tromobile/, /Goodwood Revival/, /Hot August Nights/, /^Auto Shanghai/, /Gatebil Main/, /Barrett-Jackson.*Scottsdale/, /King of the Hammers/, /TUNING WORLD/, /1000 Miglia/, /Bathurst 1000/, /Rolex 24/, /Formula DRIFT.*Round 1:/, /Chicago Auto Show/, /Amelia Concours/, /Safari Rally Kenya/, /Le Mans Classic/, /Las Vegas Grand Prix/, /Baja 1000/, /Singapore Grand Prix/, /Easter Jeep/, /Bharat Mobility/, /Ultrace Poland/, /Petit Le Mans/];
  function drawBig() {
    const list = BIG.map(r => every.find(e => r.test(e.name) && e.endDate >= today)).filter(e => e && img(e)).slice(0, 20).sort((a, b) => a.date < b.date ? -1 : 1), box = $('w-big');
    if (!list.length) return;
    const t0 = Date.parse(today), track = box.querySelector('.big-track');
    track.innerHTML = list.map(e => {
      const left = Math.round((Date.parse(e.date) - t0) / 864e5);
      return `<a class="big-card" href="${esc(e.url)}" target="_blank" rel="noopener">${pic(e)}<span class="big-left">${left > 0 ? `あと${left}日` : '開催中'}</span></div>
        <div class="big-body"><div class="w-place">${flag(e.cc)}${esc(e.country)}・${esc(e.city)}</div><div class="big-name">${esc(e.nameJa || e.name)}</div><div class="w-ja">${esc(e.name)}</div><div class="big-date">${e.date.slice(0, 4)}年${range(e)}</div><div class="big-credit">${esc(credit(e))}</div></div></a>`;
    }).join('');
    box.hidden = false;
    let aim = null, timer;
    box.querySelectorAll('.big-arrow').forEach(b => b.onclick = () => {
      const w = track.firstElementChild.offsetWidth + 14, dir = +b.dataset.dir, end = track.scrollWidth - track.clientWidth, now = aim ?? track.scrollLeft, step = Math.max(1, Math.floor((track.clientWidth + 14) / w)) * w;
      const to = dir > 0 ? (now >= end - 5 ? 0 : Math.min(end, now + step)) : (now <= 5 ? end : Math.max(0, now - step));
      aim = to; clearTimeout(timer); timer = setTimeout(() => { aim = null; }, 900); track.scrollTo({ left: to, behavior: 'smooth' });
    });
  }
  function options(id, label, vals, cur, fmt) {
    $(id).innerHTML = `<option value="">${label}</option>` + vals.map(v => `<option value="${esc(v)}"${v === cur ? ' selected' : ''}>${esc(fmt ? fmt(v) : v)}</option>`).join('');
  }
  const day = (s, m) => { const d = new Date(s + 'T00:00:00'); return `${m ? d.getMonth() + 1 + '月' : ''}${d.getDate()}日（${'日月火水木金土'[d.getDay()]}）`; };
  const range = e => e.date === e.endDate ? day(e.date, 1) : `${day(e.date, 1)}〜${day(e.endDate, e.date.slice(0, 7) !== e.endDate.slice(0, 7))}`;
  const ym = v => `${v.slice(0, 4)}年${+v.slice(5)}月`;
  const acc = a => a === '一般OK' ? '<span class="w-access ok">一般OK</span>' : a === '業界向け' ? '<span class="w-access trade">業界向け</span>' : '<span class="w-access">入場条件は公式で</span>';
  const catCls = { 'レース・ドリフト': 'race', 'カスタム・チューニング': 'custom', 'モーターショー': 'motor', 'クラシックカー': 'classic', 'カーミーティング': 'meeting', 'オフロード・SUV': 'offroad' };

  function draw(keepPage) {
    if (keepPage !== true) page = 1;
    // これからの分を先に、終わった分は後ろに新しい順（終わった年は日付順のまま）
    const y = every.filter(e => e.endDate.startsWith(year)), coming = y.filter(e => e.endDate >= today);
    all = coming.length ? coming.concat(y.filter(e => e.endDate < today).reverse()) : y;
    $('years').innerHTML = years.map(v => `<button class="year-tab${v === year ? ' active' : ''}" data-y="${v}">${v}<small>${every.filter(e => e.endDate.startsWith(v)).length.toLocaleString()}件</small></button>`).join('');
    $('years').querySelectorAll('button').forEach(b => b.onclick = () => { year = b.dataset.y; st.month = ''; draw(); });
    drawRegions();
    const inRegion = all.filter(e => !st.region || reg(e) === st.region);
    const per = {}; inRegion.forEach(e => per[e.country] = (per[e.country] || 0) + 1);
    options('f-country', 'すべての国', Object.keys(per).sort((a, b) => per[b] - per[a]), st.country, c => `${c}（${per[c]}）`);
    options('f-month', 'すべての月', [...new Set(all.map(e => e.date.slice(0, 7)))].sort(), st.month, ym);
    options('f-cat', 'すべてのジャンル', Object.keys(catCls).filter(c => all.some(e => e.category === c)), st.cat);
    const q = st.q.trim().toLowerCase();
    const list = inRegion.filter(e => (!st.country || e.country === st.country) && (!st.area || usArea(e) === st.area) && (!st.month || e.date.startsWith(st.month)) && (!st.cat || e.category === st.cat)
      && (!q || [e.name, e.nameJa, e.city, e.country, e.venue].join(' ').toLowerCase().includes(q)));
    $('title').textContent = (st.country || st.region || 'すべての国') + (st.area ? `（${st.area}）` : '');
    $('count').textContent = `${list.length}件`;
    let m = '';
    const SIZE = 50, pages = Math.max(1, Math.ceil(list.length / SIZE)), from = (page - 1) * SIZE, shown = list.slice(from, from + SIZE);
    $('list').innerHTML = !list.length ? '<div class="empty-state"><p>条件に合うイベントが見つかりません</p></div>' : '<div class="events-grid">' + shown.map(e => {
      const head = e.date.slice(0, 7) !== m ? `<h2 class="w-monthhead">${ym(m = e.date.slice(0, 7))}</h2>` : '';
      return head + `<article class="event-card${coming.length && e.endDate < today ? ' ended' : ''}">${pic(e)}<span class="w-day">${range(e)}</span></div><div class="event-card-body">
        <div class="event-card-top"><div class="w-place">${flag(e.cc)}${esc(e.country)}・${esc(e.city)}</div>${acc(e.access)}</div>
        <div class="event-name">${esc(e.name)}</div>${e.nameJa && e.nameJa !== e.name ? `<div class="w-ja">${esc(e.nameJa)}</div>` : ''}
        <div class="event-desc">${esc(e.description)}</div>
        <div class="event-meta"><div class="event-meta-row"><i class="ti ti-map-pin event-meta-icon"></i>${esc(e.venue)}</div><div><span class="event-cat cat-${catCls[e.category] || 'meeting'}">${esc(e.category)}</span></div>${img(e) ? `<div class="big-credit">${esc(credit(e))}</div>` : ''}</div>
      </div><div class="event-actions"><a class="w-btn" href="${esc(e.url)}" target="_blank" rel="noopener">${guide(e.url) ? '詳しい案内を見る' : '公式サイトを見る'}</a><a class="w-btn sub" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(e.venue + ' ' + e.city.replace(/（.*/, ''))}" target="_blank" rel="noopener">地図</a></div></article>`;
    }).join('') + '</div>' + (pages > 1 ? `<nav class="pager" aria-label="ページ送り"><div class="pager-info">全${list.length}件中 ${from + 1}〜${from + shown.length}件</div><div class="pager-btns">
      <button class="pager-btn" data-p="${page - 1}"${page === 1 ? ' disabled' : ''}>← 前へ</button>${Array.from({ length: pages }, (_, i) => `<button class="pager-btn${i + 1 === page ? ' active' : ''}" data-p="${i + 1}">${i + 1}</button>`).join('')}<button class="pager-btn" data-p="${page + 1}"${page === pages ? ' disabled' : ''}>次へ →</button></div></nav>` : '');
    document.querySelectorAll('[data-p]').forEach(b => b.onclick = () => {
      page = +b.dataset.p; draw(true);
      window.scrollTo(0, $('title').getBoundingClientRect().top + window.scrollY - 90);
    });
  }
  $('f-country').onchange = e => { st.country = e.target.value; st.area = ''; const c = Object.keys(nameOf).find(k => nameOf[k] === st.country); if (c && st.region) st.region = C[c][0]; draw(); };
  $('f-month').onchange = e => { st.month = e.target.value; draw(); };
  $('f-cat').onchange = e => { st.cat = e.target.value; draw(); };
  $('f-q').oninput = e => { st.q = e.target.value; draw(); };
  // /world/?c=US のように国を選んだ形で開ける
  const c0 = new URLSearchParams(location.search).get('c');
  drawBig();
  if (c0 && nameOf[c0] && C[c0]) pick(c0); else draw();
})();
