// ===== MERGE DYNAMIC DATA =====
// NEW_EVENTS / NEW_BLOG_POSTS / SITE_UPDATES はdata/*.jsで定義される
if (window.NEW_EVENTS && NEW_EVENTS.length > 0) {
  const existingIds = new Set(EVENTS_DATA.map(e => e.id));
  NEW_EVENTS.forEach(e => { if (!existingIds.has(e.id)) EVENTS_DATA.push(e); });
}
// 名前の後ろの「｜2027年1月2日(土) 愛知県 …」を落とし、中止は頭に【中止】と付けて同名の予定を消す（gen-pages.ps1 と同じ決まり）
{
  EVENTS_DATA.forEach(e => {
    e.name = e.name.replace(/｜20\d\d年\s*\d+月.*$/, '').trim();
    e.name = e.name.replace(/^(.+?)\s+(諸事情により)?中止$/, '【中止】$1');
  });
  const key = e => [e.date, e.prefecture, e.name].join('|');
  const cancelled = new Set(EVENTS_DATA.filter(e => e.name.startsWith('【中止】')).map(e => key({ ...e, name: e.name.slice(4) })));
  const keep = EVENTS_DATA.filter(e => !cancelled.has(key(e)) && !/システムメンテナンス/.test(e.name));
  EVENTS_DATA.splice(0, EVENTS_DATA.length, ...keep);
}

// ===== STATE =====
const _now = new Date();
let state = {
  view: 'list',
  listMode: 'grid',
  year: _now.getFullYear(),
  month: _now.getMonth() + 1,
  region: 'すべて',
  prefecture: 'すべて',
  category: 'すべて',
  search: '',
  activeRegion: null,
  page: 1,
};
const PAGE_SIZE = 50;   // イベント一覧の1ページの件数

// ===== FAVORITES =====
function getFavorites() {
  try { return JSON.parse(localStorage.getItem('carjam_favorites') || '[]'); } catch { return []; }
}
function saveFavorites(ids) {
  localStorage.setItem('carjam_favorites', JSON.stringify(ids));
}
function isFavorite(id) {
  return getFavorites().includes(id);
}
function toggleFavorite(id) {
  const favs = getFavorites();
  const idx = favs.indexOf(id);
  if (idx === -1) favs.push(id);
  else favs.splice(idx, 1);
  saveFavorites(favs);
  updateFavBadge();
  // refresh any visible fav buttons
  document.querySelectorAll(`[data-fav-id="${id}"]`).forEach(btn => {
    btn.classList.toggle('active', isFavorite(id));
    btn.innerHTML = isFavorite(id)
      ? '<i class="ti ti-heart-filled"></i>'
      : '<i class="ti ti-heart"></i>';
  });
  if (state.view === 'favorites') renderMain();
}
window.toggleFavorite = toggleFavorite;

function updateFavBadge() {
  const cnt = getFavorites().length;
  const badge = document.getElementById('nav-fav-count');
  if (badge) {
    badge.textContent = cnt;
    badge.style.display = cnt > 0 ? 'inline-flex' : 'none';
  }
}

// ===== HELPERS =====
// skipPrefecture=true で「都道府県以外の条件だけ」を適用する。
// 都道府県セレクトの件数表示に使う。ここを分けないと、
// 「徳島県（3）」と出ているのに選ぶと0件、という嘘の数字になる（月フィルタで消えるため）。
function matchesFilters(e, skipPrefecture) {
  const d = new Date(e.date);
  // 検索中は年と月の条件を外し、2021年からの全部を探す
  if (!state.search && state.view !== 'favorites' && d.getFullYear() !== state.year) return false;
  if (state.view === 'favorites' && !isFavorite(e.id)) return false;
  if (!state.search && state.month !== 'all' && d.getMonth() + 1 !== state.month) return false;
  if (state.region !== 'すべて' && e.region !== state.region) return false;
  if (!skipPrefecture && state.prefecture !== 'すべて' && e.prefecture !== state.prefecture) return false;
  if (state.category !== 'すべて' && e.category !== state.category) return false;
  if (state.search) {
    // 「埼玉 旧車」のように空白で区切った言葉は、全部入っている物だけ出す
    const text = searchText(e);
    if (!searchNorm(state.search).split(/\s+/).every(w => text.includes(w))) return false;
  }
  return true;
}

// 全角・半角、大文字・小文字、カタカナ・ひらがなの違いをそろえる
function searchNorm(s) {
  return s.normalize('NFKC').toLowerCase().trim().replace(/[ァ-ヶ]/g, c => String.fromCharCode(c.charCodeAt(0) - 0x60));
}
// 正しい名前と違う字・略称でも見つかるように（gen-pages.ps1 の $ALIASES と同じ）
const ALIASES = [[/哥麿会/, '歌麿会'], [/UNION ?杯/i, 'ユニオン杯'], [/東京オートサロン/, 'TAS'], [/大阪オートメッセ/, 'OAM'], [/BUFFALO ?RUN/i, 'バッファローラン'], [/Cross ?Five/i, 'クロスファイブ'], [/痛車天国/, '痛天'], [/AUTOMOBILE ?COUNCIL/i, 'オートモビルカウンシル'], [/ノスタルジック2デイズ/, 'ノスタルジックツーデイズ'], [/USDM ?JAM/i, 'USDMジャム']];
const searchCache = new Map();
function searchText(e) {
  if (!searchCache.has(e.id)) {
    const [y, m, d] = e.date.split('-').map(Number);
    searchCache.set(e.id, searchNorm([e.name, (e.aka || []).join(' '), ALIASES.filter(a => a[0].test(e.name)).map(a => a[1]).join(' '), e.prefecture, e.region, e.venue, getAddress(e), e.category, e.category === 'クラシックカー' ? '旧車' : '', e.description, `${y}年${m}月${d}日`].join(' ')));
  }
  return searchCache.get(e.id);
}

