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

## Observed results

- Title → Garage transition loaded successfully.
- Garage UI exposed Day, cash, salt, flour, AP, heat, orders, Rest, and End Day controls.
- Wesley settlement displayed `$18` earned, flour consumption, overfill waste, loyalty, heat, and Tell 1 unlock.
- Tony rejection displayed no sale and no ingredients used.
- End Day advanced from Day 1 to Day 2 exactly once.
- Day 2 showed fresh orders, `6 AP`, `Heat 3`, updated regular locations, a readable “Last night” summary, and three new resumes.
- No browser console errors were observed during the run.

## Evidence boundaries

This is automated browser interaction using the real rendered controls and state transitions. It is not a human playtest. It did not complete every minigame variant or verify the map visually on a physical phone. The salt-bagging UI and a successful in-band Tony order remain outside this run.

## Repository verification

- `npm run lint`: PASS.
- `npm test`: PASS, 113 tests.
- `npm run build`: PASS.

## File registration

| File | Purpose | Systems touched | Date | Status | Verification checks |
|---|---|---|---|---|---|
| `docs/BROWSER-DAY-LOOP-2026-12-09.md` | Automated browser evidence for the Garage/day transition | Documentation/process only | 2026-12-09 | COMPLETE FOR SCRIPTED RUN | fresh-bake flow; two order outcomes; Day 1 → Day 2; console checked; production commands pass |
