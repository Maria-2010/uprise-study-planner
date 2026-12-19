import { useRef, useState, type ChangeEvent } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { BookOpen, Copy, Download, FileText, GitBranch, Plus, RefreshCw, Table2, Trash2, Upload, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { EmptyState, Field, inputClass, PageHeader, Panel, PanelTitle } from "@/components/app-ui";
import { ConfirmDialog } from "@/components/app-ui";
import { useStudyStore } from "@/lib/store";
import type { MindNode, StudyMaterial } from "@/lib/types";
import { nodesToOutline, tableToCsv, textToMindMap, textToTable } from "@/lib/material-tools";
import { copyText, downloadFile, uid } from "@/lib/utils-app";
import { pageMeta } from "@/lib/meta";

export const Route = createFileRoute("/materials")({ head: () => ({ meta: pageMeta("Study Material Tools", "Turn local TXT and CSV notes into editable tables and mind maps with transparent rule-based tools.") }), component: MaterialsPage });

function MaterialsPage() {
  const { data, saveItem, deleteItem } = useStudyStore();
  const inputRef = useRef<HTMLInputElement>(null);
  const [selectedId, setSelectedId] = useState("");
  const [loading, setLoading] = useState(false);
  const [removeOpen, setRemoveOpen] = useState(false);
  const selected = data.materials.find((item) => item.id === selectedId) ?? data.materials[0];
  const update = (changes: Partial<StudyMaterial>) => { if (selected) saveItem("materials", { ...selected, ...changes, updatedAt: new Date().toISOString() }); };

  const upload = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]; event.target.value = "";
    if (!file) return;
    if (!/\.(txt|csv)$/i.test(file.name)) { toast.error("UPRISE supports .txt and .csv files. PDF extraction is not enabled."); return; }
    if (file.size > 2_000_000) { toast.error("Keep study files under 2 MB for fast local processing."); return; }
    setLoading(true);
    try {
      const text = await file.text();
      if (!text.trim()) { toast.error("That file contains no readable text."); return; }
      const material: StudyMaterial = { id: uid(), name: file.name, size: file.size, text, updatedAt: new Date().toISOString(), table: [], nodes: [] };
      saveItem("materials", material); setSelectedId(material.id); toast.success("Text extracted locally. Choose a study tool below.");
    } catch { toast.error("This file could not be read. Try a UTF-8 text or CSV file."); }
    finally { setLoading(false); }
  };
  const createTable = () => { if (!selected) return; update({ table: textToTable(selected.text, selected.name) }); toast.success("Structured table created with local rules"); };
  const createMap = () => { if (!selected) return; update({ nodes: textToMindMap(selected.text) }); toast.success("Editable mind map created from headings and bullets"); };
  const copy = async (content: string, label: string) => { try { await copyText(content); toast.success(`${label} copied`); } catch { toast.error("Clipboard access was blocked. Use Download instead."); } };
  const updateCell = (row: number, column: number, value: string) => { if (!selected) return; update({ table: selected.table.map((cells, r) => r === row ? cells.map((cell, c) => c === column ? value : cell) : cells) }); };
  const addRow = () => { if (!selected) return; update({ table: [...selected.table, Array.from({ length: Math.max(1, selected.table[0]?.length ?? 1) }, () => "")] }); };
  const addColumn = () => { if (!selected) return; update({ table: selected.table.map((row) => [...row, ""]) }); };
  const updateNode = (id: string, text: string) => { if (!selected) return; update({ nodes: selected.nodes.map((node) => node.id === id ? { ...node, text } : node) }); };
  const addNode = (parentId: string | null) => { if (!selected) return; update({ nodes: [...selected.nodes, { id: uid(), text: "New idea", parentId }] }); };
  const removeNode = (node: MindNode) => { if (!selected) return; if (!node.parentId) { toast.error("The central topic cannot be removed. You can rename it."); return; } update({ nodes: selected.nodes.filter((item) => item.id !== node.id).map((item) => item.parentId === node.id ? { ...item, parentId: node.parentId } : item) }); };
  const renderNode = (node: MindNode, depth = 0): React.ReactNode => <div key={node.id} className={depth ? "ml-4 border-l pl-4 sm:ml-8 sm:pl-6" : "max-w-md"}><div className="mind-node"><input aria-label={`Mind map node ${node.text}`} className="min-w-0 flex-1 bg-transparent px-1 text-sm font-semibold outline-hidden" value={node.text} onChange={(e) => updateNode(node.id, e.target.value)} /><Button variant="ghost" size="icon" aria-label={`Add branch to ${node.text}`} onClick={() => addNode(node.id)}><Plus className="h-4 w-4" /></Button>{node.parentId && <Button variant="ghost" size="icon" aria-label={`Remove ${node.text}`} onClick={() => removeNode(node)}><X className="h-4 w-4" /></Button>}</div><div className="mt-2 space-y-2">{selected?.nodes.filter((item) => item.parentId === node.id).map((child) => renderNode(child, depth + 1))}</div></div>;

  return <>
    <PageHeader eyebrow="Local, transparent study tools" title="Turn notes into structure" description="Upload plain text or CSV. UPRISE uses visible rules—not AI—to make editable tables and mind maps. Files never leave your browser." action={<><input ref={inputRef} className="sr-only" type="file" accept=".txt,.csv,text/plain,text/csv" aria-label="Choose study material file" onChange={upload} /><Button className="rounded-xl" disabled={loading} onClick={() => inputRef.current?.click()}><Upload className="mr-2 h-4 w-4" />{loading ? "Reading file…" : selected ? "Replace with new file" : "Upload study material"}</Button></>} />
    {data.materials.length > 0 && <div className="mb-5 flex gap-2 overflow-x-auto pb-1">{data.materials.map((material) => <button key={material.id} onClick={() => setSelectedId(material.id)} className={`flex shrink-0 items-center gap-2 rounded-xl border px-4 py-2 text-sm font-semibold ${selected?.id === material.id ? "border-primary bg-secondary text-secondary-foreground" : "bg-card text-muted-foreground"}`}><FileText className="h-4 w-4" /><span className="max-w-40 truncate">{material.name}</span></button>)}</div>}
    {!selected ? <Panel><EmptyState title="Give your notes a new shape" description="Choose a .txt or .csv file up to 2 MB. You’ll preview its extracted text before creating anything. PDF is intentionally not offered because reliable local extraction is not included." action={<Button onClick={() => inputRef.current?.click()}><Upload className="mr-2 h-4 w-4" />Choose a text or CSV file</Button>} icon={<BookOpen className="h-5 w-5" />} /></Panel> : <>
      <Panel><div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between"><div className="flex min-w-0 items-center gap-3"><div className="metric-icon"><FileText className="h-5 w-5" /></div><div className="min-w-0"><h2 className="truncate font-display font-bold">{selected.name}</h2><p className="mt-1 text-xs text-muted-foreground">{(selected.size / 1024).toFixed(1)} KB · {selected.text.length.toLocaleString()} characters · Local text extraction</p></div></div><Button variant="outline" size="sm" onClick={() => setRemoveOpen(true)}><Trash2 className="mr-2 h-4 w-4" />Remove file</Button></div><details className="mt-5"><summary className="cursor-pointer text-sm font-semibold text-primary">Preview extracted content</summary><pre className="material-preview mt-3">{selected.text.slice(0, 12000)}{selected.text.length > 12000 ? "\n\n… Preview limited to 12,000 characters. Full text is still used by the tools." : ""}</pre></details></Panel>
      <div className="mt-5 grid gap-5 xl:grid-cols-2">
        <Panel><PanelTitle title="Structured table" detail="CSV columns, tab/pipe separators, or headings and bullets" action={<Button variant="outline" size="sm" onClick={createTable}><RefreshCw className="mr-2 h-4 w-4" />{selected.table.length ? "Regenerate" : "Create table"}</Button>} />{selected.table.length === 0 ? <EmptyState title="No table created yet" description="Generate rows from the file’s existing structure. Regenerating replaces current table edits." icon={<Table2 className="h-5 w-5" />} /> : <><div className="max-h-[32rem] overflow-auto rounded-xl border"><table className="w-full border-collapse text-sm"><tbody>{selected.table.map((row, r) => <tr key={r}>{row.map((cell, c) => <td key={c} className="min-w-36 border-b border-r p-1"><input aria-label={`Table row ${r + 1} column ${c + 1}`} className="w-full rounded-md bg-transparent p-2 outline-hidden focus:bg-secondary" value={cell} onChange={(e) => updateCell(r, c, e.target.value)} /></td>)}</tr>)}</tbody></table></div><div className="mt-3 flex flex-wrap gap-2"><Button variant="outline" size="sm" onClick={addRow}><Plus className="mr-1 h-4 w-4" />Add row</Button><Button variant="outline" size="sm" onClick={addColumn}><Plus className="mr-1 h-4 w-4" />Add column</Button><Button variant="ghost" size="sm" onClick={() => copy(selected.table.map((row) => row.join("\t")).join("\n"), "Table")}><Copy className="mr-1 h-4 w-4" />Copy</Button><Button variant="ghost" size="sm" onClick={() => downloadFile(`${selected.name.replace(/\.(txt|csv)$/i, "")}-table.csv`, tableToCsv(selected.table), "text/csv;charset=utf-8")}><Download className="mr-1 h-4 w-4" />Export CSV</Button></div></>}</Panel>
        <Panel><PanelTitle title="Editable mind map" detail="Headings become branches; bullets and lines become ideas" action={<Button variant="outline" size="sm" onClick={createMap}><RefreshCw className="mr-2 h-4 w-4" />{selected.nodes.length ? "Regenerate" : "Create mind map"}</Button>} />{selected.nodes.length === 0 ? <EmptyState title="No mind map created yet" description="Use Markdown headings (#), lines ending in colons, and bullets for the clearest map. Regenerating replaces current map edits." icon={<GitBranch className="h-5 w-5" />} /> : <><div className="mind-canvas">{selected.nodes.filter((node) => !node.parentId).map((node) => renderNode(node))}</div><div className="mt-3 flex flex-wrap gap-2"><Button variant="outline" size="sm" onClick={() => addNode(selected.nodes.find((node) => !node.parentId)?.id ?? null)}><Plus className="mr-1 h-4 w-4" />Add branch</Button><Button variant="ghost" size="sm" onClick={() => copy(nodesToOutline(selected.nodes), "Mind map outline")}><Copy className="mr-1 h-4 w-4" />Copy outline</Button><Button variant="ghost" size="sm" onClick={() => downloadFile(`${selected.name.replace(/\.(txt|csv)$/i, "")}-mind-map.txt`, nodesToOutline(selected.nodes))}><Download className="mr-1 h-4 w-4" />Export outline</Button></div></>}</Panel>
      </div>
    </>}
    <ConfirmDialog open={removeOpen} onOpenChange={setRemoveOpen} title="Remove this study material?" description="The extracted text, table edits, and mind map for this file will be removed. Your original local file is not changed." confirmLabel="Remove" onConfirm={() => { if (selected) { deleteItem("materials", selected.id); setSelectedId(""); toast.success("Study material removed"); } }} />
  </>;
}
