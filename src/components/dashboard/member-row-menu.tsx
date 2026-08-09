"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { MoreVerticalIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { removeMemberAction, updateMemberAction } from "@/lib/actions/members";
import type { MemberRole } from "@/types";

const ROLE_OPTIONS: { value: MemberRole; label: string }[] = [
  { value: "admin", label: "Admin" },
  { value: "project_manager", label: "Chef de projet" },
  { value: "editor", label: "Éditeur" },
  { value: "viewer", label: "Lecteur" },
];

export function MemberRowMenu({ memberId, currentRole }: { memberId: string; currentRole: MemberRole }) {
  const [isPending, startTransition] = useTransition();

  function handleRoleChange(role: MemberRole) {
    startTransition(async () => {
      const result = await updateMemberAction(memberId, { role });
      if (result.error) toast.error(result.error);
      else toast.success("Rôle mis à jour");
    });
  }

  function handleRemove() {
    startTransition(async () => {
      const result = await removeMemberAction(memberId);
      if (result.error) toast.error(result.error);
      else toast.success("Membre retiré");
    });
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="h-8 w-8" disabled={isPending}>
          <MoreVerticalIcon className="h-4 w-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuLabel>Changer le rôle</DropdownMenuLabel>
        {ROLE_OPTIONS.map((opt) => (
          <DropdownMenuItem key={opt.value} disabled={opt.value === currentRole} onClick={() => handleRoleChange(opt.value)}>
            {opt.label}
          </DropdownMenuItem>
        ))}
        <DropdownMenuSeparator />
        <DropdownMenuItem className="text-destructive focus:text-destructive" onClick={handleRemove}>
          Retirer de l&apos;équipe
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
