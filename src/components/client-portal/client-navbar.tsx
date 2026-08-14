import Link from "next/link";
import Icons from "@/components/global/icons";
import Container from "@/components/global/container";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/server";
import { signOutAction } from "@/lib/actions/auth";

export async function ClientPortalNavbar() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  return (
    <header className="sticky top-0 z-50 w-full border-b border-border/50 bg-background/80 backdrop-blur-md">
      <Container className="flex h-16 items-center justify-between">
        <Link href="/client" className="flex items-center gap-2">
          <Icons.icon className="w-6" />
          <span className="text-lg font-semibold">BETdigital</span>
          <span className="ml-1 rounded bg-primary/15 px-1.5 py-0.5 text-[10px] font-semibold text-primary">Espace client</span>
        </Link>

        {user ? (
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" asChild>
              <Link href="/client/dashboard">Mes projets</Link>
            </Button>
            <form action={signOutAction}>
              <Button variant="outline" size="sm" type="submit">
                Se déconnecter
              </Button>
            </form>
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" asChild>
              <Link href="/client/signin">Se connecter</Link>
            </Button>
            <Button size="sm" asChild>
              <Link href="/client/signup">Soumettre un projet</Link>
            </Button>
          </div>
        )}
      </Container>
    </header>
  );
}
