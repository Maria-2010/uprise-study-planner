import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { EMPTY_DATA, type ActiveTimer, type StudyGoal, type StudyMaterial, type StudySession, type StudyTask, type TimetableBlock, type UpriseData, type UserSettings } from "./types";
import { goalIsOverdue, taskIsOverdue, upcomingBlocks } from "./metrics";
import { uid } from "./utils-app";

const STORAGE_KEY = "uprise-data-v1";

type Collection = "tasks" | "sessions" | "goals" | "timetable" | "materials";
type ItemMap = { tasks: StudyTask; sessions: StudySession; goals: StudyGoal; timetable: TimetableBlock; materials: StudyMaterial };

interface StoreValue {
  data: UpriseData;
  hydrated: boolean;
  saveItem: <K extends Collection>(collection: K, item: ItemMap[K]) => void;
  deleteItem: (collection: Collection, id: string) => void;
  updateSettings: (settings: Partial<UserSettings>) => void;
  setActiveTimer: (timer: ActiveTimer | null) => void;
  finishTimer: () => StudySession | null;
  importData: (raw: string) => { ok: boolean; message: string };
  clearData: () => void;
}

const StoreContext = createContext<StoreValue | null>(null);

function isData(value: unknown): value is UpriseData {
  if (!value || typeof value !== "object") return false;
  const candidate = value as Partial<UpriseData>;
  return candidate.version === 1 && Array.isArray(candidate.tasks) && Array.isArray(candidate.sessions) && Array.isArray(candidate.goals) && Array.isArray(candidate.timetable) && Array.isArray(candidate.materials) && !!candidate.settings && typeof candidate.settings.displayName === "string";
}

export function StudyStoreProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<UpriseData>(EMPTY_DATA);
  const [hydrated, setHydrated] = useState(false);
  const finishLock = useRef(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed: unknown = JSON.parse(raw);
        if (isData(parsed)) setData({ ...EMPTY_DATA, ...parsed, settings: { ...EMPTY_DATA.settings, ...parsed.settings } });
      }
    } catch {
      localStorage.removeItem(STORAGE_KEY);
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (hydrated) localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    document.documentElement.classList.toggle("dark", data.settings.theme === "dark" || (data.settings.theme === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches));
  }, [data, hydrated]);

  useEffect(() => {
    if (!hydrated || !data.settings.remindersEnabled || !data.settings.browserNotifications || !("Notification" in window) || Notification.permission !== "granted") return;
    const sentKey = "uprise-notifications-sent";
    const sendReminders = () => {
      let sent: string[] = [];
      try { sent = JSON.parse(localStorage.getItem(sentKey) ?? "[]") as string[]; } catch { sent = []; }
      const now = new Date();
      const candidates = [
        ...data.tasks.filter((task) => taskIsOverdue(task, now)).map((task) => ({ key: `task-${task.id}-${task.dueDate}`, title: "Task overdue", body: task.title })),
        ...data.goals.filter((goal) => goalIsOverdue(goal, data, now)).map((goal) => ({ key: `goal-${goal.id}-${goal.endDate ?? ""}`, title: "Goal needs attention", body: goal.title })),
        ...upcomingBlocks(data.timetable, now, 10).filter((block) => block.date.getTime() - now.getTime() <= data.settings.reminderMinutes * 60_000).map((block) => ({ key: `block-${block.id}-${block.date.toISOString()}`, title: `Upcoming: ${block.subject}`, body: `${block.startTime} · ${block.topic || "Scheduled study"}` })),
      ];
      for (const reminder of candidates) {
        if (sent.includes(reminder.key)) continue;
        new Notification(reminder.title, { body: reminder.body, tag: reminder.key });
        sent.push(reminder.key);
      }
      localStorage.setItem(sentKey, JSON.stringify(sent.slice(-100)));
    };
    sendReminders();
    const interval = window.setInterval(sendReminders, 60_000);
    return () => window.clearInterval(interval);
  }, [data, hydrated]);

  const saveItem = useCallback(<K extends Collection>(collection: K, item: ItemMap[K]) => {
    setData((current) => {
      const list = current[collection] as unknown as Array<ItemMap[K] & { id: string }>;
      const exists = list.some((entry) => entry.id === item.id);
      return { ...current, [collection]: exists ? list.map((entry) => entry.id === item.id ? item : entry) : [item, ...list] };
    });
  }, []);

  const deleteItem = useCallback((collection: Collection, id: string) => {
    setData((current) => ({ ...current, [collection]: current[collection].filter((item: { id: string }) => item.id !== id) }));
  }, []);

  const updateSettings = useCallback((settings: Partial<UserSettings>) => {
    setData((current) => ({ ...current, settings: { ...current.settings, ...settings } }));
  }, []);

  const setActiveTimer = useCallback((timer: ActiveTimer | null) => {
    setData((current) => ({ ...current, activeTimer: timer }));
  }, []);

  const finishTimer = useCallback(() => {
    if (finishLock.current || !data.activeTimer) return null;
    finishLock.current = true;
    const timer = data.activeTimer;
    const now = Date.now();
    const durationSeconds = Math.max(1, Math.floor(timer.accumulatedSeconds + (timer.lastResumedAt ? (now - timer.lastResumedAt) / 1000 : 0)));
    const session: StudySession = {
      id: uid(), subject: timer.subject, topic: timer.topic, type: timer.type,
      startedAt: timer.startedAt, endedAt: new Date(now).toISOString(), durationSeconds, source: "timer",
    };
    setData((current) => current.activeTimer ? { ...current, activeTimer: null, sessions: [session, ...current.sessions.filter((entry) => entry.id !== session.id)] } : current);
    window.setTimeout(() => { finishLock.current = false; }, 500);
    return session;
  }, [data.activeTimer]);

  const importData = useCallback((raw: string) => {
    try {
      const parsed: unknown = JSON.parse(raw);
      if (!isData(parsed)) return { ok: false, message: "This is not a valid UPRISE backup. Your current data was not changed." };
      setData({ ...EMPTY_DATA, ...parsed, activeTimer: null, settings: { ...EMPTY_DATA.settings, ...parsed.settings } });
      return { ok: true, message: "Backup restored successfully. Active timers were not imported." };
    } catch {
      return { ok: false, message: "The file could not be read as JSON. Your current data was not changed." };
    }
  }, []);

  const clearData = useCallback(() => {
    localStorage.removeItem("uprise-notifications-sent");
    setData({ ...EMPTY_DATA, settings: { ...EMPTY_DATA.settings } });
  }, []);

  const value = useMemo(() => ({ data, hydrated, saveItem, deleteItem, updateSettings, setActiveTimer, finishTimer, importData, clearData }), [data, hydrated, saveItem, deleteItem, updateSettings, setActiveTimer, finishTimer, importData, clearData]);
  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStudyStore(): StoreValue {
  const value = useContext(StoreContext);
  if (!value) throw new Error("useStudyStore must be used inside StudyStoreProvider");
  return value;
}

export function useNow(intervalMs = 1000): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const interval = window.setInterval(() => setNow(Date.now()), intervalMs);
    return () => window.clearInterval(interval);
  }, [intervalMs]);
  return now;
}
