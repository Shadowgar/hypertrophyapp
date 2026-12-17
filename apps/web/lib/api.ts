export type InterfacePreferences = {theme_family: "graphite" | "charcoal" | "classic"; appearance: "light" | "dark" | "system"; weight_unit: "kg" | "lb"; revision: number};
import type {InventoryDocument,InventoryVariant,LocationProfile} from "./customized-inventory";
import { API_BASE_URL } from "@/lib/env";
const AUTH_TOKEN_KEY = "hypertrophy_token";
const AUTH_TOKEN_EVENT = "hypertrophy:auth-token-changed";

const PROGRAM_NAME_OVERRIDES: Record<string, string> = {
  pure_bodybuilding_phase_1_full_body: "Full Body Phase 1",
  pure_bodybuilding_phase_2_full_body: "Full Body Phase 2",
  full_body_v1: "Customize My Workout",
  customized_full_body_v1: "Customized Full Body",
  adaptive_full_body_gold_v0_1: "Make me a plan",
};

type ExerciseVideo = {
  youtube_url?: string;
} | null;

export type LoadContext = {
  unit: "kg";
  display_unit: "kg" | "lb";
  basis: "unknown" | "total_external" | "per_hand" | "machine_stack" | "bodyweight" | "added_bodyweight" | "assistance";
  increment?: number | null;
  increment_unit?: "kg" | "lb" | null;
  equipment_key?: string | null;
};
// Projections include provenance; request schemas accept only declared context fields.
export function declaredLoadContext(context: LoadContext): LoadContext {
  return { unit: "kg", display_unit: context.display_unit, basis: context.basis,
    ...(context.increment !== undefined ? { increment: context.increment } : {}),
    ...(context.increment_unit != null ? { increment_unit: context.increment_unit } : {}),
    ...(context.equipment_key !== undefined ? { equipment_key: context.equipment_key } : {}) };
}
export type LoadDecision = {
  id: string;
  evidence_revision: string;
  scope: "next_exposure" | "remaining_sets" | "initial_calibration";
  action: "increase" | "hold" | "decrease" | "monitor" | "estimate";
  recommended_weight: number | null;
  known_baseline_weight: number | null;
  prefill_available: boolean;
  reason_codes: string[];
  explanation: string;
  evidence: { completed_exposure_count: number; comparable_completed_exposure_count: number;
    consecutive_underperformance_count: number; actual_rpe_count: number; required_working_set_count: number;
    actual_rpe_sufficient: boolean; effective_set_ids: string[]; exposure_ids?: Array<{ workout_occurrence_id: string; exercise_occurrence_id: string }> };
  equipment_feasibility: { status: "declared_increment" | "declared_inventory" | "compatibility_increment_unverified" | "unknown";
    increment?: number | null; increment_unit?: string | null; limitations: string[] };
  decision_trace: Record<string, unknown>;
};
export type EffectiveLoadSet = {
  command_id?: string | null;
  actual_rir?:number|null;technique_quality?:"acceptable"|"poor"|"unknown"|null;pain?:boolean|null;
  id: string; set_index: number; reps: number; weight: number; rpe: number | null;
  set_kind: string | null; parent_set_index: number | null; technique: Record<string, unknown> | null; created_at: string;
};
export type AuthoredWarmupGuidance = {
  version: "authored-warmup-v1";
  id?: string;
  evidence_revision?: string;
  source_count: string | null;
  count: number | null;
  status: "none" | "manual" | "suggested";
  source_instructions: string;
  sets: Array<{ set_index: number; suggested_weight: number | null; reps_min: number | null; reps_max: number | null; percent: number | null }>;
  reason_codes: string[];
  explanation: string;
  equipment_feasibility: Record<string, unknown>;
  decision_trace: Record<string, unknown>;
};
export type AuthoredCalibrationInput = {
  method: "known_1rm" | "recent_set"; load: number; unit: "lb" | "kg";
  observed_date: string; reps?: number; rir?: number; confirmed: boolean;
  variant_id: string; setup_details: string;
  attainable: { unit: "lb" | "kg"; values: number[] } | { unit: "lb" | "kg"; min: number; step: number; max: number };
};
export type InitialCalibrationCommand = {
  command_id: string; exercise_occurrence_id: string; load_context: LoadContext;
  calibration: AuthoredCalibrationInput;
};
export type LoadIntelligence = {
  initial_estimate?: (LoadDecision & {status: "provisional" | "unavailable"; reported_1rm?: number | null; estimated_1rm?: number | null}) | null;
  calibration?: {id: string; revision: number; requires_confirmation: boolean; input: AuthoredCalibrationInput; load_context: LoadContext} | null;
  next_exposure: LoadDecision; remaining_sets: LoadDecision | null;
  load_context: LoadContext; effective_sets: EffectiveLoadSet[];
  warmup_guidance?: AuthoredWarmupGuidance | null;
};

export type AuthoredTarget = {
  kind: "reps" | "amrap" | "text" | "unknown" | "rpe" | "rir";
  raw: string | null; min?: number | null; max?: number | null; approximate?: boolean;
};
export type AuthoredPrescription = {
  version: "authored-prescription-v1";
  raw: Record<string, string | null>;
  sets: Array<{ set_index: number; set_type: string; rep_target: AuthoredTarget;
    effort_target: AuthoredTarget; rest: string | null; intensity_technique: string | null; source_set_id?: string | null }>;
};

export type SourceApprovedAlternative = { option_id: string; id: string; name: string;
  load_semantics: string; video_url?: string | null; permission: Record<string, unknown> };

type AuthoredExecutionFields = {
  performed_variant?: SourceApprovedAlternative | null;
  substitution_consent?: Record<string, unknown> | null;
  authored_constraint?: { status: string; execution_status?: string; revision: number; reasons: Array<{kind: string; details: string[]}>;
    allowed_alternatives: SourceApprovedAlternative[] };

  authored_prescription?: AuthoredPrescription | null;
  source_lineage?: Record<string, unknown> | null;
  source_relationships?: Array<{ kind: string; group_id: string; source_slot_ids: string[]; source_set_ids: string[]; role: string; hard: boolean; source_row: number; raw: string }>;
  load_semantics?: string | null;
  execution_modifiers?: Record<string, unknown> | null;
  last_set_intensity_technique?: string | null;
  warm_up_sets?: string | null;
  working_sets?: string | null;
  reps?: string | null;
  early_set_rpe?: string | null;
  last_set_rpe?: string | null;
  rest?: string | null;
  tracking_set_1?: string | null;
  tracking_set_2?: string | null;
  tracking_set_3?: string | null;
  tracking_set_4?: string | null;
  substitution_option_1?: string | null;
  substitution_option_2?: string | null;
  demo_url?: string | null;
  video_url?: string | null;
  video?: ExerciseVideo;
};

export type WorkoutExercise = AuthoredExecutionFields & {
  customized_receipts?: EffectiveLoadSet[];
  customized_load_decision?: CustomizedLoadDecision;
  customized?: { target_kind: string; target_min: number; target_max: number; rest_seconds: {low:number;high:number}; identity: {basis:LoadContext["basis"];equipment_key:string;setup:string;unit:string} };
  load_intelligence?: LoadIntelligence | null;
  exercise_occurrence_id?: string;
  id: string;
  primary_exercise_id?: string;
  name: string;
  sets: number;
  rep_range: [number, number] | null;
  recommended_working_weight: number | null;
  /** Warmup weights in kg (from API); used to show warm-up set prescriptions. */
  warmups?: number[];
  slot_role?: string | null;
  substitution_candidates?: string[];
  notes?: string | null;
  completed_sets?: number;
  live_recommendation?: WorkoutLiveRecommendation;
};