// 今日（日本の日付）より前に終わったイベントか
function isEnded(e) {
  const n = new Date();
  const today = `${n.getFullYear()}-${String(n.getMonth() + 1).padStart(2, '0')}-${String(n.getDate()).padStart(2, '0')}`;
  return (e.endDate || e.date) < today;
}

// これから開催の分を日付順に先に出し、終わった分は後ろに新しい順で並べる
function getFilteredEvents() {
  const all = EVENTS_DATA.filter(e => matchesFilters(e, false))
    .sort((a, b) => new Date(a.date) - new Date(b.date));
  const coming = all.filter(e => !isEnded(e));
  if (!coming.length) return all;
  return coming.concat(all.filter(isEnded).reverse());
}

function formatDate(d) {
  const dt = new Date(d);
  // 検索結果はいろいろな年が混ざるので年も出す
  const year = state.search ? `${dt.getFullYear()}年` : '';
  return `${year}${dt.getMonth() + 1}月${dt.getDate()}日${formatWeekday(dt)}`;
}
function formatWeekday(dt) {
  return `（${'日月火水木金土'[dt.getDay()]}）`;
}
function formatDateRange(start, end) {
  const s = new Date(start), e = new Date(end);
  if (start === end) return formatDate(start);
  if (s.getFullYear() === e.getFullYear() && s.getMonth() === e.getMonth()) return `${formatDate(start)}〜${e.getDate()}日${formatWeekday(e)}`;
  return `${formatDate(start)}〜${formatDate(end)}`;
}
// ===== 住所・マップ・時間 =====
const NO_VENUE = /未定|未発表|某所|投稿者に|^開催場所$|集合|主催者の発表|開催予定|DMで/;
// data/venue-address.js の見出しと同じ形にそろえる（gen-pages.ps1 の Get-VenueKey と同じ決まり）
function venueKey(e) {
  let v = (e.venue || '').normalize('NFKC');
  if (v.startsWith(e.prefecture)) v = v.slice(e.prefecture.length);
  return v.replace(/\s/g, '');
}
function getAddress(e) {
  const hit = (window.VENUE_ADDRESS || {})[venueKey(e)];
  return hit && hit.p.includes(e.prefecture) ? hit.a : '';
}
function getMapUrl(e) {
  const address = getAddress(e);
  if (!address && (!e.venue || NO_VENUE.test(e.venue))) return '';
  let venue = e.venue;
  if (venue.startsWith(e.prefecture)) venue = venue.slice(e.prefecture.length).trim();
  return 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(`${venue} ${address || e.prefecture}`);
}
// 説明文に開催時間がはっきり書いてあるときだけ返す。日ごとに違うもの・搬入時間などは出さない
function getTime(e) {
  if (e.time) return e.time;
  const m = (e.description || '').match(/開催時間は(?:開催時間[：:])?(?:両日とも|3日間)?\s*(\d{1,2}:\d{2})\s*[〜～]\s*(\d{1,2}:\d{2})?/);
  return m ? `${m[1]}〜${m[2] || ''}` : '';
}
function renderPlace(e) {
  const address = getAddress(e), map = getMapUrl(e);
  if (!address && !map) return '';
  return `<div class="event-place">${address ? `<span class="event-address">${address}</span>` : ''}${map ? `<a class="map-btn" href="${map}" target="_blank" rel="noopener" onclick="event.stopPropagation()"><i class="ti ti-map-2"></i>Googleマップ</a>` : ''}</div>`;
}

function getCatClass(cat) {
  const map = { 'レース': 'cat-race', 'カスタム・チューニング': 'cat-custom', 'モーターショー': 'cat-motor', 'クラシックカー': 'cat-classic', 'カーミーティング': 'cat-meeting', 'オフロード・SUV': 'cat-offroad' };
  return map[cat] || 'cat-meeting';
}
function getCatColor(cat) {
  const map = { 'レース': '#ff4d4d', 'カスタム・チューニング': '#ff8c42', 'モーターショー': '#60a5fa', 'クラシックカー': '#c084fc', 'カーミーティング': '#4ade80', 'オフロード・SUV': '#facc15' };
  return map[cat] || '#888';
}

// ===== GOOGLE CALENDAR =====
function buildGCalUrl(event) {
  const toGCal = (d) => d.replace(/-/g, '');
  const start = toGCal(event.date);
  const endRaw = new Date(event.endDate);
  endRaw.setDate(endRaw.getDate() + 1);
  const end = endRaw.toISOString().slice(0, 10).replace(/-/g, '');
  const text = encodeURIComponent(event.name);
  const loc = encodeURIComponent(`${event.venue} ${getAddress(event) || event.prefecture}`);
  const details = encodeURIComponent(event.description + (event.url ? '\n' + event.url : ''));
  return `https://www.google.com/calendar/render?action=TEMPLATE&text=${text}&dates=${start}/${end}&location=${loc}&details=${details}`;
}

// ===== SHARE =====
function shareX(event) {
  const text = encodeURIComponent(`【${event.name}】\n${formatDate(event.date)} | ${event.prefecture} ${event.venue}\n#カーイベント #CARJAM`);
  const url = encodeURIComponent(event.url || location.href);
  window.open(`https://twitter.com/intent/tweet?text=${text}&url=${url}`, '_blank');
}
function shareLine(event) {
  const text = encodeURIComponent(`【${event.name}】\n${formatDate(event.date)} | ${event.prefecture} ${event.venue}\n${event.url || location.href}`);
  window.open(`https://social-plugins.line.me/lineit/share?url=${text}`, '_blank');
}
window.shareX = shareX;
window.shareLine = shareLine;

// ===== MODAL =====
let currentModalEvent = null;

