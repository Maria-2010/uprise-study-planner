import { useState, type FormEvent } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { CalendarDays, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ConfirmDialog, EmptyState, Field, inputClass, PageHeader, Panel } from "@/components/app-ui";
import { DAYS, SUBJECTS, type TimetableBlock } from "@/lib/types";
import { useStudyStore } from "@/lib/store";
import { uid } from "@/lib/utils-app";
import { pageMeta } from "@/lib/meta";

export const Route = createFileRoute("/timetable")({ head: () => ({ meta: pageMeta("Timetable", "Build a recurring weekly study schedule and see upcoming blocks on your dashboard.") }), component: TimetablePage });
const blank = (): TimetableBlock => ({ id: "", day: 1, startTime: "16:00", endTime: "17:00", subject: "Mathematics", topic: "" });

function TimetablePage() {
  const { data, saveItem, deleteItem } = useStudyStore();
  const [draft, setDraft] = useState<TimetableBlock | null>(null);
  const [deleting, setDeleting] = useState<TimetableBlock | null>(null);
  const [error, setError] = useState("");
  const submit = (event: FormEvent) => {
    event.preventDefault(); if (!draft) return;
    if (draft.endTime <= draft.startTime) { setError("End time must be later than start time."); return; }
    const editing = data.timetable.some((block) => block.id === draft.id);
    saveItem("timetable", { ...draft, id: draft.id || uid() }); toast.success(editing ? "Study block updated" : "Study block added to your week"); setDraft(null); setError("");
  };
  return <>
    <PageHeader eyebrow="Give your intentions a time" title="Weekly timetable" description="These blocks repeat every week. Your dashboard shows the next occurrences automatically." action={<Button className="rounded-xl" onClick={() => setDraft(blank())}><Plus className="mr-2 h-4 w-4" />Add study block</Button>} />
    {data.timetable.length === 0 ? <Panel><EmptyState title="Design a week you can keep" description="Add recurring classes, revision blocks, or practice sessions. Start small and leave room for rest." action={<Button onClick={() => setDraft(blank())}><CalendarDays className="mr-2 h-4 w-4" />Add your first block</Button>} icon={<CalendarDays className="h-5 w-5" />} /></Panel> : <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{DAYS.map((day, dayIndex) => { const blocks = data.timetable.filter((block) => block.day === dayIndex).sort((a, b) => a.startTime.localeCompare(b.startTime)); return <Panel key={day} className={blocks.length === 0 ? "hidden md:block" : ""}><div className="mb-4 flex items-center justify-between"><h2 className="font-display font-bold">{day}</h2><span className="text-xs text-muted-foreground">{blocks.length} {blocks.length === 1 ? "block" : "blocks"}</span></div>{blocks.length === 0 ? <button onClick={() => setDraft({ ...blank(), day: dayIndex })} className="w-full rounded-xl border border-dashed py-5 text-xs text-muted-foreground hover:border-primary hover:text-primary">+ Add {day} study</button> : <div className="space-y-3">{blocks.map((block) => <article key={block.id} className="rounded-2xl bg-secondary/60 p-4"><div className="flex items-start justify-between gap-2"><div><p className="text-xs font-bold text-secondary-foreground">{block.startTime} — {block.endTime}</p><h3 className="mt-2 font-display font-bold">{block.subject}</h3>{block.topic && <p className="mt-1 text-sm text-muted-foreground">{block.topic}</p>}</div><div className="flex"><Button variant="ghost" size="icon" aria-label={`Edit ${day} ${block.subject}`} onClick={() => setDraft({ ...block })}><Pencil className="h-4 w-4" /></Button><Button variant="ghost" size="icon" aria-label={`Delete ${day} ${block.subject}`} onClick={() => setDeleting(block)}><Trash2 className="h-4 w-4" /></Button></div></div></article>)}</div>}</Panel>; })}</div>}
    <Dialog open={!!draft} onOpenChange={(open) => { if (!open) setDraft(null); }}><DialogContent className="rounded-3xl"><DialogHeader><DialogTitle>{draft?.id ? "Edit study block" : "Add a recurring study block"}</DialogTitle><DialogDescription>This block repeats on the selected day every week.</DialogDescription></DialogHeader>{draft && <form onSubmit={submit} className="grid gap-4"><Field label="Day"><Select value={`${draft.day}`} onValueChange={(value) => setDraft({ ...draft, day: Number(value) })}><SelectTrigger className="h-11 rounded-xl"><SelectValue /></SelectTrigger><SelectContent>{DAYS.map((day, index) => <SelectItem key={day} value={`${index}`}>{day}</SelectItem>)}</SelectContent></Select></Field><div className="grid grid-cols-2 gap-4"><Field label="Start time"><input type="time" className={inputClass} value={draft.startTime} onChange={(e) => setDraft({ ...draft, startTime: e.target.value })} /></Field><Field label="End time"><input type="time" className={inputClass} value={draft.endTime} onChange={(e) => setDraft({ ...draft, endTime: e.target.value })} /></Field></div><Field label="Subject"><Select value={draft.subject} onValueChange={(value) => setDraft({ ...draft, subject: value })}><SelectTrigger className="h-11 rounded-xl"><SelectValue /></SelectTrigger><SelectContent>{SUBJECTS.map((subject) => <SelectItem key={subject} value={subject}>{subject}</SelectItem>)}</SelectContent></Select></Field><Field label="Topic or location (optional)"><input className={inputClass} value={draft.topic} onChange={(e) => setDraft({ ...draft, topic: e.target.value })} placeholder="e.g. Library · Organic chemistry" /></Field>{error && <p role="alert" className="text-sm text-destructive">{error}</p>}<DialogFooter className="gap-2"><Button type="button" variant="outline" onClick={() => setDraft(null)}>Cancel</Button><Button type="submit">Save block</Button></DialogFooter></form>}</DialogContent></Dialog>
    <ConfirmDialog open={!!deleting} onOpenChange={(open) => { if (!open) setDeleting(null); }} title="Delete this recurring block?" description="It will no longer appear in your timetable or upcoming dashboard schedule." onConfirm={() => { if (deleting) { deleteItem("timetable", deleting.id); toast.success("Study block deleted"); } }} />
  </>;
}
