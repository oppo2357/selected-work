/* strings.js: every word shown on screen or on paper, in both languages. */
(function (root) {
  'use strict';
  root.HikaeStrings = {
    ja: {
      appTitle: 'Hikae 見積書・請求書・納品書',
      types: { quote: '見積書', invoice: '請求書', delivery: '納品書' },
      typeSwitch: '書類の種類', langSwitch: '言語', edit: '入力', preview: 'プレビュー', panes: '表示の切り替え',
      library: '書類とテンプレート', print: '印刷・PDF保存', skip: '入力欄へ移動',
      saved: '保存済み', sample: '見本を表示中', saveFailed: '保存できません',
      checkOk: '記載もれなし', checkN: '確認 {n}件', checkTitle: '送る前の確認', checkEmpty: '宛名、日付、税率、番号に漏れは見つかりませんでした。',
      accent: '色', accents: { ink: 'インクブラック', slate: 'ディープスレート', forest: 'フォレスト' },
      paper: '用紙', view: '表示倍率', fitWidth: '幅に合わせる', fitPage: '全体',

      secDoc: '書類', secClient: '宛先', secItems: '明細', secTax: '税と値引き', secPay: '振込先', secNotes: '備考', secSeller: '自社',
      number: { quote: '見積番号', invoice: '請求番号', delivery: '納品番号' },
      ref: { quote: '関連番号', invoice: '見積番号・注文番号', delivery: '注文番号' },
      subject: '件名', issued: '発行日', era: '日付の表記', eras: { ce: '西暦', wareki: '和暦' },
      due: { quote: '有効期限', invoice: '支払期限' },
      dueTerms: { eonm: '翌月末', eonm2: '翌々月末', d14: '発行から14日', d30: '発行から30日', custom: '日付を指定' },
      dueDate: '期限の日付',
      from: { quote: '作業の開始日', invoice: '取引年月日', delivery: '納品日' }, to: '終了日（期間の場合）',
      clientName: '会社名・氏名', honorific: '敬称', honorifics: { '御中': '御中', '様': '様', '': 'なし' }, person: '部署・担当者', address: '住所',
      desc: '品名', descPh: '品名（改行すると補足になります）', qty: '数量', unit: '単位', price: '単価', tax: '税率', amount: '金額', wh: '源泉徴収の対象',
      rates: { '10': '10%', '8': '8% 軽減', '1': '1% 軽減', exempt: '非課税', out: '対象外' },
      up: '上へ移動', down: '下へ移動', dup: '複製', del: '削除', addItem: '明細を追加', noItems: '明細はまだありません。追加すると合計が計算されます。',
      priceBasis: '単価の入力', excl: '税抜', incl: '税込', showPrices: '納品書に金額を載せる',
      discount: '値引き', discounts: { none: 'なし', pct: '割合（%）', amt: '金額（円）' }, discountValue: '値引きの値',
      rounding: '1円未満', roundings: { floor: '切り捨て', round: '四捨五入', ceil: '切り上げ' },
      withholding: '源泉徴収税額を差し引く',
      withholdingHelp: '原稿料、デザイン料などの報酬に使う標準の計算です。税抜100万円まで10.21%、超えた部分は20.42%。',
      bank: '振込先', notes: '備考',
      sellerName: '会社名・屋号・氏名', sellerPerson: '担当者', tel: '電話番号', email: 'メールアドレス',
      registered: '適格請求書発行事業者として登録している', regNo: '登録番号', regBad: 'T と13桁の数字で入力してください（いま{n}桁）',
      logo: 'ロゴ', seal: '角印', seals: { auto: '自社名から作る', image: '画像を使う', none: '付けない' }, choose: '画像を選ぶ', clear: '画像を外す',
      numBad: '数字で入力してください',

      libNew: '新しく作る', libBlank: '白紙', libCopy: 'いまの書類を写して作る', libOther: '英語の請求書',
      libSaved: '保存した書類', libSearch: '宛先、番号、件名で探す', libEmpty: '入力を始めると、書類がここに自動で保存されます。', libNone: '「{q}」に合う書類はありません。', libClear: '検索をやめる',
      libExport: 'すべてJSONに書き出す', libImport: 'JSONを読み込む', libExportOne: 'JSONに書き出す', close: '閉じる', noClient: '宛先未入力', current: '編集中',
      deleted: '「{x}」を削除しました', rowDeleted: '明細を1行削除しました', undo: '元に戻す', imported: '{n}件の書類を読み込みました', exported: '{n}件の書類を書き出しました',
      importBad: '読み込めませんでした。Hikaeから書き出したJSONファイルを選んでください。', imgBad: '読み込めませんでした。PNG、JPEG、WebPの画像を選んでください。',
      storeBad: 'このブラウザに保存できません。閉じる前にJSONへ書き出してください。', copied: '写しを作りました：{x}', langKept: '日本語の書類は、日本語に戻すと続きから編集できます。',
      total: { quote: '見積金額', invoice: '請求金額', delivery: '合計' },

      checks: {
        number: '書類の番号がありません', dupe: '同じ番号の書類が保存されています', client: '宛名がありません', seller: '自社名がありません',
        sampleSeller: '自社の情報が見本のままです', items: '明細がありません', desc: '品名のない明細があります', zero: '数量か単価が0の明細があります', num: '数字として読めない明細があります',
        regEmpty: '登録番号がありません', regBad: '登録番号の桁数が合っていません', date: '取引年月日がありません', delivered: '納品日がありません', due: '支払期限がありません',
        dueEarly: '期限が発行日より前になっています', range: '終了日が開始日より前になっています', bank: '振込先がありません', over: '値引きが小計を超えています',
        one: '1%は2027年4月1日から2029年3月31日までの取引に使います', eight: '2027年4月からの食品は1%です。8%は定期購読の新聞と経過措置の対象だけに使います'
      },

      doc: {
        no: { quote: '見積番号', invoice: '請求番号', delivery: '納品番号' }, ref: { quote: '関連番号', invoice: '参照番号', delivery: '注文番号' }, issued: '発行日',
        lead: { quote: '下記のとおりお見積り申し上げます。', invoice: '下記のとおりご請求申し上げます。', delivery: '下記のとおり納品いたしました。' },
        total: { quote: 'お見積金額', invoice: 'ご請求金額', delivery: '合計金額' }, inclTax: '（税込）', afterWh: '（税込、源泉徴収後）',
        due: { quote: '有効期限', invoice: 'お支払期限' }, period: { quote: '作業予定', invoice: '取引年月日', delivery: '納品日' }, subject: '件名', reg: '登録番号', tel: '電話',
        th: { desc: '品名', qty: '数量', unit: '単位', price: '単価', tax: '税率', amount: '金額' },
        subtotal: '小計', discount: '値引き', tax: '消費税', taxIncl: '内消費税', grand: '合計（税込）', wh: '源泉徴収税額', payable: { quote: '差引金額', invoice: '差引ご請求額', delivery: '差引金額' },
        rate: '税率', base: '対象額（税抜）', baseIncl: '対象額（税込）', taxAmt: '消費税額',
        rates: { '10': '10%対象', '8': '8%対象', '1': '1%対象', exempt: '非課税', out: '対象外' }, short: { '10': '10%', '8': '8%', '1': '1%', exempt: '非課税', out: '対象外' },
        reduced: '＊は軽減税率の対象品目', bank: 'お振込先', notes: '備考', cont: '（続き）', empty: '明細を追加すると、ここに並びます'
      }
    },

    en: {
      appTitle: 'Hikae: quotes, invoices and receipts',
      types: { quote: 'Quote', invoice: 'Invoice', receipt: 'Receipt' },
      typeSwitch: 'Document type', langSwitch: 'Language', edit: 'Edit', preview: 'Preview', panes: 'Switch view',
      library: 'Documents and templates', print: 'Print or save PDF', skip: 'Skip to the form',
      saved: 'Saved', sample: 'Showing a sample', saveFailed: 'Not saved',
      checkOk: 'Ready to send', checkN: '{n} to check', checkTitle: 'Before you send', checkEmpty: 'Names, dates, tax and numbers are all filled in.',
      accent: 'Colour', accents: { ink: 'Ink Black', slate: 'Deep Slate', forest: 'Forest' },
      paper: 'Paper', view: 'Zoom', fitWidth: 'Fit width', fitPage: 'Whole page',

      secDoc: 'Document', secClient: 'Customer', secItems: 'Line items', secTax: 'Currency, tax and discount', secPay: 'Payment details', secNotes: 'Notes', secSeller: 'Your business',
      number: { quote: 'Quote number', invoice: 'Invoice number', receipt: 'Receipt number' },
      ref: { quote: 'Reference', invoice: 'PO or reference', receipt: 'Invoice number' },
      subject: 'Subject', issued: 'Issue date',
      due: { quote: 'Valid for', invoice: 'Payment terms' },
      dueTerms: { receipt: 'Due on receipt', net14: 'Net 14', net30: 'Net 30', d14: '14 days', d30: '30 days', custom: 'Choose a date' },
      dueDate: 'Date',
      from: { quote: 'Work starts', invoice: 'Work or supply date', receipt: 'Work or supply date' }, to: 'End date (for a period)',
      clientName: 'Customer name', person: 'Contact', address: 'Address', clientTaxId: 'Customer VAT number',
      desc: 'Description', descPh: 'Description (a new line becomes a note)', qty: 'Qty', unit: 'Unit', price: 'Unit price', tax: 'Tax', amount: 'Amount',
      rates: { std: 'Taxed', none: 'No tax' },
      up: 'Move up', down: 'Move down', dup: 'Duplicate', del: 'Delete', addItem: 'Add line item', noItems: 'No line items yet. Add one and the totals follow.',
      currency: 'Currency', currencies: { USD: 'USD $', EUR: 'EUR €', GBP: 'GBP £', JPY: 'JPY ¥' }, taxName: 'Tax name', taxRate: 'Tax rate (%)',
      reverseCharge: 'Reverse charge: the customer accounts for VAT',
      discount: 'Discount', discounts: { none: 'None', pct: 'Percent', amt: 'Fixed amount' }, discountValue: 'Discount value',
      paid: 'Already paid', received: 'Amount received', paidOn: 'Payment date', paidBy: 'Payment method',
      bank: 'Bank, IBAN and SWIFT, or wire details', notes: 'Notes',
      sellerName: 'Business name', sellerPerson: 'Contact', tel: 'Phone', email: 'Email', sellerTaxId: 'Tax or VAT number',
      logo: 'Logo', choose: 'Choose image', clear: 'Remove image', numBad: 'Enter a number',

      libNew: 'Start new', libBlank: 'Blank document', libCopy: 'Copy the open document as', libOther: 'Japanese invoice',
      libSaved: 'Saved documents', libSearch: 'Search by customer, number or subject', libEmpty: 'Start typing and your document is saved here automatically.', libNone: 'Nothing matches “{q}”.', libClear: 'Clear search',
      libExport: 'Export all as JSON', libImport: 'Import JSON', libExportOne: 'Export as JSON', close: 'Close', noClient: 'No customer yet', current: 'Open now',
      deleted: 'Deleted {x}', rowDeleted: 'Deleted one line item', undo: 'Undo', imported: 'Imported {n} documents', exported: 'Exported {n} documents',
      importBad: 'That file could not be read. Choose a JSON file exported from Hikae.', imgBad: 'That image could not be read. Choose a PNG, JPEG or WebP file.',
      storeBad: 'This browser is not letting Hikae save. Export to JSON before you close the page.', copied: 'Copied as {x}', langKept: 'Your English document is kept. Switch back to carry on with it.',
      total: { quote: 'Quote total', invoice: 'Balance due', receipt: 'Received' },

      checks: {
        number: 'Add a document number', dupe: 'Another saved document has this number', client: 'Add the customer’s name', seller: 'Add your business name',
        sampleSeller: 'Your business details are still the sample', items: 'Add at least one line item', desc: 'A line item has no description', zero: 'A line item has a zero quantity or price', num: 'A line item has a value that is not a number',
        due: 'Choose when payment is due', dueEarly: 'The due date is before the issue date', range: 'The end date is before the start date', bank: 'Add your payment details', over: 'The discount is larger than the subtotal',
        taxId: 'You are charging tax without a VAT or GST number', reverse: 'Reverse charge needs both VAT numbers', taxName: 'Name the tax you are charging', paidOver: 'The amount paid is larger than the total'
      },

      doc: {
        no: 'Number', ref: { quote: 'Reference', invoice: 'Reference', receipt: 'Invoice' }, issued: 'Issued', due: { quote: 'Valid until', invoice: 'Due' }, period: 'Supplied', from: 'From', to: { quote: 'Prepared for', invoice: 'Bill to', receipt: 'Received from' }, subject: 'For',
        th: { desc: 'Description', qty: 'Qty', price: 'Unit price', tax: 'Tax', amount: 'Amount' },
        line: { quote: 'valid until {d}', invoice: 'due {d}', receipt: 'paid {d}', onReceipt: 'due on receipt', settled: 'paid in full' },
        subtotal: 'Subtotal', discount: 'Discount', total: 'Total', paid: { invoice: 'Paid', receipt: 'Amount received' }, balance: 'Balance due', on: 'on', taxNo: 'VAT / Tax no.', custTaxNo: 'VAT no.',
        noTax: 'No tax', reverse: 'Reverse charge: the customer is liable to account for VAT.', bank: { quote: 'Payment details', invoice: 'How to pay', receipt: 'Payment details' }, method: 'Paid by', notes: 'Notes', cont: 'continued', empty: 'Line items appear here as you add them'
      }
    }
  };
})(typeof self !== 'undefined' ? self : this);
