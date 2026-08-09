"use client";

import React, { useTransition } from 'react'
import Link from "next/link";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { motion } from "framer-motion";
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
import { SignUpSchema, SignUpSchemaType } from "@/schema";
import Icons from "../global/icons";
import { FADE_IN_VARIANTS } from "@/constants";
import LoadingIcon from "../ui/loading-icon";
import { signUpAction, verifySignupOtpAction, resendSignupOtpAction } from "@/lib/actions/auth";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "../ui/input-otp";

const SignUpForm = () => {
    const [isPending, startTransition] = useTransition();
    const [isVerifying, startVerifyTransition] = useTransition();
    const [isResending, startResendTransition] = useTransition();
    const [pendingSignup, setPendingSignup] = React.useState<{
        email: string;
        companyName: string;
    } | null>(null);
    const [otp, setOtp] = React.useState("");

    const form = useForm<SignUpSchemaType>({
        resolver: zodResolver(SignUpSchema),
        defaultValues: { fullName: "", companyName: "", email: "", password: "" },
    });

    const onSubmit = (values: SignUpSchemaType) => {
        startTransition(async () => {
            const result = await signUpAction(values);
            if (result?.error) {
                toast.error(result.error);
                return;
            }
            // If Supabase requires email confirmation, signUpAction returns {}
            // without redirecting (no session yet) — show the 6-digit code step.
            setPendingSignup({ email: values.email, companyName: values.companyName });
        });
    };

    const onVerify = () => {
        if (!pendingSignup || otp.length !== 6) return;
        startVerifyTransition(async () => {
            const result = await verifySignupOtpAction({
                email: pendingSignup.email,
                token: otp,
                companyName: pendingSignup.companyName,
            });
            if (result?.error) {
                toast.error(result.error);
                setOtp("");
            }
            // On success, verifySignupOtpAction redirects to /app itself.
        });
    };

    const onResend = () => {
        if (!pendingSignup) return;
        startResendTransition(async () => {
            const result = await resendSignupOtpAction(pendingSignup.email);
            if (result?.error) {
                toast.error(result.error);
                return;
            }
            toast.success("Un nouveau code a été envoyé.");
        });
    };

    if (pendingSignup) {
        return (
            <div className="flex flex-col text-center w-full">
                <motion.div variants={FADE_IN_VARIANTS} animate="visible" initial="hidden">
                    <div className="flex justify-center">
                        <Icons.icon className="w-8 h-8" />
                    </div>
                    <h1 className="text-2xl text-center mt-4">Vérifiez votre boîte mail</h1>
                    <p className="text-sm text-muted-foreground mt-2">
                        Entrez le code à 6 chiffres envoyé à <span className="text-foreground">{pendingSignup.email}</span>{" "}
                        pour activer votre compte.
                    </p>
                </motion.div>

                <motion.div
                    variants={FADE_IN_VARIANTS}
                    animate="visible"
                    initial="hidden"
                    className="w-full py-8 flex flex-col items-center gap-4"
                >
                    <InputOTP maxLength={6} value={otp} onChange={setOtp} disabled={isVerifying}>
                        <InputOTPGroup>
                            <InputOTPSlot index={0} />
                            <InputOTPSlot index={1} />
                            <InputOTPSlot index={2} />
                            <InputOTPSlot index={3} />
                            <InputOTPSlot index={4} />
                            <InputOTPSlot index={5} />
                        </InputOTPGroup>
                    </InputOTP>

                    <Button onClick={onVerify} disabled={isVerifying || otp.length !== 6} className="w-full">
                        {isVerifying ? <LoadingIcon size="sm" className="mr-2" /> : "Vérifier le code"}
                    </Button>

                    <p className="text-sm text-muted-foreground">
                        Pas reçu de code ?{" "}
                        <button
                            type="button"
                            onClick={onResend}
                            disabled={isResending}
                            className="text-primary hover:underline disabled:opacity-50"
                        >
                            {isResending ? "Envoi..." : "Renvoyer"}
                        </button>
                    </p>
                </motion.div>
            </div>
        );
    }

    return (
        <div className="flex flex-col text-center w-full">
            <motion.div variants={FADE_IN_VARIANTS} animate="visible" initial="hidden">
                <div className="flex justify-center">
                    <Link href="/">
                        <Icons.icon className="w-8 h-8" />
                    </Link>
                </div>
                <h1 className="text-2xl text-center mt-4">Créer votre espace de travail</h1>
                <p className="text-sm text-muted-foreground mt-2">Démarrez avec BETdigital en quelques secondes</p>
            </motion.div>

            <motion.div variants={FADE_IN_VARIANTS} animate="visible" initial="hidden" className="w-full py-8">
                <Form {...form}>
                    <form onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col gap-4 text-left">
                        <FormField
                            control={form.control}
                            name="fullName"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Nom complet</FormLabel>
                                    <FormControl>
                                        <Input placeholder="Yassine Bennani" disabled={isPending} {...field} />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                        <FormField
                            control={form.control}
                            name="companyName"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Nom de l&apos;entreprise</FormLabel>
                                    <FormControl>
                                        <Input placeholder="BETdigital" disabled={isPending} {...field} />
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
                                    <FormLabel>Mot de passe</FormLabel>
                                    <FormControl>
                                        <Input type="password" placeholder="••••••••" disabled={isPending} {...field} />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                        <Button type="submit" disabled={isPending} className="w-full mt-2">
                            {isPending ? <LoadingIcon size="sm" className="mr-2" /> : "Créer mon compte"}
                        </Button>
                    </form>
                </Form>

                <p className="text-sm text-muted-foreground mt-6">
                    Déjà un compte ?{" "}
                    <Link href="/auth/signin" className="text-primary hover:underline">
                        Se connecter
                    </Link>
                </p>
            </motion.div>
        </div>
    )
};

export default SignUpForm
