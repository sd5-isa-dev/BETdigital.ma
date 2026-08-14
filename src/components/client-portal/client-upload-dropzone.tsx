"use client";

import { useRef, useState, useTransition, type DragEvent } from "react";
import { toast } from "sonner";
import { CloudUploadIcon } from "lucide-react";
import { uploadDocumentAction } from "@/lib/actions/documents";
import { cn } from "@/functions";

export function ClientUploadDropzone({ workspaceId, projectId }: { workspaceId: string; projectId: string }) {
  const [isDragging, setIsDragging] = useState(false);
  const [isPending, startTransition] = useTransition();
  const inputRef = useRef<HTMLInputElement>(null);

  function upload(file: File) {
    startTransition(async () => {
      const formData = new FormData();
      formData.set("file", file);
      const result = await uploadDocumentAction({ workspaceId, projectId, folder: "Soumis par le client" }, formData);
      if (result.error) toast.error(result.error);
      else toast.success(`${file.name} envoyé`);
    });
  }

  function handleDrop(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) upload(file);
  }

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        setIsDragging(true);
      }}
      onDragLeave={() => setIsDragging(false)}
      onDrop={handleDrop}
      onClick={() => !isPending && inputRef.current?.click()}
      className={cn(
        "flex flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed px-6 py-8 text-center cursor-pointer transition-colors",
        isDragging ? "border-primary bg-primary/5" : "border-border hover:border-primary/50",
        isPending && "opacity-60 pointer-events-none"
      )}
    >
      <CloudUploadIcon className="size-7 text-primary" />
      <p className="text-sm font-medium">{isPending ? "Envoi en cours..." : "Glissez-déposez vos fichiers ici ou cliquez pour parcourir"}</p>
      <p className="text-xs text-muted-foreground">DWG, PDF, IFC, RVT, JPG, PNG (Max. 500 Mo)</p>
      <input
        ref={inputRef}
        type="file"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) upload(file);
          e.target.value = "";
        }}
      />
    </div>
  );
}