export type WorkoutLiveRecommendation = {
  completed_sets: number;
  remaining_sets: number;
  recommended_reps_min: number | null;
  recommended_reps_max: number | null;
  recommended_weight: number | null;
  guidance: string;
  guidance_rationale?: string;
  decision_trace?: Record<string, unknown>;
};

export type TrainingExecutionContext = { id: string; local_day: string; timezone: string };

export type WorkoutSession = {
  execution_context?: TrainingExecutionContext | null;
  execution_context_id?: string | null;
  sequence_id?: string | null;
  program_template_id?: string | null;
  selected_program_id?: string | null;
  customized?: boolean | {proposal_id?:string};
  workout_occurrence_id?: string;
  session_id: string;
  title: string;
  date: string;
  day_role?: string | null;
  resume?: boolean;
  daily_quote?: {
    text: string;
    author: string;
    source: string;
  };
  mesocycle?: {
    week_index: number;
    authored_week_index?: number | null;
    authored_week_role?: string | null;
    authored_sequence_complete?: boolean;
    phase_transition_pending?: boolean;
    post_authored_behavior?: string | null;
    trigger_weeks_base: number;
    trigger_weeks_effective: number;
    is_deload_week: boolean;
    deload_reason: string;
  };
  deload?: {
    active: boolean;
    set_reduction_pct: number;
    load_reduction_pct: number;
    reason: string;
  };
  exercises: WorkoutExercise[];
};

export type WorkoutProgress = {
  workout_occurrence_id?: string;
  workout_id: string;
  completed_total: number;
  planned_total: number;
  percent_complete: number;
  exercises: Array<{
    load_intelligence?: LoadIntelligence | null;
    exercise_id: string;
    exercise_occurrence_id?: string;
    planned_sets: number;
    completed_sets: number;
  }>;
};

export type Profile = {
  session_time_budget_minutes?: number | null;
  email: string;
  initial_setup_available?: boolean;
  setup_status?: "initial" | "planning" | "established";
  setup_field_presence?: Record<"age" | "weight" | "days_available" | "selected_program_id", boolean>;
  name: string;
  age: number;
  weight: number;
  gender: string;
  split_preference: string;
  training_location?: string | null;
  equipment_profile: string[];
  weak_areas?: string[];
  onboarding_answers?: Record<string, unknown>;
  days_available: number | null;
  schedule_mode?: "calendar" | "flexible";
  expected_sessions_per_week?: number | null;
  effective_days_available?: number | null;
  effective_program_id?: string | null;
  scheduling_timezone?: string | null;
  nutrition_phase: string | null;
  calories: number | null;
  protein: number | null;
  fat: number | null;
  carbs: number | null;
  selected_program_id?: string | null;
  program_selection_mode: "manual" | "auto";
  choose_for_me_family?: "full_body" | "upper_lower" | "push_pull" | null;
  choose_for_me_diagnostics?: Record<string, unknown>;
};

/** Saved-answer presence is separate from legacy response compatibility defaults. */
export function savedSetupValue<K extends keyof NonNullable<Profile["setup_field_presence"]>>(
  profile: Profile | null | undefined, field: K,
): NonNullable<Profile[K]> | null {
  return profile?.setup_field_presence?.[field] === false ? null : profile?.[field] ?? null;
}

export type GeneratedOnboardingDislikedTags = {
  disliked_exercises: string[];
  disliked_equipment: string[];
};

export type GeneratedOnboardingPayload = {
  goal_mode: "hypertrophy" | "strength" | "size_strength" | null;
  target_days: 2 | 3 | 4 | 5 | null;
  session_time_band_source: "30_45" | "50_70" | "75_100" | null;
  training_status: "new" | "returning" | "normal" | "advanced" | null;
  trained_consistently_last_4_weeks: boolean | null;
  equipment_pool: string[];
  movement_restrictions: string[];
  recovery_modifier: "low" | "normal" | "high" | null;
  weakpoint_targets: string[];
  preference_bias: "free_weights" | "machines_cables" | "mixed" | null;
  height_cm: number | null;
  bodyweight_kg: number | null;
  bodyweight_exercise_comfort: "comfortable" | "mixed" | "limited" | null;
  disliked_tags: GeneratedOnboardingDislikedTags | null;
};

export type GeneratedOnboardingUpsertRequest = {
  generated_onboarding: GeneratedOnboardingPayload;
  mark_complete?: boolean;
};

export type GeneratedOnboardingResponse = {
  generated_onboarding: GeneratedOnboardingPayload;
  generated_onboarding_version: string;
  generated_onboarding_completed_at: string | null;
  generated_onboarding_complete: boolean;
  missing_fields: string[];
  profile_completeness: "low" | "medium" | "high";
};

export type GeneratedTrainingProfileDebug = {
  selected_program_id: string;
  path_family: "authored" | "generated";
  decision_profile: Record<string, unknown>;
  runtime_active: Record<string, unknown>;
  trace_only_controls: Record<string, unknown>;
  decision_trace: Record<string, unknown>;
};

export type ProgramRecommendation = {
  current_program_id: string;
  recommended_program_id: string;
  reason: string;
  rationale?: string;
  decision_trace?: Record<string, unknown>;
  compatible_program_ids: string[];
  generated_at: string;
};

export type ProgramTemplateOption = {
  id: string;
  slug?: string;
  name?: string;
  description?: string;
  split?: string;
  days_supported?: number[];
};

export type GeneratedWeekExercise = AuthoredExecutionFields & {
  customized?: WorkoutExercise["customized"];
  exercise_occurrence_id?: string;
  id: string;
  primary_exercise_id?: string | null;
  name: string;
  sets: number;
  rep_range: [number, number] | null;
  recommended_working_weight: number;
  slot_role?: string | null;
  primary_muscles?: string[];
  substitution_candidates?: string[];
  notes?: string | null;
  adaptive_rationale?: string;
};

export type GeneratedWeekSession = {
  workout_occurrence_id?: string;
  session_id: string;
  title: string;
  date: string;
  day_role?: string | null;
  exercises: GeneratedWeekExercise[];
};

