# Visual audit — Baked vertical slice (8 Dec 2026)

**Scope:** audit only. Read the code and docs at local HEAD `2bcde33`
("Hero zoom for the war-room garage + closer map framing + fast
accelerating flour pour", pushed to GitHub as `d2450d5`). No `src/`
file was changed, no behaviour changed, nothing built. Written 8 Dec
2026, ~23:30 AEDT.

**Lens (Hamish, 8 Dec 2026):** let the visuals do the talking and
the heavy lifting for the UI; UI is there when necessary. The whole
flow revolves around the garage map zone and the world map zone,
formatted for mobile. Features and systems should compliment the
vibe, be fun, make the player strategic, and do fun stuff like hard
rubbish scanning.

**Method:** traced the whole slice as a player would, on a phone
(360 px): Launch → intro video → Menu door → garage war-room table
→ orders → Flour/Salt minigames → settlement → scouting/stationing
on the map → hiring (Desk) → End Day → save. For each step: what the
player **SEEs** (visuals) vs what they are **TOLD** (UI text), the
screen's single job, and whether it does it in one viewport.
Heights are estimated from code at 360 px — nothing in this report
was watched on a real phone (see §7, Residuals). Every finding from
the two earlier audits (`docs/AUDIT-UX-2026-12-08.md`, the 8 Dec
visual tour) was re-checked against the **current** code; fixed items
are listed in §1 and not re-reported as issues.

---

## Verdict

**The slice looks visually-led now, but it is not yet structured
visually-led — and the loop does not yet revolve around the two
zones.**

The two anchor zones are real pictures now: the war-room table
(`public/art/garage-war-room.webp`) and the hand-drawn map
(`public/art/map.webp`). Salt Bagging is still the best screen in the
game — tray pieces whose size *is* their weight, a baggie, a gauge.
The Menu door is a picture you tap. The sweep did its job: one type
scale, warm brown everywhere, the debug JSON is gone, the pour is
fast, the masthead fits.

But the loop runs on text, not on the pictures. The garage table is
a **menu**, not a place: it shows seven dots, and every piece of
actual work — orders, buying, hiring, collecting — happens in text
sheets and text strips underneath it. The map is a **picture over a
list**: every node is drawn twice, as a pin and as a full text card,
and the player spends most of the visit scrolling the cards. The
minigames are the real centre of gravity (they are where AP, money
and loyalty actually move), and of the two, Flour is still the
weakest visual screen in the slice: a text ticket, mono numbers, and
an acceleration you can only learn about by reading a sentence or by
overshooting.

Three absences matter more than any polish gap. **Cat the Analyst
never appears** — the bible's co-protagonist, who is supposed to
teach the first minigame, has finished art sitting unused in
`public/art/` and zero references in `src/`. **The day's payoff is
a bullet list** — End Day, the most dramatic beat in the loop
(regulars move, workers produce, new orders arrive), is delivered
as a collapsible text summary the player has to scroll up to read.
And **the strategy is invisible** — tells, the long game of building
regulars, are communicated as two numbers (`loyalty 0 · tells 0/3`)
with nowhere showing what a tell *does*.

The aquarium is the clearest example of the gap between look and
loop: it is beautiful, interactive, purely visual — and it is a dead
end. It costs nothing, earns nothing, teaches nothing, and its own
screen announces "no fish live here yet." Vibe without fun or
strategy.

None of this is a rebuild. The fixes are mostly subtraction (delete
the card list, delete the ticket rows, delete the dead controls) plus
two pieces of new work that the slice is visibly shaped to receive:
Cat, and a real hard-rubbish scanning loop (§6). Ranked proposals in
§5.

---

## 1. What was verified FIXED since the last audits — not re-reported

Checked against current code; each of these earlier findings no
longer stands.

| Earlier finding | Status now |
|---|---|
| BAKED masthead clipped to "AK" at phone width (visual tour) | Fixed — `menu-door-img` letterboxes below ~1.14:1 (`src/screens/Menu.tsx`, `src/index.css`) |
| Map's two back links ran together (tour) | Fixed — two separate pills, `← Garage` / `← Menu` (`src/screens/WorldMap.tsx`) |
| Mixed typography, five typefaces (UX audit) | Swept — Fraunces display, Plus Jakarta Sans body, JetBrains Mono for numbers only; Special Elite / IBM Plex removed from the shared language (`docs/VERIFICATION.md`) |
| Flour result showed debug tables + raw JSON dump (tour, UX audit) | Fixed — `ResultPanel.tsx` rebuilt as one clean outcome card, no JSON, no band flags |
| Flour dark-slate prototype look (tour) | Fixed — reskinned warm brown, `bakery-worktop` |
| "Bread Dealer" / "Prototype" branding in Flour (UX audit) | Fixed — gone from Flour |
| Flour pour too slow / unpredictable ramp (tour) | Fixed — starts 60 g/s, doubles every 800 ms, caps 600 g/s (`src/game/config.ts`); pointer-capture fixed the finger-slide bug |
| Flour had no exit before submitting (UX audit) | Fixed in Salt ("Back to Garage" in order mode, `SaltBaggingGame.tsx`); Flour order mode still returns via the result panel only — see §3.4 |
| Salt's two-tap rule hidden in the drawer (UX audit) | Fixed — feedback strip now shows the rule |
| Salt ledger printed raw keys (`brining_salt 180u`) (UX audit) | Fixed — human labels (`BenchDrawer.tsx`, `GOOD_LABELS`) |
| Flour modifiers in the order path (UX audit) | Fixed — Flour order mode pours clean; Salt keeps its modifiers by Hamish's decision (8 Dec 2026, `docs/OPEN-QUESTIONS.md`) |
| Garage room bottom ~40% empty black, 2.6–3.1 viewports of stacked day loop (UX audit) | Superseded — tabs, then the war-room table; the room is gone |
| Map header silently unstyled (repo audit) | Fixed — `--color-paper` + `.plate` in `src/index.css` |
| Onboarding "Skip Intro" ~36 px tap target (UX audit) | Fixed — 44 px in the sweep |
| Salt/Flour/Hiring had no sticky Hud (UX audit) | Fixed — `<Hud>` renders on all six game screens (verified by grep: Garage, Map, Flour, Salt, Hiring, Aquarium) |
| Flour header overflowed at 360 px (mobile audit) | Fixed — wraps, 44 px controls |

---

## 2. The flow, step by step — SEE vs TOLD

### 2.1 Launch: video → still → still → door

- **SEE:** a 6-second video, then a still of the closed garage door,
  then a still of the closed garage door with BAKED painted on it,
  then the Menu — which *is* the closed garage door with BAKED
  painted on it. Three closed doors in a row.
- **TOLD:** "Tap to skip" on every step.
- **Job:** set the tone and hand over. One viewport each, by design.
- **Issues:** the video is the Grey.Filter ident — it names "THE NEW
  BASELINE VELOCITY", not Baked. Hamish directed it to be used
  anyway (8 Dec 2026); a new intro video is forthcoming and must not
  be swapped until it arrives (`docs/OPEN-QUESTIONS.md` #16). The
  repetition is the fixable part: the ext still and the logo still
  are the same image as the Menu door minus the paint. The launch
  shows the player the door three times before letting them open it.

### 2.2 Menu: the closed door

- **SEE:** the door art, lamp glow, drifting flour dust, a flour
  burst where the finger lands. The whole screen is the way in.
- **TOLD:** "TAP TO OPEN", one status line, "Day N · name" when a
  save exists. Minimal and right.
- **Job:** the title scene and the way in. One viewport. **This is
  the visual-first standard the rest of the game should meet.**
- **Issues:**
  - The **Music slider does nothing.** `Settings.music` exists, is
    validated and saved (`src/lib/menu-config.ts:28,34,43`), and is
    rendered as a slider (`src/screens/Menu.tsx`), but no code
    anywhere reads `settings.music` — there is no music system.
    A control that promises something the game doesn't have.
  - The "Lamp glow effect" checkbox is the `flourDust` setting —
    mislabelled; unchecking it kills the lamp glow, not dust.
  - The Load dialog is a file manager (`.baked.json` in/out). Fine
    as utility, but it is the only place the save is visible at all
    — the save itself is otherwise invisible (see §2.9).

### 2.3 Garage: the war-room table

- **SEE:** the table art, large (min 600 px wide in a pannable
  window, ~1.7× bigger at 360 px), seven hotspot dots with glyphs,
  hover zoom toward the pointed-at hotspot, pan by dragging.
- **TOLD:** a hint line ("Drag sideways to look around the table.
  Press and hold a spot — tap to go there."), Gaz's line, an orders
  strip (text rows), a "Last night" collapsible (text), an End Day
  button (text).
- **Job:** the hub — the garage map zone. The table is the menu.
- **Issues:**
  - **At rest the table says nothing.** Labels appear only on
    hover / hold / focus (`WarRoomGarage.tsx:165` — "Its label chip
    is the only one shown, so the table stays clean"). A first-time
    player sees seven unlabeled dots on a picture and must point at
    each one to learn what it is. The visuals aren't doing the
    talking; the pointing is. The oven, the map hill, the tank, the
    stalls are all *in the art* — but the art is a photograph of a
    tabletop, not a labelled diagram, and nothing in the art says
    "this is the oven, this is where today's baking lives."
  - **The day's work is all text below the table.** Orders are text
    rows ("Wesley · 500 g loaf · $18 · Leopold's Bakery"), buying
    is a text sheet with two big number cards, hiring is a text
    list, collectibles is a text list. The table is a picture you
    tap to open text. Compare Salt, where the tray *is* the game.
  - **Onboarding dims the thing it teaches.** The walkthrough
    covers the screen with a `bg-black/65` scrim (`z-45`) and puts
    a text dialog at the bottom; the focused hotspot gets only an
    outline (`.onboard-focus`, `src/index.css:311`) and
    `pointer-events-none`. The player reads about the table while
    the table is darkened behind a veil. A visual-first onboarding
    would spotlight, not dim.
  - **Onboarding still doesn't teach the loop.** Two steps:
    inventory → shop hotspot, map → map hotspot
    (`src/game/onboarding.ts`). No step bakes an order, no step
    ends a day, and Cat — who the bible says teaches the first
    minigame — has no step at all.
  - **The cat tip is a drawn glyph hiding the only rules.**
    `CAT_TIPS` (`src/game/onboarding.ts`) are the game's only rule
    explanations, and they hide behind poking a cat silhouette.
    The bible says no pet cat in the current direction; the garage
    has one anyway, as a glyph, not art. Meanwhile Cat the Analyst
    — a real person in the fiction, with finished full-body art —
    appears nowhere (see §3.1).
  - **Height is borderline, not proven.** `docs/VERIFICATION.md`
    estimates ~700 px on day 1, ~750 px with "Last night" open, and
    says the estimate is *over*. With three orders plus a summary,
    the garage likely scrolls on shorter phones. The one-viewport
    claim is unverified (see §7).
  - **After End Day, the news is above the button just tapped.**
    The summary renders above End Day, so the player taps End Day
    and must scroll up to read what happened — the UX audit's
    finding, still standing in the new layout.
  - The Hud's numbers (cash/salt/flour/AP) are repeated inside the
    Wholesaler sheet when it opens — the UX audit's "numbers appear
    twice" finding, surviving in sheet context.

### 2.4 Orders: text rows, no faces, no food

- **SEE:** nothing. Orders exist as text in the garage strip and as
  text rows in the Oven panel (`src/components/GaragePanels.tsx`).
  No loaf, no bag, no customer face.
- **TOLD:** name, weight, price, location, "Bake it".
- **Job:** today's work list. It works, but it is the least visual
  part of the loop — and it is the loop's trigger. The player never
  sees Wesley, Tony or Nigel except Wesley's portrait on a map pin;
  Tony and Nigel are initial discs. The order's location is a text
  link; the location itself is a picture the player has to go and
  look at.

### 2.5 Flour Pouring: the weakest visual screen

- **SEE:** the scale/vessel canvas, the band track, the pour button.
  The vessel filling *is* visual, and it is good.
- **TOLD:** a lot. The order ticket is a five-row table (Target,
  Tolerance, Accept Range, Fixed Sale Price, **Ingredient Ratio
  1.00**). The button says **"Hold to Pour (Space)"** — a keyboard
  key named on a phone. The ticket teaches the game's central skill
  in a sentence: "Feather it: the pour runs away fast — it doubles
  speed the longer you hold. Tap in short bursts to walk up to the
  line."
- **Issues:**
  - **The acceleration is invisible.** The pour starts at 60 g/s
    and doubles every 800 ms to a 600 g/s cap, but nothing on screen
    shows the rate — no thickening stream, no shaking vessel, no
    speed readout. The player learns the ramp by overshooting.
    The text is doing a job the visuals should do.
  - **"Ingredient Ratio 1.00" means nothing to a player.** It is a
    leftover of the prototype's config surface, sitting in a ticket
    a player reads before every pour.
  - **The result panel still points at a screen that no longer
    exists:** "The real orders are on the Today tab in the Garage."
    (`ResultPanel.tsx:147`). The tabs were replaced by the war-room
    in the evening of 8 Dec; this line was not updated.
  - **"Flour used" duplicates "Delivered"** — same number, two
    rows (`ResultPanel.tsx`, "What you poured" card).
  - The result is a second screenful below the game: pour, submit,
    scroll to the result. The outcome card itself is clean (the
    debug JSON is gone), but the flow is still game-then-scroll-
    then-result rather than one viewport with the outcome where the
    pour was.
  - No exit before submitting in order mode: the only way out of a
    Flour order is to pour and submit, or leave the route. (Salt
    got its pre-submit exit in the sweep; Flour did not.)

### 2.6 Salt Bagging: still the best screen — with one surviving trap

- **SEE:** the tray (piece size *is* weight), the baggie, the LCD,
    the gauge. The two-tap rule is a physical gesture (weigh, then
    bag). This is the visual-first standard.
- **TOLD:** the feedback strip (now correctly shows the two-tap
    rule), the Bench drawer.
- **Job:** bag 30 g of salt for Nigel. Fits about one viewport.
- **Issues:**
  - **The demo ledger still shows in order mode.** `BenchDrawer`
    renders the "Fulfillment Ledger" section unconditionally,
    including in a real order: `$0 · 0 settled · Trust deferred`,
    demo inventory ("Coarse sea salt · 30 units"), and a **"Restock
    Pantry & Reset Orders"** button (`BenchDrawer.tsx`) that resets
    a demo ledger which does not exist in the day loop. The UX
    audit flagged this; the sweep humanised the labels but did not
    remove the ledger from order mode. In order mode the drawer
    should show the real order and the real pantry (game salt), not
    a demo.
  - The "Controls" reference (drag vs two-tap) still lives at the
    bottom of the drawer — text teaching a visual gesture. It is
    also in the feedback strip now, which is the right place; the
    drawer copy is redundant.
  - The modifiers (Shaky Hands / Cheap Scale) are text toggles in
    the drawer. Hamish directed Salt to keep them (8 Dec 2026),
    so they stay — but they are the one place where a text toggle
    changes the physical feel of a visual game, and the player only
    finds them by opening the drawer.

### 2.7 World map: a picture over a list

- **SEE:** the hand-drawn map art, red pins, red string from Home
  Base to claimed turf, a CLAIMED stamp on scouted nodes, Wesley's
  portrait on his pin, order "!" badges, worker counts.
- **TOLD:** everything else — eight full text cards below the map
  repeating every node (glyph, accent, flavour line, "does" line,
  who is there), the Landmark Board, status lines, footer notes.
- **Job:** the second anchor zone — Gaz's turf board, the place
  where the player decides where to spend AP.
- **Issues:**
  - **Every node is still drawn twice.** Pins on the art *and*
    full cards underneath — the UX audit's core map finding, still
    standing. The Map | Places | Board tab proposal was never
    implemented. The map screen is still ~2.5 viewports tall at
    360 px (map ~460 px + status + checklist + 8 cards + footer).
    The player spends most of a map visit scrolling a list, not
    looking at the map.
  - **Unscouted nodes are "?" with no label.** The player must tap
    each one to learn what it is. The map art doesn't say what a
    place does; only the card text does. A turf board should show
    its turf.
  - **The Landmark Board hides its own numbers.** Until the
    Landmark is scouted, every row reads `? / 25` with a 0% bar
    (`ChecklistPanel.tsx`, `Row`). This is deliberate and
    bible-grounded ("the board hangs at the Landmark"), but under
    the visual lens it is a progress display that refuses to display
    progress — and it sits mid-scroll, below the map, where the
    player only finds it by scrolling.
  - **Three of the eight nodes do almost nothing.** South Markets,
    The Old Mill and Riverside Stalls: "Nothing to buy here yet;
    workers can be stationed." (`NodeSheet.tsx`). Auto Farm: "The
    farm is quiet for now." The map promises eight destinations and
    delivers four working ones (Leopold's, Hard Rubbish, Recruit,
    Landmark) plus three parking spots for workers.
  - **Filling the board earns nothing.** A full Landmark Board only
    "reports that Northsbury is next — not in this slice"
    (`ChecklistPanel.tsx`). No unlock, no reward, no visual change.
    The map's long-term goal is a sentence.
  - Pin positions were placed by eye and have never been visually
    verified on a real phone (see §7).

### 2.8 Hiring Pile: the most visually-led screen — with an undiscoverable gesture

- **SEE:** the desk scene (backdrop `garage-interior-2.webp`), the
  folder, paper resume cards with star pips, sealed dossiers with a
  pull-string, a sketched photo for 5-star candidates. The hiring
  decision is a physical act: swipe to keep or bin. This is the
  game's best visual storytelling.
- **TOLD:** almost nothing — and that is the problem. The start
  screen shows only "One shift a day · 2 AP · 7 resumes in the
  folder." **Nowhere on screen does it say how to play**: no
  "swipe right to keep, left to toss", and the sealed dossier's
  pull-string is hinted only by a string arrow glyph and
  `aria-label`s (`ResumeCard.tsx:111–211`, "Sealed dossier cover.
  Pull string to open."). A sighted player gets no instruction at
  all; the gesture is discoverable only by accident.
- **Job:** a 20-second hiring shift. Fits one viewport.
- **Issues:**
  - No exit mid-shift (UX audit finding, not addressed in the
    sweep): the only ways out are finishing, abandoning (the shift
    stays spent — engine rule), or leaving the route.
  - The hiring screen still runs its own visual language (`hp-*`
    classes, paper/ink palette, its own button system) while the
    rest of the game shares one. The sweep deliberately kept the
    paper charm; the drift is now confined to chrome, not type —
    acceptable, but it is still the only screen that doesn't share
    the Hud's visual family.
  - Hired workers never appear visually: no portrait, no station
    shown except the text "stationed at X" in the Desk panel. The
    map shows a worker-count chip on a pin. The people you hire are
    numbers (skill/rate) until they are a line of text.

### 2.9 End Day and save: the payoff is a bullet list

- **SEE:** nothing. End Day is a text button pinned at the bottom
  of the garage. The day transition — regulars move, workers
  produce, new orders arrive — is delivered as a "Last night"
  collapsible text list.
- **TOLD:** the summary lines ("Leopold's Bakery paid $12",
  "Wesley moved to…", "2 orders unfilled").
- **Job:** close the day and open the next. It works, and the engine
  behind it is sound — but the most dramatic beat in the loop has
  no visual at all. The player has to visit the map to *see* that
  anything changed. A day ending should look like a day ending
  (door closes, night falls, morning opens on the map with the
  regulars in their new places), not like a changelog.
- The save is invisible: localStorage, no feedback, no visual. The
  only visible save is the `.baked.json` export buried in the Menu's
  Load dialog. A player who loses their phone loses the bakery with
  no warning the game ever gave them.

### 2.10 Aquarium: beautiful, and a dead end

- **SEE:** eight glass tanks, Canvas2D water — ripples, bubbles,
  light rays, caustics. Tap to splash, drag the water, tap a tank
  to change its decor. Genuinely lovely, genuinely visual.
- **TOLD:** "Eight tanks of glass and water. No orders here, no
  cost — a quiet corner of the garage." And, at the bottom: "The
  tanks are empty for now — no fish live here yet."
- **Job:** none, by design — it is an optional side feature, and
  Hamish directed it in as such, overriding the bible's shelved
  Glass Palace for this feature only.
- **Issue:** judged as a loop element, it is vibe without fun or
  strategy. It costs no AP, earns no money, teaches no skill, and
  connects to nothing. The war-room table gives it a hotspot equal
  in weight to the Oven and the Map — and it leads to a screen that
  announces its own emptiness. The earlier browser report's claim
  of "8 tanks · 5 species" is **false** — the widget ships with
  `fish={[]}` and defines no species anywhere; do not repeat it.
  The aquarium is a room with no reason to return to it. Either it
  gains a reason (fish, care, display — a system, needing scope
  approval), or the hotspot should stop presenting it as a peer of
  the Oven.

### 2.11 The Desk: a panel that admits it isn't built

- **SEE:** text rows — name, role, skill/rate, verdict, Hire button;
  payroll as a text list.
- **TOLD:** "Ledger — not yet. The hiring half is real; the ledger
  and profile stats (bible §9) are not built yet."
  (`GaragePanels.tsx`, `DeskPanel`).
- **Job:** hire and station. It works. But the bible's Desk is the
  ledger and the profile — the place the player reads their own
  operation back — and it doesn't exist. The panel is honest about
  it, which is better than a fake, but the garage table's "Desk"
  hotspot opens a sheet that starts by apologising.

---

## 3. Issues, prioritised

### P0 — the loop doesn't revolve around the two zones

1. **The garage table is a menu, not a place.** All work happens
   in text sheets/strips below it (§2.3). The table's job is
   navigation; the day's job is text.
2. **The map is drawn twice and is ~2.5 viewports tall.** Pins +
   eight full cards; the tab proposal was never implemented (§2.7).
3. **The day's payoff is a bullet list.** End Day → "Last night"
   text, above the button just tapped (§2.3, §2.9).

### P1 — the visuals aren't doing the talking where they should

4. **Cat the Analyst never appears.** Finished art
   (`public/art/cat-character.webp`) unused; zero `src/` references.
   The bible's co-protagonist and first-minigame teacher is
   invisible, while the only rules in the game hide behind poking a
   drawn cat glyph that the bible says shouldn't exist (§2.3).
5. **Flour's acceleration is invisible and its ticket is a config
   dump.** No rate indicator; "Ingredient Ratio 1.00"; "(Space)" on
   a phone; stale "Today tab" line in the result; "Flour used"
   duplicates "Delivered" (§2.5).
6. **The table at rest says nothing.** Seven unlabeled dots; labels
   only on hover/hold/focus (§2.3).
7. **The strategy is invisible.** Tells show as `loyalty 0 ·
   tells 0/3` with nowhere stating what a tell does or what the
   next one unlocks. Wesley Tell 3 has no effect (no Instinct
   meter); Wesley Tell 2 is partial (no bonus-spending/extra-sale
   system); Nigel Tell 3 is an adapted stand-in. The long game of
   building regulars is communicated as two numbers.

### P2 — dead ends, dead controls, surviving traps

8. **The aquarium is a dead end** presented as a peer of the Oven
   (§2.10).
9. **Salt's demo ledger still shows in order mode**, with a
   "Restock Pantry & Reset Orders" button that resets nothing real
   (§2.6).
10. **The Music slider is a dead control**; the "Lamp glow effect"
    label is wrong (§2.2).
11. **The sealed dossier's pull-string is undiscoverable** — no
    on-screen instruction for the swipe or the pull anywhere in
    Hiring (§2.8). No mid-shift exit.
12. **Onboarding dims the table it teaches and never teaches the
    core loop** (no bake-an-order step, no Cat step) (§2.3).
13. **Half the map is parking.** Three South-Land nodes and Auto
    Farm do nothing except accept workers; a full Landmark Board
    earns only a sentence (§2.7).
14. **The Desk ledger doesn't exist** and its panel opens by
    apologising (§2.11).
15. **The launch shows the same closed door three times**, and the
    video names another game (Hamish-directed; new video
    forthcoming — do not swap) (§2.1).

### P3 — small, real, cheap

16. Orders have no faces and no food — text rows only (§2.4).
17. Hired workers never appear visually (§2.8).
18. The save is invisible (§2.9).
19. The Hud's numbers repeat inside the Wholesaler sheet (§2.3).
20. Tony and Nigel have no portraits — initial discs on the map.

---

## 4. Bible divergences, stated honestly

The bible is the source of truth; where the slice diverges, the
divergence is recorded, not silently "fixed".

- **Cat teaches the first minigame** (bible §11 / roles). No Cat
  step in onboarding, no Cat presence anywhere in the game.
- **"Choose customers and build them into regulars"** (bible §2).
  The slice gives one order per regular per day, no choice — the
  only decision is serve/skip plus precision.
- **No pet cat** (bible, art direction). The garage has a tip cat,
  as a drawn glyph.
- **Wholesaler is a Home Base tab** (bible §9). Now a hotspot panel
  — same function, different place. Acceptable, but record it.
- **Desk is ledger + profile** (bible §9). Not built; the panel
  says so.
- **Hard-rubbish finds** (bible §9): speaker, more accurate scale,
  walkie-talkies, two pieces combining into shelving (inventory
  capacity + flour-bricking minigame). Only the speaker exists.
- **Glass Palace shelved** (bible). Hamish overrode this for the
  aquarium feature only (8 Dec 2026) — recorded, bible not
  rewritten.
- **Wesley Tell 3** improves Instinct-meter accuracy by 30%.
  No Instinct meter exists, so the tell has no effect; its unlock
  text says so honestly.
- **Intro video** names another game. Hamish-directed; a new video
  is forthcoming.

---

## 5. Improvements, ranked

Each proposal states (a) the problem, (b) what changes — visual vs
UI vs system, (c) rough size, (d) what it must NOT break.

### 1. Kill the map's card list — pins + sheet only

- (a) The map is drawn twice and is ~2.5 viewports tall; the player
  scrolls a list instead of looking at the map (§2.7, issue 2).
- (b) **Visual + UI:** delete the eight `NodeCard`s; the drawn map
  *is* the list. Unscouted pins get a short label (name only) so the
  board shows its turf; the node sheet keeps the detail. The
  Landmark Board becomes a standing bar pinned to the map itself
  (or a single row under it), not a mid-scroll panel.
- (c) Screen pass.
- (d) Must not break: pin coordinates, scout/station engine calls,
  checklist math, the `?node=` deep link, the accessible fallback
  for the map art (keep a compact list for screen readers, not a
  second visual list).

### 2. Make the table carry the day — orders as tickets on the table

- (a) The garage table is a menu; the day's work is text below it
  (§2.3, issue 1).
- (b) **Visual:** orders become physical tickets — small cards
  pinned to the table edge or a ticket rail under the table, each
  showing the customer's glyph/face, the weight as a visual fill,
  and the price. Tapping a ticket goes to the minigame; the ticket
  flips to "settled" with the outcome. Stock becomes sacks/jars
  drawn on the table edge (flour sack empties as you pour). Start
  with the tickets; the stock visuals are a second step.
- (c) Screen pass (tickets); small win per visual after.
- (d) Must not break: `engine.settleOrder`, AP costs, order
  generation, save shape. No new economy.

### 3. Cat appears — wire the art that's already there

- (a) The co-protagonist is invisible; the only rules hide behind a
  cat glyph the bible says shouldn't exist (§2.3, issue 4).
- (b) **Visual:** use `cat-character.webp` — Cat delivers the
  onboarding (replacing Gaz's voice on the minigame step), Cat
  teaches the first Flour pour, and Cat's tips replace the cat-glyph
  poke. The glyph goes away or becomes Cat's portrait button.
- (c) Small win (art exists; it's wiring + copy).
- (d) Must not break: onboarding flow, bible roles (Cat handles
  minigames/Oven/Desk; Gaz handles map/scouting), the
  `cat-character.webp` vs `/art/cat.webp` distinction — do NOT wire
  Cat the character into the garage-cat animal path.

### 4. Flour: show the ramp, delete the config rows

- (a) The pour's central skill — feathering an accelerating pour —
  is invisible and taught only by a sentence; the ticket carries a
  meaningless row and a keyboard key; the result points at a dead
  tab (§2.5, issue 5).
- (b) **Visual + UI:** the pour stream thickens / the vessel shakes
  as the rate climbs (the rate becomes visible before the overshoot
  happens). Delete "Ingredient Ratio" from the ticket. Change
  "Hold to Pour (Space)" to "Hold to Pour". Fix the result line to
  point at the garage table, not the "Today tab". Merge "Flour used"
  into "Delivered".
- (c) Small win.
- (d) Must not break: the ±7.5% band, `engine.settleOrder`, the
  POUR_* TUNABLEs, the result settlement message.

### 5. Hard rubbish scanning — the new system (§6)

- (a) Hard Rubbish is a one-time tap; the Collectibles shelf says
  "No other finds exist yet"; the map has a node that dies after
  one visit (§2.7, issue 13).
- (b) **System + visual:** a repeatable, capped, visual dig — see
  §6.
- (c) New system (medium).
- (d) Must not break: the speaker find (already found stays found),
  save shape (new fields need validation like the rest of
  `store.ts`), settlement, the one-time nature of the speaker.

### 6. Show what the next tell does

- (a) The long game of building regulars is two numbers; the player
  can't see why loyalty matters (§2.7, issue 7).
- (b) **UI:** on the regular's pin sheet and in the Oven panel,
  one line under the loyalty count: "Next: Tell 2 at 3 serves —
  [what it does, in plain words]". Wesley Tell 3's line stays
  honest about waiting on the Instinct meter.
- (c) Small win.
- (d) Must not break: tell thresholds in `config.ts`, the
  settlement loyalty deltas, the adapted Nigel Tell 3.

### 7. End Day as a visual beat

- (a) The day's payoff is a bullet list above the button just
  tapped (§2.9, issue 3).
- (b) **Visual:** the door closes / night falls on the garage table,
  then morning opens on the map with the regulars in their new
  places and the new orders as tickets. The text summary becomes a
  caption under that morning view, not the view itself.
- (c) Screen pass.
- (d) Must not break: `engine.endDay` (Leopold's $12, speaker $3,
  worker production, regular movement, fresh orders), the save.

### 8. Delete the dead controls and the demo ledger

- (a) A slider that does nothing, a mislabelled checkbox, and a
  demo ledger with a reset button in a real order (§2.2, §2.6,
  issues 9–10).
- (b) **UI:** remove the Music slider until there is music (or wire
  it to a real music system — a new system, not a small win);
  relabel the flourDust checkbox to what it does; hide the
  Fulfillment Ledger section and "Restock Pantry & Reset Orders"
  in order mode (keep them in practice/demo mode, where the ledger
  is real).
- (c) Small win.
- (d) Must not break: settings save shape (`.baked.json` settings
  validation), the demo/practice modes, the real pantry (game
  salt) in order mode.

### 9. Teach the hiring gestures on screen

- (a) The swipe and the pull-string are never stated; the sealed
  dossier is discoverable only by accident (§2.8, issue 11).
- (b) **UI (one line):** on the hiring start screen, under the
  folder: "Swipe right to keep, left to toss. Sealed dossiers —
  pull the string to open." Add a mid-shift exit (Back to Garage)
  that abandons the shift — the engine already handles abandoned
  shifts staying spent.
- (c) Small win.
- (d) Must not break: the shift economy (2 AP, 1/day, 20 s), the
  pile persistence, `keepResumes`.

### 10. Spotlight, don't dim, the onboarding — and teach the loop

- (a) The walkthrough darkens the table it teaches and never
  teaches baking an order or ending a day (§2.3, issue 12).
- (b) **Visual + UI:** replace the full-screen scrim with a
  spotlight cut-out over the focused hotspot (the table stays
  visible); add a third step that ends on an order ticket ("Bake
  this one — Cat will show you how"), with Cat delivering it (see
  proposal 3).
- (c) Small win.
- (d) Must not break: the onboarding skip, reduced-motion handling,
  the hotspot geometry.

### 11. Give the aquarium a reason, or stop presenting it as a peer

- (a) A hotspot equal to the Oven leads to a screen that announces
  its own emptiness (§2.10, issue 8).
- (b) **System (needs scope approval) or UI:** either a small fish
  system (acquire/display fish — a new system, with costs and care
  defined, not invented here), or demote the hotspot: the Glass
  Palace becomes a quiet corner you visit from the table, not a
  destination with equal weight. Do not invent species, costs or
  care rules in a UI pass.
- (c) UI demotion: small win. Fish system: new system.
- (d) Must not break: the aquarium's costless, AP-free nature as
  built; the bible override (optional feature only).

### 12. Launch: one door, not three

- (a) The launch shows the closed door three times before the
  player opens it (§2.1, issue 15).
- (b) **Visual:** cut the ext still (the logo still *is* the Menu
  door); the sequence becomes video → logo still → Menu. When the
  new intro video arrives, re-check whether the still is needed at
  all.
- (c) Small win.
- (d) Must not break: the launch skip (returning players land on
  the Menu), reduced-motion handling, Hamish's direction that the
  Grey.Filter video stays until the new one arrives.

---

## 6. Hard rubbish scanning — proposal

Hamish named "hard rubbish scanning" as the *kind* of fun system the
game should have. What exists today is a single tap: scout Hard
Rubbish 01 (2 AP), find the speaker once, +$3/day forever, and the
node is dead. The Collectibles shelf then says "No other finds exist
yet." — a dead end wearing a hotspot.

### What it would be

A repeatable, capped, **visual** dig. The pile is a picture
(`public/art/locations/hard-rubbish.webp` already exists and is
wired to the node sheet) that the player pans and zooms, like the
war-room table. The pile shows **glints** — small visual hints, a
glint of metal, a corner of something — and the player chooses where
to dig. Each dig reveals a find or junk, drawn from a small table:

- **Common junk** (most digs): cosmetic clutter for the garage shelf
  — a chipped mug, a single thong, a VHS with no label. Display
  only; the shelf fills up visually, which is the reward.
- **Useful finds** (rare, one-time each, from the bible's recorded
  list): a more accurate scale, walkie-talkies (inspector
  detection, when inspectors exist), and **shelving parts — two
  combine into shelving**, which the bible already ties to inventory
  capacity and a flour-bricking minigame.
- **The speaker stays as it is**: the first dig that finds it is the
  existing one-time find; already-found stays found.

The strategy is *where to spend digs*, not whether to tap Scout
once. Glints are the information: a bright glint is more likely a
useful find, a dull glint is probably junk — so the player reads the
pile, chooses, and lives with the choice. That is the visual doing
the talking: the pile, not a loot table in text.

### What it costs the player

- **Digs are capped per day** (e.g. 3 digs/day free at the pile;
  further digs 1 AP each — TUNABLE). The cap is the whole design:
  without it, scanning becomes a grind that eats the day loop.
- Junk is worth $0–$1 if sold at all (or $0 — display only). Useful
  finds are one-time each and never repeat. Scanning must never
  print money and never replace buying from the Wholesaler.

### What it must not become

- **Not a gacha / loot-box loop.** No paid currency, no premium
  rolls, no rarity flashing, no "one more dig" pressure beyond the
  daily cap. The cap is a hard stop, not a purchasable refresh.
- **Not a second shop.** Finds are found, not bought; junk is not a
  currency.
- **Not a grind that replaces the day loop.** The pile is a side
  destination on the map, visited between orders — not a screen the
  player lives in.
- **Not a replacement for the bible's finds list.** Use the recorded
  finds (speaker, scale, walkie-talkies, shelving parts); don't
  invent a catalogue.
- **Not a text list.** If the finds live only in a list, the system
  has failed its own premise — the shelf on the garage table is the
  display, and it fills up visibly.

### What it replaces / extends

- Extends the one-time speaker find into a repeatable pile.
- Replaces the "No other finds exist yet" dead end.
- Gives the Collectibles hotspot a reason to exist, and gives the
  garage table a shelf that fills up — a visual record of the run.
- Later, the same scanning interaction is the natural home for new
  piles in new neighbourhoods (Northsbury's hard rubbish), so the
  system scales with the map instead of being a one-node trick.

### Size and constraints

Medium — a new system: a scannable pile view (pan/zoom over the
existing art, glint placement), a finds table with rarity, a
collection state (new save fields, validated like the rest of
`store.ts`), and the shelf display on the garage table. Must not
break: the speaker find, save shape, settlement, the one-time nature
of useful finds, or the AP economy (the dig cap is part of the
design, not a tuning afterthought).

---

## 7. Residuals — what could NOT be verified from code alone

Stated plainly; each of these needs a real phone, not another code
read.

1. **No real-phone play-through exists.** No full day loop has ever
   been watched on a real phone. Everything about feel in this
   report is inferred from code.
2. **Hotspot positions were placed by eye.** The war-room hotspot
   rects (`WAR_ROOM_HOTSPOTS` in `src/game/config.ts`) and the map
   pin coordinates were measured against the art by eye. Whether the
   oven hotspot actually sits on the brick oven, and whether the
   pins sit on the right places on the drawn map at 360 px, is
   unverified.
3. **The zoom/pan feel is untested on a real finger.** Drag-vs-tap
   at the 10 px threshold, the 1.12× hover zoom (which has no
   equivalent on touch — touch gets press-and-hold highlight
   instead), the ~12 ms haptic pulse and whether it fires, the
   300 px-tall window on a small phone — all unmeasured.
4. **The pour feel is untested on a real finger.** The ramp (60 →
   600 g/s) is verified in tests, but feathering by short taps on a
   real touchscreen — tap latency, how much a ~100 ms tap actually
   pours, whether the band feels fair — is unverified.
5. **The one-viewport claims are estimates.** Garage ~700 px day 1
   (`docs/VERIFICATION.md`, self-described as an over-estimate),
   map ~2.5 viewports, Salt ~1.05 viewports — all estimated from
   code heights at 360 px. Real rendering (fonts, safe-area insets,
   browser chrome, dynamic viewport on mobile Safari/Chrome)
   will differ.
6. **Onboarding legibility is unverified.** The scrim + dialog on a
   real phone, whether the focused hotspot is visible at all behind
   the scrim, whether the dialog covers the table — unmeasured.
7. **Sound and haptics can't be assessed from code.** The door
   rumble, the pour audio, the hiring sfx, the haptic pulse — all
   need ears and a hand.
8. **The aquarium was not watched in a browser by this audit.**
   The earlier browser report's "8 tanks · 5 species" claim is
   false per the code (`fish={[]}`, no species defined); the tank
   names and decor behaviour still need a real look.
9. **The war-room art on a real phone is unverified.** The table is
   a 1344×756 photograph shown in a 300 px-tall pannable window;
   whether the art reads as a war table or as a cropped photo at
   that size is a judgement that needs eyes on a phone.

---

## 8. What this audit did NOT do

- No `src/` file was changed; no behaviour changed; nothing was
  built. The only file written is this report.
- No new system was designed beyond the §6 proposal, which is a
  proposal, not a spec.
- No art was requested or generated. Two art gaps are noted for
  Hamish, not filled: Tony and Nigel portraits, and a canonical
  Cat/Gaz pose set with real transparency (the pose sheets have
  checkerboards baked in, not alpha).
- The "Gav" vs "Gaz" spelling question is still open (the sheet
  spells him "Gav"; the bible and the game say "Gaz").
- The forthcoming new intro video was not awaited or swapped in.

---

## Appendix — files referenced

- `src/components/WarRoomGarage.tsx` — table, hotspots, hint line,
  label-on-highlight, onboarding scrim
- `src/screens/GarageScreen.tsx` — orders strip, Gaz line, cat tip,
  End Day, "Last night"
- `src/components/GaragePanels.tsx` — Wholesaler / Oven / Rubbish /
  Desk panels; "Ledger — not yet"
- `src/screens/WorldMap.tsx` — map screen, card list, footer notes
- `src/components/map/DrawnMap.tsx` — pins, "?" unscouted nodes,
  red string
- `src/components/map/NodeSheet.tsx` — node detail, "The farm is
  quiet for now", "Nothing to buy here yet"
- `src/components/map/ChecklistPanel.tsx` — Landmark Board, `? / N`
  locked rows
- `src/minigames/flour-pouring/FlourPouringGame.tsx` — ticket,
  "Hold to Pour (Space)", "Feather it"
- `src/minigames/flour-pouring/components/ResultPanel.tsx` — outcome
  card, stale "Today tab" line (:147), "Flour used" duplicate
- `src/minigames/salt-bagging/SaltBaggingGame.tsx` — feedback strip,
  order-mode exit, demo ledger wiring
- `src/minigames/salt-bagging/components/BenchDrawer.tsx` —
  unconditional Fulfillment Ledger, "Restock Pantry & Reset Orders"
- `src/minigames/hiring-pile/HiringPileGame.tsx` — start screen, no
  instruction line, no mid-shift exit
- `src/minigames/hiring-pile/ResumeCard.tsx:111–211` — sealed
  dossier, aria-labels only
- `src/screens/Menu.tsx` — Music slider, flourDust / "Lamp glow
  effect" label
- `src/lib/menu-config.ts:28,34,43` — `music` setting, validated,
  never read
- `src/game/onboarding.ts` — 2 steps, no Cat step, `CAT_TIPS`
- `src/components/LaunchSequence.tsx` — video → ext → logo
- `src/components/IntroVideo.tsx` — Grey.Filter video
- `src/screens/AquariumScreen.tsx` — "The tanks are empty for now"
- `src/game/config.ts` — `WAR_ROOM_HOTSPOTS`, POUR_* rates, TUNABLEs
- `public/art/cat-character.webp` — finished art, zero `src/`
  references
- `docs/AUDIT-UX-2026-12-08.md`, `docs/VERIFICATION.md`,
  `docs/OPEN-QUESTIONS.md`, `docs/GARAGE-HUB-REPORT.md` (superseded),
  `docs/bible/Gaz_and_Cat_Presents__Baked.pdf`
