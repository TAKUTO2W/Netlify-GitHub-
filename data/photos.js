// 大きい催しの一覧（上の横バナーに出す物）と、公式の画像が無いときに出す本物の会場写真。
// 写真は Wikimedia Commons の、出典を書けば使える物だけ。出典の一覧は photos.html。公式の画像は data/flyers.js
// そのイベントと関係のない「イメージ」写真は出さない（2027-01-02 本人指示）
window.EVENT_PHOTOS = {
 "photos": {
  "tokyoautosal0": {
   "src": "https://thumb.wikimedia.org/wikipedia/commons/thumb/e/e7/2025_Tokyo_Auto_Salon_CUSCO_Subaru_Impreza_GC8.jpg/330px-2025_Tokyo_Auto_Salon_CUSCO_Subaru_Impreza_GC8.jpg",
   "by": "Comyu",
   "lic": "CC0",
   "licUrl": "http://creativecommons.org/publicdomain/zero/1.0/deed.en",
   "page": "https://commons.wikimedia.org/wiki/File:2025_Tokyo_Auto_Salon_CUSCO_Subaru_Impreza_GC8.jpg",
   "title": "2025 Tokyo Auto Salon CUSCO Subaru Impreza GC8.jpg"
  },
  "osakaautomes19": {
   "src": "https://thumb.wikimedia.org/wikipedia/commons/thumb/8/85/Mazda_RX-7_FD3S_VeilSide_Fortune_Model_%28front_three-quarter_view%29_at_Osaka_Auto_Messe_2026.jpg/330px-Mazda_RX-7_FD3S_VeilSide_Fortune_Model_%28front_three-quarter_view%29_at_Osaka_Auto_Messe_2026.jpg",
   "by": "Aos.1905",
   "lic": "CC BY-SA 4.0",
   "licUrl": "https://creativecommons.org/licenses/by-sa/4.0",
   "page": "https://commons.wikimedia.org/wiki/File:Mazda_RX-7_FD3S_VeilSide_Fortune_Model_(front_three-quarter_view)_at_Osaka_Auto_Messe_2026.jpg",
   "title": "Mazda RX-7 FD3S VeilSide Fortune Model (front three-quarter view) at Osaka Auto Messe 2026.jpg"
  },
  "tokyomotorcy5": {
   "src": "https://thumb.wikimedia.org/wikipedia/commons/thumb/a/ab/Honda_Rebel250%2C_Daytona_Corporation_Custom_at_50th_Tokyo_Motorcycle_Show_%282023%29.jpg/330px-Honda_Rebel250%2C_Daytona_Corporation_Custom_at_50th_Tokyo_Motorcycle_Show_%282023%29.jpg",
   "by": "Ohgud.kibn7ewyu2",
   "lic": "CC BY-SA 4.0",
   "licUrl": "https://creativecommons.org/licenses/by-sa/4.0",
   "page": "https://commons.wikimedia.org/wiki/File:Honda_Rebel250,_Daytona_Corporation_Custom_at_50th_Tokyo_Motorcycle_Show_(2023).jpg",
   "title": "Honda Rebel250, Daytona Corporation Custom at 50th Tokyo Motorcycle Show (2023).jpg"
  },
  "tokyomotorcy8": {
   "src": "https://thumb.wikimedia.org/wikipedia/commons/thumb/1/19/Kawasaki_Eliminator_at_50th_Tokyo_Motorcycle_Show_%282023%29.jpg/330px-Kawasaki_Eliminator_at_50th_Tokyo_Motorcycle_Show_%282023%29.jpg",
   "by": "Ohgud.kibn7ewyu2",
   "lic": "CC BY-SA 4.0",
   "licUrl": "https://creativecommons.org/licenses/by-sa/4.0",
   "page": "https://commons.wikimedia.org/wiki/File:Kawasaki_Eliminator_at_50th_Tokyo_Motorcycle_Show_(2023).jpg",
   "title": "Kawasaki Eliminator at 50th Tokyo Motorcycle Show (2023).jpg"
  },
  "japancamping1": {
   "src": "https://thumb.wikimedia.org/wikipedia/commons/thumb/0/04/Toyota_Camroad_TRY230_Vantech_Corde_Leaves_at_JCCS_2020.jpg/330px-Toyota_Camroad_TRY230_Vantech_Corde_Leaves_at_JCCS_2020.jpg",
   "by": "Comyu",
   "lic": "CC BY-SA 4.0",
   "licUrl": "https://creativecommons.org/licenses/by-sa/4.0",
   "page": "https://commons.wikimedia.org/wiki/File:Toyota_Camroad_TRY230_Vantech_Corde_Leaves_at_JCCS_2020.jpg",
   "title": "Toyota Camroad TRY230 Vantech Corde Leaves at JCCS 2020.jpg"
  },
  "japancamping0": {
   "src": "https://thumb.wikimedia.org/wikipedia/commons/thumb/3/33/Daihatsu_Hijet_S500_Series_Van_Shop_Mikami_Tentmushi_Type_F_at_JCCS_2020.jpg/330px-Daihatsu_Hijet_S500_Series_Van_Shop_Mikami_Tentmushi_Type_F_at_JCCS_2020.jpg",
   "by": "Comyu",
   "lic": "CC BY-SA 4.0",
   "licUrl": "https://creativecommons.org/licenses/by-sa/4.0",
   "page": "https://commons.wikimedia.org/wiki/File:Daihatsu_Hijet_S500_Series_Van_Shop_Mikami_Tentmushi_Type_F_at_JCCS_2020.jpg",
   "title": "Daihatsu Hijet S500 Series Van Shop Mikami Tentmushi Type F at JCCS 2020.jpg"
  },
  "japancamping3": {
   "src": "https://thumb.wikimedia.org/wikipedia/commons/thumb/c/ce/Toyota_Coaster_RV_Land_Land_Saloon_and_Land_Home_at_JCCS_2021.jpg/330px-Toyota_Coaster_RV_Land_Land_Saloon_and_Land_Home_at_JCCS_2021.jpg",
   "by": "Comyu",
   "lic": "CC BY-SA 4.0",
   "licUrl": "https://creativecommons.org/licenses/by-sa/4.0",
   "page": "https://commons.wikimedia.org/wiki/File:Toyota_Coaster_RV_Land_Land_Saloon_and_Land_Home_at_JCCS_2021.jpg",
   "title": "Toyota Coaster RV Land Land Saloon and Land Home at JCCS 2021.jpg"
  }
 },
 "sets": {
  "tas": [
   "tokyoautosal0"
  ],
  "oam": [
   "osakaautomes19"
  ],
  "moto": [
   "tokyomotorcy5",
   "tokyomotorcy8"
  ],
  "camp": [
   "japancamping1",
   "japancamping0",
   "japancamping3"
  ]
 },
 "rules": [
  {
   "pat": "^東京オートサロン",
   "set": "tas",
   "when": "2025年の会場",
   "big": 1
  },
  {
   "pat": "^大阪オートメッセ",
   "set": "oam",
   "when": "2026年の会場",
   "big": 1
  },
  {
   "pat": "ノスタルジック2デイズ",
   "big": 1
  },
  {
   "pat": "^東京モーターサイクルショー",
   "set": "moto",
   "when": "2023年の会場",
   "big": 1
  },
  {
   "pat": "モーターサイクルショー",
   "big": 1
  },
  {
   "pat": "^ジャパンキャンピングカーショー",
   "set": "camp",
   "when": "過去の会場",
   "big": 1
  },
  {
   "pat": "^名古屋オートフェスティバル",
   "big": 1
  },
  {
   "pat": "^お台場痛車天国",
   "big": 1
  },
  {
   "pat": "AUTOMOBILE ?COUNCIL",
   "big": 1
  },
  {
   "pat": "モーターファンフェスタ",
   "big": 1
  },
  {
   "pat": "東京オートサロン|JAPAN MOBILITY SHOW|ジャパンモビリティショー|鈴鹿サーキット.*感謝|STREET CAR NATIONALS|YOKOHAMA HOT ROD",
   "big": 1
  },
  {
   "pat": "オキナワモーターショー",
   "big": 1
  },
  {
   "pat": "広島輸入車ショウ",
   "big": 1
  },
  {
   "pat": "Red Bull Tokyo Drift",
   "big": 1
  },
  {
   "pat": "F1日本グランプリ",
   "big": 1
  },
  {
   "pat": "日産祭",
   "big": 1
  },
  {
   "pat": "FIELDSTYLE",
   "big": 1
  },
  {
   "pat": "Cross Five",
   "big": 1
  },
  {
   "pat": "BMW MOTORRAD DAYS",
   "big": 1
  }
 ]
};
