import { describe, expect, it } from "vitest";
import { calculateStreak, dailyTotals, goalProgress, todaySeconds, upcomingBlocks } from "@/lib/metrics";
import type { StudyGoal, StudySession, StudyTask, TimetableBlock } from "@/lib/types";

const now = new Date(2026, 11, 19, 12, 0, 0);
const session = (endedAt: string, seconds: number): StudySession => ({ id: endedAt, subject: "Physics", topic: "Waves", type: "Focus", startedAt: endedAt, endedAt, durationSeconds: seconds, source: "timer" });
const task = (completedAt?: string): StudyTask => ({ id: completedAt ?? "open", title: "Revise", subject: "Physics", topic: "Waves", dueDate: "2026-12-19", priority: "High", estimatedMinutes: 30, status: completedAt ? "Done" : "Todo", createdAt: "2026-12-18T10:00:00", ...(completedAt ? { completedAt } : {}) });

describe("derived study metrics", () => {
  it("uses actual session durations for today's total", () => {
    expect(todaySeconds([session("2026-12-19T09:00:00", 1500), session("2026-12-18T09:00:00", 3600)], now)).toBe(1500);
  });

  it("tracks a daily minute goal from sessions in that day", () => {
    const goal: StudyGoal = { id: "g", title: "One hour", period: "daily", metric: "minutes", target: 60, startDate: "2026-12-19", createdAt: "2026-12-01" };
    expect(goalProgress(goal, { sessions: [session("2026-12-19T09:00:00", 1800), session("2026-12-18T09:00:00", 3600)], tasks: [] }, now)).toBe(30);
  });

  it("tracks a task goal only from completed tasks in range", () => {
    const goal: StudyGoal = { id: "g", title: "Two tasks", period: "weekly", metric: "tasks", target: 2, startDate: "2026-12-13", createdAt: "2026-12-01" };
    expect(goalProgress(goal, { sessions: [], tasks: [task("2026-12-19T09:00:00"), task(), task("2026-12-01T09:00:00")] }, now)).toBe(1);
  });

  it("counts consecutive active days and allows today to be pending", () => {
    expect(calculateStreak({ sessions: [session("2026-12-18T09:00:00", 60), session("2026-12-17T09:00:00", 60), session("2026-12-15T09:00:00", 60)], tasks: [] }, now)).toBe(2);
  });

  it("returns zero-filled days rather than fabricated chart values", () => {
    const result = dailyTotals([session("2026-12-19T09:00:00", 600)], 7, now);
    expect(result).toHaveLength(7);
    expect(result.filter((day) => day.seconds > 0)).toHaveLength(1);
  });

  it("finds future recurring timetable blocks in chronological order", () => {
    const blocks: TimetableBlock[] = [{ id: "b", day: 6, startTime: "14:00", endTime: "15:00", subject: "Physics", topic: "" }];
    expect(upcomingBlocks(blocks, now)[0]?.startTime).toBe("14:00");
    expect(upcomingBlocks(blocks, new Date(2026, 11, 19, 15, 0), 1)[0]?.date.getDate()).toBe(26);
  });
});
