import { z } from "zod";

// Models often send null for optional values.
const optionalString = z.string().nullish();

const node = z.object({
  id: z.string(),
  type: z.enum(["start", "task", "gateway", "end"]),
  label: z.string(),
  assignee: optionalString,
});

const field = z.object({
  name: z.string(),
  label: z.string(),
  type: z.enum(["text", "number", "date", "select", "checkbox"]),
  required: z.boolean(),
  options: z.array(z.string()).nullish(),
});

export const processSchema = z
  .object({
    title: z.string().min(1),
    nodes: z.array(node).min(2),
    edges: z.array(z.object({ from: z.string(), to: z.string(), label: optionalString })),
    forms: z.array(z.object({ taskId: z.string(), fields: z.array(field) })),
  })
  .refine((p) => {
    const ids = new Set(p.nodes.map((n) => n.id));
    return ids.size === p.nodes.length && p.edges.every((e) => ids.has(e.from) && ids.has(e.to));
  }, "Duplicate node id, or edge points to a missing node");

export type Process = z.infer<typeof processSchema>;
export type Field = Process["forms"][number]["fields"][number];

export function parseProcess(text: string): Process {
  const json = text.trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");
  return processSchema.parse(JSON.parse(json));
}

export const sample: Process = {
  title: "Purchase approval",
  nodes: [
    { id: "s", type: "start", label: "Start" },
    { id: "req", type: "task", label: "Submit request", assignee: "Employee" },
    { id: "rev", type: "task", label: "Review request", assignee: "Manager" },
    { id: "g", type: "gateway", label: "Approved?" },
    { id: "po", type: "task", label: "Create purchase order", assignee: "Finance" },
    { id: "e", type: "end", label: "End" },
  ],
  edges: [
    { from: "s", to: "req" },
    { from: "req", to: "rev" },
    { from: "rev", to: "g" },
    { from: "g", to: "po", label: "Yes" },
    { from: "g", to: "e", label: "No" },
    { from: "po", to: "e" },
  ],
  forms: [
    {
      taskId: "req",
      fields: [
        { name: "item", label: "Item", type: "text", required: true },
        { name: "amount", label: "Amount", type: "number", required: true },
        { name: "neededBy", label: "Needed by", type: "date", required: false },
      ],
    },
    {
      taskId: "rev",
      fields: [{ name: "decision", label: "Decision", type: "select", required: true, options: ["Approve", "Reject"] }],
    },
    {
      taskId: "po",
      fields: [
        { name: "poNumber", label: "PO number", type: "text", required: true },
        { name: "sent", label: "Sent to vendor", type: "checkbox", required: false },
      ],
    },
  ],
};
