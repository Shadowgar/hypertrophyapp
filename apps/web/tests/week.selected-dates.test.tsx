import React from "react";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import WeekPage from "@/app/week/page";

const selected = ["2026-10-06", "2026-10-09", "2026-10-11"];
const digest = "a".repeat(64);
const plan = {
  program_template_id: "pure_bodybuilding_phase_1_full_body", split: "full_body", phase: "maintenance",
  week_start: "2026-10-05", user: { days_available: 3 },
  sessions: selected.map((date, i) => ({ session_id: `day-${i}`, workout_occurrence_id: `occ-${i}`, title: `Workout ${i + 1}`, date,
    exercises: [{ id: `exercise-${i}`, name: "Press", sets: 4, rep_range: [8, 12], recommended_working_weight: 20 }] })),
  missed_day_policy: "selected_dates", weekly_volume_by_muscle: {}, muscle_coverage: {},
  mesocycle: { week_index: 1, trigger_weeks_base: 6, trigger_weeks_effective: 6, is_deload_week: false, deload_reason: "none" },
  deload: { active: false, set_reduction_pct: 0, load_reduction_pct: 0, reason: "none" },
  template_selection_trace: {}, generation_runtime_trace: {},
  schedule: { mode: "selected_dates_v1", timezone: "America/Los_Angeles", selected_dates: selected, placement_revision: 1,
    spacing: { gap_days: [3, 2], warnings: ["Adjacent-week workout dates are unknown; cross-week spacing is not qualified."] } },
};
let context: { timezone: string; local_today: string; week_start: string; selected_dates: string[]; placement_revision: number; plan: typeof plan | null };
let writes: { path: string; body: Record<string, unknown> }[];
let serverSundayReviewRequired: boolean;
let previewDigest: string | undefined;
let activationConflict: boolean;
let activationWeekRollover: boolean;

beforeEach(() => {
  writes = [];
  serverSundayReviewRequired = false;
  previewDigest = digest;
  activationConflict = false;
  activationWeekRollover = false;
  context = { timezone: "America/Los_Angeles", local_today: "2026-10-06", week_start: "2026-10-05", selected_dates: [], placement_revision: 0, plan: null };
  globalThis.fetch = vi.fn(async (input, init) => {
    const url = String(input);
    if (url.includes("/plan/scheduling-context?")) return Response.json(context);
    if (url.endsWith("/plan/latest-week")) return Response.json({ detail: "No plan generated" }, { status: 404 });
    if (url.endsWith("/profile")) return Response.json({ selected_program_id: plan.program_template_id, days_available: 3 });
    if (url.endsWith("/plan/programs")) return Response.json([{ id: plan.program_template_id, name: "Full Body Phase 1" }]);
    if (url.endsWith("/weekly-review/status")) return Response.json({ today_is_sunday: serverSundayReviewRequired, review_required: serverSundayReviewRequired });
    if (init?.method === "POST") {
      writes.push({ path: url, body: JSON.parse(String(init.body)) });
      if (url.endsWith("/plan/selected-dates/preview")) return Response.json({ ...plan, schedule: { ...plan.schedule, preview_digest: previewDigest } });
      if (url.endsWith("/plan/generate-week") && activationWeekRollover) {
        context = { ...context, local_today: "2026-10-12", week_start: "2026-10-12", selected_dates: [], placement_revision: 0, plan: null };
        return Response.json({ detail: "Local week changed; preview your dates again" }, { status: 409 });
      }
      if (url.endsWith("/plan/generate-week") && activationConflict) return Response.json({ detail: "Preview content changed; preview your dates again" }, { status: 409 });
      if (url.endsWith("/plan/generate-week")) context = { ...context, selected_dates: selected, placement_revision: 1, plan };
      return Response.json(plan);
    }
    return Response.json({});
  });
});
afterEach(cleanup);

test("an acknowledged activation stays saved when its refresh fails", async () => {
  const originalFetch = globalThis.fetch;
  let refreshFailed = true;
  globalThis.fetch = vi.fn(async (input, init) => {
    if (String(input).includes('/plan/scheduling-context') && writes.some(write => write.path.endsWith('/plan/generate-week')) && refreshFailed) return Response.json({ detail: 'Synthetic refresh outage' }, { status: 503 });
    return originalFetch(input, init);
  });
  render(<WeekPage />);
  await chooseDates();
  fireEvent.click(screen.getByRole('button', { name: 'Preview selected dates' }));
  fireEvent.click(await screen.findByRole('button', { name: 'Activate selected dates' }));
  await screen.findByText(/Selected dates activated.*refresh/i);
  expect(screen.queryByRole('button', { name: 'Activate selected dates' })).not.toBeInTheDocument();
  refreshFailed = false;
  fireEvent.click(screen.getByRole('button', { name: 'Retry week loading' }));
  await screen.findByText(/Week loaded/);
  expect(writes.filter(write => write.path.endsWith('/plan/generate-week'))).toHaveLength(1);
});

