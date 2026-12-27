"use server";
import { and, eq, inArray, sql } from "drizzle-orm";
import { z } from "zod";
import { schema, transaction, type Tx } from "@/db";
import { enumerer, manquesVitaux } from "@/lib/controle";
import { actualiserSite, doc, doi, fichier, garde, id as uuid, image, jour, Refus, texte } from "@/lib/garde";

const { articles, numeros, numeroDirecteurs } = schema;
const unique = (l: string[]) => new Set(l).size === l.length;

const Donnees = z.object({
  volume: z.number("Indiquez le volume.").int().min(1, "Le volume commence à 1.").max(999),
  numero: z.number("Indiquez le numéro.").int().min(0, "Numéro incorrect.").max(99),
  annee: z.number("Indiquez l'année.").int().min(1950, "Année incorrecte.").max(2100, "Année incorrecte."),
  titre: texte(500).min(1, "Donnez un titre ou un thème au numéro."),
  rubrique: texte(120), presentation: doc, doi, pdf: fichier, couverture: image, resumesSeulement: z.boolean(), datePublication: jour,
  directeurs: z.array(uuid).max(20).refine(unique, "La même personne figure deux fois à la direction."),
  articles: z.array(uuid).max(200).refine(unique, "Le même article figure deux fois au sommaire."),
});
export type SaisieNumero = z.input<typeof Donnees>;

const verrouiller = async (tx: Tx, id: string, version?: number) => {
  const [n] = await tx.select().from(numeros).where(eq(numeros.id, id)).for("update");
  if (!n) throw new Refus("Ce numéro a été supprimé.");
  if (version !== undefined && n.version !== version) throw new Refus("Ce numéro a changé entre-temps (une autre personne, ou un article ajouté au sommaire). Rechargez la page.");
  return n;
};

async function ecrire(tx: Tx, u: { id: string }, id: string | null, version: number, d: z.output<typeof Donnees>) {
  const avant = id ? await verrouiller(tx, id, version) : null;
  const { directeurs, articles: sommaire, ...champs } = d;
  const enLigne = avant?.statut === "publie";
  const valeurs = {
    ...champs, slug: `${d.volume}-${d.numero}`, modifiePar: u.id, modifieLe: new Date(),
    // L'adresse et la citation d'un numéro en ligne dépendent de ces deux chiffres.
    ...(enLigne ? { volume: avant.volume, numero: avant.numero, slug: avant.slug } : {}),
  };
  const [n] = avant
    ? await tx.update(numeros).set({ ...valeurs, version: avant.version + 1 }).where(eq(numeros.id, avant.id)).returning()
    : await tx.insert(numeros).values(valeurs).returning();

  await tx.delete(numeroDirecteurs).where(eq(numeroDirecteurs.numeroId, n.id));
  if (directeurs.length) await tx.insert(numeroDirecteurs).values(directeurs.map((auteurId, ordre) => ({ numeroId: n.id, auteurId, ordre })));

  const presents = await tx.select({ id: articles.id, statut: articles.statut }).from(articles).where(eq(articles.numeroId, n.id)).for("update");
  for (const a of presents.filter((x) => !sommaire.includes(x.id))) {
    await tx.update(articles).set({ numeroId: null, ordre: 0, version: sql`${articles.version} + 1`, ...(a.statut === "publie" ? { statut: "pret" as const } : {}) }).where(eq(articles.id, a.id));
  }
  for (const [ordre, idArticle] of sommaire.entries()) {
    if (presents.some((x) => x.id === idArticle)) { await tx.update(articles).set({ ordre }).where(eq(articles.id, idArticle)); continue; }
    const [ajoute] = await tx.update(articles).set({ numeroId: n.id, ordre, version: sql`${articles.version} + 1` })
      .where(and(eq(articles.id, idArticle), sql`${articles.numeroId} is null`)).returning({ id: articles.id });
    if (!ajoute) throw new Refus("Un des articles ajoutés appartient déjà à un autre numéro. Rechargez la page.");
  }
  return n;
}

export const enregistrerNumero = garde(async (u, idBrut: string | null, version: number, brut: SaisieNumero, publier: boolean) => {
  const id = uuid.nullable().parse(idBrut), d = Donnees.parse(brut);
  z.boolean().parse(publier);
  const r = await transaction(async (tx) => {
    let n = await ecrire(tx, u, id, version, d);
    const etaitEnLigne = n.statut === "publie";
    let nombre = 0;
    if (publier) {
      const prets = await tx.query.articles.findMany({ where: and(eq(articles.numeroId, n.id), inArray(articles.statut, ["pret", "publie"])), with: { auteurs: true } });
      if (!prets.length) throw new Refus("Aucun article de ce numéro n'est prêt. Ouvrez un article et cliquez sur « Publier » pour le marquer prêt.");
      for (const a of prets) {
        const m = manquesVitaux(a);
        if (m.length) throw new Refus(`« ${a.titre} » ne peut pas paraître : il manque ${enumerer(m)}.`);
      }
      const datePublication = n.datePublication ?? new Date().toISOString().slice(0, 10);
      [n] = await tx.update(numeros).set({ statut: "publie", publieLe: n.publieLe ?? new Date(), datePublication }).where(eq(numeros.id, n.id)).returning();
      const nouveaux = await tx.update(articles).set({
        statut: "publie", version: sql`${articles.version} + 1`,
        publieLe: sql`coalesce(${articles.publieLe}, now())`, datePublication: sql`coalesce(${articles.datePublication}, ${datePublication}::date)`,
      }).where(and(eq(articles.numeroId, n.id), eq(articles.statut, "pret"))).returning({ id: articles.id });
      nombre = nouveaux.length;
    }
    const etats = await tx.select({ id: articles.id, statut: articles.statut }).from(articles).where(eq(articles.numeroId, n.id));
    return { n, nombre, etats, enLigne: etaitEnLigne || n.statut === "publie" };
  });
  if (r.enLigne) actualiserSite();
  return {
    id: r.n.id, version: r.n.version, statut: r.n.statut, datePublication: r.n.datePublication, etats: r.etats,
    message: publier ? `Numéro en ligne${r.nombre ? `, avec ${r.nombre} ${r.nombre > 1 ? "nouveaux textes" : "nouveau texte"}` : ""}.` : "",
  };
});

export const depublierNumero = garde(async (u, idBrut: string, version: number) => {
  const id = uuid.parse(idBrut);
  const r = await transaction(async (tx) => {
    const n = await verrouiller(tx, id, version);
    await tx.update(articles).set({ statut: "pret", version: sql`${articles.version} + 1` }).where(and(eq(articles.numeroId, id), eq(articles.statut, "publie")));
    const [m] = await tx.update(numeros).set({ statut: "brouillon", version: n.version + 1, modifiePar: u.id, modifieLe: new Date() }).where(eq(numeros.id, id)).returning();
    return { m, etats: await tx.select({ id: articles.id, statut: articles.statut }).from(articles).where(eq(articles.numeroId, id)) };
  });
  actualiserSite();
  return { version: r.m.version, statut: r.m.statut, etats: r.etats };
});

export const supprimerNumero = garde(async (_u, idBrut: string) => {
  const id = uuid.parse(idBrut);
  await transaction(async (tx) => {
    const n = await verrouiller(tx, id);
    if (n.statut === "publie") throw new Refus("Ce numéro est en ligne : retirez-le d'abord du site.");
    if (await tx.$count(articles, eq(articles.numeroId, id))) throw new Refus("Ce numéro contient des articles : retirez-les d'abord du sommaire.");
    await tx.delete(numeros).where(eq(numeros.id, id));
  });
  return { ok: true };
});
