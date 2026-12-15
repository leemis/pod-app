# STR-7: Copy link
Requirements: REQ-8, REQ-9, REQ-12
Visible: yes
Product: yes
Files: app/s/[code]/page.tsx, components/copy-link.tsx, components/toast.tsx, lib/shared/messages.ts, tests/e2e/*, tests/unit/*
## What
The song page has **Copy link**. Pressing it copies the song's full link (the address the page is served at) and shows the toast "Link copied" ([just made, link copied](../docs/mockup.html#maker-song)).
If the browser blocks copying, the link is shown selected in a read-only field with "Copy this link to share your song." ([copying blocked](../docs/mockup.html#maker-copy-blocked)).
## Out of scope
**Remix in Another Genre** (STR-10). Share sheets or other share targets (not in the PRD).
## Test matrix
| Case | Kind (works / fails properly / edge) | Expected |
| --- | --- | --- |
| Press **Copy link** with clipboard permission | works | clipboard holds `https://<host>/s/<code>`; toast "Link copied" |
| Clipboard write rejected | fails properly | field shows the full link, selected, with "Copy this link to share your song." |
| Clipboard API missing | fails properly | same fallback field |
| Press **Copy link** twice | edge | one toast at a time; link still correct |
| On a phone width (390), by keyboard | edge | button reachable, 44 px; field not cut off |
## Notes
- No setting holds the web address; the link comes from the request's host (spec, Settings).
