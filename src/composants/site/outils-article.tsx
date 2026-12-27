"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";

export function OutilsLecture() {
  const [taille, setTaille] = useState(0);
  const changer = (d: number) => {
    const t = Math.min(4, Math.max(-3, taille + d));
    setTaille(t);
    document.getElementById("article")?.style.setProperty("--taille", `${t}px`);
  };
  return (
    <div className="outils">
      <button type="button" aria-label="Réduire le texte" onClick={() => changer(-1)}>A−</button>
      <button type="button" aria-label="Agrandir le texte" onClick={() => changer(1)}>A+</button>
      <button type="button" onClick={() => window.print()}>Imprimer</button>
    </div>
  );
}

export function Plan({ entrees, titre }: { titre: string; entrees: { id: string; texte: string }[] }) {
  const [actif, setActif] = useState(entrees[0]?.id);
  useEffect(() => {
    const cibles = entrees.map((e) => document.getElementById(e.id)).filter((x) => x !== null);
    let attente = 0;
    const maj = () => {
      attente = 0;
      let courant = cibles[0]?.id;
      for (const c of cibles) if (c.getBoundingClientRect().top <= 140) courant = c.id;
      setActif(courant);
    };
    const defile = () => { attente ||= requestAnimationFrame(maj); };
    addEventListener("scroll", defile, { passive: true });
    maj();
    return () => { removeEventListener("scroll", defile); cancelAnimationFrame(attente); };
  }, [entrees]);
  return <nav className="plan" aria-label={titre}>{entrees.map((e) => <a key={e.id} href={`#${e.id}`} aria-current={e.id === actif ? "true" : undefined}>{e.texte}</a>)}</nav>;
}

export function Resumes({ onglets }: { onglets: { code: string; titre: string; contenu: ReactNode }[] }) {
  const [i, setI] = useState(0);
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const aller = (k: number) => { const n = (k + onglets.length) % onglets.length; setI(n); refs.current[n]?.focus(); };
  return (
    <>
      <div className="onglets" role="tablist" aria-label="Langue du résumé">
        {onglets.map((o, k) => (
          <button key={o.code} ref={(e) => { refs.current[k] = e; }} type="button" role="tab" id={`onglet-${o.code}`} aria-controls={`resume-${o.code}`} aria-selected={k === i} tabIndex={k === i ? 0 : -1}
            onClick={() => setI(k)} onKeyDown={(e) => { if (e.key === "ArrowRight") aller(i + 1); if (e.key === "ArrowLeft") aller(i - 1); }}>{o.titre}</button>
        ))}
      </div>
      {onglets.map((o, k) => <div key={o.code} role="tabpanel" id={`resume-${o.code}`} aria-labelledby={`onglet-${o.code}`} lang={o.code} dir={/^(ar|arabe)$/.test(o.code) ? "rtl" : undefined} hidden={k !== i} className="panneau">{o.contenu}</div>)}
    </>
  );
}

export function Citer({ textes, bibtex, ris, cle }: { textes: Record<string, string>; bibtex: string; ris: string; cle: string }) {
  const noms = Object.keys(textes);
  const [f, setF] = useState(noms[0]);
  const [copie, setCopie] = useState(false);
  const telecharger = (contenu: string, ext: string, type: string) => {
    const u = URL.createObjectURL(new Blob([contenu], { type }));
    Object.assign(document.createElement("a"), { href: u, download: `${cle}.${ext}` }).click();
    setTimeout(() => URL.revokeObjectURL(u), 1000);
  };
  return (
    <section id="citer" className="citer">
      <div className="haut">
        <h2>Citer cet article</h2>
        <div className="formats" role="group" aria-label="Format de citation">
          {noms.map((n) => <button key={n} type="button" aria-pressed={n === f} onClick={() => { setF(n); setCopie(false); }}>{n}</button>)}
        </div>
      </div>
      <p>{textes[f]}</p>
      <div className="bas">
        <button type="button" className="btn" onClick={async () => { await navigator.clipboard.writeText(textes[f]); setCopie(true); }}><span aria-live="polite">{copie ? "Copié" : "Copier la référence"}</span></button>
        <button type="button" className="btn contour" onClick={() => telecharger(bibtex, "bib", "application/x-bibtex")}>BibTeX</button>
        <button type="button" className="btn contour" onClick={() => telecharger(ris, "ris", "application/x-research-info-systems")}>RIS</button>
      </div>
    </section>
  );
}
