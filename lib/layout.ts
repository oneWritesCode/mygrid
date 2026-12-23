import type { Process } from "./schema";

// Column = longest path from the start (loop-back edges ignored). Row = order within the column.
export function layout({ nodes, edges }: Process) {
  const seen = new Set<string>();
  const stack = new Set<string>();
  const order: string[] = [];
  const forward: Process["edges"] = [];

  const visit = (id: string) => {
    seen.add(id);
    stack.add(id);
    for (const e of edges.filter((e) => e.from === id)) {
      if (stack.has(e.to)) continue; // loop back
      forward.push(e);
      if (!seen.has(e.to)) visit(e.to);
    }
    stack.delete(id);
    order.unshift(id);
  };
  [...nodes]
    .sort((a, b) => Number(b.type === "start") - Number(a.type === "start"))
    .forEach((n) => {
      if (!seen.has(n.id)) visit(n.id);
    });

  const col: Record<string, number> = {};
  for (const id of order)
    for (const e of forward.filter((e) => e.from === id))
      col[e.to] = Math.max(col[e.to] ?? 0, (col[id] ?? 0) + 1);

  const rows: Record<number, number> = {};
  return Object.fromEntries(
    nodes.map((n) => {
      const c = col[n.id] ?? 0;
      const r = (rows[c] = (rows[c] ?? -1) + 1);
      return [n.id, { x: c * 220, y: r * 130 }];
    }),
  );
}
