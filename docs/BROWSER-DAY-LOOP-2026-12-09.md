# Automated browser day-loop simulation

Run date: 2026-12-09. The Baked app was served through Vite on port 3000 and opened in the sandbox browser at the forwarded HTTPS URL.

## Flow exercised

1. Started a fresh bakery from the title screen.
2. Entered the Garage and dismissed onboarding.
3. Opened Wesley's Flour Pouring order.
4. Used the real Hold to pour control and submitted an overfilled order.
5. Returned to the Garage and confirmed cash, flour, AP, heat, and settled-order UI updates.
6. Opened Tony's Flour Pouring order.
7. Submitted an under-band order and confirmed the rejection result.
8. Returned to the Garage and clicked End Day once.
9. Confirmed the Day 2 state, fresh orders, AP reset, regular movement, missed-order summary, heat change, and resume-folder refresh.
10. Opened the World Map, opened the Hard Rubbish 01 node sheet, and completed scouting. The node became claimed, AP fell from 6 to 4, heat rose from 3 to 4, and the speaker collectible was awarded.
11. Returned to the Garage, opened Tony's Day 2 flour order, completed a real hold-to-pour interaction, and submitted an under-band result.
12. Opened The Desk. The hiring sheet was reachable and reported one hiring shift, but no resumes were available to run in that sheet despite the day summary reporting resumes in the folder.
13. Closed The Desk, used Rest, and confirmed AP 2 → 1 and heat 4 → 1.
14. Clicked End Day 2 once and confirmed the Day 3 Garage loaded with `$71`, `6 AP`, `Heat 6`, fresh orders, the speaker's `$3/day` income, and the Day 2 missed-order summary.

## Observed results

- Title → Garage transition loaded successfully.
- Garage UI exposed Day, cash, salt, flour, AP, heat, orders, Rest, and End Day controls.
- Wesley settlement displayed `$18` earned, flour consumption, overfill waste, loyalty, heat, and Tell 1 unlock.
- Tony rejection displayed no sale and no ingredients used.
- End Day advanced from Day 1 to Day 2 exactly once.
- Day 2 showed fresh orders, `6 AP`, `Heat 3`, updated regular locations, a readable “Last night” summary, and three new resumes.
- The map route and a West node sheet were responsive. Scouting Hard Rubbish 01 updated the map and ledger state without stale UI.
- The Desk route was responsive, but its sheet said “No resumes yet” while the Garage day summary said three new resumes landed in the folder. This is a consistency issue to review, not a canon decision.
- Rest and End Day 2 were responsive; the app reached Day 3 exactly once and preserved the expected ledger/heat summary.
- No browser console errors were observed during the run.

## Evidence boundaries

This is automated browser interaction using the real rendered controls and state transitions. It is not a human playtest. It did not complete every minigame variant or verify the map visually on a physical phone. The salt-bagging UI, a successful in-band order, a completed hiring shift, and South-Land canon remain outside this run.

## Repository verification

- `npm run lint`: PASS.
- `npm test`: PASS, 113 tests.
- `npm run build`: PASS.

## File registration

| File | Purpose | Systems touched | Date | Status | Verification checks |
|---|---|---|---|---|---|
| `docs/BROWSER-DAY-LOOP-2026-12-09.md` | Automated browser evidence for the Garage/day transition | Documentation/process only | 2026-12-09 | COMPLETE FOR SCRIPTED RUN | fresh-bake flow; three order outcomes; map/node scouting; Desk; Rest; Day 1 → Day 2 → Day 3; console checked; production commands pass; resume-sheet inconsistency recorded |