function openModal(event) {
  currentModalEvent = event;
  const m = document.getElementById('modal');
  document.getElementById('modal-title').textContent = event.name;
  document.getElementById('modal-date').textContent = event.date === event.endDate ? formatDate(event.date) : `${formatDate(event.date)} 〜 ${formatDate(event.endDate)}`;
  const time = getTime(event);
  if (time) document.getElementById('modal-date').textContent += ` ${time}`;
  document.getElementById('modal-place').innerHTML = renderPlace(event);
  document.getElementById('modal-info').innerHTML = [['開催時間', event.hours], ['料金', event.fee], ['駐車場', event.parking], ['行き方', event.access], ['雨の日', event.rain], ['ご注意', event.note]]
    .filter(([, v]) => v).map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('');
  document.getElementById('modal-pref').textContent = event.prefecture;
  document.getElementById('modal-venue').textContent = event.venue;
  document.getElementById('modal-cat').textContent = event.category;
  document.getElementById('modal-region').textContent = event.region;
  // ③ テンプレ説明文は非表示
  const descEl = document.getElementById('modal-desc');
  const isTemplate = !event.description || event.description.endsWith('の開催情報です。');
  if (descEl) {
    descEl.style.display = isTemplate ? 'none' : 'block';
    if (!isTemplate) descEl.textContent = event.description;
  }

  const linkEl = document.getElementById('modal-link');
  if (event.url) { linkEl.href = event.url; linkEl.style.display = 'flex'; }
  else { linkEl.style.display = 'none'; }

  // Fav button
  const favBtn = document.getElementById('modal-fav-btn');
  if (favBtn) {
    favBtn.dataset.favId = event.id;
    const fav = isFavorite(event.id);
    favBtn.classList.toggle('active', fav);
    favBtn.innerHTML = fav ? '<i class="ti ti-heart-filled"></i>' : '<i class="ti ti-heart"></i>';
    favBtn.onclick = () => {
      toggleFavorite(event.id);
      const nowFav = isFavorite(event.id);
      favBtn.classList.toggle('active', nowFav);
      favBtn.innerHTML = nowFav ? '<i class="ti ti-heart-filled"></i>' : '<i class="ti ti-heart"></i>';
    };
  }

  // Share buttons
  const xBtn = document.getElementById('modal-share-x');
  if (xBtn) xBtn.onclick = () => shareX(event);
  const lineBtn = document.getElementById('modal-share-line');
  if (lineBtn) lineBtn.onclick = () => shareLine(event);
  const gcalBtn = document.getElementById('modal-gcal');
  if (gcalBtn) gcalBtn.href = buildGCalUrl(event);

  m.classList.add('open');
}
window.openModal = openModal;

document.getElementById('modal').addEventListener('click', e => {
  if (e.target === document.getElementById('modal')) document.getElementById('modal').classList.remove('open');
});
document.getElementById('modal-close').addEventListener('click', () => document.getElementById('modal').classList.remove('open'));

// ===== 画像 =====
// 公式ページのシェア用画像（data/flyers.js）→ 本物の会場写真（data/photos.js）の順。どちらも無ければ何も出さない
// gen-pages.ps1 の Get-EventPhoto と同じ決まり
function bigRule(e) {
  const n = e.name.normalize('NFKC');
  return window.EVENT_PHOTOS && EVENT_PHOTOS.rules.find(r => (r.re || (r.re = new RegExp(r.pat, 'i'))).test(n));
}
function eventPhoto(e) {
  if (e.image) return { src: e.image, label: '' };
  const f = (window.EVENT_FLYERS || {})[e.id];
  if (f && f.img) return { src: f.img, page: f.page, label: '画像: 公式ページ' };
  const rule = bigRule(e);
  if (!rule || !rule.when) return null;
  const keys = EVENT_PHOTOS.sets[rule.set], p = EVENT_PHOTOS.photos[keys[e.id % keys.length]];
  return { src: p.src, page: p.page, label: `${rule.when}／写真 ${p.by}` };
}
const escAttr = s => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
function renderThumb(e) {
  const p = eventPhoto(e);
  if (!p) return '';
  const img = `<img src="${escAttr(p.src)}" alt="${escAttr(e.name)}の画像" loading="lazy" onerror="this.parentNode.remove()">`;
  return p.page ? `<a class="event-thumb" href="${escAttr(p.page)}" target="_blank" rel="noopener" title="${escAttr(p.label)}" onclick="event.stopPropagation()">${img}</a>` : `<div class="event-thumb">${img}</div>`;
}
// イベント一覧の上の横バナー。これから開かれる大きい催しのうち、画像がある物を近い順に15まで
function renderBigEvents() {
  const box = document.getElementById('big-events');
  if (!box || !window.EVENT_PHOTOS) return;
  const seen = new Set();
  const list = EVENTS_DATA.filter(e => !isEnded(e) && !e.name.startsWith('【中止】') && bigRule(e) && eventPhoto(e)).sort((a, b) => a.date < b.date ? -1 : 1)
    .filter(e => { const k = bigRule(e).pat + e.date.slice(0, 7); return !seen.has(k) && seen.add(k); }).slice(0, 15);
  if (!list.length) return;
  const n = new Date(), today = Date.UTC(n.getFullYear(), n.getMonth(), n.getDate());
  box.querySelector('.big-track').innerHTML = list.map(e => {
    const p = eventPhoto(e), left = Math.round((Date.parse(e.date) - today) / 864e5);
    const src = escAttr(p.src.replace('/330px-', '/960px-'));
    return `<a class="big-card" href="events/${e.id}.html">
      <div class="big-img"><img class="big-blur" src="${src}" alt="" aria-hidden="true"><img src="${src}" alt="${escAttr(e.name)}の画像" onerror="this.parentNode.remove()"><span class="big-left">${left > 0 ? `あと${left}日` : '開催中'}</span></div>
      <div class="big-body">
        <div class="big-name">${e.name.split(/[｜\|]/)[0]}</div>
        <div class="big-date">${formatDateRange(e.date, e.endDate)}</div>
        <div class="big-place">${e.venue.startsWith(e.prefecture) ? e.venue : e.prefecture + ' ' + e.venue}</div>
        <div class="big-credit">${escAttr(p.label)}</div>
      </div>
    </a>`;
  }).join('');
  box.hidden = false;
  const track = box.querySelector('.big-track');
  let aim = null, timer; // 動いている途中に続けて押しても、押した数だけ進む
  box.querySelectorAll('.big-arrow').forEach(b => b.onclick = () => {
    // 見えている枚数ぶん送る。最後まで行ったら先頭へ、先頭で左なら最後へ
    const w = track.firstElementChild.offsetWidth + 14, dir = Number(b.dataset.dir), end = track.scrollWidth - track.clientWidth;
    const now = aim ?? track.scrollLeft, step = Math.max(1, Math.floor((track.clientWidth + 14) / w)) * w;
    const to = dir > 0 ? (now >= end - 5 ? 0 : Math.min(end, now + step)) : (now <= 5 ? end : Math.max(0, now - step));
    aim = to; clearTimeout(timer); timer = setTimeout(() => { aim = null; }, 900);
    track.scrollTo({ left: to, behavior: 'smooth' });
  });
}