export type GeneratedWeekPlan = {
  plan_id?: string;
  customized?: {proposal_id?:string};
  schedule?: {
    mode: string;
    timezone: string;
    selected_dates: string[];
    placement_revision: number;
    preview_digest?: string;
    preview_digest_version?: string;
    spacing?: { gap_days: number[]; warnings: string[]; previous_date?: string | null; next_date?: string | null };
  };
  program_template_id: string;
  split: string;
  phase: string;
  week_start: string;
  user: {
    name?: string | null;
    days_available: number;
  };
  sessions: GeneratedWeekSession[];
  missed_day_policy: string;
  weekly_volume_by_muscle: Record<string, number>;
  muscle_coverage: {
    minimum_sets_per_muscle?: number;
    covered_muscles?: string[];
    under_target_muscles?: string[];
    untracked_exercise_count?: number;
  };
  mesocycle: {
    week_index: number;
    authored_week_index?: number | null;
    authored_week_role?: string | null;
    authored_sequence_complete?: boolean;
    phase_transition_pending?: boolean;
    post_authored_behavior?: string | null;
    trigger_weeks_base: number;
    trigger_weeks_effective: number;
    is_deload_week: boolean;
    deload_reason: string;
  };
  deload: {
    active: boolean;
    set_reduction_pct: number;
    load_reduction_pct: number;
    reason: string;
  };
  adaptive_review?: {
    global_set_delta: number;
    global_weight_scale: number;
    weak_point_exercises: string[];
    week_start?: string;
    reviewed_on?: string;
    decision_trace?: Record<string, unknown>;
  };
  applied_frequency_adaptation?: {
    template_id: string;
    target_days: number;
    duration_weeks: number;
    weeks_remaining_before_apply: number;
    weeks_remaining_after_apply: number;
    weak_areas: string[];
    completed?: boolean;
    decision_trace?: Record<string, unknown>;
  };
  template_selection_trace: Record<string, unknown>;
  generation_runtime_trace: Record<string, unknown>;
  decision_trace?: Record<string, unknown>;
};

export type SelectedDatePlanRequest = {
  adapt_availability?: boolean;
  template_id?: string | null;
  week_start: string;
  selected_dates: string[];
  timezone: string;
  expected_placement_revision: number;
};

export type SchedulingContext = {
  timezone: string;
  local_today: string;
  current_week_start?: string;
  week_start: string;
  selected_dates: string[];
  placement_revision: number;
  plan: GeneratedWeekPlan | null;
};

export function getProgramDisplayName(program: ProgramTemplateOption): string {
  const aliasName = PROGRAM_NAME_OVERRIDES[program.id];
  if (aliasName) {
    return aliasName;
  }
  const preferred = program.name?.trim();
  if (preferred) {
    return preferred;
  }
  const source = program.slug?.trim() || program.id;
  const suffixMatch = /_v(\d+)$/i.exec(source);
  const withoutSuffix = suffixMatch ? source.slice(0, -suffixMatch[0].length) : source;
  const spaced = withoutSuffix.replaceAll("_", " ").replaceAll("-", " ");
  const normalized = suffixMatch ? `${spaced} v${suffixMatch[1]}` : spaced;
  return normalized
    .trim()
    .split(/\s+/)
    .map((part) => (part.length ? part[0].toUpperCase() + part.slice(1) : part))
    .join(" ");
}

export type ProgramSwitchResponse = {
  status: "confirmation_required" | "switched" | "unchanged";
  current_program_id: string;
  target_program_id: string;
  recommended_program_id: string;
  reason: string;
  rationale?: string;
  decision_trace?: Record<string, unknown>;
  requires_confirmation: boolean;
  applied: boolean;
};

export type IntelligenceCoachPreviewRequest = {
  template_id?: string | null;
  from_days: number;
  to_days: number;
  completion_pct: number;
  adherence_score: number;
  soreness_level: SorenessSeverity;
  average_rpe?: number | null;
  current_phase: "accumulation" | "intensification" | "deload";
  weeks_in_phase: number;
  stagnation_weeks: number;
  readiness_score?: number | null;
  lagging_muscles: string[];
  target_min_sets: number;
};

export type IntelligenceCoachPreviewResponse = {
  recommendation_id: string;
  template_id: string;
  program_name: string;
  schedule: {
    from_days: number;
    to_days: number;
    kept_sessions: string[];
    dropped_sessions: string[];
    added_sessions: string[];
    risk_level: "low" | "medium" | "high";
    muscle_set_delta: Record<string, number>;
    tradeoffs: string[];
  };
  progression: {
    action: "progress" | "hold" | "deload";
    load_scale: number;
    set_delta: number;
    reason: string;
    rationale?: string;
  };
  phase_transition: {
    next_phase: "accumulation" | "intensification" | "deload";
    reason: string;
    rationale?: string;
    authored_sequence_complete?: boolean;
    transition_pending?: boolean;
    recommended_action?: string | null;
    post_authored_behavior?: string | null;
  };
  specialization: {
    focus_muscles: string[];
    focus_adjustments: Record<string, number>;
    donor_adjustments: Record<string, number>;
    uncompensated_added_sets: number;
  };
  media_warmups: {
    total_exercises: number;
    video_linked_exercises: number;
    video_coverage_pct: number;
    sample_warmups: Array<{
      exercise_id: string;
      warmups: number[];
    }>;
  };
  decision_trace: Record<string, unknown>;
};

export type ApplyPhaseDecisionResponse = {
  status: string;
  recommendation_id: string;
  applied_recommendation_id?: string | null;
  requires_confirmation: boolean;
  applied: boolean;
  next_phase: "accumulation" | "intensification" | "deload";
  reason: string;
  rationale?: string;
  decision_trace: Record<string, unknown>;
};

export function resolveReasonText(rationale?: string | null, reason?: string | null): string | null {
  const preferred = rationale?.trim();
  if (preferred) {
    return preferred;
  }
  const fallback = reason?.trim();
  if (!fallback) {
    return null;
  }
  return fallback;
}

export type ApplySpecializationDecisionResponse = {
  status: string;
  recommendation_id: string;
  applied_recommendation_id?: string | null;
  requires_confirmation: boolean;
  applied: boolean;
  focus_muscles: string[];
  focus_adjustments: Record<string, number>;
  donor_adjustments: Record<string, number>;
  uncompensated_added_sets: number;
  decision_trace: Record<string, unknown>;
};

export type CoachingRecommendationTimelineEntry = {
  recommendation_id: string;
  recommendation_type: string;
  status: string;
  template_id: string;
  current_phase: string;
  recommended_phase: string;
  progression_action: string;
  rationale: string;
  focus_muscles: string[];
  created_at: string;
  applied_at?: string | null;
};

export type CoachingRecommendationTimelineResponse = {
  entries: CoachingRecommendationTimelineEntry[];
};

export type FrequencyAdaptationDecision = {
  action: "preserve" | "combine" | "rotate" | "reduce";
  exercise_id: string;
  source_day_id: string;
  target_day_id?: string | null;
  reason: string;
};

export type FrequencyAdaptationWeekResult = {
  week_index: number;
  adapted_training_days: number;
  adapted_days: Array<{
    day_id: string;
    source_day_ids: string[];
    exercise_ids: string[];
  }>;
  decisions: FrequencyAdaptationDecision[];
  coverage_before: Record<string, number>;
  coverage_after: Record<string, number>;
  rationale: string;
};

export type FrequencyAdaptationResult = {
  program_id: string;
  from_days: number;
  to_days: number;
  duration_weeks: number;
  weak_areas: string[];
  weeks: FrequencyAdaptationWeekResult[];
  rejoin_policy: string;
  decision_trace?: Record<string, unknown>;
};

export type FrequencyAdaptationApplyResponse = {
  status: string;
  program_id: string;
  target_days: number;
  duration_weeks: number;
  weeks_remaining: number;
  weak_areas: string[];
  decision_trace?: Record<string, unknown>;
};

export type GuideProgram = {
  id: string;
  name: string;
  split: string;
  days_supported: number[];
  description: string;
};

