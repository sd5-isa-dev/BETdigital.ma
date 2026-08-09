import { UsersIcon, ShieldCheckIcon, FolderIcon, TrendingUpIcon } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { StatCard } from "@/components/dashboard/stat-card";
import { SearchInput } from "@/components/dashboard/search-input";
import { DataPagination } from "@/components/dashboard/pagination";
import { EmptyState } from "@/components/dashboard/empty-state";
import { InviteMemberDialog } from "@/components/dashboard/invite-member-dialog";
import { MemberRowMenu } from "@/components/dashboard/member-row-menu";
import { PendingInvitationRow } from "@/components/dashboard/invitation-row";
import { ActivityFeed } from "@/components/dashboard/activity-feed";
import { RoleBadge, MemberStatusBadge } from "@/components/dashboard/badges";
import { requireWorkspaceContext } from "@/lib/workspace";
import { getMembersByDepartment, getPendingInvitations, getWorkspaceMembers } from "@/lib/data/team";
import { getRecentActivity } from "@/lib/data/activity";
import { formatRelativeTime, initialsOf } from "@/lib/format";

const PAGE_SIZE = 8;

export default async function TeamPage({
  searchParams,
}: {
  searchParams: { page?: string; search?: string };
}) {
  const { workspace, member } = await requireWorkspaceContext();
  const page = Number(searchParams.page ?? "1") || 1;
  const search = searchParams.search ?? "";

  const [{ members, total }, departments, invitations, activity] = await Promise.all([
    getWorkspaceMembers(workspace.id, { page, pageSize: PAGE_SIZE, search }),
    getMembersByDepartment(workspace.id),
    getPendingInvitations(workspace.id),
    getRecentActivity(workspace.id),
  ]);

  const isAdmin = member.role === "admin";
  const activeCount = members.filter((m) => m.status === "online").length;
  const totalMembers = departments.reduce((sum, d) => sum + d.count, 0);
  const rolesInUse = new Set(members.map((m) => m.role)).size;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Équipe</h1>
          <p className="mt-1 text-muted-foreground">Gérez les membres de votre équipe et leurs accès aux projets.</p>
        </div>
        <div className="flex items-center gap-2">
          <SearchInput placeholder="Rechercher un membre" />
          {isAdmin && <InviteMemberDialog workspaceId={workspace.id} />}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="space-y-4">
          <Tabs defaultValue="members">
            <TabsList>
              <TabsTrigger value="members">Membres</TabsTrigger>
              <TabsTrigger value="groups">Groupes</TabsTrigger>
              <TabsTrigger value="invitations">
                Invitations en attente{invitations.length > 0 ? ` (${invitations.length})` : ""}
              </TabsTrigger>
            </TabsList>

            <TabsContent value="members" className="mt-4">
              <Card>
                <CardContent className="p-0">
                  {members.length === 0 ? (
                    <div className="p-6">
                      <EmptyState
                        icon={UsersIcon}
                        title="Aucun membre trouvé"
                        description="Invitez des collègues pour commencer à collaborer sur vos projets."
                      />
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm">
                        <thead>
                          <tr className="border-b border-border text-left text-muted-foreground">
                            <th className="p-4 font-medium">Membre</th>
                            <th className="p-4 font-medium">Rôle</th>
                            <th className="p-4 font-medium">Département</th>
                            <th className="p-4 font-medium">Statut</th>
                            <th className="p-4 font-medium">Dernière activité</th>
                            {isAdmin && <th className="p-4" />}
                          </tr>
                        </thead>
                        <tbody>
                          {members.map((member) => (
                            <tr key={member.id} className="border-b border-border last:border-0">
                              <td className="p-4">
                                <div className="flex items-center gap-3">
                                  <Avatar className="h-9 w-9">
                                    <AvatarImage src={member.profile?.avatar_url ?? undefined} />
                                    <AvatarFallback>{initialsOf(member.profile?.full_name)}</AvatarFallback>
                                  </Avatar>
                                  <div>
                                    <p className="font-medium">{member.profile?.full_name ?? "Membre"}</p>
                                    <p className="text-xs text-muted-foreground">{member.job_title ?? "—"}</p>
                                  </div>
                                </div>
                              </td>
                              <td className="p-4">
                                <RoleBadge role={member.role} />
                              </td>
                              <td className="p-4 text-muted-foreground">{member.department ?? "—"}</td>
                              <td className="p-4">
                                <MemberStatusBadge status={member.status} />
                              </td>
                              <td className="p-4 text-muted-foreground">{formatRelativeTime(member.last_active_at)}</td>
                              {isAdmin && (
                                <td className="p-4 text-right">
                                  <MemberRowMenu memberId={member.id} currentRole={member.role} />
                                </td>
                              )}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </CardContent>
              </Card>
              <div className="mt-4">
                <DataPagination page={page} pageSize={PAGE_SIZE} total={total} itemLabel="membres" />
              </div>
            </TabsContent>

            <TabsContent value="groups" className="mt-4 space-y-3">
              {departments.length === 0 ? (
                <EmptyState icon={FolderIcon} title="Aucun groupe" description="Les groupes apparaissent automatiquement par département." />
              ) : (
                departments.map((group) => (
                  <Card key={group.department}>
                    <CardContent className="flex items-center justify-between p-4">
                      <div>
                        <p className="font-medium">{group.department}</p>
                        <p className="text-sm text-muted-foreground">
                          {group.count} membre{group.count > 1 ? "s" : ""}
                        </p>
                      </div>
                      <div className="flex -space-x-2">
                        {group.members.slice(0, 4).map((m) => (
                          <Avatar key={m.id} className="h-8 w-8 border-2 border-background">
                            <AvatarImage src={m.profile?.avatar_url ?? undefined} />
                            <AvatarFallback className="text-xs">{initialsOf(m.profile?.full_name)}</AvatarFallback>
                          </Avatar>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                ))
              )}
            </TabsContent>

            <TabsContent value="invitations" className="mt-4 space-y-3">
              {invitations.length === 0 ? (
                <EmptyState icon={UsersIcon} title="Aucune invitation en attente" description="Toutes les invitations envoyées ont été acceptées." />
              ) : (
                invitations.map((invitation) => <PendingInvitationRow key={invitation.id} invitation={invitation} />)
              )}
            </TabsContent>
          </Tabs>
        </div>

        <div className="space-y-4">
          <Card>
            <CardContent className="p-4">
              <p className="mb-3 font-medium">Aperçu de l&apos;équipe</p>
              <div className="grid grid-cols-2 gap-3">
                <MiniStat icon={UsersIcon} label="Membres" value={totalMembers} />
                <MiniStat icon={ShieldCheckIcon} label="Rôles actifs" value={rolesInUse} />
                <MiniStat icon={FolderIcon} label="En ligne" value={activeCount} />
                <MiniStat icon={TrendingUpIcon} label="Départements" value={departments.length} />
              </div>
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

function MiniStat({ icon: Icon, label, value }: { icon: typeof UsersIcon; label: string; value: number }) {
  return (
    <div className="rounded-md border border-border p-3">
      <Icon className="h-4 w-4 text-primary" />
      <p className="mt-1.5 text-lg font-semibold">{value}</p>
      <p className="text-xs text-muted-foreground">{label}</p>
    </div>
  );
}
