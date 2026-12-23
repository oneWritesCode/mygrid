import { processSchema, type Process } from "./schema";

export type Saved = { id: string; process: Process; messages: string[] };
const KEY = "diagrams";

export function readSaved(): Saved[] {
  try {
    const list: Saved[] = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return list.filter((d) => processSchema.safeParse(d.process).success);
  } catch {
    return [];
  }
}

// Newest first; saving an existing id replaces it.
export function saveDiagram(diagram: Saved): Saved[] {
  const list = [diagram, ...readSaved().filter((d) => d.id !== diagram.id)];
  localStorage.setItem(KEY, JSON.stringify(list));
  return list;
}
