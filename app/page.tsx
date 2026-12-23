"use client";
import { useEffect, useState } from "react";
import Diagram, { exportPng } from "../components/Diagram";
import PixelReveal from "../components/PixelReveal";
import StepForm from "../components/StepForm";
import Submissions from "../components/Submissions";
import { readSaved, saveDiagram, type Saved } from "../lib/saved";
import type { Process } from "../lib/schema";

const EXAMPLES = {
  "Purchase approval":
    "An employee requests a purchase. The manager approves or rejects it. If approved, finance creates a purchase order.",
  "Employee onboarding":
    "HR collects new hire details, IT sets up a laptop and accounts, then the manager runs a welcome meeting.",
  "Customer refund":
    "A customer asks for a refund. Support checks eligibility. If eligible, finance pays it; otherwise support explains why.",
};

const HOW_TO = [
  "Type a process in the box at the bottom and press Enter.",
  "Keep typing to change the diagram, for example “add a legal review”.",
  "Tap a violet step to fill in its form.",
  "Save to keep it, Export to download a PNG, Close to come back here.",
];

const BUTTON =
  "rounded-full border-2 border-stone-900 px-4 py-1.5 text-sm font-bold shadow-[3px_3px_0_#1c1917] disabled:opacity-50";

type Board = {
  id: string;
  process?: Process;
  sample: boolean;
  version: number;
  dirty: boolean;
};

