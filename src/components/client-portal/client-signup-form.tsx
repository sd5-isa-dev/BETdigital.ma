"use client";

import { useState, useTransition } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import Link from "next/link";
import { toast } from "sonner";
import { z } from "zod";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import LoadingIcon from "@/components/ui/loading-icon";
import { clientSignUpAction } from "@/lib/actions/client-auth";

const ClientSignUpSchema = z.object({
  fullName: z.string().min(2, { message: "Le nom complet est requis" }),
  email: z.string().email({ message: "Adresse email invalide" }),
  password: z.string().min(8, { message: "Le mot de passe doit contenir au moins 8 caractères" }),
});
type ClientSignUpSchemaType = z.infer<typeof ClientSignUpSchema>;

export function ClientSignUpForm() {
  const [isPending, startTransition] = useTransition();
  const [submitted, setSubmitted] = useState(false);

  const form = useForm<ClientSignUpSchemaType>({
    resolver: zodResolver(ClientSignUpSchema),
    defaultValues: { fullName: "", email: "", password: "" },
  });

  const onSubmit = (values: ClientSignUpSchemaType) => {
    startTransition(async () => {
      const result = await clientSignUpAction(values);
      if (result?.error) {
        toast.error(result.error);
        return;
      }
      setSubmitted(true);
    });
  };

  if (submitted) {
    return (
      <div className="mx-auto mt-24 w-full max-w-sm text-center">
        <h1 className="text-2xl">Vérifiez votre boîte mail</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Un email de confirmation a été envoyé. Cliquez sur le lien pour activer votre compte et soumettre votre
          projet.
        </p>
      </div>
    );
  }

  return (
    <div className="mx-auto mt-24 w-full max-w-sm">
      <h1 className="text-center text-2xl">Créer votre compte client</h1>
      <p className="mt-2 text-center text-sm text-muted-foreground">Pour soumettre un projet et suivre son avancement.</p>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="mt-8 flex flex-col gap-4">
          <FormField
            control={form.control}
            name="fullName"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Nom complet</FormLabel>
                <FormControl>
                  <Input placeholder="Votre nom" disabled={isPending} {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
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
            {isPending ? <LoadingIcon size="sm" className="mr-2" /> : "Créer mon compte"}
          </Button>
        </form>
      </Form>

      <p className="mt-6 text-center text-sm text-muted-foreground">
        Déjà un compte ?{" "}
        <Link href="/client/signin" className="text-primary hover:underline">
          Se connecter
        </Link>
      </p>
    </div>
  );
}
