"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Loupe, Logo } from "./icones";

const LIENS = [["/", "Accueil"], ["/revue", "La revue"], ["/numeros", "Numéros"], ["/articles", "Articles"], ["/appels", "Appels à contribution"]] as const;

export function Entete() {
  const chemin = usePathname();
  const [ouvert, setOuvert] = useState(false);
  useEffect(() => setOuvert(false), [chemin]);
  const actif = (h: string) => (h === "/" ? chemin === "/" : chemin.startsWith(h) || (h === "/articles" && chemin.startsWith("/auteurs")));
  const liens = LIENS.map(([h, t]) => <Link key={h} href={h} aria-current={actif(h) ? "page" : undefined}>{t}</Link>);
  return (
    <header className="entete">
      <a className="evitement" href="#contenu">Aller au contenu</a>
      <div className="cadre">
        <Link href="/" className="marque" aria-label="MAGANA, accueil"><Logo />MAGANA</Link>
        <nav className="principal" aria-label="Navigation principale">{liens}</nav>
        <Link href="/articles" className="icone" aria-label="Rechercher un article"><Loupe /></Link>
        <Link href="/soumettre" className="btn soumettre">Soumettre un article <span aria-hidden="true" style={{ fontSize: 18 }}>↗</span></Link>
        <button type="button" className="icone burger" aria-label="Menu" aria-expanded={ouvert} aria-controls="menu-mobile" onClick={() => setOuvert(!ouvert)}>
          <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round">
            <path d={ouvert ? "M5 5l14 14M19 5 5 19" : "M3 7h18M3 12h18M3 17h18"} />
          </svg>
        </button>
      </div>
      <nav id="menu-mobile" className="menu-mobile" aria-label="Menu" data-ouvert={ouvert}>
        {liens}
        <Link href="/soumettre" className="btn">Soumettre un article ↗</Link>
      </nav>
    </header>
  );
}
