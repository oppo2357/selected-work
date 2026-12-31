/* お店の設定とお品書き。ふだん直すのは、このファイルだけです。
   Shop settings and menu. This is the only file you edit day to day.
   文字は { ja: "日本語", en: "English" } の組で書きます。金額はすべて税込の円です。
   Text is written as { ja, en } pairs. All prices are in yen, tax included. */
window.MENU = {

  /* ---------- 店 / Shop ---------- */
  shop: {
    name: { ja: "八枚", en: "Hachimai" },
    tel: "058-000-0188",
    telIntl: "+81-58-000-0188",
    seats: 8,                 // カウンターの席数（1〜12）
    taxRate: 10,              // 控えに出す「うち消費税」の計算に使います
  },

  /* ---------- 営業 / Hours ----------
     start は「一斉スタート」の時刻。予約の時間にもなります。last はその回の終わり。 */
  services: {
    lunch:  { name: { ja: "昼", en: "Lunch" },  open: "11:30", close: "14:30", starts: ["11:30", "13:00"], charge: 0 },
    dinner: { name: { ja: "夜", en: "Dinner" }, open: "17:30", close: "22:30", starts: ["17:30", "20:00"], charge: 10 },  // charge = サービス料(%)
  },
  // 0=日曜 … 6=土曜。空の日が定休日です
  week: {
    0: ["lunch", "dinner"],
    1: [],
    2: ["dinner"],
    3: ["lunch", "dinner"],
    4: ["lunch", "dinner"],
    5: ["lunch", "dinner"],
    6: ["lunch", "dinner"],
  },
  // 定休日が祝日のとき: "open" は営業して次の平日を休みに / "closed" はそのまま休み
  holidayOnClosedDay: "open",
  // 毎年の休み（月-日）と、その年だけの休み・臨時営業（年-月-日）
  yearlyClosed: [{ from: "12-29", to: "01-04", name: { ja: "年末年始の休み", en: "New Year closure" } }],
  closedDates: { "2027-02-17": { ja: "窯開きのため休み", en: "Closed for a kiln opening" } },
  openDates: {},              // 例: { "2027-05-10": ["dinner"] }

  /* ---------- 食べられないもの / What guests can choose to avoid ----------
     料理の has に、ここの id を書きます。足すときは1行ふやすだけです。
     例: { id: "soba", group: 1, name: { ja: "そば", en: "Buckwheat" } } */
  avoid: [
    { id: "wheat",     name: { ja: "小麦", en: "Wheat" } },
    { id: "egg",       name: { ja: "卵", en: "Egg" } },
    { id: "dairy",     name: { ja: "乳", en: "Dairy" } },
    { id: "shellfish", name: { ja: "えび・かに・貝", en: "Shellfish" } },
    { id: "nuts",      name: { ja: "木の実", en: "Nuts" } },
    { id: "alcohol",   name: { ja: "お酒", en: "Alcohol" } },
    { id: "animal",    name: { ja: "肉と魚", en: "Meat and fish" }, tag: { ja: "肉か魚", en: "Meat or fish" } },
  ],

  /* ---------- 料理 / Dishes ----------
     img   assets/img/ の写真の名前（正方形。丸く切り抜いて出ます）
     has   使っているもの（avoid の id）
     swap  has のうち、替えられるもの。書いていないものは「お出しできません」になります */
  dishes: {
    chestnut: {
      name: { ja: "渋皮栗と生ハム", en: "Chestnuts and cured ham" },
      note: { ja: "渋皮のまま三日かけて煮た栗に、十八か月熟成の生ハム。", en: "Chestnuts simmered in their skins for three days, with ham aged eighteen months." },
      img: "d-chestnut", has: ["nuts", "animal"],
      swap: {
        nuts:   { ja: "栗を焼き芋に", en: "roast sweet potato for the chestnuts" },
        animal: { ja: "生ハムを干し柿に", en: "dried persimmon for the ham" },
      },
    },
    trout: {
      name: { ja: "鱒の燻製と赤かぶ", en: "Smoked trout and red turnip" },
      note: { ja: "桜の木で軽く燻した川の鱒。赤かぶは酢でしめています。", en: "River trout lightly smoked over cherry wood, with vinegared turnip." },
      img: "d-trout", has: ["animal"],
      swap: { animal: { ja: "鱒を燻した豆腐に", en: "smoked tofu for the trout" } },
    },
    oyster: {
      name: { ja: "焼き牡蠣、焦がしバター", en: "Grilled oysters, browned butter" },
      note: { ja: "伊勢湾の牡蠣を殻ごと炭火で。酒をひとふりします。", en: "Ise Bay oysters grilled in the shell with a splash of sake." },
      img: "d-oyster", has: ["shellfish", "dairy", "alcohol", "animal"],
      swap: {
        shellfish: { ja: "牡蠣をしいたけに", en: "shiitake for the oysters" },
        animal:    { ja: "牡蠣をしいたけに", en: "shiitake for the oysters" },
        dairy:     { ja: "バターを菜種油に", en: "rapeseed oil for the butter" },
        alcohol:   { ja: "酒を昆布だしに", en: "kombu stock for the sake" },
      },
    },
    turnip: {
      name: { ja: "かぶのすり流し", en: "White turnip soup" },
      note: { ja: "皮ごと蒸したかぶを、牛乳と鶏のだしでのばして。", en: "Turnips steamed whole, thinned with milk and chicken stock." },
      img: "d-turnip", has: ["dairy", "animal"],
      swap: {
        dairy:  { ja: "牛乳を豆乳に", en: "soy milk for the milk" },
        animal: { ja: "鶏のだしを昆布だしに", en: "kombu stock for the chicken stock" },
      },
    },
    venison: {
      name: { ja: "鹿の炭火焼き、山ぶどう", en: "Venison over charcoal, wild grape" },
      note: { ja: "鹿のロースを炭の端でゆっくり。山ぶどうと赤ワイン、醤油のソース。", en: "Venison loin, slow at the edge of the coals. Wild grape, red wine and soy." },
      img: "d-venison", has: ["wheat", "alcohol", "animal"],
      swap: {
        wheat:   { ja: "醤油を小麦なしのたまりに", en: "wheat-free tamari for the soy sauce" },
        alcohol: { ja: "赤ワインをぶどう酢に", en: "grape vinegar for the red wine" },
        animal:  { ja: "鹿を炭火の里芋に", en: "charcoal-grilled taro for the venison" },
      },
    },
    noodles: {
      name: { ja: "きのこの平打ち麺、卵黄", en: "Hand-cut noodles, mushrooms, egg yolk" },
      note: { ja: "山のきのこをバターで炒め、朝に打った麺とからめます。", en: "Mountain mushrooms in butter, tossed with noodles cut that morning." },
      img: "d-noodles", has: ["wheat", "egg", "dairy"],
      swap: {
        wheat: { ja: "麺を米粉の麺に", en: "rice-flour noodles for the wheat noodles" },
        egg:   { ja: "卵黄をとろろに", en: "grated yam for the egg yolk" },
        dairy: { ja: "バターを菜種油に", en: "rapeseed oil for the butter" },
      },
    },
    rice: {
      name: { ja: "むかごと芹の土鍋ごはん", en: "Clay-pot rice, yam bulbils, Japanese parsley" },
      note: { ja: "蓋を取るのは、みなさんの前で。残りはおにぎりにします。", en: "We lift the lid in front of you. What is left goes home as rice balls." },
      img: "d-rice", has: ["alcohol", "animal"],
      swap: {
        alcohol: { ja: "酒を入れずに炊きます", en: "cooked without sake" },
        animal:  { ja: "かつおだしを昆布だしに", en: "kombu stock for the bonito stock" },
      },
    },
    persimmon: {
      name: { ja: "焼き柿と酒粕のアイス", en: "Baked persimmon, sake-lees ice cream" },
      note: { ja: "熟れた柿を炭の余熱で焼き、冷たいアイスを添えて。", en: "Ripe persimmon baked in the last heat of the coals, with something cold." },
      img: "d-persimmon", has: ["egg", "dairy", "alcohol"],
      swap: {
        egg:     { ja: "アイスを甘酒のシャーベットに", en: "alcohol-free amazake sorbet for the ice cream" },
        dairy:   { ja: "アイスを甘酒のシャーベットに", en: "alcohol-free amazake sorbet for the ice cream" },
        alcohol: { ja: "アイスを甘酒のシャーベットに", en: "alcohol-free amazake sorbet for the ice cream" },
      },
    },
    chicken: {
      name: { ja: "地鶏の炭火焼き、柚子こしょう", en: "Charcoal chicken, yuzu and green chilli" },
      note: { ja: "もも肉を皮から三十分。塩だけで焼きます。", en: "Free-range thigh, thirty minutes skin side down. Only salt." },
      img: "d-chicken", has: ["animal"],
    },
    gratin: {
      name: { ja: "きのこのグラタン", en: "Mushroom gratin" },
      note: { ja: "四種のきのこと白ワイン。鉄鍋のままお出しします。", en: "Four kinds of mushroom and white wine, served in the iron pan." },
      img: "d-gratin", has: ["wheat", "dairy", "alcohol"],
      swap: { wheat: { ja: "小麦粉を米粉に", en: "rice flour for the wheat flour" }, alcohol: { ja: "白ワインを抜いて", en: "made without the wine" } },
    },
    sandwich: {
      name: { ja: "川魚のカツサンド", en: "River fish cutlet sandwich" },
      note: { ja: "揚げたての鱒と紫キャベツ、粒マスタード。", en: "Trout straight from the fryer, purple cabbage, grain mustard." },
      img: "d-sandwich", has: ["wheat", "egg", "animal"],
    },
    vegetables: {
      name: { ja: "野菜十種と胡桃味噌", en: "Ten vegetables, walnut miso" },
      note: { ja: "焼く、蒸す、漬ける。朝の畑で決まります。", en: "Grilled, steamed or pickled. The morning field decides." },
      img: "d-vegetables", has: ["nuts", "alcohol"],
      swap: { nuts: { ja: "胡桃味噌を白味噌に", en: "white miso for the walnut miso" }, alcohol: { ja: "みりんを抜いた味噌に", en: "miso made without mirin" } },
    },
    pudding: {
      name: { ja: "固めのプリン", en: "Firm custard pudding" },
      note: { ja: "卵を多めに、カラメルは苦めに。", en: "Plenty of egg, and caramel taken a little too far." },
      img: "d-pudding", has: ["egg", "dairy"],
    },
    bread: {
      name: { ja: "田舎パンと発酵バター", en: "Country bread, cultured butter" },
      note: { ja: "二日かけて焼くパン。おかわりできます。", en: "A two-day loaf. Ask for more." },
      img: "d-bread", has: ["wheat", "dairy"],
      swap: { dairy: { ja: "バターを胡麻油と塩に", en: "sesame oil and salt for the butter" } },
    },
    sakeA:  { name: { ja: "純米吟醸、冷や", en: "Junmai ginjo, chilled" }, note: { ja: "90ml。北の谷の蔵から。", en: "90 ml, from a brewery one valley north." }, has: ["alcohol"] },
    sakeB:  { name: { ja: "八年の熟成酒", en: "Sake aged eight years" }, note: { ja: "60ml。常温で。", en: "60 ml, at room temperature." }, has: ["alcohol"] },
    wine:   { name: { ja: "岐阜の赤ワイン", en: "Red wine from Gifu" }, note: { ja: "グラス120ml。", en: "120 ml glass." }, has: ["alcohol"] },
    beer:   { name: { ja: "小麦のビール", en: "Wheat beer" }, note: { ja: "330ml。町の醸造所の瓶。", en: "330 ml bottle from the brewery in town." }, has: ["alcohol", "wheat"] },
    grape:  { name: { ja: "山ぶどうジュース", en: "Wild grape juice" }, note: { ja: "水も砂糖も足していません。", en: "No water or sugar added." }, has: [] },
    hojicha: { name: { ja: "水出しのほうじ茶", en: "Cold-brewed hojicha" }, note: { ja: "ひと晩かけて出します。", en: "Steeped overnight." }, has: [] },
    yuzu:   { name: { ja: "柚子ソーダ", en: "Yuzu soda" }, note: { ja: "皮を塩で漬けたもの。", en: "Made with salt-cured peel." }, has: [] },
    amazake: { name: { ja: "温かい甘酒", en: "Warm amazake" }, note: { ja: "米と麹だけ。お酒は入っていません。", en: "Rice and koji only. Contains no alcohol." }, has: [] },
  },

  /* ---------- 表紙のカウンター / Counter on the first screen ----------
     写真の中の皿の位置。x・y は中心、r は半径。写真の幅・高さに対する%です */
  counter: {
    course: "eight",
    plates: [
      { dish: "chestnut",  x: 8.78,  y: 58.16, r: 6.5 },
      { dish: "trout",     x: 19.17, y: 73.21, r: 7.2 },
      { dish: "oyster",    x: 30.6,  y: 58.4,  r: 7.6 },
      { dish: "turnip",    x: 42.45, y: 73.13, r: 7.3 },
      { dish: "venison",   x: 54.55, y: 58.6,  r: 7.7 },
      { dish: "noodles",   x: 66.75, y: 73.45, r: 7.6 },
      { dish: "rice",      x: 79.2,  y: 57.9,  r: 7.9 },
      { dish: "persimmon", x: 91.5,  y: 74.08, r: 7.6 },
    ],
  },

  /* ---------- コース / Courses ----------
     service  "lunch" か "dinner"
     always   いつも使わないもの。「替えの一皿」の計算から外れます
     names    料理名をコース用に書き替えるとき。dishes と同じ順、同じ数で。写真の代わりに名前で並びます
     price    1名の税込。0 は「席だけ予約」（料理は当日の注文） */
  courses: [
    { id: "eight", service: "dinner", price: 13200, minutes: 130,
      name: { ja: "八枚", en: "The eight plates" },
      note: { ja: "表紙に並んだ八枚。初めての方はこちらを。", en: "The eight plates you saw on the counter. Start here if it is your first visit." },
      dishes: ["chestnut", "trout", "oyster", "turnip", "venison", "noodles", "rice", "persimmon"] },
    { id: "field", service: "dinner", price: 12100, minutes: 130, always: ["animal"],
      name: { ja: "野の八枚", en: "Eight plates from the field" },
      note: { ja: "肉、魚、かつおだしを使わない八枚。", en: "No meat, no fish, no bonito stock." },
      dishes: ["chestnut", "trout", "oyster", "turnip", "venison", "noodles", "rice", "persimmon"],
      names: [
        { ja: "渋皮栗と干し柿", en: "Chestnuts and dried persimmon" },
        { ja: "燻した豆腐と赤かぶ", en: "Smoked tofu and red turnip" },
        { ja: "焼いた原木しいたけ、焦がしバター", en: "Grilled log-grown shiitake, browned butter" },
        { ja: "かぶのすり流し、昆布だし", en: "White turnip soup, kombu stock" },
        { ja: "里芋の炭火焼き、山ぶどう", en: "Taro over charcoal, wild grape" },
        { ja: "きのこの平打ち麺、卵黄", en: "Hand-cut noodles, mushrooms, egg yolk" },
        { ja: "むかごと芹の土鍋ごはん、昆布だし", en: "Clay-pot rice, yam bulbils, kombu stock" },
        { ja: "焼き柿と酒粕のアイス", en: "Baked persimmon, sake-lees ice cream" },
      ] },
    { id: "five", service: "dinner", price: 8800, minutes: 90,
      name: { ja: "五枚", en: "Five plates" },
      note: { ja: "終電や宿の門限がある夜に。", en: "For evenings with a train to catch." },
      dishes: ["trout", "turnip", "venison", "rice", "persimmon"] },
    { id: "noon", service: "lunch", price: 4950, minutes: 80,
      name: { ja: "昼の四枚", en: "Four plates at noon" },
      note: { ja: "主菜は地鶏。ごはんと汁が付きます。", en: "Charcoal chicken as the main, with rice and soup." },
      dishes: ["trout", "turnip", "chicken", "pudding"] },
    { id: "seat", service: "any", price: 0, minutes: 90, starts: { dinner: ["20:00"] },
      name: { ja: "席だけ予約", en: "Seat only" },
      note: { ja: "料理は当日、一品から。夜は20時の回だけです。", en: "Order dishes on the day. In the evening, 20:00 seating only." },
      dishes: [] },
  ],

  /* ---------- お品書きのタブ / Menu tabs ---------- */
  tabs: [
    { id: "courses", name: { ja: "コース", en: "Courses" } },
    { id: "lunch", name: { ja: "昼の一品", en: "Lunch" }, note: { ja: "11:30から14:00まで。席だけの予約でどうぞ。サービス料はいただきません。", en: "11:30 to 14:00. Book a seat only. No service charge at lunch." },
      items: [["chicken", 1980], ["sandwich", 1650], ["gratin", 1540], ["vegetables", 1430], ["turnip", 880], ["pudding", 770]] },
    { id: "dinner", name: { ja: "夜の一品", en: "Dinner" }, note: { ja: "20時の回で、一品からどうぞ。コースに足すこともできます。別にサービス料10%。", en: "At the 20:00 seating, or added to a course. 10% service charge applies." },
      items: [["bread", 660], ["chestnut", 1760], ["trout", 1870], ["oyster", 2310], ["vegetables", 1430], ["gratin", 1540], ["noodles", 2090], ["chicken", 2420], ["venison", 3960], ["rice", 2640], ["persimmon", 990], ["pudding", 770]] },
    { id: "drinks", name: { ja: "飲み物", en: "Drinks" }, img: "glasses", note: { ja: "お酒を飲まない方にも、同じ数だけ用意しています。", en: "As many choices for people who don’t drink as for those who do." },
      items: [["sakeA", 880], ["sakeB", 1320], ["wine", 1210], ["beer", 990], ["grape", 880], ["hojicha", 660], ["yuzu", 770], ["amazake", 660]] },
  ],

  /* ---------- 予約 / Booking ---------- */
  booking: {
    /* "demo"    送信せずに控えまで表示（はじめの状態）
       "inquiry" endpoint に JSON で POST します
       "link"    外部の予約サイトへ移ります（TableCheck、Pocket Concierge、Resy など） */
    mode: "demo",
    endpoint: "",
    link: { url: "", name: { ja: "TableCheck", en: "TableCheck" } },
    firstDay: 1,              // 何日後から受けるか（1 = 明日から）
    lastDay: 60,              // 何日後まで受けるか
    pairings: [
      { id: "sake", name: { ja: "お酒のペアリング", en: "Sake and wine pairing" }, price: { dinner: 6600, lunch: 3300 }, glasses: { dinner: 5, lunch: 3 } },
      { id: "zero", name: { ja: "お酒なしのペアリング", en: "Alcohol-free pairing" }, price: { dinner: 4400, lunch: 2200 }, glasses: { dinner: 5, lunch: 3 } },
    ],
    // 貸切の最低額（サービス料の前）。届かないときは差額を明細に出します
    privateMinimum: { lunch: 39600, dinner: 88000 },
    // 取り消し料。days 日前から percent %（コース料金に対して）
    cancel: [{ days: 2, percent: 50 }, { days: 0, percent: 100 }],
    cancelHour: "21:00",      // 無料で取り消せる最後の日の締め切り
  },
};
