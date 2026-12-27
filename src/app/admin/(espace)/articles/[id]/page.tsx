import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { z } from "zod";
import { EditeurArticle, type DepartArticle } from "@/composants/admin/editeur-article";
import { exigerEditeur } from "@/lib/auth";
import { articleParId, fichesAuteurs, tousNumeros } from "@/lib/requetes";
import { urlSite } from "@/lib/texte";
export const metadata: Metadata = { title: "Éditer un article" };

export default async function Page({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ numero?: string }> }) {
  await exigerEditeur();
  const [{ id }, { numero }] = await Promise.all([params, searchParams]);
  const nouveau = id === "nouveau";
  if (!nouveau && !z.uuid().safeParse(id).success) notFound();
  const [a, numeros, fiches] = await Promise.all([nouveau ? null : articleParId(id), tousNumeros(), fichesAuteurs()]);
  if (!nouveau && !a) notFound();
  const francais = { code: "fr", langue: "Français", titre: "", texte: null, motsCles: [] };
  const resumes = a?.resumes ?? [];
  const depart: DepartArticle = {
    id: a?.id ?? null, version: a?.version ?? 0, statut: a?.statut ?? "brouillon",
    champs: {
      titre: a?.titre ?? "", sousTitre: a?.sousTitre ?? "", slug: a?.slug ?? "", type: a?.type ?? "article",
      numeroId: a?.numeroId ?? numeros.find((n) => n.id === numero)?.id ?? null, corps: a?.corps ?? null, references: a?.references ?? null,
      resumes: resumes.some((r) => r.code === "fr") ? resumes : [francais, ...resumes],
      image: a?.image ?? "", pdf: a?.pdf ?? "", doi: a?.doi ?? "", urlOriginale: a?.urlOriginale ?? "", metaDescription: a?.metaDescription ?? "",
      recuLe: a?.recuLe ?? "", accepteLe: a?.accepteLe ?? "", datePublication: a?.datePublication ?? "",
      auteurs: a?.auteurs.map((x) => ({ role: x.role, fiche: { id: x.auteurId, prenom: x.auteur.prenom, nom: x.auteur.nom, affiliation: x.auteur.affiliation } })) ?? [],
    },
  };
  return <EditeurArticle key={id} depart={depart} fiches={fiches} site={urlSite()} numeros={numeros.map(({ id, volume, numero, annee, titre, statut, slug }) => ({ id, volume, numero, annee, titre, statut, slug }))} />;
}
