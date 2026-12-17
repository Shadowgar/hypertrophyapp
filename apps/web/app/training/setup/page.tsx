"use client";

import { TrainingControls } from "@/components/training-controls";
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useRef, useState } from 'react';
import { api, ApiError, getProgramDisplayName, getToken, type TrainingEnrollmentInput, type TrainingEnrollmentPreview, type TrainingRecovery } from '@/lib/api';
import { accountScope } from '@/lib/appearance';
import { acknowledgeLogCommand, pendingLogPayload, retainLogPayload } from '@/lib/workout-identity';
import { trainingRecoveryBlocked } from '@/components/flexible-training';
import { formatCalendarDate } from '@/lib/calendar-date';
import { WorkoutWorkload } from '@/components/workout-workload';

type EnrollmentCommand = TrainingEnrollmentInput & {preview_digest:string;command_id:string;confirmed:true};
const authoredPrograms=['pure_bodybuilding_phase_1_full_body','pure_bodybuilding_phase_2_full_body'];

export default function TrainingSetupPage() {
  const router=useRouter();
  const [token,setToken]=useState<string|null|undefined>(undefined);
  const [loading,setLoading]=useState(true);
  const [loaded,setLoaded]=useState(false);
  const [program,setProgram]=useState('');
  const [timezone,setTimezone]=useState('UTC');
  const [expectation,setExpectation]=useState('');
  const [legacyPlan,setLegacyPlan]=useState<string|null>(null);
  const [hasLegacyPlan,setHasLegacyPlan]=useState(false);
  const [enrolled,setEnrolled]=useState(false);
  const [recovery,setRecovery]=useState<TrainingRecovery|null>(null);
  const [preview,setPreview]=useState<TrainingEnrollmentPreview|null>(null);
  const [previewInput,setPreviewInput]=useState<TrainingEnrollmentInput|null>(null);
  const [confirmed,setConfirmed]=useState(false);
  const [pending,setPending]=useState<EnrollmentCommand|null>(null);
  const [busy,setBusy]=useState(false);
  const [notice,setNotice]=useState('');
  const [reload,setReload]=useState(0);
  const epoch=useRef(0);
  const invalidateEpoch=useCallback(()=>{++epoch.current;},[]);
  const inFlight=useRef(false);
  const commandKey=`hypertrophy_training_enroll_v1:${accountScope(token??null)??'guest'}`;
  useEffect(()=>{
    const sync=()=>{
      const nextToken=getToken();
      if(nextToken!==token){setLoading(true);setToken(nextToken);}
    };sync();
    window.addEventListener('hypertrophy:auth-token-changed',sync);window.addEventListener('storage',sync);window.addEventListener('focus',sync);
    return()=>{window.removeEventListener('hypertrophy:auth-token-changed',sync);window.removeEventListener('storage',sync);window.removeEventListener('focus',sync);};
  },[token]);
  useEffect(()=>{
    const generation=++epoch.current;let active=true;
    const current=()=>active&&generation===epoch.current&&getToken()===token;
    setPreview(null);setPreviewInput(null);setConfirmed(false);setLoading(true);setLoaded(false);setNotice('');setBusy(false);inFlight.current=false;
    setRecovery(null);setEnrolled(false);setHasLegacyPlan(false);setLegacyPlan(null);
    setPending(pendingLogPayload<EnrollmentCommand>(commandKey));
    if(!token){setLoading(false);return;}
    const fallback=Intl.DateTimeFormat().resolvedOptions().timeZone||'UTC';
    void Promise.all([api.getProfile(),api.getTrainingRecovery()]).then(([profile,saved])=>{
      if(!current())return;
      const prior=saved.plans.find(plan=>plan.plan_id===(saved.restart_plan_ids?.[0]??saved.switch_plan_id));
      const boundProgram=prior?.program_id??profile.selected_program_id;
      setProgram(authoredPrograms.includes(boundProgram??'')?boundProgram!:'');
      setTimezone(profile.scheduling_timezone||fallback);
      setExpectation(profile.expected_sessions_per_week?.toString()??'');
      setRecovery(saved);
      setHasLegacyPlan(saved.outstanding_count>0);
      setLegacyPlan(saved.switch_plan_id);
      setEnrolled(Boolean(saved.next.mode==='flexible'&&saved.next.sequence_id&&saved.next.state!=='retired'&&saved.next.state!=='finished'));
      setLoaded(true);
    }).catch(()=>{if(current())setNotice('Could not check your saved workout plans. Retry before changing your training.');})
      .finally(()=>{if(current())setLoading(false);});
    return()=>{active=false;invalidateEpoch();};
  },[token,commandKey,reload,invalidateEpoch]);

  function permitted(){return Boolean(token)&&getToken()===token&&!trainingRecoveryBlocked(token??null);}
  function invalidate(){setPreview(null);setPreviewInput(null);setConfirmed(false);}
  const restartIds=!enrolled?recovery?.restart_plan_ids:undefined;
  async function review(){
    if(inFlight.current||!permitted()||pending||!loaded)return;
    if(!authoredPrograms.includes(program)){setNotice('Select an explicit Authored phase before previewing.');return;}
    if(expectation!==''&&(!Number.isInteger(Number(expectation))||Number(expectation)<1||Number(expectation)>7)){setNotice('Expected frequency must be a whole number from 1 to 7, or left blank.');return;}
    try {new Intl.DateTimeFormat('en-US',{timeZone:timezone}).format();} catch {setNotice('Enter a valid IANA timezone.');return;}
    if(hasLegacyPlan&&!legacyPlan&&!restartIds){setNotice('Several saved plans need review. See the unfinished workouts below; no work was changed.');return;}
    const input:TrainingEnrollmentInput={program_id:program,timezone,expected_sessions_per_week:expectation===''?null:Number(expectation),switch_plan_id:legacyPlan,...(restartIds?{restart_plan_ids:restartIds}:{})};
    const generation=epoch.current;inFlight.current=true;setBusy(true);invalidate();setNotice('');
    try{const value=await api.previewTrainingEnrollment(input);if(generation!==epoch.current||getToken()!==token)return;setPreview(value);setPreviewInput(input);}
    catch(error){if(generation===epoch.current&&getToken()===token)setNotice(error instanceof Error?error.message:'The preview could not be checked. No enrollment was created.');}
    finally{if(generation===epoch.current&&getToken()===token){inFlight.current=false;setBusy(false);}}
  }
  async function enroll(retry?:EnrollmentCommand){
    if(inFlight.current||!permitted()||(!retry&&(!confirmed||!preview?.available||!previewInput)))return;
    const payload=retry??retainLogPayload<EnrollmentCommand>(commandKey,{...previewInput!,preview_digest:preview!.digest,command_id:crypto.randomUUID(),confirmed:true});
    const generation=epoch.current;inFlight.current=true;setBusy(true);setPending(payload);
    try{await api.enrollTraining(payload);if(generation!==epoch.current||getToken()!==token)return;acknowledgeLogCommand(commandKey);setPending(null);router.push('/today');}
    catch(error){
      if(generation!==epoch.current||getToken()!==token)return;
      if(error instanceof ApiError&&[409,422].includes(error.status)){acknowledgeLogCommand(commandKey);setPending(null);invalidate();setNotice('Your saved training changed. Review a fresh preview before confirming. Nothing was replaced.');setLoaded(false);}
      else setNotice('Enrollment not confirmed. Retry the original enrollment before changing your choices.');
    }finally{if(generation===epoch.current&&getToken()===token){inFlight.current=false;setBusy(false);}}
  }

  if(token===undefined||loading)return <p role="status">Checking your training setup…</p>;
  if(!token)return <section className="ux-card space-y-3"><h1>Flexible training</h1><p>Sign in to review your own saved training.</p><Link href="/login?next=%2Ftraining%2Fsetup">Sign in</Link></section>;
  return <div className="mx-auto max-w-3xl space-y-5">
    <h1>{enrolled?'Your current training':hasLegacyPlan?'Welcome back':recovery?.plans.length||recovery?.next.sequence_id?'Start a fresh training sequence':'Set up Flexible training'}</h1>
    <Link className="ux-button ux-button-primary w-full min-h-12" href="/week">Choose days and adapt workouts</Link>
    <TrainingControls />
    {restartIds?preview?null:<section className="ux-card space-y-3">
      <h2>{getProgramDisplayName({id:program})}</h2>
      <p>You have two saved weeks. Start from Week 1 in Flexible training without choosing dates.</p>
      <p>We’ll check both weeks for activity first. Nothing changes until you confirm.</p>
      <button className="ux-button ux-button-primary w-full min-h-[48px]" disabled={busy||Boolean(pending)||trainingRecoveryBlocked(token)} onClick={()=>void review()}>{busy?'Checking both weeks…':'Start fresh from Week 1'}</button>
    </section>:<p className="ux-muted">For the original five workouts per program week, continue below.</p>}
    {recovery?.plans.length && !enrolled && !restartIds?<section className="ux-card space-y-4" aria-label="Earlier workout plans">
      <h2>Your earlier workout plans</h2>
      <p>A saved plan is not completed training. Missed weeks never skip workouts.</p>
      {recovery.plans.map(plan=><article key={plan.plan_id} className="space-y-2">
        <h3>{plan.program_id?getProgramDisplayName({id:plan.program_id}):'Program identity unavailable'}{plan.program_week?` · Program Week ${plan.program_week}`:''}</h3>
        <p>Saved for the week of {formatCalendarDate(plan.week_start)} · {plan.week_start.slice(0,4)}</p>
        <p>{plan.completed_workouts===null?'Completed work could not be verified':`${plan.completed_workouts} completed workouts · ${plan.remaining_workouts} remaining`}</p>
        {plan.last_training_date?<p>Last recorded training date: {formatCalendarDate(plan.last_training_date)}</p>:null}
        <details><summary>Review {plan.outstanding?'unfinished workouts':'completed workouts'}</summary><ul className="space-y-2">{plan.sessions.map((session,index)=><li key={index}>{session.name} · {session.coverage.known?`${session.coverage.completed}/${session.coverage.required} working sets recorded`:'Recorded work needs review'}{session.scheduled_date?` · planned for ${formatCalendarDate(session.scheduled_date)}`:''}</li>)}</ul></details>
        <details><summary>Diagnostics</summary><code>{plan.plan_id}</code></details>
      </article>)}
      {recovery.outstanding_count>1?<p role="alert">There are several unfinished plans. Switching cannot choose between them or discard their workouts. Review each plan above and your recorded work in History. Combining these plans is not supported yet.</p>:null}
      <Link className="ux-button ux-button-secondary" href="/history">Review recorded training</Link>
      {recovery.plans.some(plan=>plan.outstanding&&plan.program_id==='customized_full_body_v1')?<Link className="ux-button ux-button-secondary" href="/customize">Review Customized training</Link>:null}
    </section>:null}
    {notice?<p role="status" className="ux-card">{notice}</p>:null}
    {trainingRecoveryBlocked(token)?<p role="alert">Resolve your pending set or undo in Today before changing training.</p>:null}
    {pending?<button className="ux-button ux-button-primary" disabled={busy||trainingRecoveryBlocked(token)} onClick={()=>void enroll(pending)}>Retry original enrollment</button>:null}
    {!loaded?<button className="ux-button ux-button-secondary" onClick={()=>setReload(value=>value+1)}>Retry training setup</button>:enrolled?<section className="ux-card"><p>You already have a current Flexible program. Continue it in Today.</p><Link className="ux-button ux-button-primary" href="/today">{recovery?.next.action==='start'?'START WORKOUT':recovery?.next.action==='resume'?'RESUME WORKOUT':'Open Today'}</Link></section>:<>
      {restartIds?null:hasLegacyPlan&&(!legacyPlan||!authoredPrograms.includes(recovery?.plans.find(plan=>plan.plan_id===legacyPlan)?.program_id??''))?
        <p>These saved workouts cannot switch to Flexible training. Your existing schedule and history are preserved.</p>:
      <form className="ux-card space-y-4" onSubmit={event=>{event.preventDefault();void review();}}>
        <label className="block">Authored program<select className="ux-input w-full min-h-[44px]" required value={program} disabled={busy||Boolean(pending)} onChange={event=>{setProgram(event.target.value);invalidate();}}><option value="">Choose an explicit phase</option>{authoredPrograms.map(id=><option key={id} value={id}>{getProgramDisplayName({id})}</option>)}</select></label>
        <label className="block">Program timezone<input className="ux-input w-full min-h-[44px]" required value={timezone} disabled={busy||Boolean(pending)} onChange={event=>{setTimezone(event.target.value);invalidate();}} /></label>
        <label className="block">Expected sessions per week (optional)<select className="ux-input w-full min-h-[44px]" value={expectation} disabled={busy||Boolean(pending)} onChange={event=>{setExpectation(event.target.value);invalidate();}}><option value="">No expectation set</option>{[1,2,3,4,5,6,7].map(count=><option key={count} value={count}>{count}</option>)}</select></label>
        <p className="ux-muted">This is an expectation, not a weekly quota or a promise about workout duration.</p>
        {hasLegacyPlan?<p>Only an unused first program week can switch. Preview checks your saved work and exercise choices.</p>:null}
        {!hasLegacyPlan&&(recovery?.plans.length||recovery?.next.sequence_id)?<p>Start from Program Week 1 in a new sequence. All earlier plans and recorded training stay in History. This does not advance from your last completed program week.</p>:null}
        <button className="ux-button ux-button-primary w-full" disabled={busy||Boolean(pending)||trainingRecoveryBlocked(token)||Boolean(recovery&&recovery.outstanding_count>1)} type="submit">{busy?'Checking preview…':hasLegacyPlan?'Preview Switch to Flexible':'Preview Flexible'}</button>
      </form>}
      {preview?<section className="ux-card space-y-4" aria-label="Flexible enrollment preview">
        <h2>{restartIds?'Review your restart':'Review original source workouts'}</h2>
        {restartIds?<><p>{getProgramDisplayName({id:program})} · {timezone} · Flexible training</p>
          <ul>{recovery?.plans.filter(plan=>restartIds.includes(plan.plan_id)).map(plan=><li key={plan.plan_id}>Week {plan.program_week} · {formatCalendarDate(plan.week_start)} · {plan.completed_workouts??'Unverified'} completed workouts</li>)}</ul>
          {preview.available?<p>Both calendar weeks will be archived. All history stays saved. Your first workout opens in Today, ready for you to start.</p>:<Link href="/history">View training history</Link>}
        </>:null}
        {preview.source_notice?<details><summary>Program guidance limits</summary><p>{preview.source_notice}</p></details>:null}
        {!restartIds?<p>{preview.session_count} original source workouts · {preview.total_working_sets} working sets. Each source block may span more than seven days.</p>:null}
        {preview.available&&preview.legacy_plan_id?<p>Your earlier saved plan and all history will be retained. Its calendar dates will stop being active. Workouts will use the program’s original grouping, so a workout may contain different exercises than your old calendar grouping. No unfinished work is marked complete. You start at Program Week 1 and continue at your own pace.</p>:null}
        {preview.available&&preview.first_session?<><h3>First: {preview.first_session.title ?? preview.first_session.name ?? 'Original source workout'}</h3><details open={!restartIds}><summary>Workout details</summary><WorkoutWorkload exercises={preview.first_session.exercises} mode="flexible" /><ul>{preview.first_session.exercises.map((exercise,index)=><li key={`${exercise.id}-${index}`}>{exercise.name} · {exercise.sets} working sets</li>)}</ul></details></>:null}
        {preview.blockers?.map(blocker=><div key={blocker.code}><p role="alert">{recoveryExplanation(blocker.code)}</p><details><summary>Diagnostic details</summary><p>{blocker.message??blocker.code}</p></details></div>)}
        {preview.available?<><label className="flex gap-2"><input type="checkbox" checked={confirmed} disabled={busy||Boolean(pending)} onChange={event=>setConfirmed(event.target.checked)} />{restartIds?'I agree to archive both weeks and restart this program from Week 1 with its original workouts.':'I confirm this program, timezone and original source grouping. Existing history is preserved.'}</label><button className="ux-button ux-button-primary" disabled={!confirmed||busy||Boolean(pending)||trainingRecoveryBlocked(token)} onClick={()=>void enroll()}>{restartIds?'Confirm restart and open Today':'Confirm Flexible enrollment'}</button><p className="ux-muted">Enrollment does not start performance. Start the next workout explicitly in Today.</p></>:null}
      </section>:null}
    </>}
    <Link className="ux-button ux-button-secondary" href="/">Back to Home</Link>
  </div>;
}

function recoveryExplanation(code:string):string {
  const explanations:Record<string,string>={
    legacy_started:'This plan contains recorded activity or a saved exercise decision. It cannot be treated as unused. Review its workouts and recorded training above; moving started plans into Flexible training is not supported yet.',
    legacy_source_mapping_required:'This saved plan cannot be safely mapped to the beginning of this program. Review its program week above. Continuing a later program week in Flexible training is not supported yet.',
    legacy_source_mismatch:'We could not verify that this saved plan matches the original program. Your plan and history are unchanged. Review the affected workouts above before choosing another schedule.',
    legacy_reservation_conflict:'Your unfinished plans need review before switching. Nothing will be discarded. Review each saved plan above.',
    legacy_reservation_changed:'This saved plan has changed. Refresh this page to review your current training.',
    current_sequence_exists:'You already have a Flexible program. Return to Today to continue it.',
    profile_incomplete:'Finish saving your training setup and equipment before starting this program.'
  };
  return explanations[code]??'This change is not currently available. Your saved training is unchanged; review the details below.';
}
