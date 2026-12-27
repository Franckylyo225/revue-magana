# Revue MAGANA

Site public de la revue (charte « V3 ») et espace de rédaction.
Next.js 16, PostgreSQL (Drizzle), éditeur TipTap. Les pages publiques sont statiques et régénérées à chaque publication.

## Démarrer en local

```bash
pnpm install
cp .env.example .env.local      # renseigner DATABASE_URL et SITE_URL
createdb revue_magana
pnpm db:migrate                 # crée les tables
pnpm db:seed                    # contenu de départ, sur une base vide seulement
pnpm admin:creer adresse@exemple.org "Prénom Nom"   # affiche un lien pour choisir le mot de passe
pnpm dev                        # ou : pnpm build && pnpm start
```

- Site : http://localhost:3000
- Rédaction : http://localhost:3000/admin

## Qui peut faire quoi

| | Numéros, articles, auteurs, pages | Paramètres, utilisateurs |
|---|---|---|
| Super administrateur | oui | oui |
| Éditeur | oui | non |
| Auteur, contributeur | **aucun accès** : ce sont des fiches, pas des comptes | non |

Il n'existe pas d'inscription : un compte naît d'une invitation créée dans Paramètres > Utilisateurs, ou de `pnpm admin:creer`.
Le site n'envoie pas d'e-mail : le lien (7 jours, usage unique) est à transmettre à la personne. Même procédé pour un mot de passe oublié.

## Publier

1. Créer le numéro (brouillon).
2. Créer les articles, les rattacher au numéro, ajouter les auteurs. Le texte peut être collé depuis Word : titres et notes de bas de page sont repris.
3. « Publier » un article dont le numéro n'est pas en ligne le marque **prêt** : il reste invisible.
4. Publier le numéro met en ligne tous ses articles prêts. Les brouillons restent cachés.

Un texte est visible seulement si l'article **et** son numéro sont publiés. Les brouillons s'enregistrent tout seuls ; un article en ligne ne change qu'au clic sur « Mettre à jour ».

## Mettre en ligne (Vercel + Supabase)

1. Supabase : créer le projet, puis un bucket **public** nommé `medias` (limite : 50 Mo ; types : JPEG, PNG, WebP, PDF).
2. Variables sur Vercel : voir `.env.example`. `DATABASE_URL` est l'adresse du pooler (port 6543). `SITE_URL` est l'adresse finale en `https://` : elle sert aux citations, au sitemap et à la sécurité des cookies.
3. Lancer `pnpm db:migrate` et `pnpm admin:creer` depuis un poste dont `.env.local` pointe vers la base de production (connexion directe, port 5432, pour la migration).
4. Pour emporter le contenu déjà saisi en local (les textes importés de revues.scienceafrique.org, par exemple), remplacer l'étape 3 par une copie complète de la base : `pg_dump --no-owner --no-privileges revue_magana | psql "<adresse directe, port 5432>"`, vers une base neuve. Puis déposer tous les fichiers de `.data/medias` à la racine du bucket `medias`, sans changer leurs noms.
5. Déployer. La base doit être joignable pendant la construction, puisque les pages sont générées à ce moment-là.

Sans `SUPABASE_URL`, les fichiers téléversés vont dans `.data/medias` : pratique en local, **inutilisable sur Vercel**, dont le disque n'est pas conservé.

## Repères dans le code

- `src/app/(site)` : pages publiques. `src/app/admin` : espace de rédaction.
- `src/actions` : enregistrements, tous protégés par `garde()` (`src/lib/garde.ts`), qui vérifie session et rôle.
- `src/lib/controle.ts` : ce qu'il faut pour publier. `src/lib/pages.ts` : textes et formulaires des pages institutionnelles.
- `src/db/schema.ts` : tables. Après une modification : `pnpm db:generate`, puis `pnpm db:migrate`.
