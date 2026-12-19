import { createFileRoute } from "@tanstack/react-router";
import { TimerControls } from "@/components/timer-controls";
import { useStudyStore } from "@/lib/store";
import { pageMeta } from "@/lib/meta";

export const Route = createFileRoute("/focus")({ head: () => ({ meta: pageMeta("Focus Mode", "A distraction-minimal study timer that saves real completed sessions.") }), component: FocusPage });

function FocusPage() {
  const { data } = useStudyStore();
  return <div className="focus-shell"><p className="eyebrow">Nothing else needs your attention</p><h1 className="font-display text-3xl font-extrabold tracking-tight sm:text-4xl">{data.activeTimer ? "Stay with this moment." : "Make space for deep work."}</h1><p className="mt-3 max-w-md text-sm leading-6 text-muted-foreground">No feeds, no noise. Just one honest timer and the work in front of you.</p><TimerControls focusMode /><p className="mt-3 text-xs text-muted-foreground">Finished sessions appear in History and Dashboard automatically.</p></div>;
}
