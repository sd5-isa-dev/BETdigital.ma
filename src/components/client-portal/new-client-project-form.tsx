"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { submitProjectRequestAction } from "@/lib/actions/projects";

export function NewClientProjectForm({ workspaceSlug }: { workspaceSlug: string }) {
  const [name, setName] = useState("");
  const [clientCompany, setClientCompany] = useState("");
  const [description, setDescription] = useState("");
  const [isPending, startTransition] = useTransition();

  function handleSubmit() {
    if (!name.trim()) {
      toast.error("Le nom du projet est requis.");
      return;
    }

    startTransition(async () => {
      const result = await submitProjectRequestAction({
        workspaceSlug,
        name,
        clientCompany: clientCompany || undefined,
        description: description || undefined,
      });
      if (result?.error) toast.error(result.error);
      // On success the action redirects to the new project page, where you
      // can attach plans and documents right away.
    });
  }

  return (
    <div className="space-y-5">
      <div className="space-y-2">
        <Label htmlFor="new-project-name">Nom du projet</Label>
        <Input
          id="new-project-name"
          placeholder="Construction Immeuble R+5"
          value={name}
          onChange={(e) => setName(e.target.value)}
          disabled={isPending}
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="new-project-company">Votre entreprise (optionnel)</Label>
        <Input
          id="new-project-company"
          placeholder="Société Al Omrane"
          value={clientCompany}
          onChange={(e) => setClientCompany(e.target.value)}
          disabled={isPending}
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="new-project-description">Cahier des charges / description</Label>
        <Textarea
          id="new-project-description"
          placeholder="Décrivez votre projet : type de bâtiment, surface, localisation, contraintes particulières..."
          rows={5}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          disabled={isPending}
        />
      </div>

      <p className="text-xs text-muted-foreground">
        Vous pourrez joindre vos plans et documents juste après avoir soumis le projet.
      </p>

      <Button onClick={handleSubmit} disabled={isPending || !name.trim()} className="w-full">
        {isPending ? "Envoi..." : "Soumettre le projet"}
      </Button>
    </div>
  );
}
