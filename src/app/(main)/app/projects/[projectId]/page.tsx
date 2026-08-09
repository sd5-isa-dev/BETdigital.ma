import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeftIcon } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Progress } from "@/components/ui/progress";
import { ProjectStatusBadge, RoleBadge, TaskStatusBadge, PriorityBadge } from "@/components/dashboard/badges";
import { UploadDialog } from "@/components/dashboard/upload-dialog";
import { DocumentRowMenu } from "@/components/dashboard/document-row-menu";
import { PlanStarButton } from "@/components/dashboard/plan-star-button";
import { NewTaskDialog } from "@/components/dashboard/new-task-dialog";
import { TaskStatusSelect } from "@/components/dashboard/task-status-select";
import { AddProjectMemberButton } from "@/components/dashboard/add-project-member-button";
import { EmptyState } from "@/components/dashboard/empty-state";
import { FileTypeIcon } from "@/components/dashboard/file-icon";
import { FileIcon, FileTextIcon, ListChecksIcon, UsersIcon } from "lucide-react";
import { requireWorkspaceContext } from "@/lib/workspace";
import { getAssignableMembers, getProjectById, getProjectMembers } from "@/lib/data/projects";
import { getDocuments } from "@/lib/data/documents";
import { getPlans } from "@/lib/data/plans";
import { getTasks } from "@/lib/data/tasks";
import { formatDate, formatFileSize, formatRelativeTime, initialsOf } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

