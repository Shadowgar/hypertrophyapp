# Proposed milestone roadmap

**P0 owner directive.** [Training recovery](../plans/p0-training-recovery.md) takes priority over other roadmap work and supersedes the whole-week freeze for reviewed adaptive changes. Original workout playback remains available.

Owner review: 2026-09-28 approved overall direction subject to corrections and explicitly directed parallel load/date tracks. **Technical packages Proposed; each milestone’s release owner acceptance Pending.** [Catalog](../requirements/catalog.md) contains 80 requirements; [traceability](../requirements/traceability.md) separates implementation and evidence from approval. [Current state](../architecture/current-state.md) preserves the audited baseline and failures.

## M0: independent stabilization packages

Security must not wait for full documentation migration, broad history redesign or unrelated baseline-test repairs. Each package needs its own safe-verification/deployment prerequisites; proposed workstream completion is not authorization to execute.

| Package / goal and scope | Dependencies | Requirements | Automated acceptance | Manual acceptance / evidence | Owner-acceptance state |
|---|---|---|---|---|---|
| M0-DOC: coherent authority and reviewable architecture | Owner direction/corrections; inventory and historical decisions. | GEN-003, GEN-009; all area contracts for affected work. | Portable links/status/ID coverage; unchanged runtime rules; no missing requirement trace. | Review hierarchy/concordance/current-versus-target and the [199-row registry](../audits/2026-09-28-documentation-migration-registry.md), preserved task register and migration report. Documentation migration is complete and owner-reviewed; repository integration remains pending. Documentation checks are not runtime qualification. | Documentation work completed and owner-reviewed; repository integration, detailed ADRs and release acceptance Pending. |
| M0-SEC: closed recovery/configuration, then lifecycle | Bounded recovery contract; minimal safe isolated target; separate effective-state and deploy approval. | SEC-001, SEC-002, SEC-003, SEC-004, SEC-005, SEC-006 | [SEC-S1/S2 criteria](../plans/urgent-account-recovery.md): credential/TLS/redaction/version/concurrency/limit negatives; PostgreSQL for S2. | Sanitized config/ingress review, staging delivery and safe recovery/cutover evidence. S1 no schema/history dependency; S2 mechanism remains Proposed. | Pending. |
| M0-SAFE: protect persistence and recoverability | Operator isolation boundaries; proposed schema/recovery authority. | OPS-001, OPS-002, OPS-003, OPS-005 | Unsafe-target rejection before DDL; isolated migration/backfill/runtime-grant checks. | Compatible restore and RPO/RTO evidence; approved operator ownership. Minimum required subset can support S1 before full runbook migration. | Pending; RPO/RTO unresolved. |
| M0-HIST: distinct occurrence/retry/correction integrity | ADR-005/data identity acceptance; affected M0-SAFE migration/concurrency capability. | HIST-001, HIST-002, HIST-003, HIST-004, HIST-005, DATA-004, DATA-005, UX-004, PERF-010 | Two-week/repeated-slot isolation, idempotency payload conflicts, atomic races, undo/correction reconstruction. | Synthetic legacy ambiguity mapping; runner/history/caches walkthrough; PostgreSQL and migration manifests. No global event-sourcing mandate. | Primary HIST-001–004 implementation/activation through PR #39/#40; [remaining qualification](../evidence/2026-09-28-m0-hist-b-activation.md) open. No whole-milestone acceptance. |
| M0-CI: honest baseline/gates | Controlling contract, isolated tests; per-case disposition. | OPS-004 | Required failures propagate; replacement protections preserve intent; relevant suites/types/build gates. | Review original failures versus defect/obsolete/fixture/unresolved; retain full and selective run evidence. Security-specific release checks need not wait for unrelated green totals. | Pending. |

## M1 and parallel M2 tracks

M1 establishes authored source/execution fidelity. After the relevant M0 identity and M1 relationship/prescription foundations, **M2A and M2B are parallel major tracks**. Neither track depends on unrelated work in the other. M2B begins with manual current-week actual-date selection, without external calendar integration.

