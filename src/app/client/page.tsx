import Link from "next/link";
import { ArrowRightIcon, FileUpIcon, CalculatorIcon, BuildingIcon, MessageSquareIcon, DownloadIcon } from "lucide-react";
import Container from "@/components/global/container";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { PROJECT_PHASES } from "@/constants/phases";

const STEP_ICONS = [FileUpIcon, CalculatorIcon, BuildingIcon, MessageSquareIcon, DownloadIcon];

export default function ClientPortalLandingPage() {
  return (
    <>
      <section className="border-b border-border/50 py-20">
        <Container className="text-center">
          <span className="rounded-full border border-border bg-muted px-3 py-1 text-xs text-muted-foreground">
            Espace client BETdigital
          </span>
          <h1 className="mx-auto mt-6 max-w-2xl text-4xl font-semibold tracking-tight sm:text-5xl">
            Soumettez votre projet, suivez son avancement en temps réel.
          </h1>
          <p className="mx-auto mt-4 max-w-xl text-muted-foreground">
            Importez vos plans et cahier des charges, échangez directement avec l&apos;ingénieur en charge de votre
            projet, et téléchargez votre dossier complet une fois livré.
          </p>
          <div className="mt-8 flex items-center justify-center gap-3">
            <Button size="lg" asChild>
              <Link href="/client/signup">
                Soumettre un projet
                <ArrowRightIcon className="ml-2 size-4" />
              </Link>
            </Button>
            <Button size="lg" variant="outline" asChild>
              <Link href="/client/signin">J&apos;ai déjà un compte</Link>
            </Button>
          </div>
        </Container>
      </section>

      <section className="py-20">
        <Container>
          <h2 className="text-center text-2xl font-semibold tracking-tight">Comment ça marche</h2>
          <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {PROJECT_PHASES.map((phase, i) => {
              const Icon = STEP_ICONS[i];
              return (
                <Card key={phase.value}>
                  <CardContent className="p-5">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/15">
                      <Icon className="h-5 w-5 text-primary" />
                    </div>
                    <p className="mt-4 text-xs font-medium text-primary">Étape {phase.step}</p>
                    <p className="mt-1 font-medium">{phase.label}</p>
                    <p className="mt-2 text-sm text-muted-foreground">{phase.clientDescription}</p>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </Container>
      </section>

      <section className="border-t border-border/50 py-16">
        <Container className="text-center">
          <h2 className="text-2xl font-semibold tracking-tight">Prêt à démarrer votre étude ?</h2>
          <p className="mt-2 text-muted-foreground">Créez votre compte client et soumettez votre premier projet en quelques minutes.</p>
          <Button size="lg" className="mt-6" asChild>
            <Link href="/client/signup">
              Soumettre un projet
              <ArrowRightIcon className="ml-2 size-4" />
            </Link>
          </Button>
        </Container>
      </section>
    </>
  );
}
