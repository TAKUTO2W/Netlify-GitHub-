# ブログ記事のアイキャッチ（1200x630）を作る。題名と、内容に合う絵を並べた画像。まだ無い記事だけ（全部作り直すのは --all）
#   python scripts/gen-eyecatch.py [--all] [番号 …]
# 絵は Tabler Icons（MIT。data/eyecatch-icons.json）。Edge の画面なしモードで描いて切り分けるだけなので、お金もネットも使わない
import html, json, os, re, subprocess, sys, tempfile, unicodedata
from PIL import Image
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'images', 'blog')
EDGE = next(p for p in (r'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe', r'C:\Program Files\Google\Chrome\Application\chrome.exe') if os.path.exists(p))
W, H, PER = 1200, 630, 8
ICON = json.load(open(os.path.join(ROOT, 'data', 'eyecatch-icons.json'), encoding='utf-8'))
# 上から順に、題名に当たった最初の絵
RULES = [
  (r'油種|給油|燃費|ガソリン|軽油|燃料|フューエル', 'gas-station'), (r'鍵|キー|ロック|イモビ|盗難|セキュリティ|インロック', 'key'),
  (r'ワイパー|ウォッシャー', 'wiper'), (r'雨|曇|撥水|水漏れ|浸水|冠水', 'cloud-rain'), (r'フロントガラス|窓|ガラス|フィルム|サンシェード|視界|ミラー', 'eye'),
  (r'スイッチ|配線|ヒューズ|電装|アーシング|USB|電源|リレー', 'plug'),
  (r'バッテリー|オルタネーター|充電|セルモーター|始動|かかりが|エンジンがかから|プッシュスタート', 'battery-automotive'),
  (r'クーラント|冷却水|ラジエーター|オイル|フルード|漏れ', 'droplet'),
  (r'雪|凍|冬|スタッドレス|チェーン', 'snowflake'), (r'オーバーヒート|水温|油温|サーモ', 'temperature'),
  (r'エアコン|コンプレッサー|ヒーター|暑さ|遮熱', 'air-conditioning'), (r'洗車|コーティング|ワックス|磨き|水垢|フン|虫|鉄粉|汚れ|ヘッドライト.*黄ば', 'wash'),
  (r'塗装|ラッピング|タッチアップ|カラー|ペイント|デカール|ステッカー|塗り|傷|キズ|サビ|錆|へこみ|板金|日焼け', 'palette'),
  (r'ヘッドライト|ライト|ランプ|LED|HID|フォグ|ウインカー|イルミ|デイライト|バルブ|照明|リフレクター', 'bulb'),
  (r'シート|内装|車中泊|室内|ダッシュボード|車内|フロアマット|収納|コンソール|カーテン|アームレスト', 'armchair'),
  (r'スピーカー|オーディオ|ナビ|ドラレコ|ドライブレコーダー|デッドニング|ウーファー|アンプ', 'device-speaker'),
  (r'ステアリング|ハンドル|アライメント|直進|パワステ', 'steering-wheel'), (r'クラッチ|シフト|MT|ミッション|ギア|変速|CVT|LSD|デフ', 'manual-gearbox'),
  (r'車高|サス|ローダウン|ダウン|リフトアップ|スプリング|スタビ|ショック|ダンパー|バンプ', 'arrows-vertical'),
  (r'ホイール|タイヤ|パンク|ツライチ|空気圧|スペーサー|ハブ|ナット|縁石|キャンバー|足回り|ブッシュ', 'wheel'),
  (r'ブレーキ|ローター|キャリパー|パッド|サイドブレーキ', 'disc'), (r'エンジン|ターボ|吸気|エアクリ|プラグ|ECU|マフラー|排気|エキマニ|触媒|ファンネル|チューニング|ノッキング|アイドリング|ベルト|パイプ', 'engine'),
  (r'メーター|計器|ブースト', 'gauge'), (r'異音|音|静音|ビビリ|クラクション|ホーン', 'volume'), (r'警告灯|故障|事故|停車|発炎筒|立ち往生|誤作動|センサー', 'alert-triangle'),
  (r'駐車|車庫|車両感覚', 'parking'), (r'車検|保険|保安基準|法', 'certificate'), (r'エアロ|ウイング|スポイラー|ディフューザー|パネル|整流', 'wind'),
  (r'ドライブ|運転|高速|疲れ|クルーズ|峠|山道|渋滞|サーキット|走行', 'road'), (r'DIY|工具|点検|交換|取り付け|修理|整備', 'tool'),
]
def posts():
    t = open(os.path.join(ROOT, 'data', 'new-blog-posts.js'), encoding='utf-8-sig').read()
    a = [(p['id'], p['category'], p['title']) for p in json.loads(re.search(r'NEW_BLOG_POSTS\s*=\s*(\[.*\]);?\s*$', t, re.S)[1])]
    b = open(os.path.join(ROOT, 'js', 'blog-data.js'), encoding='utf-8-sig').read()
    return a + [(int(i), c, x) for i, c, x in re.findall(r'id:\s*(\d+),\s*category:\s*"([^"]+)".*?title:\s*"([^"]+)"', b, re.S)]
