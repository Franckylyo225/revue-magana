import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Tete } from "@/composants/admin/cadre";
import { FormulairePage } from "@/composants/admin/formulaire-page";
import { exigerEditeur } from "@/lib/auth";
import { estClePage, PAGES } from "@/lib/pages";
import { pagePourEdition } from "@/lib/requetes";
export const metadata: Metadata = { title: "Pages du site" };
export default async function Page({ params }: { params: Promise<{ cle: string }> }) {
  await exigerEditeur();
  const { cle } = await params;
  if (!estClePage(cle) || cle === "parametres") notFound();
  const { nom, chemin, groupes } = PAGES[cle];
  return (
    <div className="page"><Tete titre="Pages du site" sous="Les textes institutionnels. Les numéros et les articles s'y ajoutent tout seuls." />
      <div className="menu-et-form">
        <nav className="carte sous-menu" aria-label="Pages">{Object.entries(PAGES).filter(([k]) => k !== "parametres").map(([k, p]) => <Link key={k} href={`/admin/pages/${k}`} aria-current={k === cle ? "page" : undefined}>{p.nom}</Link>)}</nav>
        <FormulairePage key={cle} cle={cle} nom={nom} chemin={chemin} groupes={groupes} {...await pagePourEdition(cle)} />
      </div></div>
  );
}
