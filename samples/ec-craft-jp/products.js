/* =========================================================================
   products.js  お店の設定と商品

   このファイルだけで、商品、価格、箱、のし、送料、営業日を替えられます。
   金額はすべて税込の円です。書き替えたら、ブラウザを再読み込みしてください。
   ========================================================================= */
window.STORE = {

  /* ---------------------------------------------------------------- お店 */
  shop: {
    name: "飴 ななふん",
    company: "株式会社ななふん",
    mail: "order@example.com",
    tel: "088-000-0177",
    invoiceNo: "T0000000000000",         // 適格請求書発行事業者の登録番号
    open: "10:00",
    close: "17:30",
    closedWeekdays: [0, 3],              // 0 日曜 〜 6 土曜。店と発送の休み
    closedEveryYear: ["12-31", "01-01", "01-02", "01-03"],
    closedDates: ["2027-05-04", "2027-08-13", "2027-08-14"],
  },

  /* ---------------------------------------------------------------- 会計
     mode: "inquiry"  注文の申し込みフォーム（最初の設定）
           "shopify"  Shopify のカートへ渡す。shopifyDomain と、各 variants の shopify を入れる
           "link"     Stripe や BASE、STORES などのURLへ移る。url を入れる             */
  checkout: {
    mode: "inquiry",
    endpoint: "",                        // 申し込みを受け取るURL。空のあいだは送信しません
    shopifyDomain: "",                   // 例 "your-shop.myshopify.com"
    url: "",
    payments: [
      { id: "card", label: "クレジットカード", when: "注文確定メールの決済ページで、発送前にお支払い" },
      { id: "bank", label: "銀行振込（前払い）", when: "注文確定メールから7日以内にお振り込み。入金を確かめてから発送" },
    ],
  },

  /* ---------------------------------------------------------------- 送料
     free は、商品の合計がこの金額以上なら送料無料。days は発送から届くまでの日数 */
  shipping: {
    cutoff: "12:00",                     // この時刻までの注文は、当日から数える
    prepareDays: 2,                      // 発送までの営業日
    noshiDays: 1,                        // のしを掛けるときに足す営業日
    times: ["指定なし", "午前中", "14時〜16時", "16時〜18時", "18時〜20時", "19時〜21時"],
    zones: [
      { name: "四国", fee: 660, free: 8000, days: 1, prefs: ["徳島県", "香川県", "愛媛県", "高知県"] },
      { name: "近畿、中国", fee: 770, free: 8000, days: 1, prefs: ["滋賀県", "京都府", "大阪府", "兵庫県", "奈良県", "和歌山県", "鳥取県", "島根県", "岡山県", "広島県", "山口県"] },
      { name: "北陸、東海、九州", fee: 880, free: 8000, days: 2, prefs: ["富山県", "石川県", "福井県", "岐阜県", "静岡県", "愛知県", "三重県", "福岡県", "佐賀県", "長崎県", "熊本県", "大分県", "宮崎県", "鹿児島県"] },
      { name: "関東、甲信越", fee: 990, free: 8000, days: 2, prefs: ["茨城県", "栃木県", "群馬県", "埼玉県", "千葉県", "東京都", "神奈川県", "新潟県", "山梨県", "長野県"] },
      { name: "東北", fee: 1210, free: 8000, days: 2, prefs: ["青森県", "岩手県", "宮城県", "秋田県", "山形県", "福島県"] },
      { name: "北海道", fee: 1540, free: 12000, days: 3, prefs: ["北海道"] },
      { name: "沖縄", fee: 1760, free: 12000, days: 4, prefs: ["沖縄県"] },
    ],
  },

  /* ---------------------------------------------------------------- 分類 */
  categories: [
    { id: "ame", label: "飴" },
    { id: "set", label: "詰め合わせ" },
    { id: "cha", label: "お茶" },
    { id: "utsuwa", label: "器" },
  ],

  /* ---------------------------------------------------------------- 商品
     minutes  溶けきるまでの分。飴でない商品は書かない
     tax      8（食品）または 10
     options  選ぶ項目。1つでも2つでもよい
     variants options の組み合わせごとの価格。v は options と同じ順に書く
              stock: false で売り切れ。shopify には Shopify のバリエーションIDを入れる
     season   季節の品に出す言葉。書いた品が、トップの季節の棚に並ぶ             */
  products: [
    {
      id: "hakka", name: "薄荷", yomi: "はっか", cat: "ame", minutes: 5, tax: 8,
      color: "#B4DCD5", image: "hakka",
      note: "鼻に抜けて、すっと消えます。九つの中でいちばん短い飴です。",
      ingredients: "てんさい糖（北海道）、米水飴、薄荷油", life: "製造から180日",
      options: [{ name: "入れ物", values: ["小袋", "缶", "詰め替え"] }],
      variants: [
        { v: ["小袋"], sku: "HK-12", price: 680, spec: "12粒、54g", shopify: "" },
        { v: ["缶"], sku: "HK-24", price: 1580, spec: "24粒、108g", shopify: "" },
        { v: ["詰め替え"], sku: "HK-60", price: 2980, spec: "60粒、270g", shopify: "" },
      ],
    },
    {
      id: "ichigo", name: "苺", yomi: "いちご", cat: "ame", minutes: 6, tax: 8,
      color: "#D5202C", image: "ichigo",
      note: "煮詰めた果汁の酸味が先に来て、甘さは後から追いつきます。",
      ingredients: "てんさい糖（北海道）、米水飴、苺果汁（徳島）、レモン果汁", life: "製造から150日",
      options: [{ name: "入れ物", values: ["小袋", "缶", "詰め替え"] }],
      variants: [
        { v: ["小袋"], sku: "IC-12", price: 680, spec: "12粒、54g", shopify: "" },
        { v: ["缶"], sku: "IC-24", price: 1580, spec: "24粒、108g", shopify: "" },
        { v: ["詰め替え"], sku: "IC-60", price: 2980, spec: "60粒、270g", stock: false, shopify: "" },
      ],
    },
    {
      id: "shio", name: "塩", yomi: "しお", cat: "ame", minutes: 6, tax: 8,
      color: "#ECE8DD", image: "shio",
      note: "百回引いて空気を抱かせ、絹のように白くしました。角がほろりとほどけます。",
      ingredients: "てんさい糖（北海道）、米水飴、和三盆糖（徳島）、海塩（鳴門）", life: "製造から180日",
      options: [{ name: "入れ物", values: ["小袋", "缶", "詰め替え"] }],
      variants: [
        { v: ["小袋"], sku: "SO-12", price: 680, spec: "12粒、54g", shopify: "" },
        { v: ["缶"], sku: "SO-24", price: 1580, spec: "24粒、108g", shopify: "" },
        { v: ["詰め替え"], sku: "SO-60", price: 2980, spec: "60粒、270g", shopify: "" },
      ],
    },
    {
      id: "yuzu", name: "柚子", yomi: "ゆず", cat: "ame", minutes: 7, tax: 8, season: "3月末まで",
      color: "#E6CF3E", image: "yuzu",
      note: "11月に搾った果汁と、すりおろした皮。後味にほんの少し苦みが残ります。",
      ingredients: "てんさい糖（北海道）、米水飴、柚子果汁、柚子皮（徳島）", life: "製造から150日",
      options: [{ name: "入れ物", values: ["小袋", "缶", "詰め替え"] }],
      variants: [
        { v: ["小袋"], sku: "YZ-12", price: 680, spec: "12粒、54g", shopify: "" },
        { v: ["缶"], sku: "YZ-24", price: 1580, spec: "24粒、108g", shopify: "" },
        { v: ["詰め替え"], sku: "YZ-60", price: 2980, spec: "60粒、270g", shopify: "" },
      ],
    },
    {
      id: "shiso", name: "赤紫蘇", yomi: "あかじそ", cat: "ame", minutes: 7, tax: 8,
      color: "#A3126A", image: "shiso",
      note: "梅雨の終わりに摘んだ葉を煮出し、梅酢で色を起こします。甘酸っぱい飴です。",
      ingredients: "てんさい糖（北海道）、米水飴、赤紫蘇（徳島）、梅酢（和歌山）", life: "製造から150日",
      options: [{ name: "入れ物", values: ["小袋", "缶", "詰め替え"] }],
      variants: [
        { v: ["小袋"], sku: "SS-12", price: 680, spec: "12粒、54g", shopify: "" },
        { v: ["缶"], sku: "SS-24", price: 1580, spec: "24粒、108g", shopify: "" },
        { v: ["詰め替え"], sku: "SS-60", price: 2980, spec: "60粒、270g", shopify: "" },
      ],
    },
    {
      id: "matcha", name: "抹茶", yomi: "まっちゃ", cat: "ame", minutes: 7, tax: 8,
      color: "#5C7A1B", image: "matcha",
      note: "火を止めてから抹茶を練り込みます。最後の一分に、渋みが戻ってきます。",
      ingredients: "てんさい糖（北海道）、米水飴、抹茶（京都）", life: "製造から120日",
      options: [{ name: "入れ物", values: ["小袋", "缶", "詰め替え"] }],
      variants: [
        { v: ["小袋"], sku: "MC-12", price: 780, spec: "12粒、54g", shopify: "" },
        { v: ["缶"], sku: "MC-24", price: 1780, spec: "24粒、108g", shopify: "" },
        { v: ["詰め替え"], sku: "MC-60", price: 3480, spec: "60粒、270g", shopify: "" },
      ],
    },
    {
      id: "shoga", name: "生姜", yomi: "しょうが", cat: "ame", minutes: 8, tax: 8, season: "3月末まで",
      color: "#DB9C2C", image: "shoga",
      note: "皮ごと搾った汁を、煮詰まる手前で加えます。三分を過ぎたころから温まります。",
      ingredients: "てんさい糖（北海道）、米水飴、生姜搾り汁（高知）", life: "製造から180日",
      options: [{ name: "入れ物", values: ["小袋", "缶", "詰め替え"] }],
      variants: [
        { v: ["小袋"], sku: "SG-12", price: 680, spec: "12粒、54g", shopify: "" },
        { v: ["缶"], sku: "SG-24", price: 1580, spec: "24粒、108g", shopify: "" },
        { v: ["詰め替え"], sku: "SG-60", price: 2980, spec: "60粒、270g", shopify: "" },
      ],
    },
    {
      id: "kinkan", name: "金柑", yomi: "きんかん", cat: "ame", minutes: 8, tax: 8, season: "3月末まで",
      color: "#EE7410", image: "kinkan",
      note: "丸ごと煮た金柑を裏ごしして、皮の香りまで閉じ込めました。",
      ingredients: "てんさい糖（北海道）、米水飴、金柑（宮崎）", life: "製造から150日",
      options: [{ name: "入れ物", values: ["小袋", "缶", "詰め替え"] }],
      variants: [
        { v: ["小袋"], sku: "KK-12", price: 680, spec: "12粒、54g", shopify: "" },
        { v: ["缶"], sku: "KK-24", price: 1580, spec: "24粒、108g", shopify: "" },
        { v: ["詰め替え"], sku: "KK-60", price: 2980, spec: "60粒、270g", shopify: "" },
      ],
    },
    {
      id: "kokuto", name: "黒糖", yomi: "こくとう", cat: "ame", minutes: 9, tax: 8,
      color: "#5B270B", image: "kokuto",
      note: "いちばん長くいられる飴。ひと駅ぶんの考えごとに向いています。",
      ingredients: "黒糖（沖縄）、てんさい糖（北海道）、米水飴", life: "製造から180日",
      options: [{ name: "入れ物", values: ["小袋", "缶", "詰め替え"] }],
      variants: [
        { v: ["小袋"], sku: "KT-12", price: 680, spec: "12粒、54g", shopify: "" },
        { v: ["缶"], sku: "KT-24", price: 1580, spec: "24粒、108g", shopify: "" },
        { v: ["詰め替え"], sku: "KT-60", price: 2980, spec: "60粒、270g", shopify: "" },
      ],
    },
    {
      id: "kyushu", name: "九つの味見", yomi: "ここのつのあじみ", cat: "set", tax: 8,
      image: "kyushu",
      note: "九つの味が同じ数ずつ入っています。どれが好きか分からないときに。",
      ingredients: "それぞれの飴のページをご覧ください", life: "製造から120日",
      options: [{ name: "数", values: ["各1粒", "各3粒", "各6粒"] }],
      variants: [
        { v: ["各1粒"], sku: "KY-09", price: 580, spec: "9粒、40g", shopify: "" },
        { v: ["各3粒"], sku: "KY-27", price: 1680, spec: "27粒、121g", shopify: "" },
        { v: ["各6粒"], sku: "KY-54", price: 3180, spec: "54粒、243g", shopify: "" },
      ],
    },
    {
      id: "hojicha", name: "茎の焙じ茶", yomi: "くきのほうじちゃ", cat: "cha", tax: 8,
      image: "hojicha",
      note: "飴の甘さを流す、軽い焙じ茶。茎だけを炒っているので渋みが出にくいお茶です。",
      ingredients: "緑茶の茎（徳島）", life: "製造から270日",
      options: [
        { name: "焙煎", values: ["浅炒り", "深炒り"] },
        { name: "形", values: ["茶葉", "ティーバッグ", "粉"] },
      ],
      variants: [
        { v: ["浅炒り", "茶葉"], sku: "HJ-A80", price: 1080, spec: "80g", shopify: "" },
        { v: ["浅炒り", "ティーバッグ"], sku: "HJ-A12", price: 980, spec: "3g × 12包", shopify: "" },
        { v: ["浅炒り", "粉"], sku: "HJ-A40", price: 1180, spec: "40g", shopify: "" },
        { v: ["深炒り", "茶葉"], sku: "HJ-F80", price: 1080, spec: "80g", shopify: "" },
        { v: ["深炒り", "ティーバッグ"], sku: "HJ-F12", price: 980, spec: "3g × 12包", shopify: "" },
        { v: ["深炒り", "粉"], sku: "HJ-F40", price: 1180, spec: "40g", stock: false, shopify: "" },
      ],
    },
    {
      id: "kobin", name: "飴の小瓶", yomi: "あめのこびん", cat: "utsuwa", tax: 10,
      image: "kobin",
      note: "ひとつずつ吹いたガラスの瓶。ふたに段があり、湿気が入りにくい形です。飴は付きません。",
      ingredients: "ソーダガラス", life: "",
      options: [{ name: "大きさ", values: ["小", "大"] }],
      variants: [
        { v: ["小"], sku: "KB-S", price: 3850, spec: "高さ11cm、飴およそ20粒", shopify: "" },
        { v: ["大"], sku: "KB-L", price: 5280, spec: "高さ15cm、飴およそ50粒", shopify: "" },
      ],
    },
  ],

  /* ---------------------------------------------------------------- 詰め合わせの箱
     1マスに perCell 粒。中に入れられるのは cat が "ame" の商品です                */
  gift: {
    perCell: 6,
    gramPerPiece: 4.5,
    sizes: [
      { id: "6", cells: 6, cols: 3, label: "6マス", price: 2380, size: "18 × 12cm", shopify: "" },
      { id: "9", cells: 9, cols: 3, label: "9マス", price: 3480, size: "18 × 18cm", shopify: "" },
      { id: "12", cells: 12, cols: 4, label: "12マス", price: 4580, size: "24 × 18cm", shopify: "" },
    ],
    bag: { label: "手提げ袋", price: 55, tax: 10, shopify: "" },
    cardMax: 60,                         // 添え書きの文字数
    nameMax: 10,                         // 名入れの文字数
  },

  /* ---------------------------------------------------------------- のし
     paper: "noshi-cho" 紅白の蝶結び / "noshi-kiri" 紅白の結び切り / "noshi-kuro" 黒白の結び切り */
  noshi: [
    {
      id: "shussan", label: "出産の内祝い", paper: "noshi-cho", knot: "紅白の蝶結び",
      titles: ["内祝", "出産内祝", "御礼"], sample: "陽菜",
      why: "蝶結びはほどいて結び直せるので、何度あってもうれしいお祝いに使います。",
      nameHint: "赤ちゃんの名前を入れます。",
    },
    {
      id: "kekkon", label: "結婚の内祝い", paper: "noshi-kiri", knot: "紅白の結び切り",
      titles: ["内祝", "結婚内祝", "寿"], sample: "三好",
      why: "結び切りはほどけない結び方です。一度きりであってほしいお祝いに使います。",
      nameHint: "新しい姓、またはお二人の名前を入れます。",
    },
    {
      id: "kaiki", label: "快気の内祝い", paper: "noshi-kiri", knot: "紅白の結び切り",
      titles: ["快気祝", "快気内祝", "御見舞御礼"], sample: "大西",
      why: "病気やけがを繰り返さないように、ほどけない結び切りを使います。",
      nameHint: "快復したご本人の姓を入れます。",
    },
    {
      id: "nenga", label: "お年賀、寒中見舞い", paper: "noshi-cho", knot: "紅白の蝶結び",
      titles: ["御年賀", "寒中御見舞"], sample: "吉成",
      why: "松の内（関東は1月7日、関西は15日ごろ）を過ぎたら、寒中御見舞に替えます。",
      nameHint: "贈る方の姓、または会社名を入れます。",
    },
    {
      id: "seibo", label: "お歳暮、お中元", paper: "noshi-cho", knot: "紅白の蝶結び",
      titles: ["御歳暮", "御中元", "御礼"], sample: "吉成",
      why: "毎年くり返すごあいさつなので、結び直せる蝶結びを使います。",
      nameHint: "贈る方の姓、または会社名を入れます。",
    },
    {
      id: "aisatsu", label: "引っ越し、ごあいさつ", paper: "noshi-cho", knot: "紅白の蝶結び",
      titles: ["御挨拶", "粗品"], sample: "大西",
      why: "手渡しすることが多いので、表書きが見える外のしが向いています。",
      nameHint: "新しく住む方の姓を入れます。",
    },
    {
      id: "koden", label: "香典返し", paper: "noshi-kuro", knot: "黒白の結び切り",
      titles: ["志", "満中陰志", "偲び草"], sample: "三好",
      why: "右上の飾りがない掛け紙を使います。関西では、黄白の水引と満中陰志を使う地域もあります。",
      nameHint: "喪家の姓を入れます。",
    },
  ],
};
