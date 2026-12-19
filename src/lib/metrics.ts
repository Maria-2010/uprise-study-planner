import type { GoalPeriod, StudyGoal, StudySession, StudyTask, TimetableBlock, UpriseData } from "./types";
import { dateFromKey, localDateKey } from "./utils-app";

export function startOfWeek(date: Date): Date {
  const result = new Date(date);
  result.setHours(0, 0, 0, 0);
  result.setDate(result.getDate() - result.getDay());
  return result;
}

export function goalRange(goal: StudyGoal, now = new Date()): { start: Date; end: Date } {
  if (goal.period === "custom") {
    const start = dateFromKey(goal.startDate);
    const end = goal.endDate ? dateFromKey(goal.endDate) : new Date(now);
    end.setHours(23, 59, 59, 999);
    return { start, end };
  }
  const start = new Date(now);
  start.setHours(0, 0, 0, 0);
  const end = new Date(now);
  end.setHours(23, 59, 59, 999);
  if (goal.period === "weekly") {
    const weekStart = startOfWeek(now);
    start.setTime(weekStart.getTime());
    end.setDate(start.getDate() + 6);
  }
  if (goal.period === "monthly") {
    start.setDate(1);
    end.setMonth(start.getMonth() + 1, 0);
  }
  return { start, end };
}

export function goalProgress(goal: StudyGoal, data: Pick<UpriseData, "sessions" | "tasks">, now = new Date()): number {
  const { start, end } = goalRange(goal, now);
  if (goal.metric === "minutes") {
    const seconds = data.sessions
      .filter((session) => {
        const date = new Date(session.endedAt);
        return date >= start && date <= end;
      })
      .reduce((sum, session) => sum + session.durationSeconds, 0);
    return Math.floor(seconds / 60);
  }
  return data.tasks.filter((task) => {
    if (!task.completedAt) return false;
    const date = new Date(task.completedAt);
    return date >= start && date <= end;
  }).length;
}

export function secondsBetween(sessions: StudySession[], start: Date, end: Date): number {
  return sessions
    .filter((session) => {
      const date = new Date(session.endedAt);
      return date >= start && date <= end;
    })
    .reduce((sum, session) => sum + session.durationSeconds, 0);
}

export function todaySeconds(sessions: StudySession[], now = new Date()): number {
  const key = localDateKey(now);
  return sessions
    .filter((session) => localDateKey(session.endedAt) === key)
    .reduce((sum, session) => sum + session.durationSeconds, 0);
}

export function calculateStreak(data: Pick<UpriseData, "sessions" | "tasks">, now = new Date()): number {
  const activeDays = new Set([
    ...data.sessions.map((session) => localDateKey(session.endedAt)),
    ...data.tasks.filter((task) => task.completedAt).map((task) => localDateKey(task.completedAt ?? now)),
  ]);
  const cursor = new Date(now);
  cursor.setHours(12, 0, 0, 0);
  if (!activeDays.has(localDateKey(cursor))) cursor.setDate(cursor.getDate() - 1);
  let streak = 0;
  while (activeDays.has(localDateKey(cursor))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

export function upcomingBlocks(timetable: TimetableBlock[], now = new Date(), limit = 4): Array<TimetableBlock & { date: Date }> {
  const items: Array<TimetableBlock & { date: Date }> = [];
  for (let offset = 0; offset < 8; offset += 1) {
    for (const block of timetable) {
      const [hours = 0, minutes = 0] = block.startTime.split(":").map(Number);
      const date = new Date(now);
      date.setDate(now.getDate() + offset);
      date.setHours(hours, minutes, 0, 0);
      if (date.getDay() === block.day && date > now) items.push({ ...block, date });
    }
  }
  return items.sort((a, b) => a.date.getTime() - b.date.getTime()).slice(0, limit);
}

export function subjectTotals(sessions: StudySession[]): Array<{ subject: string; seconds: number }> {
  const totals = new Map<string, number>();
  for (const session of sessions) totals.set(session.subject, (totals.get(session.subject) ?? 0) + session.durationSeconds);
  return [...totals.entries()].map(([subject, seconds]) => ({ subject, seconds })).sort((a, b) => b.seconds - a.seconds);
}

export function dailyTotals(sessions: StudySession[], days: number, now = new Date()): Array<{ date: string; label: string; seconds: number }> {
  return Array.from({ length: days }, (_, index) => {
    const date = new Date(now);
    date.setDate(now.getDate() - (days - 1 - index));
    const key = localDateKey(date);
    return {
      date: key,
      label: new Intl.DateTimeFormat("en", { weekday: days <= 7 ? "short" : undefined, month: days > 7 ? "short" : undefined, day: "numeric" }).format(date),
      seconds: sessions.filter((session) => localDateKey(session.endedAt) === key).reduce((sum, session) => sum + session.durationSeconds, 0),
    };
  });
}

export function taskIsOverdue(task: StudyTask, now = new Date()): boolean {
  if (task.status === "Done") return false;
  const due = dateFromKey(task.dueDate);
  due.setHours(23, 59, 59, 999);
  return due < now;
}

export function goalIsOverdue(goal: StudyGoal, data: Pick<UpriseData, "sessions" | "tasks">, now = new Date()): boolean {
  if (goal.period !== "custom" || !goal.endDate) return false;
  const end = dateFromKey(goal.endDate);
  end.setHours(23, 59, 59, 999);
  return end < now && goalProgress(goal, data, now) < goal.target;
}

export function recentActivity(data: Pick<UpriseData, "sessions" | "tasks">): Array<{ id: string; title: string; detail: string; at: string; kind: "session" | "task" }> {
  const sessions = data.sessions.map((session) => ({
    id: session.id,
    title: `${session.subject} session`,
    detail: `${Math.round(session.durationSeconds / 60)} min · ${session.topic || session.type}`,
    at: session.endedAt,
    kind: "session" as const,
  }));
  const tasks = data.tasks.filter((task) => task.completedAt).map((task) => ({
    id: task.id,
    title: task.title,
    detail: `${task.subject} · Task completed`,
    at: task.completedAt ?? task.createdAt,
    kind: "task" as const,
  }));
  return [...sessions, ...tasks].sort((a, b) => b.at.localeCompare(a.at)).slice(0, 5);
}

export function periodLabel(period: GoalPeriod): string {
  return period.charAt(0).toUpperCase() + period.slice(1);
}
