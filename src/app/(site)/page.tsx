import Image from "next/image";
import Link from "next/link";
import { Fragment } from "react";
import { Chiffres, Compteur } from "@/composants/site/chiffres";
import { Couverture, CouvertureMobile, illustration, signature } from "@/composants/site/divers";
import { Hero } from "@/composants/site/hero";
import { Livre, Reseau } from "@/composants/site/icones";
import { articlesPublies, auteursPublics, dernierNumero, lirePage, numeroParSlug, numerosPublies, parametres, resumeFr } from "@/lib/requetes";
import { couper, lienSur, nomComplet, numeroCourt, pluriel } from "@/lib/texte";
import { texteDe } from "@/lib/document";
import { TYPES } from "@/lib/types";

export default async function Accueil() {
  const [c, appels, p, tous, textes, auteurs, d] = await Promise.all([lirePage("accueil"), lirePage("appels"), parametres(), numerosPublies(), articlesPublies(), auteursPublics(), dernierNumero()]);
  const dernier = d ? await numeroParSlug(d.slug) : null;
  const url = dernier ? `/numeros/${dernier.slug}` : "/numeros";
  const autres = tous.filter((n) => n.id !== dernier?.id && !n.resumesSeulement).slice(0, 5);
  const langues = new Set(textes.flatMap((t) => t.resumes.map((r) => r.code)));
  const plus = [...langues].filter((l) => l !== "fr" && l !== "en").length;

  // Un appel ouvert dans « Pages du site » prend la place de l'invitation générale.
  const appel = appels.ouverts.find((o) => o.titre.trim()), appelPdf = appel && lienSur(appel.pdf);

  return (
    <>
      <Hero titres={["La revue", ...(dernier ? ["Dernier numéro"] : []), appel ? "Appel en cours" : "Appels à contribution"]} vues={[
        <Fragment key="1">
          <Image src="/images/masque.jpg" alt="" fill sizes="100vw" preload fetchPriority="high" />
          <div className="cadre">
            <span className="surtitre">{c.surtitre}</span>
            <h1 className="grand">{c.titre}<br /><em>{c.titreItalique}</em></h1>
            <p className="accroche">{c.accroche}</p>
            <div className="actions">
              <Link href={url} className="btn"><Livre />Lire le dernier numéro</Link>
              <Link href="/revue" className="lien">Découvrir la revue →</Link>
            </div>
          </div>
        </Fragment>,
        ...(dernier ? [
          <Fragment key="2">
            <Image src={dernier.couverture || "/images/voix.jpg"} alt="" fill sizes="64px" className="flou" />
            <div className="cadre">
              <span className="surtitre">{numeroCourt(dernier)} · {dernier.annee}</span>
              <h2 className="grand second">{dernier.titre}</h2>
              <p className="accroche">{pluriel(dernier.articles.length, "contribution")} en libre accès.</p>
              <div className="actions">
                <Link href={url} className="btn">Voir le sommaire</Link>
                <Link href="/numeros" className="lien">Tous les numéros →</Link>
              </div>
              {/* Même destination que « Voir le sommaire » : inutile de la répéter au clavier et aux lecteurs d'écran. */}
              <Link href={url} className="en-avant" tabIndex={-1} aria-hidden="true"><Couverture n={dernier} sizes="(max-width: 640px) 130px, 340px" /></Link>
            </div>
          </Fragment>] : []),
        <Fragment key="3">
          <Image src="/images/dialogue.jpg" alt="" fill sizes="100vw" className="dialogue" />
          <div className="cadre">
            <span className="surtitre">{appel ? ["Appel à contribution", appel.numero].filter(Boolean).join(" · ") : "Appels à contribution"}</span>
            <h2 className="grand second">{appel?.titre ?? appels.titre}</h2>
            {appel?.limite && <p className="echeance">Date limite : <b>{appel.limite}</b></p>}
            <p className="accroche">{appel ? couper(appel.texte.replaceAll("*", "").replace(/\s+/g, " ").trim(), 180) : appels.accroche}</p>
            <div className="actions">
              <Link href="/soumettre" className="btn">Soumettre un article</Link>
              {appelPdf ? <a href={appelPdf} className="lien" target="_blank" rel="noopener">Lire l’appel ↗</a> : <Link href="/appels" className="lien">{appel ? "Voir l’appel →" : "Voir les appels et rubriques →"}</Link>}
            </div>
          </div>
        </Fragment>,
      ]} />

      <div className="cadre">
        <Chiffres>
          <div><dt>Numéros parus</dt><dd><Compteur n={tous.length} /></dd></div>
          <div><dt>Textes en ligne</dt><dd><Compteur n={textes.length} /></dd></div>
          <div><dt>Auteurs</dt><dd><Compteur n={auteurs.length} /></dd></div>
          <div><dt>Langues des résumés</dt><dd>FR · EN{plus > 0 && <> · +<Compteur n={plus} /></>}</dd></div>
          <div><dt>ISSN en ligne</dt><dd>{p.issn}</dd></div>
        </Chiffres>
      </div>

      {dernier && (
        <section className="cadre dernier">
          <Link href={url} className="socle" aria-label={`Couverture : ${numeroCourt(dernier)}`}><CouvertureMobile n={dernier} sizes="(max-width: 960px) 60vw, 320px" /></Link>
          <div className="pile">
            <span className="surtitre">Dernier numéro</span>
            <span className="info neutre">{numeroCourt(dernier)} · {dernier.annee}{dernier.doi && ` · DOI ${dernier.doi}`}</span>
            <h2 className="t2">{dernier.titre}</h2>
            <p className="gris" style={{ fontSize: 17, lineHeight: 1.6 }}>
              {couper(texteDe(dernier.presentation), 260)}
              {dernier.directeurs.length > 0 && ` Dirigé par ${enumerer(dernier.directeurs.map((x) => nomComplet(x.auteur)))}.`}
            </p>
            <div className="actions">
              <Link href={url} className="btn">Consulter le sommaire</Link>
              {dernier.pdf && <a href={dernier.pdf} className="lien" target="_blank" rel="noopener">Numéro complet (PDF) ↗</a>}
              <Link href="/numeros" className="lien">Tous les numéros →</Link>
            </div>
          </div>
        </section>
      )}

      {dernier && dernier.articles.length > 0 && (
        <section className="vedettes">
          <div className="cadre">
            <div className="tete-section">
              <div className="pile"><span className="surtitre">{numeroCourt(dernier)} · {dernier.annee}</span><h2 className="t2">Dans le dernier numéro</h2></div>
              <Link href={`${url}#sommaire`} className="tout">{dernier.articles.length > 1 ? `Les ${dernier.articles.length} articles` : "Voir l'article"} →</Link>
            </div>
            <div className="grille-4">
              {dernier.articles.slice(0, 4).map((a, i) => (
                <Link key={a.id} href={`/articles/${a.slug}`} className="carte-image">
                  <div className="vignette">
                    <Image src={illustration(a.image, i)} alt="" fill sizes="(max-width: 640px) 100vw, (max-width: 1100px) 50vw, 310px" />
                    <span className="etiquette">{a.type === "article" ? resumeFr(a.resumes)?.motsCles[0] ?? "Article" : TYPES[a.type].un}</span>
                  </div>
                  <div className="dessous"><h3>{a.titre}</h3><span className="qui">{signature(a.auteurs)}</span></div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {autres.length > 0 && (
        <section className="cadre" style={{ paddingTop: 88 }}>
          <div className="tete-section" style={{ paddingBottom: 26 }}>
            <div className="pile"><span className="surtitre">Archives</span><h2 className="t2">Numéros parus</h2></div>
            <Link href="/numeros" className="tout">Tous les numéros →</Link>
          </div>
          {autres.map((n) => (
            <Link key={n.id} href={`/numeros/${n.slug}`} className="ligne-numero">
              <span className="info">{numeroCourt(n)} · {n.annee}</span><strong>{n.titre}</strong>
              <span className="gris" style={{ fontSize: 14 }}>{pluriel(n.articles.length, "texte")}</span><span aria-hidden="true" style={{ fontSize: 20 }}>↗</span>
            </Link>
          ))}
        </section>
      )}

      <section className="cadre" style={{ paddingTop: 96 }}>
        <div className="publier sombre">
          <div><Image src="/images/dialogue.jpg" alt="Illustration : deux personnes en conversation" fill sizes="(max-width: 960px) 100vw, 680px" /></div>
          <div className="pile">
            <span className="surtitre">Publier dans MAGANA</span>
            <h2 className="t2 petit">{c.publierTitre}</h2>
            <p>{c.publierTexte}</p>
            <div className="actions"><Link href="/appels" className="btn">Appels à contribution</Link><Link href="/soumettre" className="lien">Soumettre un article →</Link></div>
          </div>
        </div>
      </section>

      {c.partenaires.length > 0 && (
        <section className="cadre partenaires">
          <div className="pile" style={{ gap: 12 }}><span className="surtitre">MAGANA</span><h2 className="t2 petit">Nos partenaires</h2></div>
          {c.partenaires.map((x, i) => {
            const lien = x.lien && lienSur(x.lien), logo = x.logo && lienSur(x.logo);
            const contenu = <>{logo ? <Image src={logo} alt="" width={144} height={120} /> : <Reseau />}<span><small>{x.type}</small><b>{x.nom}{lien && " ↗"}</b></span></>;
            return lien ? <a key={i} href={lien} className="partenaire" target="_blank" rel="noopener noreferrer">{contenu}</a> : <div key={i} className="partenaire">{contenu}</div>;
          })}
        </section>
      )}
    </>
  );
}

const enumerer = (l: string[]) => (l.length < 2 ? l.join("") : `${l.slice(0, -1).join(", ")} et ${l.at(-1)}`);
