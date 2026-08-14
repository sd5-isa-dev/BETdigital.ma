"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { DownloadIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getFileDownloadUrlAction } from "@/lib/actions/files";

export function ClientDownloadButton({ bucket, storagePath }: { bucket: "documents" | "plans"; storagePath: string | null }) {
  const [isPending, startTransition] = useTransition();

  function handleClick() {
    if (!storagePath) {
      toast.error("Aucun fichier disponible pour cet élément.");
      return;
    }
    startTransition(async () => {
      const url = await getFileDownloadUrlAction(bucket, storagePath);
      if (!url) {
        toast.error("Impossible de générer le lien de téléchargement.");
        return;
      }
      window.open(url, "_blank");
    });
  }

  return (
    <Button variant="ghost" size="icon" className="h-8 w-8 shrink-0" disabled={isPending} onClick={handleClick}>
      <DownloadIcon className="h-4 w-4" />
    </Button>
  );
}