// ===== RENDER CARD =====
function renderEventCard(e) {
  const fav = isFavorite(e.id);
  return `<div class="event-card${e.featured ? ' featured' : ''}${isEnded(e) ? ' ended' : ''}" onclick="openModal(EVENTS_DATA.find(x=>x.id===${e.id}))">
    <div class="event-card-body">
      <div class="event-card-top">
        <span class="event-cat ${getCatClass(e.category)}">${e.category}</span>
        ${e.featured ? '<span class="event-featured-badge">★ 注目</span>' : ''}
        <button class="event-fav-btn${fav ? ' active' : ''}" data-fav-id="${e.id}" onclick="event.stopPropagation();toggleFavorite(${e.id})">${fav ? '<i class="ti ti-heart-filled"></i>' : '<i class="ti ti-heart"></i>'}</button>
      </div>
      <div class="event-main">
        <div class="event-main-text">
          <div class="event-date-range">${formatDateRange(e.date, e.endDate)}${getTime(e) ? ` <span class="event-time">${getTime(e)}</span>` : ''}</div>
          <div class="event-name">${e.name}</div>
        </div>
        ${renderThumb(e)}
      </div>
      <div class="event-meta">
        <div class="event-meta-row"><i class="ti ti-map-pin event-meta-icon"></i>${e.prefecture} / ${e.venue}</div>
        ${renderPlace(e)}
      </div>
    </div>
    <div class="event-actions">
      <a href="events/${e.id}.html" class="event-link" onclick="event.stopPropagation()"><i class="ti ti-file-text"></i>会場・時間など</a>
      ${e.url ? `<a href="${e.url}" target="_blank" class="event-link" onclick="event.stopPropagation()"><i class="ti ti-external-link"></i>公式・元の案内</a>` : '<span class="event-link" style="opacity:0.3"><i class="ti ti-info-circle"></i>詳細なし</span>'}
    </div>
  </div>`;
}

function renderEventListItem(e) {
  const d = new Date(e.date);
  const fav = isFavorite(e.id);
  return `<div class="event-card-list${e.featured ? ' featured' : ''}${isEnded(e) ? ' ended' : ''}" onclick="openModal(EVENTS_DATA.find(x=>x.id===${e.id}))">
    <div class="event-list-date">
      <div class="event-list-day">${d.getMonth() + 1}月${d.getDate()}日</div>
      <div class="event-list-week">${formatWeekday(d)}</div>
      ${getTime(e) ? `<div class="event-time">${getTime(e)}</div>` : ''}
    </div>
    <div class="event-list-body">
      <div class="event-list-name">${e.name}</div>
      <div class="event-list-meta"><i class="ti ti-map-pin" style="font-size:11px;margin-right:4px"></i>${e.prefecture} ${e.venue}</div>
      ${renderPlace(e)}
    </div>
    ${renderThumb(e)}
    <div class="event-list-cat"><span class="event-cat ${getCatClass(e.category)}">${e.category}</span></div>
    <button class="event-fav-btn${fav ? ' active' : ''}" data-fav-id="${e.id}" onclick="event.stopPropagation();toggleFavorite(${e.id})" style="margin-left:8px">${fav ? '<i class="ti ti-heart-filled"></i>' : '<i class="ti ti-heart"></i>'}</button>
  </div>`;
}

function renderListView(events) {
  if (!events.length) return `<div class="empty-state"><i class="ti ti-calendar-off"></i><p>条件に合うイベントが見つかりません</p></div>`;
  // 条件を変えて件数が減ったときに、存在しないページを開かない
  const pages = Math.ceil(events.length / PAGE_SIZE);
  state.page = Math.min(Math.max(1, state.page), pages);
  const from = (state.page - 1) * PAGE_SIZE;
  const shown = events.slice(from, from + PAGE_SIZE);
  const render = state.listMode === 'grid' ? renderEventCard : renderEventListItem;
  // これからの分と終わった分が混ざるときだけ、境目に見出しを入れる
  const mixed = !isEnded(events[0]) && isEnded(events[events.length - 1]);
  const endedAt = mixed ? shown.findIndex(isEnded) : -1;
  const html = shown.map((e, i) => (i === endedAt ? '<div class="ended-heading">終了したイベント</div>' : '') + render(e)).join('');
  const list = `<div class="${state.listMode === 'grid' ? 'events-grid' : 'events-list'}${mixed ? ' mixed' : ''}">${html}</div>`;
  return list + renderPager(pages, events.length, from, shown.length);
}

