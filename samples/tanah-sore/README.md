# Tanah Sore · 多言語の陶器店

陶器のサイズを選んでから、店に注文内容を伝えるまでの画面を設計・実装しました。架空の店舗を使ったコンペ提出作です。商品写真は生成画像です。

![食卓の写真から器を選べるインドネシア語のストア](desktop-light.jpg)

## 値段を見比べてから選ぶ

マグカップの価格は容量によって変わります。サイズを切り替えるたびに前の値段を覚えておく必要がないよう、選択肢にそれぞれの価格を添えました。

![250、350、450 ml の価格と使用例を並べた商品詳細](desktop-product.jpg)

## 店に伝える前に、注文内容を確かめる

350 ml のマグカップが2点、器が1点で小計は Rp 475.000。送料はお店と相談するため、小計と区別しました。WhatsApp を開く前に、実際に渡す文面を確認できます。

| 商品一覧 | 韓国語・ダークモード | 英語・注文プレビュー |
| --- | --- | --- |
| ![商品一覧](mobile-light.jpg) | ![韓国語表示](mobile-dark.jpg) | ![注文プレビュー](mobile-order.jpg) |

## Implementation notes

A storefront prototype for a fictional ceramics shop. No live merchant, payment processing or customer data. The product images are generated illustrations.

- One editable catalogue supplies 12 products, 26 size options and three languages. A local validation tool checks the catalogue and refreshes static search metadata.
- The browser builds a WhatsApp draft from the chosen sizes and quantities. The shopper reviews the subtotal before sharing. The demo has no fixed recipient.
- Tested at 320, 390 and 1440 CSS pixels in Chromium, Firefox and WebKit. The order checks decoded the draft locally without sending messages.

![English desktop layout in dark mode](desktop-dark.jpg)
