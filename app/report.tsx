"use client";

import { useState } from "react";

export type ReportTask = {
  title: string;
  type: string;
  done: boolean;
  completedAt: number | null;
  trackedMs: number;
  todayMs: number; // closed time today (running entry added client-side)
  runningSince: number | null;
};

function dur(ms: number) {
  const m = Math.round(ms / 60000);
  if (m < 1) return "<1m";
  const h = Math.floor(m / 60);
  return h > 0 ? `${h}h ${m % 60}m` : `${m}m`;
}

const label =
  "mb-1 block text-[13px] font-semibold tracking-wide text-[#8e8e93] uppercase";
const field =
  "w-full rounded-xl bg-[#f2f2f7] px-3 py-2 text-[15px] outline-none focus:ring-2 focus:ring-[#007aff]/40";

export default function Report({
  tasks,
  onClose,
}: {
  tasks: ReportTask[];
  onClose: () => void;
}) {
  // Mounted only when opened, so these initializers run on the client at open time.
  const [now] = useState(() => Date.now());
  const start = new Date(now);
  start.setHours(0, 0, 0, 0);
  const startOfDay = start.getTime();

  const todayOf = (t: ReportTask) =>
    t.todayMs +
    (t.runningSince !== null ? now - Math.max(t.runningSince, startOfDay) : 0);

  const completed = tasks.filter(
    (t) => t.done && t.completedAt !== null && t.completedAt >= startOfDay,
  );
  const inProgress = tasks.filter(
    (t) => !t.done && (t.runningSince !== null || todayOf(t) > 0),
  );
  const pending = tasks.filter((t) => !t.done && !inProgress.includes(t));
  const totalToday = tasks.reduce((s, t) => s + todayOf(t), 0);

  const [name, setName] = useState(() =>
    typeof localStorage !== "undefined" ? (localStorage.getItem("reportName") ?? "") : "",
  );
  const [results, setResults] = useState(
    `Completed ${completed.length} task${completed.length === 1 ? "" : "s"}; ${dur(totalToday)} of tracked work today.`,
  );
  const [reason, setReason] = useState("");
  const [challenges, setChallenges] = useState("");
  const [tomorrow, setTomorrow] = useState(
    [...inProgress, ...pending].slice(0, 5).map((t) => t.title).join("\n"),
  );
  const [summary, setSummary] = useState("");
  const [copied, setCopied] = useState(false);

  const dateStr = new Date(now).toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

  const list = (items: string[], fallback = "- None") =>
    items.length ? items.join("\n") : fallback;

  const text = [
    `*DAILY WORK REPORT – ${name || "[Name]"} – ${dateStr}*`,
    "",
    "*1. Tasks Completed*",
    list(
      completed.map(
        (t, i) => `- Task ${i + 1}: ${t.title} (${t.type}, ${dur(todayOf(t))})`,
      ),
    ),
    "",
    "*2. Work in Progress*",
    list(
      inProgress.map(
        (t) =>
          `- Task: ${t.title}\n- Current progress: ${
            t.runningSince !== null ? "Timer running, " : ""
          }${dur(todayOf(t))} spent today`,
      ),
    ),
    "",
    "*3. Results / Achievements*",
    `- ${results || "-"}`,
    "",
    "*4. Pending Tasks*",
    list(pending.map((t) => `- ${t.title}`)),
    `- Reason: ${reason || "-"}`,
    "",
    "*5. Challenges / Support Needed*",
    `- ${challenges || "None"}`,
    "",
    "*6. Tomorrow's Priorities*",
    list(
      tomorrow
        .split("\n")
        .map((s) => s.trim())
        .filter(Boolean)
        .map((s, i) => `- Task ${i + 1}: ${s}`),
    ),
    "",
    `*Daily Summary:* ${summary || "[One or two sentences about today's work.]"}`,
  ].join("\n");

  async function copy() {
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="max-h-[92vh] w-full max-w-4xl overflow-y-auto rounded-[22px] bg-white p-6 shadow-2xl"
      >
        <div className="mb-5 flex items-center justify-between">
          <h2 className="text-[28px] font-bold tracking-tight">Daily Work Report</h2>
          <button
            onClick={onClose}
            aria-label="Close"
            className="rounded-full bg-[#f2f2f7] px-3 py-1 text-[#8e8e93] hover:bg-[#e5e5ea]"
          >
            ✕
          </button>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          <div className="space-y-4">
            <div>
              <label className={label}>Your name</label>
              <input
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  localStorage.setItem("reportName", e.target.value);
                }}
                className={field}
                placeholder="Name"
              />
            </div>
            <div>
              <label className={label}>Results / achievements</label>
              <textarea rows={2} value={results} onChange={(e) => setResults(e.target.value)} className={field} />
            </div>
            <div>
              <label className={label}>Reason for pending tasks</label>
              <textarea rows={2} value={reason} onChange={(e) => setReason(e.target.value)} className={field} />
            </div>
            <div>
              <label className={label}>Challenges / support needed</label>
              <textarea rows={2} value={challenges} onChange={(e) => setChallenges(e.target.value)} className={field} />
            </div>
            <div>
              <label className={label}>Tomorrow&apos;s priorities (one per line)</label>
              <textarea rows={3} value={tomorrow} onChange={(e) => setTomorrow(e.target.value)} className={field} />
            </div>
            <div>
              <label className={label}>Daily summary</label>
              <textarea rows={2} value={summary} onChange={(e) => setSummary(e.target.value)} className={field} />
            </div>
          </div>

          <div className="flex flex-col">
            <label className={label}>Preview</label>
            <pre className="flex-1 overflow-auto rounded-xl bg-[#f2f2f7] p-4 font-sans text-[14px] leading-relaxed whitespace-pre-wrap">
              {text}
            </pre>
            <button
              onClick={copy}
              className="mt-3 rounded-xl bg-[#007aff] py-2.5 text-[15px] font-semibold text-white transition hover:bg-[#0a84ff] active:scale-[0.99]"
            >
              {copied ? "Copied ✓" : "Copy report"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