function renderPager(pages, total, from, count) {
  if (pages <= 1) return '';
  const cur = state.page;
  let nums = '';
  for (let p = 1; p <= pages; p++) {
    // 多いときは 最初・最後・今の前後1つ だけ出す
    if (pages > 7 && p !== 1 && p !== pages && Math.abs(p - cur) > 1) {
      if (p === 2 || p === pages - 1) nums += '<span class="pager-gap">…</span>';
      continue;
    }
    nums += `<button class="pager-btn${p === cur ? ' active' : ''}"${p === cur ? ' aria-current="page"' : ''} onclick="goToPage(${p})">${p}</button>`;
  }
  return `<nav class="pager" aria-label="ページ送り">
    <div class="pager-info">全${total}件中 ${from + 1}〜${from + count}件</div>
    <div class="pager-btns">
      <button class="pager-btn" onclick="goToPage(${cur - 1})"${cur === 1 ? ' disabled' : ''}>← 前へ</button>
      ${nums}
      <button class="pager-btn" onclick="goToPage(${cur + 1})"${cur === pages ? ' disabled' : ''}>次へ →</button>
    </div>
  </nav>`;
}

function goToPage(p) {
  state.page = p;
  renderMain();
  const top = document.getElementById('event-count').getBoundingClientRect().top + window.scrollY - 90;
  window.scrollTo(0, top);
}
window.goToPage = goToPage;

function renderFavoritesView() {
  const favIds = getFavorites();
  if (!favIds.length) {
    return `<div class="empty-state"><i class="ti ti-heart-off"></i><p>お気に入りに登録したイベントがここに表示されます</p><p style="font-size:12px;color:var(--text-muted);margin-top:8px">イベントカードの ♡ ボタンで追加できます</p></div>`;
  }
  const events = EVENTS_DATA.filter(e => favIds.includes(e.id)).sort((a, b) => new Date(a.date) - new Date(b.date));
  if (state.listMode === 'grid') {
    return `<div class="events-grid">${events.map(renderEventCard).join('')}</div>`;
  } else {
    return `<div class="events-list">${events.map(renderEventListItem).join('')}</div>`;
  }
}

function renderCalendarView(events) {
  let html = '<div class="calendar-grid">';
  for (let m = 1; m <= 12; m++) {
    const monthEvents = events.filter(e => new Date(e.date).getMonth() + 1 === m);
    html += `<div class="cal-month">
      <div class="cal-month-header">
        <div class="cal-month-name">${m}月</div>
        ${monthEvents.length ? `<div class="cal-month-count">${monthEvents.length}件</div>` : ''}
      </div>
      <div class="cal-month-body">`;
    if (monthEvents.length) {
      monthEvents.forEach(e => {
        html += `<div class="cal-event-item" onclick="openModal(EVENTS_DATA.find(x=>x.id===${e.id}))">
          <div class="cal-event-dot" style="background:${getCatColor(e.category)}"></div>
          <div class="cal-event-info">
            <div class="cal-event-name">${e.name}</div>
            <div class="cal-event-date">${formatDate(e.date)}</div>
          </div>
        </div>`;
      });
    } else {
      html += '<div class="cal-empty">イベントなし</div>';
    }
    html += '</div></div>';
  }
  html += '</div>';
  return html;
}

const REGION_COLORS = {
  '北海道': '#60a5fa', '東北': '#4ade80', '関東': '#ff4d4d',
  '中部': '#facc15', '近畿': '#ff8c42', '中国': '#c084fc',
  '四国': '#34d399', '九州': '#fb923c', 'その他': '#888',
};

function renderMapView() {
  const year = state.year;
  const allEvents = EVENTS_DATA.filter(e => new Date(e.date).getFullYear() === year && e.region !== 'その他');
  const activeRegion = state.activeRegion || '関東';
  const regionEvents = allEvents.filter(e => e.region === activeRegion).sort((a,b) => new Date(a.date)-new Date(b.date));

  return `<div class="map-container">
    <div class="map-wrap">
      ${renderJapanMap(allEvents)}
      <div class="map-legend">
        ${Object.entries(REGION_COLORS).filter(([r]) => r !== 'その他').map(([r, c]) => {
          const cnt = allEvents.filter(e => e.region === r).length;
          return `<div class="map-legend-item${activeRegion === r ? ' active' : ''}" onclick="setMapRegion('${r}')">
            <div class="map-legend-dot" style="background:${c}"></div>${r}（${cnt}）
          </div>`;
        }).join('')}
      </div>
    </div>
    <div class="map-sidebar">
      <div class="map-region-title"><div class="map-region-dot"></div>${activeRegion}のイベント（${year}年）</div>
      ${regionEvents.length ? regionEvents.map(e => `
        <div class="map-event-card" onclick="openModal(EVENTS_DATA.find(x=>x.id===${e.id}))">
          <div class="map-event-name">${e.name}</div>
          <div class="map-event-date">${formatDate(e.date)}${e.date !== e.endDate ? ' 〜 ' + formatDate(e.endDate) : ''}</div>
          <div class="map-event-venue"><i class="ti ti-map-pin" style="font-size:10px;margin-right:3px"></i>${e.prefecture} / ${e.venue}</div>
        </div>`).join('') : '<div class="empty-state" style="padding:30px 0"><i class="ti ti-map-off"></i><p>このエリアのイベントはありません</p></div>'}
    </div>
  </div>`;
}

function setMapRegion(region) {
  state.activeRegion = region;
  renderMain();
}
window.setMapRegion = setMapRegion;

