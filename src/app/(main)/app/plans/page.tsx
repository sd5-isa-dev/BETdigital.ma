import Image from "next/image";
import { FileTextIcon, BriefcaseIcon, DatabaseIcon, ClockIcon } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { StatCard } from "@/components/dashboard/stat-card";
import { SearchInput } from "@/components/dashboard/search-input";
import { DataPagination } from "@/components/dashboard/pagination";
import { EmptyState } from "@/components/dashboard/empty-state";
import { UploadDialog } from "@/components/dashboard/upload-dialog";
import { PlanStarButton } from "@/components/dashboard/plan-star-button";
import { requireWorkspaceContext } from "@/lib/workspace";
import { getPlanStats, getPlans } from "@/lib/data/plans";
import { formatFileSize, formatGo, formatRelativeTime } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

const PAGE_SIZE = 8;

export default async function PlansPage({
  searchParams,
}: {
  searchParams: { page?: string; search?: string };
}) {
  const { workspace } = await requireWorkspaceContext();
  const page = Number(searchParams.page ?? "1") || 1;
  const search = searchParams.search ?? "";
  const supabase = createClient();

  const [{ plans, total }, stats, { data: projects }] = await Promise.all([
    getPlans(workspace.id, { page, pageSize: PAGE_SIZE, search }),
    getPlanStats(workspace.id),
    supabase.from("projects").select("id, name").eq("workspace_id", workspace.id).order("name"),
  ]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Plans</h1>
          <p className="mt-1 text-muted-foreground">Centralisez, consultez et gérez tous les plans de vos projets.</p>
        </div>
        <div className="flex items-center gap-2">
          <SearchInput placeholder="Rechercher un plan" />
          <UploadDialog kind="plans" workspaceId={workspace.id} projects={projects ?? []} />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard icon={FileTextIcon} label="Total des plans" value={stats.total} />
        <StatCard icon={BriefcaseIcon} label="Par projets" value={stats.projectCount} />
        <StatCard icon={DatabaseIcon} label="Taille totale" value={formatGo(stats.totalBytes)} />
        <StatCard
          icon={ClockIcon}
          label="Dernière mise à jour"
          value={stats.lastUpdated ? formatRelativeTime(stats.lastUpdated) : "—"}
        />
      </div>

      {plans.length === 0 ? (
        <EmptyState icon={FileTextIcon} title="Aucun plan" description="Ajoutez vos premiers plans techniques du projet." />
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {plans.map((plan) => (
            <Card key={plan.id} className="overflow-hidden">
              <div className="relative aspect-[4/3] bg-muted">
                {plan.thumbnail_url ? (
                  <Image src={plan.thumbnail_url} alt={plan.name} fill className="object-cover" unoptimized />
                ) : (
                  <div className="flex h-full w-full items-center justify-center">
                    <FileTextIcon className="h-8 w-8 text-muted-foreground" />
                  </div>
                )}
                <PlanStarButton planId={plan.id} isStarred={plan.is_starred} />
              </div>
              <CardContent className="p-3">
                <div className="flex items-center gap-2">
                  <span className="rounded bg-red-500/15 px-1.5 py-0.5 text-[10px] font-bold text-red-400">
                    {plan.file_type}
                  </span>
                  <p className="truncate text-sm font-medium">{plan.name}</p>
                </div>
                <p className="mt-1 truncate text-xs text-muted-foreground">{plan.project?.name ?? "Sans projet"}</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {formatFileSize(plan.size_bytes)} • Ajouté {formatRelativeTime(plan.created_at)}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <DataPagination page={page} pageSize={PAGE_SIZE} total={total} itemLabel="plans" />
    </div>
  );
}
