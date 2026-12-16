# Pressroom Rental

[日本語の操作デモで料金設定を試す](https://oppo2357.github.io/selected-work/pressroom/demo/) · Browser simulation, no installation needed.

A WordPress plugin for a fictional print studio. Visitors can see what they owe at check-in and how much they will have spent after the deposit comes back.

![Two hours of studio time at $18 per hour plus a $25 refundable deposit](desktop.png)

[Source and setup](pressroom-rental/) · [Installation ZIP](pressroom-rental.zip) · [Test record](tests.json)

## What changes when the studio changes its rates?

The administrator can edit four fields without touching the page. Reversing the hour limits leaves the previous settings intact.

### Try a rate change in the [Japanese demo](https://oppo2357.github.io/selected-work/pressroom/demo/#admin)

1. Under **管理者の料金設定** (rate settings), select **3〜5時間の料金例**. This loads an hourly rate of $12.35 and a refundable deposit of $7.50.
2. Scroll up and select **5時間** (five hours). Check-in costs **$69.25**. After the refund, the visitor pays **$61.75**.
3. Select **入力エラーを試す** (try an invalid change). This attempts to set a five-hour minimum and a three-hour maximum. The warning explains why the update failed. The fields revert to 3 and 5, and the visitor’s five-hour quote stays at **$69.25** before the refund.
4. Change **1時間の料金** (hourly rate) to `10.00` and press **見積もりに反映する** (apply). The estimate returns to three hours, so expect **$37.50** at check-in and **$30.00** after the refund.
5. Select **初期値に戻す** to restore the original two-hour example. The demo runs locally in your browser. **管理画面の例** opens a screenshot of the actual WordPress settings.

![The same page after changing the rates and choosing five hours](revised.png)

## How it works

The built-in Shortcode block holds `[pressroom_rental]`. PHP calculates each estimate in cents. Native radio buttons and CSS let visitors change the duration with a keyboard or touchscreen, even with JavaScript disabled. The estimate does not take bookings or collect payments.

## Local verification

The installation archive was tested on WordPress 7.2 with PHP 8.3.37 and SQLite. The [test record](tests.json) includes the archive digest, test environment and individual checks. This is an independent demonstration.

The [cross-browser checks](browser-checks.json) tested the rendered component in isolation in Chromium, Firefox and WebKit. Full WordPress checks ran in Chromium.

On short screens the floating search button in Ipsum can cover part of the note at some scroll positions. Scrolling reveals it. Check theme overlays before deploying.

[Settings screen](admin.png) · [Mobile layout at 320 pixels](width-320.png)
