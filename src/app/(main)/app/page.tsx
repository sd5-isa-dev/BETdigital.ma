import { BriefcaseIcon, CheckSquareIcon, FileIcon, UsersIcon } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StatCard } from "@/components/dashboard/stat-card";
import { ActivityFeed } from "@/components/dashboard/activity-feed";
import { ProjectProgressList } from "@/components/dashboard/progress-list";
import { UpcomingTasksList } from "@/components/dashboard/upcoming-list";
import { StorageDonut } from "@/components/dashboard/storage-donut";
import { requireWorkspaceContext } from "@/lib/workspace";
import { getDashboardStats, getProjectProgress, getUpcomingTasks } from "@/lib/data/dashboard";
import { getRecentActivity } from "@/lib/data/activity";
import { getStorageUsage } from "@/lib/data/storage";
import { createClient } from "@/lib/supabase/server";

export default async function DashboardPage() {
  const { workspace, member } = await requireWorkspaceContext();
  const supabase = createClient();

  const [stats, projects, upcomingTasks, activity, storageUsage, { data: profile }] = await Promise.all([
    getDashboardStats(workspace.id),
    getProjectProgress(workspace.id),
    getUpcomingTasks(workspace.id),
    getRecentActivity(workspace.id),
    getStorageUsage(workspace.id),
    supabase.from("profiles").select("full_name").eq("id", member.user_id).single(),
  ]);

  const firstName = profile?.full_name?.split(" ")[0] ?? "";

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Bonjour {firstName} 👋</h1>
        <p className="mt-1 text-muted-foreground">Voici ce qui se passe sur vos projets aujourd&apos;hui.</p>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard
          icon={BriefcaseIcon}
          label="Projets actifs"
          value={stats.activeProjects}
          delta={stats.activeProjectsAddedThisMonth > 0 ? `+${stats.activeProjectsAddedThisMonth} ce mois-ci` : undefined}
        />
        <StatCard
          icon={CheckSquareIcon}
          label="Tâches en cours"
          value={stats.tasksInProgress}
          delta={stats.tasksAddedThisWeek > 0 ? `+${stats.tasksAddedThisWeek} depuis la semaine dernière` : undefined}
        />
        <StatCard
          icon={FileIcon}
          label="Documents"
          value={stats.documentsTotal}
          delta={stats.documentsAddedThisMonth > 0 ? `+${stats.documentsAddedThisMonth} ce mois-ci` : undefined}
        />
        <StatCard
          icon={UsersIcon}
          label="Membres de l'équipe"
          value={stats.membersTotal}
          delta={stats.membersAddedRecently > 0 ? `+${stats.membersAddedRecently} nouveau` : undefined}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-base">Activité récente</CardTitle>
          </CardHeader>
          <CardContent>
            <ActivityFeed entries={activity} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-base">Avancement des projets</CardTitle>
          </CardHeader>
          <CardContent>
            <ProjectProgressList projects={projects} />
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Tâches à venir</CardTitle>
          </CardHeader>
          <CardContent>
            <UpcomingTasksList tasks={upcomingTasks} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Stockage du workspace</CardTitle>
          </CardHeader>
          <CardContent>
            <StorageDonut usage={storageUsage} limitGo={workspace.storage_limit_gb} />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
