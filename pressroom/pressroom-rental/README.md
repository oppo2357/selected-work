# Pressroom Rental

A WordPress shortcode for the fictional Birch Street Printshop. Visitors can compare studio time, a refundable deposit and the amount due at check-in. This independent demonstration uses USD and whole hours.

## Install and use

1. In WordPress, choose **Plugins → Add Plugin → Upload Plugin**, select `pressroom-rental.zip`, then install and activate it.
2. Under **Settings → Pressroom Rental**, enter the rental limits, hourly rate and deposit. Save your changes.
3. Insert a **Shortcode** block containing `[pressroom_rental]` on a page. Preview the page and choose a duration. Use a wide Group block for a split layout when the theme supports it.

The default two-hour example costs $36.00 for studio time at $18.00 per hour. A refundable $25.00 deposit brings the check-in amount to $61.00. After the refund, the cost is $36.00.

## Place booking and refund information nearby

In the WordPress editor, add a **Buttons** block directly after the Shortcode block. Link its button to the studio’s existing booking page. Use a neighboring **Paragraph** block for the studio’s approved refund policy or a link to that policy. If the studio has no booking page, omit the button. Editors can update these blocks separately. The estimate does not send a duration or amount to the booking page.

## Editing and limits

- Offer any continuous range of whole hours from 1 to 8. Set both limits to the same value for a fixed session. The initial choice is two hours or the closest offered duration.
- The hourly rate ranges from $0.01 to $9,999.99. The deposit ranges from $0.00 to $9,999.99. Enter zero to hide the deposit line. Invalid submissions preserve all previous settings.
- One schedule applies to every instance. Visitors can operate multiple instances independently using a pointer, touch or the keyboard. Tab to the selected duration and use the arrow keys to change it.
- Site administrators with `manage_options` can edit the schedule. After a change, clear any full-page cache that still shows old estimates.
- Deactivation preserves the settings. Deleting the plugin through WordPress removes its single option from the current site.

## Scope

The venue name and illustration are part of this example. There are no bookings, payment requests, contact forms, trackers or third-party assets. This shortcode does not check availability or add taxes, discounts or other fees.

WordPress 6.5+ and PHP 7.4+ are required. Standard themes should call `wp_head()` and `wp_footer()`. The plugin renders the choices and calculations in PHP using integer cents, native radios and scoped CSS. It requires no JavaScript. Without CSS the page shows the itemized estimates for every duration.

The plugin targets individual sites. Network-wide configuration and multisite cleanup are outside its scope.

Released under GPL-2.0-or-later. See the [license text](https://www.gnu.org/licenses/old-licenses/gpl-2.0.html).

