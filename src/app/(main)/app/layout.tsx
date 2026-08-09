import React from "react";
import DashboardNavbar from "@/components/dashboard/dashboard-navbar";
import DashboardSidebar from "@/components/dashboard/dashboard-sidebar";
import { WorkspaceProvider } from "@/components/dashboard/workspace-provider";
import { requireWorkspaceContext } from "@/lib/workspace";
import { getStorageUsage } from "@/lib/data/storage";
import { createClient } from "@/lib/supabase/server";

interface Props {
  children: React.ReactNode;
}

const DashboardLayout = async ({ children }: Props) => {
  const { workspace, member } = await requireWorkspaceContext();
  const supabase = createClient();

  const [{ data: profile }, storageUsage] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", member.user_id).single(),
    getStorageUsage(workspace.id),
  ]);

  return (
    <WorkspaceProvider
      value={{
        workspace,
        memberId: member.id,
        role: member.role,
        jobTitle: member.job_title,
        profile: profile ?? { id: member.user_id, full_name: null, avatar_url: null, created_at: new Date().toISOString() },
      }}
    >
      <div className="flex flex-col min-h-screen w-full">
        <DashboardNavbar />
        <main className="flex flex-col lg:flex-row flex-1 size-full">
          <DashboardSidebar storageUsage={storageUsage} />
          <div className="w-full pt-16 lg:pl-72">
            <div className="p-4 md:p-8 max-w-[1400px] mx-auto w-full">{children}</div>
          </div>
        </main>
      </div>
    </WorkspaceProvider>
  );
};

export default DashboardLayout;
