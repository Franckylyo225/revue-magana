import { z } from "zod";
export const LONGUEUR_MIN = 12;
export const motDePasse = z.string().min(LONGUEUR_MIN, `Le mot de passe doit compter au moins ${LONGUEUR_MIN} caractères.`).max(200, "Mot de passe trop long.");
