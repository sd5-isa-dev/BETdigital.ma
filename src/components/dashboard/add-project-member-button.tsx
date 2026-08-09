"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { UserPlusIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { addProjectMemberAction } from "@/lib/actions/projects";
import { initialsOf } from "@/lib/format";

interface AssignableMember {
  id: string;
  name: string;
  jobTitle: string | null;
}

export function AddProjectMemberButton({
  projectId,
  assignableMembers,
}: {
  projectId: string;
  assignableMembers: AssignableMember[];
}) {
  const [isPending, startTransition] = useTransition();

  function handleAdd(memberId: string) {
    startTransition(async () => {
      const result = await addProjectMemberAction(projectId, memberId);
      if (result.error) toast.error(result.error);
      else toast.success("Membre ajouté au projet");
    });
  }

  if (assignableMembers.length === 0) {
    return (
      <Button size="sm" variant="outline" disabled>
        <UserPlusIcon className="size-4 mr-1.5" />
        Tous les membres sont déjà assignés
      </Button>
    );
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button size="sm" variant="outline" disabled={isPending}>
          <UserPlusIcon className="size-4 mr-1.5" />
          Ajouter un membre
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start">
        {assignableMembers.map((member) => (
          <DropdownMenuItem key={member.id} onClick={() => handleAdd(member.id)}>
            <span className="mr-2 flex h-6 w-6 items-center justify-center rounded-full bg-primary/15 text-[10px] font-semibold text-primary">
              {initialsOf(member.name)}
            </span>
            <span className="flex flex-col">
              <span className="text-sm">{member.name}</span>
              {member.jobTitle && <span className="text-xs text-muted-foreground">{member.jobTitle}</span>}
            </span>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
