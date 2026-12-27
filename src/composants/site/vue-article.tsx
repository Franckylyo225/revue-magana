import Image from "next/image";
import Link from "next/link";
import { Fragment } from "react";
import { citations } from "@/lib/citations";
import { estVide, notesDe, titresDe } from "@/lib/document";
import { rendreDocument, rendreItalique } from "@/lib/rendu";
import { parametres, type ArticleDetail } from "@/lib/requetes";
import { dateLongue, lienSur, nomComplet, numeroLong } from "@/lib/texte";
import { ROLES, TYPES } from "@/lib/types";
import { Citer, OutilsLecture, Plan, Resumes } from "./outils-article";

const NOM_RESUME: Record<string, [onglet: string, cles: string]> = { fr: ["Résumé", "Mots-clés :"], en: ["Abstract", "Keywords:"] };

export async function VueArticle({ a, apercu }: { a: ArticleDetail; apercu?: boolean }) {
  const p = await parametres();
  const n = a.numero;
  const urlNumero = n && !apercu ? `/numeros/${n.slug}` : null;
  const freres = n?.articles ?? [];
  const rang = freres.findIndex((x) => x.id === a.id);
  const [avant, apres] = apercu ? [undefined, undefined] : [freres[rang - 1], freres[rang + 1]];
  const position = freres.filter((x) => x.type !== "presentation").findIndex((x) => x.id === a.id) + 1;
  const notes = notesDe(a.corps);
  const resumes = a.resumes.filter((r) => !estVide(r.texte) || r.titre || r.motsCles.length);
  const originale = a.urlOriginale && lienSur(a.urlOriginale);
  const biblio = !estVide(a.references);
  const plan = [
    ...(resumes.length ? [{ id: "resumes", texte: "Résumés" }] : []),
    ...titresDe(a.corps).filter((t) => t.niveau === 2).map(({ id, texte }) => ({ id, texte })),
    ...(notes.length ? [{ id: "notes", texte: "Notes" }] : []),
    ...(biblio ? [{ id: "refs", texte: "Références" }] : []),
    { id: "citer", texte: "Citer" },
  ];
  const c = citations(a);

  return (
    <>
      <section className="bandeau sombre">
        <Image src="/images/masque.jpg" alt="" fill sizes="100vw" preload style={{ objectPosition: "75% 30%" }} />
        <div className="cadre tete-article">
          <nav className="ariane" aria-label="Fil d'Ariane">
            <Link href="/">Accueil</Link><span aria-hidden="true">›</span><Link href="/numeros">Numéros</Link><span aria-hidden="true">›</span>
            {n && <>{urlNumero ? <Link href={urlNumero}>{numeroLong(n)}</Link> : <span>{numeroLong(n)}</span>}<span aria-hidden="true">›</span></>}
            <span aria-current="page">{a.type === "presentation" ? "Présentation" : position ? `Article ${String(position).padStart(2, "0")}` : "Article"}</span>
          </nav>
          <div>
            <div className="actions" style={{ padding: 0, gap: 16 }}>
              {n && <span className="surtitre">{numeroLong(n)} · {n.annee}</span>}
              <span className="info" style={{ color: "var(--clair-2)", letterSpacing: 2 }}>{TYPES[a.type].un}{a.type === "article" && n?.rubrique ? ` · ${n.rubrique}` : ""}</span>
            </div>
            <h1 className="t1">{a.titre}</h1>
            {a.sousTitre && <p className="sous-titre">{a.sousTitre}</p>}
            {a.auteurs.length > 0 && (
              <ul className="signataires nu">
                {a.auteurs.map((x) => (
                  <li key={x.auteurId}>
                    {apercu ? <b>{nomComplet(x.auteur)}</b> : <Link href={`/auteurs/${x.auteur.slug}`}>{nomComplet(x.auteur)}</Link>}
                    <span>{x.auteur.affiliation && ` · ${x.auteur.affiliation}`}{(x.role === "contributeur" || x.role === "traducteur") && ` · ${ROLES[x.role]}`}</span>
                  </li>
                ))}
              </ul>
            )}
            <div className="faits">
              {a.datePublication && <span>Publié le <b>{dateLongue(a.datePublication)}</b></span>}
              <span>Licence <b>{p.licence}</b></span>
              {resumes.length > 0 && <span>Résumés <b>{resumes.map((r) => (r.code === "fr" || r.code === "en" ? r.code.toUpperCase() : r.langue)).join(" · ")}</b></span>}
              {a.doi && <span>DOI <b>{a.doi}</b></span>}
            </div>
          </div>
        </div>
      </section>

      <div className="cadre lecture">
        <aside>
          {urlNumero && <Link href={urlNumero}>← Sommaire du numéro</Link>}
          <div className="pile" style={{ gap: 10 }}>
            <span className="rubrique">Lecture</span>
            <OutilsLecture />
            {a.pdf && <a href={a.pdf} className="pdf" target="_blank" rel="noopener">Article en PDF ↗</a>}
          </div>
          <Plan entrees={plan} titre="Plan de l'article" />
          {originale && <a href={originale} target="_blank" rel="noopener noreferrer">Publication originale ↗</a>}
        </aside>

        <article className="article" id="article">
          {resumes.length > 0 && (
            <section id="resumes" className="resumes" aria-label="Résumés">
              <Resumes onglets={resumes.map((r) => ({
                code: r.code, titre: NOM_RESUME[r.code]?.[0] ?? r.langue,
                contenu: (
                  <Fragment key={r.code}>
                    <div className="texte">{r.titre && <p><b>{r.titre}</b></p>}{rendreDocument(r.texte)}</div>
                    {r.motsCles.length > 0 && <p className="cles"><b>{NOM_RESUME[r.code]?.[1] ?? `Mots-clés (${r.langue}) :`}</b> {r.motsCles.join(", ")}</p>}
                  </Fragment>
                ),
              }))} />
              <div className="dates">
                {a.recuLe && <span>Reçu le <b>{dateLongue(a.recuLe)}</b></span>}
                {a.accepteLe && <span>Accepté le <b>{dateLongue(a.accepteLe)}</b></span>}
                {a.datePublication && <span>Publié le <b>{dateLongue(a.datePublication)}</b></span>}
                <span>Type : <b>{TYPES[a.type].un}</b></span>
              </div>
            </section>
          )}

          {estVide(a.corps)
            ? <p className="avis">Le texte intégral n’est pas encore en ligne sur ce site.{a.pdf && <> <a href={a.pdf}>Lire l’article en PDF</a>.</>}{originale && <> <a href={originale}>{n?.resumesSeulement ? "Voir la page d’origine" : "Lire la publication originale"}</a>.</>}</p>
            : <div className="riche">{rendreDocument(a.corps)}</div>}

          {notes.length > 0 && (
            <section id="notes" className="appareil notes">
              <h2>Notes</h2>
              <ol>{notes.map((t, i) => <li key={i} id={`note-${i + 1}`}>{rendreItalique(t)} <a className="retour" href={`#appel-${i + 1}`} aria-label={`Retour à l'appel de note ${i + 1}`}>↩ Retour</a></li>)}</ol>
            </section>
          )}
          {biblio && <section id="refs" className="appareil"><h2>Références bibliographiques</h2><div className="biblio">{rendreDocument(a.references)}</div></section>}

          <Citer textes={c.textes} bibtex={c.bibtex} ris={c.ris} cle={c.cle} />

          {(avant || apres) && (
            <nav className="voisins" aria-label="Articles voisins">
              {avant && <Link href={`/articles/${avant.slug}`} transitionTypes={["recul"]}><small>← Précédent</small><span>{avant.titre}</span></Link>}
              {apres && <Link href={`/articles/${apres.slug}`} className="suivant" transitionTypes={["avance"]}><small>Suivant →</small><span>{apres.titre}</span></Link>}
            </nav>
          )}
        </article>
      </div>
    </>
  );
}
