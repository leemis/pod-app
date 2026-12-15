# STR-15: Every screen at phone and desktop width, by keyboard, with AA contrast
Requirements: REQ-12
Visible: yes
Product: yes
Files: app/app.css, components/*.tsx, tests/e2e/*
## What
A final pass over every screen in [the mockup](../docs/mockup.html#top), in light and dark mode: the make page in each state, the progress screens, the song page, the remix, delete and copy-blocked states, and the not-found page. Each works at 390 and 1280 pixels with nothing cut off, every action works by keyboard and touch with targets at least 44 pixels, and text contrast meets WCAG 2.2 AA. Gaps found are fixed in layout CSS and markup.
## Out of scope
New features or screens. Changing `docs/design/` files (rule 30). Browsers other than Chromium in automated tests (spec).
## Test matrix
| Case | Kind (works / fails properly / edge) | Expected |
| --- | --- | --- |
| Every page at 390 and 1280 | works | no horizontal scroll; no clipped text or buttons |
| Full JRN-1 and JRN-4 by keyboard only | works | every step reachable and operable; visible focus |
| Automated accessibility scan (for example axe) on each page | fails properly | any contrast or name violation fails the test |
| Every button, tile and link | edge | hit area at least 44 × 44 px |
| Dark mode from the device setting | edge | contrast still AA; no `data-theme` on `<html>` |
| 100,000-character notes and a long file name at 390 | edge | text box scrolls; file name wraps or truncates without hiding **Remove** |
## Notes
- Each earlier story already tests its own screens against REQ-12; this story checks them together and closes gaps.
- Adding an accessibility test library is a dev dependency only.
