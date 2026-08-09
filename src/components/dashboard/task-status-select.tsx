"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { updateTaskStatusAction } from "@/lib/actions/tasks";
import type { TaskStatus } from "@/types";

const STATUS_OPTIONS: { value: TaskStatus; label: string }[] = [
  { value: "todo", label: "À faire" },
  { value: "planned", label: "Planifiée" },
  { value: "in_progress", label: "En cours" },
  { value: "done", label: "Terminée" },
];

const STATUS_TRIGGER_CLASS: Record<TaskStatus, string> = {
  todo: "bg-muted text-muted-foreground border-transparent",
  planned: "bg-primary/15 text-primary border-transparent",
  in_progress: "bg-blue-500/15 text-blue-400 border-transparent",
  done: "bg-emerald-500/15 text-emerald-400 border-transparent",
};

export function TaskStatusSelect({ taskId, status }: { taskId: string; status: TaskStatus }) {
  const [isPending, startTransition] = useTransition();

  function handleChange(value: string) {
    startTransition(async () => {
      const result = await updateTaskStatusAction(taskId, value as TaskStatus);
      if (result.error) toast.error(result.error);
    });
  }

  return (
    <Select value={status} onValueChange={handleChange} disabled={isPending}>
      <SelectTrigger className={`h-8 w-[140px] text-xs font-medium ${STATUS_TRIGGER_CLASS[status]}`}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {STATUS_OPTIONS.map((opt) => (
          <SelectItem key={opt.value} value={opt.value}>
            {opt.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
