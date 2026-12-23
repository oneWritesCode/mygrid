"use client";
import { useState } from "react";

type Submission = { task: string; values: Record<string, string>; at: string };
const PREFIX = "process:";

function read(key: string): Submission[] {
  try {
    return JSON.parse(localStorage.getItem(key) ?? "[]");
  } catch {
    return [];
  }
}

const keys = () => Object.keys(localStorage).filter((k) => k.startsWith(PREFIX));
const readAll = () => keys().flatMap((k) => read(k).map((s) => ({ ...s, title: k.slice(PREFIX.length) })));

export function saveSubmission(title: string, submission: Submission) {
  localStorage.setItem(PREFIX + title, JSON.stringify([...read(PREFIX + title), submission]));
}

// Mounted only after a tab click, so localStorage is always available.
export default function Submissions() {
  const [rows, setRows] = useState(readAll);
  if (!rows.length) return <p className="rounded-2xl border-2 border-dashed border-stone-400 p-8 text-center">No submissions yet.</p>;

  const counts: Record<string, number> = {};
  for (const r of rows) {
    const key = `${r.title}: ${r.task}`;
    counts[key] = (counts[key] ?? 0) + 1;
  }

  function clear() {
    keys().forEach((k) => localStorage.removeItem(k));
    setRows([]);
  }

  return (
    <div className="space-y-4">
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {Object.entries(counts).map(([name, count]) => (
          <li key={name} className="rounded-2xl border-2 border-stone-900 bg-lime-200 p-3 text-sm">
            <b className="block text-4xl font-black">{count}</b>
            {name}
          </li>
        ))}
      </ul>
      <div className="overflow-x-auto rounded-2xl border-2 border-stone-900 bg-white">
        <table className="w-full text-left text-sm">
          <thead>
            <tr>
              {["Process", "Task", "Values", "When"].map((h) => <th key={h} className="border-b p-2">{h}</th>)}
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={i} className="border-b align-top">
                <td className="p-2">{r.title}</td>
                <td className="p-2">{r.task}</td>
                <td className="p-2">
                  {Object.entries(r.values).map(([k, v]) => <div key={k}>{k}: {v}</div>)}
                </td>
                <td className="p-2">{new Date(r.at).toLocaleString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <button onClick={clear} className="rounded-full border-2 border-stone-900 bg-white px-6 py-2 font-bold">Clear</button>
    </div>
  );
}