export type GuideProgramDetail = {
  id: string;
  name: string;
  description: string;
  split: string;
  days_supported: number[];
  days: Array<{
    day_index: number;
    day_name: string;
    exercise_count: number;
    first_exercise_id?: string | null;
  }>;
};

export type GuideDayDetail = {
  program_id: string;
  day_index: number;
  day_name: string;
  exercises: Array<{
    id: string;
    primary_exercise_id?: string | null;
    name: string;
    notes?: string | null;
    video_youtube_url?: string | null;
  }>;
};

export type GuideExerciseDetail = {
  program_id: string;
  exercise: {
    id: string;
    primary_exercise_id?: string | null;
    name: string;
    notes?: string | null;
    video_youtube_url?: string | null;
  };
};

export type WorkoutSetFeedback = {
  customized_receipts?: EffectiveLoadSet[];
  load_intelligence?: LoadIntelligence | null;
  rpe?: number | null;
  workout_occurrence_id?: string;
  exercise_occurrence_id?: string;
  command_id?: string;
  id: string;
  primary_exercise_id: string;
  exercise_id: string;
  set_index: number;
  reps: number;
  weight: number;
  set_kind?: string | null;
  parent_set_index?: number | null;
  technique?: Record<string, unknown> | null;
  planned_reps_min: number | null;
  planned_reps_max: number | null;
  planned_weight: number | null;
  rep_delta: number | null;
  weight_delta: number | null;
  next_working_weight: number | null;
  guidance: string;
  guidance_rationale: string;
  decision_trace?: Record<string, unknown>;
  live_recommendation: WorkoutLiveRecommendation;
  created_at: string;
};

export type WorkoutExerciseSummary = {
  load_intelligence?: LoadIntelligence | null;
  performed_variant?: SourceApprovedAlternative | null;
  substitution_consent?: Record<string, unknown> | null;
  load_recommendation_available?: boolean;
  load_semantics?: string | null;
  exercise_occurrence_id?: string;
  exercise_id: string;
  primary_exercise_id?: string | null;
  name: string;
  planned_sets: number;
  planned_reps_min: number | null;
  planned_reps_max: number | null;
  planned_weight: number | null;
  performed_sets: number;
  average_performed_reps: number;
  average_performed_weight: number;
  completion_pct: number;
  rep_delta: number | null;
  weight_delta: number;
  next_working_weight: number | null;
  guidance: string;
  guidance_rationale: string;
  decision_trace?: Record<string, unknown>;
};

export type WorkoutSummary = {
  workout_occurrence_id?: string;
  workout_id: string;
  completed_total: number;
  planned_total: number;
  percent_complete: number;
  overall_guidance: string;
  overall_rationale: string;
  decision_trace?: Record<string, unknown>;
  exercises: WorkoutExerciseSummary[];
};

export type WeeklyCheckinPayload = {
  week_start: string;
  body_weight: number;
  adherence_score: number;
  notes?: string;
};

export type HistoryWeeklyCheckinEntry = {
  week_start: string;
  body_weight: number;
  adherence_score: number;
  notes?: string | null;
  created_at: string;
};

export type HistoryWeeklyCheckinResponse = {
  entries: HistoryWeeklyCheckinEntry[];
};

export type HistoryBodyweightPoint = {
  week_start: string;
  body_weight: number;
};

export type HistoryStrengthTrendPoint = {
  week_start: string;
  max_weight: number;
  avg_est_1rm: number;
};

export type HistoryStrengthTrend = {
  exercise_id: string;
  total_sets: number;
  latest_weight: number;
  pr_weight: number;
  pr_delta: number;
  points: HistoryStrengthTrendPoint[];
};

export type HistoryPrHighlight = {
  exercise_id: string;
  pr_weight: number;
  previous_pr_weight: number;
  pr_delta: number;
};

export type HistoryBodyMeasurementTrend = {
  name: string;
  unit: string;
  latest_value: number;
  delta: number;
  points: Array<{
    measured_on: string;
    value: number;
  }>;
};

export type HistoryHeatmapCell = {
  day_index: number;
  sets: number;
  volume: number;
};

export type HistoryVolumeHeatmap = {
  max_volume: number;
  weeks: Array<{
    week_start: string;
    days: HistoryHeatmapCell[];
  }>;
};

export type HistoryLoadSeries = {
  series_id: string; exercise_id: string; exercise_name: string; basis: string; equipment_key: string; unit: "kg";
  points: Array<{week_start: string; max_weight: number}>;
};

export type HistoryAnalyticsResponse = {
  load_series?: HistoryLoadSeries[];
  load_series_unknown_sets?: number;
  window: {
    start_date: string;
    end_date: string;
    limit_weeks: number;
    checkin_limit: number;
  };
  checkins: HistoryWeeklyCheckinEntry[];
  adherence: {
    average_score: number;
    average_pct: number;
    latest_score: number;
    trend_delta: number;
    high_readiness_streak: number;
  };
  bodyweight_trend: HistoryBodyweightPoint[];
  strength_trends: HistoryStrengthTrend[];
  pr_highlights: HistoryPrHighlight[];
  body_measurement_trends: HistoryBodyMeasurementTrend[];
  volume_heatmap: HistoryVolumeHeatmap;
};

export type HistoryDayStatus = "complete" | "partial" | "scheduled" | "rest" | "unknown";
export type HistorySessionStatus = HistoryDayStatus | "ended_early" | "amended_incomplete" | "active" | "paused" | "planned";
export type HistoryOccurrenceStatus = {
  workout_occurrence_id: string; workout_id?: string; title: string; program_id?: string | null;
  status: HistorySessionStatus; working_sets_completed: number; working_sets_planned: number | null;
};
export type HistoryCalendarDay = {
  status?: HistoryDayStatus;
  working_sets_completed?: number;
  working_sets_planned?: number | null;
  occurrences?: HistoryOccurrenceStatus[];
  date: string;
  weekday: number;
  set_count: number;
  exercise_count: number;
  total_volume: number;
  completed: boolean;
  program_ids: string[];
  muscles: string[];
  pr_count: number;
  pr_exercises: string[];
};

export type HistoryCalendarResponse = {
  start_date: string;
  end_date: string;
  active_days: number;
  current_streak_days: number;
  longest_streak_days: number;
  days: HistoryCalendarDay[];
};

export type HistoryDaySet = {
  id?: string; set_kind?: string|null; parent_set_index?: number|null; supersedes_id?: string|null; actual_rir?: number|null;
  original_authored_name?: string | null;
  workout_occurrence_id?: string | null;
  exercise_occurrence_id?: string | null;
  source_lineage?: Record<string, unknown> | null;
  performed_variant?: SourceApprovedAlternative | null;
  substitution_consent?: Record<string, unknown> | null;
  set_index: number;
  reps: number;
  weight: number;
  rpe?: number | null;
  created_at: string;
};

export type HistoryDayExercise = {
  exercise_occurrence_id?: string | null;
  exercise_id: string;
  primary_exercise_id?: string | null;
  planned_name?: string | null;
  primary_muscles?: string[];
  total_sets: number;
  total_volume: number;
  planned_sets?: number | null;
  set_delta?: number | null;
  sets: HistoryDaySet[];
};