def icon(title):
    return next((n for pat, n in RULES if re.search(pat, title)), 'car')
def lines(title):
    # 切れ目（！？：・の後ろ、「を・で・と・の」の後ろ）で2〜3行に分ける。1行の長さは字の幅で見る
    w = lambda s: sum(1 if unicodedata.east_asian_width(c) in 'WFA' else .55 for c in s)
    size = 76 if w(title) <= 20 else 68 if w(title) <= 27 else 60
    return size
def card(p):
    i, cat, title = p
    c = '#ff7a1a' if cat == 'カスタム情報' else '#a06bff'
    c2 = '#3a1503' if cat == 'カスタム情報' else '#1d0f3d'
    n = icon(title); svg = ICON[n]
    return f'''<div class="c" style="--c:{c};--d:{c2}"><svg class="bg" viewBox="0 0 24 24">{svg}</svg><div class="bar"></div>
<div class="in"><span class="cat">{html.escape(cat)}</span><div class="t" style="font-size:{lines(title)}px">{html.escape(title)}</div></div>
<div class="ic"><svg viewBox="0 0 24 24">{svg}</svg></div><div class="lg"><b>CJ</b>CARJAM<small>カスタム情報・トラブル解消ブログ</small></div></div>'''
CSS = '''*{margin:0;box-sizing:border-box}body{width:1200px;background:#000}svg{fill:none;stroke:currentColor;stroke-linecap:round;stroke-linejoin:round}
.c{position:relative;width:1200px;height:630px;overflow:hidden;color:#fff;font-family:"Noto Sans JP","Yu Gothic";background:radial-gradient(900px 700px at 88% 38%,var(--d),transparent 72%),linear-gradient(135deg,#17171b,#0a0a0c)}
.bar{position:absolute;left:0;top:0;bottom:0;width:16px;background:var(--c)}
.bg{position:absolute;right:-150px;top:-90px;width:820px;height:820px;stroke-width:.5;color:var(--c);opacity:.13}
.in{position:absolute;left:76px;top:66px;width:760px;height:440px;display:flex;flex-direction:column;justify-content:center;align-items:flex-start}
.cat{font-size:27px;font-weight:800;background:var(--c);color:#111;padding:7px 24px;border-radius:40px;margin-bottom:30px}
.t{font-weight:900;line-height:1.34;letter-spacing:-.5px;word-break:auto-phrase;text-wrap:balance;text-shadow:0 3px 16px #000}
.ic{position:absolute;right:66px;top:150px;width:290px;height:290px;border-radius:50%;background:#0e0e11;border:6px solid var(--c);display:flex;align-items:center;justify-content:center;color:#fff}.ic svg{width:180px;height:180px;stroke-width:1.4}
.lg{position:absolute;left:76px;bottom:42px;display:flex;align-items:center;gap:14px;font-size:30px;font-weight:900;font-style:italic}.lg b{background:#e8001d;padding:4px 11px;border-radius:9px;font-size:26px}.lg small{font-size:20px;font-weight:600;font-style:normal;color:#a9a9b2;margin-left:8px}'''
def main():
    os.makedirs(OUT, exist_ok=True)
    want = {int(a) for a in sys.argv[1:] if a.isdigit()}
    todo = [p for p in posts() if (p[0] in want if want else '--all' in sys.argv or not os.path.exists(os.path.join(OUT, f'{p[0]}.jpg')))]
    with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as tmp:
        for k in range(0, len(todo), PER):
            part = todo[k:k + PER]; page = os.path.join(tmp, 'p.html'); png = os.path.join(tmp, f'p{k}.png')
            open(page, 'w', encoding='utf-8').write(f'<!DOCTYPE html><html lang="ja"><meta charset="utf-8"><style>{CSS}</style>' + ''.join(map(card, part)))
            subprocess.run([EDGE, '--headless=new', '--disable-gpu', '--hide-scrollbars', '--force-device-scale-factor=1', f'--user-data-dir={tmp}\\u', f'--window-size={W},{H * PER + 200}', f'--screenshot={png}', 'file:///' + page.replace('\\', '/')], timeout=60, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
            im = Image.open(png).convert('RGB')
            for n, p in enumerate(part):
                im.crop((0, n * H, W, (n + 1) * H)).save(os.path.join(OUT, f'{p[0]}.jpg'), quality=82, optimize=True, progressive=True)
    print(f'アイキャッチ: 新しく {len(todo)}枚・全部で {len(os.listdir(OUT))}枚')
main()
