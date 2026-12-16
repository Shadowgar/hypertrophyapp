# Returning to training after missed weeks

Owner-authorized implementation, 2026-12-16, under M2B/M0-HIST/M6 and Issues
[#103](https://github.com/Shadowgar/hypertrophyapp/issues/103) and
[#105](https://github.com/Shadowgar/hypertrophyapp/issues/105). Implement, qualify,
commit and open a reviewable PR; stop for independent technical oversight.
No merge, deployment, live-data operations or migration is authorized.

## Scope and existing authorities

The owner encountered a calendar-gap 409 on iPhone Safari while previewing
December 16, 17 and 18 in the December 14–20 week, America/New_York. Existing
`selected_date_plans.resolve_source_successor` requires an adjacent saved
predecessor. It reserves source weeks; it does not establish performed completion.
The guard remains. `flexible_training._legacy_pending` checks every historical
plan, while setup previously discovered only current/upcoming calendar windows.

Expose account-owned historical discovery using that same outstanding-work
owner. Use effective occurrence coverage to distinguish saved plans from work.
Keep `enrollment_preview` and User-locked `enroll` as the sole conversion command:
source fidelity, explicit consent, digest revalidation and exact retained replay
remain mandatory. No alternate enrollment, logger or source mapping is added.
Home/Today retain `next_training`; Week directs Flexible accounts to Today.

## Supported actions and protected boundaries

| Condition | Supported action / boundary |
|---|---|
| No previous plan | Existing read-only Flexible preview and confirmed enrollment, or calendar planning. |
| Sole unused Authored Week 1, including older calendar gaps | Discover the exact saved plan, review its workouts, preview Switch to Flexible, explicitly confirm and start in Today. |
| Partially completed old week | Show effective recorded work and unfinished workouts; review History. Existing v1 prohibits conversion/adoption of started plans. |
| Fully covered old week followed by inactivity | Retain its completed records. Existing explicit enrollment can start a new sequence at Week 1; it does not resume a guessed successor. |
| Multiple outstanding plans | List all for review; do not choose, combine, discard or convert one silently. |
| Active/paused Flexible sequence | Return to the same sequence in Today; existing Start/Pause/Resume authority applies. |
| Exhausted/retired Flexible sequence | Existing explicit fresh enrollment with Week 1 preview; retained prior sequence is not reactivated. |
| Unknown source, later source block or mismatched prescription | Preserve saved plan, expose the rejected preview and affected workouts. Later-block conversion still requires an audited completed-source mapping. |
| Calibration, consent, execution, correction or undo evidence | Existing conversion guard remains, even if effective working-set coverage is zero. |
| Customized/conflicting saved mode | Existing source/mode admission rejects Authored conversion. No prescription or consent is replaced. |

No automatic calendar-gap advancement, started-plan carryover, multi-plan merge
or later-block adoption is implemented. Calendar restart with unfinished evidence
also remains unavailable. These need an explicitly bounded mapping/lifecycle
contract and qualification, not a bypass of the existing safeguards.

## Verification and delivery

[Focused checks, preservation checks and browser screenshots](../evidence/return-to-training-2026-12-16/README.md) document the synthetic qualification.

Use isolated synthetic accounts and explicit disposable SQLite/PostgreSQL targets.
Qualify the exact owner dates, old unused discovery, completed/partial/evidence
cases, ambiguous sources/modes, replay/staleness/account isolation, local-day
boundaries, and Home/Today/Week routing. Exercise real API routes in Playwright at
mobile/large-iPhone/desktop sizes: review, confirm, start, save, reload, pause/resume
and retained history. Report emulation separately from physical Safari acceptance.

Implementation is stacked on unmerged PR #138 at `c319385308967fa52032abe3bcb108f376354920`.
Keep that work and PR #137's starting weights intact. PR #142 remains independent.
Production release metadata on December 16 reports API/web `88bb339fc820e59973fc20666ea00423f43f73fa`;
GitHub main is `06e910896203355c11815d3e586e1dec6d8e0c3e`. Release requires separate
integration, qualification and owner deployment authorization. No release
acceptance is inferred from this package.

## Subsequent priorities — pending independent oversight direction

Realistic time-constrained training; shift-aware scheduling; sleep, pain and
recovery integration; physical performance assessments; integrated tactical
fitness programming; strength and cardiovascular development; adaptive progression
and recovery; first-party Apple Health integration. These remain within the
existing personal-capability crosswalk and M0–M6 roadmap, with no implementation
in this recovery package.

## Follow-up for two unused opening weeks

The first release left a dead end when the same program had Week 1 saved for
October 26 and Week 2 for November 2. The owner authorized an explicit fresh
start for this case. Supersede both dates only after checking both weeks and
receiving confirmation. Create a new Flexible sequence at position zero and
open Today. Starting performance is still a separate explicit action.

The narrow exception covers exactly two outstanding adjacent calendar weeks,
in order, from one Authored phase. No set, calibration, consent snapshot or
other protected activity may exist in either. Reuse the per-week source check,
locked digest and enrollment receipt. Retain each original prescription and
schedule. Other ambiguous groups remain blocked. A single-plan command cannot
choose one week from the pair.
