"use client";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { envoyer, envoyerImage, IMAGES, messageErreur } from "./envoi";

export const Pastille = ({ ton, children }: { ton: "brouillon" | "pret" | "publie"; children: ReactNode }) => <span className={`pastille ${ton}`}>{children}</span>;

export function Champ({ libelle, aide, erreur, children, large }: { libelle: string; aide?: ReactNode; erreur?: string; large?: boolean; children: (p: { id: string; "aria-describedby"?: string }) => ReactNode }) {
  const id = useId();
  return (
    <div className={`champ${large ? " large" : ""}`}>
      <label htmlFor={id}>{libelle}</label>
      {children({ id, "aria-describedby": aide ? id + "a" : undefined })}
      {aide && <small id={id + "a"}>{aide}</small>}
      {erreur && <small className="alerte-courte">{erreur}</small>}
    </div>
  );
}
export const Saisie = ({ libelle, valeur, onChange, aide, type = "text", large, ...reste }: {
  libelle: string; valeur: string; onChange: (v: string) => void; aide?: ReactNode; type?: string; large?: boolean; placeholder?: string; disabled?: boolean; min?: number; max?: number; required?: boolean; autoComplete?: string;
}) => <Champ libelle={libelle} aide={aide} large={large}>{(p) => <input {...p} {...reste} type={type} value={valeur} onChange={(e) => onChange(e.target.value)} />}</Champ>;

/** Prévient avant de quitter une page dont la saisie n'est pas enregistrée. */
export function useSortieProtegee(actif: boolean) {
  useEffect(() => {
    if (!actif) return;
    const texte = "Des modifications ne sont pas enregistrées. Quitter quand même ?";
    const fermeture = (e: BeforeUnloadEvent) => e.preventDefault();
    const clic = (e: MouseEvent) => {
      const a = (e.target as Element).closest?.("a[href]") as HTMLAnchorElement | null;
      if (!a || a.target === "_blank" || a.closest(".ProseMirror") || a.getAttribute("href")!.startsWith("#") || e.metaKey || e.ctrlKey) return;
      if (!confirm(texte)) { e.preventDefault(); e.stopPropagation(); }
    };
    window.addEventListener("beforeunload", fermeture);
    document.addEventListener("click", clic, true);
    return () => { window.removeEventListener("beforeunload", fermeture); document.removeEventListener("click", clic, true); };
  }, [actif]);
}

/** Message de résultat, lu par les lecteurs d'écran. */
export type Avis = { ton: "ok" | "erreur"; texte: string } | null;
export function BandeauAvis({ avis, fermer }: { avis: Avis; fermer: () => void }) {
  useEffect(() => { if (avis?.ton === "ok") { const t = setTimeout(fermer, 6000); return () => clearTimeout(t); } }, [avis, fermer]);
  return <div className="zone-avis" aria-live="polite">{avis && <div className={`avis-flottant ${avis.ton}`} role={avis.ton === "erreur" ? "alert" : undefined}><span>{avis.texte}</span><button type="button" aria-label="Fermer le message" onClick={fermer}>×</button></div>}</div>;
}

/** Appelle une action serveur et ramène toute panne à un message. */
export async function appeler<T extends object>(p: Promise<T | { erreur: string }>): Promise<T | { erreur: string }> {
  try { return await p; } catch (e) { return { erreur: messageErreur(e) }; }
}

export const deplacer = <T,>(l: T[], de: number, vers: number) => {
  if (vers < 0 || vers >= l.length || de === vers) return l;
  const c = [...l], [x] = c.splice(de, 1);
  c.splice(vers, 0, x);
  return c;
};

