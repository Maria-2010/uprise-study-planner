import { useState, type FormEvent } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Clock3, Pencil, Search, Trash2 } from "lucide-react";
import { z } from "zod";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ConfirmDialog, EmptyState, Field, inputClass, PageHeader, Panel } from "@/components/app-ui";
import { SESSION_TYPES, SUBJECTS, type SessionType, type StudySession } from "@/lib/types";
import { useStudyStore } from "@/lib/store";
import { formatMinutes, formatShortDate, localDateKey } from "@/lib/utils-app";
import { secondsBetween, startOfWeek } from "@/lib/metrics";
import { pageMeta } from "@/lib/meta";

const searchSchema = z.object({ q: z.string().default(""), subject: z.string().default("All"), period: z.string().default("all") });
export const Route = createFileRoute("/history")({ validateSearch: searchSchema, head: () => ({ meta: pageMeta("Session History", "Search, filter, edit, and delete real study sessions with daily, weekly, and monthly totals.") }), component: HistoryPage });

function HistoryPage() {
  const { data, saveItem, deleteItem } = useStudyStore();
  const search = Route.useSearch(); const navigate = Route.useNavigate();
  const [draft, setDraft] = useState<(StudySession & { date: string; minutes: number }) | null>(null);
  const [deleting, setDeleting] = useState<StudySession | null>(null);
  const now = new Date(); const today = new Date(now); today.setHours(0, 0, 0, 0);
  const filtered = data.sessions.filter((session) => {
    const query = search.q.toLowerCase(); const ended = new Date(session.endedAt);
    const periodMatch = search.period === "all" || (search.period === "today" && localDateKey(ended) === localDateKey(now)) || (search.period === "week" && ended >= startOfWeek(now)) || (search.period === "month" && ended.getMonth() === now.getMonth() && ended.getFullYear() === now.getFullYear());
    return periodMatch && (search.subject === "All" || session.subject === search.subject) && (!query || `${session.subject} ${session.topic} ${session.type}`.toLowerCase().includes(query));
  }).sort((a, b) => b.endedAt.localeCompare(a.endedAt));
  const update = (key: keyof typeof search, value: string) => navigate({ to: ".", search: (prev) => ({ ...prev, [key]: value }), replace: true });
  const submit = (event: FormEvent) => {
    event.preventDefault(); if (!draft) return;
    if (!draft.date || draft.minutes < 1 || draft.minutes > 1440) { toast.error("Use a valid date and duration between 1 and 1,440 minutes."); return; }
    const endedAt = new Date(`${draft.date}T12:00:00`).toISOString();
    saveItem("sessions", { id: draft.id, subject: draft.subject, topic: draft.topic, type: draft.type, startedAt: new Date(new Date(endedAt).getTime() - draft.minutes * 60_000).toISOString(), endedAt, durationSeconds: Math.round(draft.minutes * 60), source: draft.source });
    toast.success("Session updated"); setDraft(null);
  };
  return <>
    <PageHeader eyebrow="An honest record of effort" title="Session history" description="Every entry can be corrected or removed. Totals update instantly across UPRISE." />
    <div className="mb-5 grid grid-cols-3 gap-3">{[{ label: "Today", value: secondsBetween(data.sessions, today, now) }, { label: "This week", value: secondsBetween(data.sessions, startOfWeek(now), now) }, { label: "This month", value: secondsBetween(data.sessions, new Date(now.getFullYear(), now.getMonth(), 1), now) }].map((item) => <Panel key={item.label} className="p-4 sm:p-5"><p className="font-display text-xl font-extrabold sm:text-2xl">{formatMinutes(item.value)}</p><p className="mt-1 text-xs text-muted-foreground">{item.label}</p></Panel>)}</div>
    <Panel className="mb-5"><div className="grid gap-3 sm:grid-cols-3"><label className="relative"><Search className="absolute left-3 top-3.5 h-4 w-4 text-muted-foreground" /><input aria-label="Search session history" className={`${inputClass} pl-9`} value={search.q} onChange={(e) => update("q", e.target.value)} placeholder="Search topic or type" /></label><Select value={search.subject} onValueChange={(value) => update("subject", value)}><SelectTrigger className="h-11 rounded-xl" aria-label="Filter history by subject"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="All">All subjects</SelectItem>{SUBJECTS.map((item) => <SelectItem key={item} value={item}>{item}</SelectItem>)}</SelectContent></Select><Select value={search.period} onValueChange={(value) => update("period", value)}><SelectTrigger className="h-11 rounded-xl" aria-label="Filter history by period"><SelectValue /></SelectTrigger><SelectContent>{[["all", "All time"], ["today", "Today"], ["week", "This week"], ["month", "This month"]].map(([value, label]) => <SelectItem key={value} value={value ?? "all"}>{label}</SelectItem>)}</SelectContent></Select></div></Panel>
    {filtered.length === 0 ? <Panel><EmptyState title={data.sessions.length ? "No sessions match" : "No saved sessions yet"} description={data.sessions.length ? "Change your search or filters to find another session." : "Finish a timer session or add a manual entry. Your real study history will appear here."} icon={<Clock3 className="h-5 w-5" />} /></Panel> : <Panel className="overflow-x-auto p-0"><table className="data-table"><thead><tr><th>Date</th><th>Subject & topic</th><th>Type</th><th>Duration</th><th>Source</th><th><span className="sr-only">Actions</span></th></tr></thead><tbody>{filtered.map((session) => <tr key={session.id}><td className="whitespace-nowrap">{formatShortDate(session.endedAt)}</td><td><p className="font-semibold">{session.subject}</p><p className="mt-1 text-xs text-muted-foreground">{session.topic || "General study"}</p></td><td>{session.type}</td><td className="font-semibold">{formatMinutes(session.durationSeconds)}</td><td className="capitalize text-muted-foreground">{session.source}</td><td><div className="flex justify-end"><Button variant="ghost" size="icon" aria-label={`Edit ${session.subject} session ${formatShortDate(session.endedAt)}`} onClick={() => setDraft({ ...session, date: localDateKey(session.endedAt), minutes: Math.max(1, Math.round(session.durationSeconds / 60)) })}><Pencil className="h-4 w-4" /></Button><Button variant="ghost" size="icon" aria-label={`Delete ${session.subject} session ${formatShortDate(session.endedAt)}`} onClick={() => setDeleting(session)}><Trash2 className="h-4 w-4" /></Button></div></td></tr>)}</tbody></table></Panel>}
    <Dialog open={!!draft} onOpenChange={(open) => { if (!open) setDraft(null); }}><DialogContent className="rounded-3xl"><DialogHeader><DialogTitle>Edit study session</DialogTitle><DialogDescription>Corrections immediately update goals, dashboard totals, and analytics.</DialogDescription></DialogHeader>{draft && <form onSubmit={submit} className="grid gap-4"><Field label="Date"><input type="date" max={localDateKey()} className={inputClass} value={draft.date} onChange={(e) => setDraft({ ...draft, date: e.target.value })} /></Field><Field label="Duration in minutes"><input type="number" min="1" max="1440" className={inputClass} value={draft.minutes} onChange={(e) => setDraft({ ...draft, minutes: Number(e.target.value) })} /></Field><Field label="Subject"><Select value={draft.subject} onValueChange={(value) => setDraft({ ...draft, subject: value })}><SelectTrigger className="h-11 rounded-xl"><SelectValue /></SelectTrigger><SelectContent>{SUBJECTS.map((item) => <SelectItem key={item} value={item}>{item}</SelectItem>)}</SelectContent></Select></Field><Field label="Type"><Select value={draft.type} onValueChange={(value) => setDraft({ ...draft, type: value as SessionType })}><SelectTrigger className="h-11 rounded-xl"><SelectValue /></SelectTrigger><SelectContent>{[...SESSION_TYPES, "Manual"].map((item) => <SelectItem key={item} value={item}>{item}</SelectItem>)}</SelectContent></Select></Field><Field label="Topic"><input className={inputClass} value={draft.topic} onChange={(e) => setDraft({ ...draft, topic: e.target.value })} /></Field><DialogFooter><Button type="submit">Save changes</Button></DialogFooter></form>}</DialogContent></Dialog>
    <ConfirmDialog open={!!deleting} onOpenChange={(open) => { if (!open) setDeleting(null); }} title="Delete this session?" description="Its duration will be removed from all totals and goal progress. This cannot be undone." onConfirm={() => { if (deleting) { deleteItem("sessions", deleting.id); toast.success("Session deleted"); } }} />
  </>;
}