test("a retired account's selected dates cannot be submitted under another token", async () => {
  localStorage.setItem('hypertrophy_token', 'synthetic-week-account-a');
  render(<WeekPage />); await chooseDates();
  localStorage.setItem('hypertrophy_token', 'synthetic-week-account-b');
  fireEvent.click(screen.getByRole('button', { name: 'Preview selected dates' }));
  await act(async () => { await new Promise(resolve => setTimeout(resolve, 10)); });
  expect(writes).toHaveLength(0);
});

test("a focus refresh cannot suppress an acknowledged activation", async () => {
  const originalFetch = globalThis.fetch;
  let releaseOld: ((response: Response) => void) | null = null;
  let held = false;
  globalThis.fetch = vi.fn(async (input, init) => {
    if (String(input).includes('/plan/scheduling-context') && writes.some(write => write.path.endsWith('/plan/generate-week')) && !held) {
      held = true; return new Promise<Response>(resolve => { releaseOld = resolve; });
    }
    return originalFetch(input, init);
  });
  render(<WeekPage />); await chooseDates();
  fireEvent.click(screen.getByRole('button', { name: 'Preview selected dates' }));
  fireEvent.click(await screen.findByRole('button', { name: 'Activate selected dates' }));
  await waitFor(() => expect(releaseOld).not.toBeNull());
  fireEvent(window, new Event('focus'));
  await screen.findByRole('link', { name: 'Open scheduled workout' });
  await act(async () => { releaseOld!(Response.json(context)); });
  expect(screen.getByText(/Selected dates activated/)).toBeInTheDocument();
  expect(writes.filter(write => write.path.endsWith('/plan/generate-week'))).toHaveLength(1);
});

async function chooseDates() {
  for (const name of ["Tue, Oct 6", "Fri, Oct 9", "Sun, Oct 11"]) fireEvent.click(await screen.findByRole("checkbox", { name }));
}

test("current local week offers accessible exact dates and preview does not activate", async () => {
  render(<WeekPage />);
  await chooseDates();
  expect(screen.getAllByRole("checkbox")).toHaveLength(7);
  fireEvent.click(screen.getByRole("button", { name: "Change scheduling timezone" }));
  expect(screen.getByLabelText("Scheduling timezone")).toHaveValue("America/Los_Angeles");
  expect(screen.getByText("3 of 2–5 dates selected")).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "Activate selected dates" })).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Preview selected dates" }));
  await screen.findByRole("button", { name: "Activate selected dates" });
  expect(writes).toEqual([{ path: expect.stringMatching(/\/plan\/selected-dates\/preview$/), body: {
    template_id: plan.program_template_id, week_start: "2026-10-05", timezone: "America/Los_Angeles", selected_dates: selected, expected_placement_revision: 0,
  } }]);
  expect(screen.getByRole("button", { name: /Tue, Oct 6: Workout 1/ })).toBeInTheDocument();
  expect(screen.getByRole("button", { name: /Fri, Oct 9: Workout 2/ })).toBeInTheDocument();
  expect(screen.getByText(/Adjacent-week workout dates are unknown/)).toBeInTheDocument();
  expect(screen.getByText(/duration.*not calibrated/i)).toBeInTheDocument();
  fireEvent.click(screen.getByRole("checkbox", { name: "Mon, Oct 5" }));
  expect(screen.queryByRole("button", { name: "Activate selected dates" })).not.toBeInTheDocument();
  expect(screen.getByText(/Elapsed dates.*history/i)).toBeInTheDocument();
});

test("activation rechecks server week and clears stale previous-week selections", async () => {
  render(<WeekPage />);
  await chooseDates();
  fireEvent.click(screen.getByRole("button", { name: "Preview selected dates" }));
  await screen.findByRole("button", { name: "Activate selected dates" });
  context = { ...context, local_today: "2026-10-12", week_start: "2026-10-12" };
  fireEvent.click(screen.getByRole("button", { name: "Activate selected dates" }));
  await screen.findByRole("checkbox", { name: "Mon, Oct 12" });
  expect(screen.getAllByRole("checkbox").every((el) => !(el as HTMLInputElement).checked)).toBe(true);
  expect(writes.filter((item) => item.path.endsWith("/plan/generate-week"))).toHaveLength(0);
  expect(screen.queryByRole("button", { name: "Activate selected dates" })).not.toBeInTheDocument();
});

