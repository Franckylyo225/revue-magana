import Image from "next/image";
import Link from "next/link";
import { estVide } from "@/lib/document";
import { rendreDocument } from "@/lib/rendu";
import { extrait, parametres, resumeFr, type NumeroDetail } from "@/lib/requetes";
import { nomComplet, normaliser, numeroCourt, numeroLong, pluriel, urlSite } from "@/lib/texte";
import { TYPES } from "@/lib/types";
import { CouvertureMobile, signature } from "./divers";
import { BoutonCiter, Sommaire } from "./sommaire";

export async function VueNumero({ n, apercu }: { n: NumeroDetail; apercu?: boolean }) {
  const p = await parametres();
  /** En prévisualisation, les liens mènent aux aperçus : les pages publiques n'existent pas encore. */
  const lien = (a: { id: string; slug: string }) => (apercu ? `/admin/apercu/articles/${a.id}` : `/articles/${a.slug}`);
  const direction = n.directeurs.map((d) => nomComplet(d.auteur));
  const presentation = n.articles.find((a) => a.type === "presentation");
  const autres = n.articles.filter((a) => a !== presentation);
  const compte = [presentation && "1 présentation", autres.length > 0 && pluriel(autres.length, "article")].filter(Boolean).join(" · ");
  const langues = [...new Set(n.articles.flatMap((a) => a.resumes.map((r) => r.langue)))];
  const citation = `${direction.length ? direction.join(", ") + " (dir.). " : ""}${n.annee}. « ${n.titre} ». MAGANA, ${n.volume}(${n.numero}). ${n.doi ? `https://doi.org/${n.doi}` : `${urlSite()}/numeros/${n.slug}`}`;

  return (
    <>
      <section className="bandeau sombre">
        <Image src="/images/voix.jpg" alt="" fill sizes="100vw" preload style={{ objectPosition: "80% 40%" }} />
        <div className="cadre tete-numero">
          <div className="pile">
            <nav className="ariane" aria-label="Fil d'Ariane"><Link href="/">Accueil</Link><span aria-hidden="true">›</span><Link href="/numeros">Numéros</Link><span aria-hidden="true">›</span><span aria-current="page">{numeroLong(n)}</span></nav>
            <span className="surtitre">{numeroLong(n)} · {n.annee}{n.rubrique && ` · ${n.rubrique}`}</span>
            <h1 className="t1">{n.titre}</h1>
            <p style={{ color: "var(--clair-2)" }}>{[direction.length ? `Sous la direction de ${direction.length > 1 ? direction.slice(0, -1).join(", ") + " et " + direction.at(-1) : direction[0]}` : "", pluriel(n.articles.length, "contribution"), "Libre accès"].filter(Boolean).join(" · ")}</p>
            <div className="actions" style={{ gap: 12 }}>
              <a href="#sommaire" className="btn">Voir le sommaire</a>
              {n.pdf && <a href={n.pdf} className="btn contour" target="_blank" rel="noopener">Numéro complet (PDF) ↗</a>}
              <BoutonCiter citation={citation} />
            </div>
          </div>
          <CouvertureMobile n={n} sizes="240px" />
        </div>
      </section>

      <div className="cadre">
        <dl className="reperes">
          {n.doi && <div><dt>DOI du numéro</dt><dd><a href={`https://doi.org/${n.doi}`}>{n.doi}</a></dd></div>}
          <div><dt>ISSN en ligne</dt><dd>{p.issn}</dd></div>
          {langues.length > 0 && <div><dt>Résumés</dt><dd>{langues.join(" · ")}</dd></div>}
          <div><dt>Licence</dt><dd>{p.licence}</dd></div>
        </dl>
      </div>

      {!estVide(n.presentation) && (
        <section className="cadre deux-col" style={{ paddingTop: 64 }}>
          <div className="pile" style={{ gap: 14 }}>
            <span className="surtitre">Éditorial</span>
            <h2 className="t2" style={{ fontSize: 34 }}>Présentation du dossier</h2>
            <span className="gris" style={{ fontSize: 14 }}>{direction.join(", ")}</span>
          </div>
          <div className="edito">
            {rendreDocument(n.presentation)}
            {presentation && <Link href={lien(presentation)} className="lien">Lire la présentation complète →</Link>}
          </div>
        </section>
      )}

      <Sommaire
        compte={compte}
        ouverture={presentation && (
          <li className="ouverture">
            <span className="rang" aria-hidden="true">00</span>
            <div className="pile" style={{ gap: 12 }}>
              <span className="rubrique">Présentation du numéro</span>
              <h3>{presentation.titre}</h3>
              <span style={{ fontSize: 14, fontWeight: 600, color: "var(--clair-3)" }}>{signature(presentation.auteurs)}</span>
            </div>
            <div className="pile">
              <p>{extrait(presentation.resumes, 180)}</p>
              <Link href={lien(presentation)} className="btn" style={{ alignSelf: "flex-start" }}>Lire la présentation →</Link>
            </div>
          </li>
        )}
        textes={autres.map((a, i) => ({
          index: normaliser([a.titre, a.sousTitre, signature(a.auteurs), ...a.resumes.flatMap((r) => [r.titre, ...r.motsCles])].join(" ")),
          carte: (
            <li key={a.id} className="carte-texte">
              <div className="haut"><span className="rubrique">{TYPES[a.type].un}{a.type === "article" && n.rubrique && ` · ${n.rubrique}`}</span><span className="rang" aria-hidden="true">{String(i + 1).padStart(2, "0")}</span></div>
              <h3><Link href={lien(a)}>{a.titre}</Link></h3>
              <span className="qui">{signature(a.auteurs)}</span>
              <p>{extrait(a.resumes, 190)}</p>
              {!!resumeFr(a.resumes)?.motsCles.length && <ul className="mots" aria-label="Mots-clés">{resumeFr(a.resumes)!.motsCles.slice(0, 4).map((k) => <li key={k}>{k}</li>)}</ul>}
              <Link href={lien(a)} className="lire" aria-label={`Lire l’article : ${a.titre}`}>Lire l’article <span aria-hidden="true">→</span></Link>
            </li>
          ),
        }))}
        titre={numeroCourt(n)}
      />
    </>
  );
}
