import { describe, expect, it } from "vitest";
import { nodesToOutline, parseCsv, tableToCsv, textToMindMap, textToTable } from "@/lib/material-tools";

describe("local study material tools", () => {
  it("parses quoted CSV cells and embedded commas", () => {
    expect(parseCsv('Subject,Topic\nPhysics,"Waves, optics"')).toEqual([["Subject", "Topic"], ["Physics", "Waves, optics"]]);
  });

  it("creates a table from text headings and bullets", () => {
    expect(textToTable("# Physics\n- Waves\n- Optics", "notes.txt")).toEqual([["Section", "Detail"], ["Physics", ""], ["Physics", "Waves"], ["Physics", "Optics"]]);
  });

  it("creates editable mind-map branches from headings and bullets", () => {
    const nodes = textToMindMap("# Physics\n- Waves\n# Chemistry\n- Bonds");
    expect(nodes).toHaveLength(5);
    expect(nodesToOutline(nodes)).toContain("• Physics");
    expect(nodesToOutline(nodes)).toContain("• Waves");
  });

  it("exports CSV with escaped quotes", () => {
    expect(tableToCsv([["Idea", 'He said "rise"']])).toBe('"Idea","He said ""rise"""');
  });
});
