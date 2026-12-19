import { createFileRoute } from "@tanstack/react-router";
import { BarChart3, Clock3, TrendingUp } from "lucide-react";
import { EmptyState, PageHeader, Panel, PanelTitle } from "@/components/app-ui";
import { useStudyStore } from "@/lib/store";
import { dailyTotals, secondsBetween, startOfWeek, subjectTotals } from "@/lib/metrics";
import { formatMinutes } from "@/lib/utils-app";
import { pageMeta } from "@/lib/meta";

export const Route = createFileRoute("/analytics")({ head: () => ({ meta: pageMeta("Progress Analytics", "Explore real study-time trends, subject breakdowns, completion rates, and personal bests.") }), component: AnalyticsPage });

function AnalyticsPage() {
  const { data } = useStudyStore(); const now = new Date();
  const daily = dailyTotals(data.sessions, 7, now); const subjects = subjectTotals(data.sessions);
  const maxDaily = Math.max(...daily.map((day) => day.seconds), 1); const maxSubject = Math.max(...subjects.map((item) => item.seconds), 1);
  const totalSeconds = data.sessions.reduce((sum, session) => sum + session.durationSeconds, 0);
  const weekSeconds = secondsBetween(data.sessions, startOfWeek(now), now);
  const previousWeekStart = startOfWeek(now); previousWeekStart.setDate(previousWeekStart.getDate() - 7);
  const previousWeekEnd = startOfWeek(now);
  const previousSeconds = secondsBetween(data.sessions, previousWeekStart, previousWeekEnd);
  const trend = previousSeconds === 0 ? (weekSeconds > 0 ? 100 : 0) : Math.round(((weekSeconds - previousSeconds) / previousSeconds) * 100);
  const done = data.tasks.filter((task) => task.status === "Done").length;
  const best = [...daily].sort((a, b) => b.seconds - a.seconds)[0];
  return <>
    <PageHeader eyebrow="Notice what’s working" title="Your progress, in context" description="Charts are drawn entirely from your saved sessions and tasks—never sample or demo data." />
    <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">{[
      { label: "All-time study", value: formatMinutes(totalSeconds), icon: Clock3 },
      { label: "Sessions completed", value: `${data.sessions.length}`, icon: BarChart3 },
      { label: "Task completion", value: `${data.tasks.length ? Math.round((done / data.tasks.length) * 100) : 0}%`, icon: TrendingUp },
      { label: "Week-over-week", value: `${trend > 0 ? "+" : ""}${trend}%`, icon: TrendingUp },
    ].map(({ label, value, icon: Icon }) => <Panel key={label} className="p-4 sm:p-5"><Icon className="h-5 w-5 text-primary" /><p className="mt-4 font-display text-2xl font-extrabold">{value}</p><p className="mt-1 text-xs text-muted-foreground">{label}</p></Panel>)}</div>
    {data.sessions.length === 0 ? <Panel><EmptyState title="Your first chart starts with one session" description="Complete a timer session or add a past session. UPRISE will turn your real work into useful trends." icon={<BarChart3 className="h-5 w-5" />} /></Panel> : <div className="grid gap-5 xl:grid-cols-[1.4fr_1fr]">
      <Panel><PanelTitle title="Last 7 days" detail="Minutes studied by day" /><div className="flex h-64 items-end gap-2 border-b pb-0 sm:gap-4">{daily.map((day) => <div key={day.date} className="flex h-full min-w-0 flex-1 flex-col justify-end text-center"><p className="mb-2 truncate text-[10px] font-semibold text-muted-foreground">{day.seconds ? Math.round(day.seconds / 60) : ""}</p><div className="flex h-[85%] items-end rounded-t-md bg-muted/60"><div className="chart-bar" style={{ height: `${Math.max(2, (day.seconds / maxDaily) * 100)}%`, opacity: day.seconds ? 1 : 0.15 }} /></div><p className="mt-3 truncate text-[10px] font-semibold text-muted-foreground">{day.label}</p></div>)}</div></Panel>
      <Panel><PanelTitle title="Subject balance" detail="Share of total recorded time" /><div className="space-y-5">{subjects.map((item, index) => <div key={item.subject}><div className="mb-2 flex justify-between gap-3 text-sm"><span className="truncate font-semibold">{item.subject}</span><span className="shrink-0 text-muted-foreground">{formatMinutes(item.seconds)} · {Math.round((item.seconds / totalSeconds) * 100)}%</span></div><div className="h-3 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-primary" style={{ width: `${(item.seconds / maxSubject) * 100}%`, opacity: Math.max(0.35, 1 - index * 0.12) }} /></div></div>)}</div></Panel>
      <Panel className="xl:col-span-2"><PanelTitle title="This week’s strongest day" detail="Use patterns as information, not judgement" />{best && best.seconds > 0 ? <div className="flex items-center gap-4 rounded-2xl bg-secondary p-5"><div className="metric-icon"><TrendingUp className="h-5 w-5" /></div><div><p className="font-display text-lg font-bold">{best.label}: {formatMinutes(best.seconds)}</p><p className="mt-1 text-sm text-muted-foreground">Your highest study total in the last seven days. Aim for sustainable consistency, not a perfect chart.</p></div></div> : <p className="text-sm text-muted-foreground">No study time recorded in the last seven days. Your older sessions still contribute to all-time totals.</p>}</Panel>
    </div>}
  </>;
}
