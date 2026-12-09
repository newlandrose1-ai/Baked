# Worker economy balance analysis — 10 December 2026

## The short answer

The 96.4% negative-output rate comes from a scale mismatch. Worker production is `skill × $6`, so a skill-5 worker produces only $30 per day. Resume wages are generated around `30 + skill × 30`, so a normally priced skill-5 worker costs about $180 per day.

The wage distribution is not the main problem. The production coefficient is too small by roughly five to ten times for ordinary workers. A second issue amplifies the loss on the first active day: `hireWorker()` deducts the first wage immediately, and `endDay()` also deducts the worker's wage when the newly stationed worker produces output.

## What the current numbers imply

The resume generator defines these hidden fair rates:

- Skill 1: $60/day.
- Skill 2: $90/day.
- Skill 3: $120/day.
- Skill 4: $150/day.
- Skill 5: $180/day.

The current production values are:

- Skill 1: $6/day.
- Skill 2: $12/day.
- Skill 3: $18/day.
- Skill 4: $24/day.
- Skill 5: $30/day.

A normally priced skill-3 hire therefore produces $18 against a wage near $120. The worker loses about $102 per steady-state day before considering the AP spent on the hiring shift, the money spent on the first wage, or the opportunity cost of scouting and service.

The problem affects normal resumes as well as bad resumes. The generator deliberately includes 8% cheap high-skill gems and 8% low-skill expensive duds, but the current output curve makes almost every ordinary resume unprofitable. The rare gem is not rescuing a balanced system. It is the only situation in which the current system can work.

## The first-day wage is charged twice

`hireWorker()` removes `resume.rate` from cash and describes that payment as the first day's wage. At the next `endDay()`, every stationed worker contributes `output - rate` to cash. A worker hired and stationed before the transition therefore has this first-day cash effect:

`output − first wage − end-of-day wage`

The existing test intentionally encodes this behavior. Its skill-3, $20 worker starts at $50, pays $20 to hire, then receives $18 output and pays $20 at the transition. The worker's steady-state contribution is described as `$18 − $20 = −$2`, but the first transition also includes the upfront $20 payment.

This timing issue should be resolved before final balance tuning. Otherwise a curve that is fair in steady state still feels punishing during the onboarding period.

## Modeled output curves

A 100,000-resume sample from the live generator produced these approximate steady-state results:

| Output rule | Negative resumes | Mean daily net | Median daily net |
|---|---:|---:|---:|
| Current `skill × $6` | 96.3% | −$99.7 | −$98 |
| `skill × $15` | 89.0% | −$73.4 | −$75 |
| `skill × $20` | 84.5% | −$58.8 | −$65 |
| `fair rate` (`30 + skill × 30`) | 52.5% | about $0 | −$5 |
| `fair rate × 1.1` | 43.3% | +$11.9 | +$5 |
| `fair rate × 1.2` | 37.5% | +$24.0 | +$15 |

The fair-rate curve gives the hiring minigame a readable meaning: a bargain resume earns money, a fair resume roughly breaks even, and an expensive resume loses money. A 1.1 multiplier makes hiring feel rewarding without making every candidate profitable.

The fair-rate curve still leaves 52.5% of resumes negative because the market includes pricey, rip-off, wildcard, and dud cards. That variation is useful. The current 96.3% rate is not.

## Recommended balance decision

Use a two-part production curve rather than increasing the existing skill coefficient alone:

`daily output = round((30 + skill × 30) × output multiplier / 5) × 5`

Start with an output multiplier of `1.0` for a conservative economy test. Move to `1.1` if the first test shows that the opportunity cost of the 2 AP hiring shift still makes recruitment unattractive.

This should be represented by explicit config values, such as:

- `WORKER_BASE_OUTPUT = 30`.
- `WORKER_OUTPUT_PER_SKILL = 30`.
- `WORKER_OUTPUT_MULTIPLIER = 1.0` initially.

Do not reuse the hidden `fairRate()` function directly in the engine. Keeping the production curve in game config makes the economy auditable and avoids coupling the engine to the hiring minigame's appraisal language.

## Recommended wage-timing fix

Choose one of these rules before tuning the final coefficient:

1. **Recommended:** remove the immediate wage deduction from `hireWorker()`. Pay the worker once at each day transition, including the first day they are stationed. Keep the cash check as a hiring gate only if the game still wants to require a wage reserve.
2. Keep the immediate payment, but mark the worker as paid for the current day and skip the wage deduction at the next transition. This requires a worker activation or paid-through-day field and a save-shape migration.
3. Keep the double charge and compensate it with a large first-day output bonus. This preserves the accounting shape but is harder to explain and should not be the default.

Option 1 is the clearest rule for players and avoids adding state to the save format. If the game must retain an upfront commitment, option 2 is more accurate than silently charging twice.

## Preserve the hiring minigame's value

The resume pile should continue to contain cheap gems, fair candidates, pricey candidates, and rip-offs. The balance target should reward judgement rather than make the player reject almost everyone.

With the recommended fair-rate curve:

- Bargains should usually be positive.
- Fair cards should be near break-even.
- Pricey cards should be mixed or negative.
- Rip-offs and duds should be clearly negative.
- A rare cheap skill-5 card should be exciting without being required for progression.

The UI already exposes skill and day rate. It should also show a derived preview after a candidate is selected, such as `Expected daily result: +$10`, without revealing the hidden fair-rate formula.

## Tests required before implementation is accepted

Add engine tests for the following cases:

1. A fair skill-3 worker produces approximately break-even steady-state output.
2. A bargain skill-3 worker produces positive steady-state output.
3. A rip-off skill-3 worker produces negative steady-state output.
4. A newly hired and stationed worker is charged exactly one wage for the first active day.
5. A worker's daily output and wage are recorded in the day summary and ledger consistently.
6. A generated sample does not exceed an agreed negative-output ceiling. A provisional target is less than 60% negative, with a later tuning target near 45%.

No production code was changed during this analysis. The figures are based on the live generator and the current engine rules.