function renderJapanMap(events) {
  const activeRegion = state.activeRegion || '関東';
  const regionCounts = {};
  events.forEach(e => { regionCounts[e.region] = (regionCounts[e.region] || 0) + 1; });

  const regionPaths = {
    '北海道': 'M 340 20 L 400 15 L 430 40 L 420 80 L 380 90 L 340 70 L 320 50 Z',
    '東北': 'M 340 100 L 380 95 L 400 130 L 390 180 L 350 185 L 320 160 L 315 120 Z',
    '関東': 'M 330 190 L 380 195 L 390 235 L 360 255 L 320 250 L 305 225 L 310 200 Z',
    '中部': 'M 230 200 L 310 205 L 315 250 L 280 280 L 240 275 L 210 255 L 215 220 Z',
    '近畿': 'M 195 255 L 240 255 L 255 290 L 235 320 L 195 325 L 170 305 L 165 275 Z',
    '中国': 'M 130 260 L 190 255 L 195 290 L 170 310 L 130 310 L 105 290 L 110 265 Z',
    '四国': 'M 155 330 L 210 325 L 225 360 L 200 385 L 160 385 L 140 360 Z',
    '九州': 'M 80 295 L 135 285 L 145 330 L 130 370 L 90 385 L 55 365 L 50 320 Z',
  };

  let mapSvg = `<svg viewBox="0 0 480 420" xmlns="http://www.w3.org/2000/svg" class="japan-map">
    <rect width="480" height="420" fill="none"/>`;

  Object.entries(regionPaths).forEach(([region, path]) => {
    const color = REGION_COLORS[region] || '#888';
    const isActive = region === activeRegion;
    const count = regionCounts[region] || 0;
    const opacity = isActive ? 0.8 : (count > 0 ? 0.35 : 0.15);
    const nums = path.match(/\d+/g).map(Number);
    const cx = nums.filter((_, i) => i % 2 === 0).reduce((a,b) => a+b, 0) / (nums.length / 2);
    const cy = nums.filter((_, i) => i % 2 !== 0).reduce((a,b) => a+b, 0) / (nums.length / 2);

    mapSvg += `<g class="map-region${isActive ? ' active' : ''}" onclick="setMapRegion('${region}')">
      <path d="${path}" fill="${color}" fill-opacity="${opacity}" stroke="${color}" stroke-width="${isActive ? 2 : 1}" stroke-opacity="0.6" style="cursor:pointer;transition:fill-opacity 0.15s"/>
      ${count > 0 ? `<circle cx="${cx}" cy="${cy}" r="10" fill="${color}" opacity="0.9"/>
      <text x="${cx}" y="${cy + 4}" text-anchor="middle" font-size="9" font-weight="bold" fill="#000">${count}</text>` : ''}
    </g>`;
  });

  mapSvg += `</svg>`;
  return mapSvg;
}

// ===== MAIN RENDER =====
let lastFilterKey = '';
function renderMain() {
  // 月・県・検索などの条件が変わったら1ページ目に戻す
  const key = [state.view, state.year, state.month, state.region, state.prefecture, state.category, state.search].join('|');
  if (key !== lastFilterKey) { state.page = 1; lastFilterKey = key; }
  const container = document.getElementById('main-content');
  // 月・カテゴリ・検索が変わると県ごとの件数も変わるので、描画のたびに作り直す
  buildPrefectureOptions();
  const events = state.view === 'favorites' ? [] : getFilteredEvents();

  if (state.view !== 'favorites') {
    document.getElementById('event-count').textContent = `${events.length}件`;
  }

  let content = '';
  if (state.view === 'list') content = renderListView(events);
  else if (state.view === 'favorites') content = renderFavoritesView();
  else if (state.view === 'calendar') {
    const allYearEvents = EVENTS_DATA.filter(e => new Date(e.date).getFullYear() === state.year);
    content = renderCalendarView(allYearEvents);
  }
  else if (state.view === 'map') content = renderMapView();

  container.innerHTML = content;

  const isList = state.view === 'list' || state.view === 'favorites';
  document.getElementById('filter-bar').style.display = (state.view === 'map' || state.view === 'favorites') ? 'none' : 'block';
  document.getElementById('listmode-toggle').style.display = isList ? 'flex' : 'none';

  // Update section title
  const titles = { list: 'イベント一覧', calendar: 'カレンダー', map: 'エリアマップ', favorites: 'お気に入り' };
  const titleEl = document.getElementById('section-title');
  if (titleEl) titleEl.textContent = state.search && state.view === 'list' ? `「${state.search}」の検索結果` : titles[state.view] || 'イベント一覧';
}

// ===== UPCOMING TICKER =====
function renderTicker() {
  const upcoming = EVENTS_DATA
    .filter(e => new Date(e.date) >= new Date())
    .sort((a,b) => new Date(a.date) - new Date(b.date))
    .slice(0, 8);
  const items = upcoming.map(e => `<span class="ticker-item"><span class="ticker-sep">◆</span>${formatDate(e.date)} ${e.name}</span>`).join('');
  document.getElementById('ticker').innerHTML = items + items;
}

function renderUpcomingBanner() {
  const upcoming = EVENTS_DATA
    .filter(e => new Date(e.date) >= new Date())
    .sort((a,b) => new Date(a.date) - new Date(b.date))
    .slice(0, 5);
  const el = document.getElementById('upcoming-events');
  el.innerHTML = upcoming.map(e => `
    <div class="upcoming-item" onclick="openModal(EVENTS_DATA.find(x=>x.id===${e.id}))">
      <span class="upcoming-item-date">${formatDate(e.date)}</span>
      <span>${e.name}</span>
    </div>`).join('');
}

