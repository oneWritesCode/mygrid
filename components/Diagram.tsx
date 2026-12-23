"use client";
import { toPng } from "html-to-image";
import {
  Handle,
  MarkerType,
  Position,
  ReactFlow,
  type Node,
  type NodeProps,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { layout } from "../lib/layout";
import type { Process } from "../lib/schema";

type StepNode = Node<Process["nodes"][number]>;

function Step({ data }: NodeProps<StepNode>) {
  const { type, label, assignee } = data;
  // Pull side handles in so arrows touch the circle or diamond.
  const inset = type === "task" ? 0 : type === "gateway" ? 32 : 40;
  return (
    <div className="relative flex h-20 w-36 items-center justify-center text-center text-sm leading-tight text-stone-900">
      <Handle
        type="target"
        position={Position.Left}
        className="opacity-0"
        style={{ left: inset }}
      />
      <Handle
        id="in-below"
        type="target"
        position={Position.Bottom}
        className="opacity-0"
      />
      {type === "task" && (
        <div className="w-full cursor-pointer rounded-xl border-2 border-stone-900 bg-violet-100 p-2 shadow-[3px_3px_0_#1c1917] transition hover:-translate-y-0.5 hover:bg-violet-200">
          <div className="font-medium">{label}</div>
          {assignee && <div className="text-stone-600">{assignee}</div>}
        </div>
      )}
      {type === "gateway" && (
        <>
          <div className="absolute h-14 w-14 rotate-45 border-2 border-stone-900 bg-amber-300" />
          <span className="relative">{label}</span>
        </>
      )}
      {(type === "start" || type === "end") && (
        <div className="flex h-16 w-16 items-center justify-center rounded-full border-2 border-stone-900 bg-lime-300 font-bold">
          {label}
        </div>
      )}
      <Handle
        type="source"
        position={Position.Right}
        className="opacity-0"
        style={{ right: inset }}
      />
      <Handle
        id="out-below"
        type="source"
        position={Position.Bottom}
        className="opacity-0"
      />
    </div>
  );
}

const nodeTypes = { step: Step };

export async function exportPng(process: Process) {
  const viewport = document.querySelector<HTMLElement>(".react-flow__viewport");
  if (!viewport) return;
  const points = Object.values(layout(process));
  const width = Math.max(...points.map((p) => p.x)) + 144 + 120;
  const height = Math.max(...points.map((p) => p.y)) + 80 + 120;
  const url = await toPng(viewport, {
    width,
    height,
    pixelRatio: 2,
    backgroundColor: "#ffffff",
    style: {
      width: `${width}px`,
      height: `${height}px`,
      transform: "translate(60px, 60px) scale(1)",
    },
  });
  const link = document.createElement("a");
  link.href = url;
  link.download = `${process.title.replace(/[^\p{L}\p{N}]+/gu, "-")}.png`;
  link.click();
}

export default function Diagram({
  process,
  onTask,
}: {
  process: Process;
  onTask: (id: string) => void;
}) {
  const position = layout(process);
  // An edge that skips columns on one row, or loops back, would hide behind steps: route it underneath.
  const below = (e: Process["edges"][number]) => {
    const dx = position[e.to].x - position[e.from].x;
    return dx < 0 || (dx > 220 && position[e.to].y === position[e.from].y);
  };
  return (
    <div className="h-full w-full text-stone-900">
      <ReactFlow
        style={{ background: "transparent" }}
        nodes={process.nodes.map((n) => ({
          id: n.id,
          type: "step",
          position: position[n.id],
          data: n,
        }))}
        edges={process.edges.map((e, i) => ({
          id: String(i),
          source: e.from,
          target: e.to,
          sourceHandle: below(e) ? "out-below" : undefined,
          targetHandle: below(e) ? "in-below" : undefined,
          label: e.label,
          style: { stroke: "#1c1917", strokeWidth: 2.5 },
          labelStyle: { fontSize: 14, fontWeight: 700, fill: "#1c1917" },
          labelBgStyle: { fill: "#fde68a" },
          labelBgPadding: [8, 4],
          type: "smoothstep",
          markerEnd: {
            type: MarkerType.ArrowClosed,
            color: "#1c1917",
            width: 18,
            height: 18,
          },
        }))}
        nodeTypes={nodeTypes}
        onNodeClick={(_, n) => {
          if (n.data.type === "task") onTask(n.id);
        }}
        nodesDraggable={false}
        nodesConnectable={false}
        fitView
        // Phones: open zoomed on the first steps; swipe for the rest.
        fitViewOptions={
          window.innerWidth < 640
            ? { nodes: process.nodes.slice(0, 2) }
            : { padding: 0.05, maxZoom: 1.4 }
        }
        minZoom={0.2}
      />
    </div>
  );
}
