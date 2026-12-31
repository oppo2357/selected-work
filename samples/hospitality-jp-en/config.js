/* =========================================================
   宿の情報はすべてこのファイルで変えられます。
   文章は { ja: "日本語", en: "English" } の組で書きます。

   Everything about the property lives in this file.
   Every text is a pair: { ja: "...", en: "..." }.
   ========================================================= */
window.SITE = {

  /* 問い合わせの送り先。空なら送信せず、文面のコピーだけを出します。
     Where inquiries are POSTed as JSON. Leave empty to preview and copy only. */
  inquiry: { endpoint: "" },

  /* 料金 / Pricing（円・税サービス料込み / JPY, tax and service included）
     計算はすべて円で行い、ドルは合計を換算して出します。
     Everything is calculated in yen; US dollars are converted from the yen total. */
  pricing: {
    usdRate: 150,                          // 1 USD = 150 JPY
    includedGuests: 2,                     // 室料に含む人数 / guests covered by the room rate
    extraGuest: 12000,                     // 追加1名1泊 / per extra guest per night
    peakWeekdays: [6],                     // 割増の曜日 0=日 … 6=土 / 0=Sun … 6=Sat
    peakSurcharge: 9000,                   // 1室1泊 / per room per night
    longStay: { nights: 3, percent: 10 }   // 3泊以上は室料10%引き / 10% off the room from 3 nights
  },

  /* 予約できる期間 / Booking window */
  booking: {
    earliestDays: 2,                       // 今日から何日後から / first bookable day from today
    latestDays: 240,
    maxNights: 6,
    closedWeekdays: [3],                   // 宿泊を休む曜日 / nights the inn is closed (3 = Wed)
    closedDates: []                        // 例 / e.g. ["2027-05-10", "2027-05-11"]
  },

  /* 潮の目安。使わない宿は enabled を false に。
     Tide guide. Set enabled to false for a property without one. */
  tide: {
    enabled: true,
    mean: 1.9, m2: 0.95, s2: 0.4,          // 平均水位と振れ幅(m) / mean level and amplitudes in metres
    pathOpensBelow: 1.42,                  // この水位を下回ると道が出る / path is dry below this level
    highWaterAtSpring: "2000-01-08T02:50:00Z",
    /* 渡れるのは、潮が引いていて、日の出から日の入りまでの間だけ。緯度と経度から毎日計算します。
       Guests may cross only at low tide between sunrise and sunset, worked out daily from this position. */
    latitude: 34.4, longitude: 133.8
  },

  /* 客室 / Rooms
     plan の数字はメートル。area: true の面を足した値が、画面の広さになります。
     Plan units are metres. The floor area shown is the sum of the shapes marked area: true. */
  planCanvas: { w: 14.8, h: 9 },
  rooms: [
    {
      id: "ami", mark: { ja: "網", en: "Ami" }, reading: { ja: "あみ", en: "" },
      was: { ja: "網小屋の二階", en: "The net loft" },
      rate: 45000, capacity: 2,
      text: {
        ja: "漁の網を干していた小屋の二階です。横に長い窓の下に腰かけがあり、船の出入りが見えます。天井は低く、梁に手が届きます。",
        en: "Upstairs in the shed where nets were hung to dry. A window seat runs the length of the room, level with the harbour. The ceiling is low enough to touch the beams."
      },
      specs: {
        bed: { ja: "ダブル1台（幅160cm）", en: "One queen bed (160 cm)" },
        bath: { ja: "手焼きタイルの湯船", en: "Bath in hand-fired tile" },
        view: { ja: "船着き場と海", en: "Harbour and open sea" }
      },
      photos: [
        { src: "ami-room", label: { ja: "部屋", en: "Room" }, alt: { ja: "低い天井の部屋。横長の窓の下に腰かけがあり、船着き場が見える", en: "Low-ceilinged room with a long window seat looking over the harbour" } },
        { src: "ami-bath", label: { ja: "湯", en: "Bath" }, alt: { ja: "青灰色のタイルの湯船と、海の見える窓", en: "Grey-blue tiled bath below a window onto the sea" } }
      ],
      plan: {
        x: 3.15, y: 2.5, facing: { ja: "海", en: "Sea" },
        shapes: [
          { t: "room", x: 0, y: 0, w: 5.9, h: 4, area: true, label: { ja: "寝間", en: "Bedroom" }, lx: 1.7, ly: 1.7 },
          { t: "room", x: 5.9, y: 0, w: 2.6, h: 1.4, area: true, label: { ja: "洗面", en: "Washroom" } },
          { t: "room", x: 5.9, y: 1.4, w: 2.6, h: 2.6, area: true, label: { ja: "湯", en: "Bath" }, lx: 1.3, ly: 0.7 },
          { t: "item", x: 0.05, y: 3.4, w: 5.8, h: 0.55 },
          { t: "item", x: 3.55, y: 0.35, w: 2.1, h: 1.7 },
          { t: "water", x: 6.2, y: 2.75, w: 2, h: 1.05 }
        ],
        windows: [[0.2, 4, 5.7, 4], [6.2, 4, 8.2, 4]]
      }
    },
    {
      id: "kura", mark: { ja: "倉", en: "Kura" }, reading: { ja: "くら", en: "" },
      was: { ja: "蜜柑倉", en: "The citrus store" },
      rate: 63000, capacity: 3,
      text: {
        ja: "昭和六年に建った蜜柑の倉です。実を寝かせた木の棚が、壁一面に当時のまま残っています。檜の湯船からは蜜柑畑が見えます。",
        en: "Built in 1931 to store the winter crop. The slatted racks where fruit was laid to sweeten still cover one whole wall. The cypress bath looks into the grove."
      },
      specs: {
        bed: { ja: "ダブル1台（幅180cm）、布団1組", en: "One king bed (180 cm), one futon" },
        bath: { ja: "檜の湯船", en: "Cypress bath" },
        view: { ja: "蜜柑畑", en: "Citrus grove" }
      },
      photos: [
        { src: "kura-room", label: { ja: "部屋", en: "Room" }, alt: { ja: "木の小屋組の下、壁一面に古い蜜柑棚が残る部屋", en: "Bed under open roof trusses beside a wall of old citrus racks" } },
        { src: "kura-bath", label: { ja: "湯", en: "Bath" }, alt: { ja: "夏蜜柑を浮かべた檜の湯船と、蜜柑畑の見える窓", en: "Cypress bath with floating citrus and a window onto the grove" } }
      ],
      plan: {
        x: 2.4, y: 2.1, facing: { ja: "蜜柑畑", en: "Citrus grove" },
        shapes: [
          { t: "room", x: 0, y: 0, w: 6.8, h: 4.8, area: true, label: { ja: "寝間", en: "Bedroom" }, lx: 4.4, ly: 2.7 },
          { t: "room", x: 6.8, y: 0, w: 3.2, h: 1.6, area: true, label: { ja: "洗面", en: "Washroom" } },
          { t: "room", x: 6.8, y: 1.6, w: 3.2, h: 3.2, area: true, label: { ja: "湯", en: "Bath" }, lx: 1.6, ly: 0.8 },
          { t: "item", x: 0.05, y: 0.05, w: 6.7, h: 0.5 },
          { t: "item", x: 0.3, y: 1.6, w: 2.1, h: 2.2 },
          { t: "water", x: 7.2, y: 3.25, w: 2.4, h: 1.25 }
        ],
        windows: [[0, 2.2, 0, 3.2], [7.2, 4.8, 9.6, 4.8]]
      }
    },
    {
      id: "kama", mark: { ja: "竈", en: "Kama" }, reading: { ja: "かま", en: "" },
      was: { ja: "塩炊き小屋", en: "The salt house" },
      rate: 78000, capacity: 3,
      text: {
        ja: "海水を炊いて塩をとっていた小屋です。火を守るための厚い土壁がそのまま残り、夜は波の音も届きません。囲炉裏を囲んで座れます。",
        en: "Seawater was boiled down to salt here. The thick clay walls that held the heat now keep out even the sound of the waves. Seating is sunk around the hearth."
      },
      specs: {
        bed: { ja: "ダブル1台（幅180cm）、寝椅子1台", en: "One king bed (180 cm), one daybed" },
        bath: { ja: "サウナ、御影石の水風呂、シャワー", en: "Sauna, granite plunge tub, shower" },
        view: { ja: "蜜柑畑", en: "Citrus grove" }
      },
      photos: [
        { src: "kama-room", label: { ja: "部屋", en: "Room" }, alt: { ja: "厚い土壁に囲まれ、床を掘り下げた囲炉裏の間", en: "Clay-walled room with seating sunk around a charcoal hearth" } },
        { src: "kama-bath", label: { ja: "湯", en: "Bath" }, alt: { ja: "二段のサウナと、御影石をくり抜いた水風呂", en: "Two-tier sauna beside a plunge tub cut from granite" } }
      ],
      plan: {
        x: 1.8, y: 1.9, facing: { ja: "蜜柑畑", en: "Citrus grove" },
        shapes: [
          { t: "room", x: 0, y: 0, w: 5.2, h: 5.2, area: true, label: { ja: "囲炉裏の間", en: "Hearth room" }, lx: 2.6, ly: 4.75 },
          { t: "room", x: 5.2, y: 0, w: 3.4, h: 5.2, area: true, label: { ja: "寝間", en: "Bedroom" }, lx: 1.7, ly: 3.7 },
          { t: "room", x: 8.6, y: 0, w: 2.6, h: 1.4, area: true, label: { ja: "洗面", en: "Washroom" } },
          { t: "room", x: 8.6, y: 1.4, w: 2.6, h: 1.8, area: true, label: { ja: "サウナ", en: "Sauna" } },
          { t: "room", x: 8.6, y: 3.2, w: 2.6, h: 2, area: true, label: { ja: "水風呂", en: "Plunge" }, lx: 1.3, ly: 0.4 },
          { t: "item", x: 0.2, y: 0.2, w: 2.6, h: 0.95 },
          { t: "item", x: 1.2, y: 1.55, w: 2.8, h: 2.5 },
          { t: "item", x: 2.05, y: 2.25, w: 1.1, h: 1.1 },
          { t: "item", x: 5.9, y: 0.4, w: 2, h: 2.2 },
          { t: "tub", x: 9.9, y: 4.45, r: 0.6 }
        ],
        windows: [[0, 2.2, 0, 3], [6.4, 5.2, 7.4, 5.2]]
      }
    },
    {
      id: "oki", mark: { ja: "沖", en: "Oki" }, reading: { ja: "おき", en: "" },
      was: { ja: "浜の離れ", en: "The shore house" },
      rate: 129000, capacity: 4,
      text: {
        ja: "石の道にいちばん近い一棟です。畳の部屋の角が海へ開き、縁側に出ると小島が正面にあります。露天の湯は縁側の床と同じ高さです。",
        en: "A house of its own, nearest the stone path. One corner of the tatami room slides open to the sea, with the islet straight ahead. The open-air bath is set level with the deck."
      },
      specs: {
        bed: { ja: "ダブル1台（幅180cm）、布団2組", en: "One king bed (180 cm), two futons" },
        bath: { ja: "露天の湯、内湯", en: "Open-air bath and indoor bath" },
        view: { ja: "小島と石の道", en: "The islet and the stone path" }
      },
      photos: [
        { src: "oki-room", label: { ja: "部屋", en: "Room" }, alt: { ja: "畳の部屋の角が開き、縁側の先に小島と石の道が見える", en: "Tatami room open at the corner to a deck, the islet and the stone path" } },
        { src: "oki-bath", label: { ja: "湯", en: "Bath" }, alt: { ja: "夕暮れの海に面した石の露天の湯", en: "Stone open-air bath facing the sea at dusk" } }
      ],
      plan: {
        x: 0.1, y: 0.2, facing: { ja: "海", en: "Sea" },
        shapes: [
          { t: "deck", x: 12, y: 0, w: 2.6, h: 8.6, deck: true, label: { ja: "露天の湯", en: "Open bath" }, lx: 1.3, ly: 4.3 },
          { t: "deck", x: 4.8, y: 7, w: 7.2, h: 1.6, deck: true, label: { ja: "縁側", en: "Deck" } },
          { t: "room", x: 0, y: 0, w: 4.8, h: 4.2, area: true, label: { ja: "次の間", en: "Sitting room" } },
          { t: "room", x: 0, y: 4.2, w: 2.4, h: 2.8, area: true, label: { ja: "洗面", en: "Washroom" } },
          { t: "room", x: 2.4, y: 4.2, w: 2.4, h: 2.8, area: true, label: { ja: "内湯", en: "Bath" }, lx: 1.2, ly: 0.75 },
          { t: "room", x: 4.8, y: 0, w: 7.2, h: 7, area: true, label: { ja: "寝間 畳", en: "Bedroom, tatami" }, lx: 4.6, ly: 4.6 },
          { t: "item", x: 5.1, y: 1.2, w: 2.2, h: 2.3 },
          { t: "water", x: 2.7, y: 5.6, w: 1.8, h: 1.1 },
          { t: "water", x: 12.5, y: 0.6, w: 1.6, h: 3.2 }
        ],
        windows: [[7.2, 7, 12, 7], [12, 2.6, 12, 7]]
      }
    }
  ],

  /* 夕食と朝食 / Dining */
  dinner: { price: 16500, label: { ja: "夕食", en: "Dinner" } },
  pairing: { price: 7500, label: { ja: "料理に合わせる酒", en: "Sake pairing" } },
  seasons: [
    {
      id: "winter", mark: { ja: "冬", en: "Winter" }, months: [12, 1, 2], monthsLabel: { ja: "十二月から二月", en: "December to February" },
      photo: "winter", alt: { ja: "寒鰤の炙りと大根おろし、夏蜜柑の皮", en: "Seared yellowtail with grated daikon and citrus peel" },
      menu: [
        { ja: "牡蠣の塩蒸し", en: "Oysters steamed over salt" },
        { ja: "蕪と白味噌の椀", en: "Turnip in white miso" },
        { ja: "平目の造り、芽葱", en: "Flounder sashimi, young leek" },
        { ja: "寒鰤の炙り、夏蜜柑の汁", en: "Seared winter yellowtail, natsumikan sauce", pictured: true },
        { ja: "蛸と大根のやわらか煮", en: "Octopus and daikon, slowly simmered" },
        { ja: "穴子飯", en: "Rice with conger eel" },
        { ja: "温かい蜜柑、酒粕の氷菓", en: "Warm mandarin, sake-lees ice cream" }
      ]
    },
    {
      id: "spring", mark: { ja: "春", en: "Spring" }, months: [3, 4, 5], monthsLabel: { ja: "三月から五月", en: "March to May" },
      photo: "spring", alt: { ja: "土鍋の鯛飯とえんどう豆", en: "Sea bream and green pea rice in a clay pot" },
      menu: [
        { ja: "若布と筍", en: "New wakame and bamboo shoot" },
        { ja: "蛤の潮汁", en: "Clear clam broth" },
        { ja: "細魚の造り、独活", en: "Halfbeak sashimi, udo stalk" },
        { ja: "めばるの塩焼き", en: "Salt-grilled rockfish" },
        { ja: "新玉葱の丸煮", en: "Whole new onion in dashi" },
        { ja: "鯛飯、えんどう豆", en: "Clay-pot sea bream rice, green peas", pictured: true },
        { ja: "夏蜜柑の寒天", en: "Natsumikan jelly in its shell" }
      ]
    },
    {
      id: "summer", mark: { ja: "夏", en: "Summer" }, months: [6, 7, 8], monthsLabel: { ja: "六月から八月", en: "June to August" },
      photo: "summer", alt: { ja: "蛸とトマトの冷やし鉢、大葉", en: "Chilled octopus and tomato with shiso" },
      menu: [
        { ja: "冷やし茄子、生姜", en: "Chilled aubergine, ginger" },
        { ja: "鱧と梅の椀", en: "Pike conger and plum broth" },
        { ja: "蛸とトマトの冷やし鉢", en: "Chilled octopus, tomato and shiso", pictured: true },
        { ja: "太刀魚の塩焼き", en: "Salt-grilled beltfish" },
        { ja: "南瓜と小海老の煮物", en: "Pumpkin simmered with small prawns" },
        { ja: "ちりめんじゃこ飯", en: "Rice with dried young sardines" },
        { ja: "檸檬の氷菓", en: "Lemon ice" }
      ]
    },
    {
      id: "autumn", mark: { ja: "秋", en: "Autumn" }, months: [9, 10, 11], monthsLabel: { ja: "九月から十一月", en: "September to November" },
      photo: "autumn", alt: { ja: "蜜柑の葉にのせた蒸しわたり蟹", en: "Steamed swimming crab on citrus leaves" },
      menu: [
        { ja: "無花果の胡麻だれ", en: "Figs in sesame" },
        { ja: "きのこの土瓶蒸し", en: "Mushroom broth from the pot" },
        { ja: "鰆の焼霜造り", en: "Flame-seared Spanish mackerel" },
        { ja: "わたり蟹の葉蒸し", en: "Swimming crab steamed on citrus leaves", pictured: true },
        { ja: "里芋と鴨の煮物", en: "Taro and duck" },
        { ja: "栗飯", en: "Chestnut rice" },
        { ja: "青蜜柑の氷菓", en: "Green mandarin sorbet" }
      ]
    }
  ],

  /* 湯と島 / Wellness and island
     per: "guest" は人数分、"group" は一組。months を書くと、その月だけ選べます。
     per "guest" multiplies by guests, "group" is a flat price. months limits availability. */
  activityGroups: [
    {
      id: "care", label: { ja: "湯と手当て", en: "Baths and treatments" },
      items: [
        { id: "oil", photo: "oil", per: "guest", price: 15000, minutes: 60,
          alt: { ja: "障子の光が入る手当ての部屋", en: "Treatment room lit through a paper screen" },
          label: { ja: "蜜柑の精油の手当て", en: "Citrus-oil massage" },
          text: { ja: "畑の夏蜜柑の皮からとった油で、肩から足までをゆっくりほぐします。", en: "Shoulders to feet, slowly, with oil pressed from the peel of our own fruit." } },
        { id: "salt", photo: "oil", per: "guest", price: 6600, minutes: 30,
          alt: { ja: "障子の光が入る手当ての部屋", en: "Treatment room lit through a paper screen" },
          label: { ja: "塩の足もみ", en: "Salt foot scrub" },
          text: { ja: "島の塩で足を洗い、温めた石で足裏を押します。船旅のあとに。", en: "Feet washed in island salt, then pressed with warm stones. Good after the boat." } }
      ]
    },
    {
      id: "island", label: { ja: "島の過ごし方", en: "On the island" },
      items: [
        { id: "walk", photo: "walk", per: "group", price: 0, minutes: 40, tide: true,
          alt: { ja: "潮の引いた朝、小島へまっすぐ続く石の道と下駄", en: "Stone path to the islet at low tide, a pair of geta on the first stone" },
          label: { ja: "小島への散歩", en: "Walk to the islet" },
          text: { ja: "潮が引いた時間に、宿の者と石の道を渡ります。下駄をお貸しします。", en: "We cross the stone path with you while the tide is out. Wooden geta are lent." } },
        { id: "boat", photo: "boat", per: "group", price: 19800, minutes: 50,
          alt: { ja: "夕方の静かな海に浮かぶ木の小舟とランタン", en: "Small wooden boat with a lantern on still water at evening" },
          label: { ja: "夕方の小舟", en: "Evening boat" },
          text: { ja: "日の沈むころ、島をひと回りします。一組だけで出します。", en: "Once around the island as the sun goes down. One party at a time." } },
        { id: "picking", photo: "grove", per: "guest", price: 4500, minutes: 90, months: [1, 2, 3, 4, 5],
          monthsNote: { ja: "一月から五月まで", en: "January to May" },
          alt: { ja: "石垣の段々畑に実る夏蜜柑と、摘んだ実の籠", en: "Natsumikan on a terraced slope and a basket of picked fruit" },
          label: { ja: "夏蜜柑を摘む", en: "Citrus picking" },
          text: { ja: "段々畑で実を摘み、その場で搾って飲みます。三キロまで持ち帰れます。", en: "Pick from the terraces and drink it pressed on the spot. Take home up to 3 kg." } }
      ]
    }
  ],

  /* 船の時刻 / Boats */
  boats: {
    toIsland: [ { car: "9:10", dep: "10:20", arr: "10:45" }, { car: "12:20", dep: "13:30", arr: "13:55" }, { car: "14:10", dep: "15:20", arr: "15:45" }, { car: "16:00", dep: "17:10", arr: "17:35" } ],
    fromIsland: [ { dep: "9:30", arr: "9:55" }, { dep: "11:00", arr: "11:25" }, { dep: "14:10", arr: "14:35" }, { dep: "16:00", arr: "16:25" } ]
  },

  /* 行き方。分で書くと、帯の長さと合計を計算します。
     Journey legs in minutes. Bar lengths and totals are calculated. */
  journey: {
    from: [
      { label: { ja: "東京駅", en: "Tokyo" }, train: 195 },
      { label: { ja: "博多駅", en: "Hakata" }, train: 105 },
      { label: { ja: "新大阪駅", en: "Shin-Osaka" }, train: 50 },
      { label: { ja: "広島駅", en: "Hiroshima" }, train: 40 }
    ],
    car: 55, boat: 25
  }
};
