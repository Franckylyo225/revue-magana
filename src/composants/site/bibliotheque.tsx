"use client";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { normaliser } from "@/lib/texte";
import { TYPES, type TypeArticle } from "@/lib/types";

type Texte = { slug: string; titre: string; qui: string; tri: string; type: TypeArticle; numero: string; ou: string; annee: number; index: string };
type Auteur = { slug: string; prenom: string; nom: string; photo: string | null; ini: string; lettre: string };
const PAR_PAGE = 20;

/** Recherche et filtres instantanés : l'index complet est déjà dans la page, aucun appel au serveur. */
export function Bibliotheque({ textes, auteurs, numeros, nbNumeros }: { textes: Texte[]; auteurs: Auteur[]; numeros: { slug: string; libelle: string }[]; nbNumeros: number }) {
  const [q, setQ] = useState("");
  const [vue, setVue] = useState<"articles" | "auteurs">("articles");
  const [num, setNum] = useState<string[]>([]);
  const [types, setTypes] = useState<string[]>([]);
  const [tri, setTri] = useState("recent");
  const [page, setPage] = useState(1);
  const [lettre, setLettre] = useState("Tous");

  useEffect(() => {
    const p = new URLSearchParams(location.search);
    if (p.get("q")) setQ(p.get("q")!);
    if (p.get("vue") === "auteurs") setVue("auteurs");
  }, []);
  useEffect(() => {
    const t = setTimeout(() => {
      const p = new URLSearchParams();
      if (q.trim()) p.set("q", q.trim());
      if (vue === "auteurs") p.set("vue", vue);
      const s = p.size ? `?${p}` : "";
      if (s !== location.search) history.replaceState(history.state, "", location.pathname + s);
    }, 300);
    return () => clearTimeout(t);
  }, [q, vue]);

  const mots = useMemo(() => normaliser(q).split(/\s+/).filter(Boolean), [q]);
  const vus = useMemo(() => {
    const l = textes.filter((t) => (!num.length || num.includes(t.numero)) && (!types.length || types.includes(t.type)) && mots.every((m) => t.index.includes(m)));
    if (tri === "titre") l.sort((a, b) => a.titre.localeCompare(b.titre, "fr"));
    if (tri === "auteur") l.sort((a, b) => a.tri.localeCompare(b.tri, "fr"));
    return l;
  }, [textes, num, types, tri, mots]);
  const nbPages = Math.max(1, Math.ceil(vus.length / PAR_PAGE));
  const courante = Math.min(page, nbPages);

  const noms = auteurs.filter((a) => { const s = normaliser(`${a.prenom} ${a.nom}`); return mots.every((m) => s.includes(m)); });
  const lettres = ["Tous", ...new Set(noms.map((a) => a.lettre))];
  const lettreActive = lettres.includes(lettre) ? lettre : "Tous";
  const nomsVus = noms.filter((a) => lettreActive === "Tous" || a.lettre === lettreActive);

  const basculer = (l: string[], set: (l: string[]) => void, v: string) => { set(l.includes(v) ? l.filter((x) => x !== v) : [...l, v]); setPage(1); };
  const presents = (Object.keys(TYPES) as TypeArticle[]).filter((t) => textes.some((x) => x.type === t));
  const aller = (p: number) => { setPage(p); document.getElementById("resultats")?.scrollIntoView(); };

  return (
    <>
      <section className="bandeau court sombre">
        <Image src="/images/presse.jpg" alt="" fill sizes="100vw" preload />
        <div className="cadre">
          <span className="surtitre">Bibliothèque</span>
          <h1 className="t1">Articles et auteurs</h1>
          <p className="accroche" style={{ fontSize: 17 }}>{textes.length} textes, {auteurs.length} auteurs et autrices, {nbNumeros} numéros. Cherchez par titre, auteur, mot-clé ou numéro.</p>
          <form className="barre-recherche" role="search" onSubmit={(e) => { e.preventDefault(); aller(1); }}>
            <label htmlFor="q-lib" className="vh">Rechercher un article ou un auteur</label>
            <input id="q-lib" type="search" placeholder="Ex. discours numérique, Bohui, oralité…" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} />
            <button className="btn">Rechercher</button>
          </form>
        </div>
      </section>
      <div className="cadre" id="resultats">
        <div className="vues" role="tablist" aria-label="Vue">
          <button type="button" role="tab" aria-selected={vue === "articles"} onClick={() => setVue("articles")}>Tous les articles</button>
          <button type="button" role="tab" aria-selected={vue === "auteurs"} onClick={() => setVue("auteurs")}>Index des auteurs ({auteurs.length})</button>
        </div>
      </div>

      {vue === "articles" ? (
        <section className="cadre biblio-grille">
          <aside className="filtres" aria-label="Filtres">
            <fieldset><legend>Numéro</legend>{numeros.map((n) => <label key={n.slug}><input type="checkbox" checked={num.includes(n.slug)} onChange={() => basculer(num, setNum, n.slug)} />{n.libelle}</label>)}</fieldset>
            {presents.length > 1 && <fieldset><legend>Type</legend>{presents.map((t) => <label key={t}><input type="checkbox" checked={types.includes(t)} onChange={() => basculer(types, setTypes, t)} />{TYPES[t].plusieurs}</label>)}</fieldset>}
          </aside>
          <div>
            <div className="bilan">
              <span role="status"><b>{vus.length} texte{vus.length > 1 ? "s" : ""}</b></span>
              <label>Trier<select value={tri} onChange={(e) => { setTri(e.target.value); setPage(1); }}><option value="recent">Plus récents</option><option value="titre">Titre A–Z</option><option value="auteur">Auteur A–Z</option></select></label>
            </div>
            {vus.slice((courante - 1) * PAR_PAGE, courante * PAR_PAGE).map((t) => (
              <Link key={t.slug} href={`/articles/${t.slug}`} className="resultat">
                <span><strong>{t.titre}</strong><span className="qui">{t.qui}</span></span>
                <span className="ou">{t.ou}<br />{t.annee}</span>
              </Link>
            ))}
            {vus.length === 0 && <p className="vide">Aucun texte ne correspond à votre recherche. Essayez un autre mot, ou retirez un filtre.</p>}
            {nbPages > 1 && (
              <nav className="pagination" aria-label="Pagination">
                {Array.from({ length: nbPages }, (_, i) => i + 1).map((p) => <button key={p} type="button" aria-current={p === courante ? "page" : undefined} aria-label={`Page ${p}`} onClick={() => aller(p)}>{p}</button>)}
                {courante < nbPages && <button type="button" onClick={() => aller(courante + 1)}>Suivant →</button>}
              </nav>
            )}
          </div>
        </section>
      ) : (
        <section className="cadre pile" style={{ paddingBlock: "36px 96px", gap: 28 }}>
          <div className="lettres" role="group" aria-label="Première lettre du nom">{lettres.map((l) => <button key={l} type="button" aria-pressed={l === lettreActive} onClick={() => setLettre(l)}>{l}</button>)}</div>
          <p role="status" style={{ fontSize: 14 }}><b>{nomsVus.length} {nomsVus.length > 1 ? "auteurs et autrices" : "auteur ou autrice"}</b></p>
          <ul className="index nu">
            {nomsVus.map((a) => (
              <li key={a.slug}><Link href={`/auteurs/${a.slug}`}>
                {a.photo ? <Image src={a.photo} alt="" width={40} height={40} className="pastille" /> : <span className="pastille" aria-hidden="true">{a.ini}</span>}
                <span><b>{a.nom}</b> {a.prenom}</span>
              </Link></li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