export type HistoryDayWorkout = {
  workout_occurrence_id?: string | null;
  title?: string | null;
  workout_id: string;
  program_id?: string | null;
  total_sets: number;
  total_volume: number;
  planned_sets_total?: number;
  set_delta?: number;
  exercises: HistoryDayExercise[];
};

export type HistoryDayDetailResponse = {
  date: string;
  workouts: HistoryDayWorkout[];
  totals: {
    set_count: number;
    exercise_count: number;
    total_volume: number;
    planned_set_count?: number;
    set_delta?: number;
  };
};

export type WeeklyExerciseFault = {
  primary_exercise_id: string;
  exercise_id: string;
  name: string;
  planned_sets: number;
  completed_sets: number;
  completion_pct: number;
  target_reps_min: number;
  target_reps_max: number;
  average_performed_reps: number;
  target_weight: number;
  average_performed_weight: number;
  guidance: string;
  fault_score: number;
  fault_level: string;
  fault_reasons: string[];
};

export type WeeklyPerformanceSummary = {
  previous_week_start: string;
  previous_week_end: string;
  planned_sets_total: number;
  completed_sets_total: number;
  completion_pct: number;
  faulty_exercise_count: number;
  exercise_faults: WeeklyExerciseFault[];
};

export type WeeklyReviewStatus = {
  today_is_sunday: boolean;
  review_required: boolean;
  current_week_start: string;
  week_start: string;
  previous_week_start: string;
  previous_week_end: string;
  existing_review_submitted: boolean;
  previous_week_summary?: WeeklyPerformanceSummary | null;
};

export type WeeklyExerciseAdjustment = {
  primary_exercise_id: string;
  set_delta: number;
  weight_scale: number;
  rationale: string;
};

export type WeeklyPlanAdjustment = {
  global_set_delta: number;
  global_weight_scale: number;
  weak_point_exercises: string[];
  exercise_overrides: WeeklyExerciseAdjustment[];
};

export type WeeklyReviewPayload = {
  body_weight: number;
  calories: number;
  protein: number;
  fat: number;
  carbs: number;
  adherence_score: number;
  sessions_next_week?: number;
  notes?: string;
  nutrition_phase?: string;
  week_start?: string;
};

export type WeeklyReviewResponse = {
  status: string;
  week_start: string;
  previous_week_start: string;
  readiness_score: number;
  global_guidance: string;
  fault_count: number;
  summary: WeeklyPerformanceSummary;
  adjustments: WeeklyPlanAdjustment;
  decision_trace: Record<string, unknown>;
};

export type SorenessSeverity = "none" | "mild" | "moderate" | "severe";

export type SorenessEntry = {
  id: string;
  entry_date: string;
  severity_by_muscle: Record<string, SorenessSeverity>;
  notes?: string | null;
  created_at: string;
};

export type SorenessCreatePayload = {
  entry_date: string;
  severity_by_muscle: Record<string, SorenessSeverity>;
  notes?: string;
};

export type PasswordResetRequestResponse = {
  status: string;
  reset_token?: null;
};

export function getToken(): string | null {
  if (globalThis.window === undefined) {
    return null;
  }
  return localStorage.getItem(AUTH_TOKEN_KEY);
}

function emitAuthTokenChanged(): void {
  if (typeof globalThis.window === "undefined") {
    return;
  }
  globalThis.dispatchEvent(new Event(AUTH_TOKEN_EVENT));
}

export function setAuthToken(token: string): void {
  if (typeof globalThis.window === "undefined") {
    return;
  }
  localStorage.setItem(AUTH_TOKEN_KEY, token);
  emitAuthTokenChanged();
}

export function clearAuthToken(): void {
  if (typeof globalThis.window === "undefined") {
    return;
  }
  localStorage.removeItem(AUTH_TOKEN_KEY);
  emitAuthTokenChanged();
}

export class ApiError extends Error {
  constructor(message: string, public readonly status: number, public readonly code?: string) {
    super(message); this.name = "ApiError";
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const token = getToken();
  const headers = new Headers(init?.headers);
  headers.set("Content-Type", "application/json");
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  const res = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers,
    cache: "no-store",
  });

  if (!res.ok) {
    if (res.status === 401 && token && getToken() === token) {
      clearAuthToken();
    }
    const text = await res.text();
    let code: string | undefined;
    let ownedMessage: string | undefined;
    try { const body = JSON.parse(text); if (body.detail && typeof body.detail === "object") {
      if (typeof body.detail.code === "string") code = body.detail.code;
      if (typeof body.detail.message === "string") ownedMessage = body.detail.message;
    } } catch { /* retain existing text/error normalization */ }
    throw new ApiError(ownedMessage ?? parseApiErrorMessage(text, res.status), res.status, code);
  }

  return (await res.json()) as T;
}

/** Bound reads only. A timed-out mutation must never be assumed rejected. */
export const WORKOUT_READ_TIMEOUT_MS = 15_000;
async function readRequest<T>(path: string): Promise<T> {
  const controller = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  const deadline = new Promise<never>((_resolve, reject) => {
    timer = setTimeout(() => {
      reject(new Error("The workout read timed out. Check your connection and retry."));
      controller.abort();
    }, WORKOUT_READ_TIMEOUT_MS);
    timer.unref?.();
  });
  try { return await Promise.race([request<T>(path, { signal: controller.signal }), deadline]); }
  finally { clearTimeout(timer); }
}

function parseApiErrorMessage(raw: string, status: number): string {
  const fallback = raw || `HTTP ${status}`;
  try {
    const parsed = JSON.parse(raw) as { detail?: string | Array<{ msg?: string }> };
    if (typeof parsed.detail === "string" && parsed.detail.trim().length > 0) {
      return parsed.detail;
    }
    if (Array.isArray(parsed.detail)) {
      const messages = parsed.detail
        .map((entry) => (typeof entry?.msg === "string" ? entry.msg.trim() : ""))
        .filter((message) => message.length > 0);
      if (messages.length > 0) {
        return messages.join(" ");
      }
    }
  } catch {
    return fallback;
  }
  return fallback;
}

export type NextPlannedWorkout = {
  plan_id: string;
  workout_occurrence_id: string;
  original_date: string;
  local_today: string;
  timezone: string;
  program_template_id: string;
  placement_revision: number;
  session: WorkoutSession;
  can_move: boolean;
  blocked_reason: string | null;
  preview_digest: string | null;
};


export type TrainingOperation = "start" | "pause" | "resume" | "finish" | "end-early" | "reconcile" | "retire";
export type TrainingNext = {
  program_id?: string; source_sessions?: number; source_weeks?: number; source_week?: number | null;
  completed_sessions?: number; remaining_sessions?: number;
  mode: "calendar" | "flexible";
  sequence_id?: string; revision?: number; source_position?: number; state?: string;
  action: "start" | "resume" | "active" | "finish" | "none" | "blocked";
  session?: WorkoutSession | null; occurrence_id?: string | null; execution_context?: TrainingExecutionContext | null;
  local_day?: string; timezone?: string; digest?: string;
  coverage?: {known: boolean; required: number; completed: number; missing: Array<{exercise_occurrence_id: string; set_index: number; name: string}>; complete: boolean};
  blockers?: Array<{code: string; message?: string; earliest_day?: string}>;
  resolution_options?: string[]; source_notice?: string; expected_sessions_per_week?: number | null;
};
export type TrainingCommand = {command_id: string; expected_revision: number; occurrence_id: string | null;
  expected_digest: string; expected_local_day: string; confirmed: true; reason?: string};
