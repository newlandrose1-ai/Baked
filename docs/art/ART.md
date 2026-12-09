# Art — what was supplied 8 Dec 2026

Eight images, uploaded as a batch. Originals are preserved untouched
in `docs/incoming/art/`; web-ready WebP copies live in `public/art/`.
Total: 7.0 MB originals → ~1.1 MB WebP.

## The files

| Uploaded | In `public/art/` | Size | What it is | Wired in? |
| --- | --- | --- | --- | --- |
| `Gaz.png` | `gaz.webp` | 1536×1024 | Gaz character sheet: 4-direction walk sprites (32×48 px, 6 frames each), 5 portraits (128×128 px) — Default, Vibing, Stoned Grin, Listening, Laughing. Palette + silhouette included. | **Yes** — GarageScreen avatar |
| `Cat_lock.jpg` | `cat-character.webp` | 864×1152 | Cat the Analyst, full-body: blonde, black dress, satchel, sneakers, on a hot-pink background. | **No** — no component takes a full-body Cat yet; see below |
| `Garage_Ext.jpg` | `garage-interior.webp` | 1376×768 | Open garage viewed from outside: neon OPEN, couch, motorbike, bread shelves, glass tanks on a blue tarp, covered car. | **Yes** — GarageScreen backdrop |
| `Garage_Title.jpg` | `garage-title.webp` | 1920×1019 (downscaled from 5096×2704) | Closed roller door with BAKED painted across it. | No — no title screen exists yet; bible §11's closed-garage title scene is the intended home for it |
| `Garage_Hero.jpg` | `garage-hero.webp` | 1376×768 | Closed roller door, no title. Same scene as the title shot minus the paint. | No |
| `Garage_Interior.jpg` | `garage-interior-lounge.webp` | 1376×768 | Garage interior from inside: motorbike, couch, coffee tables, workbench, open door to the driveway on the right. | No |
| `Garage_Interior_2.jpg` | `garage-interior-oven.webp` | 1376×768 | Garage interior, oven angle: double oven, bread racks, flour sacks, workbench, covered car in the foreground. | No |
| `1796704326436.jpg` | `stings/gaz-cat-power-up.webp` | 864×1152 | Four-panel anime sting: Gaz and Cat powering up with lightning auras; Cat holding sticker cards, Gaz holding a walkie-talkie. | No — sting candidate only; bible §12 says the sting list needs reconciliation before implementation |

## Gaz sheet — the crop that matters

GarageScreen crops Gaz's "Default" portrait out of the sheet with
`SheetCrop`. The constants it arrived with assumed a 960×640 sheet
and a 187×187 rect at (8,350) — wrong for the supplied sheet, which
is 1536×1024. The Default portrait was located by measurement
(bbox 8,540–203,942 in 0–1000 coordinates → 12,553–312,965 px) and a
300×300 square crop at (12,553) was checked visually: it is the
Default face, head and shoulders, not cut off. The constants in
`src/screens/GarageScreen.tsx` were updated to
`sheet {1536, 1024}, rect {x: 12, y: 553, w: 300, h: 300}`.

The other four portraits (Vibing, Stoned Grin, Listening, Laughing)
and the walk sprites are in the same sheet and are not cropped yet —
no component asks for them. When one does, measure the rect the same
way instead of guessing from the 960×640 assumption.

## The two name / identity mismatches — do not paper over

1. **Gav vs Gaz.** The sheet's title reads "Gav — The Good Vibes"
   and its quote is "Easy, mate… grab a scroll and have a yarn." —
   the same line GarageScreen uses for Gaz. The bible, the game title
   and GarageScreen all say "Gaz". Hamish confirmed 9 Dec 2026: it is
   always "Gaz". The sheet's title text still reads "Gav" in the art
   pixels — that needs an art re-supply to fix; in-game only the
   Default portrait crop is ever shown, so no "Gav" reaches the
   player.

2. **Cat the character vs the garage cat — RESOLVED 9 Dec 2026.**
   Hamish directed the tip-giving garage cat widget removed from
   GarageScreen, ahead of Cat the character replacing it. The widget
   (a drawn SVG silhouette that gave tips when poked) is gone; the
   `CAT_TIPS` data went with it. `/art/cat.webp` still does not exist
   and is no longer expected — `Cat_lock.jpg` is Cat the Analyst, a
   woman, full-body, stored as `cat-character.webp` and deliberately
   NOT wired as the animal. The bible (§12) says "no pet cat is in
   the current direction", which now matches the build.

## Still missing

