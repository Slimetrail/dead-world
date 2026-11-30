# Dead World: M1-B r7 base test (box only, not the stack pick, grey placeholders)

**M1-B r7: box only, not the stack pick, grey placeholders.** A throwaway follow-up to r6 (/workspace/dead-world/m1b-r6/, copied at 2:44 PM ET, never edited; r5 not touched), carrying F1-F3 and the sums note from EVE-CHECK-M1B-r6.md (sha256 88b39956...9158). Nothing served, pushed or published; no port used; nobody messaged. Game Builder executor, Mon Nov 30 2026, 2:44-3:05 PM EST. The phone is **not checked**. **Game logic and settings are untouched**: the non-test changes are label strings (app.js, index.html, sim.js LABEL) and the app.js header comment only.

## r7 changes (EVE-CHECK-M1B-r6)
- **F1, APP-CLOCK-1 rewritten** (tests/run-tests.js + new tests/strip-js.js, a small lexer).
  - It strips comments and string/template/regex literals from the code, but keeps the literal texts.
  - It counts every `advance` mention: each code token `/\badvance\b/` (dot, bracket and `.bind` forms) and each string literal that contains `advance` (so the key in `ticker['advance']` counts).
  - It scans every .js file under src/ plus the inline scripts and on* handlers in index.html. It also fails if index.html loads a script src= it did not scan.
  - Allowed: exactly 2 mentions, the `Ticker.prototype.advance = function` definition in src/ticker.js and the one call `ticker.advance(baseMs())` inside `tickerFrame()` in src/app.js. baseMs must still be defined once as `base.tick * base.settings.tickRealMs`.
  - The r6 "do not write that call in a comment" warning is removed from app.js.
  - **Mutants** (tools/run-mutants.sh, each in its own /tmp/dw-r7-mut-* copy, removed afterwards; diffs and logs in mutants/). Each gives **Node 29/30, with only APP-CLOCK-1 failing**:
    - Eve's 4: bracketdecoy, aliasdecoy, stringdecoy, otherfile;
    - Eve's earlier 4: timeline, twocalls, bracket, alias;
    - 2 extra: keepgood-plus-bracket (the good call kept plus a bracket call) and inline-html (a call in an inline script in index.html).
- **F2.** The regex is now `/tyran|benevol|\bmeter\b/i`. **All 5 scenes run on all 8 screens** (new required check `allFiveScenesRan`), giving 82 shots per run.
- **F3.** Every page gets a hook, installed before its own scripts (CDP `Page.addScriptToEvaluateOnNewDocument`), that wraps `CanvasRenderingContext2D.prototype.fillText`/`strokeText` (and the OffscreenCanvas ones if present). It records every string drawn on any canvas, chunk caches included. `noTyrannyInBaseView` tests those strings, and the new check `canvasTextHookRecorded` proves the hook was installed and saw text in every scene.
  - Note: the hook is in the browser check, not in app.js, so the page's own code is unchanged.