/** Liste réordonnable à la souris (poignée) et au clavier (flèches). */
export function ListeTriable<T>({ elements, cle, onChange, ligne, nom, className }: {
  elements: T[]; cle: (x: T) => string; onChange: (l: T[]) => void; ligne: (x: T, i: number) => ReactNode; nom: (x: T) => string; className?: string;
}) {
  const [pris, setPris] = useState<number | null>(null);
  const [saisissable, setSaisissable] = useState(false);
  return (
    <ol className={`triable nu ${className ?? ""}`}>
      {elements.map((x, i) => (
        <li key={cle(x)} className={pris === i ? "pris" : ""} draggable={saisissable}
          onDragStart={(e) => { setPris(i); e.dataTransfer.effectAllowed = "move"; e.dataTransfer.setData("text/plain", ""); }}
          onDragOver={(e) => { if (pris === null) return; e.preventDefault(); if (pris !== i) { onChange(deplacer(elements, pris, i)); setPris(i); } }}
          onDrop={(e) => e.preventDefault()} onDragEnd={() => { setPris(null); setSaisissable(false); }}>
          <span className="ordre">
            <button type="button" aria-label={`Monter ${nom(x)}`} disabled={i === 0} onClick={() => onChange(deplacer(elements, i, i - 1))}>▲</button>
            <span className="poignee" aria-hidden="true" onPointerDown={() => setSaisissable(true)} onPointerUp={() => setSaisissable(false)}>⋮⋮</span>
            <button type="button" aria-label={`Descendre ${nom(x)}`} disabled={i === elements.length - 1} onClick={() => onChange(deplacer(elements, i, i + 1))}>▼</button>
          </span>
          {ligne(x, i)}
        </li>
      ))}
    </ol>
  );
}

const NOM = { image: "une image", pdf: "un PDF" };
export function ChampFichier({ libelle, valeur, onChange, genre, aide, adresse, rond }: {
  libelle: string; valeur: string; onChange: (v: string, taille?: { largeur: number | null; hauteur: number | null }) => void; genre: "image" | "pdf"; aide?: string;
  /** Autorise aussi la saisie d'une adresse web. */ adresse?: boolean; rond?: boolean;
}) {
  const ref = useRef<HTMLInputElement>(null), id = useId();
  const [etat, setEtat] = useState<string | null>(null), [survol, setSurvol] = useState(false);
  const occupe = etat === "…";
  const prendre = async (f?: File) => {
    if (!f) return;
    setEtat("…");
    try {
      if (genre === "image") { const r = await envoyerImage(f); onChange(r.src, r); } else onChange(await envoyer(f));
      setEtat(null);
    } catch (e) { setEtat(messageErreur(e)); }
  };
  return (
    <div className="champ">
      <label htmlFor={id}>{libelle}</label>
      {valeur ? (
        <div className={`fichier-pose${rond ? " rond" : ""}`}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {genre === "image" ? <img src={valeur} alt="" /> : <a href={valeur} target="_blank" rel="noopener">Ouvrir le document ↗</a>}
          <span className="rang"><button type="button" className="texte-btn" disabled={occupe} onClick={() => ref.current?.click()}>Remplacer</button><button type="button" className="texte-btn rouge" onClick={() => onChange("")}>Retirer</button></span>
        </div>
      ) : (
        <div className={`depot${survol ? " survol" : ""}`} onDragOver={(e) => { e.preventDefault(); setSurvol(true); }} onDragLeave={() => setSurvol(false)} onDrop={(e) => { e.preventDefault(); setSurvol(false); prendre(e.dataTransfer.files[0]); }}>
          <span>Glissez {NOM[genre]} ici ou <button type="button" className="texte-btn" disabled={occupe} onClick={() => ref.current?.click()}>parcourez</button></span>
          {aide && <small>{aide}</small>}
        </div>
      )}
      {adresse && <input aria-label={`${libelle} : adresse web`} placeholder="ou collez une adresse https://…" value={valeur} onChange={(e) => onChange(e.target.value)} />}
      <input ref={ref} id={id} type="file" hidden accept={genre === "image" ? IMAGES : "application/pdf"} onChange={(e) => { prendre(e.target.files?.[0]); e.target.value = ""; }} />
      {etat && <small role="status" className={occupe ? "" : "alerte-courte"}>{occupe ? "Envoi en cours…" : etat}</small>}
    </div>
  );
}
