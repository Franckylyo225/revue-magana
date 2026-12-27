import "server-only";
import { and, asc, desc, eq, ne } from "drizzle-orm";
import { cache } from "react";
import { db, schema } from "@/db";
import { texteDe } from "./document";
import { PAGES, type ClePage, type ContenuPage } from "./pages";
import { couper, dateHeure } from "./texte";

const { articles, numeros, pages } = schema;

export const lirePage = cache(async <K extends ClePage>(cle: K): Promise<ContenuPage<K>> => {
  const [l] = await db.select({ contenu: pages.contenu }).from(pages).where(eq(pages.cle, cle));
  return { ...PAGES[cle].defaut, ...(l?.contenu ?? {}) } as ContenuPage<K>;
});
export const parametres = () => lirePage("parametres");

const avecAuteurs = { orderBy: asc(schema.articleAuteurs.ordre), with: { auteur: true } } as const;
const avecDirecteurs = { orderBy: asc(schema.numeroDirecteurs.ordre), with: { auteur: true } } as const;

/* ——— Site public : uniquement les textes publiés d'un numéro publié ——— */

export const numerosPublies = cache(() =>
  db.query.numeros.findMany({
    where: eq(numeros.statut, "publie"),
    orderBy: [desc(numeros.volume), desc(numeros.numero)],
    with: { directeurs: avecDirecteurs, articles: { where: eq(articles.statut, "publie"), columns: { id: true, type: true } } },
  }));
export type NumeroListe = Awaited<ReturnType<typeof numerosPublies>>[number];

/** Dernier numéro complet ; un numéro dont seuls les résumés sont en ligne ne compte pas. */
export const dernierNumero = async () => {
  const tous = await numerosPublies();
  return tous.find((n) => !n.resumesSeulement) ?? tous[0] ?? null;
};

export const numeroParSlug = cache((slug: string) =>
  db.query.numeros.findFirst({
    where: and(eq(numeros.slug, slug), eq(numeros.statut, "publie")),
    with: {
      directeurs: avecDirecteurs,
      articles: { where: eq(articles.statut, "publie"), orderBy: asc(articles.ordre), columns: { corps: false, references: false }, with: { auteurs: avecAuteurs } },
    },
  }));
export type NumeroDetail = NonNullable<Awaited<ReturnType<typeof numeroParSlug>>>;

export const articlesPublies = cache(async () => {
  const l = await db.query.articles.findMany({
    where: eq(articles.statut, "publie"),
    columns: { id: true, slug: true, titre: true, sousTitre: true, type: true, ordre: true, resumes: true, modifieLe: true },
    with: { numero: true, auteurs: avecAuteurs },
  });
  return l.filter((a) => a.numero?.statut === "publie").sort((a, b) =>
    b.numero!.volume - a.numero!.volume || b.numero!.numero - a.numero!.numero || a.ordre - b.ordre);
});

const unArticle = {
  auteurs: avecAuteurs,
  numero: { with: { articles: { where: eq(articles.statut, "publie"), orderBy: asc(articles.ordre), columns: { id: true, slug: true, titre: true, ordre: true, type: true } } } },
} as const;

export const articleParSlug = cache(async (slug: string) => {
  const a = await db.query.articles.findFirst({ where: and(eq(articles.slug, slug), eq(articles.statut, "publie")), with: unArticle });
  return a?.numero?.statut === "publie" ? a : null;
});
/** Pour l'aperçu réservé à la rédaction : ignore le statut. */
export const articleParId = (id: string) => db.query.articles.findFirst({ where: eq(articles.id, id), with: unArticle });
export type ArticleDetail = NonNullable<Awaited<ReturnType<typeof articleParId>>>;

/**
 * Auteurs visibles : ceux qui ont au moins un texte publié ou un numéro publié à diriger.
 * Une fiche liée à un texte encore en évaluation ne doit jamais apparaître.
 */
