"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronDownIcon, SearchIcon } from "lucide-react";
import { SIDEBAR_LINKS } from "@/constants/links";
import { Button, buttonVariants } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/functions";
import { useWorkspace } from "@/components/dashboard/workspace-provider";
import { bytesToGo, formatGo } from "@/lib/format";
import type { StorageUsage } from "@/types";

interface DashboardSidebarProps {
  storageUsage: StorageUsage;
}

const DashboardSidebar = ({ storageUsage }: DashboardSidebarProps) => {
  const pathname = usePathname();
  const { workspace } = useWorkspace();

  const usedBytes = storageUsage.documents_bytes + storageUsage.plans_bytes;
  const usedGo = bytesToGo(usedBytes);
  const limitGo = workspace.storage_limit_gb;
  const usedPct = limitGo > 0 ? Math.min(100, (usedGo / limitGo) * 100) : 0;

  return (
    <div
      id="sidebar"
      className="flex-col hidden lg:flex fixed left-0 top-16 bottom-0 z-40 bg-background border-r border-border/50 w-72"
    >
      <div className="flex flex-col size-full p-3">
        <Link
          href="/app/settings"
          className="flex items-center justify-between rounded-md border border-border bg-background px-3 py-2 text-sm hover:bg-accent/40 transition-colors"
        >
          <span className="flex flex-col items-start leading-tight">
            <span className="text-[11px] text-muted-foreground">Workspace</span>
            <span className="font-medium truncate max-w-[160px]">{workspace.name}</span>
          </span>
          <ChevronDownIcon className="size-4 text-muted-foreground shrink-0" />
        </Link>

        <Button variant="outline" className="mt-3 w-full justify-between px-2">
          <span className="flex items-center gap-x-1 text-foreground/80">
            <SearchIcon className="size-4" />
            <span className="text-sm">Rechercher...</span>
          </span>
          <span className="px-1 py-px text-xs rounded-sm bg-muted text-muted-foreground">⌘K</span>
        </Button>

        <ul className="w-full space-y-1 py-5">
          {SIDEBAR_LINKS.map((link) => {
            const isActive = link.href === "/app" ? pathname === "/app" : pathname.startsWith(link.href);

            return (
              <li key={link.href} className="w-full">
                <Link
                  href={link.href}
                  className={buttonVariants({
                    variant: "ghost",
                    className: cn(
                      "w-full !justify-start",
                      isActive ? "bg-muted text-primary" : "text-foreground/70"
                    ),
                  })}
                >
                  <link.icon strokeWidth={2} className="size-[18px] mr-2.5" />
                  {link.label}
                  {link.badge && (
                    <span className="ml-auto rounded bg-primary/15 px-1.5 py-0.5 text-[10px] font-semibold text-primary">
                      {link.badge}
                    </span>
                  )}
                </Link>
              </li>
            );
          })}
        </ul>

        <div className="mt-auto w-full rounded-lg border border-border bg-card/50 p-3">
          <p className="text-xs text-muted-foreground">Stockage utilisé</p>
          <Progress value={usedPct} className="mt-2 h-1.5" />
          <p className="mt-2 text-xs text-muted-foreground">
            {formatGo(usedBytes)} / {limitGo} Go
          </p>
        </div>
      </div>
    </div>
  );
};

export default DashboardSidebar;
