import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Blocs } from "@/composants/site/divers";
import { Plan } from "@/composants/site/outils-article";
import { Paragraphes } from "@/lib/rendu";
import { lirePage, parametres } from "@/lib/requetes";

export const metadata: Metadata = { title: "La revue", description: "Mission, champs de recherche, comités et politique d'évaluation de la revue MAGANA.", alternates: { canonical: "/revue" } };

const PLAN = [["mission", "La revue en bref"], ["champs", "Champs de recherche"], ["rythme", "Rythme et rubriques"], ["direction", "Direction"], ["comites", "Comités"], ["evaluation", "Évaluation"], ["acces", "Libre accès et langues"]].map(([id, texte]) => ({ id, texte }));
const ini = (nom: string) => nom.split(/\s+/).map((m) => m[0]).slice(0, 2).join("").toUpperCase();
const Membres = ({ l }: { l: { nom: string; affiliation: string }[] }) => <ul className="membres">{l.map((p, i) => <li key={i}><b>{p.nom}</b><span>{p.affiliation}</span></li>)}</ul>;

export default async function Page() {
  const [c, p] = await Promise.all([lirePage("revue"), parametres()]);
  return (
    <>
      <section className="bandeau sombre">
        <Image src="/images/masque.jpg" alt="" fill sizes="100vw" preload style={{ objectPosition: "70% 35%" }} />
        <div className="cadre">
          <span className="surtitre">La revue</span>
          <h1 className="t1">{c.titre}</h1>
          <p className="accroche">{c.accroche}</p>
          <dl className="fiche-revue">
            {[["ISSN en ligne", p.issn], ["Fréquence", c.frequence], ["Évaluation", c.evaluationCourte], ["Licence", p.licence]].filter(([, v]) => v).map(([t, v]) => <div key={t}><dt>{t}</dt><dd>{v}</dd></div>)}
          </dl>
        </div>
      </section>
      <div className="cadre presentation">
        <nav aria-label="Sommaire de la page"><span>Sur cette page</span><Plan entrees={PLAN} titre="Sur cette page" /><Link href="/soumettre" className="btn" style={{ marginTop: 24, minHeight: 46 }}>Soumettre un article ↗</Link></nav>
        <div>
          <section id="mission" className="pile"><span className="surtitre">Présentation</span><h2 className="t2 petit">{c.missionTitre}</h2><div className="corps-long"><Paragraphes texte={c.missionTexte} />{p.email && <p>Contact : <a href={`mailto:${p.email}`}>{p.email}</a></p>}</div></section>
          <section id="champs" className="pile"><span className="surtitre">Champs de recherche</span><h2 className="t2 petit">{c.champsTitre}</h2><div className="corps-long"><Paragraphes texte={c.champsTexte} /><ul className="puces">{c.champsListe.map((x) => <li key={x}>{x}</li>)}</ul><Paragraphes texte={c.champsSuite} /></div></section>
          <section id="rythme" className="pile"><span className="surtitre">Rythme et rubriques</span><h2 className="t2 petit">{c.rythmeTitre}</h2><Blocs n={3} blocs={c.rubriques} /></section>
          <section id="direction" className="pile"><span className="surtitre">Direction</span><h2 className="t2 petit">Direction de la revue</h2>{c.direction.map((d, i) => <div key={i} className="direction"><span aria-hidden="true">{ini(d.nom)}</span><div><b>{d.nom}</b><p className="gris" style={{ fontSize: 14.5 }}>{d.affiliation}</p></div></div>)}</section>
          <section id="comites" className="pile">
            <span className="surtitre">Comités</span>
            <h2 className="t2 petit">Comité de rédaction</h2><div className="corps-long"><Paragraphes texte={c.redactionTexte} /></div><Membres l={c.redaction} />
            <h2 className="t2 petit" style={{ paddingTop: 24 }}>Comité scientifique</h2><div className="corps-long"><Paragraphes texte={c.scientifiqueTexte} /></div><Membres l={c.scientifique} />
          </section>
          <section id="evaluation" className="pile"><span className="surtitre">Évaluation</span><h2 className="t2 petit">{c.evaluationTitre}</h2><div className="corps-long"><Paragraphes texte={c.evaluationTexte} /></div><Blocs n={4} blocs={c.etapes} etapes /></section>
          <section id="acces" className="pile"><span className="surtitre">Libre accès et langues</span><h2 className="t2 petit">{c.accesTitre}</h2><Blocs n={2} blocs={c.acces} /></section>
        </div>
      </div>
    </>
  );
}
