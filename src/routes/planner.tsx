import { useState, type FormEvent } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Check, CheckCircle2, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { z } from "zod";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ConfirmDialog, EmptyState, Field, inputClass, PageHeader, Panel } from "@/components/app-ui";
import { SUBJECTS, type Priority, type StudyTask, type TaskStatus } from "@/lib/types";
import { useStudyStore } from "@/lib/store";
import { localDateKey, uid } from "@/lib/utils-app";
import { taskIsOverdue } from "@/lib/metrics";
import { pageMeta } from "@/lib/meta";

const searchSchema = z.object({ q: z.string().default(""), status: z.string().default("All"), priority: z.string().default("All"), sort: z.string().default("due") });
export const Route = createFileRoute("/planner")({ validateSearch: searchSchema, head: () => ({ meta: pageMeta("Planner", "Plan, prioritise, search, and complete your study tasks with locally saved progress.") }), component: Planner });

const blankTask = (): StudyTask => ({ id: "", title: "", subject: "Mathematics", topic: "", dueDate: localDateKey(), priority: "Medium", estimatedMinutes: 30, status: "Todo", createdAt: "" });

function Planner() {
  const { data, saveItem, deleteItem } = useStudyStore();
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const [draft, setDraft] = useState<StudyTask | null>(null);
  const [deleting, setDeleting] = useState<StudyTask | null>(null);
  const [error, setError] = useState("");
  const updateSearch = (key: keyof typeof search, value: string) => navigate({ to: ".", search: (prev) => ({ ...prev, [key]: value }), replace: true });
  const filtered = data.tasks.filter((task) => {
    const query = search.q.toLowerCase();
    return (!query || `${task.title} ${task.subject} ${task.topic}`.toLowerCase().includes(query)) && (search.status === "All" || task.status === search.status) && (search.priority === "All" || task.priority === search.priority);
  }).sort((a, b) => search.sort === "priority" ? (["High", "Medium", "Low"].indexOf(a.priority) - ["High", "Medium", "Low"].indexOf(b.priority)) : search.sort === "created" ? b.createdAt.localeCompare(a.createdAt) : a.dueDate.localeCompare(b.dueDate));

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!draft) return;
    if (!draft.title.trim() || !draft.subject.trim() || !draft.dueDate || draft.estimatedMinutes < 1) { setError("Add a title, subject, due date, and an estimate of at least 1 minute."); return; }
    const editing = data.tasks.some((task) => task.id === draft.id);
    const completedAt = draft.status === "Done" ? draft.completedAt ?? new Date().toISOString() : undefined;
    saveItem("tasks", { ...draft, id: draft.id || uid(), title: draft.title.trim(), createdAt: draft.createdAt || new Date().toISOString(), ...(completedAt ? { completedAt } : {}) });
    toast.success(editing ? "Task updated" : "Task added to your plan");
    setDraft(null); setError("");
  };
  const toggleDone = (task: StudyTask) => {
    const { completedAt: _completedAt, ...withoutCompletion } = task;
    saveItem("tasks", task.status === "Done" ? { ...withoutCompletion, status: "Todo" } : { ...task, status: "Done", completedAt: new Date().toISOString() });
  };

  return <>
    <PageHeader eyebrow="Make the next step obvious" title="Study planner" description="Break ambition into specific, manageable tasks. Everything is saved on this device." action={<Button className="rounded-xl" onClick={() => setDraft(blankTask())}><Plus className="mr-2 h-4 w-4" />New task</Button>} />
    <Panel className="mb-5"><div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-[2fr_1fr_1fr_1fr]"><label className="relative"><span className="sr-only">Search tasks</span><Search className="absolute left-3 top-3.5 h-4 w-4 text-muted-foreground" /><input aria-label="Search tasks" className={`${inputClass} pl-9`} placeholder="Search title, subject or topic" value={search.q} onChange={(event) => updateSearch("q", event.target.value)} /></label>{[
      { key: "status" as const, label: "Filter by status", values: ["All", "Todo", "In progress", "Done"] },
      { key: "priority" as const, label: "Filter by priority", values: ["All", "High", "Medium", "Low"] },
      { key: "sort" as const, label: "Sort tasks", values: ["due", "priority", "created"] },
    ].map((filter) => <Select key={filter.key} value={search[filter.key]} onValueChange={(value) => updateSearch(filter.key, value)}><SelectTrigger className="h-11 rounded-xl" aria-label={filter.label}><SelectValue /></SelectTrigger><SelectContent>{filter.values.map((value) => <SelectItem key={value} value={value}>{filter.key === "sort" ? ({ due: "Due date", priority: "Priority", created: "Newest created" }[value] ?? value) : value === "All" ? `All ${filter.key === "status" ? "statuses" : "priorities"}` : value}</SelectItem>)}</SelectContent></Select>)}</div></Panel>
    <div className="mb-4 flex items-center justify-between"><p className="text-sm text-muted-foreground">{filtered.length} of {data.tasks.length} tasks</p>{(search.q || search.status !== "All" || search.priority !== "All") && <Button variant="ghost" size="sm" onClick={() => navigate({ to: ".", search: { q: "", status: "All", priority: "All", sort: search.sort } })}>Clear filters</Button>}</div>
    {filtered.length === 0 ? <Panel><EmptyState title={data.tasks.length ? "No tasks match these filters" : "Your plan is wide open"} description={data.tasks.length ? "Try a different search or clear your filters to see all tasks." : "Create your first specific study task. Add a subject, due date, and realistic time estimate."} action={data.tasks.length ? <Button variant="outline" onClick={() => navigate({ to: ".", search: { q: "", status: "All", priority: "All", sort: "due" } })}>Clear filters</Button> : <Button onClick={() => setDraft(blankTask())}><Plus className="mr-2 h-4 w-4" />Create first task</Button>} /></Panel> : <div className="grid gap-3">{filtered.map((task) => <Panel key={task.id} className="p-4 sm:p-5"><div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-start gap-3"><button aria-label={task.status === "Done" ? `Reopen ${task.title}` : `Complete ${task.title}`} onClick={() => toggleDone(task)} className={`mt-1 grid h-7 w-7 place-items-center rounded-full border-2 transition ${task.status === "Done" ? "border-success bg-success text-success-foreground" : "border-input hover:border-primary"}`}>{task.status === "Done" && <Check className="h-4 w-4" />}</button><div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><h2 className={`font-display font-bold ${task.status === "Done" ? "line-through opacity-60" : ""}`}>{task.title}</h2>{taskIsOverdue(task) && <span className="warning-badge">Overdue</span>}</div><p className="mt-1 text-sm text-muted-foreground">{task.subject}{task.topic ? ` · ${task.topic}` : ""}</p><div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground"><span>Due {task.dueDate}</span><span>{task.estimatedMinutes} min estimate</span><span>{task.priority} priority</span><span>{task.status}</span></div></div><div className="flex flex-col sm:flex-row"><Button variant="ghost" size="icon" aria-label={`Edit ${task.title}`} onClick={() => setDraft({ ...task })}><Pencil className="h-4 w-4" /></Button><Button variant="ghost" size="icon" aria-label={`Delete ${task.title}`} onClick={() => setDeleting(task)}><Trash2 className="h-4 w-4" /></Button></div></div></Panel>)}</div>}

    <Dialog open={!!draft} onOpenChange={(open) => { if (!open) setDraft(null); }}><DialogContent className="max-h-[92vh] overflow-y-auto rounded-3xl sm:max-w-xl"><DialogHeader><DialogTitle>{draft?.createdAt ? "Edit study task" : "Create a study task"}</DialogTitle><DialogDescription>Define a clear outcome and give it a realistic place in your plan.</DialogDescription></DialogHeader>{draft && <form onSubmit={submit} className="grid gap-4"><Field label="Task title"><input autoFocus className={inputClass} value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} placeholder="e.g. Complete calculus problem set" /></Field><div className="grid gap-4 sm:grid-cols-2"><Field label="Subject"><Select value={draft.subject} onValueChange={(value) => setDraft({ ...draft, subject: value })}><SelectTrigger className="h-11 rounded-xl"><SelectValue /></SelectTrigger><SelectContent>{SUBJECTS.map((subject) => <SelectItem key={subject} value={subject}>{subject}</SelectItem>)}</SelectContent></Select></Field><Field label="Topic"><input className={inputClass} value={draft.topic} onChange={(e) => setDraft({ ...draft, topic: e.target.value })} placeholder="Integration" /></Field><Field label="Due date"><input type="date" className={inputClass} value={draft.dueDate} onChange={(e) => setDraft({ ...draft, dueDate: e.target.value })} /></Field><Field label="Estimated minutes"><input type="number" min="1" max="1440" className={inputClass} value={draft.estimatedMinutes} onChange={(e) => setDraft({ ...draft, estimatedMinutes: Number(e.target.value) })} /></Field><Field label="Priority"><Select value={draft.priority} onValueChange={(value) => setDraft({ ...draft, priority: value as Priority })}><SelectTrigger className="h-11 rounded-xl"><SelectValue /></SelectTrigger><SelectContent>{["Low", "Medium", "High"].map((value) => <SelectItem key={value} value={value}>{value}</SelectItem>)}</SelectContent></Select></Field><Field label="Status"><Select value={draft.status} onValueChange={(value) => setDraft({ ...draft, status: value as TaskStatus })}><SelectTrigger className="h-11 rounded-xl"><SelectValue /></SelectTrigger><SelectContent>{["Todo", "In progress", "Done"].map((value) => <SelectItem key={value} value={value}>{value}</SelectItem>)}</SelectContent></Select></Field></div>{error && <p role="alert" className="rounded-xl bg-destructive/10 p-3 text-sm text-destructive">{error}</p>}<DialogFooter className="gap-2"><Button type="button" variant="outline" onClick={() => setDraft(null)}>Cancel</Button><Button type="submit"><CheckCircle2 className="mr-2 h-4 w-4" />{draft.createdAt ? "Save changes" : "Add task"}</Button></DialogFooter></form>}</DialogContent></Dialog>
    <ConfirmDialog open={!!deleting} onOpenChange={(open) => { if (!open) setDeleting(null); }} title="Delete this task?" description={`“${deleting?.title ?? ""}” will be permanently removed. Saved study sessions are not affected.`} onConfirm={() => { if (deleting) { deleteItem("tasks", deleting.id); toast.success("Task deleted"); } }} />
  </>;
}
