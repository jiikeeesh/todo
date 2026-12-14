"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";

export async function addTask(formData: FormData) {
  const title = String(formData.get("title") ?? "").trim();
  if (!title) return;
  const type = String(formData.get("type") ?? "Work");
  await prisma.task.create({ data: { title, type } });
  revalidatePath("/");
}

export async function toggleTask(id: number) {
  const task = await prisma.task.findUnique({ where: { id } });
  if (!task) return;
  const done = !task.done;
  await prisma.timeEntry.updateMany({
    where: { taskId: id, endedAt: null },
    data: { endedAt: new Date() },
  });
  await prisma.task.update({
    where: { id },
    data: { done, completedAt: done ? new Date() : null },
  });
  revalidatePath("/");
}

export async function deleteTask(id: number) {
  await prisma.task.delete({ where: { id } });
  revalidatePath("/");
}

// Only one timer runs at a time: starting one stops any other.
export async function startTimer(taskId: number) {
  await prisma.timeEntry.updateMany({
    where: { endedAt: null },
    data: { endedAt: new Date() },
  });
  await prisma.timeEntry.create({ data: { taskId } });
  revalidatePath("/");
}

export async function stopTimer(taskId: number) {
  await prisma.timeEntry.updateMany({
    where: { taskId, endedAt: null },
    data: { endedAt: new Date() },
  });
  revalidatePath("/");
}