| Milestone / goal and scope | Dependencies | Requirements | Automated acceptance | Manual acceptance / evidence | Owner-acceptance state |
|---|---|---|---|---|---|
| M1: faithful authored source/execution | Mode permissions, source contract, safe verification; M0-HIST where execution identity changes. | AUTH-FID-001, AUTH-FID-002, AUTH-FID-003, AUTH-FID-004, AUTH-FID-005, AUTH-FID-006, AUTH-FID-007 | All 315 Phase 1/310 Phase 2 source rows, nonnumeric/per-set targets, relationships/order, restriction/time/recovery negatives, unchanged source hashes. | Source-to-runner walkthrough; explicit substitution confirmation and infeasible slot; diagnostics/fixture licensing and stage-diff evidence. | [M1-A activation](../evidence/2026-09-29-m1-authored-fidelity-activation.md) complete; [M1-B candidate](../plans/m1-authored-constraint-authority.md) awaiting review; remaining M1 criteria and acceptance Pending. |
| M2A: automatic load intelligence | M0-HIST, M1 prescriptions; accepted exposure/load semantics and equipment data for relevant features. | LOAD-001, LOAD-002, LOAD-003, LOAD-004, LOAD-005, LOAD-006, LOAD-007, LOAD-008, LOAD-009, LOAD-010, DATA-001, DATA-002, DATA-003, DATA-004, REC-001, REC-002, UX-002, UX-003 | Actual completed exposures, increase/hold/decrease/monitor, missing effort, bad-day/stall, feasible rounding/plates, live load-only correction, override and undo replay. | Load prefill/effort/override/quality/warm-up walkthrough and trace review. Confidence describes evidence, not gains. Increment/plate/gym additions are scoped packages, not mandatory on every release. | Desired load authority approved; release Pending. |
| M2B: actual-date scheduling | M0-HIST occurrences and M1 relationship/dose preservation; date contract. No unrelated M2A dependency. | SCHED-001, SCHED-002, SCHED-003, SCHED-004, SCHED-005, SCHED-006, SCHED-007, SCHED-008 | Date/timezone/week/duplicate/DST cases, lossless allocation, cross-week context, deterministic tie-break, revision/reschedule/infeasibility. | Tue/Fri/Sun picker/preview/placement journey; source/date diff and long-session/unknown-context warnings. Duration calibration/extended previews can be separately scoped after initial dates. | Date direction approved; release Pending. |

## M3–M6: intelligence and qualification

| Milestone / goal and scope | Dependencies | Requirements | Automated acceptance | Manual acceptance / evidence | Owner-acceptance state |
|---|---|---|---|---|---|
| M3: performance and optimization intelligence | M0-HIST; appropriate M2A load/effort/comparability and M2B actual dates/context. | PERF-001, PERF-002, PERF-003, PERF-004, PERF-005, PERF-006, PERF-007, PERF-008, PERF-009, PERF-010, REC-001, REC-002, REC-003, REC-004, AUTH-FID-008 | Comparable PR/trend cohorts, units/technique filters, denominator/count reconciliation, effective corrections, recommendation outcomes and no-write Authored advisory. | Dashboard explains load/rep/effort coverage/readiness/adherence/stalls/dose with unknown states; evidence-linked explanations/overrides; no muscle-growth or causal-optimality claims. | Pending. |
| M4: Customized consolidation/expansion | Explicit consent/legacy transition, normalized profile, authored boundaries, reliable history; accepted independent lifecycle/policy ownership. | GEN-001, GEN-002, GEN-003, GEN-004, GEN-005, GEN-006, GEN-007 | Active-control matrix, original construction, hard constraints or visible infeasibility, no source-layout replay, deterministic repair/accounting; metadata scoring remains frozen. | Preview/activate/mode transition and fallback walkthrough; profile origins and single-owner policy evidence. Broader split/scoring activation is separately gated. | Direction approved; mechanisms/release Pending. |
| M5: personal-response intelligence | M0-HIST and M2A/M2B/M3 qualified evidence; M4 if advice changes Customized design; longitudinal policy/sufficient data. | RESP-001, RESP-002, REC-004 | Null/noisy/known histories, confounder/sufficiency/stability/reversal and Authored no-write cases. | Predeclared hypothesis/window/outcome review and uncertainty; prospective evidence distinct from software correctness. | Direction approved; protocol/release Pending. |
| M6: mobile/offline/reliability qualification | Identity/retry/correction already qualified; chosen offline/device/security/operations scope; enabled feature evidence. | UX-001, UX-004, UX-005, SEC-007, OPS-005 | Browser/contract/retry/background/resume/conflict cases; performance and upgrade/recovery gates for enabled scope. | Real target devices/keyboard/screen reader/network shaping and repeated restore/security qualification. Accessibility applies to new flows before M6. | Pending; device/offline policy unresolved. |

GEN-008 wider splits, DATA-006 export and DATA-007 data-quality inbox remain proposed/deferred; allocate a future bounded package after their dependency/owner review. AUTH-FID-008 integrity view, SCHED-008 feasibility preview and REC-004 outcome review are proposals, not implicit global release blockers. The catalog retains all original features even where implementation is partial.

## Evidence, gates and decisions