test("focus refresh does not reuse old week checkbox state", async () => {
  context = { ...context, selected_dates: selected, placement_revision: 1, plan };
  render(<WeekPage />);
  expect(await screen.findByRole("checkbox", { name: "Tue, Oct 6" })).toBeChecked();
  context = { ...context, local_today: "2026-10-12", week_start: "2026-10-12", selected_dates: [], placement_revision: 0, plan: null };
  fireEvent(window, new Event("focus"));
  await screen.findByRole("checkbox", { name: "Mon, Oct 12" });
  expect(screen.getAllByRole("checkbox").every((el) => !(el as HTMLInputElement).checked)).toBe(true);
  expect(screen.queryByRole("button", { name: /Workout 1/ })).not.toBeInTheDocument();
});

test("unchanged preview requires explicit activation and refreshes placement revision", async () => {
  render(<WeekPage />);
  await chooseDates();
  fireEvent.click(screen.getByRole("button", { name: "Preview selected dates" }));
  fireEvent.click(await screen.findByRole("button", { name: "Activate selected dates" }));
  await screen.findByText(/Selected dates activated/);
  expect(writes.filter((item) => item.path.endsWith("/plan/generate-week"))).toEqual([{
    path: expect.any(String), body: { template_id: plan.program_template_id, week_start: "2026-10-05", timezone: "America/Los_Angeles", selected_dates: selected, expected_placement_revision: 0, expected_preview_digest: digest },
  }]);
  expect(screen.queryByRole("button", { name: "Activate selected dates" })).not.toBeInTheDocument();
});

test("server Sunday review status cannot block local Saturday date placement", async () => {
  context = { ...context, local_today: "2026-10-10" };
  serverSundayReviewRequired = true;
  render(<WeekPage />);
  await chooseDates();
  fireEvent.click(screen.getByRole("button", { name: "Preview selected dates" }));
  fireEvent.click(await screen.findByRole("button", { name: "Activate selected dates" }));
  await screen.findByText(/Selected dates activated/);
  expect(screen.getByText("Planned sets: 12")).toBeInTheDocument();
  expect(screen.queryByRole("link", { name: /Open Check-In/i })).not.toBeInTheDocument();
  expect(screen.queryByText(/Sunday review required/i)).not.toBeInTheDocument();
  expect(writes.map((write) => write.path)).toEqual([
    expect.stringMatching(/\/plan\/selected-dates\/preview$/),
    expect.stringMatching(/\/plan\/generate-week$/),
  ]);
  expect(writes[0].body).not.toHaveProperty("expected_preview_digest");
  expect(writes[1].body.expected_preview_digest).toBe(digest);
  expect(writes.map((write) => write.body.selected_dates)).toEqual([selected, selected]);
});

test("a changed placement revision invalidates preview without overwriting it", async () => {
  render(<WeekPage />);
  await chooseDates();
  fireEvent.click(screen.getByRole("button", { name: "Preview selected dates" }));
  await screen.findByRole("button", { name: "Activate selected dates" });
  context = { ...context, selected_dates: ["2026-10-07", "2026-10-10"], placement_revision: 2 };
  fireEvent.click(screen.getByRole("button", { name: "Activate selected dates" }));
  await screen.findByText(/local week or placement changed/);
  expect(screen.getByRole("checkbox", { name: "Wed, Oct 7" })).toBeChecked();
  expect(screen.getByRole("checkbox", { name: "Tue, Oct 6" })).not.toBeChecked();
  expect(writes.filter((item) => item.path.endsWith("/plan/generate-week"))).toHaveLength(0);
});

