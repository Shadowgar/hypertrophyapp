# Runtime decision authority

**P0 owner directive.** [Training recovery](../plans/p0-training-recovery.md) takes priority over other roadmap work and supersedes the whole-week freeze for reviewed adaptive changes. Original workout playback remains available.

Status: **Proposed target ownership**, with descriptive today-column from AUD-20260928 at `df9965232ce731f8234d222acc526a90bc6be620`. [System target](system.md) and [current state](current-state.md) are distinct. Relocation is incremental; a module name alone does not prove exclusive authority.

Mode notation: A = Authored; C = explicitly consented Customized. All decisions use typed normalized inputs, explicit context/clock and versioned artifacts. Raw onboarding cannot enter construction decisions; AI explanations never supply authoritative prescriptions. Traces require input/evidence/rule versions, permitted scope, result/conflicts and override/consent outcomes, without published secrets/personal data.

| Decision | Owner today / leak | Proposed owner | Mode and allowed inputs | Allowed mutation / required trace |
|---|---|---|---|---|
| Authored fidelity | Importers/loader + plan router redistribution; numeric/set flattening loses source. | Offline compiler + faithful execution adapter. | A; versioned licensed source/prescription/relationships. | Compile/version only, preserve all fields/slots; stage hashes and diagnostics. |
| Substitution | Scheduler restriction/equipment/repeat-failure logic, UI swaps; permissions incomplete. | Core feasibility recommendation + explicit confirmation orchestration. | A source-approved alternatives only; C declared constraints. | A performed variant only after confirmation; source slot stays fixed; reason/source/consent/variant trace. No unrelated dose authority. |
| Next load | Progression decision/runtime state updated per work set in API. | Exposure-based load decision. | A/C; effective comparable completed exposure, known effort/load/equipment. | Calculate and prefill load increase/hold/decrease; monitor unknowns. Source sets/reps/effort/technique/block unchanged; evidence and override. |
| Live load | Shared live guidance can narrow rep range; Today has local baseline formula. | Same load authority with current-occurrence evidence. | A/C; current effective sets, symptoms, attainable loads. | A load-only adjustment/prefill; no rep/dose rewrite; safety may block unresolved work, not redesign it. |
| Weekly review | Core review + generation/router overlays; protection conditional. | Review returns permission-scoped recommendations. | A/C; qualified history/readiness/profile. | A load/advisory only; C bounded design changes. Record sufficiency and each applied scope. |
| Readiness | Check-ins/soreness, profile/runtime recovery paths. | Core context assessment. | A/C; dated self-reports and uncertainty. | A load/monitor/conflict only; C bounded declared adaptations. Never pain diagnosis or generic authored set reductions. |
| Frequency/dates | Plan router compression + scheduler day offsets/server date. | Source-unit allocator with date contract. | A selected dates/source relationships; C dates/constraints/blueprint. | A placement/lossless grouping only; immutable started/completed prescription; selected-date/spacing/revision trace. |
| Weak points | Scheduler bonuses, router/constructor bands. | Source option resolver A; customized policy C. | A source-defined choices; C normalized weak-point targets. | A confirmed source choice only; C bounded dose/design. No generic authored +sets; accounted output trace. |
| Deload/block | Authored-week resolver, generic scheduler modifiers and generated block review. | Source-version lifecycle A; independent generated lifecycle C. | A authored week/block; C qualified history/rules. | A preserve source sets/reps/effort/block, optionally coach load; C declared deload. Explain source versus generated origin. |
| Generated construction | API assessment/blueprint/constructor/adapter plus scheduler/router repairs. | One constructor/policy owner with adapter serialization. | C only; normalized GenerationProfile + compiled doctrine/library. | Original valid design or visible infeasibility/fallback; no source-layout replay. Trace active versus trace-only inputs and all repairs. |
| Generated adaptation | Core generated adaptation/block review plus API adjustments. | One qualified adaptation owner under consent. | C only; effective history, sufficiency/stability gates. | Bounded revision, preserved history and user outcome; not causal personal-response proof. |
| Exercise scoring | Candidate scoring; metadata-v2 signal path no-op/frozen. | Constructor scoring with separately accepted activation gate. | C ranking only; qualified signals; provenance IDs never layout target. | Preserve scoring freeze. Reporting/accounting allowed independently; score signal/version evidence on activation. |
| Recommendation advisory | Core recommendation, stored previews and history/UI summaries. | Typed recommendation service with deterministic facts. | A/C; immutable plan/evidence and allowed scope. | Authored analysis/diff has no design writes. Explanation, confidence, accepted/declined/modified outcome. |
| Personal response | Some rule-based context adaptation; no validated longitudinal model. | Future bounded evaluator. | A advisory; C design suggestion subject to consent; comparable histories/confounders. | Abstain with sparse data, never equate sets with growth or association with optimality; window/hypothesis/uncertainty trace. |

