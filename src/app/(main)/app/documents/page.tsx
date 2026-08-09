import { FileIcon, FolderIcon, DatabaseIcon } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { StatCard } from "@/components/dashboard/stat-card";
import { SearchInput } from "@/components/dashboard/search-input";
import { DataPagination } from "@/components/dashboard/pagination";
import { EmptyState } from "@/components/dashboard/empty-state";
import { UploadDialog } from "@/components/dashboard/upload-dialog";
import { DocumentRowMenu } from "@/components/dashboard/document-row-menu";
import { ActivityFeed } from "@/components/dashboard/activity-feed";
import { StorageDonut } from "@/components/dashboard/storage-donut";
import { FileTypeIcon, FolderTypeIcon } from "@/components/dashboard/file-icon";
import { requireWorkspaceContext } from "@/lib/workspace";
import { getDocumentStats, getDocuments } from "@/lib/data/documents";
import { getRecentActivity } from "@/lib/data/activity";
import { getStorageUsage } from "@/lib/data/storage";
import { formatFileSize, formatRelativeTime } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

const PAGE_SIZE = 8;

export default async function DocumentsPage({
  searchParams,
}: {
  searchParams: { page?: string; search?: string };
}) {
  const { workspace } = await requireWorkspaceContext();
  const page = Number(searchParams.page ?? "1") || 1;
  const search = searchParams.search ?? "";
  const supabase = createClient();

  const [{ documents, total }, stats, activity, storageUsage, { data: projects }] = await Promise.all([
    getDocuments(workspace.id, { page, pageSize: PAGE_SIZE, search }),
    getDocumentStats(workspace.id),
    getRecentActivity(workspace.id, 5),
    getStorageUsage(workspace.id),
    supabase.from("projects").select("id, name").eq("workspace_id", workspace.id).order("name"),
  ]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Documents</h1>
          <p className="mt-1 text-muted-foreground">Centralisez, organisez et partagez tous vos documents de projet.</p>
        </div>
        <div className="flex items-center gap-2">
          <SearchInput placeholder="Rechercher un document" />
          <UploadDialog kind="documents" workspaceId={workspace.id} projects={projects ?? []} />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-3">
        <StatCard icon={FileIcon} label="Total des documents" value={stats.total} />
        <StatCard icon={FolderIcon} label="Dossiers" value={stats.folders} />
        <StatCard icon={DatabaseIcon} label="Stockage utilisé" value={`${(storageUsage.documents_bytes / 1024 ** 3).toFixed(1)} Go`} />
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="space-y-4">
          <Card>
            <CardContent className="p-0">
              {documents.length === 0 ? (
                <div className="p-6">
                  <EmptyState
                    icon={FileIcon}
                    title="Aucun document"
                    description="Téléversez vos premiers plans et documents techniques."
                  />
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-border text-left text-muted-foreground">
                        <th className="w-10 p-4">
                          <Checkbox />
                        </th>
                        <th className="p-4 font-medium">Nom</th>
                        <th className="p-4 font-medium">Projet</th>
                        <th className="p-4 font-medium">Type</th>
                        <th className="p-4 font-medium">Taille</th>
                        <th className="p-4 font-medium">Ajouté par</th>
                        <th className="p-4 font-medium">Date d&apos;ajout</th>
                        <th className="p-4" />
                      </tr>
                    </thead>
                    <tbody>
                      {documents.map((doc) => (
                        <tr key={doc.id} className="border-b border-border last:border-0">
                          <td className="p-4">
                            <Checkbox />
                          </td>
                          <td className="p-4">
                            <div className="flex items-center gap-3">
                              <FileTypeIcon fileType={doc.file_type} />
                              <span className="font-medium">{doc.name}</span>
                            </div>
                          </td>
                          <td className="p-4 text-muted-foreground">{doc.project?.name ?? "—"}</td>
                          <td className="p-4 text-muted-foreground">{doc.file_type}</td>
                          <td className="p-4 text-muted-foreground">{formatFileSize(doc.size_bytes)}</td>
                          <td className="p-4 text-muted-foreground">{doc.uploader?.full_name ?? "—"}</td>
                          <td className="p-4 text-muted-foreground">{formatRelativeTime(doc.created_at)}</td>
                          <td className="p-4 text-right">
                            <DocumentRowMenu documentId={doc.id} storagePath={doc.storage_path} />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
          <DataPagination page={page} pageSize={PAGE_SIZE} total={total} itemLabel="documents" />
        </div>

        <div className="space-y-4">
          <Card>
            <CardContent className="p-4">
              <p className="mb-4 font-medium">Stockage</p>
              <StorageDonut usage={storageUsage} limitGo={workspace.storage_limit_gb} />
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <p className="mb-3 font-medium">Activité récente</p>
              <ActivityFeed entries={activity} emptyLabel="Aucune activité récente." />
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
