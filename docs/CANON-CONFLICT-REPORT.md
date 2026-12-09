# Baked canon conflict report

Generated 2026-12-09 during staged Prompt Chain Step 2.

## Blocking conflict

The repository repeatedly identifies `docs/bible/Gaz_and_Cat_Presents__Baked.pdf` as the Baked source of truth, but that file and its `docs/bible/` directory are absent from the checkout. The Prompt Chain requires guardrails to be created from the Bible and requires the agent to stop on a missing dependency. No canonical comparison can be complete until the PDF is restored or supplied.

**Disposition:** Step 2 is deferred at the canon gate. Existing implementation may be verified, documented, and tested; new canon-sensitive implementation must not be inferred from this report.

## Evidence mismatches

| Area | Observed evidence | Disposition |
|---|---|---|
| Deployment 1 | `docs/OPEN-QUESTIONS.md` says the earlier “built and tested” report was not independently rechecked | Keep DEC-111 OPEN; current repository tests/build are the baseline |
| Test counts | README says 109; older verification/audit sections say 41, 55, 61, or 108; current `npm test` reports 113 passing | Current command output wins for this run; verification documentation needs a later cleanup pass |
| Instinct | Current Hud exposes heat/threshold information, but Wesley Tell 3 still has no detection roll to modify | Preserve the explicit no-effect behavior; do not invent an Inspector formula |
| Map scope | The West is documented; South-Land contains provisional current-build nodes; later neighbourhoods remain open | Do not expand map scope until approved |
| Economy | Current values are tunable and several design decisions remain OPEN | Preserve behavior under test; do not call tunables locked canon |
| Human verification | Automated checks pass, but no human browser/device evidence is recorded in this run | Do not claim playability beyond automated evidence |

## Guardrail result

`docs/BUILD_GUARDRAILS.md` records the safe rules that can be established from verified repository evidence. `docs/OPEN_DECISIONS.md` records the unresolved items. These files are not a substitute for the missing Bible.

## File registration

| File | Purpose | Systems touched | Date | Status | Verification checks |
|---|---|---|---|---|---|
| `docs/CANON-CONFLICT-REPORT.md` | Evidence-based blocker report for canon reconciliation | Process/documentation only | 2026-12-09 | BLOCKED BY MISSING BIBLE | Missing path checked; references searched; discrepancies separated from decisions; no unverified canon asserted |
