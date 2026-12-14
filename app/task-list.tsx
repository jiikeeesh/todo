"use client";

import { useEffect, useRef, useState } from "react";
import {
  addTask,
  deleteTask,
  startTimer,
  stopTimer,
  toggleTask,
} from "./actions";
import Report from "./report";

// iOS system colors
const TYPES: Record<string, string> = {
  Work: "#007aff",
  Study: "#af52de",
  Personal: "#ff2d55",
  Health: "#34c759",
  Other: "#8e8e93",
};

function startedLabel(ts: number) {
  const d = new Date(ts);
  const time = d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
  return d.toDateString() === new Date().toDateString()
    ? time
    : `${d.toLocaleDateString([], { month: "short", day: "numeric" })}, ${time}`;
}

type Task = {
  id: number;
  title: string;
  type: string;
  lastStartedAt: number | null;
  completedAt: number | null;
  todayMs: number;
  done: boolean;
  trackedMs: number;
  runningSince: number | null;
};

function fmt(ms: number) {
  const s = Math.floor(Math.max(0, ms) / 1000);
  const h = Math.floor(s / 3600);
  const m = String(Math.floor((s % 3600) / 60)).padStart(2, "0");
  const sec = String(s % 60).padStart(2, "0");
  return h > 0 ? `${h}:${m}:${sec}` : `${m}:${sec}`;
}

function Check({
  done,
  color,
  onClick,
}: {
  done: boolean;
  color: string;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      aria-label={done ? "Mark as not completed" : "Mark as completed"}
      style={{ borderColor: color, backgroundColor: done ? color : "transparent" }}
      className="mt-0.5 flex h-[22px] w-[22px] shrink-0 items-center justify-center rounded-full border-[1.5px] transition active:scale-90"
    >
      {done && (
        <svg viewBox="0 0 20 20" className="h-3 w-3 text-white" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
          <path d="m4 10.5 4 4 8-9" />
        </svg>
      )}
    </button>
  );
}

function Trash() {
  return (
    <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3" />
    </svg>
  );
}

