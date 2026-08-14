import Link from "next/link";
import { PlusIcon, FolderIcon } from "lucide-react";
import Container from "@/components/global/container";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/dashboard/empty-state";
import { PROJECT_PHASES } from "@/constants/phases";
import { requireClientUser } from "@/lib/workspace";
import { getMyClientProjects } from "@/lib/data/client-portal";
import { formatDate } from "@/lib/format";

export default async function ClientDashboardPage() {
  const { profile } = await requireClientUser();
  const projects = await getMyClientProjects(profile.id);

  return (
    <Container className="py-10">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Bonjour {profile.full_name?.split(" ")[0] ?? ""} 👋</h1>
          <p className="mt-1 text-muted-foreground">Voici l&apos;état de vos projets.</p>
        </div>
        <Button asChild>
          <Link href="/client/projects/new">
            <PlusIcon className="mr-1.5 size-4" />
            Nouveau projet
          </Link>
        </Button>
      </div>

      <div className="mt-8">
        {projects.length === 0 ? (
          <EmptyState
            icon={FolderIcon}
            title="Aucun projet pour le moment"
            description="Soumettez votre premier projet pour démarrer l'étude avec notre équipe."
            action={
              <Button asChild>
                <Link href="/client/projects/new">Soumettre un projet</Link>
              </Button>
            }
          />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {projects.map((project) => {
              const phase = PROJECT_PHASES.find((p) => p.value === project.phase) ?? PROJECT_PHASES[0];
              return (
                <Link key={project.id} href={`/client/projects/${project.id}`}>
                  <Card className="h-full transition-colors hover:border-primary/50">
                    <CardContent className="p-5">
                      <p className="font-medium truncate">{project.name}</p>
                      <p className="mt-1 text-xs text-primary">
                        Étape {phase.step}/5 — {phase.label}
                      </p>
                      <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-muted">
                        <div className="h-full bg-primary transition-all" style={{ width: `${(phase.step / 5) * 100}%` }} />
                      </div>
                      {project.assigned_technician ? (
                        <p className="mt-3 text-xs text-muted-foreground">
                          Suivi par {project.assigned_technician.profile?.full_name ?? "notre équipe"}
                        </p>
                      ) : (
                        <p className="mt-3 text-xs text-muted-foreground">En attente d&apos;assignation</p>
                      )}
                      <p className="mt-1 text-xs text-muted-foreground">Soumis le {formatDate(project.created_at)}</p>
                    </CardContent>
                  </Card>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </Container>
  );
}
