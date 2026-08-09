import Link from "next/link";
import { CalendarIcon } from "lucide-react";
import { formatShortDate } from "@/lib/format";
import type { Task } from "@/types";

export function UpcomingTasksList({ tasks }: { tasks: Task[] }) {
  if (tasks.length === 0) {
    return <p className="text-sm text-muted-foreground py-6 text-center">Aucune échéance à venir.</p>;
  }

  return (
    <ul className="space-y-3">
      {tasks.map((task) => {
        const { day, month } = formatShortDate(task.due_date);
        return (
          <li key={task.id}>
            <Link
              href="/app/tasks"
              className="flex items-center gap-3 rounded-md p-1.5 -m-1.5 hover:bg-accent/40 transition-colors"
            >
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-muted text-muted-foreground">
                <CalendarIcon className="h-4 w-4" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium truncate">{task.title}</p>
                {task.project && <p className="text-xs text-muted-foreground truncate">{task.project.name}</p>}
              </div>
              <div className="shrink-0 rounded-md bg-primary/10 px-2 py-1 text-center leading-none">
                <p className="text-xs font-semibold text-primary">{day}</p>
                <p className="text-[10px] text-primary/80">{month}</p>
              </div>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
