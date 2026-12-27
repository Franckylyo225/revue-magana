"use server";
import { and, eq, max, ne, sql } from "drizzle-orm";
import { z } from "zod";
import { schema, transaction, type Tx } from "@/db";
import { enumerer, manquesArticle, manquesVitaux } from "@/lib/controle";
import { actualiserSite, adresseWeb, doc, doi, fichier, garde, id as uuid, image, jour, Refus, texte } from "@/lib/garde";
import { slugifier } from "@/lib/texte";
import type { StatutArticle } from "@/lib/types";

const { articles, articleAuteurs, numeros } = schema;

const Donnees = z.object({
  titre: texte(500).min(1, "Donnez un titre à l'article."),
  sousTitre: texte(500),
  slug: texte(200),
  type: z.enum(schema.typeArticle.enumValues),
  numeroId: uuid.nullable(),
  corps: doc, references: doc,
  resumes: z.array(z.object({
    code: z.string().regex(/^[a-z0-9-]{1,30}$/, "Langue de résumé incorrecte."),
    langue: texte(60).min(1, "Nommez la langue de chaque résumé."),
    titre: texte(500), texte: doc, motsCles: z.array(texte(120).min(1)).max(30, "30 mots-clés au maximum."),
  })).max(8).refine((l) => new Set(l.map((r) => r.code)).size === l.length, "Deux résumés ont la même langue."),
  image, pdf: fichier, doi, urlOriginale: adresseWeb, metaDescription: texte(320),
  recuLe: jour, accepteLe: jour, datePublication: jour,
  auteurs: z.array(z.object({ auteurId: uuid, role: z.enum(schema.roleAuteur.enumValues) })).max(60)
    .refine((l) => new Set(l.map((a) => a.auteurId)).size === l.length, "La même personne figure deux fois parmi les auteurs."),
});
export type SaisieArticle = z.input<typeof Donnees>;
/** « enregistrer » garde le statut ; les autres intentions le changent. */
export type Intention = "enregistrer" | "publier" | "brouillon";

const aujourdhui = () => new Date().toISOString().slice(0, 10);

async function slugLibre(tx: Tx, voulu: string, titre: string, idArticle: string | null) {
  const explicite = slugifier(voulu), base = explicite || slugifier(titre) || "article";
  for (let i = 1; i < 50; i++) {
    const s = i === 1 ? base : `${base}-${i}`;
    const [pris] = await tx.select({ id: articles.id }).from(articles).where(idArticle ? and(eq(articles.slug, s), ne(articles.id, idArticle)) : eq(articles.slug, s));
    if (!pris) return s;
    if (explicite) throw new Refus(`L'adresse « ${s} » est déjà prise par un autre article.`);
  }
  throw new Refus("Choisissez une autre adresse pour cet article.");
}

export const enregistrerArticle = garde(async (u, idBrut: string | null, version: number, brut: SaisieArticle, intention: Intention) => {
  const idArticle = uuid.nullable().parse(idBrut), d = Donnees.parse(brut);
  z.enum(["enregistrer", "publier", "brouillon"]).parse(intention);

  const r = await transaction(async (tx) => {
    const avant = idArticle ? (await tx.select().from(articles).where(eq(articles.id, idArticle)).for("update"))[0] : null;
    if (idArticle && !avant) throw new Refus("Cet article a été supprimé.");
    if (avant && avant.version !== version) throw new Refus("Une autre personne a modifié cet article entre-temps. Copiez votre texte si besoin, puis rechargez la page.");
    const numero = d.numeroId ? (await tx.select().from(numeros).where(eq(numeros.id, d.numeroId)).for("update"))[0] : null;
    if (d.numeroId && !numero) throw new Refus("Le numéro choisi n'existe plus.");

    const manques = intention === "publier" ? manquesArticle(d) : manquesVitaux(d), numeroPublie = numero?.statut === "publie";
    let statut: StatutArticle = avant?.statut ?? "brouillon", message = "";
    if (intention === "publier") {
      if (manques.length) throw new Refus(`Pour publier, il manque ${enumerer(manques)}.`);
      statut = numeroPublie ? "publie" : "pret";
      message = numeroPublie ? "Article publié." : "Article prêt : il sera visible dès la publication de son numéro.";
    } else if (intention === "brouillon") {
      statut = "brouillon";
      message = avant?.statut === "publie" ? "Article retiré du site." : "Article repassé en brouillon.";
    } else if (statut === "publie") {
      if (!numeroPublie) { statut = "pret"; message = "Son numéro n'est pas publié : l'article n'est plus visible sur le site."; }
      else if (manques.length) throw new Refus(`Cet article est en ligne : il manque ${enumerer(manques)}.`);
    } else if (statut === "pret" && manques.length) {
      statut = "brouillon"; message = `Repassé en brouillon : il manque ${enumerer(manques)}.`;
    }

    const memeNumero = !!avant && avant.numeroId === d.numeroId;
    let ordre = avant?.ordre ?? 0;
    if (!memeNumero) {
      ordre = d.numeroId ? ((await tx.select({ m: max(articles.ordre) }).from(articles).where(eq(articles.numeroId, d.numeroId)))[0].m ?? 0) + 1 : 0;
      // Le sommaire change : un éditeur ouvert sur l'un de ces numéros doit recharger.
      for (const n of [avant?.numeroId, d.numeroId]) if (n) await tx.update(numeros).set({ version: sql`${numeros.version} + 1` }).where(eq(numeros.id, n));
    }
    const { auteurs, ...champs } = d;
    const valeurs = {
      ...champs, statut, ordre, modifiePar: u.id, modifieLe: new Date(),
      // Une adresse en ligne ne change plus : elle est citée ailleurs.
      slug: avant?.statut === "publie" && statut === "publie" ? avant.slug : await slugLibre(tx, d.slug, d.titre, idArticle),
      datePublication: d.datePublication ?? (statut === "publie" ? numero?.datePublication ?? aujourdhui() : null),
      publieLe: statut === "publie" ? avant?.publieLe ?? new Date() : avant?.publieLe ?? null,
    };
    const [a] = avant
      ? await tx.update(articles).set({ ...valeurs, version: avant.version + 1 }).where(eq(articles.id, avant.id)).returning()
      : await tx.insert(articles).values(valeurs).returning();
    await tx.delete(articleAuteurs).where(eq(articleAuteurs.articleId, a.id));
    if (auteurs.length) await tx.insert(articleAuteurs).values(auteurs.map((x, i) => ({ articleId: a.id, ...x, ordre: i })));
    return { a, message, visible: avant?.statut === "publie" || a.statut === "publie" };
  });
  if (r.visible) actualiserSite();
  const { a } = r;
  return { id: a.id, version: a.version, slug: a.slug, statut: a.statut, datePublication: a.datePublication, message: r.message };
});

export const supprimerArticle = garde(async (_u, idBrut: string) => {
  const idArticle = uuid.parse(idBrut);
  await transaction(async (tx) => {
    const [a] = await tx.select().from(articles).where(eq(articles.id, idArticle)).for("update");
    if (!a) return;
    if (a.statut === "publie") throw new Refus("Cet article est en ligne : retirez-le d'abord du site.");
    if (a.numeroId) await tx.update(numeros).set({ version: sql`${numeros.version} + 1` }).where(eq(numeros.id, a.numeroId));
    await tx.delete(articles).where(eq(articles.id, idArticle));
  });
  return { ok: true };
});