Material router-owned policy includes `_prepare_authored_frequency_adapted_template`, `_build_authored_adapted_sessions`, generated floors/bands and auto-selection/day-count changes in [plan.py](../../apps/api/app/routers/plan.py). `generation.py` overlays and scheduler generic rules share authority. These are consolidation targets, not blanket instructions to delete wrappers or move everything to a new package.

Read-side plan refresh and program auto-selection cannot silently reinterpret performed history or customization consent. Apply commands verify mode, source/profile/rules and expected revision again before commit. Use source-slot/occurrence identity rather than catalog ID for repeated work. Acceptance/negative matrices are linked through the [catalog](../requirements/catalog.md) and [traceability](../requirements/traceability.md).

## M2B-2 candidate: next-week scheduling

The shared current scheduling context supplies the current plan to intelligence, recommendations, switches, weekly-review latest-plan reads and adaptation/coach previews. Dated prior-plan counts exclude later reservations and superseded rows. The plan router rejects legacy generation for dated users under the shared history lock; Check-in saves its review and links to Week without a legacy advance. Source-successor admission also validates existing legacy future conversions and rejects new generation behind later live reservations, preventing duplicate source consumption across those mode boundaries.

`app.selected_date_plans.current_scheduling_profile` derives the current dated plan's count and program binding at an explicit planning instant in the configured timezone. Profile exposes separate read-only `effective_days_available` / `effective_program_id`; its writable preference fields retain stored values, including null for explicit Auto. Home, Check-in, Settings advisory controls, training-state/recommendation inputs and adaptation/coach previews use effective context without mutating preferences or plans. The existing core profile response/persistence owners preserve explicit Auto's null preference; None/manual compatibility defaults remain unchanged. Next-week activation requires a reviewed preview digest, including direct API calls.

The M2B-2 candidate assigns source-successor validation to `app.selected_date_plans.resolve_source_successor`: saved predecessor identity, admitted source/artifact lineage and sequence produce an explicit next authored ordinal or reconciliation conflict. The existing plan builder and core scheduler consume that ordinal; placement does not invent another prescription builder. `app.routers.plan._prepare_plan_generation_runtime` records an opaque digest of the persisted history/state/review inputs it actually loads for new selected-date plans. Activation rechecks that dependency and adjacent plan content under the existing user lock. Saved unstarted re-placement retains its original source content; started or consented snapshots remain frozen. See the [bounded plan](../plans/m2b-next-week-scheduling.md); qualification is separate from release acceptance.

## M2A-2 candidate: authored warm-ups

The bounded [warm-up plan](../plans/m2a-authored-warmup-guidance.md) gives Authored warm-up guidance one runtime owner: `core_engine.authored_warmups.build_authored_warmup_guidance`. It consumes the immutable source count/instructions, the compiled Phase 1/2 warm-up protocol, the M2A-1 qualified working-load decision and declared load context. The API resolves source provenance and captures scoped advice; Today displays the server result and records editable actual values. Neither adapter owns a second authored percentage ladder.

