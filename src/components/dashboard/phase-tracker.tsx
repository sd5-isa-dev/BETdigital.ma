import { CheckIcon } from "lucide-react";
import { PROJECT_PHASES } from "@/constants/phases";
import { cn } from "@/functions";
import type { ProjectPhase } from "@/types";

export function PhaseTracker({ currentPhase }: { currentPhase: ProjectPhase }) {
  const currentStep = PROJECT_PHASES.find((p) => p.value === currentPhase)?.step ?? 1;

  return (
    <ol className="space-y-0">
      {PROJECT_PHASES.map((phase, i) => {
        const isDone = phase.step < currentStep;
        const isCurrent = phase.step === currentStep;
        const isLast = i === PROJECT_PHASES.length - 1;

        return (
          <li key={phase.value} className="flex gap-3">
            <div className="flex flex-col items-center">
              <div
                className={cn(
                  "flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 text-xs font-semibold",
                  isDone && "bg-primary border-primary text-primary-foreground",
                  isCurrent && "border-primary text-primary",
                  !isDone && !isCurrent && "border-border text-muted-foreground"
                )}
              >
                {isDone ? <CheckIcon className="h-4 w-4" /> : phase.step}
              </div>
              {!isLast && <div className={cn("w-px flex-1 min-h-8", isDone ? "bg-primary" : "bg-border")} />}
            </div>
            <div className={cn("pb-8", isLast && "pb-0")}>
              <p className={cn("font-medium", !isDone && !isCurrent && "text-muted-foreground")}>
                Étape {phase.step} : {phase.label}
              </p>
              <p className="mt-1 text-sm text-muted-foreground max-w-md">{phase.clientDescription}</p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
