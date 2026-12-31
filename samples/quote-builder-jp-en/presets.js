/*
  presets.js: templates and sample business details.
  Edit PRESETS to add your own templates. Everything named here is invented.

  issued / from / to / paidOn accept a fixed date ("2027-04-15")
  or a number of days counted from today (0, 14, -20).
*/
(function (root) {
  'use strict';

  /* Shown until the user types their own details. */
  var SELLER = {
    ja: {
      name: '合同会社つづり舎', person: '担当　三好', address: '〒000-0000\n東京都見本区紙町1-2-3', tel: '00-0000-0000',
      email: 'hello@example.com', regNo: 'T1234567890123', registered: true, seal: 'auto', sealImage: '', logo: ''
    },
    en: {
      name: 'Tidewrack Studio LLC', person: '', address: '12 Sample Wharf\nPortland, ME 00000', tel: '',
      email: 'accounts@example.com', regNo: '', registered: true, seal: 'none', sealImage: '', logo: ''
    }
  };

  var BANK = {
    ja: '見本銀行　紙町支店（000）\n普通　0000000\nゴウドウガイシャツヅリシャ',
    en: 'Sample Bank, Portland\nRouting 000000000\nAccount 000000000\nSWIFT SAMPUS00'
  };

  var PRESETS = [
    /* ---------- 日本語 ---------- */
    {
      id: 'ja-web', lang: 'ja', name: 'Webサイト制作', about: '10%、源泉徴収あり', type: 'invoice',
      doc: {
        subject: 'コーポレートサイト制作一式', issued: 0, dueTerm: 'eonm', from: -32, to: -1, withholding: true,
        client: { name: '株式会社みなも製菓', honorific: '様', person: '広報部　相沢', address: '〒000-0000\n神奈川県見本市水辺4-5', taxId: '' },
        items: [
          { desc: '設計と構成案\n要件の整理、画面構成 8画面', qty: '1', unit: '式', price: '120000', tax: '10', wh: false },
          { desc: 'トップページ デザイン', qty: '1', unit: '点', price: '150000', tax: '10', wh: true },
          { desc: '下層ページ デザイン', qty: '7', unit: '点', price: '35000', tax: '10', wh: true },
          { desc: 'コーディング\nスマートフォン表示を含む', qty: '8', unit: '画面', price: '28000', tax: '10', wh: false },
          { desc: 'お問い合わせフォーム設置', qty: '1', unit: '式', price: '45000', tax: '10', wh: false }
        ],
        notes: '振込手数料は貴社にてご負担ください。\n源泉徴収はデザイン料を対象に計算しています。'
      }
    },
    {
      id: 'ja-retainer', lang: 'ja', name: '月額の保守と運用', about: '10%、毎月の定額', type: 'invoice',
      doc: {
        subject: 'サイト保守・更新業務', issued: 0, dueTerm: 'eonm', from: -30, to: 0,
        client: { name: '有限会社木綿橋不動産', honorific: '御中', person: '', address: '〒000-0000\n京都府見本市木綿橋2-8', taxId: '' },
        items: [
          { desc: '月額保守\n監視、バックアップ、ソフトウェア更新', qty: '1', unit: 'か月', price: '50000', tax: '10' },
          { desc: '更新作業\n契約時間を超えた分', qty: '3.5', unit: '時間', price: '6500', tax: '10' },
          { desc: 'ドメイン更新料（立替）', qty: '1', unit: '件', price: '2640', tax: 'out' }
        ],
        notes: '立替分は領収書の写しを添付しています。'
      }
    },
    {
      id: 'ja-mixed', lang: 'ja', name: '食品と備品の注文', about: '8%と10%が混在、値引きあり', type: 'delivery',
      doc: {
        subject: '贈答用菓子と包装資材', issued: 0, from: 0,
        client: { name: '株式会社汐見百貨店', honorific: '様', person: '食品部　黒田', address: '〒000-0000\n兵庫県見本市汐見町9-1', taxId: '' },
        items: [
          { desc: '焼き菓子詰め合わせ 12個入', qty: '40', unit: '箱', price: '2180', tax: '8' },
          { desc: '煎茶 80g', qty: '60', unit: '袋', price: '940', tax: '8' },
          { desc: '贈答用の紙袋 中', qty: '100', unit: '枚', price: '48', tax: '10' },
          { desc: '配送料', qty: '1', unit: '式', price: '1800', tax: '10' }
        ],
        discountType: 'pct', discountValue: '3', notes: '食品は直射日光を避けて保管してください。'
      }
    },
    {
      id: 'ja-food1', lang: 'ja', name: '2027年4月の食品請求', about: '1%、8%、10%が1枚に', type: 'invoice',
      doc: {
        subject: '2027年4月分（3月16日から4月15日まで）', issued: '2027-04-15', dueTerm: 'eonm', from: '2027-03-16', to: '2027-04-15',
        client: { name: '株式会社汐見百貨店', honorific: '様', person: '食品部　黒田', address: '〒000-0000\n兵庫県見本市汐見町9-1', taxId: '' },
        items: [
          { desc: '3/17　豚肩ロース', qty: '18', unit: 'kg', price: '1680', tax: '8' },
          { desc: '3/24　本醸造しょうゆ 1L', qty: '24', unit: '本', price: '620', tax: '8' },
          { desc: '4/2　真鯛', qty: '12', unit: '尾', price: '1950', tax: '1' },
          { desc: '4/9　新じゃが', qty: '30', unit: 'kg', price: '310', tax: '1' },
          { desc: '4/9　保冷箱', qty: '10', unit: '個', price: '780', tax: '10' }
        ],
        notes: '3月31日までの食品は8%、4月1日からの食品は1%で計算しています。'
      }
    },
    {
      id: 'ja-writing', lang: 'ja', name: '取材と原稿', about: '源泉徴収のある見積', type: 'quote',
      doc: {
        subject: '社内報 特集記事の取材と執筆', issued: 0, dueTerm: 'd30', withholding: true,
        client: { name: '株式会社朝凪工業', honorific: '様', person: '総務部　辻', address: '〒000-0000\n広島県見本市朝凪7-3', taxId: '' },
        items: [
          { desc: '取材\n半日、工場見学を含む', qty: '1', unit: '回', price: '40000', tax: '10', wh: true },
          { desc: '原稿執筆', qty: '6', unit: 'ページ', price: '18000', tax: '10', wh: true },
          { desc: '写真撮影', qty: '1', unit: '式', price: '35000', tax: '10', wh: true }
        ],
        notes: '修正は2回まで含みます。交通費は実費を別途ご請求します。'
      }
    },

    /* ---------- English ---------- */
    {
      id: 'en-web', lang: 'en', name: 'Web design project', about: 'Fixed scope with a deposit', type: 'invoice',
      doc: {
        subject: 'Website redesign', issued: 0, dueTerm: 'net30', currency: 'USD', taxName: 'Sales tax', taxRate: '', ref: 'PO-1182',
        client: { name: 'Copperline Bakery', honorific: '', person: 'Attn. Robin Hale', address: '480 Example Avenue\nBurlington, VT 00000', taxId: '' },
        items: [
          { desc: 'Discovery and site map\nTwo workshops, eight templates', qty: '1', unit: '', price: '1200', tax: 'std' },
          { desc: 'Visual design', qty: '8', unit: 'pages', price: '340', tax: 'std' },
          { desc: 'Front-end build\nResponsive, tested in three browsers', qty: '32', unit: 'hours', price: '95', tax: 'std' },
          { desc: 'Order form and email set-up', qty: '1', unit: '', price: '640', tax: 'std' }
        ],
        paid: '2000', notes: 'Thank you. The deposit paid on signing has been taken off the balance.'
      }
    },
    {
      id: 'en-retainer', lang: 'en', name: 'Monthly retainer', about: 'UK, VAT at 20%', type: 'invoice',
      doc: {
        subject: 'Care plan and updates', issued: 0, dueTerm: 'net14', from: -30, to: 0, currency: 'GBP', taxName: 'VAT', taxRate: '20',
        sampleSeller: { name: 'Tidewrack Studio Ltd', address: '12 Sample Wharf\nBristol BS0 0AA', regNo: 'GB 000 0000 00' },
        bank: 'Sample Bank\nSort code 00-00-00\nAccount 00000000\nIBAN GB00 SAMP 0000 0000 0000 00',
        client: { name: 'Fenwright Joinery Ltd', honorific: '', person: '', address: '7 Example Yard\nLeeds LS0 0AA', taxId: '' },
        items: [
          { desc: 'Monthly care plan\nMonitoring, backups and software updates', qty: '1', unit: 'month', price: '480', tax: 'std' },
          { desc: 'Content updates beyond plan hours', qty: '3.5', unit: 'hours', price: '65', tax: 'std' }
        ],
        notes: 'Unused hours do not carry over to the next month.'
      }
    },
    {
      id: 'en-order', lang: 'en', name: 'Mixed product order', about: 'Taxed and untaxed lines, 5% off', type: 'quote',
      doc: {
        subject: 'Opening order', issued: 0, dueTerm: 'd30', currency: 'USD', taxName: 'Sales tax', taxRate: '8.875', discountType: 'pct', discountValue: '5',
        client: { name: 'Osier & Rook Provisions', honorific: '', person: '', address: '215 Example Street\nBrooklyn, NY 00000', taxId: '' },
        items: [
          { desc: 'Stoneware mug, slate', qty: '48', unit: '', price: '14.50', tax: 'std' },
          { desc: 'Linen tea towel', qty: '60', unit: '', price: '9.25', tax: 'std' },
          { desc: 'Whole bean coffee, 12 oz\nGrocery item, no sales tax', qty: '36', unit: 'bags', price: '11.80', tax: 'none' },
          { desc: 'Freight', qty: '1', unit: '', price: '85', tax: 'none' }
        ],
        notes: 'Lead time is three weeks from approval.'
      }
    },
    {
      id: 'en-reverse', lang: 'en', name: 'EU client, reverse charge', about: 'EUR, customer accounts for VAT', type: 'receipt',
      doc: {
        subject: 'Interface audit', issued: 0, currency: 'EUR', taxName: 'VAT', taxRate: '', reverseCharge: true, paidOn: 0, paidBy: 'Bank transfer',
        sampleSeller: { name: 'Tidewrack Studio', address: 'Sample Quay 12\nDublin D00 0000', regNo: 'IE 0000000X' },
        client: { name: 'Lindenhof Verlag GmbH', honorific: '', person: '', address: 'Beispielstraße 14\n00000 Berlin', taxId: 'DE 000000000' },
        items: [
          { desc: 'Interface audit\nWritten report and a one-hour review', qty: '1', unit: '', price: '1850', tax: 'std' },
          { desc: 'Prototype revisions', qty: '6', unit: 'hours', price: '92.50', tax: 'std' }
        ],
        notes: ''
      }
    }
  ];

  var api = { SELLER: SELLER, BANK: BANK, PRESETS: PRESETS };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.HikaePresets = api;
})(typeof self !== 'undefined' ? self : this);
