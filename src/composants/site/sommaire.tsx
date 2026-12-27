"use client";
import { useState, type ReactNode } from "react";
import { normaliser } from "@/lib/texte";
import { Loupe } from "./icones";

export function Sommaire({ compte, ouverture, textes }: { titre: string; compte: string; ouverture?: ReactNode; textes: { index: string; carte: ReactNode }[] }) {
  const [q, setQ] = useState("");
  const mots = normaliser(q).split(/\s+/).filter(Boolean);
  const vus = textes.filter((t) => mots.every((m) => t.index.includes(m)));
  return (
    <section id="sommaire" className="cadre pile" style={{ paddingBlock: "72px 96px", gap: 28 }}>
      <div className="tete-sommaire">
        <div><h2 className="t2">Sommaire</h2><span className="gris" style={{ fontSize: 14 }}>{compte}</span></div>
        <div className="recherche">
          <Loupe taille={18} />
          <label htmlFor="q-num" className="vh">Chercher dans ce numéro</label>
          <input id="q-num" type="search" placeholder="Chercher dans ce numéro" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
      </div>
      <p className="vh" role="status">{mots.length > 0 && `${vus.length} résultat(s)`}</p>
      {mots.length > 0 && vus.length === 0
        ? <p className="vide">Aucun article de ce numéro ne correspond à « {q} ».</p>
        : <ol className="textes nu">{mots.length === 0 && ouverture}{vus.map((t) => t.carte)}</ol>}
    </section>
  );
}

export function BoutonCiter({ citation }: { citation: string }) {
  const [copie, setCopie] = useState(false);
  return (
    <button type="button" className="btn contour" onClick={async () => { await navigator.clipboard.writeText(citation); setCopie(true); setTimeout(() => setCopie(false), 2500); }}>
      <span aria-live="polite">{copie ? "Référence copiée" : "Citer le numéro"}</span>
    </button>
  );
}
