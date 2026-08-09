"use client";

import { createContext, useContext, type ReactNode } from "react";
import type { MemberRole, Profile, Workspace } from "@/types";

export interface WorkspaceProviderValue {
  workspace: Workspace;
  memberId: string;
  role: MemberRole;
  jobTitle: string | null;
  profile: Profile;
}

const WorkspaceCtx = createContext<WorkspaceProviderValue | null>(null);

export function WorkspaceProvider({
  value,
  children,
}: {
  value: WorkspaceProviderValue;
  children: ReactNode;
}) {
  return <WorkspaceCtx.Provider value={value}>{children}</WorkspaceCtx.Provider>;
}

export function useWorkspace() {
  const ctx = useContext(WorkspaceCtx);
  if (!ctx) {
    throw new Error("useWorkspace must be used within a WorkspaceProvider (inside src/app/(main)/app/layout.tsx)");
  }
  return ctx;
}

export function useIsContributor() {
  const { role } = useWorkspace();
  return role === "admin" || role === "editor" || role === "project_manager";
}

export function useIsAdmin() {
  const { role } = useWorkspace();
  return role === "admin";
}
