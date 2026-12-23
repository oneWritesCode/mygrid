"use client";
import { Handle, MarkerType, Position, ReactFlow, type Node, type NodeProps } from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { layout } from "../lib/layout";
import type { Process } from "../lib/schema";

type StepNode = Node<Process["nodes"][number]>;

function Step({ data }: NodeProps<StepNode>) {
  const { type, label, assignee } = data;
  return (
    <div className="relative flex h-20 w-36 items-center justify-center text-center text-xs text-slate-900">
      <Handle type="target" position={Position.Left} />
      {type === "task" && (
        <div className="w-full cursor-pointer rounded-xl border-2 border-indigo-500 bg-white p-2">
          <div className="font-medium">{label}</div>
          {assignee && <div className="text-slate-500">{assignee}</div>}
        </div>
      )}
      {type === "gateway" && (
        <>
          <div className="absolute h-14 w-14 rotate-45 border-2 border-amber-500 bg-amber-50" />
          <span className="relative">{label}</span>
        </>
      )}
      {(type === "start" || type === "end") && (
        <div className="flex h-16 w-16 items-center justify-center rounded-full border-2 border-slate-600 bg-white">
          {label}
        </div>
      )}
      <Handle type="source" position={Position.Right} />
    </div>
  );
}

const nodeTypes = { step: Step };

export default function Diagram({ process, onTask }: { process: Process; onTask: (id: string) => void }) {
  const position = layout(process);
  return (
    <div className="h-96 rounded-lg border bg-slate-50 text-slate-900">
      <ReactFlow
        nodes={process.nodes.map((n) => ({ id: n.id, type: "step", position: position[n.id], data: n }))}
        edges={process.edges.map((e, i) => ({
          id: String(i),
          source: e.from,
          target: e.to,
          label: e.label,
          type: "smoothstep",
          markerEnd: { type: MarkerType.ArrowClosed },
        }))}
        nodeTypes={nodeTypes}
        onNodeClick={(_, n) => {
          if (n.data.type === "task") onTask(n.id);
        }}
        nodesDraggable={false}
        nodesConnectable={false}
        fitView
        minZoom={0.2}
      />
    </div>
  );
}
