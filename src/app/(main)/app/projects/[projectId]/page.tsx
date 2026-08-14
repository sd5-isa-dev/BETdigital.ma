import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeftIcon } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
import { PhaseTracker } from "@/components/dashboard/phase-tracker";
import { PhaseSelect } from "@/components/dashboard/phase-select";
import { AssignTechnicianSelect } from "@/components/dashboard/assign-technician-select";
import { VisibilityToggle } from "@/components/dashboard/visibility-toggle";
import { ChatPanel } from "@/components/dashboard/chat-panel";
import { FileIcon, FileTextIcon, ListChecksIcon, MessageSquareIcon, UsersIcon } from "lucide-react";
import { requireWorkspaceContext } from "@/lib/workspace";
import { getAssignableMembers, getAssignableTechnicians, getProjectById, getProjectMembers } from "@/lib/data/projects";
import { getDocuments } from "@/lib/data/documents";
import { getPlans } from "@/lib/data/plans";
import { getTasks } from "@/lib/data/tasks";
import { getProjectMessages } from "@/lib/data/messages";
import { formatDate, formatFileSize, formatRelativeTime, initialsOf } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

export default async function ProjectDetailPage({ params }: { params: { projectId: string } }) {
  const { workspace, member } = await requireWorkspaceContext();
  const project = await getProjectById(params.projectId);

  if (!project || project.workspace_id !== workspace.id) {
    notFound();
  }

  const supabase = createClient();
  const isAdmin = member.role === "admin";

  const [
    projectMembers,
    assignableMembers,
    { documents },
    { plans },
    { tasks },
    { data: allMembers },
    technicians,
    messages,
    {
      data: { user },
    },
  ] = await Promise.all([
    getProjectMembers(project.id),
    getAssignableMembers(workspace.id, project.id),
    getDocuments(workspace.id, { projectId: project.id, pageSize: 20 }),
    getPlans(workspace.id, { projectId: project.id, pageSize: 20 }),
    getTasks(workspace.id, { projectId: project.id, pageSize: 20 }),
    supabase.from("workspace_members").select("id, job_title, profile:profiles(full_name)").eq("workspace_id", workspace.id),
    getAssignableTechnicians(workspace.id),
    getProjectMessages(project.id),
    supabase.auth.getUser(),
  ]);

  const memberOptions = (allMembers ?? []).map((m: any) => ({
    id: m.id,
    label: (Array.isArray(m.profile) ? m.profile[0]?.full_name : m.profile?.full_name) ?? m.job_title ?? "Membre",
  }));

  const technicianProfile = project.assigned_technician?.profile ?? null;
  const participants: Record<string, { full_name: string | null; avatar_url: string | null }> = {};
  if (technicianProfile) participants[technicianProfile.id] = technicianProfile;
  if (project.owning_client) participants[project.owning_client.id] = project.owning_client;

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
            <TabsTrigger value="discussion">Discussion</TabsTrigger>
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

            {project.owning_client && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Suivi client</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <PhaseTracker currentPhase={project.phase} />
                  <div className="border-t border-border pt-4">
                    <p className="mb-2 text-sm text-muted-foreground">Faire avancer la phase</p>
                    <PhaseSelect projectId={project.id} currentPhase={project.phase} />
                  </div>
                </CardContent>
              </Card>
            )}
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
                      {project.owning_client && (
                        <VisibilityToggle kind="document" id={doc.id} visible={doc.visible_to_client} />
                      )}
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
                      {project.owning_client && (
                        <div className="absolute top-2 left-2">
                          <VisibilityToggle kind="plan" id={plan.id} visible={plan.visible_to_client} />
                        </div>
                      )}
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

          <TabsContent value="discussion" className="mt-4">
            <Card>
              <CardContent className="p-4">
                {project.owning_client ? (
                  <ChatPanel
                    projectId={project.id}
                    currentUserId={user?.id ?? ""}
                    senderRole="team"
                    initialMessages={messages}
                    participants={participants}
                    emptyLabel="Aucun message avec le client pour le moment."
                  />
                ) : (
                  <EmptyState
                    icon={MessageSquareIcon}
                    title="Aucun client rattaché"
                    description="Ce projet n'a pas été soumis via l'espace client — pas de conversation disponible."
                  />
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        <div className="space-y-4">
          {project.owning_client && (
            <Card>
              <CardContent className="p-4">
                <p className="mb-3 font-medium">Client</p>
                <div className="flex items-center gap-2.5">
                  <Avatar className="h-9 w-9">
                    <AvatarImage src={project.owning_client.avatar_url ?? undefined} />
                    <AvatarFallback>{initialsOf(project.owning_client.full_name)}</AvatarFallback>
                  </Avatar>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{project.owning_client.full_name ?? "Client"}</p>
                    {project.client && <p className="truncate text-xs text-muted-foreground">{project.client}</p>}
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {isAdmin && project.owning_client && (
            <Card>
              <CardContent className="p-4">
                <p className="mb-3 font-medium">Technicien assigné</p>
                <AssignTechnicianSelect
                  projectId={project.id}
                  currentTechnicianId={project.assigned_technician_id}
                  technicians={technicians.map((t) => ({ id: t.id, label: t.profile?.full_name ?? t.job_title ?? "Membre" }))}
                />
              </CardContent>
            </Card>
          )}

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