test("editing timezone invalidates preview and switching local week clears dates", async () => {
  render(<WeekPage />);
  await chooseDates();
  fireEvent.click(screen.getByRole("button", { name: "Preview selected dates" }));
  await screen.findByRole("button", { name: "Activate selected dates" });
  context = { ...context, timezone: "Pacific/Auckland", local_today: "2026-10-12", week_start: "2026-10-12" };
  fireEvent.click(screen.getByRole("button", { name: "Change scheduling timezone" }));
  fireEvent.change(screen.getByLabelText("Scheduling timezone"), { target: { value: "Pacific/Auckland" } });
  expect(screen.queryByRole("button", { name: "Activate selected dates" })).not.toBeInTheDocument();
  fireEvent.blur(screen.getByLabelText("Scheduling timezone"));
  await screen.findByRole("checkbox", { name: "Mon, Oct 12" });
  expect(screen.getAllByRole("checkbox").every((el) => !(el as HTMLInputElement).checked)).toBe(true);
  expect(writes.filter((item) => item.path.endsWith("/plan/generate-week"))).toHaveLength(0);
});

test("selection outside the two to five date limit cannot preview", async () => {
  render(<WeekPage />);
  fireEvent.click(await screen.findByRole("checkbox", { name: "Tue, Oct 6" }));
  expect(screen.getByRole("button", { name: "Preview selected dates" })).toBeDisabled();
  for (const name of ["Wed, Oct 7", "Thu, Oct 8", "Fri, Oct 9", "Sat, Oct 10", "Sun, Oct 11"]) fireEvent.click(screen.getByRole("checkbox", { name }));
  expect(screen.getByRole("button", { name: "Preview selected dates" })).toBeDisabled();
  expect(writes).toEqual([]);
});

test.each([undefined, "invalid"])("a preview without a valid content digest cannot activate (%s)", async (value) => {
  previewDigest = value;
  render(<WeekPage />);
  await chooseDates();
  fireEvent.click(screen.getByRole("button", { name: "Preview selected dates" }));
  await screen.findByText(/Unable to verify this preview/);
  expect(screen.queryByRole("button", { name: "Activate selected dates" })).not.toBeInTheDocument();
  expect(writes.filter((item) => item.path.endsWith("/plan/generate-week"))).toHaveLength(0);
});

test("a rejected preview digest clears activation without adopting unreviewed content", async () => {
  activationConflict = true;
  render(<WeekPage />);
  await chooseDates();
  fireEvent.click(screen.getByRole("button", { name: "Preview selected dates" }));
  fireEvent.click(await screen.findByRole("button", { name: "Activate selected dates" }));
  await screen.findByText(/Preview content changed; preview your dates again/);
  expect(screen.queryByRole("button", { name: "Activate selected dates" })).not.toBeInTheDocument();
  expect(screen.queryByText(/Selected dates activated/)).not.toBeInTheDocument();
  expect(writes.at(-1)?.body.expected_preview_digest).toBe(digest);
});

test("an activation rejected after lock-wait rollover clears previous-week dates", async () => {
  activationWeekRollover = true;
  render(<WeekPage />);
  await chooseDates();
  fireEvent.click(screen.getByRole("button", { name: "Preview selected dates" }));
  fireEvent.click(await screen.findByRole("button", { name: "Activate selected dates" }));
  await screen.findByRole("checkbox", { name: "Mon, Oct 12" });
  expect(screen.getAllByRole("checkbox").every((el) => !(el as HTMLInputElement).checked)).toBe(true);
  expect(screen.queryByRole("button", { name: "Activate selected dates" })).not.toBeInTheDocument();
  expect(screen.queryByText(/Selected dates activated/)).not.toBeInTheDocument();
});

test("switching weeks reloads saved dates and drops the other week's preview", async () => {
  const originalFetch = globalThis.fetch;
  const futureDates = ["2026-10-12", "2026-10-15", "2026-10-17"];
  const futurePlan = { ...plan, week_start: "2026-10-12", sessions: plan.sessions.map((s, i) => ({ ...s, date: futureDates[i] })) };
  globalThis.fetch = vi.fn(async (input, init) => {
    if (String(input).includes("/plan/scheduling-context?") && String(input).includes("week_offset=1")) {
      return Response.json({ ...context, current_week_start: "2026-10-05", week_start: "2026-10-12", selected_dates: futureDates, placement_revision: 2, plan: futurePlan });
    }
    return originalFetch(input, init);
  });
  render(<WeekPage />);
  await chooseDates();
  fireEvent.click(screen.getByRole("button", { name: "Preview selected dates" }));
  await screen.findByRole("button", { name: "Activate selected dates" });
  fireEvent.click(screen.getByRole("button", { name: "Next week" }));
  expect(await screen.findByRole("checkbox", { name: "Mon, Oct 12" })).toBeChecked();
  expect(screen.getByRole("checkbox", { name: "Thu, Oct 15" })).toBeChecked();
  expect(screen.queryByRole("button", { name: "Activate selected dates" })).not.toBeInTheDocument();
  expect(screen.getByText(/Next week:.*Oct 12.*Oct 18/)).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Current week" }));
  expect(await screen.findByRole("checkbox", { name: "Tue, Oct 6" })).not.toBeChecked();
  expect(writes.filter((w) => w.path.endsWith("/plan/generate-week"))).toHaveLength(0);
});