- **Browser mutants** (screens 1x and 360x780@3):
  - s2f-short ("Tyrant " prefix, off the fit page so the line still fits): FAILS noTyrannyInBaseView only, on both screens.
  - s2b-meter (" meter 50%" on the dig scene): FAILS on both screens, including 360x780@3, which now runs the dig scene.
  - s2c-canvas (Eve's "command center TYRANNY 0" drawn on the canvas): FAILS on both screens.
  - s2g-stroke (strokeText "benevolence 3"): FAILS on both screens.
  - ctl-parameter (a "parameter " prefix): PASSES on both screens (33/0, 32/0), so `\bmeter\b` does not flag "parameter".
- **Sums.** Every file a test run writes now goes to **run-output/** (results.json, last-run.txt, chunk-numbers.json, ticker-test-day.json, browser-results.json, browser-last-run.txt, shots/; `DW_OUT` overrides). tools/make-sums.sh writes SHA256SUMS.txt last and excludes run-output/. A fresh `node tests/run-tests.js` after the sums were written leaves `sha256sum -c SHA256SUMS.txt` passing.
- Cosmetic: the r6 header line in browser-check.js no longer splits the r5 sentence.
- **Not checked:** a real phone; a real hidden tab; GPU/real-device resampling; the F1 mutants in the browser (Node catches them, they don't touch rendering); the browser mutants on the other 6 screens; shots by eye (none viewed this round; no OCR); canvas text drawn by means other than fillText/strokeText (for example text baked into an image), of which there is none in this prototype.

**M1-B r6: box only, not the stack pick, grey placeholders.** A throwaway follow-up to r5 (/workspace/dead-world/m1b-r5/, copied, never edited; r4 not touched), carrying S1 (required) and S2 (optional, done) from EVE-CHECK-M1B-r5.md (sha256 65806391...a8d5, verdict PASS). Nothing served, pushed or published; no port used. Built by a Grok Bot executor subagent for Game Builder, Mon Nov 30 2026, 2:07-2:23 PM EST (box clock). The phone is **not checked**.

## r6 changes (EVE-CHECK-M1B-r5)
- **S1 (required). Node check APP-CLOCK-1** in tests/run-tests.js. It reads src/app.js as text and asserts: (1) exactly one `ticker.advance(` call (regex allows spaces around the dot and paren); (2) its argument, read up to the matching paren, is exactly `baseMs()`. Two extra asserts beyond Eve's wording: (3) exactly one `.advance(` call of any receiver in app.js, so an alias such as `tk.advance(...)` fails; (4) `baseMs` is defined once, as `base.tick * base.settings.tickRealMs`, so a redefined baseMs fails. The check counts comments too (it is plain text matching), so a commented-out call also fails; the app.js header says not to write that call with its paren in a comment.
  - **Why:** the R1 browser self-test only stubs performance.now / Date.now and drives the frame timestamp. Eve's mutant `ticker.advance(document.timeline.currentTime)` passed every r5 test. A static guard closes that hole cheaply.
  - **Mutant s1a (Eve's timeline):** temp copy /tmp/dw-r6-mut-s1a-timeline. Node: **29/30, only APP-CLOCK-1 FAILS** (3/1, "argument must be exactly baseMs(), found document.timeline.currentTime"). The same mutant in the browser check on 1x and 3x: **PASS 31/31 on both**, which confirms the browser check alone does not catch it and APP-CLOCK-1 is what does.
  - **Mutant s1b (two calls):** a second `ticker.advance(baseMs());` line under the first. Node: **29/30, only APP-CLOCK-1 FAILS** (2/2: 2 ticker.advance( calls, 2 .advance( calls).
- **S2 (optional, done). noTyrannyInBaseView widened** in tests/browser-check.js: it now runs on every scene the screen ran (5 scenes on the 3 full screens 1x/3x/2.625x, 2 scenes on the other 5, which only ever ran start and wave), and on each scene tests the top bar text, the status line AND the ticker line text (`#tickerLine` textContent) with `/tyrann|benevol|meter/i`, plus no element whose id or class contains tyrann, benevol or meter. r5 tested only start and wave, only /tyrann/, and not the ticker line by itself.
  - **Mutant s2a ('Tyranny' in the ticker text, as asked):** showLine() prefixes every shown line with `Tyranny `. **FAILS on all 8 screens** (noTyrannyInBaseView; tickerAllLinesFit also fails because the longer lines no longer fit). Honest note: r5's narrower predicate, re-run on the same data, would also have failed here, because r5's top-bar text (`#top` innerText) already contains the ticker strip.
  - **Mutant s2b (shows what the widening adds):** ` meter 50%` is appended to the ticker line only on the dig scene. **FAILS on 1x, 3x and 2.625x** (the screens that run the dig scene; only noTyrannyInBaseView fails). r5's predicate, re-run on the same data, **passes** on all 8, so the widening (all scenes + /meter/) is what catches it. The 5 other screens pass because they do not run the dig scene.
- **Labels** say r6 (top bar, page title, menu text, canvas label, sim LABEL, browser-check label, Chrome profile prefix `dw-m1b-r6-profile-`). Nothing else changed in src/: sim.js, ticker.js, ticker-lines.js, chunks.js and test-sticker.js are as in r5 apart from the sim LABEL string. No setting value changed and nothing was tuned to pass a check.

## What was tried
- Counting only code (comments stripped) was considered and not used: a simple comment stripper can be fooled by `//` inside strings. Counting raw text is stricter (a stray mention fails, which is the safe direction). It did catch one real slip while building r6: the first draft of the r6 header comment quoted the call with its paren and would have made APP-CLOCK-1 fail; it was reworded.
- Running all 5 scenes on the 5 non-full screens was not done (it would add 15 shots and about a minute); the widened check runs on every scene each screen already runs.

## Why r6 beats r5
- r5 could not catch a ticker clock fed from a source its stub does not reach (document.timeline.currentTime proved it). r6 fails that mutant, a duplicate call, an alias call and a redefined baseMs, in Node in under a second.
- r5's tyranny check looked at 2 scenes and one word. r6 looks at every scene run, the ticker line itself and three words; mutant s2b is caught by r6 and missed by r5.

## Run (r6)
- `node tests/run-tests.js`: **30/30 PASS** (29 from r5 + APP-CLOCK-1 4/0), 31 s. Seed-1 hash 83364f69...79ea, unchanged. Output: tests/last-run.txt, tests/results.json.
- `DW_RAN_BY="Grok Bot executor (GB r6 build), user box" DW_RAN_AT_DATE="Mon Nov 30 2026" node tests/browser-check.js` (full, no DW_ONLY): **BROWSER CHECK PASS on all 8 screens** (1x 31/0, 3x 31/0, 2.625x 31/0, 2.75x 30/0, 412x915@2.625 30/0, 360x780@3 30/0, 320x640@2 30/0, 640x360@2 30/0), 0 temp profiles left, 3 min 26 s, 2:10:09-2:13:35 PM EST. Check counts are the same as r5 because S2 changed an existing check rather than adding one. All 67 shots are from this run. Output: tests/browser-results.json, tests/browser-last-run.txt.
- Mutant evidence: mutants/ (diffs, node and browser outputs and results). Temp copies are /tmp/dw-r6-mut-*.

## Not checked / open (r6)
- A real phone; a real hidden/background tab; GPU or real-device resampling.
- The R1 stub covers only performance.now/Date.now and the frame timestamp. APP-CLOCK-1 is a text check: it does not catch a real-time source hidden behind a different spelling it does not look for (for example `ticker['advance'](...)`, or a call made from another file).
- s1a was run in the browser on 1x and 3x only; s1b only in Node.
- Shots viewed by eye in r6: none.
- When the command center menu (where the tyranny meter will live) is built, the menu scene must be exempted from noTyrannyInBaseView, or its menu text kept out of the strings it checks.
- The command center menu and where the tyranny meter sits in it (not built). TICKER-VIEW-1 still OPEN with Jeremy.

# (r5 notes below) Dead World: M1-B r5 base test (box only, not the stack pick, grey placeholders)

**M1-B r5: box only, not the stack pick, grey placeholders.** A throwaway follow-up to r4 (/workspace/dead-world/m1b-r4/, copied, never edited), carrying the fixes from EVE-CHECK-M1B-r4.md (sha256 124b9218...8414). Nothing served, pushed or published; no port used. Built by the Game Builder executor subagent, Mon Nov 30 2026, 1:36-1:52 PM EST (box clock). The phone is **not checked**.

## r5 changes (EVE-CHECK-M1B-r4)
- **R1. P1 wiring test (browser).** The self-test (`?selftest=1`, `DWSelftest()`) now runs a fresh seed-5 base: a held line is up, a room breaks so a TK-09 line waits, the menu is opened with the real button, and the real `frame()` is called 1201 times with timestamps spanning 120 s. `performance.now` and `Date.now` are stubbed to follow the same frame clock during this test, so any real-time source handed to `ticker.advance` sees 120 s pass. Required check `p1WiringMenuFrames120sNoQueueChange`: the queue (ids, queuedAt, counts), the dropped-list length and the shown line are unchanged, and 0 ticks pass. **PASS on all 8 screens.** Mutant (Eve's b_realtime: app.js `ticker.advance(performance.now())`, temp copy /tmp/dw-r5-mut-r1, diff in tests/mutants/): **FAILS on all 8 screens** (only this check fails; the TK-09 line leaves the queue and is put up: queue `[TK-09]` -> `[]`, shown `HOLD` -> `TK-09`). Note: the stub is what lets a fake 120 s reach `performance.now`; without it, a real-time mutant in a test that lasts milliseconds would not see the time pass.
- **R2. Required render control `?stretch=1`.** Canvas CSS width and height = backing/dpr x 1.03, ResizeObserver off. Required check `controlStretchFails`: the sticker search (+-2 device px) finds no exact match. **Fails as required on all 8 screens, 1x included** (best-position bytes differing: 1x 1311, 3x 1335, 2.625x 1279, 2.75x 1279, 412x915@2.625 1223, 360x780@3 1267, 320x640@2 1267, 640x360@2 1135). Extra mutant (temp copy /tmp/dw-r5-mut-r2): the REAL page stretched the same way fails `stickerScreenshotExact` on all 8 screens (2283-2321 bytes), plus backingIsCssTimesDpr, canvasOnWholeDevicePx and backingMatchesObservedBox. As ruled by Eve: `?halfpx=1/2` stay report-only (still 0 bytes differ on all 8 screens); the whole-pixel-assert-fails-on-halfpx check and the r1-backing control (2540 bytes at every DPR above 1) stay as code guards.
- **R3. STATUS while a wave is live.** When a wave is live and nothing else is up, the strip shows `STATUS: wave in progress` (at wave start when nothing is up, and in `advance()` whenever the strip is empty during a wave). It still clears when the wave ends. Node **TICKER-10** (120/0, 20 seeds): ticker made after the wave began (like the screenshot scene), a second wave after the first left the strip empty, and every display step of a live wave has a line up. Mutant (r4 ticker.js, /tmp/dw-r5-mut-r3): TICKER-10 FAILS (81/39). Browser check `waveSceneStripNotBlank`: the wave scene shows the STATUS line on all 8 screens (r4 showed a blank strip).
- **Design carry-over (Jeremy 1:24 / 1:27 PM ET).** TYRANNY-3's meter belongs in the command center menu only. This prototype never had a tyranny meter in the base top bar and has no trial screen, so there was nothing to remove. Browser check `noTyrannyInBaseView` (start and wave scenes: top bar text, status line and no tyranny element) passes on all 8 screens. The command center room is drawn but **not tappable**, so the command center menu is **NOT BUILT YET**; the meter is not shown anywhere. The ticker strip, clock, status line and Dig/Room/Stairs/Test wave buttons are left as they are (OPEN with Jeremy).
- **Labels** say r5 (top bar, page title, menu text, canvas label, sim LABEL). The seed-1 result hash is unchanged (83364f69...79ea); LABEL is not part of the hash.
- **Run note.** browser-results.json and tests/browser-last-run.txt name who ran the browser check and when (`ranBy`, `ranAtDate`; env DW_RAN_BY / DW_RAN_AT_DATE). Shots left over from an earlier r4 run (`*-99-control-halfpx.png`, 13:11-13:14 PM) were removed from the r5 copy; every r5 shot is from the 1:39 PM run.

## r4 changes left out of the r4 list (EVE-CHECK-M1B-r4 section 4, all in r4 and kept in r5)
- (i) Openers (TK-01/TK-01b) are spared from the 60 s age drop in the queue too, not only from the cap.
- (ii) The P3 frame-timer reset also runs on `pageshow`, not only on `visibilitychange`.
- (iii) `DW_ONLY` env filter in tests/browser-check.js: runs a debug subset of the 8 screens. A full check must run without it (r5 results list `configsRun`).
- (iv) The whole-device-pixel tolerance was tightened from 0.02 to 0.001.
- (v) TICKER-5's age-rule assertion was rewritten to expect the bite (TK-20) line to stay.
- **Seed-1 hash and P4:** the seed-1 hash (83364f69...) is the same in r3, r4, r5 and the r3-dig-count mutant, because the seed-1 scenario never has two cells finishing in the same tick. It says nothing about P4. TICKER-7 (gap 0) is the evidence for P4.

## Run (r5)
- `node tests/run-tests.js`: **29/29 PASS** (28 from r4 + TICKER-10), about 30 s.
- `DW_RAN_BY="..." DW_RAN_AT_DATE="$(date)" node tests/browser-check.js`: **BROWSER CHECK PASS** on all 8 screens (1x 31/0, 3x 31/0, 2.625x 31/0, 2.75x 30/0, 412x915@2.625 30/0, 360x780@3 30/0, 320x640@2 30/0, 640x360@2 30/0), 0 temp profiles left, 3 min 28 s. Ran by the Game Builder executor subagent, 1:39:41-1:43:09 PM EST.
- Mutant evidence: tests/mutants/ (diffs, logs, results).

## Not checked / open (r5)
- A real phone; a real hidden/background tab; GPU or real-device resampling.
- R1 relies on stubbing performance.now/Date.now; a real-time source other than those two or the frame timestamp would not be caught.
- Shots viewed by eye: 2 (640x360@2 wave, 1x stretch control).
- The command center menu and where the tyranny meter sits in it (not built).

# (r4 notes below) Dead World: M1-B r4 base test (box only, not the stack pick, grey placeholders)

**M1-B r4: box only, not the stack pick, grey placeholders.** A throwaway follow-up to r3 (/workspace/dead-world/m1b-r3/, never edited), carrying the fixes from EVE-CHECK-M1B-r3.md (sha256 af901c2b...1500). Nothing served, pushed or published; no port used. Game Builder, Mon Nov 30 13:22 EST 2026 (box clock, ET). The phone is **not checked**.

## r4 changes (EVE-CHECK-M1B-r3)
- **P1.** The ticker runs on base-clock time only (event tick x tickRealMs). With the menu open or the tab hidden, nothing ages or drops. Bites (TK-20) are spared from the 60 s drop, like deaths. **TICKER-9** (60/0, 20 seeds): 120 s of real time with the menu open changes nothing; a control aged on real time does drop a line. TICKER-5 now also checks that the bite line stays. **Tested in Node.**
- **P2.** While a wave is live, TK-01, TK-01b, TK-02 and TK-03 are held. A cheerful line up at wave start is swapped for `STATUS: wave in progress`. Held TK-02/TK-03 drop after 60 s of base clock; the held opener is kept and shows after the wave. No TK-03 at a day change during a wave. **TICKER-8** (140/0, 20 seeds). **Tested in Node.**
- **P3.** The frame timer is reset when the tab becomes visible (and on pageshow). In-page test: a 60 s gap advances 0 ticks after the event, then the next 100 ms frame advances 1; the control without the event advances 10. **Tested in headless browser** (synthetic event). A real hidden phone tab is **not checked**.
- **P4.** TK-02 with the 2-minute gap set to 0 (TICKER-7). This test found a real bug: the two cells of one order finish in the SAME tick, so each reported `moreDigsOnLevel 0` and the order gave 2 lines (r3's test only passed because of the 2-minute gap). **Fixed in src/sim.js:** count sibling digs not yet finished. Now 1 line per order and 2 for two orders. The seed-1 result hash is unchanged (83364f69...). **Tested in Node.**
- **(a) halfpx control.** `?halfpx=1` sets canvas top = (topDev+0.5)/dpr, as Eve specified. Measured top x DPR is x.5 on all 8 screens. **However, the sticker still matched byte-exactly (0 differ) on all 8 screens**, because Chrome snaps a positioned element's paint offset to whole device pixels. That is the same effect seen with r2pos. A composited version (`?halfpx=2`, translateY(0.5/dpr px), will-change: transform) also matched (0 differ). So the screenshot part of the halfpx control does NOT fail in headless Chrome; it is reported, not required. What IS required on all 8 screens: the whole-pixel assertion (top x DPR whole within +-0.001) FAILS on the halfpx page and PASSES on the real page; the observed device-pixel box equals the backing; and the r1-backing control fails (2540 differ) at every DPR above 1. r2pos is report-only (matched at 2.625/2.75 landscape, 2523 differ in portrait 412x915). **This differs from Eve's spec, for Eve to rule.**
- **(c)** SETTINGS.md notes that the 1x canvas height follows the bars (1280x655 in a 1280x748 window).
- **(d)** The grey in-canvas label wraps by words to the canvas width: 1 row in landscape, 2 rows on portrait/narrow. A fit check runs on all 8 screens.
- **C20 (Jeremy, 1:10 PM ET):** clockGameMinPerRealSec now quotes his rule in full, in his exact words: t4378u "Have it on a min to hour cycle for a day" and t4379u "I real min is 1 game hour", meaning 1 real minute = 1 game hour. Label text only: the value is unchanged (1), and the sim hash, log and settings are identical over 20 seeds x 2 days.
- ticker-lines.js is unchanged (491493ad...).
- **Not tested:** a real phone; a real hidden/background tab (only the synthetic visibilitychange event); halfpx resampling on GPU or real-device Chrome.

**M1-B r3: box only, not the stack pick, grey placeholders.** A throwaway follow-up to r2 (/workspace/dead-world/m1b-r2/, never edited), carrying the fixes from EVE-CHECK-M1B-r2.md (sha256 952f9f5b...6918). Nothing is served, pushed or published, and no port is used. Written by Game Builder, Mon Nov 30 12:52:57 EST 2026 (box clock, ET). The phone is **not checked**.

## r3 changes (EVE-CHECK-M1B-r2)
- **Q1, NO-SMOOTH at any DPR.** The top bars are measured. The canvas top is the first whole device pixel below them (`ceil(topCss x dpr) / dpr`). The width and height are whole device pixels that fit the window, and the backing is matched to Chrome's `devicePixelContentBoxSize`. **Tested in headless browser** at DPR 1, 3, 2.625 and 2.75 (landscape) plus 4 narrow/portrait sizes:
  - the 37x23 test sticker's bytes match its PNG exactly, 0 of 3404 differ, read back both from the canvas and from a real screenshot, at all 8 sizes;
  - the failing control (`?r1backing=1`) differs by 2540 bytes at every DPR above 1;
  - the r2-placement control (`?r2pos=1`, canvas at 94 CSS px, not snapped) is reported but not required. In landscape at 2.625 and 2.75 it still matched (0 differ), because Chrome snapped the 246.75 / 258.5 px offset itself. In portrait 412x915 at 2.625 it failed (2523 differ).
- **Q2.** No morning line while a wave is live. An opener that is up when a wave starts is replaced by the neutral non-dialogue line `STATUS: wave in progress`. An opener due at the day change during a wave is held and shown after the wave ends. **TICKER-4** (120/0, 20 seeds). **Tested in Node**; the browser wave scene also shows no opener.
- **Q3, queue.**
  - Waiting lines with the same id merge, keeping the newest. Deaths and bites keep a count, for example `PLACEHOLDER (TK-26 Died for good, x5)`.
  - At most 4 lines wait. Over the cap, TK-02, TK-03 and TK-05 drop first, then other placeholders. TK-26, TK-20 and the opener never drop.
  - A waiting line older than 60 s drops, except deaths.
  - **TICKER-5** (10/0): 300 events in one tick (290 build-done + 5 bites + 5 deaths) leave 3 lines waiting (TK-05 x290, TK-20 x5, TK-26 x5). No death is dropped, and the death line is shown later. The cap order (TK-05, then TK-09) and the 60 s rule are checked, and the sim hash is unchanged. **Tested in Node.**
- **Q4.** A day counts as quiet unless a line was actually put up that day. With placeholders off, a day with only unapproved events gets TK-03. **TICKER-6** (40/0). **Tested in Node.**
- **Q5, narrow and portrait screens.** The ticker font is 13 CSS px and never goes below the **12 CSS px minimum readable size**. Lines wrap, and the strip is sized to the longest possible line at that width, so each message shows whole. The label and HUD also wrap. **Tested in headless browser**: all 37 test strings, including the 103-character line, show whole at all 8 sizes:
  - 1 row in landscape;
  - 2 rows at 640x360;
  - 3 rows at 412x915, 360x780 and 320x640.
- **Eve's rulings:**
  - "Urgent" = broken rooms OR a wave still live at the day change, for M1-B. **Later**, it becomes the job board's urgent flag from Dynamics Lead (B2/B3).
  - {level} = "Level N", surface = Level 0. The status bar now says `lowest Level N`.
  - Hold = characters / 15 per s, between 6 and 9 s.
  - TK-02 fires once per dig order (when the last running dig on that level opens) and at most once per level every 2 minutes. The lines are unchanged: ticker-lines.js sha 491493ad... is checked by TICKER-7.
  - 96 px sky band kept, labelled PLACEHOLDER in SETTINGS.md.
- **browser-check.js** waits for Chrome to exit before removing its temp profile, and checks /tmp at the end: 0 `dw-m1b-r3-profile-*` left.

## Run (r3)
- `node tests/run-tests.js` gives 26/26 PASS (~30 s).
- `node tests/browser-check.js` gives BROWSER CHECK PASS (~3 min, 8 browser sizes).

## Not checked / open (r3)
- The phone; the real S26 Ultra DPR.
- Note: at 1x the canvas is now 1280x655 (the top bars are 93 CSS px, not 94), so "1280x654" in r2 is now 655.
- During a live wave, a non-opener line queued before the wave (for example TK-02 "Fresh space alert!") can still show. Q2 only covered the opener. Eve can decide if all cheerful lines should wait.
- The canvas-drawn test label at the bottom of the grey view is cut on portrait screens. It's placeholder canvas text, not the ticker.
- Two old `/tmp/dw-m1b-r2-profile-*` folders from 12:30 PM ET are not from my r3 runs (probably Eve's r2 run). I left them.

---
(r2 notes below, kept for history)

# Dead World: M1-B r2 base test (box only, not the stack pick, grey placeholders)

**M1-B r2: box only, not the stack pick, grey placeholders.** A throwaway follow-up to M1-B (/workspace/dead-world/m1b-base-test/, never edited), carrying the fixes from Eve's check EVE-CHECK-M1B.md (sha256 2330659c...ad65). Real B1 waits on the T0 stack pick (P0-10, not answered yet). There's no phone build. Nothing is served, pushed or published, and no server or port is used. Written by Game Builder, Mon Nov 30 12:24:02 EST 2026 (box clock, ET).

Labels used below: **tested in headless browser** / **tested in Node** / **read in code only** / **not checked**. **The phone is not checked.**

## Run
- `node tests/run-tests.js`: Node checks; writes tests/results.json, tests/chunk-numbers.json and tests/ticker-test-day.json. Exit 0 = all pass. The last run's output is in tests/last-run.txt.
- `node tests/browser-check.js`: headless Chrome over `--remote-debugging-pipe` (no port) from file://. It runs twice, at `--force-device-scale-factor=1` (window 1280x748, so the canvas is 1280x654) and `--force-device-scale-factor=3` (window 1040x480 CSS = 3120x1440 device px). Writes tests/browser-results.json and shots/1x-*.png and shots/3x-*.png.
- Rebuild generated files (only if the sources change): `node tools/build-ticker-lines.js` (refuses unless the source sha256 is the approved one) and `node tools/make-test-sticker.js`.
- Play on the box: open `file:///workspace/dead-world/m1b-r2/index.html`. URL options: `?seed=N`, `?scene=dig|wave|menu|deep`, `?set.<setting>=<value>`, `?sticker=1` (draws the test sticker).

## Fixes in r2
1. **P6, pixel density.** The canvas backing is the CSS size x devicePixelRatio, in whole pixels, and its CSS size is set back from that backing. Everything is drawn 1:1 in device pixels; world geometry is in device px. imageSmoothingEnabled=false after every resize and draw, CSS `image-rendering: pixelated; crisp-edges`, no CSS filter. **Tested in headless browser** at scale 1 and scale 3:
   - the backing equals CSS x DPR (1280x654 at 1x; 3120x1158 for a 1040x386 CSS canvas at 3x);
   - the canvas sits on whole device pixels (top 94 / 282);
   - a 37x23 test sticker (tests/fixtures/test-sticker.png, a grey placeholder, not art, sha256 525ad505...9602) drawn at device (64,64) matches its source PNG bytes exactly: 0 of 3404 bytes differ, both read back from the canvas and from a real screenshot;
   - negative control: with the r1 behaviour (`?r1backing=1`, backing = CSS size) at 3x, the screenshot does NOT match (2540 bytes differ), so the check can fail.
   - Fractional DPR (for example 2.625) is handled in code by rounding the backing and setting the CSS size from it. **Read in code only.** Whether the canvas's top edge lands on a whole device pixel at a fractional DPR is **not checked**.
2. **P5, CHUNK-1.** Chunks can now span several floors, and the margin is set separately across and up/down. The r2 default is option E: 2 floors x 8 cells, a margin left and right only (TO CONFIRM). Numbers for both views and 8 options are in **CHUNK-PROPOSAL.md** (for Phone Tech Support). No budget is claimed. **Tested in Node** (CHUNK-M, RULE-F) and **in headless browser** (chunks unload; loaded chunks and MB show in the HUD).
   - 1280x654: 15 chunks worst case / 9.01 mean, 33.8 MB worst / 20.3 MB mean.
   - 3120x1440: 28 worst / 21.05 mean, 63 MB worst / 47.4 MB mean.
   - r1's "at most 9" claim stays withdrawn.
3. **P3.** RULE-D is relabelled **"decoupling check"** (not proof). New **RULE-D2** is a real off-screen test:
   - a staffed room's chunk is unloaded for 7200 ticks; its output and work ticks rise in every one of 6 samples taken while unloaded; it ends equal to a never-scrolled control (20 seeds);
   - a mutation that pauses unloaded rooms (a TEST-ONLY `roomActiveFilter` hook, always null in the game) is caught in 20 of 20 seeds, so the test can fail. **Tested in Node.**
   - The browser selftest repeats this through the real frame loop and chunk cache: 2999 ticks with the chunk never loaded, output equals the control, then the room breaks off screen at the day change and shows BROKEN (pixel and signature checked) when you scroll back. **Tested in headless browser** at 1x and 3x. RULE-E (200 cases) still passes.
4. **Armed to the top, counted for everyone who arrived.** Each arrival is recorded (floor, cell, tick) and kept after death. EXIT-1b now counts all 1000 people in the 100 waves: **1000 arrived, all at the right level (636 died after arriving, 0 died before arriving, 364 alive at the end)**. New standing pathing test **EXIT-1d**: harmless zombies (zombieHitChance 0), 100 seeds x 10 = 1000 people, 1000 arrived, 0 stuck, 0 at the wrong level. **Tested in Node.**
5. **P8.** staffRoom picks specialists from the people already in the base (the 10 starting people). Nobody is added, and it throws when there aren't enough free people. **RULE-I**: 150/0. **Tested in Node.**
6. **Geometry.** Cell 128, pitch 288; 2-cell rooms 256x288; barracks 3 cells 384x288. All marked **TO CONFIRM** in SETTINGS.md (GTL + Phone Tech Support for cell and pitch; Dynamics Lead for room widths). Placeholder sky band 96 px. **Tested in headless browser** (screenshots).

## Ticker add-on (his t4351u / t4352u)
- Lines are copied **programmatically** from the Eve-approved /workspace/dialogue-team/dead-world/ticker-batch1-r3b.md (sha256 1722c9be...7048) into src/ticker-lines.js by tools/build-ticker-lines.js. Nobody retyped them. 17 lines: TK-01 x5, TK-01b x3, TK-02 x3, TK-03 x6; the longest is 103 characters.
- **TICKER-1** (139/0) proves each source line's text after "TK-xx-n: " is byte-identical in the game file. It also proves the 95 approved strings the game actually produced (5 seeds x 10 days) equal their source text, with only {level} filled. **Tested in Node.**
- Triggers (src/ticker.js, from the sim's event log, so off-screen events count; it never writes to the sim; **TICKER-3** proves the hash is unchanged, 20/0):
  - TK-01: day start on the base clock with something urgent on the board. TK-01b: day start with nothing urgent (and the game start).
  - TK-02: a rock cell is cleared, with {level}. TK-03: a full base day with no other ticker event, shown at the day change before the opener.
  - "Urgent on the board" = broken rooms + a live wave (M1-B test definition, **TO CONFIRM**). {level} = "Level N" (**TO CONFIRM**).
  - Events with no approved lines (TK-04, TK-05, TK-09, TK-14, TK-20, TK-26, TK-33) show a line labelled `PLACEHOLDER (TK-xx name): no approved line yet`, or nothing with `?set.tickerShowPlaceholders=false`.
  - wave-start, dig-start and stairs show nothing (TK-12 needs the alarm; TK-13 "zombies reach a room" isn't tracked in M1-B).
- Display: one whole line at a time. A new line rolls in from below as a whole (6 s hold, placeholder value) and never scrolls sideways or gets cut. **Tested in headless browser**: all 30 test strings (17 lines with {level} = Level 2 / 40 / 999, plus every placeholder kind) show in full at 1280x654 (1x) and at 3120x1440 (DPR 3) at 13 px, with at least 458 / 218 CSS px to spare.
- Test day (**TICKER-2**, 13/0, seed 1, camera far away the whole time, so every event cell was off screen): tests/ticker-test-day.json lists what fired.
- Queue growth when many events land at once (for example 300 digs) is **not checked**. There's no cap yet.

## Results (box run Mon Nov 30 12:24:02 EST 2026)
- Node, `node tests/run-tests.js`: **22/22 PASS**, exit 0. EXIT-1 100/0, EXIT-1b 1364/0, EXIT-1d 103/0, EXIT-1c 100/0, EXIT-2 9/0, EXIT-2b 3/0, EXIT-3 100/0, EXIT-4 21/0, RULE-A 400/0, RULE-B 200/0, RULE-C 4/0, RULE-D 20/0, RULE-D2 61/0, RULE-E 200/0, RULE-F 500/0, CHUNK-M 17/0, RULE-I 150/0, TICKER-1 139/0, TICKER-2 13/0, TICKER-3 20/0, RULE-G 3/0, RULE-H 2/0.
- Headless browser, `node tests/browser-check.js`: **BROWSER CHECK PASS**, 1x 17/0 and 3x 17/0.

## Dynamics Lead items (not fixed here, by instruction)
- **Zombies vanish at the C1 time limit** instead of walking away (EVE-CHECK-M1B P2).
- **37 of 100 waves end "base dies"** (636 of 1000 die; all arrived first). These are placeholder balance numbers (P1).
- **sameShiftOutputPerWorker** = 1 (placeholder): an upgraded room with 3 on one shift makes 3x per working tick but the same per day as 3 spread shifts (14400 vs 14400) (P4).

## Not done or not checked
- Phone: **not checked** (no phone build, by rule). Frame time, memory and DPR on the S26 Ultra are T0 work.
- No stack pick: this is not the T0 stack. B1 waits on P0-10.
- Elevators, armory and lockers, the alarm, the wave countdown, people walking to work, repairs: out of scope (B1-B5).
- Chrome's own pipe traffic was not packet-captured; the page code has no fetch, XHR or WebSocket (**read in code only**).