// ===== QUICK SECTION (今月) =====
function renderQuickSection() {
  const now = new Date();
  const thisMonth = now.getMonth();
  const thisYear = now.getFullYear();

  const monthEvents = EVENTS_DATA.filter(e => {
    const d = new Date(e.date);
    return d.getFullYear() === thisYear && d.getMonth() === thisMonth && d >= now;
  }).sort((a,b) => new Date(a.date)-new Date(b.date));

  const monthEl = document.getElementById('month-events');
  const monthCount = document.getElementById('month-count');
  if (monthCount) monthCount.textContent = `${monthEvents.length}件`;

  // ⑧ 横スクロールカードUI
  const renderQuickItems = (events) => {
    if (!events.length) return '<div class="quick-empty">今月のイベントはありません</div>';
    const cards = events.slice(0, 10).map(e => `
      <div class="quick-card" onclick="openModal(EVENTS_DATA.find(x=>x.id===${e.id}))">
        <div class="quick-card-date">${formatDate(e.date)}</div>
        ${e.prefecture && e.prefecture !== '未定' ? `<span class="quick-card-pref">${e.prefecture}</span>` : ''}
        <div class="quick-card-name">${e.name}</div>
      </div>`).join('');
    const moreBtn = events.length > 10
      ? `<div class="quick-more-btn" onclick="document.getElementById('filter-bar').scrollIntoView({behavior:'smooth'})">
           <i class="ti ti-dots" style="font-size:18px"></i>
           <span>他 ${events.length - 10} 件</span>
         </div>` : '';
    return `<div class="quick-cards-scroll">${cards}${moreBtn}</div>`;
  };

  if (monthEl) monthEl.innerHTML = renderQuickItems(monthEvents);

  const qs = document.getElementById('quick-section');
  if (qs) qs.style.display = monthEvents.length ? 'block' : 'none';
}

// ===== STAT COUNT =====
// 「カバーエリア」は以前 index.html に 27 を直接書いていたため、
// データが増えても増えず実態とずれ続けていた（2026-07-20 に発覚）。
// 数字を出すならデータから数える。手打ちしない。
function countPrefectures() {
  const skip = new Set(['未定', '（海外）', '']);
  return new Set(
    EVENTS_DATA.map(e => e.prefecture).filter(p => p && !skip.has(p))
  ).size;
}

function renderStats() {
  const el = document.getElementById('stat-total');
  if (el) el.innerHTML = `${EVENTS_DATA.length}<span>件</span>`;

  const pe = document.getElementById('stat-prefs');
  if (pe) pe.innerHTML = `${countPrefectures()}<span>都道府県</span>`;
}

// ===== EVENT BINDINGS =====
document.querySelectorAll('.nav-tab[data-view]').forEach(btn => {
  btn.addEventListener('click', () => {
    state.view = btn.dataset.view;
    document.querySelectorAll('.nav-tab').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    renderMain();
  });
});

// 年のボタンはデータにある年から作る（手で足すと年が変わるたびに抜けるため）
(function () {
  const box = document.querySelector('.year-tabs');
  if (!box) return;
  const years = [...new Set(EVENTS_DATA.map(e => new Date(e.date).getFullYear()))]
    .filter(y => y >= 2000).concat(state.year);
  box.innerHTML = [...new Set(years)].sort((a, b) => b - a)
    .map(y => `<button class="year-tab" data-year="${y}">${y}<small>${EVENTS_DATA.filter(e => new Date(e.date).getFullYear() === y).length.toLocaleString()}件</small></button>`).join('');
})();

document.querySelectorAll('.year-tab').forEach(btn => {
  btn.addEventListener('click', () => {
    state.year = parseInt(btn.dataset.year);
    // 今年は今月、ほかの年は全期間を出す（12月のまま来年を押して0件になるのを防ぐ）
    state.month = state.year === _now.getFullYear() ? _now.getMonth() + 1 : 'all';
    document.querySelectorAll('.filter-chip[data-type="month"]').forEach(c => c.classList.toggle('active', c.dataset.val === String(state.month)));
    document.querySelectorAll('.year-tab').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    state.activeRegion = null;
    renderMain();
  });
});

document.querySelectorAll('.filter-chip').forEach(chip => {
  chip.addEventListener('click', () => {
    const type = chip.dataset.type;
    const val = chip.dataset.val;
    document.querySelectorAll(`.filter-chip[data-type="${type}"]`).forEach(c => c.classList.remove('active'));
    chip.classList.add('active');
    if (type === 'category') state.category = val;
    if (type === 'month') state.month = val === 'all' ? 'all' : parseInt(val);
    renderMain();
  });
});

// ===== 都道府県セレクト =====
// 選択肢はデータから作る。イベントが1件も無い県は出さない
// （出しても「該当なし」にしかならず、カバーできていないことが目立つだけ）。
// エリアが選ばれている場合は、その地方の県だけに絞る。
function buildPrefectureOptions() {
  const sel = document.getElementById('pref-select');
  if (!sel) return;

  // 件数は「実際に表示される数」と一致させる。
  // 月・カテゴリ・検索語の条件も効かせないと、選んだ瞬間に0件になって混乱する。
  const skip = new Set(['未定', '（海外）', '']);
  const counts = {};
  EVENTS_DATA.forEach(e => {
    if (!e.prefecture || skip.has(e.prefecture)) return;
    if (!matchesFilters(e, true)) return;
    counts[e.prefecture] = (counts[e.prefecture] || 0) + 1;
  });

  // 北から南の順に並べる（五十音順だと地理感覚と合わない）
  const ORDER = ['北海道','青森県','岩手県','宮城県','秋田県','山形県','福島県',
    '茨城県','栃木県','群馬県','埼玉県','千葉県','東京都','神奈川県',
    '新潟県','富山県','石川県','福井県','山梨県','長野県','岐阜県','静岡県','愛知県',
    '三重県','滋賀県','京都府','大阪府','兵庫県','奈良県','和歌山県',
    '鳥取県','島根県','岡山県','広島県','山口県',
    '徳島県','香川県','愛媛県','高知県',
    '福岡県','佐賀県','長崎県','熊本県','大分県','宮崎県','鹿児島県','沖縄県'];

  const opts = ['<option value="すべて">すべての都道府県</option>'];
  ORDER.forEach(p => {
    if (!counts[p]) return;
    opts.push(`<option value="${p}">${p}（${counts[p]}）</option>`);
  });
  sel.innerHTML = opts.join('');

  // エリアを切り替えたときに、選択中の県がその地方に無ければ「すべて」に戻す
  if (state.prefecture !== 'すべて' && !counts[state.prefecture]) {
    state.prefecture = 'すべて';
  }
  sel.value = state.prefecture;
}

