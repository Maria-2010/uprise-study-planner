import type { ReactNode } from "react";
import { ArrowUpRight, Inbox, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";

export function BrandMark({ compact = false }: { compact?: boolean }) {
  return <div className="flex items-center gap-3">
    <div className="brand-mark" aria-hidden="true"><ArrowUpRight className="h-5 w-5" strokeWidth={2.6} /></div>
    {!compact && <div><div className="font-display text-lg font-extrabold tracking-[0.18em]">UPRISE</div><div className="text-[8px] font-bold tracking-[0.2em] text-muted-foreground">RISE BEYOND YESTERDAY</div></div>}
  </div>;
}

export function PageHeader({ eyebrow, title, description, action }: { eyebrow: string; title: string; description: string; action?: ReactNode }) {
  return <header className="page-header">
    <div className="min-w-0"><p className="eyebrow">{eyebrow}</p><h1 className="page-title">{title}</h1><p className="page-description">{description}</p></div>
    {action && <div className="shrink-0">{action}</div>}
  </header>;
}

export function Panel({ children, className }: { children: ReactNode; className?: string }) {
  return <section className={cn("panel", className)}>{children}</section>;
}

export function PanelTitle({ title, detail, action }: { title: string; detail?: string; action?: ReactNode }) {
  return <div className="mb-5 flex items-start justify-between gap-3"><div><h2 className="font-display text-base font-bold tracking-tight">{title}</h2>{detail && <p className="mt-1 text-sm text-muted-foreground">{detail}</p>}</div>{action}</div>;
}

export function EmptyState({ title, description, action, icon }: { title: string; description: string; action?: ReactNode; icon?: ReactNode }) {
  return <div className="empty-state"><div className="empty-icon">{icon ?? <Inbox className="h-5 w-5" />}</div><h3 className="mt-4 font-display font-bold">{title}</h3><p className="mx-auto mt-1 max-w-sm text-sm leading-6 text-muted-foreground">{description}</p>{action && <div className="mt-4">{action}</div>}</div>;
}

export function ProgressLine({ value, label }: { value: number; label?: string }) {
  const safe = Math.max(0, Math.min(100, value));
  return <div><div className="mb-2 flex items-center justify-between text-xs"><span className="text-muted-foreground">{label ?? "Progress"}</span><span className="font-bold">{Math.round(value)}%</span></div><Progress value={safe} className="h-2 bg-secondary" /></div>;
}

export function ConfirmDialog({ open, onOpenChange, title, description, onConfirm, confirmLabel = "Delete" }: { open: boolean; onOpenChange: (open: boolean) => void; title: string; description: string; onConfirm: () => void; confirmLabel?: string }) {
  return <Dialog open={open} onOpenChange={onOpenChange}><DialogContent className="max-w-md rounded-3xl"><DialogHeader><DialogTitle>{title}</DialogTitle><DialogDescription>{description}</DialogDescription></DialogHeader><DialogFooter className="gap-2"><Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button><Button variant="destructive" onClick={() => { onConfirm(); onOpenChange(false); }}><Trash2 className="mr-2 h-4 w-4" />{confirmLabel}</Button></DialogFooter></DialogContent></Dialog>;
}

export function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return <label className="grid gap-2 text-sm font-semibold"><span>{label}</span>{children}{hint && <span className="text-xs font-normal text-muted-foreground">{hint}</span>}</label>;
}

export const inputClass = "flex h-11 w-full rounded-xl border border-input bg-background px-3 text-sm outline-hidden transition focus:ring-2 focus:ring-ring disabled:opacity-50";