export default async function ProjectDetailPage({ params }: { params: { projectId: string } }) {
  const { workspace } = await requireWorkspaceContext();
  const project = await getProjectById(params.projectId);

  if (!project || project.workspace_id !== workspace.id) {
    notFound();
  }

  const supabase = createClient();

  const [projectMembers, assignableMembers, { documents }, { plans }, { tasks }, { data: allMembers }] = await Promise.all([
    getProjectMembers(project.id),
    getAssignableMembers(workspace.id, project.id),
    getDocuments(workspace.id, { projectId: project.id, pageSize: 20 }),
    getPlans(workspace.id, { projectId: project.id, pageSize: 20 }),
    getTasks(workspace.id, { projectId: project.id, pageSize: 20 }),
    supabase.from("workspace_members").select("id, job_title, profile:profiles(full_name)").eq("workspace_id", workspace.id),
  ]);

  const memberOptions = (allMembers ?? []).map((m: any) => ({
    id: m.id,
    label: (Array.isArray(m.profile) ? m.profile[0]?.full_name : m.profile?.full_name) ?? m.job_title ?? "Membre",
  }));

  return (
    <div className="space-y-6">
      <Link href="/app/projects" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeftIcon className="h-4 w-4" />
        Retour aux projets
      </Link>

      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-semibold tracking-tight">{project.name}</h1>
            <ProjectStatusBadge status={project.status} />
          </div>
          {project.reference && <p className="mt-1 text-sm text-muted-foreground">{project.reference}</p>}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <Tabs defaultValue="documents">
          <TabsList>
            <TabsTrigger value="overview">Aperçu</TabsTrigger>
            <TabsTrigger value="documents">Documents</TabsTrigger>
            <TabsTrigger value="plans">Plans</TabsTrigger>
            <TabsTrigger value="tasks">Tâches</TabsTrigger>
            <TabsTrigger value="team">Équipe</TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="mt-4 space-y-4">
            <Card>
              <CardContent className="p-4 space-y-4">
                <div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">Avancement global</span>
                    <span className="font-medium">{project.progress}%</span>
                  </div>
                  <Progress value={project.progress} className="mt-2 h-2" />
                </div>
                <div className="grid grid-cols-2 gap-4 text-sm sm:grid-cols-4">
                  <Stat label="Documents" value={documents.length} />
                  <Stat label="Plans" value={plans.length} />
                  <Stat label="Tâches" value={tasks.length} />
                  <Stat label="Membres" value={projectMembers.length} />
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="documents" className="mt-4 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium">Upload de plans</p>
                <p className="text-sm text-muted-foreground">Ajoutez de nouveaux plans et documents techniques</p>
              </div>
              <UploadDialog kind="documents" workspaceId={workspace.id} projects={[{ id: project.id, name: project.name }]} defaultProjectId={project.id} triggerLabel="Ajouter" />
            </div>

            {documents.length === 0 ? (
              <EmptyState icon={FileIcon} title="Aucun document" description="Ajoutez le premier document de ce projet." />
            ) : (
              <Card>
                <CardContent className="divide-y divide-border p-0">
                  {documents.map((doc) => (
                    <div key={doc.id} className="flex items-center gap-3 p-4">
                      <FileTypeIcon fileType={doc.file_type} />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium">{doc.name}</p>
                        <p className="text-xs text-muted-foreground">
                          {doc.file_type} • {formatFileSize(doc.size_bytes)} • Ajouté {formatRelativeTime(doc.created_at)}
                        </p>
                      </div>
                      <span className="hidden text-sm text-muted-foreground sm:block">{doc.uploader?.full_name ?? "—"}</span>
                      <DocumentRowMenu documentId={doc.id} storagePath={doc.storage_path} />
                    </div>
                  ))}
                </CardContent>
              </Card>
            )}
          </TabsContent>

          <TabsContent value="plans" className="mt-4 space-y-4">
            <div className="flex justify-end">
              <UploadDialog kind="plans" workspaceId={workspace.id} projects={[{ id: project.id, name: project.name }]} defaultProjectId={project.id} triggerLabel="Ajouter un plan" />
            </div>
            {plans.length === 0 ? (
              <EmptyState icon={FileTextIcon} title="Aucun plan" description="Ajoutez le premier plan de ce projet." />
            ) : (
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
                {plans.map((plan) => (
                  <Card key={plan.id} className="overflow-hidden">
                    <div className="relative aspect-[4/3] bg-muted flex items-center justify-center">
                      <FileTextIcon className="h-8 w-8 text-muted-foreground" />
                      <PlanStarButton planId={plan.id} isStarred={plan.is_starred} />
                    </div>
                    <CardContent className="p-3">
                      <p className="truncate text-sm font-medium">{plan.name}</p>
                      <p className="mt-1 text-xs text-muted-foreground">{formatFileSize(plan.size_bytes)}</p>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="tasks" className="mt-4 space-y-4">
            <div className="flex justify-end">
              <NewTaskDialog workspaceId={workspace.id} projects={[{ id: project.id, name: project.name }]} members={memberOptions} />
            </div>
            {tasks.length === 0 ? (
              <EmptyState icon={ListChecksIcon} title="Aucune tâche" description="Créez la première tâche de ce projet." />
            ) : (
              <Card>
                <CardContent className="divide-y divide-border p-0">
                  {tasks.map((task) => (
                    <div key={task.id} className="flex items-center gap-3 p-4">
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium">{task.title}</p>
                        <p className="text-xs text-muted-foreground">Échéance : {formatDate(task.due_date)}</p>
                      </div>
                      <PriorityBadge priority={task.priority} />
                      <TaskStatusSelect taskId={task.id} status={task.status} />
                    </div>
                  ))}
                </CardContent>
              </Card>
            )}
          </TabsContent>

          <TabsContent value="team" className="mt-4 space-y-4">
            <div className="flex justify-end">
              <AddProjectMemberButton
                projectId={project.id}
                assignableMembers={assignableMembers.map((m) => ({
                  id: m.id,
                  name: m.profile?.full_name ?? "Membre",
                  jobTitle: m.job_title,
                }))}
              />
            </div>
            {projectMembers.length === 0 ? (
              <EmptyState icon={UsersIcon} title="Aucun membre assigné" description="Ajoutez des membres de l'équipe à ce projet." />
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">
                {projectMembers.map((member) => (
                  <Card key={member.id}>
                    <CardContent className="flex items-center gap-3 p-4">
                      <Avatar className="h-9 w-9">
                        <AvatarImage src={member.profile?.avatar_url ?? undefined} />
                        <AvatarFallback>{initialsOf(member.profile?.full_name)}</AvatarFallback>
                      </Avatar>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium">{member.profile?.full_name ?? "Membre"}</p>
                        <p className="truncate text-xs text-muted-foreground">{member.job_title ?? "—"}</p>
                      </div>
                      <RoleBadge role={member.role} />
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>

        <div className="space-y-4">
          <Card>
            <CardContent className="p-4">
              <p className="mb-3 font-medium">Informations du projet</p>
              <dl className="space-y-3 text-sm">
                <InfoRow label="Client" value={project.client ?? "—"} />
                <InfoRow label="Localisation" value={project.location ?? "—"} />
                <InfoRow label="Date de début" value={formatDate(project.start_date)} />
                <InfoRow label="Date de fin prévue" value={formatDate(project.end_date)} />
              </dl>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="mb-3 flex items-center justify-between">
                <p className="font-medium">Membres de l&apos;équipe</p>
                <Link href="#team" className="text-xs text-primary hover:underline">
                  Voir toute l&apos;équipe
                </Link>
              </div>
              <div className="space-y-3">
                {projectMembers.slice(0, 4).map((member) => (
                  <div key={member.id} className="flex items-center gap-2.5">
                    <Avatar className="h-8 w-8">
                      <AvatarImage src={member.profile?.avatar_url ?? undefined} />
                      <AvatarFallback className="text-xs">{initialsOf(member.profile?.full_name)}</AvatarFallback>
                    </Avatar>
                    <div className="min-w-0">
                      <p className="truncate text-sm">{member.profile?.full_name ?? "Membre"}</p>
                      <p className="truncate text-xs text-muted-foreground">{member.job_title ?? "—"}</p>
                    </div>
                  </div>
                ))}
                {projectMembers.length === 0 && <p className="text-sm text-muted-foreground">Aucun membre assigné.</p>}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="font-medium">{value}</dd>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-md border border-border p-3">
      <p className="text-lg font-semibold">{value}</p>
      <p className="text-xs text-muted-foreground">{label}</p>
    </div>
  );
}