- Menu art (`menu-ui.png`) — the stub in `src/assets/` still points
  at a prototype image.
- Map art / location images — except Hard Rubbish 01, below.

---

## Second batch — stings, sprites and intro video (8 Dec 2026, 18:20)

Originals in `docs/incoming/art/` (images) and
`docs/incoming/video/` (video); WebP copies in `public/art/` and
`public/video/intro/`.

### Intro video — wired in as the launch intro 8 Dec 2026

`public/video/intro/grey-filter-presents.webm` — 6.0 s, 640×360,
VP9, **no audio**. Frames checked at 0 s, 2 s, 4 s and 5.9 s: it is
one title card, fading in, that reads

> GREY.FILTER PRESENTS — THE NEW / BASELINE VELOCITY

with a red/black knife graphic. No Baked, no Gaz, no Cat, no bread
anywhere in it. The bible's opening flow (§11) does start with a
"Grey.Filter intro", so a Grey.Filter card is the right *kind* of
thing — but this one names a different project, "The New Baseline
Velocity". Hamish directed it to be used as the launch intro anyway
(8 Dec 2026), so it is wired in: `src/components/IntroVideo.tsx`
plays it once per page load before the Menu, skippable by tap or
Escape, and skipped entirely for reduced-motion users. A poster
frame is saved alongside it as
`grey-filter-presents-poster.webp`. The title mismatch stands — if
a corrected video arrives, swap the file and nothing else changes.
The next beat in the flow, the closed-garage title scene
(`garage-title.webp`), is now wired in as step 3 of the launch
sequence (see below).

### Launch sequence — wired in 8 Dec 2026

`src/components/LaunchSequence.tsx`, played on app launch when the
app opens at `/`, then lands in the Garage (with its onboarding
walkthrough) via `navigate('/garage', { replace: true })` so the
back button does not replay it. Deep links skip it. Steps, all
tap-to-skip, ~15 s at most:

1. Intro video — `IntroVideo.tsx` (6 s Grey.Filter video)
2. Garage ext — `garage-hero.webp`, closed door, no title (2.2 s)
3. Garage ext logo — `garage-title.webp`, BAKED on the door (2.5 s)
4. Garage open transition VFX — **no door-opening clip was
   supplied**, so this is a CSS lift: the title shot slides up like
   a roller door (`door-lift` in `src/index.css`, 1.5 s) to reveal
   the open garage underneath. If a real clip arrives, swap this
   step for it.
5. Garage interior — `garage-interior.webp` (2.2 s)
6. Onboarding — GarageScreen's walkthrough (inventory, then map),
   which starts at step 0 by default.

Reduced-motion users skip the whole sequence. It plays on every
launch for now: there is no save system yet, so there is no
"returning player" state to skip it for — see open question #19.

### Transition stings — wired in (9 Dec 2026)

| File | What it is |
| --- | --- |
| `stings/gaz-motorbike-start.webp` (864×1152, 4 panels) | Gaz on the Honda: "PUTT… cough", "…click…", "STOMP! CHUG-CHUG-", "FWOOOOOSH!!!" — a start-the-bike sequence. |
| `stings/gaz-cat-power-up.webp` (from the first batch) | Gaz and Cat powering up with lightning auras. |
| `stings/dice-rattle.webp` (864×1152, 4 panels) | Gaz and Cat rolling dice over the war-game table, "RATTLE!" SFX, d20s showing 20 and a 1, hot-pink background. A ready-made sting in the same format as the existing 4-panel stings. |
| `stings/cat-on-phone.webp` (1439×2048) | Cat full-body, phone to her ear, black dress, hot-pink background. |
| `stings/cat-checking-orders.webp` (896×1200) | Cat full-body, looking down at her phone, hot-pink background. |
| `stings/gaz-welding-blast.webp` (2048×1825) | Gaz in a welding mask with a blowtorch, huge cyan-white light burst, Cat shocked, her phone flying. |
| `stings/gaz-welding-back.webp` (2048×1578) | Same blast from behind Gaz, mask up, blowtorch sparking, Cat shocked on the right. Second angle of the same moment. **Not wired** — kept as the spare angle; the blast sting uses `gaz-welding-blast.webp`. |

The player is `src/components/StingOverlay.tsx`. It is now wired
in — `App.tsx` shows the mapped sting on route change, on top of
the newly mounted screen, for `STING_DURATION_MS` (2000 ms,
TUNABLE in `src/game/config.ts`), skippable by tap/click or
Escape, never on first load / launch intro, never under
prefers-reduced-motion. The mapping is the single source of truth
(`ROUTE_STINGS` in `src/game/config.ts`, open question #15
resolved 9 Dec 2026):