A milestone requires goal/scope/requirements, dependency resolution, relevant automated and manual criteria, revision/environment/artifact-linked evidence, reviewed deviations and explicit owner acceptance. A plan, published document or passing subset is insufficient. Gate applicability follows controlling safety/mode/source/history invariants for changed/enabled capabilities; do not silently turn every feature proposal into a blocker.

The [evidence registry](../evidence/README.md#recorded-audit-baseline) preserves core 364/4, original API 430/18/8, selected recheck 12 passes, six behavioral API failures, web 51/1 and 102 test-global type diagnostics with isolation/snapshot limitations. No new runtime results supersede them.

Unresolved owner decisions before affected implementation: recovery availability/legacy JWT cutover; licensed source-fixture retention and source-approved-option ambiguities; legacy mode/occurrence/unit mapping; correction storage/concurrency strategy; started-date/carryover policy and local-week default; progression/comparability/confidence/spacing rules; operational RPO/RTO/ownership and session/ingress strategy; longitudinal protocol; target devices/offline scope. Desired outcomes and parallel ordering are established, while numerical mechanisms and release acceptance remain pending.

The completed, owner-reviewed documentation migration is recorded in the [authority migration report](../audits/2026-09-28-documentation-authority-migration.md). Select subsequent work through an explicitly authorized bounded package; documentation approval does not authorize runtime changes, deployment or database migration. Use the [single plan registry](../plans/README.md); historical next-task scripts and old roadmap checkmarks confer no authority. Remaining implementation detail requires separately bounded plans and approval.

## 2026-10-21 personal capability crosswalk (no new milestone)

The owner approved the [first-party-only personal WorkoutApp supplemental requirements, PERS-001–PERS-020](../requirements/personal-workoutapp-2026-10-21.md). They are **product outcomes**, not completed releases, new algorithmic policies or permission to alter Authored plans. Their placement, dependencies, priority waves and future Apple-only integration gates are recorded in the [personal capability crosswalk](personal-capability-crosswalk-2026-10-21.md). This document remains the **single M0–M6 roadmap**; neither the supplement nor the waves below adds a new top-level milestone.

Immediate gym-use execution/weight-unit/known-1RM/Today load corrections belong to existing [#103](https://github.com/Shadowgar/hypertrophyapp/issues/103) across M0/M2A/M6; the full-app design acceptance boundary remains [#105](https://github.com/Shadowgar/hypertrophyapp/issues/105) and draft [#108](https://github.com/Shadowgar/hypertrophyapp/pull/108). Actual-date/shift and duration intelligence follows M2B/M4 permission boundaries; effective comparable progression follows M2A; analytics/conditioning/body-context and recovery are M3; prospective personal-response evaluation and explanation are M5; app-only Apple XML import and separately scoped first-party native HealthKit/Watch work are future bounded M0-SAFE/M6-associated packages. Apple import has security/privacy gates and does not precondition immediate gym UX work. No third-party fitness/health/coaching app API or external AI-coach dependency is approved.

Current GitHub release evidence must not be confused with production state: merged [PR #107](https://github.com/Shadowgar/hypertrophyapp/pull/107) and draft design [PR #108](https://github.com/Shadowgar/hypertrophyapp/pull/108) are different boundaries. Source/version, tested environments, unresolved CI dispositions, owner visual acceptance and separately authorized deployment still apply. The [next coder handoff](../operations/next-coder-handoff-2026-10-21.md) retains its original read-only planning context; subsequent explicit design and implementation approvals govern #110–#112. The current [isolated integration qualification](../evidence/integration-2026-10-24/README.md) does not authorize main merge or deployment.

## Wave A gym reliability — bounded Today/resume slice, 2026-10-23

The owner separately authorized measured Today/resume implementation on a
focused PR stacked on PR #111, under the personal direction/crosswalk read
directly from unmerged PR #109 `4ac9c49`. This supplements existing M0-HIST/M6
qualification and PERS-002 / Issue #103; it creates no new milestone or training
policy. [Performance evidence](../evidence/today-performance-2026-10-23/README.md)
records the environment, datasets, samples, targets and measured limits.
[Release readiness](../evidence/today-performance-2026-10-23/RELEASE-READINESS.md)
retains physical-device, inherited-test, scanner and production boundaries.
Issue #103 and release acceptance remain partial; implementation does not
include merge, deployment, production migration or live-data changes.

## December 16 return-to-training recovery

The owner authorized the bounded [return-to-training package](../plans/return-to-training-recovery.md)
under M2B/M0-HIST/M6 and #103/#105 after the missed-week gym failure. Historical
discovery and existing guarded conversion address immediate usability. The plan
records subsequent priorities as pending direction, with no new milestone or
release acceptance. PR #138 remains a separate unmerged dependency.
