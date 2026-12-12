# Open questions

## Resolved in the vertical-slice handover audit — 9 Dec 2026

Full audit in `docs/AUDIT-VERTICAL-SLICE-2026-12-09.md` (against
`docs/HANDOVER-VERTICAL-SLICE-v1.0.md`). The handover was an audit
baseline only — the build + bible stayed source of truth. 108/108
tests, lint and build pass.

- **Daily AP — RESOLVED.** Handover §11.1 locks 6 AP/day. The
  build's 10 was a TUNABLE guess; the bible leaves AP open (§14).
  `MAX_AP = 6` in `src/game/config.ts`. AP resets to 6 each morning.
- **Heat system — BUILT (was entirely absent).** Handover §14
  adopted whole: heat field on `GameState`, starts 0, floor 0.
  Sale +2, accepted under-green +4 extra, missed regular +3,
  scout +1, first sale of the day −1, rest −3, end-of-day decay −1.
  Thresholds 0–29 Safe / 30–59 Inspection possible / 60–89
  Inspection likely / 90+ Inspection guaranteed (`heatLabel` in
  `src/game/rules.ts`). The Hud **is** the Instinct meter — it shows
  heat + the threshold label. Inspection at the day transition when
  heat ≥ 30: chance = heat/100, guaranteed at 90+; consequence is a
  $10 fine (`INSPECTION_FINE`, TUNABLE) capped at cash on hand, heat
  resets to 0. All constants TUNABLE in `config.ts`.
- **Ledger — BUILT (was absent).** Handover §18: `LedgerEntry[]` on
  `GameState` (id/day/seq/type/customerId/outcome/note + before/after
  pairs for money/flour/salt/AP/loyalty/heat). Day 1 seeded with a
  `day-start` entry. Entries for buy, settle, rejected, scout, rest,
  shift, hire, missed-regular, inspection, day-end. The Desk shows
  the last 8 entries (replacing "Ledger — not yet"). Actions with no
  economic change (`settleShift`, `keepResumes`, `stationWorker`,
  `setBakeryName`) create no entry. AP/loyalty/heat changes ride on
  the entry of the action that caused them, not as separate entries.
- **Wesley Tell 1 — REWORKED.** Bible §7 / handover §13.1: 30%
  chance of two service opportunities in a day for the price of one.
  The build's proc used to make the serve itself free — that is not
  two opportunities. Now a proc creates a bonus Wesley order for the
  same day (same target/price/location, `bonus: true`), costing 0 AP
  to serve, settled independently, at most once a day.
- **Loyalty table — ALIGNED to handover §12.3.** Green-zone
  under-delivery +8 (was +4), green-zone over-delivery 0 (was +2).
  Perfect +12, accepted under-green −5, rejected under-green −10
  were already the handover values. Status bands added as display
  only: Customer 0–49 / Regular 50–79 / Loyal 80–99 / Devoted 100
  (`loyaltyStatus` in `rules.ts`).
- **Under-green payout formula — ADOPTED (handover §9.4).**
  `round(price × (0.50 + 0.50 × delivered/target))` — was pro-rata
  `price × accuracy`. Example: 450 g on 500 g at $18 → $17.
- **Rejected deliveries consume NO ingredients — CHANGED
  (handover §9.4/§10.3).** The build used to consume them; a test
  asserted it. Now a rejection uses nothing.
- **Major-under threshold — ADDED (handover §9.3).**
  Delivered ≤ 85% of target (`MAJOR_UNDER_FRACTION = 0.85`,
  inclusive) auto-rejects: no sale, no ingredients, loyalty −10.
  Tested at exactly 425/500 g.
- **Nigel undercut — CHANGED to 0.8× (handover §13.3).** Was
  pro-rata by weight. 28 g on 30 g at $12 → $10 (was $11).
- **Tony under-green accepted −$2 — ADOPTED (handover §13.2
  suggestion).** The build defined no such penalty. 660 g on 750 g
  with Tell 2 → $22. Tony's closeness tiers stay the build's
  +$6 within 1% / +$4 within 2% (the handover's +$4/+2 are marked
  "suggested, if not already defined" — already defined, kept).