| To | Sting |
| --- | --- |
| `/` (menu) | `gaz-cat-power-up.webp` |
| `/garage` | `cat-on-phone.webp` |
| `/map` | `dice-rattle.webp` (scouting is a gamble) |
| `/minigames/flour`, `/minigames/salt` | `gaz-welding-blast.webp` (heat, going all-out) |
| `/minigames/hiring` | `cat-checking-orders.webp` (Cat the Analyst runs the Desk) |
| `/minigames/aquarium` | No sting — nothing fits yet, do not force one. |

### Sprite sheets — Cat (3 sheets, all 1024×1024)

Same character as `cat-character.webp` (black dress, satchel, sneakers).

| File | Grid | Poses |
| --- | --- | --- |
| `sprites/cat-poses-1.webp` | 3×2 = 6 | Front, walk, back, run, crouch, wave |
| `sprites/cat-poses-2.webp` | 5×2 = 10 | Front, walk, back, run, side, front, phone photo, phone, crouch, crouch |
| `sprites/cat-poses-3.webp` | 4×3 = 12 | Front, walk, run, back, side walk, side walk, front, side, kneel, sit, lying down, crouch |

### Sprite sheets — Gaz (3 sheets, all 1024×1024)

Same character as `gaz.webp` (Nirvana tee, apron, leopard pants,
boots, choker) — full-body anime poses, not the chibi pixel sprites
on the Gaz character sheet.

| File | Grid | Poses |
| --- | --- | --- |
| `sprites/gaz-poses-1.webp` | 4×2 = 8 | Front, walk, run, sword attack, fighting crouch, bent over, jump, flex |
| `sprites/gaz-poses-2.webp` | 3×3 = 9 | Front, walk, run, flex, dance/kick, kick, crouch, wide stance, lean |
| `sprites/gaz-poses-3.webp` | 4×4 = 16 | Front, walk, back, run, punch, block, kick, stance, crouch, jump, kick, leaning on wall, holding a bottle, holding a knife, sitting on a stool, collapsed on the floor |

### Sprite sheets — read this before using them

1. **No transparency.** All six sheets are JPGs with a white /
   light-grey checkerboard *baked into the image*. That is not an
   alpha channel. Dropped straight into the game, the checkerboard
   will show as a background. For in-game use they need to be
   re-exported as PNG with real transparency (or background-removed).
   Do not treat the checkerboard as transparency.
2. **Three generations, not one sheet.** Cat has 3 sheets and Gaz has
   3, with overlapping poses (three different "front" poses for each,
   three different crouches for Cat, and so on). There is no single
   canonical sheet yet. Pick the canonical poses — or confirm one
   sheet per character — before building an animation system on them.
3. **No animation system exists yet.** The sheets are stored and
   catalogued. Nothing in `src/` reads them.

### Wesley — identified 8 Dec 2026

`characters/wesley.webp` (864×1152, single full-body pose on the
same hot-pink background as the stings): a bearded man with glasses,
a doodled cap, a black sweatshirt with gold hieroglyph-like text,
black shorts, white socks, Nike sneakers, a green duffel bag and a
phone in his hand. Hamish identified him as **Wesley — The Third
Eye**, one of the three starting regulars (bible §7). Wired into the
Map as the first entry in `src/lib/map/portraits.ts`
(`wesley: '/art/characters/wesley.webp'`), which WorldMap preloads.
Tony and Nigel have portraits now — see below.

**Update, evening 8 Dec 2026 (Hiring Pile v2 supply):** the zip
included a second Wesley render — a full character sheet,
`characters/wesley-sheet.webp` (1024×1024, same man: doodled cap,
glasses, black sweatshirt, green duffel, phone; 5 labelled portrait
expressions, overworld sprites, silhouette, palette, detail
panels). The **DEFAULT** portrait was cropped out of it — rect
(306, 350)–(438, 516) of the 1024×1024 sheet, checked visually
(full cap, full face, no header text, no neighbouring figure) —
as `characters/wesley-default.webp`, and the map pins now use that
crop instead of the full-body render. The full-body
`wesley.webp` is kept, not deleted. The other four expressions
(ORDERING / KNOWING / EXCITED / LOYAL) are in the sheet and are
not cropped yet — no component asks for them; measure the rect
the same way when one does.

### Tony and Nigel — portraits wired 9 Dec 2026

