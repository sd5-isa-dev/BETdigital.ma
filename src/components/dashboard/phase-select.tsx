"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { updateProjectPhaseAction } from "@/lib/actions/projects";
import { PROJECT_PHASES } from "@/constants/phases";
import type { ProjectPhase } from "@/types";

export function PhaseSelect({ projectId, currentPhase }: { projectId: string; currentPhase: ProjectPhase }) {
  const [isPending, startTransition] = useTransition();

  function handleChange(value: string) {
    startTransition(async () => {
      const result = await updateProjectPhaseAction(projectId, value as ProjectPhase);
      if (result.error) toast.error(result.error);
      else toast.success("Phase mise à jour");
    });
  }

  return (
    <Select value={currentPhase} onValueChange={handleChange} disabled={isPending}>
      <SelectTrigger className="w-full">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {PROJECT_PHASES.map((p) => (
          <SelectItem key={p.value} value={p.value}>
            Étape {p.step} — {p.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
