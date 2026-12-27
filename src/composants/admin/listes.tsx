"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { normaliser } from "@/lib/texte";
import { Pastille } from "./outils";

const Recherche = ({ v, set, invite }: { v: string; set: (s: string) => void; invite: string }) => (
  <input type="search" className="recherche" aria-label={invite} placeholder={invite} value={v} onChange={(e) => set(e.target.value)} />
);
const Choix = ({ nom, v, set, options }: { nom: string; v: string; set: (s: string) => void; options: [string, string][] }) => (
  <select aria-label={nom} value={v} onChange={(e) => set(e.target.value)}>{options.map(([k, t]) => <option key={k} value={k}>{t}</option>)}</select>
);
const contient = (texte: string, q: string) => { const t = normaliser(texte); return normaliser(q).split(/\s+/).filter(Boolean).every((m) => t.includes(m)); };

const PAR_PAGE = 25;
function Pages({ n, page, set, nom }: { n: number; page: number; set: (p: number) => void; nom: string }) {
  if (n <= PAR_PAGE) return <div className="pagination"><span>{n} {nom}{n > 1 ? "s" : ""}</span></div>;
  return <div className="pagination"><span>{page * PAR_PAGE + 1}–{Math.min(n, (page + 1) * PAR_PAGE)} sur {n} {nom}s</span><span className="rang"><button type="button" className="btn contour petit" disabled={!page} onClick={() => set(page - 1)}>Précédent</button><button type="button" className="btn contour petit" disabled={(page + 1) * PAR_PAGE >= n} onClick={() => set(page + 1)}>Suivant</button></span></div>;
}

type Ton = "brouillon" | "pret" | "publie";
export type LigneA = { id: string; titre: string; numeroId: string; numero: string; auteurs: string; type: string; ton: Ton; etat: string; modifie: string; slug: string };
export function ListeArticles({ lignes, numeros, statutDepart }: { lignes: LigneA[]; numeros: [string, string][]; statutDepart: string }) {
  const [q, setQ] = useState(""), [num, setNum] = useState(""), [st, setSt] = useState(statutDepart), [page, setPage] = useState(0);
  const vus = useMemo(() => lignes.filter((l) => (!st || (st === "cours" ? l.ton !== "publie" : l.ton === st)) && (!num || (num === "sans" ? !l.numeroId : l.numeroId === num)) && contient(`${l.titre} ${l.auteurs}`, q)), [lignes, q, num, st]);
  const f = <T,>(s: (v: T) => void) => (v: T) => { s(v); setPage(0); };
  const filtre = q || num || st;
  return (
    <>
      <div className="filtres"><Recherche v={q} set={f(setQ)} invite="Rechercher par titre ou auteur" />
        <Choix nom="Numéro" v={num} set={f(setNum)} options={[["", "Tous les numéros"], ["sans", "Sans numéro"], ...numeros]} />
        <Choix nom="Statut" v={st} set={f(setSt)} options={[["", "Tous les statuts"], ["cours", "En préparation"], ["brouillon", "Brouillon"], ["pret", "Prêt"], ["publie", "Publié"]]} />
        {filtre && <button type="button" className="texte-btn" onClick={() => { setQ(""); setNum(""); setSt(""); setPage(0); }}>Effacer les filtres</button>}</div>
      <div className="carte tableau"><table><thead><tr><th>Titre</th><th>Numéro</th><th>Auteurs</th><th>Type</th><th>Statut</th><th>Modifié</th><th><span className="vh">Actions</span></th></tr></thead>
        <tbody>{vus.slice(page * PAR_PAGE, (page + 1) * PAR_PAGE).map((l) => <tr key={l.id}><td className="principal"><Link href={`/admin/articles/${l.id}`}>{l.titre}</Link></td><td className="serre">{l.numero || "—"}</td><td>{l.auteurs || "—"}</td><td className="serre">{l.type}</td><td><Pastille ton={l.ton}>{l.etat}</Pastille></td><td className="serre discret">{l.modifie}</td><td className="serre actions-ligne"><Link href={`/admin/articles/${l.id}`} aria-label={`Modifier « ${l.titre} »`}>Modifier</Link>{l.ton === "publie" && <a href={`/articles/${l.slug}`} target="_blank" aria-label={`Voir « ${l.titre} » sur le site`}>Voir</a>}</td></tr>)}</tbody></table>
        {!vus.length && <p className="vide">{filtre ? "Aucun article ne correspond à ces filtres." : "Aucun article pour l'instant."}</p>}
        <Pages n={vus.length} page={page} set={setPage} nom="article" /></div>
    </>
  );
}

