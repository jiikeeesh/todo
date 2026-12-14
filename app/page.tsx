import { Suspense } from "react";
import { connection } from "next/server";
import { prisma } from "@/lib/prisma";
import TaskList from "./task-list";

async function Tasks() {
  await connection(); // opt into request-time rendering (we use the current date)
  const tasks = await prisma.task.findMany({
    orderBy: { createdAt: "desc" },
    include: { timeEntries: true },
  });

  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);
  const dayStart = startOfDay.getTime();

  const data = tasks.map((t) => ({
    id: t.id,
    title: t.title,
    type: t.type,
    done: t.done,
    completedAt: t.completedAt?.getTime() ?? null,
    todayMs: t.timeEntries.reduce(
      (sum, e) =>
        e.endedAt && e.endedAt.getTime() > dayStart
          ? sum + (e.endedAt.getTime() - Math.max(e.startedAt.getTime(), dayStart))
          : sum,
      0,
    ),
    lastStartedAt:
      t.timeEntries.length > 0
        ? Math.max(...t.timeEntries.map((e) => e.startedAt.getTime()))
        : null,
    // Closed time in ms, plus the start of the running entry (if any)
    trackedMs: t.timeEntries.reduce(
      (sum, e) =>
        e.endedAt ? sum + (e.endedAt.getTime() - e.startedAt.getTime()) : sum,
      0,
    ),
    runningSince:
      t.timeEntries.find((e) => !e.endedAt)?.startedAt.getTime() ?? null,
  }));

  return <TaskList tasks={data} />;
}

function Skeleton() {
  return (
    <div className="space-y-4 p-6">
      {[0, 1, 2].map((i) => (
        <div key={i} className="h-12 animate-pulse rounded-2xl bg-black/5" />
      ))}
    </div>
  );
}

export default function Home() {
  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-10">
      <Suspense fallback={<Skeleton />}>
        <Tasks />
      </Suspense>
    </main>
  );
}
