import type { ReactNode } from "react";
import { ClientPortalNavbar } from "@/components/client-portal/client-navbar";

export default function ClientPortalLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col">
      <ClientPortalNavbar />
      <main className="flex-1">{children}</main>
    </div>
  );
}
