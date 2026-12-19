import type { MindNode } from "./types";
import { uid } from "./utils-app";

export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  for (let index = 0; index < text.length; index += 1) {
    const char = text[index];
    if (char === '"') {
      if (quoted && text[index + 1] === '"') {
        cell += '"';
        index += 1;
      } else quoted = !quoted;
    } else if (char === "," && !quoted) {
      row.push(cell.trim());
      cell = "";
    } else if ((char === "\n" || char === "\r") && !quoted) {
      if (char === "\r" && text[index + 1] === "\n") index += 1;
      row.push(cell.trim());
      if (row.some((value) => value.length > 0)) rows.push(row);
      row = [];
      cell = "";
    } else cell += char;
  }
  row.push(cell.trim());
  if (row.some((value) => value.length > 0)) rows.push(row);
  return rows;
}

export function textToTable(text: string, fileName: string): string[][] {
  if (fileName.toLowerCase().endsWith(".csv")) return parseCsv(text);
  const lines = text.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  if (lines.some((line) => line.includes("\t") || line.includes("|"))) {
    return lines.map((line) => line.split(line.includes("\t") ? "\t" : "|").map((cell) => cell.trim()).filter(Boolean));
  }
  const rows: string[][] = [["Section", "Detail"]];
  let section = "Notes";
  for (const line of lines) {
    const bullet = line.match(/^(?:[-*•]|\d+[.)])\s+(.+)/);
    const heading = line.match(/^#{1,6}\s+(.+)/) || (!bullet && line.endsWith(":") ? [, line] : null);
    if (heading?.[1]) {
      section = heading[1].replace(/:$/, "");
      rows.push([section, ""]);
    } else if (bullet?.[1]) rows.push([section, bullet[1]]);
    else rows.push([section, line]);
  }
  return rows.length > 1 ? rows : [["Section", "Detail"], ["Notes", "No text found"]];
}

export function textToMindMap(text: string): MindNode[] {
  const root: MindNode = { id: uid(), text: "Study map", parentId: null };
  const nodes: MindNode[] = [root];
  let parent = root;
  for (const raw of text.split(/\r?\n/).slice(0, 100)) {
    const line = raw.trim();
    if (!line) continue;
    const heading = line.match(/^#{1,6}\s+(.+)/) || (!/^(?:[-*•]|\d+[.)])/.test(line) && line.endsWith(":") ? [, line] : null);
    const content = line.replace(/^(?:#{1,6}|[-*•]|\d+[.)])\s*/, "").replace(/:$/, "");
    if (!content) continue;
    if (heading) {
      parent = { id: uid(), text: content, parentId: root.id };
      nodes.push(parent);
    } else nodes.push({ id: uid(), text: content, parentId: parent.id });
  }
  if (nodes.length === 1) nodes.push({ id: uid(), text: "Add your first idea", parentId: root.id });
  return nodes;
}

export function nodesToOutline(nodes: MindNode[]): string {
  const lines: string[] = [];
  const walk = (parentId: string | null, depth: number) => {
    for (const node of nodes.filter((item) => item.parentId === parentId)) {
      lines.push(`${"  ".repeat(depth)}${depth === 0 ? "" : "• "}${node.text}`);
      walk(node.id, depth + 1);
    }
  };
  walk(null, 0);
  return lines.join("\n");
}

export function tableToCsv(table: string[][]): string {
  return table.map((row) => row.map((cell) => `"${cell.replaceAll('"', '""')}"`).join(",")).join("\n");
}
