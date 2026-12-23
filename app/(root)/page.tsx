"use client";
import { useState } from "react";
import Diagram from "../components/Diagram";
import StepForm from "../components/StepForm";
import Submissions from "../components/Submissions";
import type { Process } from "../lib/schema";

const EXAMPLES = {
  "Purchase approval":
    "An employee requests a purchase. The manager approves or rejects it. If approved, finance creates a purchase order.",
  "Employee onboarding":
    "HR collects new hire details, IT sets up a laptop and accounts, then the manager runs a welcome meeting.",
  "Customer refund":
    "A customer asks for a refund. Support checks eligibility. If eligible, finance pays it; otherwise support explains why.",
};

export default function Home() {
  const [tab, setTab] = useState<"Builder" | "Submissions">("Builder");
  const [text, setText] = useState("");
  const [result, setResult] = useState<{ process: Process; sample: boolean; run: number }>();
  const [taskId, setTaskId] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function generate() {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ description: text }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.process) throw new Error(data.error ?? `Request failed (${res.status}). Try again.`);
      setResult({ ...data, run: Date.now() });
      setTaskId("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong. Try again.");
    } finally {
      setLoading(false);
    }
  }

  const task = result?.process.nodes.find((n) => n.id === taskId);

  return (
    <div className="mx-auto flex min-h-screen w-full max-w-4xl flex-col gap-4 p-4">
      <h1 className="text-2xl font-bold">Process Builder</h1>
      <nav className="flex gap-4 border-b">
        {(["Builder", "Submissions"] as const).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`pb-2 ${tab === t ? "border-b-2 border-indigo-600 font-semibold" : ""}`}
          >
            {t}
          </button>
        ))}
      </nav>
      <main className="flex-1">
        {/* Builder stays mounted so the diagram and form survive tab switches. */}
        <div className={tab === "Builder" ? "space-y-4" : "hidden"}>
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={4}
            maxLength={2000}
            aria-label="Process description"
            placeholder="Describe your process…"
            className="w-full rounded border p-2"
          />
          <div className="flex flex-wrap gap-2">
            {Object.entries(EXAMPLES).map(([name, value]) => (
              <button key={name} onClick={() => setText(value)} className="rounded-full border px-3 py-1 text-sm">
                {name}
              </button>
            ))}
          </div>
          <button
            onClick={generate}
            disabled={loading || !text.trim()}
            className="rounded bg-indigo-600 px-4 py-2 text-white disabled:opacity-50"
          >
            {loading ? "Generating…" : "Generate"}
          </button>
          {error && <p role="alert" className="text-red-600">{error}</p>}
          {result && (
            <>
              {result.sample && (
                <p className="rounded bg-amber-100 p-2 text-sm text-amber-900">
                  Showing the built-in sample (no API key or model, or generation failed).
                </p>
              )}
              <h2 className="text-lg font-semibold">{result.process.title}</h2>
              <Diagram key={result.run} process={result.process} onTask={setTaskId} />
              {task ? (
                <StepForm
                  key={`${result.run}-${task.id}`}
                  title={result.process.title}
                  task={task.label}
                  fields={result.process.forms.find((f) => f.taskId === task.id)?.fields ?? []}
                />
              ) : (
                <p className="text-sm">Click a task to open its form.</p>
              )}
            </>
          )}
        </div>
        {tab === "Submissions" && <Submissions />}
      </main>
      <footer className="border-t pt-3 text-center text-sm opacity-70">
        Independent demo by Deepak. Not affiliated with Mygrid.
      </footer>
    </div>
  );
}