export default function Home() {
  const [tab, setTab] = useState<"Diagrams" | "Submissions">("Diagrams");
  const [text, setText] = useState("");
  const [messages, setMessages] = useState<string[]>([]);
  const [board, setBoard] = useState<Board>();
  const [saved, setSaved] = useState<Saved[]>([]);
  const [taskId, setTaskId] = useState("");
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState("");

  // localStorage exists only in the browser, so load after the first render.
  useEffect(() => setSaved(readSaved()), []);

  async function send() {
    const description = text.trim();
    if (!description || loading) return;
    const current = board?.process;
    const id = board?.id ?? String(Date.now());
    setText("");
    setNotice("");
    setLoading(true);
    setMessages((m) => [...m, description]);
    if (!board) setBoard({ id, sample: false, version: 0, dirty: false });
    try {
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ description, current }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.process)
        throw new Error(
          data.error ?? `Request failed (${res.status}). Try again.`,
        );
      // Ignore the reply if this board was closed while waiting.
      setBoard((b) =>
        b?.id === id
          ? {
              id,
              process: data.process,
              sample: data.sample,
              version: b.version + 1,
              dirty: true,
            }
          : b,
      );
      setTaskId("");
    } catch (e) {
      setNotice(
        e instanceof Error ? e.message : "Something went wrong. Try again.",
      );
      setText(description);
      setMessages((m) => m.slice(0, -1));
    } finally {
      setLoading(false);
    }
  }

  function save() {
    if (!board?.process) return;
    try {
      setSaved(saveDiagram({ id: board.id, process: board.process, messages }));
      setBoard({ ...board, dirty: false });
      setNotice("Saved.");
    } catch {
      setNotice("Could not save: browser storage is full or blocked.");
    }
  }

  function close() {
    if (board?.dirty && !confirm("Close without saving your changes?")) return;
    setBoard(undefined);
    setMessages([]);
    setTaskId("");
    setNotice("");
  }

  function open(d: Saved) {
    setBoard({
      id: d.id,
      process: d.process,
      sample: false,
      version: 1,
      dirty: false,
    });
    setMessages(d.messages);
    setNotice("");
    setText("");
  }

  async function download() {
    try {
      await exportPng(board!.process!);
    } catch {
      setNotice("Export failed. Try again.");
    }
  }

  const process = board?.process;
  const task = process?.nodes.find((n) => n.id === taskId);

  return (
    <div className="min-h-screen bg-amber-50 bg-[radial-gradient(#d6d3d1_1px,transparent_1px)] [background-size:18px_18px] text-stone-900">
      <style>{`@keyframes fly { from { opacity: 0; transform: translate(-35vw, 60vh) scale(1.15) } to { opacity: 1; transform: none } }`}</style>

      {!board && (
        <div className="mx-auto flex min-h-screen w-full max-w-4xl flex-col gap-6 p-4 pb-56 sm:py-8 sm:pb-56">
          <header>
            <h1 className="text-4xl font-black tracking-tight sm:text-6xl">
              Process{" "}
              <span className="inline-block -rotate-2 rounded-lg bg-lime-300 px-2">
                Builder
              </span>
            </h1>
            <p className="mt-3 text-stone-600">
              Describe the work. Get the map, the forms and the tally.
            </p>
          </header>
          <nav className="flex gap-2">
            {(["Diagrams", "Submissions"] as const).map((t) => (
              <button
                key={t}
                onClick={() => setTab(t)}
                aria-pressed={tab === t}
                className={`rounded-full border-2 border-stone-900 px-4 py-1 font-semibold ${tab === t ? "bg-stone-900 text-white" : "bg-white"}`}
              >
                {t}
              </button>
            ))}
          </nav>
          <main className="flex-1 space-y-6">
            {tab === "Submissions" ? (
              <Submissions />
            ) : (
              <>
                <section className="rounded-2xl border-2 border-stone-900 bg-white p-4">
                  <h2 className="font-black">How to use</h2>
                  <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm">
                    {HOW_TO.map((line) => (
                      <li key={line}>{line}</li>
                    ))}
                  </ol>
                </section>
                <section>
                  <h2 className="text-2xl font-black">Saved diagrams</h2>
                  {!saved.length && (
                    <p className="mt-2 text-sm text-stone-600">
                      Nothing saved yet.
                    </p>
                  )}
                  <ul className="mt-3 grid gap-3 sm:grid-cols-3">
                    {saved.map((d) => (
                      <li key={d.id}>
                        <button
                          onClick={() => open(d)}
                          className="w-full rounded-2xl border-2 border-stone-900 bg-violet-100 p-4 text-left shadow-[4px_4px_0_#1c1917] transition hover:-translate-y-0.5"
                        >
                          <b className="block">{d.process.title}</b>
                          <span className="text-sm text-stone-600">
                            {
                              d.process.nodes.filter((n) => n.type === "task")
                                .length
                            }{" "}
                            steps
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                </section>
              </>
            )}
          </main>
          <footer className="border-t-2 border-stone-900 pt-3 text-center text-sm text-stone-600">
            Independent demo by Deepak. Not affiliated with Mygrid.
          </footer>
        </div>
      )}

      {board && (
        <div
          role="dialog"
          aria-label="Diagram board"
          className="fixed inset-0 z-10 bg-white bg-[radial-gradient(#d6d3d1_1px,transparent_1px)] [background-size:18px_18px]"
        >
          <PixelReveal />
          <div className="absolute border border-black inset-0 ">
            {process && (
              <Diagram
                key={board.version}
                process={process}
                onTask={setTaskId}
              />
            )}
          </div>
          <div className="absolute inset-x-0 top-0 flex flex-wrap items-center gap-2 p-3">
            <h2 className="mr-auto text-xl font-black">
              {process?.title ?? "Drawing…"}
            </h2>
            <button
              onClick={save}
              disabled={!process || loading}
              className={`${BUTTON} bg-lime-300`}
            >
              Save
            </button>
            <button
              onClick={download}
              disabled={!process}
              className={`${BUTTON} bg-white`}
            >
              Export
            </button>
            <button onClick={close} className={`${BUTTON} bg-white`}>
              Close
            </button>
            {board.sample && (
              <p className="w-full max-w-xs rounded-lg bg-amber-100 p-2 text-xs text-amber-900">
                Showing the built-in sample (no API key or model, or generation
                failed).
              </p>
            )}
          </div>
          {loading && (
            <p
              role="status"
              className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-stone-900 bg-amber-300 px-5 py-2 font-bold motion-safe:animate-pulse"
            >
              Drawing your diagram…
            </p>
          )}
          {task && process && (
            <div className="absolute inset-x-3 bottom-40 z-20 max-h-[60vh] overflow-y-auto sm:right-auto sm:w-80">
              <button
                onClick={() => setTaskId("")}
                className={`${BUTTON} mb-2 bg-white`}
              >
                Hide form
              </button>
              <StepForm
                key={`${board.version}-${task.id}`}
                title={process.title}
                task={task.label}
                fields={
                  process.forms.find((f) => f.taskId === task.id)?.fields ?? []
                }
              />
            </div>
          )}
        </div>
      )}

      {board && (
        <ul
          aria-label="Your messages"
          className="fixed right-3 top-40 z-20 lg:top-16 flex max-h-[22vh] w-100 flex-col-reverse gap-2 overflow-y-auto p-1 lg:max-h-[30vh]"
        >
          {/* Reversed so the newest message stays in view. */}
          {messages
            .map((m, i) => (
              <li
                key={i}
                className="self-end break-words rounded-2xl border-2 border-stone-900 bg-lime-200 px-3 py-2 text-sm shadow-[3px_3px_0_#1c1917] motion-safe:animate-[fly_.7s_ease-out]"
              >
                {m}
              </li>
            ))
            .reverse()}
        </ul>
      )}

      {(board || tab === "Diagrams") && (
        <div className="fixed bottom-4 left-1/2 z-30 w-[min(40rem,calc(100%-1.5rem))] -translate-x-1/2 space-y-2">
          {notice && (
            <p
              role="alert"
              className="rounded-xl border-2 border-stone-900 bg-amber-100 p-2 text-center text-sm"
            >
              {notice}
            </p>
          )}
          {!board && (
            <div className="flex flex-wrap justify-center gap-2">
              {Object.entries(EXAMPLES).map(([name, value]) => (
                <button
                  key={name}
                  onClick={() => setText(value)}
                  className="rounded-full border-2 border-stone-900 bg-white px-3 py-1 text-sm hover:bg-lime-200"
                >
                  {name}
                </button>
              ))}
            </div>
          )}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              send();
            }}
            className="flex items-end gap-2 rounded-3xl border-2 border-stone-900 bg-white p-2 shadow-[5px_5px_0_#1c1917]"
          >
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              rows={2}
              maxLength={2000}
              onKeyDown={(e) => {
                if (
                  e.key === "Enter" &&
                  !e.shiftKey &&
                  !e.nativeEvent.isComposing
                ) {
                  e.preventDefault();
                  send();
                }
              }}
              aria-label="Process description"
              placeholder={board ? "Type a change…" : "Describe your process…"}
              className="flex-1 resize-none bg-transparent px-2 py-1 outline-none"
            />
            <button
              disabled={loading || !text.trim()}
              className={`${BUTTON} bg-violet-600 text-white`}
            >
              {loading ? "…" : "Submit"}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
