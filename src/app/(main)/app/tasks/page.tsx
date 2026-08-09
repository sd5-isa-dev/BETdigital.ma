import { ListChecksIcon, CheckCircleIcon, CircleDotIcon, ClockIcon } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { StatCard } from "@/components/dashboard/stat-card";
import { SearchInput } from "@/components/dashboard/search-input";
import { DataPagination } from "@/components/dashboard/pagination";
import { EmptyState } from "@/components/dashboard/empty-state";
import { NewTaskDialog } from "@/components/dashboard/new-task-dialog";
import { TaskStatusSelect } from "@/components/dashboard/task-status-select";
import { PriorityBadge } from "@/components/dashboard/badges";
import { UpcomingTasksList } from "@/components/dashboard/upcoming-list";
import { ActivityFeed } from "@/components/dashboard/activity-feed";
import { requireWorkspaceContext } from "@/lib/workspace";
import { getTasks, getTaskStats } from "@/lib/data/tasks";
import { getUpcomingTasks } from "@/lib/data/dashboard";
import { getRecentActivity } from "@/lib/data/activity";
import { formatDate, initialsOf } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

const PAGE_SIZE = 8;

export default async function TasksPage({
  searchParams,
}: {
  searchParams: { page?: string; search?: string };
}) {
  const { workspace } = await requireWorkspaceContext();
  const page = Number(searchParams.page ?? "1") || 1;
  const search = searchParams.search ?? "";
  const supabase = createClient();

  const [{ tasks, total }, stats, upcoming, activity, { data: projects }, { data: members }] = await Promise.all([
    getTasks(workspace.id, { page, pageSize: PAGE_SIZE, search }),
    getTaskStats(workspace.id),
    getUpcomingTasks(workspace.id, 3),
    getRecentActivity(workspace.id, 5),
    supabase.from("projects").select("id, name").eq("workspace_id", workspace.id).order("name"),
    supabase
      .from("workspace_members")
      .select("id, job_title, profile:profiles(full_name)")
      .eq("workspace_id", workspace.id),
  ]);

  const memberOptions = (members ?? []).map((m: any) => ({
    id: m.id,
    label: (Array.isArray(m.profile) ? m.profile[0]?.full_name : m.profile?.full_name) ?? m.job_title ?? "Membre",
  }));

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Tâches</h1>
          <p className="mt-1 text-muted-foreground">Suivez, assignez et gérez toutes les tâches de vos projets.</p>
        </div>
        <div className="flex items-center gap-2">
          <SearchInput placeholder="Rechercher une tâche" />
          <NewTaskDialog workspaceId={workspace.id} projects={projects ?? []} members={memberOptions} />
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="space-y-4">
          <Card>
            <CardContent className="p-0">
              {tasks.length === 0 ? (
                <div className="p-6">
                  <EmptyState icon={ListChecksIcon} title="Aucune tâche" description="Créez votre première tâche pour commencer." />
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-border text-left text-muted-foreground">
                        <th className="p-4 font-medium">Tâche</th>
                        <th className="p-4 font-medium">Projet</th>
                        <th className="p-4 font-medium">Assigné à</th>
                        <th className="p-4 font-medium">Statut</th>
                        <th className="p-4 font-medium">Priorité</th>
                        <th className="p-4 font-medium">Échéance</th>
                      </tr>
                    </thead>
                    <tbody>
                      {tasks.map((task) => (
                        <tr key={task.id} className="border-b border-border last:border-0">
                          <td className="p-4">
                            <p className="font-medium">{task.title}</p>
                            {task.description && (
                              <p className="text-xs text-muted-foreground truncate max-w-[220px]">{task.description}</p>
                            )}
                          </td>
                          <td className="p-4 text-muted-foreground">{task.project?.name ?? "—"}</td>
                          <td className="p-4">
                            {task.assignee ? (
                              <div className="flex items-center gap-2">
                                <Avatar className="h-7 w-7">
                                  <AvatarImage src={task.assignee.profile?.avatar_url ?? undefined} />
                                  <AvatarFallback className="text-xs">
                                    {initialsOf(task.assignee.profile?.full_name)}
                                  </AvatarFallback>
                                </Avatar>
                                <div>
                                  <p className="text-sm">{task.assignee.profile?.full_name ?? "Membre"}</p>
                                  <p className="text-xs text-muted-foreground">{task.assignee.job_title}</p>
                                </div>
                              </div>
                            ) : (
                              <span className="text-muted-foreground">Non assignée</span>
                            )}
                          </td>
                          <td className="p-4">
                            <TaskStatusSelect taskId={task.id} status={task.status} />
                          </td>
                          <td className="p-4">
                            <PriorityBadge priority={task.priority} />
                          </td>
                          <td className="p-4 text-muted-foreground">{formatDate(task.due_date)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
          <DataPagination page={page} pageSize={PAGE_SIZE} total={total} itemLabel="tâches" />
        </div>

        <div className="space-y-4">
          <Card>
            <CardContent className="p-4">
              <p className="mb-3 font-medium">Aperçu des tâches</p>
              <div className="grid grid-cols-2 gap-3">
                <MiniStat icon={ListChecksIcon} label="Total" value={stats.total} />
                <MiniStat icon={CheckCircleIcon} label="Terminées" value={stats.done} />
                <MiniStat icon={CircleDotIcon} label="En cours" value={stats.inProgress} />
                <MiniStat icon={ClockIcon} label="À faire" value={stats.todo} />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <p className="mb-3 font-medium">Échéances à venir</p>
              <UpcomingTasksList tasks={upcoming} />
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <p className="mb-3 font-medium">Activité récente</p>
              <ActivityFeed entries={activity} emptyLabel="Aucune activité récente." />
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

function MiniStat({ icon: Icon, label, value }: { icon: typeof ListChecksIcon; label: string; value: number }) {
  return (
    <div className="rounded-md border border-border p-3">
      <Icon className="h-4 w-4 text-primary" />
      <p className="mt-1.5 text-lg font-semibold">{value}</p>
      <p className="text-xs text-muted-foreground">{label}</p>
    </div>
  );
}
