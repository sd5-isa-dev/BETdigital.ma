"use client";

import { useTransition } from "react";
import Link from "next/link";
import { ChevronDownIcon, LogOutIcon, SettingsIcon, UserIcon } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { signOutAction } from "@/lib/actions/auth";
import { initialsOf } from "@/lib/format";
import { useWorkspace } from "@/components/dashboard/workspace-provider";

export function UserMenu() {
  const { profile, jobTitle } = useWorkspace();
  const [isPending, startTransition] = useTransition();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger className="flex items-center gap-2 rounded-md px-2 py-1.5 outline-none hover:bg-accent/40 transition-colors">
        <Avatar className="h-8 w-8">
          <AvatarImage src={profile.avatar_url ?? undefined} alt={profile.full_name ?? "Utilisateur"} />
          <AvatarFallback>{initialsOf(profile.full_name)}</AvatarFallback>
        </Avatar>
        <span className="hidden sm:flex flex-col items-start leading-tight">
          <span className="text-sm font-medium">{profile.full_name ?? "Utilisateur"}</span>
          <span className="text-xs text-muted-foreground">{jobTitle ?? "Membre"}</span>
        </span>
        <ChevronDownIcon className="hidden sm:block size-4 text-muted-foreground" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuItem asChild>
          <Link href="/app/settings">
            <UserIcon className="size-4 mr-2" />
            Mon profil
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link href="/app/settings">
            <SettingsIcon className="size-4 mr-2" />
            Paramètres
          </Link>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          disabled={isPending}
          onClick={() => startTransition(() => signOutAction())}
          className="text-destructive focus:text-destructive"
        >
          <LogOutIcon className="size-4 mr-2" />
          Se déconnecter
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
