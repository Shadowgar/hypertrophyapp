# P0 training recovery

The December 2026 owner directive suspends other roadmap development pending recovery. This change covers the two Full Body phases. Release evidence is tracked separately through GitHub CI and the production deployment.

## Regression and authority

The working date path used the allocator at 3478004, actual dates and a whole-week freeze at 3560594, and successor planning at 80456af. PR #133 (115c23d) added an independent completion sequence. Its expected frequency has no placement effect. The Week routing changes at e2fa13b and be2bb13 sent those users away from date selection. The recovery path could send users with earlier plans back through History without a usable exit. PR #145 addressed one unused pair only. The previous onboarding wipe was removed at 9037519. Developer wipes are unsuitable for account-level resets.

Week now offers adaptive dates alongside original workout playback. An explicit preview and matching activation can retire an original sequence at an unstarted source-week boundary, retaining the source week. Finish a partial original week before switching or explicitly reset. Existing original workouts retain Pause and Resume.

For adaptive changes selected_date_plans protects the exact positions and dates of started or consented sessions. This supersedes the whole-week freeze only for eligible authored previews and digest-bound commits. The existing selected_date_scheduler and authored_redistribution retain source order, relationships and spacing checks. Changing visit count repartitions around fixed boundaries and refreshes identities of changed sessions. Keep started days checked, replace a missed unstarted date with an available day and preview again. Conflicts require different dates or more time. The minutes check counts readable between-set rest minima and excludes supersets. Lifting, setup and warm-ups are additional. It cannot guarantee a finish time.

## Source audit and evidence

Both original workbook SHA-256 values matched the imported gold provenance. Each program has two five-week blocks, five source sessions per week and 50 distinct week/session positions. Ten ordered exercise-ID patterns recur per program. Pattern equality does not imply identical prescriptions. Neither a pattern count nor a week count measures completed sessions. The reported screen alone cannot establish which count was seen.

| Full Body | Weekly working sets | Exercise slots | Total working sets |
| --- | --- | ---: | ---: |
| Phase 1 | 88, 88, 89, 89, 75, 86, 86, 86, 86, 86 | 315 | 859 |
| Phase 2 | 67, 88, 88, 88, 88, 67, 90, 90, 90, 90 | 310 | 846 |

The volume API reads native_source and counts each compiled occurrence. Week shows the full phase and the actual visits for the selected week. Future visit counts depend on later availability. test_training_controls checks all source positions and weekly set counts, plus exact Week 1 exercise equality across two through five visits in both programs. A 390 × 844 Chromium run on an isolated synthetic account exercised [reset](../evidence/p0-training-recovery/reset.png), [dates](../evidence/p0-training-recovery/dates.png), [preview](../evidence/p0-training-recovery/schedule.png), activation and [Save Set after reload](../evidence/p0-training-recovery/logged.png). Phase 1 redistributed 88 sets into 29, 30 and 29. A fresh credential after API restart confirmed an empty reset account. No physical phone or live user data was used.

## Account controls

Week → Cancel workout or reset training. Review the consequences and type the displayed phrase. Cancel discards the current attempt without advancing. Reset current program retires enrollment and schedules while keeping recorded history. Reset all training data requires DELETE TRAINING and permanently removes the account's training rows, including commands and load state. Profile, credentials, equipment, health entries and source artifacts remain. Select a phase, choose two to five dates, preview, activate and open Today.

training_controls binds each review to the user, action and training inventory, then locks and rechecks before a single transaction. The browser clears scoped drafts on success. No migration or operator-run production reset is part of release.
