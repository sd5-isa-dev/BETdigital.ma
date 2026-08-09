import { z } from "zod";

export const SignInSchema = z.object({
    email: z.string().email({
        message: "Adresse email invalide",
    }),
    password: z.string().min(1, {
        message: "Le mot de passe est requis",
    }),
});

export type SignInSchemaType = z.infer<typeof SignInSchema>;
