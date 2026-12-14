import { prisma } from "@/lib/prisma";
import { addTask } from "./actions";
import TaskList from "./task-list";

export const dynamic = "force-dynamic";

export default async function Home() {
  const tasks = await prisma.task.findMany({
    orderBy: [{ done: "asc" }, { createdAt: "desc" }],
    include: { timeEntries: true },
  });

  const data = tasks.map((t) => ({
    id: t.id,
    title: t.title,
    done: t.done,
    // Closed time in ms, plus the start of the running entry (if any)
    trackedMs: t.timeEntries.reduce(
      (sum, e) =>
        e.endedAt ? sum + (e.endedAt.getTime() - e.startedAt.getTime()) : sum,
      0,
    ),
    runningSince:
      t.timeEntries.find((e) => !e.endedAt)?.startedAt.getTime() ?? null,
  }));

  return (
    <main className="mx-auto max-w-2xl p-6">
      <h1 className="mb-6 text-3xl font-bold">My Tasks</h1>
      <form action={addTask} className="mb-6 flex gap-2">
        <input
          name="title"
          required
          placeholder="What are you working on?"
          className="flex-1 rounded border border-zinc-400 bg-transparent px-3 py-2"
        />
        <button className="rounded bg-blue-600 px-4 py-2 text-white hover:bg-blue-700">
          Add
        </button>
      </form>
      <TaskList tasks={data} />
    </main>
  );
}
