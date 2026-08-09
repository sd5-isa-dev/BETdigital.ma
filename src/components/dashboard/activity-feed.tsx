import Link from "next/link";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { formatRelativeTime, initialsOf } from "@/lib/format";
import type { ActivityEntry } from "@/types";

interface ActivityFeedProps {
  entries: ActivityEntry[];
  viewAllHref?: string;
  emptyLabel?: string;
}

export function ActivityFeed({ entries, viewAllHref, emptyLabel = "Aucune activité pour le moment." }: ActivityFeedProps) {
  if (entries.length === 0) {
    return <p className="text-sm text-muted-foreground py-6 text-center">{emptyLabel}</p>;
  }

  return (
    <div>
      <ul className="space-y-4">
        {entries.map((entry) => (
          <li key={entry.id} className="flex items-start gap-3">
            <Avatar className="h-8 w-8 shrink-0">
              <AvatarImage src={entry.actor?.avatar_url ?? undefined} />
              <AvatarFallback className="text-xs">{initialsOf(entry.actor?.full_name)}</AvatarFallback>
            </Avatar>
            <div className="min-w-0 flex-1">
              <p className="text-sm leading-snug">
                <span className="font-medium">{entry.actor?.full_name ?? "Un membre"}</span>{" "}
                <span className="text-muted-foreground">{entry.verb}</span>{" "}
                {entry.target_label && <span className="font-medium">{entry.target_label}</span>}
              </p>
              {entry.project && <p className="text-xs text-muted-foreground truncate">Projet : {entry.project.name}</p>}
            </div>
            <span className="shrink-0 text-xs text-muted-foreground whitespace-nowrap">
              {formatRelativeTime(entry.created_at)}
            </span>
          </li>
        ))}
      </ul>
      {viewAllHref && (
        <Link href={viewAllHref} className="mt-4 inline-block text-sm text-primary hover:underline">
          Voir toute l&apos;activité →
        </Link>
      )}
    </div>
  );
}
