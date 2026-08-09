import Link from "next/link";
import { Progress } from "@/components/ui/progress";
import type { Project } from "@/types";

export function ProjectProgressList({ projects }: { projects: Project[] }) {
  if (projects.length === 0) {
    return <p className="text-sm text-muted-foreground py-6 text-center">Aucun projet pour le moment.</p>;
  }

  return (
    <ul className="space-y-4">
      {projects.map((project) => (
        <li key={project.id}>
          <Link href={`/app/projects/${project.id}`} className="group block">
            <div className="flex items-center justify-between text-sm">
              <span className="font-medium group-hover:text-primary transition-colors truncate pr-2">
                {project.name}
              </span>
              <span className="text-muted-foreground shrink-0">{project.progress}%</span>
            </div>
            <Progress value={project.progress} className="mt-2 h-1.5" />
          </Link>
        </li>
      ))}
    </ul>
  );
}
