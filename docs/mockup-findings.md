# Mockup findings

Checked 2026-12-14 against `docs/mockup.html` (prd round 6) with headless Chromium through Playwright, JavaScript disabled, at 1280 and 390 pixels wide. All 25 `section[id]` blocks render and are reached from the opening list at both widths. No request leaves the page with script off or on. Nothing lays out wider than 390 on the phone. No script errors. There is no role switch; every section is visible without script. Screenshots: `.pod/screenshots/prd/<id>-<width>.png`.

## Design checks

- Cards or tiles with no job: not found. Genre tiles are the choice; the player card holds play, remix, copy and delete; takeaway and lyrics cards hold the content.
- Oversized headings: not found. One page title per screen; section headings one step down.
- Decorative gradients: not found. Flat Clarity surfaces only.
- One layout on every screen: not found. Centred form, two-column song page (one column at 390), single progress card, dialogs over a dimmed page.
- At 390, main action beyond thumb reach: resolved. "Make my song" is pinned to the bottom of the phone screen; in a real 390 by 844 viewport it sits 772 to 832 pixels down, on screen without scrolling. (An element capture draws it over the Metal and Rock tiles, which is how such captures show a sticky bar.)
- At 390, squeezed desktop navigation: resolved. The wordmark no longer wraps beside "Make your own".

## Findings

None open. The unclosed textarea tags found on prd round 5 (lines 223 and 600) are closed in round 6, and the ten sections they hid render again.