Hamish supplied both sheets 9 Dec 2026 (see `docs/OPEN-QUESTIONS.md` #8).

**Tony** — `characters/tony.webp` (944×946; the supplied 945×2048 phone screenshot with its black bars stripped, content y 551–1496). Full sheet: "TONY ♥ THE TAPEMEASURER", "Sharp tongue. Sharper tape measure.", overworld sprites (S/E/N/W), 5 portraits (DEFAULT / BANTERING / MEASURING / UNIMPRESSED / WARM), palette, detail panels. The **DEFAULT** portrait was cropped (285, 888)–(413, 1016), 128×128, checked visually, as `characters/tony-default.webp` — the map pin portrait.

**Nigel** — `characters/nigel.webp` (1536×1024, same layout as Gaz's sheet). Full sheet: "Nigel — The Crackhead", "Feral frontman energy. Unblinking stare. One spark away from igniting.", "Don't touch the proving drawer.", overworld sprites (4 directions × 6 frames), 5 portraits (Default / Manic / Paranoid / Snarl / Zoned Out), palette, silhouette. The **Default** portrait was cropped (12, 536)–(312, 836), 300×300, checked visually, as `characters/nigel-default.webp` — the map pin portrait.

Epithet note: the sheets title Tony "THE TAPEMEASURER" and Nigel "The Crackhead", while the handover (§13.2/§13.3) and `config.ts` say "The Tapemeasure" / "Plays the Game". The portraits are wired regardless; the epithets in code are unchanged until Hamish confirms which titles are canon.

**Gaz full-body (supplied the same day, no home yet):** `docs/incoming/art/gaz-fullbody.jpg` (1365×2048) — Gaz standing full-body on the same hot-pink background as the stings (Nirvana tee, apron, leopard-print pants, boots). Stored only; nothing references it. Needs Hamish to say where it belongs (menu, garage, a sting, or spare).

---

## Hiring Pile v2 art — 8 Dec 2026 (evening)

From `docs/incoming/hiring-pile-v2/hiring-pile_2_ivep.zip` (AI Studio
export, 25.8 MB). Nine files in its `public/assets/aistudio/`; the
zip's `.aistudio` log media are generation intermediates — 9 of
their md5s match the public set, so they are not catalogued
separately. Deduplicated against `public/assets/aistudio/` first
(by md5).

| Uploaded | In `public/art/` | Size | What it is | Wired in? |
| --- | --- | --- | --- | --- |
| `Bakery_Shop_74d06911.png` | — (duplicate) | — | md5-identical to the existing `public/assets/aistudio/download_8_74d06911.png`. Skipped. | No |
| `Garage_Interior_2_9019ec48.jpg` | `garage-interior-2.webp` | 1376×768 | Garage interior with oven, bread racks, BAKERY / OPEN / FRESH neon. A distinct render from the wired `garage-interior.webp`. | **Yes** — the Hiring Pile desk scene's room backdrop (`hp-room-backdrop` in `hiring-pile.css`); v2's scene was built against this render, so the URL was re-pointed from the aistudio JPG to this WebP. |
| `1796435234066_aaa5b9ab.jpg` | — (catalogued only) | 1376×768 | Garage interior from inside: motorbikes, sofa, neon OPEN/Beers, glass tanks. Same scene family as `garage-interior.webp`, but that one is viewed from outside through the open roller door, which is the correct view for the Garage screen (bible §9). | No |
| `1796435640201_da7a334f.jpg` | — (catalogued only) | 1376×768 | Closed grey roller door with a covered car and glass tanks on a tarp. The tanks echo the shelved Glass Palace aquarium idea, but Glass Palace is shelved and the door has no BAKED painted on it, so it cannot replace `garage-title.webp`. | No |
| `Hard_Rubbish_1_45fe5667.png` | `locations/hard-rubbish.webp` | 2048×1152 → WebP 382 KB | Suburban street at sunset with a hard-rubbish pile on the nature strip: mattress, fridge, sofa, oven, TV. Unambiguously the Hard Rubbish 01 location. | **Yes** — the Hard Rubbish 01 node sheet image (`LocationDef.image`, rendered in `NodeSheet.tsx`). |
| `Middle_Class_e52ace69.png` | — (catalogued only) | — | Suburban street at sunset, brick houses and a café, no people. No clear node mapping. | No |
| `Wesley_35514bcc.jpg` | `characters/wesley-sheet.webp` + `characters/wesley-default.webp` | 1024×1024 | Full Wesley character sheet (see "Wesley" above): 5 labelled portrait expressions, overworld sprites, silhouette, palette, detail panels. Same man Hamish already identified; a different render from `wesley.webp`. | **Yes** — the DEFAULT portrait crop (`wesley-default.webp`) is the map pin portrait. The sheet itself is stored, not displayed. |
| `improved-isometric-illustrated-town_b3c0e09b.jpg` | — (catalogued only) | 1280×720 | The same base art as the wired `public/art/map.webp` (same parchment town, no red pins/string), with a Grok watermark bottom-right. | No — `map.webp` stays. |
| `war-room-garage.jpg` (supplied 8 Dec 2026 evening as `13177_0_4qwv.jpg`) | `garage-war-room.webp` | 1344×756 → WebP 235 KB | Garage interior with a tabletop war-game diorama: brick oven (top-left of the table), radio-mast hill, glass fish tank with green water (centre-right), market stalls + barrels (bottom-centre), couch corner (bottom-right), papers + dice (left), toy soldiers, a tank, dice, a tape measure — plus the garage around it (neon OPEN signs, bread shelves, motorbike, covered car, glass tanks by the door, roller door top-right). Hamish directed it to replace the tabbed garage and the SVG room as the menu surface. | **Yes** — the garage menu surface (`WarRoomGarage.tsx`, hotspots at % rects in `WAR_ROOM_HOTSPOTS`). |
| `1796435275915_9019ec48.jpg` | — (duplicate) | — | Byte-identical to `Garage_Interior_2_9019ec48.jpg` (same md5). Skipped. | No |

No image in this batch was wired as a portrait for anyone Hamish
has not identified, and no existing wired art was replaced without
a reason: the Wesley pin changed only because the new DEFAULT
crop verified cleanly by eye, and the garage-interior-2 backdrop
is the render v2's own scene was built against.

## Third batch — transition stings + pose sheets (9 Dec 2026)

Seven JPGs supplied 9 Dec 2026 for the anime page transitions
(Hamish: ~2 s stings, a character going all-out on a mundane
thing). Originals preserved in `docs/incoming/art/` under their
supplied filenames. Five converted to WebP q82 and wired as
transition stings (see "Transition stings" above); the two pose
sheets are duplicates of sheets already stored — catalogued only.

| Supplied file | In `public/art/` | Size | What it is | Wired in? |
| --- | --- | --- | --- | --- |
| `12775_19_pvye.jpg` | `stings/dice-rattle.webp` | 864×1152 → WebP 272 KB | 4-panel manga page: Gaz and Cat rolling dice over the war-game table, "RATTLE!" SFX, d20s showing 20 and a 1, hot-pink background. | **Yes** — `/map` sting. |
| `12759_20_tlh7.jpg` | `stings/cat-on-phone.webp` | 1439×2048 → WebP 85 KB | Cat full-body, phone to her ear, black dress, hot-pink background. | **Yes** — `/garage` sting. |
| `12760_21_turk.jpg` | `stings/cat-checking-orders.webp` | 896×1200 → WebP 42 KB | Cat full-body, looking down at her phone, hot-pink background. | **Yes** — `/minigames/hiring` sting. |
| `12757_22_qzi0.jpg` | `stings/gaz-welding-blast.webp` | 2048×1825 → WebP 210 KB | Gaz in a welding mask with a blowtorch, huge cyan-white light burst, Cat shocked, her phone flying. | **Yes** — `/minigames/flour` and `/minigames/salt` sting. |
| `12756_23_bmdk.jpg` | `stings/gaz-welding-back.webp` | 2048×1578 → WebP 154 KB | Same blast from behind Gaz, mask up, blowtorch sparking, Cat shocked on the right. | No — spare angle; the blast sting uses `gaz-welding-blast.webp`. |
| `12753_24_ryu5.jpg` | — (duplicate) | 1024×1024 | Gaz pose sheet, 4×4 = 16 poses (front, walk, back, fighting stance, punch, block, kick, crouch, jump, leaning on wall, holding a bottle, holding a knife, sitting on a stool, collapsed on the floor). Same image as the stored `sprites/gaz-poses-3.webp` — pose-for-pose identical, PSNR ~42 dB against it (re-encode noise, not a new render). Checkerboard baked in, no transparency. | No — catalogued only; the stored sheet is already covered by the sprite-sheet rules above. |
| `10724_25_iv61.jpg` | — (duplicate) | 1024×1024 | Cat pose sheet, 4×3 = 12 poses (front, walk, run, back, side walk, side walk, front, side, kneel, sit, lying down, crouch). Same image as the stored `sprites/cat-poses-3.webp` — pose-for-pose identical, PSNR ~42 dB against it. Checkerboard baked in, no transparency. | No — catalogued only; same as above. |
