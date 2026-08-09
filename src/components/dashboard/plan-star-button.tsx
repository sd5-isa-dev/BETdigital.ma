"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { StarIcon } from "lucide-react";
import { togglePlanStarAction } from "@/lib/actions/plans";
import { cn } from "@/functions";

export function PlanStarButton({ planId, isStarred }: { planId: string; isStarred: boolean }) {
  const [isPending, startTransition] = useTransition();

  function handleClick(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    startTransition(async () => {
      const result = await togglePlanStarAction(planId, !isStarred);
      if (result.error) toast.error(result.error);
    });
  }

  return (
    <button
      onClick={handleClick}
      disabled={isPending}
      className="absolute top-2 right-2 flex h-7 w-7 items-center justify-center rounded-md bg-background/80 backdrop-blur-sm hover:bg-background transition-colors"
      aria-label={isStarred ? "Retirer des favoris" : "Ajouter aux favoris"}
    >
      <StarIcon className={cn("h-4 w-4", isStarred ? "fill-primary text-primary" : "text-muted-foreground")} />
    </button>
  );
}
