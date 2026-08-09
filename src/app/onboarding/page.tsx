"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import Link from "next/link";
import Icons from "@/components/global/icons";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createClient } from "@/lib/supabase/client";

export default function OnboardingPage() {
  const router = useRouter();
  const [companyName, setCompanyName] = useState("");
  const [jobTitle, setJobTitle] = useState("");
  const [isPending, startTransition] = useTransition();

  function handleSubmit() {
    if (!companyName.trim()) {
      toast.error("Le nom de votre entreprise est requis.");
      return;
    }

    startTransition(async () => {
      const supabase = createClient();
      const { error } = await supabase.rpc("create_workspace_with_owner", {
        _name: companyName,
        _job_title: jobTitle || null,
        _department: null,
      });

      if (error) {
        toast.error(error.message);
        return;
      }

      router.push("/app");
      router.refresh();
    });
  }

  return (
    <main className="flex min-h-screen w-full items-center justify-center px-4">
      <div className="w-full max-w-sm text-center">
        <div className="flex justify-center">
          <Link href="/">
            <Icons.icon className="w-8 h-8" />
          </Link>
        </div>
        <h1 className="mt-4 text-2xl">Créer votre espace de travail</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Vous n&apos;avez encore aucun espace de travail. Créez-en un pour commencer.
        </p>

        <div className="mt-8 flex flex-col gap-4 text-left">
          <div className="space-y-2">
            <Label htmlFor="onboarding-company">Nom de l&apos;entreprise</Label>
            <Input id="onboarding-company" placeholder="BETdigital" value={companyName} onChange={(e) => setCompanyName(e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="onboarding-role">Votre poste (optionnel)</Label>
            <Input id="onboarding-role" placeholder="Ingénieur Structure" value={jobTitle} onChange={(e) => setJobTitle(e.target.value)} />
          </div>
          <Button onClick={handleSubmit} disabled={isPending} className="mt-2 w-full">
            {isPending ? "Création..." : "Créer mon espace de travail"}
          </Button>
        </div>
      </div>
    </main>
  );
}
