import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { z } from "zod";
import { EditeurNumero, type DepartNumero, type LigneArticle } from "@/composants/admin/editeur-numero";
import { exigerEditeur } from "@/lib/auth";
import { fichesAuteurs, numeroParId, tousArticles, tousNumeros } from "@/lib/requetes";
import { nomComplet } from "@/lib/texte";
export const metadata: Metadata = { title: "Éditer un numéro" };
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  await exigerEditeur();
  const { id } = await params, nouveau = id === "nouveau";
  if (!nouveau && !z.uuid().safeParse(id).success) notFound();
  const [n, articles, fiches, tous] = await Promise.all([nouveau ? null : numeroParId(id), tousArticles(), fichesAuteurs(), tousNumeros()]);
  if (!nouveau && !n) notFound();
  const ligne = (a: (typeof articles)[number]): LigneArticle => ({ id: a.id, titre: a.titre, type: a.type, statut: a.statut, auteurs: a.auteurs.map((x) => nomComplet(x.auteur)).join(", ") });
  const der = tous[0], annee = new Date().getFullYear();
  const depart: DepartNumero = {
    id: n?.id ?? null, version: n?.version ?? 0, statut: n?.statut ?? "brouillon", slug: n?.slug ?? "",
    champs: {
      // Proposition pour un nouveau numéro : la suite du dernier.
      volume: String(n?.volume ?? (der ? (der.annee === annee ? der.volume : der.volume + 1) : 1)), numero: String(n?.numero ?? (der && der.annee === annee ? der.numero + 1 : 1)), annee: String(n?.annee ?? annee),
      titre: n?.titre ?? "", rubrique: n?.rubrique ?? "Dossier thématique", presentation: n?.presentation ?? null, doi: n?.doi ?? "", pdf: n?.pdf ?? "", couverture: n?.couverture ?? "",
      resumesSeulement: n?.resumesSeulement ?? false, datePublication: n?.datePublication ?? "",
      directeurs: n?.directeurs.map((d) => ({ fiche: { id: d.auteurId, prenom: d.auteur.prenom, nom: d.auteur.nom, affiliation: d.auteur.affiliation } })) ?? [],
      articles: n ? articles.filter((a) => a.numeroId === n.id).sort((a, b) => a.ordre - b.ordre).map(ligne) : [],
    },
  };
  return <EditeurNumero key={id} depart={depart} fiches={fiches} libres={articles.filter((a) => !a.numeroId).map(ligne)} />;
}
