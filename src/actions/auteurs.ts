"use server";
import { and, eq, ne } from "drizzle-orm";
import { z } from "zod";
import { db, schema, transaction, type Tx } from "@/db";
import { actualiserSite, doc, garde, id as uuid, image, Refus, texte } from "@/lib/garde";
import { auteursPublics } from "@/lib/requetes";
import { nomComplet, normaliser, slugifier } from "@/lib/texte";

const { auteurs, articleAuteurs, numeroDirecteurs } = schema;
const Identite = z.object({ prenom: texte(120), nom: texte(120).min(1, "Indiquez le nom."), affiliation: texte(300), fonction: texte(300) });
const Fiche = Identite.extend({ slug: texte(120), bio: doc, photo: image });
export type SaisieAuteur = z.input<typeof Fiche>;

async function slugLibre(tx: Tx, voulu: string, nom: string, id: string | null) {
  const explicite = slugifier(voulu), base = explicite || slugifier(nom) || "auteur";
  for (let i = 1; i < 50; i++) {
    const s = i === 1 ? base : `${base}-${i}`;
    const [pris] = await tx.select({ id: auteurs.id }).from(auteurs).where(id ? and(eq(auteurs.slug, s), ne(auteurs.id, id)) : eq(auteurs.slug, s));
    if (!pris) return s;
    if (explicite) throw new Refus(`L'adresse « ${s} » est déjà prise par une autre fiche.`);
  }
  throw new Refus("Choisissez une autre adresse pour cette fiche.");
}

export const enregistrerAuteur = garde(async (_u, idBrut: string | null, brut: SaisieAuteur) => {
  const id = uuid.nullable().parse(idBrut), d = Fiche.parse(brut);
  const public_ = !!id && (await auteursPublics()).some((a) => a.id === id);
  const f = await transaction(async (tx) => {
    const avant = id ? (await tx.select().from(auteurs).where(eq(auteurs.id, id)).for("update"))[0] : null;
    if (id && !avant) throw new Refus("Cette fiche a été supprimée.");
    const v = { ...d, slug: public_ ? avant!.slug : await slugLibre(tx, d.slug, nomComplet(d), id), modifieLe: new Date() };
    return (avant ? await tx.update(auteurs).set(v).where(eq(auteurs.id, avant.id)).returning() : await tx.insert(auteurs).values(v).returning())[0];
  });
  if (public_) actualiserSite();
  return { id: f.id, slug: f.slug };
});

/** Création depuis un article : signale d'abord une fiche existante au même nom. */
export const creerAuteurRapide = garde(async (_u, brut: z.input<typeof Identite>, malgreTout: boolean) => {
  const d = Identite.parse(brut);
  if (!malgreTout) {
    const voulu = normaliser(nomComplet(d));
    const meme = (await db.select().from(auteurs)).find((a) => normaliser(nomComplet(a)) === voulu);
    if (meme) return { existe: { id: meme.id, prenom: meme.prenom, nom: meme.nom, affiliation: meme.affiliation } };
  }
  const f = await transaction(async (tx) => (await tx.insert(auteurs).values({ ...d, slug: await slugLibre(tx, "", nomComplet(d), null) }).returning())[0]);
  return { cree: { id: f.id, prenom: f.prenom, nom: f.nom, affiliation: f.affiliation } };
});

export const supprimerAuteur = garde(async (_u, idBrut: string) => {
  const id = uuid.parse(idBrut);
  await transaction(async (tx) => {
    if (await tx.$count(articleAuteurs, eq(articleAuteurs.auteurId, id))) throw new Refus("Cette fiche est liée à des articles : elle ne peut pas être supprimée.");
    if (await tx.$count(numeroDirecteurs, eq(numeroDirecteurs.auteurId, id))) throw new Refus("Cette personne dirige un numéro : sa fiche ne peut pas être supprimée.");
    await tx.delete(auteurs).where(eq(auteurs.id, id));
  });
  return { ok: true };
});