Today, Progress and Summary share one response-local `AuthoredHistorySnapshot` through the API projection adapter. The existing user-filtered history, effective receipts, exposure summaries and comparison keys are loaded once; each projection retains its own current context, performed-date cutoff and core decision. The snapshot is bound to its user and database session, with no global or cross-request cache. Commands/retries continue to load fresh evidence. [Issue #80 qualification](../evidence/2026-10-13-authored-history-snapshot.md) records measured performance and equivalence limits.

The old core `warmups.compute_warmups` and browser `warmupsFromWorkingWeightLb` remain confined to existing Generated/estimate flows. Their differing rounding/minimum behavior is not authority for Authored. The new owner recognizes the existing source ladders only when the supplied protocol matches the qualified source version. Zero/absent counts yield no invented sets; textual counts remain manual. Declared increments bound suggestions but do not establish a full inventory, machine minimum or available plates. Warm-up receipts remain outside required working-set completion and completed-exposure progression. This candidate mapping is not whole-M2A or release acceptance.


## M4 application integration, 2026-10-19

For `customized_full_body_v1`, C1 selection/calibration and C2 `plan_pilot` own exercise/dose/timing decisions; `core_engine.customized.policies` supplies the unchanged provisional C2 numerical versions and original design. `ApplicationLifecycle` owns application admission, immutable consent/revision/publication; it does not repair dose or replay a source program. #83 owns actual-date validation/placement, and PostgreSQL User-first transactions serialize publication against existing scheduling/history writers. `workout_customized` projects exact prescriptions and effective receipts into the shared runner without invoking legacy per-set or Authored progression. Other program IDs retain their established paths.

`SourceCalendarPort.source_verified` stays false. Observed empty weeks are disclosed unknown neighbors; invalid/ambiguous coverage remains blocking. `CUSTOMIZED_ENABLED` defaults false and is a deployment setting, not a scientific-approval claim. Production release has not been executed. [Evidence](../evidence/2026-10-19-m4-application-integration.md).


### M4 actual inventory and calibration consolidation

`customized_inventory` owns account location validation and exact setup-to-variant admission; core `customized.inventory.attainable_loads` owns physical load enumeration in canonical kg. `customized_load_evidence` scopes effective receipt chains by account, exact variant, authoritative occurrence date and the existing policy's recency window. Core `customized.calibration` retains comparability/effort/quality admission and now exposes `recommend_calibrated_load` (versioned provisional 10% ceiling, one actual inventory step). The required prescribed set indices are part of the cohort. Corrections/voids rebuild evidence; unknown/missing/conflicting evidence returns monitor. No Authored percentage recipe is reused.

Legacy generated aliases remain readable/history-compatible but their live generation/coaching/frequency writer paths return `customized_preview_required` and `/customize`. The live source-replayed constructor, numerical density floors and generated repair chain are removed from `plan.py`; retained pure compatibility/debug adapters do not write new plans. Today bypasses legacy weak-point naming/swap fallbacks for original Customized exercises and renders the existing decision owner's explanation. Metadata-v2 remains frozen.

## Return-to-training recovery, 2026-12-16

`flexible_training.recovery_context` is a read-only projection of account-owned
plans, effective occurrence coverage and `next_training`. It delegates outstanding
work classification to `_legacy_pending`, the same owner used by enrollment;
calendar display windows do not limit discovery. It neither maps later source
weeks nor creates occurrences. `enrollment_preview` and User-locked `enroll`
remain the sole source admission, conversion, consent and replay authorities.
`resolve_source_successor` retains its guards and returns a typed recovery outcome.
Week links to historical review; Flexible Home/Today/Week use the existing current
sequence. [Bounded authorization and limitations](../plans/return-to-training-recovery.md).

For the owner-approved [two-week restart](../plans/return-to-training-recovery.md#follow-up-for-two-unused-opening-weeks),
`_restart_pair` identifies two ordered adjacent opening weeks for review.
`enrollment_preview` checks the full outstanding ID list, each corresponding
native source week and retained evidence. `enroll` rechecks under the user lock,
records both IDs in consent and retains both original schedules under one
command and sequence. Existing single-week receipt digests remain replayable.
