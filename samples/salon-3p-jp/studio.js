/* =========================================================
   北むき  サロン・スタジオ 3ページキット
   店の設定は、このファイルだけで替えられます。
   金額はすべて税込、時間はすべて分で書きます。
   ========================================================= */
const STUDIO = {
  // ---------- 店 ----------
  shop: {
    name: "北むき",
    kind: "美容室",
    tel: "042-000-0168",
    zip: "000-0000",
    address: "東京都葉桜市北台2丁目9-4",
    station: "葉桜台駅 北口から徒歩7分",
    lat: 35.68, lon: 139.45,        // 日の入りの計算に使います（おおよそで大丈夫です）
  },

  // ---------- 営業日 ----------
  // 日 月 火 水 木 金 土 の順。休みの曜日は null
  hours: [["10:00", "18:00"], null, ["10:00", "20:00"], ["10:00", "20:00"], ["10:00", "20:00"], ["10:00", "20:00"], ["10:00", "18:00"]],
  holidayHours: ["10:00", "18:00"], // 祝日の営業時間
  holidayOnClosedDay: "open",       // 定休日が祝日のとき。"open" = 営業して次の平日を休む / "closed" = そのまま休む
  closedNth: [[3, 2]],              // 毎月の休み。[3, 2] = 第3火曜（0が日曜）
  closedYearly: ["12-30", "12-31", "01-01", "01-02", "01-03"], // 毎年の休み（月-日）
  closedDates: ["2027-02-10"],      // その年だけの休み
  openDates: [],                    // 臨時の営業

  // ---------- メニュー ----------
  // どの組み合わせにも一度だけ加わる時間。quick のメニューだけのときは加わりません
  before: { name: "お話", minutes: 10 },
  after: { name: "仕上げ", minutes: 15 },

  // カテゴリは、上から順に施術します。one: true は「一つだけ選べる」
  // 項目の long: true は、髪の長さの追加がかかるもの。check: true は、昼の光で色を確かめるもの
  categories: [
    {
      id: "cut", name: "カット", one: true,
      items: [
        { id: "cut", name: "カット", short: "カット", minutes: 30, price: 6600, note: "シャンプーつき。伸びたときの形まで考えて切ります。" },
        { id: "junior", name: "中学生までのカット", short: "カット", minutes: 25, price: 4400, note: "シャンプーつき。保護者の方は、そばの長椅子でお待ちいただけます。" },
        { id: "bang", name: "前髪だけ", short: "前髪", minutes: 15, price: 1100, note: "乾いたまま整えます。", quick: true },
      ],
    },
    {
      id: "color", name: "カラー", one: true,
      items: [
        { id: "root", name: "根元カラー", short: "根元カラー", minutes: 50, price: 6600, note: "伸びた2cmまで。前回の色に合わせます。", long: true, check: true },
        { id: "full", name: "全体カラー", short: "全体カラー", minutes: 70, price: 8800, note: "色を替えたいとき、はじめて染めるときに。", long: true, check: true },
        { id: "blend", name: "白髪ぼかしハイライト", short: "ハイライト", minutes: 100, price: 16500, note: "細い筋を入れて、伸びた境目を目立ちにくくします。", long: true, check: true },
      ],
    },
    {
      id: "spa", name: "ヘッドスパ", one: true,
      items: [
        { id: "spa30", name: "ヘッドスパ 30分", short: "ヘッドスパ", minutes: 30, price: 4400, note: "首と耳の後ろを中心に。" },
        { id: "spa60", name: "ヘッドスパ 60分", short: "ヘッドスパ", minutes: 60, price: 8250, note: "頭全体をゆっくり。途中で眠っても大丈夫です。" },
      ],
    },
    {
      id: "care", name: "ケア", one: false,
      items: [
        { id: "treat", name: "トリートメント", short: "トリートメント", minutes: 20, price: 3300, note: "髪の状態を見て、薬剤を混ぜます。", long: true },
        { id: "scalp", name: "炭酸シャンプー", short: "炭酸", minutes: 10, price: 1650, note: "整髪料が残りやすい方に。" },
        { id: "brow", name: "眉カット", short: "眉", minutes: 10, price: 1100, note: "髪の色に合わせて、形を整えます。", quick: true },
      ],
    },
  ],

  // 髪の長さの追加。使わないときは [] にすると、選ぶ欄ごと消えます
  lengthLabel: "髪の長さ",
  lengths: [
    { id: "short", name: "肩まで", price: 0, minutes: 0 },
    { id: "medium", name: "胸の上まで", price: 550, minutes: 5 },
    { id: "long", name: "それより長い", price: 1100, minutes: 15 },
  ],
  lengthNote: "カラーとトリートメントにだけ、追加があります。",

  // TOP に並べる組み合わせの例
  featured: [
    { name: "カットと根元カラー", items: ["cut", "root"], img: "color", note: "先に切ってから染めます。落とす髪に色をのせません。" },
    { name: "カットとトリートメント", items: ["cut", "treat"], img: "tools", note: "半年ぶりの方は、まずこの二つを。毛先の様子を見て決めます。" },
    { name: "ヘッドスパ 60分だけ", items: ["spa60"], img: "basin", note: "切らずに、頭だけ休めに来る方もいます。髪は乾かしてお帰しします。" },
  ],

  taxRate: 10,                      // 消費税（%）

  // ---------- スタッフ ----------
  // days は担当する曜日（0が日曜）。does は担当するカテゴリの id。holiday は祝日の営業に出るか
  staff: [
    { id: "makino", name: "槙野 透", kana: "まきの とおる", role: "店主", fee: 1100, days: [2, 3, 5, 6], holiday: true, does: ["cut", "color", "spa", "care"], good: "短い髪、白髪ぼかし", text: "切る前に、ふだんの乾かし方を聞きます。家で同じ形になるところまでが、カットです。", img: "staff-makino" },
    { id: "sakuma", name: "佐久間 澪", kana: "さくま みお", role: "美容師", fee: 550, days: [0, 4], holiday: false, does: ["cut", "color", "spa", "care"], good: "肩から下の長さ、暗めの色", text: "写真を三枚見せてください。似合う理由と、むずかしい理由の両方をお話しします。", img: "staff-sakuma" },
    { id: "shiina", name: "椎名 節子", kana: "しいな せつこ", role: "ヘッドスパ担当の美容師", fee: 550, days: [0, 6], holiday: true, does: ["spa", "care"], good: "ヘッドスパ、髪と頭皮のケア", text: "手の力は、弱いところから始めます。強くしてほしいときは、指を一本立ててください。", img: "staff-shiina" },
  ],

  // TOP の毛束の写真に付ける色の名前（左から）
  tones: ["黒", "深い茶", "栗", "灰みの茶", "赤銅", "オリーブ", "砂", "銀"],

  // ---------- 予約 ----------
  booking: {
    // "demo" = 送信しない（はじめの状態） / "inquiry" = endpoint へ送る / "link" = 外の予約サイトへ移る
    mode: "demo",
    endpoint: "",                   // フォーム受信サービスや、自分のサーバーのURL
    // 予約サイトやLINEのURLを入れると、予約フォームの上にボタンが出ます。空なら出ません
    links: [
      { name: "ホットペッパービューティーで予約する", url: "" },
      { name: "STORES 予約で予約する", url: "" },
      { name: "LINEで相談する", url: "" },
    ],
    weeks: 4,                       // 暦に出す週の数
    step: 30,                       // 開始時刻の間隔
    // すでに埋まっている時間。例: { "2027-01-15": ["11:00-13:00", "16:00-17:30"] }
    booked: {},
    sampleBooked: true,             // 見本用の「埋まっている時間」を出す。公開するときは false に
  },
  cancel: { freeDays: 1, until: "19:00", dayRate: 50, noShowRate: 100 }, // 前日19:00まで無料、当日50%、連絡なし100%
  fixDays: 10,                      // お直しを無料で受ける日数
};
