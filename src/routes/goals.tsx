import { useState, type FormEvent } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Plus, Target } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ConfirmDialog, EmptyState, Field, inputClass, PageHeader } from "@/components/app-ui";
import { GoalCard } from "@/components/goal-card";
import type { GoalMetric, GoalPeriod, StudyGoal } from "@/lib/types";
import { useStudyStore } from "@/lib/store";
import { dateFromKey, localDateKey, uid } from "@/lib/utils-app";
import { pageMeta } from "@/lib/meta";

export const Route = createFileRoute("/goals")({ head: () => ({ meta: pageMeta("Goals", "Create daily, weekly, monthly, and custom study goals tracked from real sessions and tasks.") }), component: GoalsPage });

function newGoal(): StudyGoal {
  const end = new Date(); end.setDate(end.getDate() + 7);
  return { id: "", title: "", period: "daily", metric: "minutes", target: 60, startDate: localDateKey(), endDate: localDateKey(end), createdAt: "" };
}

function GoalsPage() {
  const { data, saveItem, deleteItem } = useStudyStore();
  const [draft, setDraft] = useState<StudyGoal | null>(null);
  const [deleting, setDeleting] = useState<StudyGoal | null>(null);
  const [error, setError] = useState("");
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!draft) return;
    if (!draft.title.trim() || draft.target < 1 || !draft.startDate) { setError("Give your goal a title, start date, and target of at least 1."); return; }
    if (draft.period === "custom" && draft.endDate && draft.endDate < draft.startDate) { setError("The end date must be on or after the start date."); return; }
    const editing = data.goals.some((goal) => goal.id === draft.id);
    const { endDate: _endDate, ...withoutEnd } = draft;
    saveItem("goals", draft.period === "custom" ? { ...draft, id: draft.id || uid(), title: draft.title.trim(), createdAt: draft.createdAt || new Date().toISOString() } : { ...withoutEnd, id: draft.id || uid(), title: draft.title.trim(), createdAt: draft.createdAt || new Date().toISOString(), startDate: localDateKey() });
    toast.success(editing ? "Goal updated" : "Goal created — progress tracking is live"); setDraft(null); setError("");
  };
  return <>
    <PageHeader eyebrow="Direction over pressure" title="Goals that measure real work" description="Study-minute goals use saved sessions. Task goals use completion dates. Progress updates automatically." action={<Button className="rounded-xl" onClick={() => setDraft(newGoal())}><Plus className="mr-2 h-4 w-4" />New goal</Button>} />
    {data.goals.length === 0 ? <EmptyState title="What will you rise toward?" description="Set a daily 60-minute goal, a weekly task target, or a custom exam-preparation milestone. You can change it anytime." action={<Button onClick={() => setDraft(newGoal())}><Target className="mr-2 h-4 w-4" />Create your first goal</Button>} icon={<Target className="h-5 w-5" />} /> : <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{data.goals.map((goal) => <GoalCard key={goal.id} goal={goal} onEdit={() => setDraft({ ...goal })} onDelete={() => setDeleting(goal)} />)}</div>}
    <Dialog open={!!draft} onOpenChange={(open) => { if (!open) setDraft(null); }}><DialogContent className="max-h-[92vh] overflow-y-auto rounded-3xl"><DialogHeader><DialogTitle>{draft?.createdAt ? "Edit goal" : "Create a goal"}</DialogTitle><DialogDescription>Choose a target that stretches you without breaking your routine.</DialogDescription></DialogHeader>{draft && <form onSubmit={submit} className="grid gap-4"><Field label="Goal title"><input autoFocus className={inputClass} value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} placeholder="e.g. Study with intention" /></Field><div className="grid grid-cols-2 gap-4"><Field label="Timeframe"><Select value={draft.period} onValueChange={(value) => setDraft({ ...draft, period: value as GoalPeriod })}><SelectTrigger className="h-11 rounded-xl"><SelectValue /></SelectTrigger><SelectContent>{["daily", "weekly", "monthly", "custom"].map((value) => <SelectItem key={value} value={value}>{value.charAt(0).toUpperCase() + value.slice(1)}</SelectItem>)}</SelectContent></Select></Field><Field label="Measure"><Select value={draft.metric} onValueChange={(value) => setDraft({ ...draft, metric: value as GoalMetric, target: value === "minutes" ? 60 : 5 })}><SelectTrigger className="h-11 rounded-xl"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="minutes">Study minutes</SelectItem><SelectItem value="tasks">Completed tasks</SelectItem></SelectContent></Select></Field></div><Field label={`Target ${draft.metric === "minutes" ? "minutes" : "tasks"}`}><input type="number" min="1" max="100000" className={inputClass} value={draft.target} onChange={(e) => setDraft({ ...draft, target: Number(e.target.value) })} /></Field>{draft.period === "custom" && <div className="grid grid-cols-2 gap-4"><Field label="Start date"><input type="date" className={inputClass} value={draft.startDate} onChange={(e) => setDraft({ ...draft, startDate: e.target.value })} /></Field><Field label="End date"><input type="date" className={inputClass} value={draft.endDate ?? ""} onChange={(e) => setDraft({ ...draft, endDate: e.target.value })} /></Field></div>}{error && <p role="alert" className="rounded-xl bg-destructive/10 p-3 text-sm text-destructive">{error}</p>}<DialogFooter className="gap-2"><Button type="button" variant="outline" onClick={() => setDraft(null)}>Cancel</Button><Button type="submit">Save goal</Button></DialogFooter></form>}</DialogContent></Dialog>
    <ConfirmDialog open={!!deleting} onOpenChange={(open) => { if (!open) setDeleting(null); }} title="Delete this goal?" description={`“${deleting?.title ?? ""}” will be removed. Your sessions and completed tasks will remain in your history.`} onConfirm={() => { if (deleting) { deleteItem("goals", deleting.id); toast.success("Goal deleted"); } }} />
  </>;
}
