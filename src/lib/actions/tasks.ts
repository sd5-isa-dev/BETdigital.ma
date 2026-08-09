"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import type { ActionResult } from "@/lib/actions/auth";
import type { TaskPriority, TaskStatus } from "@/types";

export interface CreateTaskInput {
  workspaceId: string;
  title: string;
  description?: string;
  projectId?: string;
  assigneeId?: string;
  priority?: TaskPriority;
  status?: TaskStatus;
  dueDate?: string;
}

export async function createTaskAction(input: CreateTaskInput): Promise<ActionResult> {
  if (!input.title.trim()) return { error: "Le titre de la tâche est requis." };

  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { error } = await supabase.from("tasks").insert({
    workspace_id: input.workspaceId,
    title: input.title.trim(),
    description: input.description?.trim() || null,
    project_id: input.projectId || null,
    assignee_id: input.assigneeId || null,
    priority: input.priority ?? "medium",
    status: input.status ?? "todo",
    due_date: input.dueDate || null,
    created_by: user?.id ?? null,
  });

  if (error) {
    return {
      error: error.message.includes("row-level security")
        ? "Vous n'avez pas les droits pour créer une tâche."
        : error.message,
    };
  }

  revalidatePath("/app/tasks");
  revalidatePath("/app");
  return {};
}

export async function updateTaskStatusAction(taskId: string, status: TaskStatus): Promise<ActionResult> {
  const supabase = createClient();
  const { error } = await supabase.from("tasks").update({ status }).eq("id", taskId);

  if (error) return { error: "Vous n'avez pas les droits pour modifier cette tâche." };

  revalidatePath("/app/tasks");
  revalidatePath("/app");
  return {};
}

export async function deleteTaskAction(taskId: string): Promise<ActionResult> {
  const supabase = createClient();
  const { error } = await supabase.from("tasks").delete().eq("id", taskId);

  if (error) return { error: "Impossible de supprimer cette tâche." };

  revalidatePath("/app/tasks");
  return {};
}
