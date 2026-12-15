role: prd-check
story: product
provider: claude
model: claude-opus-5-5
effort: medium
sandbox: read
started: 2026-12-15T03:51:05Z
finished: 2026-12-15T03:52:51Z
exit: 0
tokens: input=18 cached=371900 cache_write=84837 output=10053
turns: 25
cost_usd: 0.95
verdict: changes
commits:
tests:
screenshots:
---
This is a full first check. There is no earlier prd-check report. I checked docs/prd.md (prd round 4), docs/mockup.html, docs/design/ (Clarity), docs/mockup-findings.md and the screenshots at 390 and 1280 against guides/prd.md.

- Every journey has requirements, and every criterion can be tested.
- The must-haves are answered and all seven founder answers are applied.
- No requirements contradict each other.
- The mockup covers every journey screen and named state for both roles, sends no email, loads nothing from another site and uses Clarity tokens only.
- One medium problem means the verdict is changes.

Findings:

1. REQ-12 AC2 / maker-song, teammate-song, teammate-remix-song: the seek bar (role="slider") is 6px tall, so it breaks the 44px touch-target rule. Severity: medium. Category: visual. Fix: give the seek control a hit area at least 44px tall.
2. REQ-4 AC3 (120 characters), REQ-5 AC3 (16 lines), REQ-6 AC1 (50–70 seconds), REQ-8 AC2 (8 characters): these are choices the founder didn't make, and they aren't listed under Assumptions. Severity: low. Category: prd. Fix: add them to Assumptions.
3. Must-haves, "dark mode follows the device": this has no source in Founder's words. It comes from the Clarity look. Severity: low. Category: prd. Fix: list it under Assumptions.
4. REQ-7 AC1 and REQ-13 AC2 / teammate-remix-making: the remix shows "Reading your notes" and "Finding the takeaways" even though a remix never uses the notes. Severity: low. Category: prd. Fix: state how those two stages behave for a remix.
5. REQ-7 AC4 / teammate-remix-failed: the PRD says a failed remix returns to the song page, but the mockup shows the message in the remix dialog. Severity: low. Category: prd. Fix: make the two say the same.
6. REQ-1 AC1 / maker-make-empty: the required hint is drawn only as a placeholder, which disappears when the user types. Severity: low. Category: visual. Fix: show it as visible hint text, or say in REQ-1 that it is a placeholder.
7. teammate-remix-picker, -failed, -limit at 390: the tiles that aren't picked have no edge on the white dialog. The "Current" chip has the same colour as the disabled tile behind it. Severity: low. Category: visual. Fix: give the tiles a token edge or surface inside dialogs.
8. maker-no-takeaways: the example notes are lorem ipsum, which breaks the realistic-content rule. Severity: low. Category: visual. Fix: use realistic notes that are too vague to give takeaways.
9. teammate-audio-failed: the takeaways and lyrics are replaced by a note, and "Make your own" is missing, so REQ-11 AC5 isn't shown. Severity: low. Category: visual. Fix: draw them.
10. Picked tile: the inline `box-shadow: inset 0 0 0 2px` is a shadow written in the mockup, not taken from docs/design/. Severity: low. Category: visual. Fix: use a token-based style.
11. mockup-findings already reports two low findings: the wordmark wraps at 390, and "Make my song" sits below the fold. I confirmed both.

No founder findings.

Rules I could not check: dark-mode contrast (no dark screenshots), live keyboard focus order and dialog focus trapping, the 8px gaps (checked from source only), and the "best in category" quality bar, which is a judgment call.
