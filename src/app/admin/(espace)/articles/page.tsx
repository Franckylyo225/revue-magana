import type { Metadata } from "next";
import Link from "next/link";
import { Tete } from "@/composants/admin/cadre";
import { ListeArticles } from "@/composants/admin/listes";
import { exigerEditeur } from "@/lib/auth";
import { etatArticle } from "@/lib/controle";
import { tousArticles, tousNumeros } from "@/lib/requetes";
import { dateHeure, nomComplet, numeroCourt, pluriel } from "@/lib/texte";
import { TYPES } from "@/lib/types";
export const metadata: Metadata = { title: "Articles" };

export default async function Page({ searchParams }: { searchParams: Promise<{ statut?: string }> }) {
  await exigerEditeur();
  const [articles, numeros, { statut }] = await Promise.all([tousArticles(), tousNumeros(), searchParams]);
  const n = (s: string) => articles.filter((a) => a.statut === s).length;
  const attente = numeros.map((x) => ({ x, prets: x.articles.filter((a) => a.statut === "pret").length })).filter((e) => e.prets);
  return (
    <div className="page">
      <Tete titre="Articles" sous={`${pluriel(articles.length, "article")} · ${n("publie")} publiés, ${n("pret")} prêts, ${pluriel(n("brouillon"), "brouillon")}`}><Link href="/admin/articles/nouveau" className="btn">+ Nouvel article</Link></Tete>
      {attente.map(({ x, prets }) => <div key={x.id} className="note-jaune large" role="note"><span><b>{pluriel(prets, "article prêt", "articles prêts")}</b> pour {numeroCourt(x)} : {x.statut === "publie" ? "à publier depuis la page du numéro." : "invisibles tant que ce numéro n'est pas publié."}</span><Link href={`/admin/numeros/${x.id}`}>Ouvrir le numéro</Link></div>)}
      <ListeArticles statutDepart={["cours", "brouillon", "pret", "publie"].includes(statut ?? "") ? statut! : ""} numeros={numeros.map((x) => [x.id, `${numeroCourt(x)} (${x.annee})`])}
        lignes={articles.map((a) => { const e = etatArticle(a.statut, a.numero?.statut === "publie"); return { id: a.id, titre: a.titre, slug: a.slug, numeroId: a.numeroId ?? "", numero: a.numero ? numeroCourt(a.numero) : "", auteurs: a.auteurs.map((x) => nomComplet(x.auteur)).join(", "), type: TYPES[a.type].un, ton: e.ton, etat: e.texte, modifie: dateHeure(a.modifieLe) }; })} />
    </div>
  );
}