export type TrainingEnrollmentInput = {program_id: string; timezone: string; expected_sessions_per_week: number | null; switch_plan_id?: string | null; restart_plan_ids?: string[]};
export type TrainingEnrollmentPreview = {digest: string; program_id: string; session_count: number; total_working_sets: number;
  first_session: Omit<WorkoutSession, "title"> & {title?: string; name?: string}; legacy_plan_id?: string | null; available: boolean;
  blockers?: Array<{code: string; message?: string}>; source_notice?: string};

export type TrainingRecovery = {
  outstanding_count: number; restart_plan_ids?: string[]; switch_plan_id: string | null; next: TrainingNext;
  plans: Array<{plan_id: string; week_start: string; program_id: string | null; program_week: number | null;
    outstanding: boolean; completed_workouts: number | null; remaining_workouts: number | null; last_training_date?: string | null;
    sessions: Array<{name: string; scheduled_date: string | null;
      coverage: {known: boolean; required: number | null; completed: number; complete: boolean}}>}>;
};

export const api = {
  reviewControl: (action: string) => request<{digest:string; sets:number}>("/training/control/review", {method:"POST", body:JSON.stringify({action})}),
  confirmControl: (action:string, digest:string, confirmation:string) => request<{occurrence_id:string|null}>("/training/control/confirm", {method:"POST", body:JSON.stringify({action,digest,confirmation})}),
  programVolume: (id:string) => readRequest<{weeks:number[]; sessions:number; working_sets:number; exercises:number}>("/training/volume/"+encodeURIComponent(id)),
  getTrainingRecovery: () => readRequest<TrainingRecovery>("/training/recovery"),
  getNextTraining: () => readRequest<TrainingNext>("/training/next"),
  previewTrainingEnrollment: (payload: TrainingEnrollmentInput) => request<TrainingEnrollmentPreview>("/training/enroll/preview", {method: "POST", body: JSON.stringify(payload)}),
  enrollTraining: (payload: TrainingEnrollmentInput & {preview_digest: string; command_id: string; confirmed: true}) => request<TrainingNext>("/training/enroll", {method: "POST", body: JSON.stringify(payload)}),
  commandTraining: (sequenceId: string, operation: TrainingOperation, payload: TrainingCommand) => request<TrainingNext>(`/training/${encodeURIComponent(sequenceId)}/${operation}`, {method: "POST", body: JSON.stringify(payload)}),
  health: () => request<{ status: string; date: string; version?: string }>("/health"),
  getTodayWorkout: () => readRequest<WorkoutSession>("/workout/today"),
  getNextPlannedWorkout: () => request<NextPlannedWorkout | null>("/workout/next-planned"),
  moveNextPlannedWorkout: (payload: {
    plan_id: string; workout_occurrence_id: string; expected_original_date: string;
    expected_local_today: string; expected_placement_revision: number;
    expected_preview_digest: string; confirmed: true;
  }) => request<GeneratedWeekPlan>("/workout/next-planned/move", {method: "POST", body: JSON.stringify(payload)}),
  decideAuthoredSubstitution: (workoutId: string, payload: { command_id: string; exercise_id: string;
    exercise_occurrence_id: string; expected_revision: number; expected_source_lineage: Record<string, unknown>;
    action: "report" | "confirm" | "decline"; reason?: "equipment" | "pain" | "safety"; option_id?: string }) =>
    request<{ exercise: WorkoutExercise; workout_occurrence_id: string }>(`/workout/${workoutId}/authored-substitution`,
      { method: "POST", body: JSON.stringify(payload) }),
  getWorkoutProgress: (workoutId: string) => readRequest<WorkoutProgress>(`/workout/${encodeURIComponent(workoutId)}/progress`),
  getWorkoutSummary: (workoutId: string) => request<WorkoutSummary>(`/workout/${encodeURIComponent(workoutId)}/summary`),
  generateWeek: (templateId?: string | null, targetDays?: number | null) =>
    request<GeneratedWeekPlan>("/plan/generate-week", {
      method: "POST",
      body: JSON.stringify({
        ...(templateId ? { template_id: templateId } : {}),
        ...(typeof targetDays === "number" ? { target_days: targetDays } : {}),
      }),
    }),
  generateNextWeek: (templateId?: string | null, targetDays?: number | null) =>
    request<GeneratedWeekPlan>("/plan/next-week", {
      method: "POST",
      body: JSON.stringify({
        ...(templateId ? { template_id: templateId } : {}),
        ...(typeof targetDays === "number" ? { target_days: targetDays } : {}),
      }),
    }),
  getLatestWeekPlan: () => request<GeneratedWeekPlan>("/plan/latest-week"),
  getSchedulingContext: (timezone: string, weekOffset = 0) => readRequest<SchedulingContext>(`/plan/scheduling-context?timezone=${encodeURIComponent(timezone)}${weekOffset ? `&week_offset=${weekOffset}` : ""}`),
  previewSelectedDates: (payload: SelectedDatePlanRequest) => request<GeneratedWeekPlan>("/plan/selected-dates/preview", {
    method: "POST", body: JSON.stringify(payload),
  }),
  activateSelectedDates: (payload: SelectedDatePlanRequest & { expected_preview_digest: string }) => request<GeneratedWeekPlan>("/plan/generate-week", {
    method: "POST", body: JSON.stringify(payload),
  }),
  getProfile: () => request<Profile>("/profile"),
  updateSetupBasics: (payload: Pick<Profile, "name" | "age" | "weight">) => request<Profile>("/profile/setup-basics", { method: "PATCH", body: JSON.stringify(payload) }),
  updateEquipment: (payload: {training_location: "home" | "gym"; equipment_profile: string[]}) => request<Profile>("/profile/equipment", {method: "PATCH", body: JSON.stringify(payload)}),
  getInterfacePreferences: () => request<InterfacePreferences>("/profile/preferences"),
  saveInterfacePreferences: (payload: Omit<InterfacePreferences, "revision"> & {expected_revision: number}) => request<InterfacePreferences>("/profile/preferences", {method:"PUT", body:JSON.stringify(payload)}),
  listPrograms: () => request<ProgramTemplateOption[]>("/plan/programs"),
  listGuidePrograms: () => request<GuideProgram[]>("/plan/guides/programs"),
  getProgramGuide: (programId: string) =>
    request<GuideProgramDetail>(`/plan/guides/programs/${encodeURIComponent(programId)}`),
  getProgramDayGuide: (programId: string, dayIndex: number) =>
    request<GuideDayDetail>(`/plan/guides/programs/${encodeURIComponent(programId)}/days/${encodeURIComponent(String(dayIndex))}`),
  getProgramExerciseGuide: (programId: string, exerciseId: string) =>
    request<GuideExerciseDetail>(
      `/plan/guides/programs/${encodeURIComponent(programId)}/exercise/${encodeURIComponent(exerciseId)}`,
    ),
  getProgramRecommendation: () => request<ProgramRecommendation>("/profile/program-recommendation"),
  switchProgram: (payload: { target_program_id: string; confirm?: boolean }) =>
    request<ProgramSwitchResponse>("/profile/program-switch", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  coachPreview: (payload: IntelligenceCoachPreviewRequest) =>
    request<IntelligenceCoachPreviewResponse>("/plan/intelligence/coach-preview", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  applyPhaseDecision: (payload: { recommendation_id: string; confirm?: boolean }) =>
    request<ApplyPhaseDecisionResponse>("/plan/intelligence/apply-phase", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  applySpecializationDecision: (payload: { recommendation_id: string; confirm?: boolean }) =>
    request<ApplySpecializationDecisionResponse>("/plan/intelligence/apply-specialization", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  getCoachingRecommendationTimeline: (limit = 20) =>
    request<CoachingRecommendationTimelineResponse>(
      `/plan/intelligence/recommendations?limit=${encodeURIComponent(String(limit))}`,
    ),
  previewFrequencyAdaptation: (payload: {
    program_id?: string | null;
    target_days: number;
    duration_weeks?: number;
    weak_areas?: string[];
  }) =>
    request<FrequencyAdaptationResult>("/plan/adaptation/preview", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  applyFrequencyAdaptation: (payload: {
    program_id?: string | null;
    target_days: number;
    duration_weeks?: number;
    weak_areas?: string[];
  }) =>
    request<FrequencyAdaptationApplyResponse>("/plan/adaptation/apply", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  updateProfile: (payload: Partial<Omit<Profile, "effective_days_available" | "effective_program_id" | "scheduling_timezone" | "initial_setup_available" | "setup_status" | "setup_field_presence">>) => request<Profile>("/profile", { method: "POST", body: JSON.stringify(payload) }),
  updateProgramSelection: (payload: { selected_program_id: string | null; program_selection_mode: "manual" | "auto" }) =>
    request<Profile>("/profile/program-selection", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  getGeneratedOnboarding: () => request<GeneratedOnboardingResponse>("/profile/generated-onboarding"),
  saveGeneratedOnboarding: (payload: GeneratedOnboardingUpsertRequest) =>
    request<GeneratedOnboardingResponse>("/profile/generated-onboarding", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  getGeneratedTrainingProfileDebug: () =>
    request<GeneratedTrainingProfileDebug>("/plan/generated-training-profile/debug"),
  getWeeklyReviewStatus: () => request<WeeklyReviewStatus>("/weekly-review/status"),
  submitWeeklyReview: (payload: WeeklyReviewPayload) =>
    request<WeeklyReviewResponse>("/weekly-review", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  weeklyCheckin: (payload: WeeklyCheckinPayload) =>
    request<{ status: string; phase: string }>("/weekly-checkin", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  getWeeklyCheckinHistory: (limit = 12) =>
    request<HistoryWeeklyCheckinResponse>(`/history/weekly-checkins?limit=${encodeURIComponent(String(limit))}`),
  getHistoryAnalytics: (limitWeeks = 8, checkinLimit = 24) =>
    request<HistoryAnalyticsResponse>(
      `/history/analytics?limit_weeks=${encodeURIComponent(String(limitWeeks))}&checkin_limit=${encodeURIComponent(String(checkinLimit))}`,
    ),
  getHistoryCalendar: (startDate: string, endDate: string) =>
    request<HistoryCalendarResponse>(
      `/history/calendar?start_date=${encodeURIComponent(startDate)}&end_date=${encodeURIComponent(endDate)}`,
    ),
  getHistoryDayDetail: (day: string) =>
    request<HistoryDayDetailResponse>(`/history/day/${encodeURIComponent(day)}`),
  listSoreness: (startDate: string, endDate: string) =>
    readRequest<SorenessEntry[]>(`/soreness?start_date=${encodeURIComponent(startDate)}&end_date=${encodeURIComponent(endDate)}`),
  createSoreness: (payload: SorenessCreatePayload) =>
    request<SorenessEntry>("/soreness", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  wipeProfileData: () =>
    request<{ status: string }>("/profile/dev/wipe", {
      method: "POST",
      body: JSON.stringify({}),
    }),
  resetProfileToPhase1: () =>
    request<{ status: string }>("/profile/dev/reset-phase1", {
      method: "POST",
      body: JSON.stringify({}),
    }),
  devWipeUser: (payload: { email: string; confirmation: string }) =>
    request<{ status: string }>("/auth/dev/wipe-user", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  requestPasswordReset: (payload: { email: string }) =>
    request<PasswordResetRequestResponse>("/auth/password-reset/request", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  logSet: (
    workoutId: string,
    payload: {
      primary_exercise_id?: string | null;
      exercise_id: string;
      exercise_occurrence_id?: string;
      command_id?: string;
      execution_context_id?: string;
      set_index: number;
      reps: number;
      weight: number;
      rpe?: number | null;
      set_kind?: string | null;
      parent_set_index?: number | null;
      technique?: Record<string, unknown> | null;
      actual_rir?:number|null;technique_quality?:"acceptable"|"poor"|"unknown"|null;pain?:boolean|null;
    load_context?: LoadContext;
      load_recommendation_id?: string;
      load_override_reason?: string | null;
    },
  ) =>
    request<WorkoutSetFeedback>(`/workout/${encodeURIComponent(workoutId)}/log-set`, {
      method: "POST",
      body: JSON.stringify({ ...payload, ...(payload.load_context ? { load_context: declaredLoadContext(payload.load_context) } : {}) }),
    }),
  correctSet: (setId: string, payload: { command_id: string; reps: number; weight: number; rpe?: number | null; actual_rir?:number|null;technique_quality?:"acceptable"|"poor"|"unknown"|null;pain?:boolean|null; reason: string }) =>
    request<{ status: string; original_set_id: string; effective_set_id: string; live_recommendation?: WorkoutLiveRecommendation | null; customized_receipts?: EffectiveLoadSet[]; load_intelligence?: LoadIntelligence | null }>(`/workout/set/${encodeURIComponent(setId)}/correct`, {
      method: "POST", body: JSON.stringify(payload),
    }),
  undoLastSet: (workoutId: string, exerciseId: string, exerciseOccurrenceId?: string, commandId?: string) =>
    request<{ status: string; load_intelligence?: LoadIntelligence | null; live_recommendation?: WorkoutLiveRecommendation | null; exercise_state?: { current_working_weight: number } | null }>(`/workout/${encodeURIComponent(workoutId)}/undo-last-set`, {
      method: "POST",
      body: JSON.stringify({ exercise_id: exerciseId, exercise_occurrence_id: exerciseOccurrenceId, command_id: commandId }),
    }),
  saveInitialCalibration: (workoutId: string, payload: InitialCalibrationCommand) =>
    request<LoadIntelligence>(`/workout/${encodeURIComponent(workoutId)}/initial-calibration`, {
      method: "POST", body: JSON.stringify({ ...payload, load_context: declaredLoadContext(payload.load_context) }),
    }),
  previewLoadGuidance: (workoutId: string, exerciseOccurrenceId: string, loadContext: LoadContext) =>
    request<LoadIntelligence>(`/workout/${encodeURIComponent(workoutId)}/load-guidance`, {
      method: "POST", body: JSON.stringify({ exercise_occurrence_id: exerciseOccurrenceId, load_context: declaredLoadContext(loadContext) }),
    }),
};

export type CustomizedExercise = {variant_id:string;name:string;sets:number;reps_min:number;reps_max:number;target_scale:string;target_min:number;target_max:number;load_basis:string;calibration_status:string;calibration_reasons?:string[];working_load?:number|null;load_unit?:string;rest_min_seconds?:number;rest_max_seconds?:number};
export type CustomizedPreview = {candidate_name:string;reasons:string[];limitations:string[];missing_actions:string[];missing_regions:string[];dose_conflicts:string[];sessions:Array<{local_date:string;maximum_minutes:number;minimum_minutes:number;cap_status:string;exercises:CustomizedExercise[]}>};
export type CustomizedRequest = {mode:"customized";bundle_id:string;goal:"hypertrophy";population:"broadly_healthy_adult";training_context:string;selected_dates:string[];timezone:string;cap_minutes:number;cap_kind:"hard"|"flexible";equipment:string[];skill:string|null;restrictions:string[]|null;inventory_revision?:number|null};
export type CustomizedWorkload = {name:string;weekly_sets:number;dates:string[];timezone:string;daily_sets:number[];minimum_minutes:number[];upper_minutes:number[];cap_minutes:number;cap_kind:string;cap_status:string[]};
export type CustomizedRangeConflict = {region:string;primary_sets:number;proposed_minimum:number;proposed_maximum:number;interpretation:string};
export type CustomizedExecutionSession = {session_id:string;workout_occurrence_id?:string;date:string;title:string;exercises:Array<{id:string;name:string;sets:number;rep_range:[number,number]|null;recommended_working_weight:number|null;customized?:{target_kind:string;target_min:number;target_max:number;rest_seconds:{low:number;high:number};identity:{unit:string;basis:string}}}>};
export type CustomizedReplacement = {proposal_id:string;plan_id:string;plan_digest:string;placement_revision:number;week_start:string;sessions:CustomizedExecutionSession[];kind:'same_week_unstarted'|'future_week';preserved_work:Array<{scheduled_date?:string;occurrence_id?:string;date?:string;local_date?:string;workout_occurrence_id?:string;status?:string}>;candidate_sessions?:CustomizedExecutionSession[]};
export type CustomizedPlacement = {plan_id:string;placement_revision:number;timezone:string;dates:string[];sessions:CustomizedExecutionSession[];frozen_dates:string[]};
export type CustomizedReschedule = {digest:string;selected_dates:string[];timezone:string;expected_placement_revision:number;placements:Array<{workout_occurrence_id:string;session_slot:number;from_date:string;to_date:string;frozen:boolean}>};
export type CustomizedConsentSummary = {
  replacement?:CustomizedReplacement;
  candidate:CustomizedWorkload;reference:CustomizedWorkload|null;
  workload_changes:Array<{local_date:string;variant_id:string;exercise_name:string;reference_sets:number;candidate_sets:number;removed_sets:number}>;
  proposed_range_conflicts:CustomizedRangeConflict[];alternative_range_conflicts:CustomizedRangeConflict[];
  timing_assumptions:Array<{local_date:string;phases:Record<string,{low:number;high:number}|string>}>;
  limitations:string[];explanation:string;alternatives:string[];
};
export type CustomizedProposal = {proposal_id:string;revision:number;plan_version:number;snapshot_hash:string;state:string;blocking_reasons:string[];active_placement?:CustomizedPlacement;pending_reschedule?:CustomizedReschedule;reschedule_receipt?:{placement_revision:number};snapshot:{replacement?:CustomizedReplacement;request:CustomizedRequest;preview:CustomizedPreview;comparison_reference:CustomizedPreview|null;workload_changes:Array<{local_date:string;variant_id:string;reference_sets:number;candidate_sets:number}>};challenge?:string;terms_hash?:string;summary_hash?:string;terms?:{text:string;summary:CustomizedConsentSummary};active_plan_id?:string};
function customizedCommand<T>(path:string,body:unknown,key:string) {return request<T>(path,{method:"POST",headers:{"Idempotency-Key":key},body:JSON.stringify(body)});}
export type CustomizedLoadDecision = {version:string;action:'monitor'|'hold'|'increase';recommended_weight:number|null;unit:'kg';policy_status:string;reason_codes:string[];attainable_loads?:number[];calibration:{origin:string;known_baseline:number|null;evidence_ids:string[];strength_information:Array<{kind:string;load:number;unit:string;observed_on:string}>}|null};
export const customizedApi={
  active:()=>request<{plans:CustomizedProposal[]}>("/customized/active"),
  replacement:(p:CustomizedProposal,body:CustomizedRequest,key:string)=>customizedCommand<CustomizedProposal>(`/customized/proposals/${p.proposal_id}/replacement`,{expected_revision:p.revision,request:body},key),
  previewReschedule:(p:CustomizedProposal,selected_dates:string[],timezone:string,key:string)=>customizedCommand<CustomizedProposal>(`/customized/proposals/${p.proposal_id}/reschedule/preview`,{expected_revision:p.revision,expected_placement_revision:p.active_placement!.placement_revision,selected_dates,timezone},key),
  confirmReschedule:(p:CustomizedProposal,key:string)=>customizedCommand<CustomizedProposal>(`/customized/proposals/${p.proposal_id}/reschedule/confirm`,{expected_revision:p.revision,expected_placement_revision:p.active_placement!.placement_revision,digest:p.pending_reschedule!.digest,agree:true},key),
  readProfile:()=>request<InventoryDocument>("/customized/profile"),
  saveProfile:(revision:number,profile:LocationProfile)=>request<InventoryDocument>("/customized/profile",{method:"PUT",body:JSON.stringify({expected_revision:revision,profile})}),
  options:()=>request<{equipment:string[];restrictions:string[];inventory?:InventoryDocument;inventory_issues?:string[];variants?:InventoryVariant[]}>("/customized/options"),
  read:(id:string)=>request<CustomizedProposal>(`/customized/proposals/${encodeURIComponent(id)}`),
  create:(body:CustomizedRequest,key:string)=>customizedCommand<CustomizedProposal>("/customized/proposals",body,key),
  revise:(p:CustomizedProposal,body:CustomizedRequest,key:string)=>customizedCommand<CustomizedProposal>(`/customized/proposals/${p.proposal_id}/revisions`,{expected_revision:p.revision,request:body},key),
  challenge:(p:CustomizedProposal,key:string)=>customizedCommand<CustomizedProposal>(`/customized/proposals/${p.proposal_id}/challenge`,{expected_revision:p.revision,snapshot_hash:p.snapshot_hash},key),
  accept:(p:CustomizedProposal,key:string)=>customizedCommand<CustomizedProposal>(`/customized/proposals/${p.proposal_id}/accept`,{protocol:"compact-candidate-consent-v2",mode:"customized",agree:true,expected_revision:p.revision,snapshot_hash:p.snapshot_hash,challenge:p.challenge,terms_hash:p.terms_hash,summary_hash:p.summary_hash},key),
  activate:(p:CustomizedProposal,key:string)=>customizedCommand<CustomizedProposal>(`/customized/proposals/${p.proposal_id}/activate`,{expected_revision:p.revision,snapshot_hash:p.snapshot_hash},key),
  decline:(p:CustomizedProposal,key:string)=>customizedCommand<CustomizedProposal>(`/customized/proposals/${p.proposal_id}/decline`,{expected_revision:p.revision},key),
};
