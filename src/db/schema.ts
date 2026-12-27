import { relations, sql } from "drizzle-orm";
import {
  boolean, date, index, integer, jsonb, pgEnum, pgTable, primaryKey, text, timestamp, uniqueIndex, uuid,
} from "drizzle-orm/pg-core";
import type { DocRiche, Resume } from "@/lib/types";

const creeLe = timestamp("cree_le", { withTimezone: true }).notNull().defaultNow();
const modifieLe = timestamp("modifie_le", { withTimezone: true }).notNull().defaultNow();

export const roleUtilisateur = pgEnum("role_utilisateur", ["super", "editeur"]);
export const statutNumero = pgEnum("statut_numero", ["brouillon", "publie"]);
export const statutArticle = pgEnum("statut_article", ["brouillon", "pret", "publie"]);
export const typeArticle = pgEnum("type_article", ["article", "presentation", "pepite", "note", "compte-rendu", "entretien"]);
export const roleAuteur = pgEnum("role_auteur", ["auteur", "coauteur", "contributeur", "traducteur"]);

/* Équipe de rédaction. Seules ces personnes ont un compte. */
export const utilisateurs = pgTable("utilisateurs", {
  id: uuid("id").primaryKey().defaultRandom(),
  email: text("email").notNull().unique(),
  nom: text("nom").notNull(),
  motDePasse: text("mot_de_passe"),
  role: roleUtilisateur("role").notNull().default("editeur"),
  actif: boolean("actif").notNull().default(true),
  derniereConnexion: timestamp("derniere_connexion", { withTimezone: true }),
  creeLe,
});

export const sessions = pgTable("sessions", {
  jeton: text("jeton").primaryKey(), // empreinte SHA-256, jamais le jeton lui-même
  utilisateurId: uuid("utilisateur_id").notNull().references(() => utilisateurs.id, { onDelete: "cascade" }),
  expireLe: timestamp("expire_le", { withTimezone: true }).notNull(),
});

/* Liens « choisir mon mot de passe » : invitation ou mot de passe oublié. */
export const invitations = pgTable("invitations", {
  jeton: text("jeton").primaryKey(),
  utilisateurId: uuid("utilisateur_id").notNull().references(() => utilisateurs.id, { onDelete: "cascade" }),
  expireLe: timestamp("expire_le", { withTimezone: true }).notNull(),
});

export const tentatives = pgTable("tentatives", {
  cle: text("cle").primaryKey(),
  nombre: integer("nombre").notNull().default(1),
  depuis: timestamp("depuis", { withTimezone: true }).notNull().defaultNow(),
});

/* Auteurs et contributeurs : de simples fiches, sans compte ni accès. */
export const auteurs = pgTable("auteurs", {
  id: uuid("id").primaryKey().defaultRandom(),
  prenom: text("prenom").notNull().default(""),
  nom: text("nom").notNull(),
  slug: text("slug").notNull().unique(),
  affiliation: text("affiliation").notNull().default(""),
  fonction: text("fonction").notNull().default(""),
  bio: jsonb("bio").$type<DocRiche>(),
  photo: text("photo"),
  creeLe,
  modifieLe,
});

export const numeros = pgTable("numeros", {
  id: uuid("id").primaryKey().defaultRandom(),
  volume: integer("volume").notNull(),
  numero: integer("numero").notNull(),
  annee: integer("annee").notNull(),
  slug: text("slug").notNull().unique(),
  titre: text("titre").notNull(),
  rubrique: text("rubrique").notNull().default("Dossier thématique"),
  presentation: jsonb("presentation").$type<DocRiche>(),
  doi: text("doi").notNull().default(""),
  pdf: text("pdf"),
  couverture: text("couverture"),
  resumesSeulement: boolean("resumes_seulement").notNull().default(false),
  statut: statutNumero("statut").notNull().default("brouillon"),
  datePublication: date("date_publication", { mode: "string" }),
  publieLe: timestamp("publie_le", { withTimezone: true }),
  version: integer("version").notNull().default(1),
  modifiePar: uuid("modifie_par").references(() => utilisateurs.id, { onDelete: "set null" }),
  creeLe,
  modifieLe,
}, (t) => [uniqueIndex("numeros_volume_numero").on(t.volume, t.numero)]);

