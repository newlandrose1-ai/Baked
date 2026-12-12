# Baked open decisions

Created 2026-12-09 for staged Prompt Chain Step 2. This repository-facing register mirrors the live Google Sheet `Decisions and blockers` tab and current audit notes. The Google Sheet remains the operational register. Updated 2026-12-12 with the user-directed South-Land bakery scope.

## High-impact decisions still OPEN

| ID | Decision | Why it matters | Safe automation rule |
|---|---|---|---|
| DEC-101 | Exact starting money after the provisional $50 | Changes early purchases and survival | Preserve the current tunable value; do not retune without approval |
| DEC-102 | Under-green-band accept/reject chance and boundary behavior | Changes order precision outcomes | Preserve the current tested/tunable behavior and record any experiment |
| DEC-103 | Final AP economy and action-cost table | Changes scouting, service, staffing, supplies, and pacing | Treat current values as tunable baseline, not final canon |
| DEC-104 | South-Land node design and bakery-sale details | Changes vertical-slice map scope and the daily sale loop | Preserve the user-directed bakery role and sale rules; keep unspecified details open; do not imply planned behavior is implemented |
| DEC-105 | Northsbury and Eastern Fields content and regular placement | Controls MVP scope | User directed five Northsbury roles (bakery, hard rubbish, Landmark, passive resource, deployable recruit); only that role set is implemented. Exact names, placements, reward/effect values and regular placement remain provisional/open; do not add Eastern Fields content. |
| DEC-106 | Recruit-location interaction and worker-output formulas | Controls recruitment economy | Preserve current implemented flow and keep formulas tunable |
| DEC-107 | Loan repayment terms | Controls failure/economy rules | Launch-only; do not implement until scope is reopened |
| DEC-108 | Heat, Inspector, and Instinct formulas | Controls launch enforcement systems | Keep current slice evidence separate from future detection mechanics |
| DEC-109 | Remaining economy and settlement formulas | Controls final balance | Keep the single settlement owner and document changes |
| DEC-110 | Transition-sting list and production pipeline | Controls final art/sound scope | Use only the currently mapped, tested sting list |
| DEC-111 | Prior Deployment 1 claim | Earlier report is not independently rechecked | Treat current repository evidence as the only verified baseline |
| DEC-112 | Reopening launch scope | Prevents accidental launch-system work | Do not build launch-only systems without explicit scope approval |

## DEC-104 detail: South-Land bakery

The user directed one bakery node for South-Land, in addition to the three existing provisional nodes: South Markets, The Old Mill, and Riverside Stalls. The planned South-Land count is four nodes.

The intended bakery benefit is one optional sale each day for each unlocked regional bakery. It costs 0 AP, consumes ingredients, and sits outside regular-customer opportunities and regular conversion. Four unlocked regional bakeries would allow up to four such sales in a day. These are user-directed design rules, not current implemented behavior.

The South-Land bakery's name, map placement, sale price, ingredient quantities, and other economy or outcome values remain open. Current West and Northsbury bakery nodes use the implemented scouted-bakery daily-cash flow, not the planned sale flow. The current registry remains at 13 nodes (5 West, 3 South-Land, 5 Northsbury) with an eight-node West + South-Land checklist target. The planned counts are 14 nodes and a nine-node West + South-Land target, pending a separate implementation task.

## Canon dependency

The source-of-truth PDF named by the repository (`docs/bible/Gaz_and_Cat_Presents__Baked.pdf`) is absent. Therefore all canon statements in current code and audit documents are provisional evidence, not a replacement for the missing Bible. The automation may verify and document existing behavior, but must not use this file to settle conflicting design questions.

## File registration

| File | Purpose | Systems touched | Date | Status | Verification checks |
|---|---|---|---|---|---|
| `docs/OPEN_DECISIONS.md` | Human-readable decision register for staged work | Process and scope tracking | 2026-12-12 | UPDATED; DEC-104 OPEN, DEC-105 OPEN | Records the user-directed South-Land bakery rules and provisional details separately from current implementation; no source changes |
