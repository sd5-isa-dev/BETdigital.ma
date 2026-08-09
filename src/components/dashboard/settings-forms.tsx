"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { updateMyProfileAction, updateWorkspaceNameAction } from "@/lib/actions/workspace";

export function WorkspaceNameForm({ workspaceId, initialName, disabled }: { workspaceId: string; initialName: string; disabled: boolean }) {
  const [name, setName] = useState(initialName);
  const [isPending, startTransition] = useTransition();

  function handleSubmit() {
    startTransition(async () => {
      const result = await updateWorkspaceNameAction(workspaceId, name);
      if (result.error) toast.error(result.error);
      else toast.success("Espace de travail mis à jour");
    });
  }

  return (
    <div className="space-y-2 max-w-sm">
      <Label htmlFor="workspace-name">Nom de l&apos;espace de travail</Label>
      <div className="flex gap-2">
        <Input id="workspace-name" value={name} disabled={disabled} onChange={(e) => setName(e.target.value)} />
        {!disabled && (
          <Button onClick={handleSubmit} disabled={isPending || name.trim() === initialName}>
            {isPending ? "..." : "Enregistrer"}
          </Button>
        )}
      </div>
      {disabled && <p className="text-xs text-muted-foreground">Seuls les administrateurs peuvent modifier ce champ.</p>}
    </div>
  );
}

export function ProfileNameForm({ initialName }: { initialName: string }) {
  const [name, setName] = useState(initialName);
  const [isPending, startTransition] = useTransition();

  function handleSubmit() {
    startTransition(async () => {
      const result = await updateMyProfileAction(name);
      if (result.error) toast.error(result.error);
      else toast.success("Profil mis à jour");
    });
  }

  return (
    <div className="space-y-2 max-w-sm">
      <Label htmlFor="profile-name">Nom complet</Label>
      <div className="flex gap-2">
        <Input id="profile-name" value={name} onChange={(e) => setName(e.target.value)} />
        <Button onClick={handleSubmit} disabled={isPending || name.trim() === initialName}>
          {isPending ? "..." : "Enregistrer"}
        </Button>
      </div>
    </div>
  );
}
