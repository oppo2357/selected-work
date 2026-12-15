# Pressroom Rental

[日本語の操作デモで料金設定を試す](https://oppo2357.github.io/selected-work/pressroom/demo/) · Browser simulation, no installation needed.

A WordPress plugin for a fictional print studio. Visitors can see what they owe at check-in and how much they will have spent after the deposit comes back.

![Two hours of studio time at $18 per hour plus a $25 refundable deposit](desktop.png)

[Source and setup](pressroom-rental/) · [Installation ZIP](pressroom-rental.zip) · [Test record](tests.json)

## What changes when the studio changes its rates?

The administrator can edit four fields without touching the page. For example, switch to three to five hours at $12.35 per hour and a $7.50 deposit. Five hours now costs $61.75, with $69.25 due at check-in. Reversing the hour limits leaves the previous settings intact.

![The same page after changing the rates and choosing five hours](revised.png)

## How it works

The built-in Shortcode block holds `[pressroom_rental]`. PHP calculates each estimate in cents. Native radio buttons and CSS let visitors change the duration with a keyboard or touchscreen, even with JavaScript disabled. The estimate does not take bookings or collect payments.

## Local verification

The installation archive was tested on WordPress 7.2 with PHP 8.3.37 and SQLite. The [test record](tests.json) includes the archive digest, test environment and individual checks. This is an independent demonstration.

The [cross-browser checks](browser-checks.json) tested the rendered component in isolation in Chromium, Firefox and WebKit. Full WordPress checks ran in Chromium.

On short screens the floating search button in Ipsum can cover part of the note at some scroll positions. Scrolling reveals it. Check theme overlays before deploying.

[Settings screen](admin.png) · [Mobile layout at 320 pixels](width-320.png)
