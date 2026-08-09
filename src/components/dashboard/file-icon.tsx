import { FileIcon as FileGenericIcon } from "lucide-react";
import { cn } from "@/functions";

const FILE_TYPE_STYLES: Record<string, { label: string; className: string }> = {
  PDF: { label: "PDF", className: "bg-red-500/15 text-red-400" },
  DWG: { label: "DWG", className: "bg-blue-500/15 text-blue-400" },
  DOCX: { label: "W", className: "bg-blue-500/15 text-blue-400" },
  DOC: { label: "W", className: "bg-blue-500/15 text-blue-400" },
  XLSX: { label: "X", className: "bg-emerald-500/15 text-emerald-400" },
  XLS: { label: "X", className: "bg-emerald-500/15 text-emerald-400" },
  PNG: { label: "IMG", className: "bg-purple-500/15 text-purple-400" },
  JPG: { label: "IMG", className: "bg-purple-500/15 text-purple-400" },
  JPEG: { label: "IMG", className: "bg-purple-500/15 text-purple-400" },
  IFC: { label: "IFC", className: "bg-amber-500/15 text-amber-400" },
  RVT: { label: "RVT", className: "bg-amber-500/15 text-amber-400" },
};

export function FileTypeIcon({ fileType, className }: { fileType: string; className?: string }) {
  const style = FILE_TYPE_STYLES[fileType.toUpperCase()];

  return (
    <div
      className={cn(
        "flex h-9 w-9 shrink-0 items-center justify-center rounded-md text-[10px] font-bold",
        style?.className ?? "bg-muted text-muted-foreground",
        className
      )}
    >
      {style ? style.label : <FileGenericIcon className="h-4 w-4" />}
    </div>
  );
}

export function FolderTypeIcon({ className }: { className?: string }) {
  return (
    <div className={cn("flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-amber-500/15", className)}>
      <svg viewBox="0 0 24 24" fill="none" className="h-4 w-4 text-amber-400">
        <path
          d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7Z"
          fill="currentColor"
        />
      </svg>
    </div>
  );
}
