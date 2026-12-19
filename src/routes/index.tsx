import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, BookOpen, CalendarDays, Check, CheckCircle2, CheckSquare2, Clock3, Flame, Plus, TimerReset, TrendingUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState, PageHeader, Panel, PanelTitle, ProgressLine } from "@/components/app-ui";
import { useStudyStore } from "@/lib/store";
import { calculateStreak, goalProgress, recentActivity, secondsBetween, startOfWeek, todaySeconds, upcomingBlocks } from "@/lib/metrics";
import { formatMinutes, formatShortDate } from "@/lib/utils-app";
import { pageMeta } from "@/lib/meta";

export const Route = createFileRoute("/")({
  head: () => ({ meta: pageMeta("Dashboard", "See your real study time, tasks, goals, streak, activity, and upcoming schedule at a glance.") }),
  component: Dashboard,
});

function Dashboard() {
  const { data, hydrated } = useStudyStore();
  const now = new Date();
  const todayStart = new Date(now); todayStart.setHours(0, 0, 0, 0);
  const weekStart = startOfWeek(now);
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const today = todaySeconds(data.sessions, now);
  const completedToday = data.tasks.filter((task) => task.completedAt && new Date(task.completedAt) >= todayStart).length;
  const week = secondsBetween(data.sessions, weekStart, now);
  const month = secondsBetween(data.sessions, monthStart, now);
  const upcoming = upcomingBlocks(data.timetable, now, 3);
  const activity = recentActivity(data);
  const goalSummaries = (["daily", "weekly", "monthly"] as const).map((period) => {
    const goal = data.goals.find((item) => item.period === period);
    return { period, goal, value: goal ? goalProgress(goal, data, now) : 0 };
  });

  return <>
    <PageHeader eyebrow="Your study command centre" title={`Good to see you${data.settings.displayName !== "Student" ? `, ${data.settings.displayName}` : ""}.`} description="Small, consistent sessions become meaningful progress. Here’s where you stand today." action={<Button asChild className="rounded-xl"><Link to="/planner"><Plus className="mr-2 h-4 w-4" />Plan a task</Link></Button>} />
    <div className="grid gap-5 xl:grid-cols-[1.55fr_1fr]">
      <div className="dashboard-hero">
        <div className="grid gap-8 sm:grid-cols-[1fr_auto] sm:items-end"><div><p className="text-xs font-bold uppercase tracking-[0.18em] text-primary-foreground/70">Today’s focused time</p><div className="mt-4 flex items-end gap-3"><span className="hero-stat">{formatMinutes(today)}</span><span className="pb-2 text-sm text-primary-foreground/70">and counting</span></div><p className="mt-4 max-w-md text-sm leading-6 text-primary-foreground/75">Every minute below comes from your saved study sessions. Start where you are, then rise beyond yesterday.</p></div><Button asChild size="lg" variant="secondary" className="w-fit rounded-full px-6"><Link to="/timer"><TimerReset className="mr-2 h-4 w-4" />{data.activeTimer ? "View active timer" : "Start a session"}</Link></Button></div>
        <div className="mt-8 grid grid-cols-3 gap-3 border-t border-primary-foreground/20 pt-5"><div><p className="text-xl font-bold">{data.sessions.filter((s) => new Date(s.endedAt) >= todayStart).length}</p><p className="text-xs text-primary-foreground/70">Sessions today</p></div><div><p className="text-xl font-bold">{completedToday}</p><p className="text-xs text-primary-foreground/70">Tasks done today</p></div><div><p className="text-xl font-bold">{calculateStreak(data, now)}</p><p className="text-xs text-primary-foreground/70">Day streak</p></div></div>
      </div>
      <Panel><PanelTitle title="Momentum" detail="Built from your completed work" /><div className="grid grid-cols-3 gap-3 xl:grid-cols-1"><div className="flex items-center gap-3"><div className="metric-icon"><Flame className="h-5 w-5" /></div><div><p className="font-display text-xl font-extrabold">{calculateStreak(data, now)} days</p><p className="text-xs text-muted-foreground">Current streak</p></div></div><div className="flex items-center gap-3"><div className="metric-icon"><TrendingUp className="h-5 w-5" /></div><div><p className="font-display text-xl font-extrabold">{formatMinutes(week)}</p><p className="text-xs text-muted-foreground">This week</p></div></div><div className="flex items-center gap-3"><div className="metric-icon"><Clock3 className="h-5 w-5" /></div><div><p className="font-display text-xl font-extrabold">{formatMinutes(month)}</p><p className="text-xs text-muted-foreground">This month</p></div></div></div></Panel>
    </div>

    <div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">{[
      { to: "/timer", label: "Study timer", detail: "Track focused work", icon: TimerReset },
      { to: "/planner", label: "Add a task", detail: "Make your next step clear", icon: CheckSquare2 },
      { to: "/materials", label: "Study tools", detail: "Turn notes into structure", icon: BookOpen },
      { to: "/analytics", label: "View progress", detail: "Learn from your patterns", icon: TrendingUp },
    ].map(({ to, label, detail, icon: Icon }) => <Link key={to} to={to} className="quick-action"><Icon className="h-5 w-5 text-primary" /><span><span className="block text-sm font-bold">{label}</span><span className="mt-1 hidden text-xs text-muted-foreground sm:block">{detail}</span></span></Link>)}</div>

    <div className="mt-5 grid gap-5 xl:grid-cols-2">
      <Panel><PanelTitle title="Goal pulse" detail="Daily, weekly and monthly progress" action={<Button variant="ghost" size="sm" asChild><Link to="/goals">Manage <ArrowRight className="ml-1 h-4 w-4" /></Link></Button>} />{!hydrated ? <p className="text-sm text-muted-foreground">Loading your goals…</p> : <div className="space-y-5">{goalSummaries.map(({ period, goal, value }) => goal ? <div key={period}><div className="mb-2 flex justify-between gap-3"><p className="truncate text-sm font-semibold">{goal.title}</p><p className="shrink-0 text-xs text-muted-foreground">{value} / {goal.target} {goal.metric === "minutes" ? "min" : "tasks"}</p></div><ProgressLine value={(value / goal.target) * 100} label={`${period.charAt(0).toUpperCase() + period.slice(1)} goal`} /></div> : <div key={period} className="flex items-center justify-between rounded-xl border border-dashed p-3"><span className="text-sm capitalize text-muted-foreground">No {period} goal yet</span><Link to="/goals" className="text-xs font-bold text-primary">Create one</Link></div>)}</div>}</Panel>
      <Panel><PanelTitle title="Coming up" detail="Your next timetable blocks" action={<Button variant="ghost" size="sm" asChild><Link to="/timetable">Schedule <ArrowRight className="ml-1 h-4 w-4" /></Link></Button>} />{upcoming.length === 0 ? <EmptyState title="Your schedule is clear" description="Add recurring study blocks and they’ll appear here at the right time." action={<Button asChild variant="outline" size="sm"><Link to="/timetable">Add a study block</Link></Button>} icon={<CalendarDays className="h-5 w-5" />} /> : <div>{upcoming.map((block) => <div className="activity-row" key={`${block.id}-${block.date.toISOString()}`}><div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-secondary text-secondary-foreground"><CalendarDays className="h-5 w-5" /></div><div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold">{block.subject}{block.topic ? ` · ${block.topic}` : ""}</p><p className="mt-1 text-xs text-muted-foreground">{block.date.toLocaleDateString("en", { weekday: "short", month: "short", day: "numeric" })} · {block.startTime}–{block.endTime}</p></div></div>)}</div>}</Panel>
    </div>

    <Panel className="mt-5"><PanelTitle title="Recent activity" detail="Your latest saved sessions and completed tasks" action={<Button variant="ghost" size="sm" asChild><Link to="/history">Full history <ArrowRight className="ml-1 h-4 w-4" /></Link></Button>} />{activity.length === 0 ? <EmptyState title="Your progress starts here" description="Finish a study session or complete a task. Your activity timeline will build itself from real work." action={<Button asChild size="sm"><Link to="/timer">Start studying</Link></Button>} icon={<Check className="h-5 w-5" />} /> : <div>{activity.map((item) => <div className="activity-row" key={`${item.kind}-${item.id}`}><div className="metric-icon">{item.kind === "session" ? <Clock3 className="h-4 w-4" /> : <CheckCircle2 className="h-4 w-4" />}</div><div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold">{item.title}</p><p className="truncate text-xs text-muted-foreground">{item.detail}</p></div><time className="shrink-0 text-xs text-muted-foreground">{formatShortDate(item.at)}</time></div>)}</div>}</Panel>
  </>;
}
