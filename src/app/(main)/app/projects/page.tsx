import Link from "next/link";
import { BriefcaseIcon, ListChecksIcon, FileIcon, UsersIcon, UserIcon } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { SearchInput } from "@/components/dashboard/search-input";
import { DataPagination } from "@/components/dashboard/pagination";
import { EmptyState } from "@/components/dashboard/empty-state";
import { NewProjectDialog } from "@/components/dashboard/new-project-dialog";
import { ProjectStatusBadge } from "@/components/dashboard/badges";
import { Progress } from "@/components/ui/progress";
import { requireWorkspaceContext } from "@/lib/workspace";
import { getProjects } from "@/lib/data/projects";
import { formatDate } from "@/lib/format";
import { phaseInfo } from "@/constants/phases";

const PAGE_SIZE = 8;

export default async function ProjectsPage({
  searchParams,
}: {
  searchParams: { page?: string; search?: string };
}) {
  const { workspace } = await requireWorkspaceContext();
  const page = Number(searchParams.page ?? "1") || 1;
  const search = searchParams.search ?? "";

  const { projects, total } = await getProjects(workspace.id, { page, pageSize: PAGE_SIZE, search });

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Projets</h1>
          <p className="mt-1 text-muted-foreground">Suivez l&apos;ensemble de vos projets en un coup d&apos;œil.</p>
        </div>
        <div className="flex items-center gap-2">
          <SearchInput placeholder="Rechercher un projet" />
          <NewProjectDialog workspaceId={workspace.id} />
        </div>
      </div>

      {projects.length === 0 ? (
        <EmptyState
          icon={BriefcaseIcon}
          title="Aucun projet"
          description="Créez votre premier projet pour commencer à y attacher plans, documents et tâches."
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {projects.map((project) => (
            <Link key={project.id} href={`/app/projects/${project.id}`}>
              <Card className="h-full transition-colors hover:border-primary/50">
                <CardContent className="p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      {project.reference && <p className="text-xs text-muted-foreground">{project.reference}</p>}
                      <p className="truncate font-medium">{project.name}</p>
                      {project.client && <p className="truncate text-sm text-muted-foreground">{project.client}</p>}
                    </div>
                    <ProjectStatusBadge status={project.status} />
                  </div>

                  {project.is_client_submitted && project.phase !== "delivered" && (
                    <div className="mt-3 flex items-center gap-2">
                      <span className="rounded-md bg-primary/15 px-2 py-1 text-[11px] font-medium text-primary">
                        Étape {phaseInfo(project.phase).step}/5 — {phaseInfo(project.phase).label}
                      </span>
                      {!project.assigned_technician_id && (
                        <span className="flex items-center gap-1 rounded-md bg-orange-500/15 px-2 py-1 text-[11px] font-medium text-orange-400">
                          <UserIcon className="h-3 w-3" />
                          Non assigné
                        </span>
                      )}
                    </div>
                  )}

                  <div className="mt-4">
                    <div className="flex items-center justify-between text-xs text-muted-foreground">
                      <span>Avancement</span>
                      <span>{project.progress}%</span>
                    </div>
                    <Progress value={project.progress} className="mt-1.5 h-1.5" />
                  </div>

                  <div className="mt-4 flex items-center justify-between text-xs text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <UsersIcon className="h-3.5 w-3.5" />
                      {project.member_count ?? 0}
                    </span>
                    <span className="flex items-center gap-1">
                      <ListChecksIcon className="h-3.5 w-3.5" />
                      {project.task_count ?? 0}
                    </span>
                    <span className="flex items-center gap-1">
                      <FileIcon className="h-3.5 w-3.5" />
                      {project.document_count ?? 0}
                    </span>
                    <span>{formatDate(project.end_date)}</span>
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}

      <DataPagination page={page} pageSize={PAGE_SIZE} total={total} itemLabel="projets" />
    </div>
  );
}
