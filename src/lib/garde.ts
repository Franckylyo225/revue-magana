import "server-only";
import { revalidatePath } from "next/cache";
import { unstable_rethrow } from "next/navigation";
import { z } from "zod";
import { utilisateurCourant } from "./auth";
import type { DocRiche, Marque, Noeud } from "./types";
import { lienSur } from "./texte";

/** Refus expliqué à l'utilisateur ; annule la transaction en cours. */
export class Refus extends Error {}

type Utilisateur = NonNullable<Awaited<ReturnType<typeof utilisateurCourant>>>;
export type Echec = { erreur: string };

/**
 * Enveloppe de toutes les actions du back-office : vérifie la session et le rôle en base
 * avant d'exécuter quoi que ce soit, et traduit les erreurs en messages.
 */
export const garde = <P extends unknown[], R>(f: (u: Utilisateur, ...p: P) => Promise<R>, role?: "super") =>
  async (...p: P): Promise<R | Echec> => {
    try {
      const u = await utilisateurCourant();
      if (!u) return { erreur: "Votre session a expiré. Reconnectez-vous dans un autre onglet, puis recommencez : votre saisie reste ici." };
      if (role === "super" && u.role !== "super") return { erreur: "Action réservée aux super administrateurs." };
      return await f(u, ...p);
    } catch (e) {
      unstable_rethrow(e);
      if (e instanceof Refus) return { erreur: e.message };
      if (e instanceof z.ZodError) return { erreur: e.issues[0]?.message ?? "Saisie incorrecte." };
      const code = (e as { code?: string; cause?: { code?: string } }).cause?.code ?? (e as { code?: string }).code;
      if (code === "23505") return { erreur: "Cette adresse ou ce numéro est déjà utilisé." };
      if (code === "23503") return { erreur: "Un élément lié a été supprimé entre-temps. Rechargez la page." };
      console.error(e);
      return { erreur: "L'enregistrement a échoué. Réessayez dans un instant." };
    }
  };

/** Le site public est statique : on le régénère après chaque changement visible. */
export const actualiserSite = () => revalidatePath("/", "layout");

const supabase = () => process.env.SUPABASE_URL?.replace(/\/+$/, "");
/** Fichier hébergé par la revue. Les images doivent l'être : le site ne sait pas optimiser celles d'ailleurs. */
export const estMedia = (s: string) => {
  const base = supabase();
  return /^\/(medias|images|logos)\/[\w.-]+$/.test(s) || (!!base && s.startsWith(`${base}/storage/v1/object/public/`));
};

/** Recopie le document de l'éditeur en ne gardant que la structure attendue. */
export function nettoyerDoc(brut: unknown): DocRiche | null {
  const noeud = (x: unknown, prof: number): Noeud | null => {
    if (!x || typeof x !== "object" || prof > 30) return null;
    const n = x as Record<string, unknown>;
    if (typeof n.type !== "string") return null;
    const attrs = n.attrs && typeof n.attrs === "object" ? (n.attrs as Record<string, unknown>) : undefined;
    if (n.type === "text") {
      if (typeof n.text !== "string" || !n.text) return null;
      const marks = (Array.isArray(n.marks) ? n.marks : []).filter((m): m is Marque => !!m && typeof m.type === "string" && (m.type !== "link" || !!lienSur(m.attrs?.href)));
      return { type: "text", text: n.text, ...(marks.length ? { marks } : {}) };
    }
    if (n.type === "figure" && !estMedia(String(attrs?.src ?? ""))) return null;
    const content = (Array.isArray(n.content) ? n.content : []).map((e) => noeud(e, prof + 1)).filter((e): e is Noeud => !!e);
    return { type: n.type, ...(attrs ? { attrs } : {}), ...(content.length ? { content } : {}) };
  };
  const d = noeud(brut, 0);
  return d?.type === "doc" && d.content?.length ? (d as DocRiche) : null;
}

/* Briques de validation communes */
export const id = z.uuid("Identifiant incorrect.");
export const doc = z.unknown().transform(nettoyerDoc);
export const texte = (max: number) => z.string().trim().max(max, `Texte trop long (${max} caractères au maximum).`);
export const jour = z.union([z.literal("").transform(() => null), z.null(), z.iso.date("Date incorrecte.")]);
export const image = z.union([z.literal("").transform(() => null), z.null(), z.string().refine(estMedia, "Image non reconnue : téléversez-la depuis le formulaire.")]);
export const fichier = z.union([z.literal("").transform(() => null), z.null(), z.string().refine((s) => !!lienSur(s), "Adresse de fichier incorrecte.")]);
export const doi = texte(200).transform((s) => s.replace(/^(https?:\/\/(dx\.)?doi\.org\/|doi:\s*)/i, ""))
  .refine((s) => !s || /^10\.\d{4,9}\/\S+$/.test(s), "DOI incorrect : il commence par 10. (exemple : 10.46711/magana.2026.3.1).");
export const adresseWeb = texte(500).refine((s) => !s || /^https?:\/\/\S+$/i.test(s), "Adresse web incorrecte : elle commence par https://");
