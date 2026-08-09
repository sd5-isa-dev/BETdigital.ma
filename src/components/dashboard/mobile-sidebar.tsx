"use client";

import { useTransition } from "react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { SIDEBAR_LINKS } from "@/constants/links";
import { LogOutIcon, MenuIcon, SearchIcon } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOutAction } from "@/lib/actions/auth";
import { initialsOf } from "@/lib/format";
import { useWorkspace } from "@/components/dashboard/workspace-provider";
import { cn } from "@/functions";

const MobileSidebar = () => {
  const pathname = usePathname();
  const { profile, jobTitle, workspace } = useWorkspace();
  const [isPending, startTransition] = useTransition();

  return (
    <div className="flex lg:hidden">
      <Sheet>
        <SheetTrigger asChild>
          <Button size="icon" variant="ghost" className="flex lg:hidden">
            <MenuIcon className="size-5" />
          </Button>
        </SheetTrigger>
        <SheetContent className="w-screen max-w-full">
          <div className="flex flex-col w-full mt-10 py-3 h-full">
            <div className="flex items-center gap-3 rounded-md border border-border px-3 py-2">
              <Avatar className="h-9 w-9">
                <AvatarImage src={profile.avatar_url ?? undefined} />
                <AvatarFallback>{initialsOf(profile.full_name)}</AvatarFallback>
              </Avatar>
              <div className="leading-tight">
                <p className="text-sm font-medium">{profile.full_name ?? "Utilisateur"}</p>
                <p className="text-xs text-muted-foreground">{jobTitle ?? workspace.name}</p>
              </div>
            </div>

            <Button variant="outline" className="w-full justify-start gap-2 px-2 mt-4">
              <SearchIcon className="size-4" />
              <span className="text-sm">Rechercher...</span>
            </Button>

            <ul className="w-full space-y-2 py-5">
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
                      <link.icon strokeWidth={2} className="size-[18px] mr-1.5" />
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

            <div className="flex flex-col w-full mt-auto pb-4">
              <Button
                size="sm"
                variant="ghost"
                disabled={isPending}
                className="w-full justify-start gap-2 px-4"
                onClick={() => startTransition(() => signOutAction())}
              >
                <LogOutIcon className="size-4 mr-1.5" />
                Se déconnecter
              </Button>
            </div>
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
};

export default MobileSidebar;
