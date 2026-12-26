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
  const st = { region: '', country: '', month: '', cat: '', q: '' };
  const $ = id => document.getElementById(id);

  // おおまかな大陸の形（経度・緯度）。地域の入口なので国境は描かない
  const SHAPES = {
    '北米': [[[-168,66],[-156,71],[-128,70],[-110,68],[-95,68],[-82,68],[-80,62],[-94,59],[-82,53],[-78,60],[-66,59],[-56,52],[-66,45],[-75,38],[-81,31],[-80,25],[-84,30],[-97,27],[-107,31],[-117,32],[-124,42],[-125,49],[-135,58],[-152,59],[-165,55],[-160,61]],
             [[-55,60],[-42,60],[-22,70],[-20,77],[-60,77],[-52,68]]],
    '中南米': [[[-117,32],[-107,31],[-97,27],[-97,20],[-91,19],[-87,21],[-88,16],[-83,14],[-80,9],[-72,12],[-60,9],[-50,1],[-35,-6],[-39,-17],[-48,-26],[-57,-37],[-65,-43],[-68,-54],[-74,-50],[-72,-32],[-70,-18],[-81,-5],[-78,7],[-86,11],[-95,16],[-106,21],[-112,30]]],
    'ヨーロッパ': [[[-9,37],[-9,43],[-2,43],[-4,48],[3,51],[8,54],[9,57],[12,55],[22,55],[28,60],[21,61],[24,66],[17,61],[12,56],[5,59],[12,66],[25,71],[42,67],[60,69],[60,52],[48,46],[38,46],[30,45],[27,41],[23,37],[19,42],[13,45],[18,40],[15,38],[9,44],[3,42],[-1,37]],
              [[-5,50],[1,51],[0,54],[-3,58],[-6,57],[-3,54]]],
    '中東・アフリカ': [[[-6,36],[10,37],[20,31],[32,31],[36,36],[45,37],[53,37],[61,36],[62,25],[57,26],[50,30],[56,25],[60,22],[52,16],[44,12],[39,21],[34,28],[43,11],[51,11],[40,-4],[40,-15],[33,-27],[27,-34],[18,-34],[12,-17],[9,-1],[9,4],[-8,4],[-17,14],[-16,24]]],
    'アジア': [[[60,69],[75,73],[105,77],[140,73],[178,69],[178,65],[162,60],[156,52],[155,60],[136,54],[140,48],[129,42],[126,35],[121,39],[122,31],[117,23],[108,21],[109,12],[104,9],[100,13],[104,1],[98,9],[97,17],[91,22],[80,14],[77,8],[73,18],[67,24],[62,25],[61,36],[53,37],[48,46],[60,52]],
            [[130,31],[136,34],[141,35],[142,40],[145,44],[141,45],[139,38],[131,34]], [[96,5],[104,-2],[106,-6],[115,-8],[105,-7]], [[109,1],[117,6],[118,1],[115,-4]], [[120,18],[126,8],[122,8]], [[120,25],[122,25],[121,22]]],
    'オセアニア': [[[114,-22],[122,-18],[131,-12],[136,-12],[141,-17],[142,-11],[146,-19],[153,-26],[150,-37],[141,-38],[131,-32],[116,-35]], [[173,-35],[178,-38],[174,-41],[167,-46],[172,-41]], [[131,-1],[141,-3],[150,-10],[138,-8]]],
  };
  const LABEL = { '北米': [-100, 45], '中南米': [-58, -14], 'ヨーロッパ': [18, 50], '中東・アフリカ': [20, 8], 'アジア': [95, 45], 'オセアニア': [134, -25] };
  const REG = Object.keys(SHAPES);
  const px = ([lo, la]) => [((lo + 172) / 354 * 1000).toFixed(0), ((79 - la) / 136 * 470).toFixed(0)];
  const num = r => all.filter(e => e.region === r).length;

  function drawRegions() {
    $('map').innerHTML = '<svg viewBox="0 0 1000 470" role="img" aria-label="地域を選ぶ世界地図">' + REG.map(r => {
      const [x, y] = px(LABEL[r]);
      return `<g data-r="${r}" class="${st.region === r ? 'active' : ''}"><title>${r}</title>${SHAPES[r].map(p => `<path d="M${p.map(q => px(q).join(' ')).join('L')}Z"/>`).join('')}<circle cx="${x}" cy="${y}" r="21"/><text x="${x}" y="${y}" dy=".35em">${num(r)}</text></g>`;
    }).join('') + '</svg>';
    $('regions').innerHTML = ['', ...REG].map(r => `<button data-r="${r}" class="${st.region === r ? 'active' : ''}">${r || 'すべて'}（${r ? num(r) : all.length}）</button>`).join('');
    document.querySelectorAll('[data-r]').forEach(el => el.onclick = () => {
      st.region = st.region === el.dataset.r ? '' : el.dataset.r; st.country = ''; draw();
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
    $('years').innerHTML = years.map(v => `<button class="year-tab${v === year ? ' active' : ''}">${v}</button>`).join('');
    $('years').querySelectorAll('button').forEach(b => b.onclick = () => { year = b.textContent; st.month = ''; st.country = ''; draw(); });
    drawRegions();
    const inRegion = all.filter(e => !st.region || e.region === st.region);
    const per = {}; inRegion.forEach(e => per[e.country] = (per[e.country] || 0) + 1);
    options('f-country', 'すべての国', Object.keys(per).sort((a, b) => per[b] - per[a]), st.country, c => `${c}（${per[c]}）`);
    options('f-month', 'すべての月', [...new Set(all.map(e => e.date.slice(0, 7)))].sort(), st.month, ym);
    options('f-cat', 'すべてのジャンル', Object.keys(catCls).filter(c => all.some(e => e.category === c)), st.cat);
    const q = st.q.trim().toLowerCase();
    const list = inRegion.filter(e => (!st.country || e.country === st.country) && (!st.month || e.date.startsWith(st.month)) && (!st.cat || e.category === st.cat)
      && (!q || [e.name, e.nameJa, e.city, e.country, e.venue].join(' ').toLowerCase().includes(q)));
    $('title').textContent = st.country || st.region || 'すべての地域';
    $('count').textContent = `${list.length}件`;
    let m = '';
    const SIZE = 50, pages = Math.max(1, Math.ceil(list.length / SIZE)), from = (page - 1) * SIZE, shown = list.slice(from, from + SIZE);
    $('list').innerHTML = !list.length ? '<div class="empty-state"><p>条件に合うイベントが見つかりません</p></div>' : '<div class="events-grid">' + shown.map(e => {
      const head = e.date.slice(0, 7) !== m ? `<h2 class="w-monthhead">${ym(m = e.date.slice(0, 7))}</h2>` : '';
      return head + `<article class="event-card${coming.length && e.endDate < today ? ' ended' : ''}"><div class="event-card-body">
        <div class="event-card-top"><div class="w-place"><span class="fi fi-${esc(e.cc.toLowerCase())}"></span>${esc(e.country)}・${esc(e.city)}</div>${acc(e.access)}</div>
        <div class="event-name">${esc(e.name)}</div>${e.nameJa && e.nameJa !== e.name ? `<div class="w-ja">${esc(e.nameJa)}</div>` : ''}
        <div class="event-desc">${esc(e.description)}</div>
        <div class="event-meta"><div class="event-meta-row"><i class="ti ti-map-pin event-meta-icon"></i>${esc(e.venue)}</div><div><span class="event-cat cat-${catCls[e.category] || 'meeting'}">${esc(e.category)}</span></div></div>
      </div><div class="event-actions"><div class="event-date-range">${range(e)}</div><a class="event-link" href="${esc(e.url)}" target="_blank" rel="noopener"><i class="ti ti-external-link"></i>くわしく見る</a></div></article>`;
    }).join('') + '</div>' + (pages > 1 ? `<nav class="pager" aria-label="ページ送り"><div class="pager-info">全${list.length}件中 ${from + 1}〜${from + shown.length}件</div><div class="pager-btns">
      <button class="pager-btn" data-p="${page - 1}"${page === 1 ? ' disabled' : ''}>← 前へ</button>${Array.from({ length: pages }, (_, i) => `<button class="pager-btn${i + 1 === page ? ' active' : ''}" data-p="${i + 1}">${i + 1}</button>`).join('')}<button class="pager-btn" data-p="${page + 1}"${page === pages ? ' disabled' : ''}>次へ →</button></div></nav>` : '');
    document.querySelectorAll('[data-p]').forEach(b => b.onclick = () => {
      page = +b.dataset.p; draw(true);
      window.scrollTo(0, $('title').getBoundingClientRect().top + window.scrollY - 90);
    });
  }
  $('f-country').onchange = e => { st.country = e.target.value; draw(); };
  $('f-month').onchange = e => { st.month = e.target.value; draw(); };
  $('f-cat').onchange = e => { st.cat = e.target.value; draw(); };
  $('f-q').oninput = e => { st.q = e.target.value; draw(); };
  draw();
})();
