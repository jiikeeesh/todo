"use client";

import { useEffect, useState } from "react";
import { deleteTask, startTimer, stopTimer, toggleTask } from "./actions";

type Task = {
  id: number;
  title: string;
  done: boolean;
  trackedMs: number;
  runningSince: number | null;
};

function fmt(ms: number) {
  const s = Math.floor(ms / 1000);
  const h = String(Math.floor(s / 3600)).padStart(2, "0");
  const m = String(Math.floor((s % 3600) / 60)).padStart(2, "0");
  const sec = String(s % 60).padStart(2, "0");
  return `${h}:${m}:${sec}`;
}

export default function TaskList({ tasks }: { tasks: Task[] }) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const i = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(i);
  }, []);

  if (tasks.length === 0) {
    return <p className="text-zinc-500">No tasks yet. Add one above.</p>;
  }

  return (
    <ul className="space-y-2">
      {tasks.map((t) => {
        const running = t.runningSince !== null;
        const elapsed = t.trackedMs + (running ? now - t.runningSince! : 0);
        return (
          <li
            key={t.id}
            className={`flex items-center gap-3 rounded border px-3 py-2 ${
              running ? "border-green-500" : "border-zinc-300 dark:border-zinc-700"
            }`}
          >
            <input
              type="checkbox"
              checked={t.done}
              onChange={() => toggleTask(t.id)}
              className="h-5 w-5"
            />
            <span className={`flex-1 ${t.done ? "text-zinc-500 line-through" : ""}`}>
              {t.title}
            </span>
            <span className="font-mono tabular-nums">{fmt(Math.max(0, elapsed))}</span>
            {!t.done && (
              <button
                onClick={() => (running ? stopTimer(t.id) : startTimer(t.id))}
                className={`rounded px-3 py-1 text-white ${
                  running ? "bg-red-600 hover:bg-red-700" : "bg-green-600 hover:bg-green-700"
                }`}
              >
                {running ? "Stop" : "Start"}
              </button>
            )}
            <button
              onClick={() => deleteTask(t.id)}
              aria-label="Delete task"
              className="text-zinc-500 hover:text-red-600"
            >
              ✕
            </button>
          </li>
        );
      })}
    </ul>
  );
}
