"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { deconnexion } from "@/actions/session";
import { Logo } from "@/composants/site/icones";

const MENU = [
  ["/admin", "Tableau de bord", "M3 3h7v9H3zM14 3h7v5h-7zM14 12h7v9h-7zM3 16h7v5H3z"],
  ["/admin/numeros", "Numéros", "M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5zM4 19.5A2.5 2.5 0 0 0 6.5 22H20v-5"],
  ["/admin/articles", "Articles", "M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9zM14 3v6h6M8 13h8M8 17h6"],
  ["/admin/auteurs", "Auteurs", "M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"],
  ["/admin/pages", "Pages du site", "M3 3h18v18H3zM3 9h18M9 21V9"],
  ["/admin/parametres", "Paramètres", "M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6"],
] as const;

export function Coque({ u, issn, children }: { u: { nom: string; role: "super" | "editeur" }; issn: string; children: React.ReactNode }) {
  const chemin = usePathname();
  const [ouvert, setOuvert] = useState(false);
  useEffect(() => setOuvert(false), [chemin]);
  const menu = MENU.filter(([h]) => h !== "/admin/parametres" || u.role === "super");
  const actif = (h: string) => (h === "/admin" ? chemin === h : chemin.startsWith(h));
  const section = MENU.find(([h]) => h !== "/admin" && chemin.startsWith(h));
  const suite = chemin.endsWith("/nouveau") ? "Création" : section && section[0] !== chemin && !chemin.startsWith("/admin/pages") ? (chemin.includes("utilisateurs") ? "Utilisateurs" : "Modifier") : "";
  return (
    <>
      <a className="evitement" href="#contenu">Aller au contenu</a>
      <aside className="cote" data-ouvert={ouvert}>
        <div className="haut">
          <Link href="/admin" className="marque"><Logo taille={34} /><span>MAGANA<small>Espace de rédaction</small></span></Link>
          <button type="button" className="burger" aria-expanded={ouvert} aria-controls="menu-admin" onClick={() => setOuvert(!ouvert)}>Menu</button>
        </div>
        <nav id="menu-admin" aria-label="Menu d'administration">
          {menu.map(([h, t, d]) => (
            <Link key={h} href={h} aria-current={actif(h) ? "page" : undefined}>
              <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d={d} /></svg>{t}
            </Link>
          ))}
        </nav>
        <div className="bas-cote"><a href="/" target="_blank">Voir le site public ↗</a><span>ISSN {issn}</span></div>
      </aside>
      <div className="corps">
        <div className="barre-haute">
          <nav className="fil" aria-label="Fil d'Ariane"><Link href="/admin">Administration</Link>{section && <><i aria-hidden="true">/</i>{suite ? <Link href={section[0]}>{section[1]}</Link> : <b>{section[1]}</b>}</>}{suite && <><i aria-hidden="true">/</i><b>{suite}</b></>}</nav>
          <div className="moi">
            <Link href="/admin/compte" title="Mon compte"><span className="rond" aria-hidden="true">{u.nom.split(/\s+/).map((s) => s[0]).join("").slice(0, 2).toUpperCase()}</span><span><b>{u.nom}</b><small>{u.role === "super" ? "Super administrateur" : "Éditeur"}</small></span></Link>
            <form action={deconnexion}><button className="texte-btn">Se déconnecter</button></form>
          </div>
        </div>
        <main id="contenu">{children}</main>
      </div>
    </>
  );
}
