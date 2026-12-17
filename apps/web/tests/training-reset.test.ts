import { expect, test } from "vitest";
import { clearTraining, hasPendingWorkoutCommands, pendingLogPayload, retainLogPayload } from "@/lib/workout-identity";

test("reset clears pending commands and only the discarded workout's undo", () => {
  const undo = "hypertrophy_undo_recovery_v1:owner";
  const other = "hypertrophy_undo_recovery_v1:other";
  const command = "hypertrophy_occurrence_v2:command:hypertrophy_occurrence_v3:owner:attempt:day-a:slot:1";
  retainLogPayload(undo, {workoutId: "day-a"});
  retainLogPayload(other, {workoutId: "day-a"});
  retainLogPayload(command, {command_id: "pending"});
  clearTraining("owner", "day");
  expect(pendingLogPayload(undo)).toBeTruthy();
  expect(hasPendingWorkoutCommands("owner")).toBe(true);
  clearTraining("owner", "day-a");
  expect(pendingLogPayload(undo)).toBeNull();
  expect(hasPendingWorkoutCommands("owner")).toBe(false);
  retainLogPayload(undo, {workoutId: "day-b"});
  clearTraining("owner", null);
  expect(localStorage.getItem(undo + ":payload")).toBeNull();
  expect(pendingLogPayload(undo)).toBeNull();
  expect(pendingLogPayload(other)).toBeTruthy();
  clearTraining("other", null);
});