document.getElementById('region-select').addEventListener('change', e => {
  state.region = e.target.value;
  renderMain();   // renderMain の中で都道府県の選択肢も作り直される
});

document.getElementById('pref-select').addEventListener('change', e => {
  state.prefecture = e.target.value;
  renderMain();
});

document.getElementById('search-input').addEventListener('input', e => {
  state.search = e.target.value.trim();
  document.getElementById('search-clear').hidden = !e.target.value;
  // カレンダーやマップを見ているときも、検索したら一覧に切り替える
  if (state.search && state.view !== 'list') document.querySelector('.nav-tab[data-view="list"]').click();
  else renderMain();
});
document.getElementById('site-search').addEventListener('submit', e => {
  e.preventDefault();
  document.getElementById('search-input').blur();
  document.getElementById('section-title').scrollIntoView({ behavior: 'smooth', block: 'center' });
});
document.getElementById('search-clear').addEventListener('click', () => {
  const box = document.getElementById('search-input');
  box.value = '';
  box.dispatchEvent(new Event('input'));
  box.focus();
});

document.querySelectorAll('.view-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    state.listMode = btn.dataset.mode;
    document.querySelectorAll('.view-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    renderMain();
  });
});

document.querySelectorAll('.mobile-nav-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    state.view = btn.dataset.view;
    document.querySelectorAll('.mobile-nav-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    document.querySelectorAll('.nav-tab').forEach(b => {
      b.classList.toggle('active', b.dataset.view === state.view);
    });
    renderMain();
  });
});

// ===== UPDATE ANNOUNCEMENT BANNER =====
// お知らせの記事名・イベント名を1つずつ、そのページへのリンクにする
function updateLinks(a) {
  const esc = s => s.replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
  const seen = new Set();
  // 重複の片付けで消えたイベントは出さない
  const items = (a.items || []).filter(x => (a.type === 'blog' || EVENTS_DATA.some(e => e.id === x.id)) && !seen.has(x.name) && seen.add(x.name));
  if (!items.length) return a.names ? `<div class="update-banner-item-names">└ ${esc(a.names)}</div>` : '';
  // 記事は記事ページへ。イベントは個別ページが無い物もあるので、その場で詳細を開く
  return items.map(x => {
    const to = a.type === 'blog' ? `href="articles/${x.id}.html"` : `href="#" onclick="openModal(EVENTS_DATA.find(e => e.id === ${Number(x.id)}));return false"`;
    return `<a class="update-banner-link" ${to}>${esc(x.name.replace(/｜20\d\d年.*$/, ''))}<i class="ti ti-chevron-right"></i></a>`;
  }).join('');
}

function renderUpdateBanner() {
  if (!window.SITE_UPDATES) return;
  const anns = SITE_UPDATES.announcements;
  if (!anns || !anns.length) return;

  // 直近24時間以内のアナウンスのみ表示
  const cutoff = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const recent = anns.filter(a => new Date(a.date) >= cutoff || a.date === new Date().toISOString().slice(0,10));
  if (!recent.length) return;

  const listEl = document.getElementById('update-banner-list');
  const bannerEl = document.getElementById('update-banner');
  if (!listEl || !bannerEl) return;

  listEl.innerHTML = recent.map(a => `
    <div>
      <div class="update-banner-item">
        <div class="update-banner-item-dot"></div>
        <span>${a.message}</span>
        <span style="color:var(--text-muted);font-size:11px;margin-left:4px">${a.date}</span>
      </div>
      ${updateLinks(a)}
    </div>`).join('');

  bannerEl.style.display = 'block';
}

// ===== INIT =====
// 当月・当年のタブ/チップをデフォルト選択状態にする
(function () {
  // 年タブ
  document.querySelectorAll('.year-tab').forEach(b => {
    b.classList.toggle('active', parseInt(b.dataset.year) === state.year);
  });
  // 月チップ
  document.querySelectorAll('.filter-chip[data-type="month"]').forEach(c => {
    const val = c.dataset.val;
    const isActive = val === 'all' ? false : parseInt(val) === state.month;
    c.classList.toggle('active', isActive);
  });
})();

renderStats();
renderBigEvents();
buildPrefectureOptions();
renderTicker();
renderQuickSection();
renderMain();
updateFavBadge();
renderUpdateBanner();

// ⑨ 最終更新タイムスタンプ表示
(function () {
  if (!window.SITE_UPDATES || !SITE_UPDATES.lastChecked) return;
  const el = document.getElementById('hero-lastupdate');
  const textEl = document.getElementById('hero-lastupdate-text');
  if (!el || !textEl) return;
  const d = new Date(SITE_UPDATES.lastChecked);
  const now = new Date();
  const diffH = Math.round((now - d) / 3600000);
  let label;
  if (diffH < 1) label = 'たった今';
  else if (diffH < 24) label = `${diffH}時間前`;
  else {
    const diffD = Math.floor(diffH / 24);
    label = diffD === 0 ? '今日' : `${diffD}日前`;
  }
  textEl.textContent = `最終更新: ${label}`;
  el.style.display = 'inline-flex';
})();
