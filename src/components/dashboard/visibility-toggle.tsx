"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { EyeIcon, EyeOffIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { toggleDocumentVisibilityAction } from "@/lib/actions/documents";
import { togglePlanVisibilityAction } from "@/lib/actions/plans";

interface VisibilityToggleProps {
  kind: "document" | "plan";
  id: string;
  visible: boolean;
}

export function VisibilityToggle({ kind, id, visible }: VisibilityToggleProps) {
  const [isPending, startTransition] = useTransition();

  function handleClick() {
    startTransition(async () => {
      const action = kind === "document" ? toggleDocumentVisibilityAction : togglePlanVisibilityAction;
      const result = await action(id, !visible);
      if (result.error) toast.error(result.error);
      else toast.success(visible ? "Masqué au client" : "Visible par le client");
    });
  }

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button variant="ghost" size="icon" className="h-8 w-8" disabled={isPending} onClick={handleClick}>
          {visible ? <EyeIcon className="h-4 w-4 text-primary" /> : <EyeOffIcon className="h-4 w-4 text-muted-foreground" />}
        </Button>
      </TooltipTrigger>
      <TooltipContent>{visible ? "Visible par le client — cliquer pour masquer" : "Masqué au client — cliquer pour partager"}</TooltipContent>
    </Tooltip>
  );
}
