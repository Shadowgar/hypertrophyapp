# Returning to training after missed weeks · December 16, 2026

[Scope and decisions](../../plans/return-to-training-recovery.md) · [Gym usability #103](https://github.com/Shadowgar/hypertrophyapp/issues/103) · [M6 #105](https://github.com/Shadowgar/hypertrophyapp/issues/105)

## Calendar gap

The same synthetic scenario ran on the #138 base (`c319385`) and the recovery branch. A manual Full Body Phase 1 selection had one saved, unused Week 1 dated November 23. There was no December 7 predecessor. In America/New_York, Week → December 16, 17 and 18 → Preview selected dates returned HTTP 409. The server still rejects the calendar jump. Week now explains what happened and links to the earlier workouts.

| Before | After |
| --- | --- |
| [Retry preview](mobile-before.png) | [Review earlier workouts](mobile-recovery-choice.png) |

## Focused checks

| Scope | Passed | Failed | Skipped |
| --- | ---: | ---: | ---: |
| API with isolated SQLite | 86 | 0 | 0 |
| PostgreSQL concurrency | 9 | 0 | 0 |
| Web components and routing | 55 | 0 | 0 |

Counts cover distinct cases after focused reruns. The API run passed 82 of 85. Three tests still read a string from the new structured 409 response. Those three and one related selected-date case passed with updated assertions. The three legacy successor conflicts also passed again after adopting the same response. The web total includes the two adjusted suites rechecked separately (27 cases). Focused ESLint and TypeScript passed.

The API checks cover historical discovery, calendar boundaries, conversion, lifecycle, completion, stale and repeated commands, and scheduling. They include partial work, calibration, consent, corrected and voided logs, multiple plans, later blocks, unknown source, Customized protection, cross-account isolation and completed history. The web checks cover enrollment, selected dates, Home, Today and Flexible lifecycle controls.

## Browser and history verification

The harness opens an authenticated synthetic account in Chromium using the normal session token storage. It runs the real Next.js app and API against isolated PostgreSQL 16. Dates are fixed in the application for this scenario. Authentication runs on its normal clock. The devices are viewport emulations. Physical iPhone Safari, live account state, production deployment and real gym usability remain unverified.

1. Open Week and preview the three dates. Review the [saved workouts](mobile-earlier-plan.png) and [Flexible preview](mobile-preview.png). Check that the current mode remains calendar before consent.
2. Confirm the program, timezone and original grouping, then confirm enrollment. In Today, start the first workout, confirm start and skip the optional soreness prompt.
3. Open the first exercise, save 25 lb × 8 and reload. Check for set 2 and one completed working set. Pause and resume from Home. Follow Week back to Today and verify the same occurrence and coverage.
4. Compare each synthetic account with its private seed snapshot. Check the original schedule, plan identity, revision, supersession link, program, command receipts, effective set and cursor. The original comparison account must have no enrollment or log.

### Reproduction boundaries

Use [DB safety procedures](../../../DB_SAFETY_LOCK.md) first. The evidence scripts assume a private RAM directory, isolated Python environment and a verified disposable database at the loopback endpoint asserted by the scripts. They are local qualification tools. Do not use inherited service settings or publish fixture secrets. Apply the existing schema through 0027 on the empty target. No new migration is required.

Run `seed.py` with the isolated API environment. Serve the candidate with `serve.py` and the matching web dev server at 3046. For the comparison, use the same clock wrapper on the #138 checkout at 8047, with its web server at 3047. Point each web proxy only at its corresponding isolated API. Set `PLAYWRIGHT_MODULE` to the local Playwright module and adjust the Chromium executable and RAM paths for the host. Run `BASELINE=1 node browser.cjs`, then `node browser.cjs` and `preservation.py`. Each new conversion run needs unused synthetic fixtures.

## Observed results

All three journeys passed. [390 × 844 after reload](mobile-recorded-reloaded.png) · [Paused](mobile-paused.png) · [Resumed](mobile-resumed.png) · [430 × 932 resumed](large-iphone-resumed.png) · [1440 × 1000 resumed](desktop-resumed.png).

The [baseline](baseline.json) and [candidate](results.json) each recorded only the expected 409 resource error per calendar preview, with zero page errors. [Database comparison](preservation.txt) verified the baseline account stayed unchanged. Each candidate retained its original plan and schedule, one linked sequence, a single 25 lb × 8 log on December 16 and the same active first occurrence after resume. The cursor stayed at zero. Enrollment, start, pause and resume each had one receipt.
