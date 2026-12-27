import type { Metadata } from "next";
import { Bibliotheque } from "@/composants/site/bibliotheque";
import { signature } from "@/composants/site/divers";
import { articlesPublies, auteursPublics, numerosPublies } from "@/lib/requetes";
import { initiales, normaliser, numeroLong } from "@/lib/texte";

export const metadata: Metadata = { title: "Articles et auteurs", description: "Tous les textes de la revue MAGANA et l'index de ses auteurs et autrices.", alternates: { canonical: "/articles" } };

export default async function Page() {
  const [textes, auteurs, numeros] = await Promise.all([articlesPublies(), auteursPublics(), numerosPublies()]);
  return (
    <Bibliotheque
      textes={textes.map((a) => {
        const qui = signature(a.auteurs), n = a.numero!;
        return {
          slug: a.slug, titre: a.titre, qui, tri: a.auteurs[0]?.auteur.nom ?? "", type: a.type, numero: n.slug, ou: numeroLong(n), annee: n.annee,
          index: normaliser([a.titre, a.sousTitre, qui, numeroLong(n), n.titre, n.annee, ...a.resumes.flatMap((r) => [r.titre, ...r.motsCles])].join(" ")),
        };
      })}
      auteurs={auteurs.map((a) => ({ slug: a.slug, prenom: a.prenom, nom: a.nom, photo: a.photo, ini: initiales(a), lettre: a.nom.normalize("NFD")[0]?.toUpperCase() ?? "" }))}
      numeros={numeros.filter((n) => n.articles.length).map((n) => ({ slug: n.slug, libelle: `Vol. ${n.volume}, n° ${n.numero} · ${n.annee}` }))}
      nbNumeros={numeros.length}
    />
  );
}
