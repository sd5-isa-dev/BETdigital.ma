import { cn } from "@/functions";
import type { InvitationStatus, MemberRole, MemberStatus, ProjectStatus, TaskPriority, TaskStatus } from "@/types";

const ROLE_LABEL: Record<MemberRole, string> = {
  admin: "Admin",
  editor: "Éditeur",
  project_manager: "Chef de projet",
  viewer: "Lecteur",
};

const ROLE_CLASS: Record<MemberRole, string> = {
  admin: "bg-primary/15 text-primary",
  editor: "bg-blue-500/15 text-blue-400",
  project_manager: "bg-orange-500/15 text-orange-400",
  viewer: "bg-emerald-500/15 text-emerald-400",
};

export function RoleBadge({ role, className }: { role: MemberRole; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-md px-2 py-1 text-xs font-medium",
        ROLE_CLASS[role],
        className
      )}
    >
      {ROLE_LABEL[role]}
    </span>
  );
}

const MEMBER_STATUS_LABEL: Record<MemberStatus, string> = {
  online: "En ligne",
  away: "Absent",
  offline: "Hors ligne",
};

const MEMBER_STATUS_DOT: Record<MemberStatus, string> = {
  online: "bg-emerald-500",
  away: "bg-orange-500",
  offline: "bg-muted-foreground/50",
};

export function MemberStatusBadge({ status, className }: { status: MemberStatus; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1.5 text-sm text-foreground", className)}>
      <span className={cn("h-2 w-2 rounded-full", MEMBER_STATUS_DOT[status])} />
      {MEMBER_STATUS_LABEL[status]}
    </span>
  );
}

const TASK_STATUS_LABEL: Record<TaskStatus, string> = {
  todo: "À faire",
  planned: "Planifiée",
  in_progress: "En cours",
  done: "Terminée",
};

const TASK_STATUS_CLASS: Record<TaskStatus, string> = {
  todo: "bg-muted text-muted-foreground",
  planned: "bg-primary/15 text-primary",
  in_progress: "bg-blue-500/15 text-blue-400",
  done: "bg-emerald-500/15 text-emerald-400",
};

export function TaskStatusBadge({ status, className }: { status: TaskStatus; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-md px-2 py-1 text-xs font-medium",
        TASK_STATUS_CLASS[status],
        className
      )}
    >
      {TASK_STATUS_LABEL[status]}
    </span>
  );
}

const PRIORITY_LABEL: Record<TaskPriority, string> = {
  high: "Haute",
  medium: "Moyenne",
  low: "Basse",
};

const PRIORITY_DOT: Record<TaskPriority, string> = {
  high: "bg-red-500",
  medium: "bg-orange-500",
  low: "bg-emerald-500",
};

export function PriorityBadge({ priority, className }: { priority: TaskPriority; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1.5 text-sm text-foreground", className)}>
      <span className={cn("h-2 w-2 rounded-full", PRIORITY_DOT[priority])} />
      {PRIORITY_LABEL[priority]}
    </span>
  );
}

const PROJECT_STATUS_LABEL: Record<ProjectStatus, string> = {
  planning: "Planification",
  in_progress: "En cours",
  on_hold: "En pause",
  completed: "Terminé",
};

const PROJECT_STATUS_CLASS: Record<ProjectStatus, string> = {
  planning: "bg-primary/15 text-primary",
  in_progress: "bg-blue-500/15 text-blue-400",
  on_hold: "bg-orange-500/15 text-orange-400",
  completed: "bg-emerald-500/15 text-emerald-400",
};

export function ProjectStatusBadge({ status, className }: { status: ProjectStatus; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-md px-2 py-1 text-xs font-medium",
        PROJECT_STATUS_CLASS[status],
        className
      )}
    >
      {PROJECT_STATUS_LABEL[status]}
    </span>
  );
}

const INVITATION_STATUS_LABEL: Record<InvitationStatus, string> = {
  pending: "En attente",
  accepted: "Acceptée",
  revoked: "Annulée",
};

export function InvitationStatusBadge({ status, className }: { status: InvitationStatus; className?: string }) {
  return (
    <span className={cn("inline-flex items-center rounded-md bg-muted px-2 py-1 text-xs font-medium", className)}>
      {INVITATION_STATUS_LABEL[status]}
    </span>
  );
}
