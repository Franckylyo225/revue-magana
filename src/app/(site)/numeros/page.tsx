import type { Metadata } from "next";
import { ListeNumeros } from "@/composants/site/liste-numeros";
import { illustrationNumero } from "@/composants/site/divers";
import { dernierNumero, numerosPublies } from "@/lib/requetes";
import { nomComplet, numeroCourt, numeroLong, pluriel } from "@/lib/texte";

export const metadata: Metadata = { title: "Tous les numéros", description: "Les numéros de la revue MAGANA, en libre accès depuis 2023.", alternates: { canonical: "/numeros" } };

export default async function Page() {
  const [tous, d] = await Promise.all([numerosPublies(), dernierNumero()]);
  return (
    <ListeNumeros numeros={tous.map((n) => ({
      id: n.id, slug: n.slug, annee: n.annee, volume: n.volume, numero: n.numero, titre: n.titre, couverture: n.couverture,
      dernier: n.id === d?.id, resumes: n.resumesSeulement, image: illustrationNumero(n),
      court: numeroCourt(n), long: `${numeroLong(n)} · ${n.annee}`, compte: pluriel(n.articles.length, "texte"),
      detail: [pluriel(n.articles.length, "contribution"), n.directeurs.length ? "Dir. " + n.directeurs.map((x) => nomComplet(x.auteur)).join(", ") : ""].filter(Boolean).join(" · "),
    }))} />
  );
}