export const numeroDirecteurs = pgTable("numero_directeurs", {
  numeroId: uuid("numero_id").notNull().references(() => numeros.id, { onDelete: "cascade" }),
  auteurId: uuid("auteur_id").notNull().references(() => auteurs.id, { onDelete: "restrict" }),
  ordre: integer("ordre").notNull().default(0),
}, (t) => [primaryKey({ columns: [t.numeroId, t.auteurId] })]);

export const articles = pgTable("articles", {
  id: uuid("id").primaryKey().defaultRandom(),
  numeroId: uuid("numero_id").references(() => numeros.id, { onDelete: "restrict" }),
  ordre: integer("ordre").notNull().default(0),
  type: typeArticle("type").notNull().default("article"),
  statut: statutArticle("statut").notNull().default("brouillon"),
  titre: text("titre").notNull(),
  sousTitre: text("sous_titre").notNull().default(""),
  slug: text("slug").notNull().unique(),
  corps: jsonb("corps").$type<DocRiche>(),
  references: jsonb("references_biblio").$type<DocRiche>(),
  resumes: jsonb("resumes").$type<Resume[]>().notNull().default(sql`'[]'::jsonb`),
  image: text("image"),
  pdf: text("pdf"),
  doi: text("doi").notNull().default(""),
  urlOriginale: text("url_originale").notNull().default(""),
  metaDescription: text("meta_description").notNull().default(""),
  recuLe: date("recu_le", { mode: "string" }),
  accepteLe: date("accepte_le", { mode: "string" }),
  datePublication: date("date_publication", { mode: "string" }),
  publieLe: timestamp("publie_le", { withTimezone: true }),
  version: integer("version").notNull().default(1),
  modifiePar: uuid("modifie_par").references(() => utilisateurs.id, { onDelete: "set null" }),
  creeLe,
  modifieLe,
}, (t) => [index("articles_numero").on(t.numeroId, t.ordre), index("articles_statut").on(t.statut)]);

export const articleAuteurs = pgTable("article_auteurs", {
  articleId: uuid("article_id").notNull().references(() => articles.id, { onDelete: "cascade" }),
  auteurId: uuid("auteur_id").notNull().references(() => auteurs.id, { onDelete: "restrict" }),
  role: roleAuteur("role").notNull().default("auteur"),
  ordre: integer("ordre").notNull().default(0),
}, (t) => [primaryKey({ columns: [t.articleId, t.auteurId] }), index("article_auteurs_auteur").on(t.auteurId)]);

/* Textes des pages institutionnelles et paramètres : un enregistrement par page. */
export const pages = pgTable("pages", {
  cle: text("cle").primaryKey(),
  contenu: jsonb("contenu").$type<Record<string, unknown>>().notNull(),
  modifiePar: uuid("modifie_par").references(() => utilisateurs.id, { onDelete: "set null" }),
  modifieLe,
});

export const numerosRelations = relations(numeros, ({ many, one }) => ({
  articles: many(articles),
  directeurs: many(numeroDirecteurs),
  editeur: one(utilisateurs, { fields: [numeros.modifiePar], references: [utilisateurs.id] }),
}));
export const numeroDirecteursRelations = relations(numeroDirecteurs, ({ one }) => ({
  numero: one(numeros, { fields: [numeroDirecteurs.numeroId], references: [numeros.id] }),
  auteur: one(auteurs, { fields: [numeroDirecteurs.auteurId], references: [auteurs.id] }),
}));
export const articlesRelations = relations(articles, ({ many, one }) => ({
  numero: one(numeros, { fields: [articles.numeroId], references: [numeros.id] }),
  auteurs: many(articleAuteurs),
  editeur: one(utilisateurs, { fields: [articles.modifiePar], references: [utilisateurs.id] }),
}));
export const articleAuteursRelations = relations(articleAuteurs, ({ one }) => ({
  article: one(articles, { fields: [articleAuteurs.articleId], references: [articles.id] }),
  auteur: one(auteurs, { fields: [articleAuteurs.auteurId], references: [auteurs.id] }),
}));
export const auteursRelations = relations(auteurs, ({ many }) => ({
  articles: many(articleAuteurs),
  numerosDiriges: many(numeroDirecteurs),
}));
export const pagesRelations = relations(pages, ({ one }) => ({
  editeur: one(utilisateurs, { fields: [pages.modifiePar], references: [utilisateurs.id] }),
}));

export type ResumeListe = Resume[];
