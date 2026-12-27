"use client";
import { useId, useMemo, useState } from "react";
import { creerAuteurRapide } from "@/actions/auteurs";
import { initiales, nomComplet, normaliser, pluriel } from "@/lib/texte";
import { appeler, ListeTriable, Saisie } from "./outils";

export type Fiche = { id: string; prenom: string; nom: string; affiliation: string; nombre?: number };

/** Recherche dans les fiches existantes, ajout au clic, ou création d'une fiche sans quitter la page. */
export function ChoixAuteurs<T extends { fiche: Fiche }>({ choisis, onChange, fiches, onNouvelle, creer, reglage, invite }: {
  choisis: T[]; onChange: (l: T[]) => void; fiches: Fiche[]; onNouvelle: (f: Fiche) => void; creer: (f: Fiche) => T; reglage?: (x: T, maj: (y: T) => void) => React.ReactNode; invite: string;
}) {
  const [q, setQ] = useState(""), [actif, setActif] = useState(0), [form, setForm] = useState<{ prenom: string; nom: string; affiliation: string; fonction: string } | null>(null);
  const [existe, setExiste] = useState<Fiche | null>(null), [erreur, setErreur] = useState(""), [occupe, setOccupe] = useState(false);
  const id = useId();
  const trouves = useMemo(() => {
    const mots = normaliser(q).split(/\s+/).filter(Boolean);
    if (!mots.length) return [];
    return fiches.filter((f) => { const t = normaliser(`${nomComplet(f)} ${f.affiliation}`); return mots.every((m) => t.includes(m)) && !choisis.some((c) => c.fiche.id === f.id); }).slice(0, 7);
  }, [q, fiches, choisis]);
  const ajouter = (f: Fiche) => { if (!choisis.some((c) => c.fiche.id === f.id)) onChange([...choisis, creer(f)]); setQ(""); setActif(0); setForm(null); setExiste(null); setErreur(""); };
  const ouvrirForm = () => {
    const m = q.trim().split(/\s+/);
    setForm({ prenom: m.slice(0, -1).join(" "), nom: m.at(-1) ?? "", affiliation: "", fonction: "" }); setQ("");
  };
  const valider = async (malgreTout: boolean) => {
    if (!form || occupe) return;
    setOccupe(true); setErreur("");
    const r = await appeler(creerAuteurRapide(form, malgreTout));
    setOccupe(false);
    if ("erreur" in r) return setErreur(r.erreur);
    if (r.existe) return setExiste(r.existe);
    if (r.cree) { onNouvelle(r.cree); ajouter(r.cree); }
  };
  const ouvert = q.trim().length > 0;
  return (
    <div className="choix-auteurs">
      <ListeTriable elements={choisis} cle={(x) => x.fiche.id} nom={(x) => nomComplet(x.fiche)} onChange={onChange} ligne={(x, i) => <>
        <span className="rond clair" aria-hidden="true">{initiales(x.fiche)}</span>
        <span className="qui"><b>{nomComplet(x.fiche)}</b>{reglage ? reglage(x, (y) => onChange(choisis.map((z, k) => (k === i ? y : z)))) : <small>{x.fiche.affiliation}</small>}</span>
        <button type="button" className="croix" aria-label={`Retirer ${nomComplet(x.fiche)}`} onClick={() => onChange(choisis.filter((_, k) => k !== i))}>×</button>
      </>} />
      {!form && (
        <div className="recherche-auteur">
          <input type="search" role="combobox" aria-label={invite} placeholder={invite} aria-expanded={ouvert} aria-controls={id} aria-activedescendant={ouvert ? `${id}-${actif}` : undefined} autoComplete="off" value={q}
            onChange={(e) => { setQ(e.target.value); setActif(0); }}
            onKeyDown={(e) => {
              if (!ouvert) return;
              if (e.key === "ArrowDown") { e.preventDefault(); setActif(Math.min(actif + 1, trouves.length)); }
              if (e.key === "ArrowUp") { e.preventDefault(); setActif(Math.max(actif - 1, 0)); }
              if (e.key === "Escape") setQ("");
              if (e.key === "Enter") { e.preventDefault(); if (trouves[actif]) ajouter(trouves[actif]); else ouvrirForm(); }
            }} />
          {ouvert && (
            <div role="listbox" id={id} className="propositions" aria-label="Fiches trouvées">
              {trouves.map((f, i) => (
                <div key={f.id} id={`${id}-${i}`} role="option" aria-selected={i === actif} onMouseEnter={() => setActif(i)} onClick={() => ajouter(f)}>
                  <b>{nomComplet(f)}</b><small>{[f.affiliation, f.nombre !== undefined && pluriel(f.nombre, "article")].filter(Boolean).join(" · ")}</small>
                </div>
              ))}
              <div id={`${id}-${trouves.length}`} role="option" aria-selected={actif === trouves.length} className="creer" onMouseEnter={() => setActif(trouves.length)} onClick={ouvrirForm}>+ Créer une nouvelle fiche « {q.trim()} »</div>
            </div>
          )}
        </div>
      )}
      {form && (
        <div className="fiche-rapide" onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); valider(false); } }}>
          <b>Nouvelle fiche</b>
          <div className="deux"><Saisie libelle="Prénom" valeur={form.prenom} onChange={(prenom) => setForm({ ...form, prenom })} /><Saisie libelle="Nom" valeur={form.nom} onChange={(nom) => setForm({ ...form, nom })} /></div>
          <Saisie libelle="Institution" valeur={form.affiliation} onChange={(affiliation) => setForm({ ...form, affiliation })} placeholder="Université, pays" />
          {existe && <p className="note-jaune">Une fiche existe déjà à ce nom{existe.affiliation && ` (${existe.affiliation})`}. <button type="button" className="texte-btn" onClick={() => ajouter(existe)}>Utiliser cette fiche</button> <button type="button" className="texte-btn" onClick={() => valider(true)}>Créer un homonyme</button></p>}
          {erreur && <small className="alerte-courte" role="alert">{erreur}</small>}
          <span className="rang"><button type="button" className="btn petit" disabled={occupe} onClick={() => valider(false)}>{occupe ? "Création…" : "Créer et ajouter"}</button><button type="button" className="texte-btn" onClick={() => { setForm(null); setExiste(null); }}>Annuler</button></span>
        </div>
      )}
    </div>
  );
}
