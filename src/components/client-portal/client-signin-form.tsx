"use client";

import { useTransition } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import Link from "next/link";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { SignInSchema, SignInSchemaType } from "@/schema";
import LoadingIcon from "@/components/ui/loading-icon";
import { signInAction } from "@/lib/actions/auth";

export function ClientSignInForm() {
  const [isPending, startTransition] = useTransition();

  const form = useForm<SignInSchemaType>({
    resolver: zodResolver(SignInSchema),
    defaultValues: { email: "", password: "" },
  });

  const onSubmit = (values: SignInSchemaType) => {
    startTransition(async () => {
      const result = await signInAction(values, "/client/dashboard");
      if (result?.error) toast.error(result.error);
    });
  };

  return (
    <div className="mx-auto mt-24 w-full max-w-sm">
      <h1 className="text-center text-2xl">Connexion à votre espace client</h1>
      <p className="mt-2 text-center text-sm text-muted-foreground">Suivez l&apos;avancement de vos projets et échangez avec notre équipe.</p>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="mt-8 flex flex-col gap-4">
          <FormField
            control={form.control}
            name="email"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Email</FormLabel>
                <FormControl>
                  <Input placeholder="vous@entreprise.ma" disabled={isPending} {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="password"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Mot de passe</FormLabel>
                <FormControl>
                  <Input type="password" placeholder="••••••••" disabled={isPending} {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <Button type="submit" disabled={isPending} className="mt-2 w-full">
            {isPending ? <LoadingIcon size="sm" className="mr-2" /> : "Se connecter"}
          </Button>
        </form>
      </Form>

      <p className="mt-6 text-center text-sm text-muted-foreground">
        Pas encore de compte ?{" "}
        <Link href="/client/signup" className="text-primary hover:underline">
          Soumettre un projet
        </Link>
      </p>
    </div>
  );
}
