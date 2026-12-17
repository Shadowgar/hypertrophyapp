"use client";

import { useState } from "react";
import { api, getToken } from "@/lib/api";
import { accountScope } from "@/lib/appearance";

const actions = {
  cancel: ["Cancel current workout", "CANCEL WORKOUT", "Discard the current attempt, including its saved sets. The workout stays next. Other workouts are unchanged."],
  program: ["Reset current program", "RESET PROGRAM", "End this program, clear drafts and remove its schedule. Recorded sets and history stay saved."],
  all: ["Reset all training data", "DELETE TRAINING", "Permanently delete all programs, schedules, workouts, saved sets, training records and progress for your account. Your profile, equipment and health entries stay saved."],
} as const;
type Action = keyof typeof actions;

function clearTraining(scope: string, occurrence: string | null) {
  for (const storage of [localStorage, sessionStorage]) {
    const prefix = "hypertrophy_occurrence_v3:" + scope + ":";
    for (const key of Object.keys(storage)) {
      const owned = key.startsWith(prefix) || key.startsWith("hypertrophy_occurrence_v2:command:" + prefix);
      const lifecycle = ["hypertrophy_training_v1:", "hypertrophy_training_enroll_v1:"].some(
        base => key === base + scope || key === base + scope + ":payload");
      if ((owned && (!occurrence || key.includes(":" + occurrence))) || lifecycle) storage.removeItem(key);
    }
  }
}

export function TrainingControls() {
  const [review, setReview] = useState<{action: Action; token: string; digest: string; sets: number} | null>(null);
  const [phrase, setPhrase] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function run(action: Action, confirm = false) {
    const token = getToken();
    const scope = accountScope(token);
    if (!scope || !token || busy) return;
    setBusy(true);
    setError("");
    try {
      if (!confirm) {
        setPhrase("");
        const response = await api.reviewControl(action);
        if (getToken() === token) setReview({action, token, digest: response.digest, sets: response.sets});
        return;
      }
      if (review?.token !== token || action !== review.action || phrase !== actions[action][1]) {
        throw new Error("Account changed. Review again.");
      }
      const receipt = await api.confirmControl(action, review.digest, phrase);
      clearTraining(scope, receipt.occurrence_id);
      if (getToken() === token) window.location.replace(action === "cancel" ? "/today" : "/week");
    } catch (cause) {
      setReview(null);
      setError(cause instanceof Error ? cause.message : "Could not confirm. Reload and check your training.");
    } finally { setBusy(false); }
  }
  return <details className="ux-card space-y-3" id="training-controls">
    <summary className="min-h-12 cursor-pointer font-semibold">Cancel workout or reset training</summary>
    {review ? <div className="space-y-3">
      <h2>{actions[review.action][0]}</h2>
      <p>{actions[review.action][2]}</p>
      <p>{review.sets} recorded {review.sets === 1 ? "set" : "sets"} {review.action === "program" ? "retained" : "to remove"}</p>
      <label className="block">Type <strong>{actions[review.action][1]}</strong> to confirm
        <input className="ux-input w-full min-h-12" autoComplete="off" value={phrase} onChange={e=>setPhrase(e.target.value)} />
      </label>
      <button className="ux-button ux-button-primary w-full min-h-12" disabled={busy || phrase !== actions[review.action][1]} onClick={()=>void run(review.action,true)}>Confirm {actions[review.action][0].toLowerCase()}</button>
      <button className="ux-button ux-button-secondary w-full" disabled={busy} onClick={()=>setReview(null)}>Keep my training</button>
    </div> : (Object.keys(actions) as Action[]).map(action=>
      <button className="ux-button ux-button-secondary w-full min-h-12" key={action} disabled={busy} onClick={()=>void run(action)}>{actions[action][0]}</button>)}
    {error && <p role="alert">{error}</p>}
  </details>;
}
