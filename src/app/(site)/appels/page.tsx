import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Bandeau } from "@/composants/site/divers";
import { Paragraphes, rendreItalique } from "@/lib/rendu";
import { lirePage } from "@/lib/requetes";
import { lienSur } from "@/lib/texte";

export const metadata: Metadata = { title: "Appels à contribution", description: "Appels ouverts, rubriques et format des articles de la revue MAGANA.", alternates: { canonical: "/appels" } };

export default async function Page() {
  const c = await lirePage("appels");
  const style = lienSur(c.feuilleStyle);
  return (
    <>
      <Bandeau image="/images/orateur.jpg" surtitre="Appels à contribution" titre={c.titre} accroche={c.accroche} />
      <div className="cadre pile" style={{ paddingBlock: "64px 96px", gap: 72 }}>
        {c.ouverts.length > 0 ? (
          <section className="pile" aria-labelledby="ouverts">
            <span className="surtitre">En ce moment</span><h2 id="ouverts" className="t2 petit">Appels ouverts</h2>
            <div className="duo">{c.ouverts.map((o, i) => {
              const pdf = lienSur(o.pdf);
              return (
                <article key={i} className="volet">
                  <span className="info">{[o.numero, o.limite && `Date limite : ${o.limite}`].filter(Boolean).join(" · ")}</span>
                  <h3 className="t2" style={{ fontSize: 30 }}>{o.titre}</h3><Paragraphes texte={o.texte} />
                  <div className="actions"><Link href="/soumettre" className="btn">Soumettre un article</Link>{pdf && <a href={pdf} className="lien" target="_blank" rel="noopener">Lire l’appel ↗</a>}</div>
                </article>
              );
            })}</div>
          </section>
        ) : (
          <div className="annonce"><p><b>Aucun appel ouvert pour le moment.</b> {rendreItalique(c.aucun)}</p><Link href="/numeros">Voir les numéros →</Link></div>
        )}
        <div className="duo">
          <article className="volet">
            <span className="surtitre">Rubrique principale</span><h2 className="t2 petit">Dossiers thématiques</h2><Paragraphes texte={c.dossiersTexte} />
            <ul>{c.dossiersPoints.map((x) => <li key={x}>{x}</li>)}</ul><Link href="/soumettre" className="btn">Proposer un dossier</Link>
          </article>
          <article className="volet sombre">
            <Image src="/images/presse.jpg" alt="" fill sizes="(max-width: 960px) 100vw, 660px" />
            <span className="surtitre">Patrimoine</span><h2 className="t2 petit">Rubrique « Pépite »</h2><Paragraphes texte={c.pepiteTexte} />
            <Link href="/soumettre" className="btn clair">Suggérer une Pépite</Link>{c.pepiteNote && <p className="petit-mot">{c.pepiteNote}</p>}
          </article>
        </div>
        {c.archives.length > 0 && (
          <section className="deux-col">
            <div className="pile" style={{ gap: 14 }}><span className="surtitre">Archives</span><h2 className="t2 petit">Appels archivés</h2></div>
            <ol className="archives">{c.archives.map((a, i) => {
              const pdf = lienSur(a.pdf);
              return <li key={i}><span className="quand">{a.mention}<b>{a.date}</b></span><span><span className="info">{a.numero}</span><strong>{a.titre}</strong></span>{pdf && <a href={pdf} target="_blank" rel="noopener">Lire l’appel (PDF) ↗</a>}</li>;
            })}</ol>
          </section>
        )}
        <section id="format" className="deux-col">
          <div className="pile" style={{ gap: 14 }}><span className="surtitre">Format</span><h2 className="t2 petit">Format des articles</h2></div>
          <div className="pile">
            <dl className="blocs">{c.formats.map((f, i) => <div key={i} className="bloc repere" style={{ gap: 4 }}><dt>{f.libelle}</dt><dd>{f.valeur}</dd><dd>{f.detail}</dd></div>)}</dl>
            <div className="corps-long"><Paragraphes texte={c.formatTexte} /></div>
            <div className="actions" style={{ gap: 12 }}><Link href="/soumettre" className="btn">Soumettre un article</Link>{style && <a href={style} className="btn contour" target="_blank" rel="noopener">Feuille de style MAGANA ↗</a>}</div>
          </div>
        </section>
      </div>
    </>
  );
}
