"use client";
import { useState, type FormEvent } from "react";
import type { Field } from "../lib/schema";
import { saveSubmission } from "./Submissions";

type Props = { title: string; task: string; fields: Field[] };

export default function StepForm({ title, task, fields }: Props) {
  const [message, setMessage] = useState("");
  const input = "w-full rounded border p-2";

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = new FormData(form);
    const values = Object.fromEntries(
      fields.map((f) => [
        f.label,
        f.type === "checkbox" ? (data.has(f.name) ? "Yes" : "No") : String(data.get(f.name) ?? ""),
      ]),
    );
    try {
      saveSubmission(title, { task, values, at: new Date().toISOString() });
      setMessage("Saved successfully.");
      form.reset();
    } catch {
      setMessage("Could not save: browser storage is full or blocked.");
    }
  }

  return (
    <form onSubmit={submit} onChange={() => setMessage("")} className="space-y-3 rounded-lg border p-4">
      <h2 className="font-semibold">{task}</h2>
      {fields.length === 0 && <p className="text-sm">No fields for this step.</p>}
      {fields.map((f) => (
        <label key={f.name} className="block text-sm">
          {f.label}
          {f.required && " *"}
          {f.type === "select" ? (
            <select name={f.name} required={f.required} className={input} defaultValue="">
              <option value="">Choose…</option>
              {f.options?.map((o) => <option key={o}>{o}</option>)}
            </select>
          ) : (
            <input
              name={f.name}
              type={f.type}
              required={f.required}
              step={f.type === "number" ? "any" : undefined}
              className={f.type === "checkbox" ? "ml-2" : input}
            />
          )}
        </label>
      ))}
      <button className="rounded bg-indigo-600 px-4 py-2 text-white">Submit</button>
      {message && <p role="status" className="text-sm">{message}</p>}
    </form>
  );
}