- **Missed-day penalties — ADDED (handover §12.3/§17.1).** At the
  day transition each pending order costs loyalty −5 and heat +3.
  Nigel Tell 2 exempts him from the loyalty loss only — the heat
  still builds.
- **Rest action — ADDED (handover §11.2).** 1 AP, −3 heat, floor 0;
  refused at 0 heat or 0 AP. Garage Rest button added.
- **KEPT — conflicts documented, not changed.** Starting salt 30 g
  (bible §5 beats handover §5's 0 g); weight-based order prices
  (250 g → $10, 500 g → $18, 750 g → $26, salt 30 g → $12) vs
  handover customer prices (Wesley $10 / Tony $12 / Nigel $9);
  build packages (flour 1 kg/$4 cap 25 kg; salt 30 g/$5 cap 200 g)
  vs handover packages; regular conversion on the 3rd service
  (bible §7) vs "regular at 50 loyalty"; bake-to-order model with
  no product inventory (handover §4/§16.2); no banter mechanic
  (Tony's 2 AP is the banter representation); no separate
  hard-rubbish resolve action (the find is the scout reward).
  Full conflict table with rationale is in the audit doc.

## From the bible (§14) — still open, do not guess

- Exact starting money after the provisional $50.
- Exact under-green-band accept/reject chances and boundary behaviour.
  (Audit 8 Dec 2026: TUNABLE 50% accept in config.ts until decided.)
- Final AP economy and action-cost table.
  (Audit 9 Dec 2026, vertical-slice handover: daily AP 6, serve 1,
  Tony 2, scout 2, rest 1, buy 0 — all TUNABLE in config.ts.)
- South-Land node details and its relationship to The West's five-node
  plan. Hamish directed one additional bakery node. Its optional sale
  costs 0 AP, consumes ingredients, and sits outside regular-customer
  opportunities; each unlocked regional bakery provides one such daily
  sale. The bakery's name, placement, sale price, ingredient quantities,
  and other economy/outcome values remain open. The existing three
  South-Land nodes (South Markets, The Old Mill, Riverside Stalls) remain
  provisional. The bakery sale is planned, not implemented; see
  `docs/OPEN_DECISIONS.md` DEC-104.
- Exact map content for Northsbury and The Eastern Fields, including
  regular placements.
- Recruit-location interaction — RESOLVED 8 Dec 2026 (Hiring Pile
  v2 merge): the Recruit Location runs hiring shifts — 20 seconds
  to sort the resume folder, 2 AP, once a day (TUNABLE in
  config.ts), offered from the node's sheet once scouted and from
  the Garage Desk. Worker output formulas stay TUNABLE (station at
  a scouted node, output skill × $6/day against the day rate; the
  bible's "products supplied" detail is still open).
- Loan repayment terms.
- Heat, Inspector, and Instinct formulas.
  (RESOLVED 9 Dec 2026, vertical-slice handover audit — see the
  "Resolved" section above and `docs/AUDIT-VERTICAL-SLICE-2026-12-09.md`
  §14: heat deltas, thresholds, inspection roll, $10 fine. The one
  open piece: Wesley Tell 3's +30% Instinct accuracy has no
  mechanical effect yet — there are no detection rolls in the slice.
  And "90+ guaranteed unless prevented" has no prevention mechanic.)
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
   flow updated 12 Dec 2026: `LaunchSequence.tsx` shows one short
   `garage-hero.webp` preview before **Menu**. The unrelated legacy
   Grey.Filter clip and duplicate logo still are not in the launch
   path. The Menu's garage exterior remains the way in — tapping the
   door plays `GarageDoorTransition.tsx` into the Garage interior.
   First-run onboarding now supplies the map cue and keeps first-bake
   guidance beside the Oven controls; see `ARCHITECTURE.md` and
   `docs/ONBOARDING-OBSERVATION-2026-12-12.md`.

4. **Node-count baseline — UPDATED 12 Dec 2026.** The current registry
   has 13 nodes: five West, three provisional South-Land, and five
   Northsbury. The implemented West + South-Land checklist target is
   eight nodes; Northsbury is gated behind that checklist. Hamish's
   planned South-Land bakery raises the intended totals to 14 nodes and
   nine West + South-Land checklist nodes. These planned counts require
   a later implementation change; the current code remains at 13/8.

5. **GarageScreen's regular — RESOLVED 8 Dec 2026 (audit).**
   There was no such regular. The idle line now names the first
   pending order's real regular (Wesley, Tony or Nigel) and where
   they are today. `REGULAR` was removed from config.ts.

6. **Salt pack / cap / price, AP total — RESOLVED 8 Dec 2026 (audit).**
   TUNABLE values set in config.ts: salt cap 200 g (was 30 — the old
   cap made buying salt impossible), pack 30 g / $5, flour 1 kg / $4
   cap 25 kg, MAX_AP 10, serve 1 AP (Tony 2), scout 2 AP. Tweak in
   config.ts.

7. **Menu plate positions — SUPERSEDED 8 Dec 2026 (drawn-map pass).**
   The Menu was rebuilt around the garage exterior: the door is
   the way in and New Bake / Load / Settings are real visible
   buttons. The placeholder `MENU_ITEMS[].box` plates are gone —
   the export itself was removed in the 8 Dec 2026 repo audit
   (nothing read it). No action unless the old plate layout is
   wanted back.

8. **Menu art and character art — PARTLY RESOLVED 9 Dec 2026.**
   No `menu-ui.png` was ever supplied (its stub file was deleted in
   the 8 Dec 2026 repo audit — the Menu now uses the garage
   exterior). Gaz's sheet and the garage interiors have since been
   supplied and wired in. The 5 prototype PNGs that lived in
   `public/assets/aistudio/` were deleted in the same audit
   (unreferenced, unidentified); they are recoverable from the two
   source zips in `~/workspace/user/files/` if any of them turns
   out to be usable. Tony's and Nigel's character sheets arrived
   9 Dec 2026 and their DEFAULT portraits are wired into the map
   (`src/lib/map/portraits.ts`) — see `docs/art/ART.md`.
   **RESOLVED 9 Dec 2026:** Hamish confirmed the sheet titles are
   canon — Tony "The Tapemeasurer", Nigel "The Crackhead" — so
   `config.ts` and `NodeSheet.tsx` use those, not the handover's
   "The Tapemeasure" / "Plays the Game". The Gaz full-body render
   supplied the same day stays a spare (Hamish's call, 9 Dec) —
   stored in `docs/incoming/art/` only, nothing references it.

9. **Settlement owner — RESOLVED 8 Dec 2026 (audit).** The single
   settlement owner is `engine.settleOrder` in `src/game/engine.ts`.
   All three minigames report into it.

10. **Save system — RESOLVED 8 Dec 2026 (slice tightening).**
    localStorage (`baked-save-v1`) stays the live save. The Menu's
    `.baked.json` download/upload is now wired to the same live
    store: the file is a version-2 envelope (`{app:'baked',
    version:2, name, createdAt, data:{game, settings}}`) carrying
    the exact GameState shape localStorage holds. "Save current"
    downloads the live bakery; "Open file…" imports one back in
    (settings included). A corrupt, wrong-app or wrong-version
    file is refused with a clear on-screen message, never
    half-loaded; a version-1 settings-only file is refused as an
    older version. A corrupt localStorage save resets cleanly to
    a fresh day 1 instead of crashing. Covered by tests in
    `src/game/engine.test.ts`.

11. **Deployment 1.** The bible notes a previous handover reported
    "Deployment 1" as built and tested, but that report "has not been
    independently rechecked here". Nothing in the uploads proves a
    playable day, map slice, regular loop or minigame settlement.
    Treat Deployment 1 as unverified until re-run from this repo.

13. **Gav or Gaz? — RESOLVED 9 Dec 2026.** Hamish confirmed: it is
    always "Gaz" (G A Z). The character sheet supplied 8 Dec 2026 is
    titled "Gav — The Good Vibes" in its title art (pixels) and quotes
    the exact line GarageScreen uses for Gaz ("Easy, mate… grab a scroll
    and have a yarn."). The bible, the screen and all code say "Gaz".
    In-game only the Default portrait crop of the sheet is ever shown,
    so no "Gav" text reaches the player. The sheet itself still needs
    an art re-supply to correct its title.

14. **The garage cat — RESOLVED 9 Dec 2026.** Hamish directed the
    tip-giving cat widget removed from GarageScreen, ahead of Cat the
    character replacing it. The widget (drawn SVG silhouette + tips)
    and its `CAT_TIPS` data are gone from the code; the garage shows
    Gaz's line with no cat. `/art/cat.webp` still does not exist and
    is no longer expected. The bible (§12) says "no pet cat is in the
    current direction", which now matches the build. Cat the
    character replacing it is future work — no file or wiring exists
    yet.

15. **The power-up sting — RESOLVED 9 Dec 2026.** Hamish
    directed ~2 s anime page transitions: a character going
    all-out on a mundane thing, exaggerated, like a shonen action
    beat. The sting list is now wired in — `StingOverlay.tsx`
    plays on route change from `App.tsx`, for
    `STING_DURATION_MS` (2000 ms, TUNABLE in `src/game/config.ts`),
    skippable by tap/click or Escape, never on first load / launch
    intro, never under prefers-reduced-motion. The mapping is the
    single source of truth (`ROUTE_STINGS` in `src/game/config.ts`,
    guarded by `src/game/stings.test.ts`): `/` →
    `gaz-cat-power-up.webp`; `/garage` → `cat-on-phone.webp`;
    `/map` → `dice-rattle.webp`; `/minigames/flour` and
    `/minigames/salt` → `gaz-welding-blast.webp`;
    `/minigames/hiring` → `cat-checking-orders.webp`;
    `/minigames/aquarium` → no sting (nothing fits yet). The
    second welding angle (`gaz-welding-back.webp`) is stored as a
    spare. The two new pose sheets supplied with this batch turned
    out to be duplicates of the stored `gaz-poses-3.webp` /
    `cat-poses-3.webp` (PSNR ~42 dB) and are catalogued only —
    see `docs/art/ART.md`. Swap entries in `ROUTE_STINGS`; do not
    scatter sting logic through screens.

16. **Legacy intro video — RESOLVED 12 Dec 2026.** The published
    first-run page played a six-second Grey.Filter clip ending on
    `THE NEW BASELINE VELOCITY`. `LaunchSequence` no longer loads it;
    a short Baked garage preview leads to the Menu instead. The old
    `IntroVideo.tsx` component and public media are retained but unused.
    No replacement video was created.

17. **Who is the man with the glasses? — RESOLVED 8 Dec 2026.**
    He is **Wesley — The Third Eye**, a starting regular. Renamed to
    `characters/wesley.webp` and wired into the Map portraits.

18. **Sprite sheets need real transparency.** All six Cat/Gaz pose
    sheets are JPGs with a checkerboard baked in, not PNGs with
    alpha. Who re-exports them, and which of the three sheets per
    character is canonical? The poses overlap heavily — three
    different "front" poses for each character, for example.

19. **Launch sequence replay — RESOLVED 8 Dec 2026 (slice
    tightening).** Returning players skip it: App.tsx runs the
    sequence only when the save has no real progress
    (`hasProgress` in `src/game/store.ts` — day > 1, AP spent,
    money/stock moved, anything scouted, served or hired). A
    player with a bakery going lands straight on the Menu; a
    fresh player still sees the intro, and every step stays
    tap-to-skip as before. Covered by `hasProgress` tests in
    `src/game/engine.test.ts`.

12. **Google AI Studio bridge.** Bible §13: development is focused on
    the in-house Abacus build; the discarded Google AI Studio bridge
    is not an integration source unless explicitly reopened. The two
    minigame zips *are* AI Studio builds — they were imported as
    prototypes, not as the Abacus build. Confirm that is the right
    reading, and whether the Abacus build's own files (game engine,
    store, HUD, map) are coming separately.

## Resolved in the map redesign pass — 8 Dec 2026

- **Neighbourhood checklist is now a real system.** Bible §8's
  four rows (AP spent, locations scouted, locations stationed,
  locations resolved daily) are derived live from the store
  (`engine.checklistProgress`) and shown on the Landmark Board
  on the map, with a standing score toward the next
  neighbourhood. Goals are TUNABLE in config.ts. The board is
  shown, never unlocked — Northsbury stays out of the slice.
  Per bible §8 the Landmark displays the checklist, so the board
  is locked until the Landmark is scouted.
- **Hard Rubbish 01's speaker is a real find.** Scouting it
  grants the speaker (one-time), rigged on the garage for
  +$3/day (TUNABLE, `SPEAKER_DAILY_BONUS`), collected at the
  day transition. The Garage shows it in the cash box.
- **Tony Tell 1 implemented.** On becoming a regular (third
  service) Tony reveals up to three random unscouted locations,
  once per run (TUNABLE count in config.ts).
- **Menu dead end fixed.** New Bake → Start now saves the
  bakery name into the live store and navigates to the Garage.
  The `.baked.json` download/upload itself is still unwired
  (see #10).
- **Still open:** Auto Farm's trading-card economy (premium
  currency — later system), launch-sequence replay for returning
  players (#19).

## Resolved in the drawn-map pass — 8 Dec 2026

- **The drawn map is in.** Hamish supplied the hand-drawn map
  art (`public/art/map.webp`, original in
  `docs/incoming/art/world-map-supplied.webp`) and it is now the
  map surface (`DrawnMap.tsx`): pins at % coordinates in
  config, red string from Home Base to claimed nodes, regulars
  and workers on the pins, tap a pin for the bottom sheet.
- **All nine tells audited against bible §7** with a status
  table in docs/AUDIT.md (third audit). Six tells that worked
  but were untested now have engine tests; Wesley Tell 3 is
  honestly recorded as unlocked-but-no-effect (no Instinct
  meter yet), and Nigel Tell 3 works as a TUNABLE adaptation
  (free reveal in the current patch — no next neighbourhood
  exists yet).
- **Garage-door transition on the Menu.** The door lift is now
  a reusable component (`GarageDoorTransition.tsx`); the launch
  sequence ends at the Menu and the player opens the door.
  New Bake resets the live store to a fresh day 1 (it did not
  before). The dev nav bar is gone — Menu → Garage → Map is
  the real entry point, with Menu links in the HUD and the Map
  header.
- **Garage cat broken image fixed (placeholder).** The tip
  button is a drawn cat silhouette until the art decision (#14)
  lands.

## Resolved in the Hiring Pile v2 merge — 8 Dec 2026 (evening)

- **Recruit Location's interaction is the hiring shift.** Its sheet
  offers "Run a hiring shift here" once scouted (same engine gate
  as the Desk: 2 AP, one shift a day). The config note that read
  "Recruitment — exact interaction open" now describes the shift.
  Worker output formulas stay TUNABLE and open (see above).
- **The hiring shift is a real part of the day loop, not a free
  minigame.** The engine owns it (`canStartShift` / `startShift` /
  `settleShift`): a shift costs 2 AP, one a day, and `endDay`
  resets the allowance and tops the folder up by 3–5 resumes.
  The Desk button, the Recruit Location sheet and the minigame
  itself all ask the engine — there is no free back-door, not even
  by typing the URL. Kept resumes flow shift → Desk → hire (first
  day's wage) → station at a scouted node → produce at `endDay`,
  covered by engine tests including dedupe across shifts.
- **Still open around hiring:** the shift length and pile sizes are
  TUNABLE guesses (20 s, 7 to start, 3–5 a morning) — tune from
  play, not from the bible, which leaves them open. Whether a
  shift abandoned mid-sort should stay spent (it does now) is a
  feel question for the first browser play-through.

## Resolved in the garage hub pass — 8 Dec 2026 (evening)

- **The Wholesaler has an identity now.** Bible §9's Home Base
  tab is the Wholesaler zone in the garage room: a panel with
  live stock and the existing `buySalt` / `buyFlour` engine
  calls (0 AP, prices and caps TUNABLE in config.ts). No new
  buying logic, no cosmetic shop.
- **The garage is a room, not a stack.** One code-drawn scene
  (`GarageRoom.tsx`, inline SVG + CSS, zero new raster files)
  with six fixed zone footprints (`GARAGE_ZONE_RECTS` in
  config.ts). The supplied garage images Hamish mentioned never
  arrived, so the existing oven/lounge renders were the look
  references; the room is drawn, not recomposed from art.
- **The map returns to the garage.** `/map` now links "← Back
  to the Garage" as well as "← Back to the Menu".
- **The Aquarium Wall is an honest placeholder.** The bible
  shelves the Glass Palace, so the zone is dimmed, tagged
  "Shelved", not a button, no fish drawn, nothing invented
  about species, acquisition, care, costs, effects or capacity.
- **The Hard Rubbish display shows only what exists.** The
  speaker appears on the shelves and in the panel only once
  found; the panel says plainly that no other finds exist yet.
- **The Desk's ledger half is marked, not faked.** A "Ledger —
  not yet" line sits on the Desk; the hiring half is unchanged.
- **Still open / deliberately not locked:** room dimensions,
  display-slot count, fish capacity, decoration limits,
  aquarium progression, any new economy rules; the
  flour-bricking minigame (gated behind the unbuilt shelving
  upgrade); the garage-cat decision (#14).

## Resolved in the garage tabs pass — 8 Dec 2026 (evening)

First pass of the UX optimisation (spec: `docs/AUDIT-UX-2026-12-08.md`).

- **The garage is a tabbed single viewport now.** Room | Today |
  Desk tabs under the sticky Hud, each estimated to fit one
  phone viewport with no scrolling. Tabs are local UI state —
  the save shape is untouched.
- **No number appears twice in the garage.** "Stock & cash" was
  deleted as duplication; the Hud is the single source for
  day/cash/salt/flour/AP, and its anchors live on the Hud.
- **The "Last night" summary lands where the player looks.**
  It is a collapsible section directly above End Day on the
  Today tab (collapsed by default), not above the button just
  tapped.
- **The Desk is a tap away, not a scroll away.** Its zone
  switches to the Desk tab; the old scroll-to-section is gone.
- **Shared visual language started:** one button language, one
  sheet pattern, one type scale (Fraunces / Plus Jakarta Sans /
  JetBrains Mono for numbers), one card, one brand ("Baked"),
  one background (`.pixel-bg`, soft pixel checker, CSS only),
  one feedback style. The room leans further into the
  anime-isometric look (cel shading, drop shadows, lamp glow)
  with the same zone rects and interactions.
- **Still open / next passes:** the Map, Flour, Salt and Hiring
  screens each need their own no-scroll + consistency pass
  (same audit, screen by screen); the tab-height estimates are
  code estimates, not real-phone measurements — the no-scroll
  claim still needs a real phone check; the worst case (Today,
  summary open + flash showing) is ~730 px, slightly over the
  ~700 px viewport, and is a recorded residual risk.

## Resolved in the aquarium pass — 8 Dec 2026 (evening)

- **The Glass Palace is live — as an optional side feature.**
  Hamish directed the Fishtank repo (newlandrose1-ai/Fishtank,
  commit c96e3ee) into Baked. The bible shelves the Glass
  Palace; this is recorded as his decision overriding the
  shelved status for this feature only. The bible was not
  rewritten.
- **It is an aquarium wall, not a fishing game.** The app is an
  interactive display widget: 8 tanks, water physics, tap to
  splash, tap a tank to inspect and redecorate (free upgrades).
  No fishing, catching, feeding, shop or costs exist in it, and
  none were added. It costs the player nothing (no AP, money or
  stock) and is not part of the day loop; it keeps its own
  localStorage key and no GameState fields.
- **No fish exist.** The app ships with `fish={[]}` and defines
  no species, acquisition, care rules or capacity. The tanks
  start empty and the screen says so plainly. How fish could
  ever get in is still open — deliberately not invented here.
- **Left out:** the two aistudio backdrop JPGs (Baked's WebP
  equivalents used instead); the host shell and export tooling;
  `@google/genai` / `express` / `dotenv` / `motion` (scaffold
  deps, unused in the source's code — the widget works offline
  on static Pages).
- **Still open:** how fish could ever get in (not invented);
  the build's >500 kB single-chunk warning (a lazy route split
  would fix it); the aquarium wall itself has never been
  watched on a real phone.

## Resolved in the visual-consistency sweep — 8 Dec 2026 (evening)

- **Flour is reskinned into the warm-brown family.** The dark
  slate lab look, "Bread Dealer" brand and "Flour Pouring
  Prototype" label are gone from the screen. Salt Bagging is the
  reference look for the whole game.
- **Flour modifiers removed from the order path.** Shaky Hands /
  Cheap Scale no longer touch a real order — order mode pours
  clean (linear 42 g/s, true scale). Practice presets keep the
  toggles. Recorded as a feel/system-boundary fix, not a bible
  change: the ±7.5% band is untouched.
- **The pour-rate ramp was touch handling, not the ramp.** The
  engine is linear; the tour's variance came from
  `onPointerLeave` + no `touch-action` on the pour button. Fixed
  with pointer capture. The ±7.5% band is untouched.
- **Flour result screen rebuilt.** Debug tables and the raw JSON
  dump are gone; one outcome card with the engine's real
  settlement message. A failed settlement still offers a re-pour
  (the order stays pending).
- **Title masthead fits at 360 px.** `.menu-door-img` letterboxes
  the door below a 6/5 aspect ratio (measured word bbox). The
  door behaviour itself (tap to open, transition) is unchanged.
- **Map back links separated** into two pill buttons; the Map
  gets the Hud and the shared background.
- **Salt's pre-submit exit exists** (header "← Garage"), its
  feedback strip shows the detail (and the two-tap rule), its
  ledger uses human labels, and its header no longer shows demo
  revenue in order mode.
- **Hiring's typewriter faces are gone** (Fraunces / JetBrains
  Mono / Plus Jakarta Sans throughout); a mid-shift exit exists
  (abandoning forfeits the shift's unreported keeps — the
  engine's abandoned-shift rule).
- **Glass Palace label verified:** no "Shelved" remains
  player-facing; the zone is live.
- **Decided 8 Dec 2026 (Hamish):** Salt keeps its modifiers. Shaky Hands /
  Cheap Scale stay toggleable in Salt order mode — they are part of the
  game for Salt, while Flour's order mode pours clean. The >500 kB
  single-chunk build warning (lazy route split) is still open.
  And the whole sweep still needs a real-phone check (see
  docs/VERIFICATION.md).
- **Decided 8 Dec 2026 (Hamish): the garage is the war-room table.**
  The Room | Today | Desk tabs and the code-drawn SVG room are replaced
  by the supplied war-room art as the menu surface — each feature on
  the table is a menu (oven, map, fish tanks, shop, main menu,
  collectibles, desk). Recorded in docs/AUDIT.md and
  docs/ARCHITECTURE.md. Two known gaps from the redesign: (1) the
  haptic pulse is gated on prefers-reduced-motion only — the Menu's
  SFX setting lives only in Menu state and is not reachable from the
  garage without new state plumbing, so the pulse cannot currently
  be silenced by the sound toggle; (2) hotspot positions were
  measured by eye from the supplied art and have never been verified
  on a real phone. The orders strip drops the visible per-order
  location line the old Today tab had (the location lives in the
  Oven panel; the order's name is itself the map link).
- **Decided 8 Dec 2026 (Hamish): the garage is a hero shot with a
  hover-zoom, and the map opens zoomed in.** The war-room table
  was "a tiny postcard" — it now renders at least 600 px wide in
  a pannable window with a 1.12× hover-zoom that leans toward
  what you point at, and the map renders at least 900 px wide
  opening centred on Home Base. Recorded in docs/AUDIT.md and
  docs/ARCHITECTURE.md. Still open: the zoom feel, hotspot
  positions in the new framing, and the one-viewport estimate
  all need a real-phone check.
- **Decided 8 Dec 2026 (Hamish): the flour pour is fast now.**
  It starts at 60 g/s and doubles every 800 ms of continuous
  hold (cap 600 g/s) — a full hold on a 500 g order blows past
  the band in ~2.5 s, and precision is feathering in short
  bursts. The bible ±7.5% band, prices and settlement are
  untouched. Salt Bagging was checked and left alone (discrete
  pieces, no equivalent slowness).
- **Forthcoming launch video — superseded 12 Dec 2026.** An earlier
  direction was to keep the Grey.Filter clip until a replacement
  arrived. This UX pass removed the unrelated clip from the launch
  path and uses a short garage preview instead; no replacement video
  is needed. A later supplied clip can be added deliberately without
  replacing the retained legacy asset.
