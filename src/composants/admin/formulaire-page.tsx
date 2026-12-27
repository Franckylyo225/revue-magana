"use client";
import { useCallback, useState } from "react";
import { enregistrerPage } from "@/actions/pages";
import type { Champ as DefChamp, Groupe } from "@/lib/pages";
import { appeler, BandeauAvis, Champ, ChampFichier, deplacer, Saisie, useSortieProtegee, type Avis } from "./outils";

type Valeurs = Record<string, unknown>;
const vide = (champs: DefChamp[]): Valeurs => Object.fromEntries(champs.map((c) => [c.cle, c.type === "liste" || c.type === "lignes" ? [] : ""]));

/** Formulaire généré d'après la description de la page (src/lib/pages.ts). */
export function FormulairePage({ cle, nom, chemin, groupes, contenu, le, mention }: { cle: string; nom: string; chemin?: string; groupes: Groupe[]; contenu: Valeurs; le: string | null; mention: string }) {
  const [v, setV] = useState(contenu), [vueLe, setVueLe] = useState(le), [modifie, setModifie] = useState(false), [occupe, setOccupe] = useState(false), [avis, setAvis] = useState<Avis>(null);
  const fermerAvis = useCallback(() => setAvis(null), []);
  useSortieProtegee(modifie);
  const enregistrer = async () => {
    setOccupe(true);
    const r = await appeler(enregistrerPage(cle, v, vueLe));
    setOccupe(false);
    if ("erreur" in r) return setAvis({ ton: "erreur", texte: r.erreur });
    setVueLe(r.le); setModifie(false); setAvis({ ton: "ok", texte: "Enregistré : le site est à jour." });
  };
  return (
    <div className="pile">
      <div className="tete-form"><div><h2>{nom}</h2><span className="discret">{modifie ? "Modifications non enregistrées" : mention}</span></div>
        <div className="rang">{chemin && <a className="btn contour" href={chemin} target="_blank">Voir la page ↗</a>}<button type="button" className="btn" onClick={enregistrer} disabled={occupe || !modifie}>{occupe ? "Enregistrement…" : "Enregistrer et publier"}</button></div></div>
      <BandeauAvis avis={avis} fermer={fermerAvis} />
      {groupes.map((g) => <section key={g.titre} className="carte contenu pile"><h3>{g.titre}</h3><Champs champs={g.champs} v={v} onChange={(p) => { setV((x) => ({ ...x, ...p })); setModifie(true); }} /></section>)}
    </div>
  );
}

function Champs({ champs, v, onChange }: { champs: DefChamp[]; v: Valeurs; onChange: (p: Valeurs) => void }) {
  return (
    <div className="deux">
      {champs.map((c) => {
        const x = v[c.cle];
        if (c.type === "texte") return <Saisie key={c.cle} libelle={c.libelle} aide={c.aide} valeur={String(x ?? "")} onChange={(t) => onChange({ [c.cle]: t })} large={champs.length === 1} />;
        if (c.type === "long") return <Champ key={c.cle} libelle={c.libelle} aide={c.aide} large>{(p) => <textarea {...p} rows={Math.min(12, Math.max(3, Math.ceil(String(x ?? "").length / 90)))} value={String(x ?? "")} onChange={(e) => onChange({ [c.cle]: e.target.value })} />}</Champ>;
        if (c.type === "lignes") return <Champ key={c.cle} libelle={c.libelle} aide={c.aide} large>{(p) => <textarea {...p} rows={Math.max(3, (x as string[]).length + 1)} value={(x as string[]).join("\n")} onChange={(e) => onChange({ [c.cle]: e.target.value.split("\n") })} />}</Champ>;
        if (c.type === "fichier") return <ChampFichier key={c.cle} libelle={c.libelle} genre={c.cle === "logo" ? "image" : "pdf"} adresse={c.cle !== "logo"} aide={c.aide} valeur={String(x ?? "")} onChange={(t) => onChange({ [c.cle]: t })} />;
        const liste = x as Valeurs[], poser = (l: Valeurs[]) => onChange({ [c.cle]: l });
        return (
          <div key={c.cle} className="champ large">
            <span className="faux-label">{c.libelle} ({liste.length})</span>
            <ol className="elements nu">
              {liste.map((e, i) => (
                <li key={i}>
                  <span className="outils-element"><b>{i + 1}</b>
                    <button type="button" className="petit-carre" aria-label={`Monter l'élément ${i + 1}`} disabled={!i} onClick={() => poser(deplacer(liste, i, i - 1))}>↑</button>
                    <button type="button" className="petit-carre" aria-label={`Descendre l'élément ${i + 1}`} disabled={i === liste.length - 1} onClick={() => poser(deplacer(liste, i, i + 1))}>↓</button>
                    <button type="button" className="petit-carre danger" aria-label={`Supprimer l'élément ${i + 1}`} onClick={() => poser(liste.filter((_, k) => k !== i))}>×</button></span>
                  <Champs champs={c.champs!} v={e} onChange={(p) => poser(liste.map((y, k) => (k === i ? { ...y, ...p } : y)))} />
                </li>
              ))}
            </ol>
            <button type="button" className="texte-btn" onClick={() => poser([...liste, vide(c.champs!)])}>+ Ajouter</button>
          </div>
        );
      })}
    </div>
  );
}
