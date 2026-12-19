import { useEffect, useState } from "react";
import { Pause, Play, RotateCcw, Square } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Field, inputClass } from "./app-ui";
import { SESSION_TYPES, SUBJECTS, type ActiveTimer, type SessionType } from "@/lib/types";
import { useNow, useStudyStore } from "@/lib/store";
import { formatClock } from "@/lib/utils-app";

export function TimerControls({ focusMode = false }: { focusMode?: boolean }) {
  const { data, hydrated, setActiveTimer, finishTimer } = useStudyStore();
  const now = useNow();
  const active = data.activeTimer;
  const [subject, setSubject] = useState("Mathematics");
  const [topic, setTopic] = useState("");
  const [type, setType] = useState<Exclude<SessionType, "Manual">>("Focus");
  const [confirmReset, setConfirmReset] = useState(false);
  const elapsed = active ? Math.floor(active.accumulatedSeconds + (active.lastResumedAt ? (now - active.lastResumedAt) / 1000 : 0)) : 0;

  useEffect(() => {
    if (active) { setSubject(active.subject); setTopic(active.topic); setType(active.type); }
  }, [active]);

  const start = () => {
    if (!subject.trim()) { toast.error("Choose a subject first."); return; }
    const timestamp = Date.now();
    const timer: ActiveTimer = { subject: subject.trim(), topic: topic.trim(), type, startedAt: new Date(timestamp).toISOString(), accumulatedSeconds: 0, lastResumedAt: timestamp, focusMode };
    setActiveTimer(timer);
    toast.success("Study session started");
  };
  const pause = () => {
    if (!active?.lastResumedAt) return;
    setActiveTimer({ ...active, accumulatedSeconds: elapsed, lastResumedAt: null });
  };
  const resume = () => { if (active && !active.lastResumedAt) setActiveTimer({ ...active, lastResumedAt: Date.now() }); };
  const reset = () => { setActiveTimer(null); setConfirmReset(false); toast.info("Timer reset. No session was saved."); };
  const finish = () => {
    if (!active || elapsed < 1) { toast.error("Let the timer run for at least one second before finishing."); return; }
    const session = finishTimer();
    if (session) toast.success(`${formatClock(session.durationSeconds)} saved to history`);
  };

  if (!hydrated) return <div className="grid min-h-72 place-items-center text-sm text-muted-foreground">Restoring your timer…</div>;

  return <div className={focusMode ? "mx-auto w-full max-w-xl" : "grid gap-6"}>
    {!focusMode && <div className="grid gap-4 sm:grid-cols-2">
      <Field label="Subject"><Select value={subject} onValueChange={setSubject} disabled={!!active}><SelectTrigger className="h-11 rounded-xl" aria-label="Timer subject"><SelectValue /></SelectTrigger><SelectContent>{SUBJECTS.map((item) => <SelectItem key={item} value={item}>{item}</SelectItem>)}</SelectContent></Select></Field>
      <Field label="Session type"><Select value={type} onValueChange={(value) => setType(value as Exclude<SessionType, "Manual">)} disabled={!!active}><SelectTrigger className="h-11 rounded-xl" aria-label="Session type"><SelectValue /></SelectTrigger><SelectContent>{SESSION_TYPES.map((item) => <SelectItem key={item} value={item}>{item}</SelectItem>)}</SelectContent></Select></Field>
      <div className="sm:col-span-2"><Field label="Topic (optional)"><input className={inputClass} value={topic} onChange={(event) => setTopic(event.target.value)} placeholder="e.g. Integration by parts" disabled={!!active} /></Field></div>
    </div>}
    <div className={focusMode ? "py-10 text-center" : "timer-face"}>
      <p className="eyebrow justify-center">{active ? active.subject : "Ready when you are"}</p>
      <div className="timer-digits" role="timer" aria-live="off" aria-label={`${elapsed} seconds elapsed`}>{formatClock(elapsed)}</div>
      <p className="mt-3 text-sm text-muted-foreground">{active ? (active.lastResumedAt ? "Stay with it. Time is being tracked accurately." : "Paused — your progress is safe.") : "Start a session and make this moment count."}</p>
      {focusMode && active && <p className="mt-2 text-sm font-semibold">{active.topic || active.type}</p>}
      <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
        {!active && <Button size="lg" className="rounded-full px-8" onClick={start}><Play className="mr-2 h-4 w-4 fill-current" />Start session</Button>}
        {active?.lastResumedAt && <Button size="lg" variant="secondary" className="rounded-full px-7" onClick={pause}><Pause className="mr-2 h-4 w-4" />Pause</Button>}
        {active && !active.lastResumedAt && <Button size="lg" className="rounded-full px-7" onClick={resume}><Play className="mr-2 h-4 w-4" />Resume</Button>}
        {active && <Button size="lg" className="rounded-full px-7" onClick={finish}><Square className="mr-2 h-4 w-4 fill-current" />Finish & save</Button>}
        {active && !focusMode && <Button size="lg" variant="ghost" className="rounded-full" onClick={() => setConfirmReset(true)}><RotateCcw className="mr-2 h-4 w-4" />Reset</Button>}
      </div>
      {focusMode && active && <button className="mt-6 text-sm text-muted-foreground underline underline-offset-4" onClick={() => setConfirmReset(true)}>End without saving</button>}
    </div>
    {confirmReset && <div className="rounded-2xl border border-destructive/30 bg-destructive/5 p-4 text-center"><p className="text-sm font-semibold">Discard this unsaved session?</p><div className="mt-3 flex justify-center gap-2"><Button variant="outline" onClick={() => setConfirmReset(false)}>Keep timer</Button><Button variant="destructive" onClick={reset}>Discard session</Button></div></div>}
  </div>;
}
