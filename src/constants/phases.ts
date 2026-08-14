import type { ProjectPhase } from "@/types";

export interface PhaseInfo {
  value: ProjectPhase;
  step: number;
  label: string;
  clientDescription: string;
}

export const PROJECT_PHASES: PhaseInfo[] = [
  {
    value: "submitted",
    step: 1,
    label: "Import des données",
    clientDescription: "Vos plans et cahier des charges ont été soumis pour démarrer l'étude.",
  },
  {
    value: "quote",
    step: 2,
    label: "Étude & Devis",
    clientDescription: "Analyse de vos fichiers, devis détaillé et planning de réalisation en préparation.",
  },
  {
    value: "production",
    step: 3,
    label: "Production & Suivi",
    clientDescription: "Conception technique et modélisation en cours, suivie en temps réel.",
  },
  {
    value: "review",
    step: 4,
    label: "Revue & Validation",
    clientDescription: "Échanges avec notre équipe et validation de chaque étape clé avant livraison.",
  },
  {
    value: "delivered",
    step: 5,
    label: "Livraison",
    clientDescription: "Votre dossier complet est disponible, avec suivi technique pendant le chantier.",
  },
];

export function phaseInfo(phase: ProjectPhase): PhaseInfo {
  return PROJECT_PHASES.find((p) => p.value === phase) ?? PROJECT_PHASES[0];
}

/**
 * Reference checklist of typical VRD (Voirie et Réseaux Divers) deliverables,
 * shown to the internal team as a production guide once a project reaches
 * the "Production & Suivi" phase. Informational only — not a DB-backed
 * workflow — technicians upload the corresponding Plans/Documents as they're
 * produced.
 */
export const VRD_DELIVERABLES_CHECKLIST: { category: string; items: string[] }[] = [
  {
    category: "Assainissement",
    items: [
      "Terrassement généraux voirie",
      "Tracé en plan voirie",
      "Profil en long voirie",
      "Profil en travers type voirie",
      "Cubature (remblais, déblai et structures de chaussée)",
      "Tracé en plan (EU + EP + EG)",
      "Profil en long par réseau",
      "Plan type des ouvrages, note de calcul",
      "Métré détaillé d'assainissement",
    ],
  },
  {
    category: "Eau potable",
    items: [
      "Plan tracé en plan Eau potable",
      "Plan tracé des nœuds et regards",
      "Métré détaillé AEP",
      "Note de calcul",
    ],
  },
  {
    category: "Électricité & Arrosage",
    items: ["Tracé en plan éclairage", "Note de calcul de puissance électrique", "Tracé en plan arrosage", "Estimation du projet"],
  },
  {
    category: "Ponts et chaussées",
    items: [
      "Plan de contraintes",
      "Tracé en plan",
      "Profil en long",
      "Profil en travers type courant",
      "Plan de calage des ouvrages",
      "Plan type des ouvrages (murs de soutènement, dalot, pont...)",
      "Plan d'adaptation de coffrage",
      "Métré détaillé des ouvrages",
      "Note de calcul hydraulique et hydrologique",
      "Cubature, estimation et bordereau",
    ],
  },
];
