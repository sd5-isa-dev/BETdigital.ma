"use client";

import React, { useState, useTransition } from 'react'
import { useRouter, useSearchParams } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { motion } from "framer-motion";
import Link from "next/link";
import { toast } from "sonner";

import { Input } from "../ui/input";
import { Button } from "../ui/button";
import {
    Form,
    FormControl,
    FormField,
    FormItem,
    FormLabel,
    FormMessage,
} from "@/components/ui/form";
import { SignInSchema, SignInSchemaType } from "@/schema";
import Icons from "../global/icons";
import { FADE_IN_VARIANTS } from "@/constants";
import LoadingIcon from "../ui/loading-icon";
import { signInAction, requestPasswordResetAction } from "@/lib/actions/auth";
import { createClient } from "@/lib/supabase/client";

const SignInForm = () => {
    const router = useRouter();
    const params = useSearchParams();
    const redirectTo = params.get("redirect_to");

    const [isPending, startTransition] = useTransition();
    const [isGoogleLoading, setIsGoogleLoading] = useState(false);
    const [mode, setMode] = useState<"signin" | "reset">("signin");
    const [resetSent, setResetSent] = useState(false);

    const form = useForm<SignInSchemaType>({
        resolver: zodResolver(SignInSchema),
        defaultValues: { email: "", password: "" },
    });

    const onSubmit = (values: SignInSchemaType) => {
        startTransition(async () => {
            const result = await signInAction(values, redirectTo ?? undefined);
            if (result?.error) {
                toast.error(result.error);
            }
            // On success, signInAction redirects server-side to /app.
        });
    };

    const handleGoogle = async () => {
        setIsGoogleLoading(true);
        const supabase = createClient();
        const { error } = await supabase.auth.signInWithOAuth({
            provider: "google",
            options: { redirectTo: `${window.location.origin}/auth/callback` },
        });
        if (error) {
            toast.error("Impossible de continuer avec Google. Ce fournisseur est-il activé dans Supabase ?");
            setIsGoogleLoading(false);
        }
    };

    const handleResetRequest = async (email: string) => {
        if (!email) {
            toast.error("Veuillez saisir votre email d'abord.");
            return;
        }
        startTransition(async () => {
            const result = await requestPasswordResetAction(email);
            if (result.error) {
                toast.error(result.error);
                return;
            }
            setResetSent(true);
        });
    };

    return (
        <div className="flex flex-col text-center w-full">
            <motion.div variants={FADE_IN_VARIANTS} animate="visible" initial="hidden">
                <div className="flex justify-center">
                    <Link href="/">
                        <Icons.icon className="w-8 h-8" />
                    </Link>
                </div>
                <h1 className="text-2xl text-center mt-4">
                    {mode === "reset" ? "Réinitialiser le mot de passe" : "Connexion à BETdigital"}
                </h1>
                <p className="text-sm text-muted-foreground mt-2">
                    {mode === "reset"
                        ? resetSent
                            ? "Vérifiez votre boîte mail pour le lien de réinitialisation."
                            : "Saisissez votre email pour recevoir un lien de réinitialisation."
                        : "Accédez à l'espace de travail de votre équipe"}
                </p>
            </motion.div>

            {mode === "signin" ? (
                <motion.div variants={FADE_IN_VARIANTS} animate="visible" initial="hidden" className="w-full py-8">
                    <Button
                        size="lg"
                        type="button"
                        variant="tertiary"
                        disabled={isGoogleLoading || isPending}
                        onClick={handleGoogle}
                        className="w-full relative mb-4"
                    >
                        {isGoogleLoading ? (
                            <LoadingIcon size="sm" className="w-4 h-4 absolute left-4" />
                        ) : (
                            <Icons.google className="w-4 h-4 absolute left-4" />
                        )}
                        Continuer avec Google
                    </Button>

                    <div className="relative my-4 flex items-center">
                        <div className="flex-1 border-t border-border" />
                        <span className="px-3 text-xs text-muted-foreground">ou</span>
                        <div className="flex-1 border-t border-border" />
                    </div>

                    <Form {...form}>
                        <form onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col gap-4 text-left">
                            <FormField
                                control={form.control}
                                name="email"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Email</FormLabel>
                                        <FormControl>
                                            <Input placeholder="nom@entreprise.ma" disabled={isPending} {...field} />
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
                                        <div className="flex items-center justify-between">
                                            <FormLabel>Mot de passe</FormLabel>
                                            <button
                                                type="button"
                                                className="text-xs text-primary hover:underline"
                                                onClick={() => setMode("reset")}
                                            >
                                                Mot de passe oublié ?
                                            </button>
                                        </div>
                                        <FormControl>
                                            <Input type="password" placeholder="••••••••" disabled={isPending} {...field} />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                            <Button type="submit" disabled={isPending} className="w-full mt-2">
                                {isPending ? <LoadingIcon size="sm" className="mr-2" /> : "Se connecter"}
                            </Button>
                        </form>
                    </Form>

                    <p className="text-sm text-muted-foreground mt-6">
                        Pas encore de compte ?{" "}
                        <Link href={redirectTo ? `/auth/signup?redirect_to=${redirectTo}` : "/auth/signup"} className="text-primary hover:underline">
                            Créer un espace de travail
                        </Link>
                    </p>
                </motion.div>
            ) : (
                <motion.div variants={FADE_IN_VARIANTS} animate="visible" initial="hidden" className="w-full py-8 flex flex-col gap-4">
                    {!resetSent && (
                        <Input
                            autoFocus
                            type="email"
                            placeholder="nom@entreprise.ma"
                            disabled={isPending}
                            {...form.register("email")}
                        />
                    )}
                    {!resetSent ? (
                        <Button
                            type="button"
                            disabled={isPending}
                            onClick={() => handleResetRequest(form.getValues("email"))}
                            className="w-full"
                        >
                            {isPending ? <LoadingIcon size="sm" className="mr-2" /> : "Envoyer le lien"}
                        </Button>
                    ) : null}
                    <Button type="button" variant="ghost" onClick={() => setMode("signin")} className="w-full">
                        Retour à la connexion
                    </Button>
                </motion.div>
            )}
        </div>
    )
};

export default SignInForm