export type LigneN = { id: string; court: string; annee: number; titre: string; articles: string; publie: boolean; slug: string };
export function ListeNumerosAdmin({ lignes }: { lignes: LigneN[] }) {
  const [q, setQ] = useState(""), [st, setSt] = useState(""), [an, setAn] = useState("");
  const vus = lignes.filter((l) => (!st || (st === "publie") === l.publie) && (!an || String(l.annee) === an) && contient(`${l.court} ${l.titre}`, q));
  return (
    <>
      <div className="filtres"><Recherche v={q} set={setQ} invite="Rechercher un numéro" /><Choix nom="Statut" v={st} set={setSt} options={[["", "Tous les statuts"], ["brouillon", "Brouillon"], ["publie", "Publié"]]} />
        <Choix nom="Année" v={an} set={setAn} options={[["", "Toutes les années"], ...[...new Set(lignes.map((l) => String(l.annee)))].sort().reverse().map((a): [string, string] => [a, a])]} /></div>
      <div className="carte tableau"><table><thead><tr><th>Numéro</th><th>Année</th><th>Titre ou thème</th><th>Articles prêts</th><th>Statut</th><th><span className="vh">Actions</span></th></tr></thead>
        <tbody>{vus.map((l) => <tr key={l.id}><td className="serre"><b>{l.court}</b></td><td>{l.annee}</td><td className="principal"><Link href={`/admin/numeros/${l.id}`}>{l.titre}</Link></td><td>{l.articles}</td><td><Pastille ton={l.publie ? "publie" : "brouillon"}>{l.publie ? "Publié" : "Brouillon"}</Pastille></td><td className="serre actions-ligne"><Link href={`/admin/numeros/${l.id}`} aria-label={`Modifier ${l.court}`}>Modifier</Link>{l.publie && <a href={`/numeros/${l.slug}`} target="_blank" aria-label={`Voir ${l.court} sur le site`}>Voir</a>}</td></tr>)}</tbody></table>
        {!vus.length && <p className="vide">Aucun numéro ne correspond.</p>}</div>
    </>
  );
}

export type LigneF = { id: string; nom: string; initiales: string; affiliation: string; fonction: string; nombre: number; slug: string; visible: boolean; cree: number };
export function ListeAuteurs({ lignes }: { lignes: LigneF[] }) {
  const [q, setQ] = useState(""), [tri, setTri] = useState("nom"), [page, setPage] = useState(0);
  const vus = useMemo(() => {
    const l = lignes.filter((x) => contient(`${x.nom} ${x.affiliation}`, q));
    return tri === "nom" ? l : [...l].sort((a, b) => (tri === "nombre" ? b.nombre - a.nombre : b.cree - a.cree));
  }, [lignes, q, tri]);
  return (
    <>
      <div className="filtres"><Recherche v={q} set={(s) => { setQ(s); setPage(0); }} invite="Nom ou institution" /><Choix nom="Trier" v={tri} set={setTri} options={[["nom", "Nom (A-Z)"], ["nombre", "Nombre d'articles"], ["cree", "Ajout récent"]]} /></div>
      <div className="carte tableau"><table><thead><tr><th>Personne</th><th>Institution</th><th>Fonction</th><th>Articles</th><th><span className="vh">Actions</span></th></tr></thead>
        <tbody>{vus.slice(page * PAR_PAGE, (page + 1) * PAR_PAGE).map((l) => <tr key={l.id}><td className="principal"><Link href={`/admin/auteurs/${l.id}`} className="avec-rond"><span className="rond clair" aria-hidden="true">{l.initiales}</span>{l.nom}</Link></td><td>{l.affiliation || "—"}</td><td>{l.fonction || "—"}</td><td>{l.nombre}</td><td className="serre actions-ligne"><Link href={`/admin/auteurs/${l.id}`} aria-label={`Modifier la fiche de ${l.nom}`}>Modifier</Link>{l.visible && <a href={`/auteurs/${l.slug}`} target="_blank" aria-label={`Voir le profil public de ${l.nom}`}>Voir</a>}</td></tr>)}</tbody></table>
        {!vus.length && <p className="vide">Aucune fiche ne correspond.</p>}
        <Pages n={vus.length} page={page} set={setPage} nom="fiche" /></div>
    </>
  );
}
