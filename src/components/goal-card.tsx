import { Pencil, Trash2 } from "lucide-react";
import type { StudyGoal } from "@/lib/types";
import { goalIsOverdue, goalProgress, periodLabel } from "@/lib/metrics";
import { useStudyStore } from "@/lib/store";
import { Button } from "@/components/ui/button";
import { ProgressLine } from "./app-ui";

export function GoalCard({ goal, onEdit, onDelete }: { goal: StudyGoal; onEdit: () => void; onDelete: () => void }) {
  const { data } = useStudyStore();
  const value = goalProgress(goal, data);
  const overdue = goalIsOverdue(goal, data);
  const unit = goal.metric === "minutes" ? "min" : "tasks";
  return <article className="goal-card">
    <div className="flex items-start justify-between gap-3"><div><span className="soft-badge">{periodLabel(goal.period)}</span><h3 className="mt-3 font-display font-bold">{goal.title}</h3></div><div className="flex"><Button variant="ghost" size="icon" aria-label={`Edit ${goal.title}`} onClick={onEdit}><Pencil className="h-4 w-4" /></Button><Button variant="ghost" size="icon" aria-label={`Delete ${goal.title}`} onClick={onDelete}><Trash2 className="h-4 w-4" /></Button></div></div>
    <div className="my-5 flex items-end gap-2"><span className="font-display text-3xl font-extrabold tracking-tight">{value}</span><span className="pb-1 text-sm text-muted-foreground">/ {goal.target} {unit}</span></div>
    <ProgressLine value={(value / goal.target) * 100} label={value >= goal.target ? "Goal achieved" : overdue ? "Overdue — adjust or keep going" : "Current progress"} />
    {goal.period === "custom" && <p className="mt-3 text-xs text-muted-foreground">{goal.startDate}{goal.endDate ? ` → ${goal.endDate}` : " → ongoing"}</p>}
  </article>;
}
