export type Priority = "Low" | "Medium" | "High";
export type TaskStatus = "Todo" | "In progress" | "Done";
export type SessionType = "Focus" | "Revision" | "Practice" | "Reading" | "Manual";
export type GoalPeriod = "daily" | "weekly" | "monthly" | "custom";
export type GoalMetric = "minutes" | "tasks";

export interface StudyTask {
  id: string;
  title: string;
  subject: string;
  topic: string;
  dueDate: string;
  priority: Priority;
  estimatedMinutes: number;
  status: TaskStatus;
  createdAt: string;
  completedAt?: string;
}

export interface StudySession {
  id: string;
  subject: string;
  topic: string;
  type: SessionType;
  startedAt: string;
  endedAt: string;
  durationSeconds: number;
  source: "timer" | "manual";
}

export interface StudyGoal {
  id: string;
  title: string;
  period: GoalPeriod;
  metric: GoalMetric;
  target: number;
  startDate: string;
  endDate?: string;
  createdAt: string;
}

export interface TimetableBlock {
  id: string;
  day: number;
  startTime: string;
  endTime: string;
  subject: string;
  topic: string;
}

export interface MindNode {
  id: string;
  text: string;
  parentId: string | null;
}

export interface StudyMaterial {
  id: string;
  name: string;
  size: number;
  text: string;
  updatedAt: string;
  table: string[][];
  nodes: MindNode[];
}

export interface ActiveTimer {
  subject: string;
  topic: string;
  type: Exclude<SessionType, "Manual">;
  startedAt: string;
  accumulatedSeconds: number;
  lastResumedAt: number | null;
  focusMode: boolean;
}

export interface UserSettings {
  displayName: string;
  theme: "light" | "dark" | "system";
  remindersEnabled: boolean;
  browserNotifications: boolean;
  reminderMinutes: number;
}

export interface UpriseData {
  version: 1;
  tasks: StudyTask[];
  sessions: StudySession[];
  goals: StudyGoal[];
  timetable: TimetableBlock[];
  materials: StudyMaterial[];
  activeTimer: ActiveTimer | null;
  settings: UserSettings;
}

export const EMPTY_DATA: UpriseData = {
  version: 1,
  tasks: [],
  sessions: [],
  goals: [],
  timetable: [],
  materials: [],
  activeTimer: null,
  settings: {
    displayName: "Student",
    theme: "light",
    remindersEnabled: true,
    browserNotifications: false,
    reminderMinutes: 30,
  },
};

export const SUBJECTS = ["Mathematics", "Physics", "Chemistry", "Biology", "Computer Science", "History", "Literature", "Other"];
export const SESSION_TYPES: Array<Exclude<SessionType, "Manual">> = ["Focus", "Revision", "Practice", "Reading"];
export const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
