"use client";

import {useEffect, useState} from "react";
import {api, getProgramDisplayName, type GeneratedWeekPlan, type HistoryOccurrenceStatus} from "@/lib/api";

export function ProgramVolume({plan, progress, preview}: {
  plan: GeneratedWeekPlan; progress: Record<string,HistoryOccurrenceStatus>; preview: boolean;
}) {
  const id = plan.program_template_id;
  const [data,setData] = useState<(Awaited<ReturnType<typeof api.programVolume>> & {id: string}) | null>(null);
  useEffect(()=>{
    let active=true;
    if(id?.startsWith("pure_bodybuilding_phase_")) {
      void api.programVolume(id).then(value=>{if(active && value?.weeks) setData({...value,id});}).catch(()=>{});
    }
    return ()=>{active=false;};
  },[id]);
  const week=plan.mesocycle?.authored_week_index;
  if(!id || !week || data?.id !== id || !data.weeks[week-1]) return null;
  const sets=plan.sessions.flatMap(s=>s.exercises).reduce((sum,e)=>sum+e.sets,0);
  const original=data.weeks[week-1];
  const statuses=plan.sessions.map(s=>progress[s.workout_occurrence_id??""]?.status);
  const done=statuses.filter(s=>s==="complete").length;
  return <div className="space-y-2">
    <h3>{getProgramDisplayName({id})} · Week {week} of {data.weeks.length}</h3>
    <p>Full phase · {data.sessions} original workouts · {data.working_sets} working sets</p>
    <p>This week · {plan.sessions.length} visits · {sets} of {original} prescribed working sets</p>
    {sets!==original && <p role="alert">The set total differs from the original week. Review before training.</p>}
    {!preview && statuses.every(s=>s && s!=="unknown") && <p>{done} completed · {statuses.length-done} remaining this week</p>}
    <details><summary>All program weeks</summary><ol>{data.weeks.map((count,i)=>
      <li key={i}>Week {i+1} · {count} working sets</li>)}</ol></details>
  </div>;
}
