import { useState, type FormEvent } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { BookOpen, History, Plus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Field, inputClass, PageHeader, Panel, PanelTitle } from "@/components/app-ui";
import { TimerControls } from "@/components/timer-controls";
import { SESSION_TYPES, SUBJECTS, type SessionType } from "@/lib/types";
import { useStudyStore } from "@/lib/store";
import { localDateKey, uid } from "@/lib/utils-app";
import { pageMeta } from "@/lib/meta";

export const Route = createFileRoute("/timer")({ head: () => ({ meta: pageMeta("Study Timer", "Run a reload-safe study timer or add a manual session to your local history.") }), component: TimerPage });

function TimerPage() {
  const { data, saveItem } = useStudyStore();
  const [date, setDate] = useState(localDateKey());
  const [minutes, setMinutes] = useState(25);
  const [subject, setSubject] = useState("Mathematics");
  const [topic, setTopic] = useState("");
  const [type, setType] = useState<SessionType>("Manual");
  const [saving, setSaving] = useState(false);
  const manualSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (saving) return;
    if (!date || minutes < 1 || minutes > 1440) { toast.error("Enter a date and a duration between 1 and 1,440 minutes."); return; }
    setSaving(true);
    const ended = new Date(`${date}T12:00:00`);
    saveItem("sessions", { id: uid(), subject, topic: topic.trim(), type, startedAt: new Date(ended.getTime() - minutes * 60_000).toISOString(), endedAt: ended.toISOString(), durationSeconds: Math.round(minutes * 60), source: "manual" });
    toast.success("Manual session saved to history");
    setTopic(""); setSaving(false);
  };
  return <>
    <PageHeader eyebrow="One session at a time" title="Study timer" description="Your timer uses real timestamps, so pausing, switching tabs, or reloading won’t silently lose elapsed time." action={<Button asChild variant="outline" className="rounded-xl"><Link to="/history"><History className="mr-2 h-4 w-4" />View history</Link></Button>} />
    {data.activeTimer?.focusMode && <div className="mb-5 rounded-2xl bg-secondary p-4 text-sm text-secondary-foreground">This session began in Focus mode. You can control it here too.</div>}
    <div className="grid gap-5 xl:grid-cols-[1.5fr_1fr]"><Panel><PanelTitle title="Session clock" detail={data.activeTimer ? `${data.activeTimer.subject} · ${data.activeTimer.type}` : "Choose your subject and begin"} /><TimerControls /></Panel><Panel><PanelTitle title="Add a past session" detail="Forgot to start the timer? Record the real work here." /><form onSubmit={manualSubmit} className="grid gap-4"><Field label="Date"><input type="date" max={localDateKey()} className={inputClass} value={date} onChange={(e) => setDate(e.target.value)} /></Field><Field label="Duration in minutes"><input type="number" min="1" max="1440" className={inputClass} value={minutes} onChange={(e) => setMinutes(Number(e.target.value))} /></Field><Field label="Subject"><Select value={subject} onValueChange={setSubject}><SelectTrigger className="h-11 rounded-xl" aria-label="Manual session subject"><SelectValue /></SelectTrigger><SelectContent>{SUBJECTS.map((item) => <SelectItem key={item} value={item}>{item}</SelectItem>)}</SelectContent></Select></Field><Field label="Session type"><Select value={type} onValueChange={(value) => setType(value as SessionType)}><SelectTrigger className="h-11 rounded-xl" aria-label="Manual session type"><SelectValue /></SelectTrigger><SelectContent>{[...SESSION_TYPES, "Manual"].map((item) => <SelectItem key={item} value={item}>{item}</SelectItem>)}</SelectContent></Select></Field><Field label="Topic (optional)"><input className={inputClass} value={topic} onChange={(e) => setTopic(e.target.value)} placeholder="What did you study?" /></Field><Button type="submit" disabled={saving}><Plus className="mr-2 h-4 w-4" />Save manual session</Button></form></Panel></div>
    <div className="mt-5 flex items-start gap-3 rounded-2xl border bg-card p-4 text-sm text-muted-foreground"><BookOpen className="mt-0.5 h-4 w-4 shrink-0 text-primary" /><p>Sessions are saved only when you choose <strong className="text-foreground">Finish & save</strong> or submit a manual entry. Resetting or closing an active timer does not invent study time.</p></div>
  </>;
}
