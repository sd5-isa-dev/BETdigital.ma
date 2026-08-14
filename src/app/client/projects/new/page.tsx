import Container from "@/components/global/container";
import { Card, CardContent } from "@/components/ui/card";
import { NewClientProjectForm } from "@/components/client-portal/new-client-project-form";
import { requireClientUser } from "@/lib/workspace";

const DEFAULT_WORKSPACE_SLUG = process.env.NEXT_PUBLIC_DEFAULT_WORKSPACE_SLUG || "betdigital";

export default async function NewClientProjectPage() {
  await requireClientUser();

  return (
    <Container className="max-w-lg py-10">
      <h1 className="text-2xl font-semibold tracking-tight">Soumettre un projet</h1>
      <p className="mt-1 text-muted-foreground">
        Décrivez votre projet — notre équipe l&apos;étudie et vous recontacte avec un devis.
      </p>
      <Card className="mt-6">
        <CardContent className="p-6">
          <NewClientProjectForm workspaceSlug={DEFAULT_WORKSPACE_SLUG} />
        </CardContent>
      </Card>
    </Container>
  );
}
