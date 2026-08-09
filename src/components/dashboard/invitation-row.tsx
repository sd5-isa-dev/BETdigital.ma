"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { XIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { RoleBadge } from "@/components/dashboard/badges";
import { revokeInvitationAction } from "@/lib/actions/members";
import type { WorkspaceInvitation } from "@/types";

export function PendingInvitationRow({ invitation }: { invitation: WorkspaceInvitation }) {
  const [isPending, startTransition] = useTransition();

  function handleRevoke() {
    startTransition(async () => {
      const result = await revokeInvitationAction(invitation.id);
      if (result.error) toast.error(result.error);
      else toast.success("Invitation annulée");
    });
  }

  return (
    <div className="flex items-center justify-between gap-3 rounded-md border border-border p-3">
      <div className="min-w-0">
        <p className="text-sm font-medium truncate">{invitation.email}</p>
        <div className="mt-1">
          <RoleBadge role={invitation.role} />
        </div>
      </div>
      <Button size="icon" variant="ghost" className="h-8 w-8 shrink-0" disabled={isPending} onClick={handleRevoke}>
        <XIcon className="h-4 w-4" />
      </Button>
    </div>
  );
}
