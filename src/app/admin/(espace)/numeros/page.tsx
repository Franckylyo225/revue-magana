import type { Metadata } from "next";
import Link from "next/link";
import { Tete } from "@/composants/admin/cadre";
import { ListeNumerosAdmin } from "@/composants/admin/listes";
import { exigerEditeur } from "@/lib/auth";
import { tousNumeros } from "@/lib/requetes";
import { numeroCourt, pluriel } from "@/lib/texte";
export const metadata: Metadata = { title: "Numéros" };
export default async function Page() {
  await exigerEditeur();
  const l = await tousNumeros(), publies = l.filter((n) => n.statut === "publie").length;
  return (
    <div className="page">
      <Tete titre="Numéros" sous={`${pluriel(l.length, "numéro")} · ${publies} publiés, ${pluriel(l.length - publies, "brouillon")}`}><Link href="/admin/numeros/nouveau" className="btn">+ Nouveau numéro</Link></Tete>
      <ListeNumerosAdmin lignes={l.map((n) => ({ id: n.id, court: numeroCourt(n), annee: n.annee, titre: n.titre, slug: n.slug, publie: n.statut === "publie", articles: `${n.articles.filter((a) => a.statut !== "brouillon").length} / ${n.articles.length}` }))} />
    </div>
  );
}
