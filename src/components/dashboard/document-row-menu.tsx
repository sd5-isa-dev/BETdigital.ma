"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { DownloadIcon, MoreVerticalIcon, TrashIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { deleteDocumentAction, getDocumentDownloadUrlAction } from "@/lib/actions/documents";

export function DocumentRowMenu({ documentId, storagePath }: { documentId: string; storagePath: string | null }) {
  const [isPending, startTransition] = useTransition();

  function handleDownload() {
    if (!storagePath) {
      toast.error("Aucun fichier disponible pour ce document de démonstration.");
      return;
    }
    startTransition(async () => {
      const url = await getDocumentDownloadUrlAction(storagePath);
      if (!url) {
        toast.error("Impossible de générer le lien de téléchargement.");
        return;
      }
      window.open(url, "_blank");
    });
  }

  function handleDelete() {
    startTransition(async () => {
      const result = await deleteDocumentAction(documentId, storagePath);
      if (result.error) toast.error(result.error);
      else toast.success("Document supprimé");
    });
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="h-8 w-8" disabled={isPending}>
          <MoreVerticalIcon className="h-4 w-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onClick={handleDownload}>
          <DownloadIcon className="h-4 w-4 mr-2" />
          Télécharger
        </DropdownMenuItem>
        <DropdownMenuItem className="text-destructive focus:text-destructive" onClick={handleDelete}>
          <TrashIcon className="h-4 w-4 mr-2" />
          Supprimer
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
