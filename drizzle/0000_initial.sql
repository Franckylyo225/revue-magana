CREATE TYPE "public"."role_auteur" AS ENUM('auteur', 'coauteur', 'contributeur', 'traducteur');--> statement-breakpoint
CREATE TYPE "public"."role_utilisateur" AS ENUM('super', 'editeur');--> statement-breakpoint
CREATE TYPE "public"."statut_article" AS ENUM('brouillon', 'pret', 'publie');--> statement-breakpoint
CREATE TYPE "public"."statut_numero" AS ENUM('brouillon', 'publie');--> statement-breakpoint
CREATE TYPE "public"."type_article" AS ENUM('article', 'presentation', 'pepite', 'note', 'compte-rendu', 'entretien');--> statement-breakpoint
CREATE TABLE "article_auteurs" (
	"article_id" uuid NOT NULL,
	"auteur_id" uuid NOT NULL,
	"role" "role_auteur" DEFAULT 'auteur' NOT NULL,
	"ordre" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "article_auteurs_article_id_auteur_id_pk" PRIMARY KEY("article_id","auteur_id")
);
--> statement-breakpoint
CREATE TABLE "articles" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"numero_id" uuid,
	"ordre" integer DEFAULT 0 NOT NULL,
	"type" "type_article" DEFAULT 'article' NOT NULL,
	"statut" "statut_article" DEFAULT 'brouillon' NOT NULL,
	"titre" text NOT NULL,
	"sous_titre" text DEFAULT '' NOT NULL,
	"slug" text NOT NULL,
	"corps" jsonb,
	"references_biblio" jsonb,
	"resumes" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"image" text,
	"pdf" text,
	"doi" text DEFAULT '' NOT NULL,
	"url_originale" text DEFAULT '' NOT NULL,
	"meta_description" text DEFAULT '' NOT NULL,
	"recu_le" date,
	"accepte_le" date,
	"date_publication" date,
	"publie_le" timestamp with time zone,
	"version" integer DEFAULT 1 NOT NULL,
	"modifie_par" uuid,
	"cree_le" timestamp with time zone DEFAULT now() NOT NULL,
	"modifie_le" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "articles_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "auteurs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"prenom" text DEFAULT '' NOT NULL,
	"nom" text NOT NULL,
	"slug" text NOT NULL,
	"affiliation" text DEFAULT '' NOT NULL,
	"fonction" text DEFAULT '' NOT NULL,
	"bio" jsonb,
	"photo" text,
	"cree_le" timestamp with time zone DEFAULT now() NOT NULL,
	"modifie_le" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "auteurs_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "invitations" (
	"jeton" text PRIMARY KEY NOT NULL,
	"utilisateur_id" uuid NOT NULL,
	"expire_le" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "numero_directeurs" (
	"numero_id" uuid NOT NULL,
	"auteur_id" uuid NOT NULL,
	"ordre" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "numero_directeurs_numero_id_auteur_id_pk" PRIMARY KEY("numero_id","auteur_id")
);
--> statement-breakpoint
CREATE TABLE "numeros" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"volume" integer NOT NULL,
	"numero" integer NOT NULL,
	"annee" integer NOT NULL,
	"slug" text NOT NULL,
	"titre" text NOT NULL,
	"rubrique" text DEFAULT 'Dossier thématique' NOT NULL,
	"presentation" jsonb,
	"doi" text DEFAULT '' NOT NULL,
	"pdf" text,
	"couverture" text,
	"resumes_seulement" boolean DEFAULT false NOT NULL,
	"statut" "statut_numero" DEFAULT 'brouillon' NOT NULL,
	"date_publication" date,
	"publie_le" timestamp with time zone,
	"version" integer DEFAULT 1 NOT NULL,
	"modifie_par" uuid,
	"cree_le" timestamp with time zone DEFAULT now() NOT NULL,
	"modifie_le" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "numeros_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "pages" (
	"cle" text PRIMARY KEY NOT NULL,
	"contenu" jsonb NOT NULL,
	"modifie_par" uuid,
	"modifie_le" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "sessions" (
	"jeton" text PRIMARY KEY NOT NULL,
	"utilisateur_id" uuid NOT NULL,
	"expire_le" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "tentatives" (
	"cle" text PRIMARY KEY NOT NULL,
	"nombre" integer DEFAULT 1 NOT NULL,
	"depuis" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "utilisateurs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"email" text NOT NULL,
	"nom" text NOT NULL,
	"mot_de_passe" text,
	"role" "role_utilisateur" DEFAULT 'editeur' NOT NULL,
	"actif" boolean DEFAULT true NOT NULL,
	"derniere_connexion" timestamp with time zone,
	"cree_le" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "utilisateurs_email_unique" UNIQUE("email")
);
--> statement-breakpoint
ALTER TABLE "article_auteurs" ADD CONSTRAINT "article_auteurs_article_id_articles_id_fk" FOREIGN KEY ("article_id") REFERENCES "public"."articles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "article_auteurs" ADD CONSTRAINT "article_auteurs_auteur_id_auteurs_id_fk" FOREIGN KEY ("auteur_id") REFERENCES "public"."auteurs"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "articles" ADD CONSTRAINT "articles_numero_id_numeros_id_fk" FOREIGN KEY ("numero_id") REFERENCES "public"."numeros"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "articles" ADD CONSTRAINT "articles_modifie_par_utilisateurs_id_fk" FOREIGN KEY ("modifie_par") REFERENCES "public"."utilisateurs"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "invitations" ADD CONSTRAINT "invitations_utilisateur_id_utilisateurs_id_fk" FOREIGN KEY ("utilisateur_id") REFERENCES "public"."utilisateurs"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "numero_directeurs" ADD CONSTRAINT "numero_directeurs_numero_id_numeros_id_fk" FOREIGN KEY ("numero_id") REFERENCES "public"."numeros"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "numero_directeurs" ADD CONSTRAINT "numero_directeurs_auteur_id_auteurs_id_fk" FOREIGN KEY ("auteur_id") REFERENCES "public"."auteurs"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "numeros" ADD CONSTRAINT "numeros_modifie_par_utilisateurs_id_fk" FOREIGN KEY ("modifie_par") REFERENCES "public"."utilisateurs"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pages" ADD CONSTRAINT "pages_modifie_par_utilisateurs_id_fk" FOREIGN KEY ("modifie_par") REFERENCES "public"."utilisateurs"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_utilisateur_id_utilisateurs_id_fk" FOREIGN KEY ("utilisateur_id") REFERENCES "public"."utilisateurs"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "article_auteurs_auteur" ON "article_auteurs" USING btree ("auteur_id");--> statement-breakpoint
CREATE INDEX "articles_numero" ON "articles" USING btree ("numero_id","ordre");--> statement-breakpoint
CREATE INDEX "articles_statut" ON "articles" USING btree ("statut");--> statement-breakpoint
CREATE UNIQUE INDEX "numeros_volume_numero" ON "numeros" USING btree ("volume","numero");