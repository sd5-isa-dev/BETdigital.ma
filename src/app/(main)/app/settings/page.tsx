import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ProfileNameForm, WorkspaceNameForm } from "@/components/dashboard/settings-forms";
import { requireWorkspaceContext } from "@/lib/workspace";
import { formatDate, formatGo } from "@/lib/format";
import { getStorageUsage } from "@/lib/data/storage";
import { createClient } from "@/lib/supabase/server";
import { signOutAction } from "@/lib/actions/auth";

export default async function SettingsPage() {
  const { workspace, member } = await requireWorkspaceContext();
  const supabase = createClient();

  const [{ data: profile }, storageUsage] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", member.user_id).single(),
    getStorageUsage(workspace.id),
  ]);

  const isAdmin = member.role === "admin";
  const usedBytes = storageUsage.documents_bytes + storageUsage.plans_bytes;

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Paramètres</h1>
        <p className="mt-1 text-muted-foreground">Gérez votre espace de travail et votre profil.</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Espace de travail</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <WorkspaceNameForm workspaceId={workspace.id} initialName={workspace.name} disabled={!isAdmin} />
          <div className="grid grid-cols-2 gap-4 text-sm pt-2">
            <div>
              <p className="text-muted-foreground">Créé le</p>
              <p className="font-medium">{formatDate(workspace.created_at)}</p>
            </div>
            <div>
              <p className="text-muted-foreground">Stockage utilisé</p>
              <p className="font-medium">
                {formatGo(usedBytes)} / {workspace.storage_limit_gb} Go
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Mon profil</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <ProfileNameForm initialName={profile?.full_name ?? ""} />
          <div className="text-sm">
            <p className="text-muted-foreground">Email</p>
            <p className="font-medium">{(await supabase.auth.getUser()).data.user?.email}</p>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Session</CardTitle>
        </CardHeader>
        <CardContent>
          <form action={signOutAction}>
            <Button variant="outline" type="submit">
              Se déconnecter
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
