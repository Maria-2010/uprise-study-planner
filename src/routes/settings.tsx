import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Bell, Database, Download, ShieldCheck, Trash2, Upload, UserRound } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { ConfirmDialog, Field, inputClass, PageHeader, Panel, PanelTitle } from "@/components/app-ui";
import { useStudyStore } from "@/lib/store";
import { downloadFile } from "@/lib/utils-app";
import { pageMeta } from "@/lib/meta";

export const Route = createFileRoute("/settings")({ head: () => ({ meta: pageMeta("Settings", "Manage your UPRISE profile, theme, honest browser reminders, and local data backups.") }), component: SettingsPage });

function SettingsPage() {
  const { data, updateSettings, importData, clearData } = useStudyStore();
  const [name, setName] = useState(data.settings.displayName);
  const [permission, setPermission] = useState("checking");
  const [pendingImport, setPendingImport] = useState("");
  const [clearOpen, setClearOpen] = useState(false);
  const importRef = useRef<HTMLInputElement>(null);
  useEffect(() => { setPermission("Notification" in window ? Notification.permission : "unsupported"); }, []);
  useEffect(() => { setName(data.settings.displayName); }, [data.settings.displayName]);
  const saveProfile = (event: FormEvent) => { event.preventDefault(); if (!name.trim()) { toast.error("Display name cannot be empty."); return; } updateSettings({ displayName: name.trim().slice(0, 50) }); toast.success("Profile settings saved"); };
  const enableBrowser = async (enabled: boolean) => {
    if (!enabled) { updateSettings({ browserNotifications: false }); toast.info("Browser notifications turned off"); return; }
    if (!("Notification" in window)) { setPermission("unsupported"); toast.error("This browser does not support notifications. In-app reminders still work."); return; }
    try {
      const result = await Notification.requestPermission(); setPermission(result);
      if (result === "granted") { updateSettings({ browserNotifications: true, remindersEnabled: true }); toast.success("Browser notifications enabled for due and overdue reminders while UPRISE is open"); }
      else { updateSettings({ browserNotifications: false }); toast.info(result === "denied" ? "Permission denied. Allow notifications in your browser settings to use this optional feature." : "Permission was not granted. In-app reminders remain available."); }
    } catch { updateSettings({ browserNotifications: false }); toast.error("Notification permission could not be requested here. In-app reminders still work."); }
  };
  const exportBackup = () => { downloadFile(`uprise-backup-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify({ ...data, activeTimer: null }, null, 2), "application/json"); toast.success("Backup downloaded. Active timer progress is not included."); };
  const readImport = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]; event.target.value = ""; if (!file) return;
    if (file.size > 10_000_000) { toast.error("Backup files must be under 10 MB."); return; }
    try { setPendingImport(await file.text()); } catch { toast.error("The backup file could not be read."); }
  };
  const confirmImport = () => { const result = importData(pendingImport); if (result.ok) { toast.success(result.message); setPendingImport(""); } else toast.error(result.message); };
  return <>
    <PageHeader eyebrow="Your data, your choices" title="Settings" description="Personalise UPRISE and keep control of the information stored in this browser." />
    <div className="grid gap-5 xl:grid-cols-2">
      <Panel><PanelTitle title="Profile & appearance" detail="No account or sign-in required" /><form onSubmit={saveProfile} className="grid gap-5"><Field label="Display name"><div className="relative"><UserRound className="absolute left-3 top-3.5 h-4 w-4 text-muted-foreground" /><input className={`${inputClass} pl-9`} value={name} maxLength={50} onChange={(e) => setName(e.target.value)} /></div></Field><Field label="Theme"><Select value={data.settings.theme} onValueChange={(value) => updateSettings({ theme: value as "light" | "dark" | "system" })}><SelectTrigger className="h-11 rounded-xl" aria-label="Theme"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="light">Light</SelectItem><SelectItem value="dark">Dark</SelectItem><SelectItem value="system">Match device</SelectItem></SelectContent></Select></Field><Button type="submit" className="w-fit">Save display name</Button></form></Panel>
      <Panel><PanelTitle title="Reminders" detail="In-app reminders work without special permission" /><div className="space-y-3"><div className="toggle-row"><div><p className="text-sm font-semibold">In-app reminders</p><p className="mt-1 text-xs leading-5 text-muted-foreground">Show overdue tasks, goals, and upcoming blocks in the bell menu.</p></div><Switch aria-label="In-app reminders" checked={data.settings.remindersEnabled} onCheckedChange={(checked) => updateSettings({ remindersEnabled: checked })} /></div><div className="toggle-row"><div><p className="text-sm font-semibold">Browser notifications</p><p className="mt-1 text-xs leading-5 text-muted-foreground">Optional. Sent only for overdue items while UPRISE is open; no background push.</p></div><Switch aria-label="Browser notifications" checked={data.settings.browserNotifications && permission === "granted"} onCheckedChange={enableBrowser} disabled={permission === "unsupported"} /></div><div className="flex items-center gap-2 rounded-xl bg-muted p-3 text-xs text-muted-foreground"><Bell className="h-4 w-4 shrink-0" /><span>Permission: <strong className="capitalize text-foreground">{permission}</strong>. {permission === "denied" ? "Change this in your browser’s site settings." : "UPRISE never claims a notification was sent without permission."}</span></div><Field label="Upcoming-block reminder window"><Select value={`${data.settings.reminderMinutes}`} onValueChange={(value) => updateSettings({ reminderMinutes: Number(value) })}><SelectTrigger className="h-11 rounded-xl"><SelectValue /></SelectTrigger><SelectContent>{[10, 15, 30, 60].map((value) => <SelectItem key={value} value={`${value}`}>{value} minutes before</SelectItem>)}</SelectContent></Select></Field></div></Panel>
      <Panel><PanelTitle title="Backup & restore" detail="Portable JSON containing all your UPRISE data" /><div className="grid gap-3 sm:grid-cols-2"><Button variant="outline" className="h-auto min-h-20 justify-start rounded-2xl px-4" onClick={exportBackup}><Download className="mr-3 h-5 w-5 shrink-0 text-primary" /><span className="text-left"><span className="block font-semibold">Export backup</span><span className="mt-1 block text-xs font-normal text-muted-foreground">Download tasks, sessions, goals and tools</span></span></Button><Button variant="outline" className="h-auto min-h-20 justify-start rounded-2xl px-4" onClick={() => importRef.current?.click()}><Upload className="mr-3 h-5 w-5 shrink-0 text-primary" /><span className="text-left"><span className="block font-semibold">Import backup</span><span className="mt-1 block text-xs font-normal text-muted-foreground">Review before replacing local data</span></span></Button></div><input ref={importRef} className="sr-only" type="file" accept=".json,application/json" aria-label="Choose UPRISE backup file" onChange={readImport} /><div className="mt-5 flex items-start gap-3 rounded-2xl bg-secondary p-4 text-xs leading-5 text-secondary-foreground"><ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" /><p>Backups are created and restored entirely on your device. Importing replaces current tasks, sessions, goals, timetable, materials and settings. Active timers are never imported.</p></div></Panel>
      <Panel><PanelTitle title="Local storage" detail="No cloud copy is kept by UPRISE" /><div className="grid grid-cols-2 gap-3">{[[data.tasks.length, "Tasks"], [data.sessions.length, "Sessions"], [data.goals.length, "Goals"], [data.materials.length, "Materials"]].map(([value, label]) => <div key={label} className="rounded-xl bg-muted p-4"><p className="font-display text-2xl font-bold">{value}</p><p className="text-xs text-muted-foreground">{label}</p></div>)}</div><div className="mt-5 rounded-2xl border border-destructive/30 p-4"><p className="text-sm font-semibold">Clear all local data</p><p className="mt-1 text-xs leading-5 text-muted-foreground">Export a backup first if you may need this information later.</p><Button variant="destructive" size="sm" className="mt-3" onClick={() => setClearOpen(true)}><Trash2 className="mr-2 h-4 w-4" />Clear UPRISE data</Button></div></Panel>
    </div>
    <Dialog open={!!pendingImport} onOpenChange={(open) => { if (!open) setPendingImport(""); }}><DialogContent className="rounded-3xl"><DialogHeader><DialogTitle>Replace current data with this backup?</DialogTitle><DialogDescription>This cannot be undone unless you exported your current data first. Invalid backups will be rejected without changing anything.</DialogDescription></DialogHeader><DialogFooter className="gap-2"><Button variant="outline" onClick={() => setPendingImport("")}>Cancel</Button><Button onClick={confirmImport}><Database className="mr-2 h-4 w-4" />Validate & restore</Button></DialogFooter></DialogContent></Dialog>
    <ConfirmDialog open={clearOpen} onOpenChange={setClearOpen} title="Permanently clear all UPRISE data?" description="Tasks, sessions, goals, timetable blocks, materials, and settings will be erased from this browser. This cannot be undone." confirmLabel="Clear everything" onConfirm={() => { clearData(); toast.success("All local UPRISE data cleared"); }} />
  </>;
}
