"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { assignTechnicianAction } from "@/lib/actions/projects";

const UNASSIGNED = "__unassigned__";

interface AssignTechnicianSelectProps {
  projectId: string;
  currentTechnicianId: string | null;
  technicians: { id: string; label: string }[];
}

export function AssignTechnicianSelect({ projectId, currentTechnicianId, technicians }: AssignTechnicianSelectProps) {
  const [isPending, startTransition] = useTransition();

  function handleChange(value: string) {
    startTransition(async () => {
      const result = await assignTechnicianAction(projectId, value === UNASSIGNED ? null : value);
      if (result.error) toast.error(result.error);
      else toast.success("Technicien assigné");
    });
  }

  return (
    <Select value={currentTechnicianId ?? UNASSIGNED} onValueChange={handleChange} disabled={isPending}>
      <SelectTrigger className="w-full">
        <SelectValue placeholder="Assigner un technicien" />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value={UNASSIGNED}>Non assigné</SelectItem>
        {technicians.map((t) => (
          <SelectItem key={t.id} value={t.id}>
            {t.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