export default function TaskList({ tasks: allTasks }: { tasks: Task[] }) {
  const [now, setNow] = useState(() => Date.now());
  const [showDone, setShowDone] = useState(false);
  const [selected, setSelected] = useState("All");
  const [reportOpen, setReportOpen] = useState(false);
  const [justFinished, setJustFinished] = useState(false);

  function complete(t: Task) {
    if (!t.done) setJustFinished(true);
    return toggleTask(t.id);
  }
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    const i = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(i);
  }, []);

  const elapsedOf = (t: Task) =>
    t.trackedMs + (t.runningSince !== null ? now - t.runningSince : 0);

  const tasks =
    selected === "All" ? allTasks : allTasks.filter((t) => t.type === selected);
  const open = tasks.filter((t) => !t.done);
  const done = tasks.filter((t) => t.done);
  const totalMs = allTasks.reduce((s, t) => s + elapsedOf(t), 0);
  const accent = selected === "All" ? "#007aff" : TYPES[selected];

  const navItems = ["All", ...Object.keys(TYPES)];
  const countOf = (k: string) =>
    allTasks.filter((t) => !t.done && (k === "All" || t.type === k)).length;

  return (
    <div className="flex flex-col gap-4 md:flex-row md:items-start md:gap-6">
      {/* Sidebar */}
      <aside className="shrink-0 rounded-[22px] bg-white/70 p-3 shadow-[0_1px_3px_rgba(0,0,0,0.06)] ring-1 ring-black/5 backdrop-blur-xl md:sticky md:top-10 md:w-60">
        <p className="px-3 pt-2 pb-3 text-[13px] font-semibold tracking-wide text-[#8e8e93] uppercase">
          My Lists
        </p>
        <nav className="flex gap-1 overflow-x-auto md:flex-col">
          {navItems.map((k) => {
            const active = selected === k;
            const color = k === "All" ? "#007aff" : TYPES[k];
            return (
              <button
                key={k}
                onClick={() => setSelected(k)}
                className={`flex shrink-0 items-center gap-3 rounded-[10px] px-3 py-2 text-[15px] transition ${
                  active ? "bg-[#007aff] text-white" : "text-[#1d1d1f] hover:bg-black/5"
                }`}
              >
                <span
                  className="flex h-[26px] w-[26px] items-center justify-center rounded-full"
                  style={{ backgroundColor: active ? "rgba(255,255,255,0.25)" : color }}
                >
                  <span className="h-2 w-2 rounded-full bg-white" />
                </span>
                <span className="flex-1 text-left">{k}</span>
                <span className={`text-[15px] ${active ? "text-white/80" : "text-[#8e8e93]"}`}>
                  {countOf(k)}
                </span>
              </button>
            );
          })}
        </nav>
        <button
          onClick={() => setReportOpen(true)}
          className="mt-3 hidden w-full items-center justify-center gap-2 rounded-[10px] bg-[#007aff]/10 px-3 py-2 text-[15px] font-semibold text-[#007aff] transition hover:bg-[#007aff]/20 md:flex"
        >
          📝 Daily Report
        </button>
        <div className="mt-3 hidden border-t border-black/5 px-3 pt-3 md:block">
          <p className="text-xs text-[#8e8e93]">Total tracked</p>
          <p className="font-mono text-lg font-medium tabular-nums">{fmt(totalMs)}</p>
        </div>
      </aside>

      {/* Main */}
      <section className="min-w-0 flex-1 rounded-[22px] bg-white p-6 shadow-[0_1px_3px_rgba(0,0,0,0.06)] ring-1 ring-black/5">
        {justFinished && (
          <div className="mb-4 flex items-center gap-3 rounded-2xl bg-[#34c759]/10 px-4 py-3">
            <span className="flex-1 text-[15px] text-[#248a3d]">
              Task finished 🎉 Ready to write your daily report?
            </span>
            <button
              onClick={() => {
                setReportOpen(true);
                setJustFinished(false);
              }}
              className="rounded-full bg-[#34c759] px-4 py-1 text-[14px] font-semibold text-white active:scale-95"
            >
              Create report
            </button>
            <button
              onClick={() => setJustFinished(false)}
              aria-label="Dismiss"
              className="text-[#248a3d]/70 hover:text-[#248a3d]"
            >
              ✕
            </button>
          </div>
        )}
        <div className="mb-4 flex items-end justify-between">
          <h1 className="text-[34px] leading-none font-bold tracking-tight" style={{ color: accent }}>
            {selected === "All" ? "All Tasks" : selected}
          </h1>
          <span className="text-[34px] leading-none font-bold" style={{ color: accent }}>
            {open.length}
          </span>
        </div>

        {/* New task row (top) */}
        <form
          ref={formRef}
          action={async (fd) => {
            formRef.current?.reset();
            await addTask(fd);
          }}
          className="flex items-center gap-3 border-y border-black/[0.08] py-3"
        >
          <span
            className="flex h-[22px] w-[22px] shrink-0 items-center justify-center rounded-full border-[1.5px] border-dashed"
            style={{ borderColor: accent }}
          />
          <input
            name="title"
            required
            autoComplete="off"
            placeholder="New Task"
            className="min-w-0 flex-1 bg-transparent text-[17px] outline-none placeholder:text-[#c7c7cc]"
          />
          {selected === "All" ? (
            <select
              name="type"
              aria-label="Task type"
              defaultValue="Work"
              className="rounded-lg bg-[#f2f2f7] px-3 py-1.5 text-[14px] outline-none"
            >
              {Object.keys(TYPES).map((k) => (
                <option key={k}>{k}</option>
              ))}
            </select>
          ) : (
            <input type="hidden" name="type" value={selected} />
          )}
          <button className="rounded-lg bg-[#007aff] px-4 py-1.5 text-[14px] font-semibold text-white transition hover:bg-[#0a84ff] active:scale-95">
            Add
          </button>
        </form>

        <ul className="divide-y divide-black/[0.08]">
          {open.map((t) => {
            const running = t.runningSince !== null;
            const color = TYPES[t.type] ?? TYPES.Other;
            return (
              <li key={t.id} className="group flex items-start gap-3 py-3">
                <Check done={false} color={color} onClick={() => complete(t)} />
                <div className="min-w-0 flex-1">
                  <p className="text-[17px] leading-snug break-words">{t.title}</p>
                  <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-[13px] text-[#8e8e93]">
                    <span style={{ color }}>{t.type}</span>
                    {(running || t.trackedMs > 0) && (
                      <span className={`font-mono tabular-nums ${running ? "text-[#34c759]" : ""}`}>
                        {fmt(elapsedOf(t))}
                      </span>
                    )}
                    {t.lastStartedAt !== null && (
                      <span suppressHydrationWarning>
                        {running ? "Started" : "Last started"} {startedLabel(t.lastStartedAt)}
                      </span>
                    )}
                  </div>
                </div>
                <button
                  onClick={() => (running ? stopTimer(t.id) : startTimer(t.id))}
                  className={`rounded-full px-4 py-1 text-[14px] font-semibold transition active:scale-95 ${
                    running
                      ? "bg-[#ff3b30] text-white"
                      : "bg-[#007aff]/10 text-[#007aff] hover:bg-[#007aff]/20"
                  }`}
                >
                  {running ? "Stop" : "Start"}
                </button>
                <button
                  onClick={() => deleteTask(t.id)}
                  aria-label="Delete task"
                  className="rounded-full p-1.5 text-[#8e8e93] opacity-0 transition group-hover:opacity-100 hover:text-[#ff3b30] focus:opacity-100"
                >
                  <Trash />
                </button>
              </li>
            );
          })}
        </ul>

        {tasks.length === 0 && (
          <p className="py-8 text-center text-[15px] text-[#8e8e93]">No Tasks</p>
        )}

        {done.length > 0 && (
          <div className="mt-4">
            <button
              onClick={() => setShowDone((v) => !v)}
              className="flex items-center gap-1 text-[15px] font-medium text-[#8e8e93]"
            >
              <svg
                viewBox="0 0 24 24"
                className={`h-4 w-4 transition ${showDone ? "rotate-90" : ""}`}
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="m9 6 6 6-6 6" />
              </svg>
              {done.length} Completed
            </button>
            {showDone && (
              <ul className="mt-2 divide-y divide-black/[0.08]">
                {done.map((t) => (
                  <li key={t.id} className="group flex items-start gap-3 py-3">
                    <Check done color={TYPES[t.type] ?? TYPES.Other} onClick={() => toggleTask(t.id)} />
                    <div className="min-w-0 flex-1">
                      <p className="text-[17px] leading-snug break-words text-[#8e8e93]">{t.title}</p>
                      {t.trackedMs > 0 && (
                        <p className="font-mono text-[13px] tabular-nums text-[#8e8e93]">
                          {fmt(t.trackedMs)}
                        </p>
                      )}
                    </div>
                    <button
                      onClick={() => deleteTask(t.id)}
                      aria-label="Delete task"
                      className="rounded-full p-1.5 text-[#8e8e93] opacity-0 transition group-hover:opacity-100 hover:text-[#ff3b30] focus:opacity-100"
                    >
                      <Trash />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </section>
      {reportOpen && (
        <Report tasks={allTasks} onClose={() => setReportOpen(false)} />
      )}
    </div>
  );
}