export const auteursPublics = cache(async () => {
  const [textes, nums] = await Promise.all([articlesPublies(), numerosPublies()]);
  const m = new Map<string, { id: string; slug: string; prenom: string; nom: string; photo: string | null; textes: number }>();
  const ajouter = (a: { id: string; slug: string; prenom: string; nom: string; photo: string | null }, n: number) => {
    const e = m.get(a.id) ?? { id: a.id, slug: a.slug, prenom: a.prenom, nom: a.nom, photo: a.photo, textes: 0 };
    e.textes += n; m.set(a.id, e);
  };
  textes.forEach((t) => t.auteurs.forEach((x) => ajouter(x.auteur, 1)));
  nums.forEach((n) => n.directeurs.forEach((d) => ajouter(d.auteur, 0)));
  return [...m.values()].sort((a, b) => a.nom.localeCompare(b.nom, "fr") || a.prenom.localeCompare(b.prenom, "fr"));
});

export const auteurParSlug = cache(async (slug: string) => {
  const visible = (await auteursPublics()).find((a) => a.slug === slug);
  if (!visible) return null;
  const [fiche, textes, nums] = await Promise.all([
    db.query.auteurs.findFirst({ where: eq(schema.auteurs.id, visible.id) }), articlesPublies(), numerosPublies(),
  ]);
  return {
    ...fiche!,
    textes: textes.filter((t) => t.auteurs.some((x) => x.auteurId === visible.id)),
    diriges: nums.filter((n) => n.directeurs.some((d) => d.auteurId === visible.id)),
  };
});

export const resumeFr = (r: schema.ResumeListe) => r.find((x) => x.code === "fr") ?? r[0];
export const extrait = (r: schema.ResumeListe, n: number) => couper(texteDe(resumeFr(r)?.texte), n);

/* ——— Back-office ——— */

export const tousNumeros = () => db.query.numeros.findMany({
  orderBy: [desc(numeros.volume), desc(numeros.numero)],
  with: { articles: { columns: { id: true, statut: true } } },
});
export const tousArticles = () => db.query.articles.findMany({
  orderBy: desc(articles.modifieLe),
  with: { numero: { columns: { id: true, volume: true, numero: true, statut: true } }, auteurs: avecAuteurs, editeur: { columns: { nom: true } } },
});
export const tousAuteurs = () => db.query.auteurs.findMany({
  orderBy: [asc(schema.auteurs.nom), asc(schema.auteurs.prenom)],
  with: { articles: { columns: { articleId: true } } },
});
export const autreSlugArticle = async (slug: string, id: string | null) => {
  const [l] = await db.select({ id: articles.id }).from(articles).where(id ? and(eq(articles.slug, slug), ne(articles.id, id)) : eq(articles.slug, slug));
  return !!l;
};
export const pagesModifiees = () => db.query.pages.findMany({ columns: { cle: true, modifieLe: true }, orderBy: desc(pages.modifieLe), with: { editeur: { columns: { nom: true } } } });

/** Fiches proposées dans les sélecteurs d'auteurs. */
export const fichesAuteurs = async () => (await tousAuteurs()).map((a) => ({ id: a.id, prenom: a.prenom, nom: a.nom, affiliation: a.affiliation, nombre: a.articles.length }));
/** Pour l'édition et l'aperçu : ignore les statuts. */
export const numeroParId = (id: string) => db.query.numeros.findFirst({
  where: eq(numeros.id, id),
  with: { directeurs: avecDirecteurs, articles: { orderBy: asc(articles.ordre), columns: { corps: false, references: false }, with: { auteurs: avecAuteurs } } },
});
export const auteurParId = (id: string) => db.query.auteurs.findFirst({
  where: eq(schema.auteurs.id, id),
  with: {
    articles: { with: { article: { columns: { titre: true, statut: true }, with: { numero: { columns: { volume: true, numero: true, annee: true, statut: true } } } } } },
    numerosDiriges: { with: { numero: { columns: { volume: true, numero: true, annee: true } } } },
  },
});
/** Une page avec sa date de modification, pour son formulaire. */
export const pagePourEdition = async (cle: ClePage) => {
  const [contenu, l] = await Promise.all([lirePage(cle), db.query.pages.findFirst({ where: eq(pages.cle, cle), columns: { modifieLe: true }, with: { editeur: { columns: { nom: true } } } })]);
  return { contenu: contenu as Record<string, unknown>, le: l?.modifieLe.toISOString() ?? null, mention: l ? `Modifiée le ${dateHeure(l.modifieLe)}${l.editeur ? ` par ${l.editeur.nom}` : ""}` : "Texte d'origine" };
};
