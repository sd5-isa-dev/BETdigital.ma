import { HandshakeIcon, MailIcon, PhoneIcon } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { SearchInput } from "@/components/dashboard/search-input";
import { DataPagination } from "@/components/dashboard/pagination";
import { EmptyState } from "@/components/dashboard/empty-state";
import { NewPartnerDialog } from "@/components/dashboard/new-partner-dialog";
import { requireWorkspaceContext } from "@/lib/workspace";
import { getPartners } from "@/lib/data/partners";

const PAGE_SIZE = 8;

export default async function PartnersPage({
  searchParams,
}: {
  searchParams: { page?: string; search?: string };
}) {
  const { workspace } = await requireWorkspaceContext();
  const page = Number(searchParams.page ?? "1") || 1;
  const search = searchParams.search ?? "";

  const { partners, total } = await getPartners(workspace.id, { page, pageSize: PAGE_SIZE, search });

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Partenaires</h1>
          <p className="mt-1 text-muted-foreground">Sous-traitants, fournisseurs et bureaux d&apos;études.</p>
        </div>
        <div className="flex items-center gap-2">
          <SearchInput placeholder="Rechercher un partenaire" />
          <NewPartnerDialog workspaceId={workspace.id} />
        </div>
      </div>

      {partners.length === 0 ? (
        <EmptyState
          icon={HandshakeIcon}
          title="Aucun partenaire"
          description="Ajoutez vos sous-traitants, fournisseurs et bureaux d'études."
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {partners.map((partner) => (
            <Card key={partner.id}>
              <CardContent className="p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate font-medium">{partner.name}</p>
                    {partner.category && <p className="text-xs text-muted-foreground">{partner.category}</p>}
                  </div>
                </div>
                {partner.contact_name && <p className="mt-3 text-sm">{partner.contact_name}</p>}
                <div className="mt-2 space-y-1 text-sm text-muted-foreground">
                  {partner.email && (
                    <p className="flex items-center gap-1.5 truncate">
                      <MailIcon className="h-3.5 w-3.5 shrink-0" />
                      {partner.email}
                    </p>
                  )}
                  {partner.phone && (
                    <p className="flex items-center gap-1.5">
                      <PhoneIcon className="h-3.5 w-3.5 shrink-0" />
                      {partner.phone}
                    </p>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <DataPagination page={page} pageSize={PAGE_SIZE} total={total} itemLabel="partenaires" />
    </div>
  );
}
