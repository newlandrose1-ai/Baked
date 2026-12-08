# Open questions

## From the bible (§14) — still open, do not guess

- Exact starting money after the provisional $50.
- Exact under-green-band accept/reject chances and boundary behaviour.
  (Audit 8 Dec 2026: TUNABLE 50% accept in config.ts until decided.)
- Final AP economy and action-cost table.
  (Audit: TUNABLE table in config.ts — serve 1 AP, Tony 2, scout 2, max 10.)
- South-Land's nodes and its relationship to The West's five-node plan.
  (Audit: three provisional South-Land nodes invented — South Markets,
  The Old Mill, Riverside Stalls — marked provisional in config.ts.)
- Exact map content for Northsbury and The Eastern Fields, including
  regular placements.
- Recruit-location interaction and worker output formulas.
  (Audit: TUNABLE — station at a scouted node, output skill × $6/day
  against the day rate. The bible's "products supplied" detail is open.)
- Loan repayment terms.
- Heat, Inspector, and Instinct formulas.
- Remaining economy and settlement formulas.
  (Audit: TUNABLE economy in config.ts — order prices, loyalty deltas,
  buy prices. The settlement owner exists now: engine.settleOrder.)
- How transition stings are implemented and their final approved scene list.
  (A skippable StingOverlay player exists; no transition plays one yet.)

## Found while assembling this repo — need Hamish's call

1. **Tolerance band — RESOLVED 8 Dec 2026 (audit).** Bible §5 locks
   ±7.5% (15% total). Flour Pouring presets and Salt Bagging sample
   orders were aligned to ±7.5% — Hamish authorised fixing values
   where the bible states them. One salt test asserted the old band
   edges and was updated. `BIBLE_TOLERANCE_FRACTION = 0.075` in
   `src/game/rules.ts` is the single source.

2. **Two routers in the uploads.** GarageScreen uses react-router-dom;
   Menu and World Map arrived as TanStack file routes, both on `/`.
   Resolved in this repo in favour of react-router-dom (see
   ARCHITECTURE.md). Say if you'd rather have TanStack.

3. **Three claims on `/`.** Menu, World Map and Start_up_VFX all
   claimed the home route. Resolved: Menu at `/`, Map at `/map`,
   Start_up_VFX not routed (it was a blank placeholder). Opening
   flow resolved 8 Dec 2026: `LaunchSequence.tsx` plays video →
   garage ext → garage ext logo → door-open VFX → garage interior
   → onboarding in the Garage (bible §11).

4. **13 locations vs 5 nodes — RESOLVED 8 Dec 2026 (audit).**
   The "13" was an unexplained number in the supplied file. The
   header now counts the real LOCATIONS list: five West (bible)
   plus three provisional South-Land nodes = 8. If the real map
   plan has 13, the extra five need naming.

5. **GarageScreen's regular — RESOLVED 8 Dec 2026 (audit).**
   There was no such regular. The idle line now names the first
   pending order's real regular (Wesley, Tony or Nigel) and where
   they are today. `REGULAR` was removed from config.ts.

6. **Salt pack / cap / price, AP total — RESOLVED 8 Dec 2026 (audit).**
   TUNABLE values set in config.ts: salt cap 200 g (was 30 — the old
   cap made buying salt impossible), pack 30 g / $5, flour 1 kg / $4
   cap 25 kg, MAX_AP 10, serve 1 AP (Tony 2), scout 2 AP. Tweak in
   config.ts.

7. **Menu plate positions.** `MENU_ITEMS[].box` in `src/lib/menu-config.ts`
   are evenly-spaced placeholders. The real hot-spots lived in the
   missing menu-config module (and the missing menu art). Supply the
   original and the art, or confirm new positions.

8. **Menu art and character art.** No `menu-ui.png`, no `gaz.webp` /
   `cat.webp`, no `garage-interior.webp` were supplied. The 5 PNGs in
   `public/assets/aistudio/` are prototype images with no known subject.
   Which of them (if any) is usable, and where are the character sheets
   the bible says are the visual references?

9. **Settlement owner — RESOLVED 8 Dec 2026 (audit).** The single
   settlement owner is `engine.settleOrder` in `src/game/engine.ts`.
   All three minigames report into it. See `src/game/settlement.ts`.

10. **Save system — PARTLY RESOLVED 8 Dec 2026 (audit).** The store
    now persists to localStorage (`baked-save-v1`) on every change.
    The Menu's `.baked.json` download/upload is a separate older
    format and is still not wired to this store. Is `.baked.json`
    the save format going forward, or does localStorage replace it?

11. **Deployment 1.** The bible notes a previous handover reported
    "Deployment 1" as built and tested, but that report "has not been
    independently rechecked here". Nothing in the uploads proves a
    playable day, map slice, regular loop or minigame settlement.
    Treat Deployment 1 as unverified until re-run from this repo.

13. **Gav or Gaz?** The character sheet supplied 8 Dec 2026 is
    titled "Gav — The Good Vibes" and quotes the exact line
    GarageScreen uses for Gaz ("Easy, mate… grab a scroll and have
    a yarn."). The bible and the screen say "Gaz". Which spelling is
    canon? Code keeps "Gaz" until confirmed.

14. **The garage cat.** GarageScreen has a tip-giving cat in the
    corner and expects `/art/cat.webp` (an animal face). The bible
    (§12) says "no pet cat is in the current direction". And
    `Cat_lock.jpg` is Cat the Analyst, a woman — not the animal.
    Does the tip cat stay (and need its own sheet), or does Cat the
    character replace it? `/art/cat.webp` does not exist either way.

15. **The power-up sting.** The 4-panel Gaz + Cat lightning sting
    supplied 8 Dec 2026 is a candidate only. Bible §12: stings must
    be short, skippable, context-specific, and the sting list needs
    reconciliation against the locked character context before
    implementation. Is this panel set approved, and where does it play?

16. **Intro video title — RESOLVED 8 Dec 2026: use it anyway.**
    The supplied launch video is a Grey.Filter card that reads "THE
    NEW BASELINE VELOCITY", not Baked. Hamish directed it to be used
    as the app launch intro regardless, so `IntroVideo.tsx` plays it
    before the Menu. If a corrected video arrives later, swap the
    file at `public/video/intro/grey-filter-presents.webm`. It is
    6 s, 640×360, VP9, no audio.

17. **Who is the man with the glasses? — RESOLVED 8 Dec 2026.**
    He is **Wesley — The Third Eye**, a starting regular. Renamed to
    `characters/wesley.webp` and wired into the Map portraits.

18. **Sprite sheets need real transparency.** All six Cat/Gaz pose
    sheets are JPGs with a checkerboard baked in, not PNGs with
    alpha. Who re-exports them, and which of the three sheets per
    character is canonical? The poses overlap heavily — three
    different "front" poses for each character, for example.

19. **Launch sequence replay.** A save system exists now
    (localStorage), but the sequence still plays on every launch.
    Should returning players skip straight to the Menu/Garage, or
    still see the intro? Related: is the Menu the right landing
    place after the sequence for a returning player, or the Garage?

12. **Google AI Studio bridge.** Bible §13: development is focused on
    the in-house Abacus build; the discarded Google AI Studio bridge
    is not an integration source unless explicitly reopened. The two
    minigame zips *are* AI Studio builds — they were imported as
    prototypes, not as the Abacus build. Confirm that is the right
    reading, and whether the Abacus build's own files (game engine,
    store, HUD, map) are coming separately.
