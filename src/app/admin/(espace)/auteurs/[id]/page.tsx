import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { z } from "zod";
import { FicheAuteur } from "@/composants/admin/fiche-auteur";
import { exigerEditeur } from "@/lib/auth";
import { etatArticle } from "@/lib/controle";
import { auteurParId, auteursPublics } from "@/lib/requetes";
import { numeroCourt } from "@/lib/texte";
import { ROLES } from "@/lib/types";
export const metadata: Metadata = { title: "Fiche auteur" };
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  await exigerEditeur();
  const { id } = await params, nouveau = id === "nouveau";
  if (!nouveau && !z.uuid().safeParse(id).success) notFound();
  const [a, publics] = await Promise.all([nouveau ? null : auteurParId(id), auteursPublics()]);
  if (!nouveau && !a) notFound();
  return <FicheAuteur key={id} id={a?.id ?? null} visible={publics.some((x) => x.id === a?.id)}
    champs={{ prenom: a?.prenom ?? "", nom: a?.nom ?? "", slug: a?.slug ?? "", affiliation: a?.affiliation ?? "", fonction: a?.fonction ?? "", bio: a?.bio ?? null, photo: a?.photo ?? "" }}
    diriges={a?.numerosDiriges.map((d) => ({ id: d.numeroId, nom: numeroCourt(d.numero) })) ?? []}
    lies={a?.articles.map((x) => { const e = etatArticle(x.article.statut, x.article.numero?.statut === "publie"); return { id: x.articleId, titre: x.article.titre, numero: x.article.numero ? numeroCourt(x.article.numero) : "", role: ROLES[x.role], ton: e.ton, etat: e.texte }; }) ?? []} />;
}
