"use client";

import { useRef, useState, useTransition, type DragEvent } from "react";
import { toast } from "sonner";
import { CloudUploadIcon, PlusIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { uploadDocumentAction } from "@/lib/actions/documents";
import { uploadPlanAction } from "@/lib/actions/plans";
import { cn } from "@/functions";

const NONE = "__none__";

interface UploadDialogProps {
  kind: "documents" | "plans";
  workspaceId: string;
  projects: { id: string; name: string }[];
  triggerLabel?: string;
  defaultProjectId?: string;
}

export function UploadDialog({ kind, workspaceId, projects, triggerLabel, defaultProjectId }: UploadDialogProps) {
  const [open, setOpen] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [projectId, setProjectId] = useState<string>(defaultProjectId ?? NONE);
  const [folderOrCategory, setFolderOrCategory] = useState("");
  const [isPending, startTransition] = useTransition();
  const inputRef = useRef<HTMLInputElement>(null);

  const label = triggerLabel ?? (kind === "documents" ? "Ajouter un document" : "Ajouter un plan");
  const acceptedFormats = "DWG, PDF, IFC, RVT, JPG, PNG (Max. 500 Mo)";

  function handleDrop(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setIsDragging(false);
    const dropped = e.dataTransfer.files?.[0];
    if (dropped) setFile(dropped);
  }

  function handleSubmit() {
    if (!file) return;

    startTransition(async () => {
      const formData = new FormData();
      formData.set("file", file);

      const result =
        kind === "documents"
          ? await uploadDocumentAction(
              { workspaceId, projectId: projectId === NONE ? undefined : projectId, folder: folderOrCategory || "Général" },
              formData
            )
          : await uploadPlanAction(
              { workspaceId, projectId: projectId === NONE ? undefined : projectId, category: folderOrCategory || undefined },
              formData
            );

      if (result.error) {
        toast.error(result.error);
        return;
      }

      toast.success(`${file.name} ajouté`);
      setFile(null);
      setFolderOrCategory("");
      setOpen(false);
    });
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm">
          <PlusIcon className="size-4 mr-1.5" />
          {label}
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="text-xl">{label}</DialogTitle>
          <DialogDescription>
            {kind === "documents" ? "Ajoutez un nouveau document technique." : "Ajoutez un nouveau plan."}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            onClick={() => inputRef.current?.click()}
            className={cn(
              "flex flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed px-6 py-10 text-center cursor-pointer transition-colors",
              isDragging ? "border-primary bg-primary/5" : "border-border hover:border-primary/50"
            )}
          >
            <CloudUploadIcon className="size-8 text-primary" />
            {file ? (
              <p className="text-sm font-medium">{file.name}</p>
            ) : (
              <>
                <p className="text-sm font-medium">Glissez-déposez votre fichier ici</p>
                <p className="text-xs text-muted-foreground">ou cliquez pour parcourir</p>
              </>
            )}
            <p className="text-xs text-muted-foreground mt-1">Formats acceptés : {acceptedFormats}</p>
            <input
              ref={inputRef}
              type="file"
              className="hidden"
              onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label>Projet</Label>
              <Select value={projectId} onValueChange={setProjectId}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={NONE}>Aucun projet</SelectItem>
                  {projects.map((p) => (
                    <SelectItem key={p.id} value={p.id}>
                      {p.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="upload-folder">{kind === "documents" ? "Dossier" : "Catégorie"}</Label>
              <Input
                id="upload-folder"
                placeholder={kind === "documents" ? "Plans, Rapports..." : "Architecture, Structure..."}
                value={folderOrCategory}
                onChange={(e) => setFolderOrCategory(e.target.value)}
              />
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>
            Annuler
          </Button>
          <Button onClick={handleSubmit} disabled={isPending || !file}>
            {isPending ? "Envoi..." : "Téléverser"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