test("a late response from the other week preserves the newer valid preview", async () => {
  const originalFetch = globalThis.fetch;
  let releaseOld: (response: Response) => void = () => undefined;
  let calls = 0;
  globalThis.fetch = vi.fn(async (input, init) => {
    if (String(input).includes("/plan/scheduling-context?")) {
      if (++calls === 2) return new Promise<Response>((resolve) => { releaseOld = resolve; });
      return Response.json(context);
    }
    return originalFetch(input, init);
  });
  render(<WeekPage />);
  await screen.findByRole("checkbox", { name: "Tue, Oct 6" });
  fireEvent(window, new Event("focus"));
  fireEvent.click(screen.getByRole("button", { name: "Next week" }));
  await chooseDates();
  fireEvent.click(screen.getByRole("button", { name: "Preview selected dates" }));
  await screen.findByRole("button", { name: "Activate selected dates" });
  await act(async () => { releaseOld(Response.json(context)); });
  expect(screen.getByRole("button", { name: "Activate selected dates" })).toBeInTheDocument();
});

test('recognized historical scheduling conflicts lead to recovery instead of retry', async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = vi.fn(async (input, init) => {
    if (String(input).endsWith('/plan/selected-dates/preview')) return Response.json({detail:{
      code:'training_recovery_required', message:'Welcome back. Review your earlier workout plans to choose how to continue.'
    }}, {status:409});
    return originalFetch(input, init);
  });
  render(<WeekPage />); await chooseDates();
  fireEvent.click(screen.getByRole('button', {name:'Preview selected dates'}));
  expect(await screen.findByRole('link', {name:'Review earlier workouts'})).toHaveAttribute('href','/training/setup');
  expect(screen.queryByRole('button', {name:'Retry preview'})).not.toBeInTheDocument();
  expect(screen.queryByRole('button', {name:'Activate selected dates'})).not.toBeInTheDocument();
});

test.each([false, true])('fresh enrollment exposes activation without recovery, next week=%s', async nextWeek => {
  const originalFetch = globalThis.fetch;
  const dates = nextWeek ? ['2026-10-13', '2026-10-16', '2026-10-18'] : selected;
  const monday = nextWeek ? '2026-10-12' : '2026-10-05';
  const freshPlan = { ...plan, week_start: monday, sessions: plan.sessions.map((s, i) => ({ ...s, date: dates[i] })) };
  globalThis.fetch = vi.fn(async (input, init) => {
    const url = String(input);
    if (url.includes('/plan/scheduling-context?') && url.includes('week_offset=1')) return Response.json({ ...context, week_start: monday });
    if (url.endsWith('/plan/selected-dates/preview')) {
      writes.push({ path: url, body: JSON.parse(String(init?.body)) });
      return Response.json({ ...freshPlan, schedule: { ...plan.schedule, preview_digest: digest } });
    }
    return originalFetch(input, init);
  });
  render(<WeekPage />);
  await screen.findByRole('checkbox', { name: 'Tue, Oct 6' });
  if (nextWeek) fireEvent.click(screen.getByRole('button', { name: 'Next week' }));
  for (const name of nextWeek ? ['Tue, Oct 13', 'Fri, Oct 16', 'Sun, Oct 18'] : ['Tue, Oct 6', 'Fri, Oct 9', 'Sun, Oct 11']) {
    fireEvent.click(await screen.findByRole('checkbox', { name }));
  }
  fireEvent.click(screen.getByRole('button', { name: 'Preview selected dates' }));
  const activation = await screen.findByRole('button', { name: 'Activate selected dates' });
  expect(activation).toBeEnabled();
  expect(screen.queryByRole('link', { name: 'Review earlier workouts' })).not.toBeInTheDocument();
  expect(writes).toHaveLength(1);
  fireEvent.click(activation);
  await waitFor(() => expect(writes.filter(w => w.path.endsWith('/plan/generate-week'))).toHaveLength(1));
  expect(writes[1].body).toMatchObject({ week_start: monday, selected_dates: dates, expected_preview_digest: digest });
  await screen.findByText(/Selected dates activated/);
});
