import { z } from "zod";

const regex = {
    password: /^(?=.*[A-Za-z])(?=.*\d)(?=.*[@#$%^&*()_+\-=\[\]{};':"\\|,.<>/?]).{8,}$/,
};

export const SignUpSchema = z.object({
    fullName: z.string().min(2, {
        message: "Le nom complet est requis",
    }),
    companyName: z.string().min(2, {
        message: "Le nom de l'entreprise est requis",
    }),
    email: z.string().email({
        message: "Adresse email invalide",
    }),
    password: z.string().min(8, {
        message: "Le mot de passe doit contenir au moins 8 caractères",
    }).max(72, {
        message: "Le mot de passe doit contenir au plus 72 caractères",
    }).regex(regex.password, {
        message: "Le mot de passe doit contenir au moins 1 lettre, 1 chiffre et 1 caractère spécial",
    }),
});

export type SignUpSchemaType = z.infer<typeof SignUpSchema>;
