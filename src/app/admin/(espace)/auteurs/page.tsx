import type { Metadata } from "next";
import Link from "next/link";
import { Tete } from "@/composants/admin/cadre";
import { ListeAuteurs } from "@/composants/admin/listes";
import { exigerEditeur } from "@/lib/auth";
import { auteursPublics, tousAuteurs } from "@/lib/requetes";
import { initiales, nomComplet, pluriel } from "@/lib/texte";
export const metadata: Metadata = { title: "Auteurs" };
export default async function Page() {
  await exigerEditeur();
  const [l, publics] = await Promise.all([tousAuteurs(), auteursPublics()]);
  const visibles = new Set(publics.map((a) => a.id));
  return (
    <div className="page">
      <Tete titre="Auteurs et contributeurs" sous={`${pluriel(l.length, "fiche")} · seules celles liées à un texte publié apparaissent sur le site`}><Link href="/admin/auteurs/nouveau" className="btn">+ Nouvelle fiche</Link></Tete>
      <ListeAuteurs lignes={l.map((a) => ({ id: a.id, nom: nomComplet(a), initiales: initiales(a), affiliation: a.affiliation, fonction: a.fonction, nombre: a.articles.length, slug: a.slug, visible: visibles.has(a.id), cree: +a.creeLe }))} />
    </div>
  );
}
