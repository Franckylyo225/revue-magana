"use client";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { CouvertureMobile } from "./divers";

type N = {
  id: string; slug: string; annee: number; volume: number; numero: number; titre: string; couverture: string | null; dernier: boolean;
  resumes: boolean; image: string; court: string; long: string; compte: string; detail: string;
};

export function ListeNumeros({ numeros }: { numeros: N[] }) {
  const [annee, setAnnee] = useState<number | null>(null);
  const annees = [...new Set(numeros.map((n) => n.annee))].sort((a, b) => b - a);
  const vus = numeros.filter((n) => annee === null || n.annee === annee);
  const une = vus.find((n) => n.dernier);
  return (
    <>
      <section className="bandeau court sombre">
        <Image src="/images/masque.jpg" alt="" fill sizes="100vw" preload style={{ objectPosition: "70% 30%" }} />
        <div className="cadre">
          <div className="tete-section">
            <div className="pile" style={{ gap: 16 }}>
              <span className="surtitre">Archives</span>
              <h1 className="t1">Tous les numéros</h1>
              <p className="accroche" style={{ fontSize: 17 }}>{numeros.length} numéro{numeros.length > 1 ? "s" : ""}{annees.length > 0 && ` depuis ${annees.at(-1)}`}, en libre accès, avec une version PDF annuelle.</p>
            </div>
            <div className="annees" role="group" aria-label="Filtrer par année">
              <button type="button" aria-pressed={annee === null} onClick={() => setAnnee(null)}>Toutes</button>
              {annees.map((a) => <button key={a} type="button" aria-pressed={annee === a} onClick={() => setAnnee(a)}>{a}</button>)}
            </div>
          </div>
        </div>
      </section>
      <div className="cadre" style={{ paddingBottom: 96 }}>
        {une && (
          <Link href={`/numeros/${une.slug}`} className="a-la-une">
            <CouvertureMobile n={une} sizes="300px" />
            <div className="pile" style={{ gap: 16 }}>
              <span className="surtitre">Dernier numéro</span>
              <h2 className="t2">{une.titre}</h2>
              <p className="gris">{une.long} · {une.detail}</p>
              <b style={{ fontSize: 15, color: "var(--terre)" }}>Consulter le sommaire →</b>
            </div>
          </Link>
        )}
        <section className="grille-3" style={{ paddingTop: 56 }} aria-label="Numéros">
          {vus.filter((n) => n !== une).map((n) => (
            <Link key={n.id} href={`/numeros/${n.slug}`} className="carte-numero">
              <div className="vignette">
                <Image src={n.image} alt="" fill sizes="(max-width: 640px) 100vw, (max-width: 1100px) 50vw, 410px" />
                <b>{n.court}</b>
                {n.resumes && <span className="etiquette vive">Résumés en ligne</span>}
              </div>
              <span className="info">{n.long}</span>
              <h2>{n.titre}</h2>
              <span className="gris" style={{ fontSize: 14 }}>{n.compte} · Libre accès</span>
            </Link>
          ))}
        </section>
      </div>
    </>
  );
}
