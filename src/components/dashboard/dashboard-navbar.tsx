"use client";

import Link from "next/link";
import { BellIcon } from "lucide-react";
import Icons from "@/components/global/icons";
import Container from "@/components/global/container";
import { Button } from "@/components/ui/button";
import MobileSidebar from "@/components/dashboard/mobile-sidebar";
import { UserMenu } from "@/components/dashboard/user-menu";

const DashboardNavbar = () => {
  return (
    <header
      id="dashboard-navbar"
      className="fixed top-0 inset-x-0 w-full h-16 bg-background/80 backdrop-blur-md border-b border-border/50 px-4 z-50"
    >
      <Container className="flex items-center justify-between size-full">
        <div className="flex items-center">
          <Link href="/app" className="flex items-center gap-x-2">
            <Icons.icon className="w-6" />
            <span className="text-lg font-semibold">BETdigital</span>
          </Link>
        </div>
        <div className="flex items-center gap-x-2">
          <Button size="icon" variant="ghost" className="relative">
            <BellIcon className="size-5" />
          </Button>
          <div className="hidden lg:block">
            <UserMenu />
          </div>
          <MobileSidebar />
        </div>
      </Container>
    </header>
  );
};

export default DashboardNavbar;
