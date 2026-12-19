import { useState, type ReactNode } from "react";
import { BarChart3, Bell, BookOpen, CalendarDays, CheckSquare2, Clock3, Focus, History, LayoutDashboard, Menu, Settings, Target, TimerReset } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { BrandMark } from "./app-ui";
import { useStudyStore } from "@/lib/store";
import { goalIsOverdue, taskIsOverdue, upcomingBlocks } from "@/lib/metrics";

const primaryNav = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard },
  { to: "/planner", label: "Planner", icon: CheckSquare2 },
  { to: "/timer", label: "Study timer", icon: TimerReset },
  { to: "/focus", label: "Focus mode", icon: Focus },
  { to: "/goals", label: "Goals", icon: Target },
  { to: "/timetable", label: "Timetable", icon: CalendarDays },
  { to: "/history", label: "History", icon: History },
  { to: "/analytics", label: "Analytics", icon: BarChart3 },
  { to: "/materials", label: "Study tools", icon: BookOpen },
  { to: "/settings", label: "Settings", icon: Settings },
] as const;
const mobileNav = primaryNav.slice(0, 4);

function NotificationMenu() {
  const { data } = useStudyStore();
  const overdueTasks = data.tasks.filter((task) => taskIsOverdue(task));
  const overdueGoals = data.goals.filter((goal) => goalIsOverdue(goal, data));
  const upcoming = upcomingBlocks(data.timetable, new Date(), 2);
  const count = data.settings.remindersEnabled ? overdueTasks.length + overdueGoals.length + upcoming.length : 0;
  return <DropdownMenu><DropdownMenuTrigger asChild><Button variant="outline" size="icon" className="relative rounded-xl" aria-label={`Reminders, ${count} items`}><Bell className="h-4 w-4" />{count > 0 && <span className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-primary px-1 text-[10px] font-bold text-primary-foreground">{count}</span>}</Button></DropdownMenuTrigger><DropdownMenuContent align="end" className="w-80 rounded-2xl p-2"><DropdownMenuLabel>Your reminders</DropdownMenuLabel><DropdownMenuSeparator />{!data.settings.remindersEnabled && <p className="p-3 text-sm text-muted-foreground">In-app reminders are turned off in Settings.</p>}{data.settings.remindersEnabled && count === 0 && <p className="p-3 text-sm text-muted-foreground">You’re all caught up. Nothing needs attention.</p>}{data.settings.remindersEnabled && overdueTasks.map((task) => <DropdownMenuItem key={task.id} asChild><Link to="/planner" className="block cursor-pointer"><span className="block font-semibold">Overdue: {task.title}</span><span className="text-xs text-muted-foreground">Due {task.dueDate}</span></Link></DropdownMenuItem>)}{data.settings.remindersEnabled && overdueGoals.map((goal) => <DropdownMenuItem key={goal.id} asChild><Link to="/goals" className="cursor-pointer">Goal overdue: {goal.title}</Link></DropdownMenuItem>)}{data.settings.remindersEnabled && upcoming.map((block) => <DropdownMenuItem key={`${block.id}-${block.date.toISOString()}`} asChild><Link to="/timetable" className="block cursor-pointer"><span className="block font-semibold">Up next: {block.subject}</span><span className="text-xs text-muted-foreground">{block.startTime} · {block.topic || "Scheduled study"}</span></Link></DropdownMenuItem>)}</DropdownMenuContent></DropdownMenu>;
}

export function AppLayout({ children }: { children: ReactNode }) {
  const { data } = useStudyStore();
  const [moreOpen, setMoreOpen] = useState(false);
  return <div className="app-shell">
    <aside className="desktop-sidebar"><Link to="/" aria-label="UPRISE dashboard"><BrandMark /></Link><nav className="sidebar-nav" aria-label="Main navigation">{primaryNav.map(({ to, label, icon: Icon }) => <Link key={to} to={to} activeOptions={{ exact: to === "/" }} activeProps={{ className: "nav-link nav-link-active" }} inactiveProps={{ className: "nav-link" }}><Icon className="h-4 w-4" />{label}</Link>)}</nav><div className="rounded-2xl bg-secondary p-4"><p className="text-xs font-bold uppercase tracking-wider text-secondary-foreground">Local & private</p><p className="mt-2 text-xs leading-5 text-muted-foreground">Your study data stays in this browser. Export a backup regularly.</p></div></aside>
    <header className="mobile-header"><Link to="/" aria-label="UPRISE dashboard"><BrandMark /></Link><NotificationMenu /></header>
    <main className="main-content"><div className="content-wrap"><div className="desktop-topbar"><div><p className="text-sm font-semibold">Keep rising{data.settings.displayName !== "Student" ? `, ${data.settings.displayName}` : ""}.</p><p className="mt-1 text-xs text-muted-foreground">{new Intl.DateTimeFormat("en", { weekday: "long", month: "long", day: "numeric" }).format(new Date())}</p></div><div className="flex items-center gap-2"><NotificationMenu /><Button asChild className="rounded-xl"><Link to="/timer"><Clock3 className="mr-2 h-4 w-4" />Start studying</Link></Button></div></div>{children}</div></main>
    <nav className="mobile-bottom" aria-label="Mobile navigation">{mobileNav.map(({ to, label, icon: Icon }) => <Link key={to} to={to} activeOptions={{ exact: to === "/" }} activeProps={{ className: "mobile-nav-link mobile-nav-active" }} inactiveProps={{ className: "mobile-nav-link" }}><Icon className="h-5 w-5" /><span>{label === "Study timer" ? "Timer" : label === "Focus mode" ? "Focus" : label}</span></Link>)}<Sheet open={moreOpen} onOpenChange={setMoreOpen}><SheetTrigger asChild><button className="mobile-nav-link"><Menu className="h-5 w-5" /><span>More</span></button></SheetTrigger><SheetContent side="bottom" className="rounded-t-3xl"><SheetHeader><SheetTitle>More from UPRISE</SheetTitle><SheetDescription>Everything you need to organise your progress.</SheetDescription></SheetHeader><div className="grid grid-cols-2 gap-2 p-4 pb-8">{primaryNav.slice(4).map(({ to, label, icon: Icon }) => <Link key={to} to={to} onClick={() => setMoreOpen(false)} className="flex items-center gap-3 rounded-xl border p-4 text-sm font-semibold"><Icon className="h-5 w-5 text-primary" />{label}</Link>)}</div></SheetContent></Sheet></nav>
  </div>;
}
