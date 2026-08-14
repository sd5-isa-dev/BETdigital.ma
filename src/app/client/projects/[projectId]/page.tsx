import { notFound } from "next/navigation";
import Container from "@/components/global/container";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { PhaseTracker } from "@/components/dashboard/phase-tracker";
import { ChatPanel } from "@/components/dashboard/chat-panel";
import { FileTypeIcon } from "@/components/dashboard/file-icon";
import { ClientUploadDropzone } from "@/components/client-portal/client-upload-dropzone";
import { ClientDownloadButton } from "@/components/client-portal/client-download-button";
import { requireClientUser } from "@/lib/workspace";
import { getClientProjectById, getSharedDocuments, getSharedPlans } from "@/lib/data/client-portal";
import { getProjectMessages } from "@/lib/data/messages";
import { formatFileSize, initialsOf } from "@/lib/format";

export default async function ClientProjectDetailPage({ params }: { params: { projectId: string } }) {
  const { profile } = await requireClientUser();
  const project = await getClientProjectById(params.projectId);
  if (!project) notFound();

  const [documents, plans, messages] = await Promise.all([
    getSharedDocuments(project.id),
    getSharedPlans(project.id),
    getProjectMessages(project.id),
  ]);

  const technicianProfile = project.assigned_technician?.profile ?? null;
  const participants: Record<string, { full_name: string | null; avatar_url: string | null }> = {
    [profile.id]: { full_name: profile.full_name, avatar_url: profile.avatar_url },
  };
  if (technicianProfile) participants[technicianProfile.id] = technicianProfile;

  return (
    <Container className="py-10">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">{project.name}</h1>
        {project.client && <p className="mt-1 text-muted-foreground">{project.client}</p>}
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_360px]">
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Avancement</CardTitle>
            </CardHeader>
            <CardContent>
              <PhaseTracker currentPhase={project.phase} />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Vos documents</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <ClientUploadDropzone workspaceId={project.workspace_id} projectId={project.id} />
              {documents.length > 0 && (
                <ul className="space-y-2">
                  {documents.map((doc) => (
                    <li key={doc.id} className="flex items-center gap-3 rounded-md border border-border p-3">
                      <FileTypeIcon fileType={doc.file_type} />
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium truncate">{doc.name}</p>
                        <p className="text-xs text-muted-foreground">{formatFileSize(doc.size_bytes)}</p>
                      </div>
                      <ClientDownloadButton bucket="documents" storagePath={doc.storage_path} />
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>

          {plans.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Livrables partagés</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {plans.map((plan) => (
                    <div key={plan.id} className="rounded-md border border-border p-3">
                      <div className="flex items-start justify-between">
                        <FileTypeIcon fileType={plan.file_type} />
                        <ClientDownloadButton bucket="plans" storagePath={plan.storage_path} />
                      </div>
                      <p className="mt-2 truncate text-sm font-medium">{plan.name}</p>
                      <p className="text-xs text-muted-foreground">{formatFileSize(plan.size_bytes)}</p>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Votre interlocuteur</CardTitle>
            </CardHeader>
            <CardContent>
              {technicianProfile ? (
                <div className="flex items-center gap-3">
                  <Avatar className="h-10 w-10">
                    <AvatarImage src={technicianProfile.avatar_url ?? undefined} />
                    <AvatarFallback>{initialsOf(technicianProfile.full_name)}</AvatarFallback>
                  </Avatar>
                  <div>
                    <p className="font-medium">{technicianProfile.full_name}</p>
                    <p className="text-xs text-muted-foreground">{project.assigned_technician?.job_title}</p>
                  </div>
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">
                  Un membre de notre équipe sera assigné à votre projet sous peu.
                </p>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Discussion</CardTitle>
            </CardHeader>
            <CardContent>
              <ChatPanel
                projectId={project.id}
                currentUserId={profile.id}
                senderRole="client"
                initialMessages={messages}
                participants={participants}
                emptyLabel={
                  technicianProfile
                    ? "Posez vos questions à votre interlocuteur ici."
                    : "La conversation sera disponible une fois un technicien assigné."
                }
              />
            </CardContent>
          </Card>
        </div>
      </div>
    </Container>
  );
}
