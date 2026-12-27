"use server";
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { actualiserSite, estMedia, garde, Refus } from "@/lib/garde";
import { estClePage, nettoyer, PAGES, type Champ } from "@/lib/pages";
import { lienSur } from "@/lib/texte";

const { pages } = schema;

/** Un lien mal saisi disparaîtrait en silence du site : on le signale ici. */
function verifier(champs: Champ[], o: Record<string, unknown>) {
  for (const c of champs) {
    const v = o[c.cle];
    if (c.type === "liste") for (const e of v as Record<string, unknown>[]) verifier(c.champs!, e);
    if (typeof v !== "string" || !v) continue;
    if (c.cle === "logo" && !estMedia(v)) throw new Refus("Le logo doit être téléversé depuis le formulaire.");
    if ((c.type === "fichier" || ["lien", "licenceUrl", "linkedin", "facebook", "x"].includes(c.cle)) && !lienSur(v))
      throw new Refus(`« ${c.libelle} » : l'adresse doit commencer par https://`);
    if (c.cle === "email" && !/^\S+@\S+\.\S+$/.test(v)) throw new Refus("L'adresse e-mail de la rédaction est incorrecte.");
  }
}

export const enregistrerPage = garde(async (u, cle: string, brut: unknown, vueLe: string | null) => {
  if (!estClePage(cle)) throw new Refus("Page inconnue.");
  if (cle === "parametres" && u.role !== "super") throw new Refus("Action réservée aux super administrateurs.");
  const champs = PAGES[cle].groupes.flatMap((g) => g.champs);
  const contenu = nettoyer(champs, brut);
  verifier(champs, contenu);
  const [avant] = await db.select({ le: pages.modifieLe }).from(pages).where(eq(pages.cle, cle));
  if ((avant?.le.toISOString() ?? null) !== vueLe) throw new Refus("Une autre personne a modifié cette page entre-temps. Rechargez-la avant de l'enregistrer.");
  const v = { contenu, modifiePar: u.id, modifieLe: new Date() };
  await db.insert(pages).values({ cle, ...v }).onConflictDoUpdate({ target: pages.cle, set: v });
  actualiserSite();
  return { le: v.modifieLe.toISOString() };
});
